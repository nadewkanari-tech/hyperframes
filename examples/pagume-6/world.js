// Space: an old Piassa hotel. The lobby and front desk; a straight stair that climbs west through the floors (and one
// floor too many); the fourth-floor corridor; room 404. Lit by bare tube battens stored in a light-grid data texture
// (colour + the fixture's height in alpha), no shadows, fog that follows the local light, and the camera's own lamp.
// Coordinates: metres; x east, z south, y up. The stair and corridor run west along z = ZC.
import * as THREE from "three";
import { mulberry, hash } from "/core/lib.js";
import * as TX from "./tex.js";

export const FH = 3.4, // floor to floor
  ZC = -4.9, // stair / corridor centre line
  HW = 0.87, // half width (inner faces)
  X0 = -4.0, // lobby west wall = foot of the stair
  LAND = 2.2,
  RUN = 5.6,
  SEG = LAND + RUN,
  NST = 20,
  CEIL = 2.9;
export const XL = (k) => X0 - SEG * k; // east edge of landing k
export const X4 = XL(4), // the fourth landing (-35.2)
  XEND = -47.4, // end of the fourth-floor corridor = door of 404
  XROOM = -52.4, // west wall of 404
  ROOMZ = [-7.4, -2.4];
export const LOBBY = { x0: -4, x1: 4, z0: -7, z1: 2.6, h: 3.0 };
export const OLD = XL(3) - LAND; // past here the building is older (-29.6)
// floor height under a point on the route
export function fy(x) {
  if (x > X0) return 0;
  const u = X0 - x,
    k = Math.floor(u / SEG);
  if (k >= 4) return 4 * FH;
  const r = u - k * SEG;
  return k * FH + Math.min(1, Math.max(0, (r - LAND) / RUN)) * FH;
}
export const ceilAt = (x) => (x > X0 ? LOBBY.h : fy(x) + CEIL);
const WT = 0.16;
const LX = 2.4,
  LZ = 2.4,
  LOX = 0.0,
  LOZ = -0.1,
  LN = 128,
  LOFF = 64;

// ———————————————————— Lights ————————————————————
export const lightData = new Float32Array(LN * LN * 4);
export const lightTex = new THREE.DataTexture(lightData, LN, LN, THREE.RGBAFormat, THREE.FloatType);
lightTex.magFilter = lightTex.minFilter = THREE.NearestFilter;
export const LIGHTS = [];
{
  const R = mulberry(87);
  const add = (i, j, zone, alongX) => {
    const x = LOX + LX * i,
      z = LOZ + LZ * j,
      r = R();
    let kind = "ok";
    if (zone === "stair") kind = r < 0.1 ? "flicker" : "ok";
    if (zone === "old") kind = "dead";
    if (zone === "corr") kind = i === -18 ? "flicker" : "dead";
    const warm = (R() - 0.5) * 0.1,
      green = 0.04 + R() * 0.07;
    const base = kind === "dead" ? 0 : zone === "lobby" ? 0.95 + R() * 0.15 : 0.7 + R() * 0.25;
    LIGHTS.push({
      i,
      j,
      x,
      z,
      y: ceilAt(x) - 0.04,
      base,
      col: [1 + warm, 1 + green, 0.86 - warm * 0.5],
      kind,
      zone,
      alongX,
      ph: R() * 100,
    });
  };
  for (const i of [-1, 0, 1]) for (const j of [-2, -1, 0]) add(i, j, "lobby", false);
  add(0, 1, "lobby", false);
  for (let i = -2; i >= -19; i--) {
    const x = LOX + LX * i;
    add(i, -2, x > OLD ? "stair" : x > X4 + 0.5 ? "old" : "corr", true);
  }
}
export function updateLights(t, g = 1, extra = null) {
  lightData.fill(0);
  for (const L of LIGHTS) {
    let k = L.base;
    if (L.kind === "flicker") {
      const s = Math.floor(t * 24 + L.ph),
        h1 = hash(s * 1.7 + L.ph),
        h2 = hash(Math.floor(t * 1.1 + L.ph));
      k *= h2 < 0.3 ? (h1 < 0.5 ? 0.1 : 0.9) : 1.0;
    }
    if (extra) k = extra(L, t, k);
    const o = ((L.j + LOFF) * LN + (L.i + LOFF)) * 4;
    lightData[o] = L.col[0] * k * g;
    lightData[o + 1] = L.col[1] * k * g;
    lightData[o + 2] = L.col[2] * k * g;
    lightData[o + 3] = 1 + L.y;
  }
  lightTex.needsUpdate = true;
}

// ———————————————————— Shaders ————————————————————
export const U = {
  uLights: { value: lightTex },
  uAmb: { value: 0.16 },
  uI: { value: 2.2 },
  uRedPos: { value: new THREE.Vector3(0, 0, 0) },
  uRedI: { value: 0.0 },
  uFogCol: { value: new THREE.Color(0.11, 0.13, 0.1) },
  uFogD: { value: 0.03 },
  uFogG: { value: 1 },
  uTime: { value: 0 },
  uTorchP: { value: new THREE.Vector3() },
  uTorchD: { value: new THREE.Vector3(0, 0, -1) },
  uTorchI: { value: 0 },
  uDay: { value: 0 },
};
const VS = `
varying vec3 vW; varying vec3 vN; varying vec2 vUv;
void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vUv = uv;
  gl_Position = projectionMatrix * viewMatrix * w; }`;
const F = (v) => v.toFixed(3);
const COMMON = `
uniform sampler2D uLights; uniform float uAmb, uI, uRedI, uFogD, uFogG, uTime, uTorchI, uDay; uniform vec3 uRedPos, uFogCol, uTorchP, uTorchD;
varying vec3 vW; varying vec3 vN; varying vec2 vUv;
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int k = 0; k < 5; k++){ s += a * vn(p); p = p * 2.03 + 17.1; a *= .5; } return s; }
float fyAt(float x){ if (x > ${F(X0)}) return 0.; float u = ${F(X0)} - x; float k = floor(u / ${F(SEG)});
  if (k >= 4.) return ${F(4 * FH)}; float r = u - k * ${F(SEG)}; return k * ${F(FH)} + clamp((r - ${F(LAND)}) / ${F(RUN)}, 0., 1.) * ${F(FH)}; }
// 5×5 neighbouring battens, each a downward-facing emitter at its own height (alpha - 1); a bounce term follows local brightness
void lightAt(vec3 P, vec3 N, vec3 V, float shin, out vec3 dif, out vec3 spc, out vec3 amb){
  dif = vec3(0); spc = vec3(0); amb = vec3(0);
  float gi = floor((P.x - ${F(LOX)}) / ${F(LX)} + .5), gj = floor((P.z - ${F(LOZ)}) / ${F(LZ)} + .5);
  for (int di = -2; di <= 2; di++) for (int dj = -2; dj <= 2; dj++) {
    float i = gi + float(di), j = gj + float(dj);
    vec4 L = texture2D(uLights, (vec2(i, j) + ${LOFF}.5) / ${LN}.);
    if (L.a < .5) continue;
    vec3 lp = vec3(i * ${F(LX)} + ${F(LOX)}, L.a - 1., j * ${F(LZ)} + ${F(LOZ)});
    vec3 d = lp - P; float d2 = dot(d, d); vec3 l = d * inversesqrt(d2);
    float emit = .3 + .7 * max(l.y, 0.);
    float ndl = max(dot(N, l), 0.);
    dif += L.rgb * ndl * emit / (d2 + .3);
    if (shin > 0.) { vec3 hv = normalize(l + V); spc += L.rgb * pow(max(dot(N, hv), 0.), shin) * emit / (d2 + .3); }
    vec2 dh = d.xz; float dy = abs(d.y) - 2.; amb += L.rgb / (dot(dh, dh) + 3. + max(dy, 0.) * max(dy, 0.) * 2.);
  }
  dif *= uI; spc *= uI; amb *= uAmb;
  if (uRedI > 0.) { vec3 d = uRedPos - P; float d2 = dot(d, d); vec3 l = d * inversesqrt(d2);
    dif += vec3(1., .07, .03) * uRedI * (max(dot(N, l), 0.) * .9 + .05) / (d2 + .02); }
  // the camcorder's lamp: a warm cone from the lens
  if (uTorchI > 0.) { vec3 d = uTorchP - P; float d2 = dot(d, d); vec3 l = d * inversesqrt(d2);
    float cs = dot(-l, uTorchD); float spot = smoothstep(.84, .975, cs) + .1 * smoothstep(.55, .86, cs);
    float ti = uTorchI / (d2 + .04); ti /= 1. + ti * .6; // the lamp's auto-iris: near surfaces do not burn out
    vec3 tc = vec3(1., .9, .74) * ti * spot;
    dif += tc * max(dot(N, l), 0.);
    if (shin > 0.) { vec3 hv = normalize(l + V); spc += tc * pow(max(dot(N, hv), 0.), shin); }
    amb += tc * .02; }
}
vec3 fog(vec3 c, vec3 P){ float d = length(P - cameraPosition); float f = 1. - exp(-d * uFogD); return mix(c, uFogCol * uFogG, f); }
vec3 fogA(vec3 c, vec3 P, vec3 a){ float d = length(P - cameraPosition); float f = 1. - exp(-d * uFogD);
  float k = clamp(dot(a, vec3(.333)) / (.2 * uAmb / .16), .08, 1.25); return mix(c, uFogCol * uFogG * k, f); }
`;
function mat(frag, extraU = {}, o = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { ...U, ...extraU },
    vertexShader: VS,
    fragmentShader: COMMON + frag,
    ...o,
  });
}

// Walls: two-tone oil paint (gloss green dado to 1.2 m, a brown line, pale green above) — older past the third landing
const WALL_FS = `
void main(){
  vec3 N = normalize(vN); vec3 V = normalize(cameraPosition - vW);
  float u = abs(N.x) > .5 ? vW.z * sign(N.x) : -vW.x * sign(N.z);
  float h = vW.y - fyAt(vW.x);
  float old = smoothstep(${F(OLD + 0.5)}, ${F(OLD - 1.5)}, vW.x);
  vec3 up = mix(vec3(.70, .75, .62), vec3(.62, .60, .45), old);
  vec3 lo = mix(vec3(.20, .30, .22), vec3(.26, .29, .19), old);
  float dado = 1.2 + .004 * sin(u * 3.);
  vec3 alb = h < dado ? lo : up;
  alb = mix(alb, vec3(.22, .15, .09), smoothstep(.018, .008, abs(h - dado)));
  alb *= .93 + .1 * fbm(vec2(u * 1.3, h * 1.1));
  // scuffs and hand-grime along the dado line, water stains, a nicotine band under the ceiling
  alb *= 1. - .18 * smoothstep(.6, .8, fbm(vec2(u * 4., h * 6.) + 3.)) * smoothstep(1.4, .7, h);
  float st = fbm(vec2(u * .7, h * 1.3) + 5.);
  alb *= mix(vec3(1.), vec3(.8, .72, .52), smoothstep(.55 - old * .12, .8, st) * (.6 + .5 * old));
  alb *= mix(vec3(1.), vec3(.86, .8, .62), smoothstep(2.3, 2.9, h) * .55);
  // cracks in old plaster
  float cr = abs(vn(vec2(u * 3.1, h * 3.1) + 19.) - .5);
  alb *= 1. - (.35 + .3 * old) * smoothstep(.012, .0, cr) * step(.55, fbm(vec2(u * .4, h * .4)));
  // flaking paint on the old flight: patches of bare plaster
  alb = mix(alb, vec3(.58, .54, .46), old * smoothstep(.62, .66, fbm(vec2(u * 2.2, h * 2.2) + 41.)));
  if (h < .1) alb = vec3(.17, .15, .11);
  float gloss = h < dado ? 34. : 0.;
  vec3 d, s, a; lightAt(vW + N * .02, N, V, gloss, d, s, a);
  vec3 c = alb * (d + a) + s * (h < dado ? .05 : 0.);
  gl_FragColor = vec4(fogA(c, vW, a), 1.);
}`;
// Terrazzo (lobby, landings, steps): world-space UVs by normal; dark worn nosing on the step edges
const STONE_FS = `
uniform sampler2D map;
void main(){
  vec3 N = normalize(vN); vec3 V = normalize(cameraPosition - vW);
  vec2 q = abs(N.y) > .5 ? vW.xz : (abs(N.x) > .5 ? vW.zy : vW.xy);
  vec3 alb = texture2D(map, q / .8).rgb;
  alb *= .9 + .16 * vn(q * 1.7);
  float old = smoothstep(${F(OLD + 0.5)}, ${F(OLD - 1.5)}, vW.x);
  alb *= mix(1., .72, old * (.5 + .5 * fbm(q * 2.)));
  if (abs(N.y) < .5) alb *= .78;                      // risers in shadow, grime
  alb *= 1. - .25 * smoothstep(.55, .8, fbm(q * .6 + 7.)) ;  // traffic wear
  vec3 d, s, a; lightAt(vW + N * .01, N, V, 40., d, s, a);
  vec3 c = alb * (d + a) + s * .05;
  gl_FragColor = vec4(fogA(c, vW, a), 1.);
}`;
// Old carpet on the fourth floor, worn down the middle
const CARPET_FS = `
uniform sampler2D map;
void main(){
  vec3 N = vec3(0, 1, 0); vec3 V = normalize(cameraPosition - vW);
  vec3 alb = texture2D(map, vW.xz / .9).rgb * vec3(.85, .6, .5);
  alb *= .85 + .2 * vn(vW.xz * 1.3);
  alb *= mix(1., .7, smoothstep(.5, .7, fbm(vW.xz * .45 + 3.)));
  alb = mix(alb, alb * .7 + .03, smoothstep(.35, 0., abs(vW.z - ${F(ZC)})) * .5);
  vec3 d, s, a; lightAt(vW, N, V, 0., d, s, a);
  vec3 c = alb * (d + a * .7);
  gl_FragColor = vec4(fogA(c, vW, a), 1.);
}`;
// Plaster ceiling
const CEIL_FS = `
void main(){
  vec3 N = normalize(vN); vec3 V = normalize(cameraPosition - vW);
  vec2 q = vW.xz;
  float old = smoothstep(${F(OLD + 0.5)}, ${F(OLD - 1.5)}, vW.x);
  vec3 alb = mix(vec3(.78, .78, .7), vec3(.62, .58, .48), old) * (.9 + .12 * fbm(q * 1.5));
  float st = fbm(q * .5 + 9.);
  alb *= mix(vec3(1.), vec3(.78, .66, .44), smoothstep(.58, .78, st) * (.7 + .3 * old));
  vec3 d, s, a; lightAt(vW - N * .05, N, V, 0., d, s, a);
  vec3 c = alb * (d * .6 + a * 1.1);
  gl_FragColor = vec4(fogA(c, vW, a), 1.);
}`;
// Tube battens: emissive where the tube is, by the light grid
const LAMP_FS = `
uniform sampler2D map; uniform float uEmit;
void main(){
  vec2 cell = vec2(floor((vW.x - ${F(LOX)}) / ${F(LX)} + .5), floor((vW.z - ${F(LOZ)}) / ${F(LZ)} + .5));
  vec4 L = texture2D(uLights, (cell + ${LOFF}.5) / ${LN}.);
  vec3 tx = texture2D(map, vUv).rgb;
  float glow = smoothstep(.72, .95, dot(tx, vec3(.33)));
  vec3 c = mix(tx * .22 * (L.rgb * .3 + .06), tx * L.rgb * uEmit, glow);
  gl_FragColor = vec4(fog(c, vW), 1.);
}`;
const PAINT_FS = `
uniform sampler2D map; uniform vec3 color; uniform float useMap, shin, spec, emit, alphaTest;
void main(){
  vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N; vec3 V = normalize(cameraPosition - vW);
  vec4 tx = useMap > .5 ? texture2D(map, vUv) : vec4(1.);
  if (tx.a < alphaTest) discard;
  vec3 alb = color * tx.rgb;
  vec3 d, s, a; lightAt(vW + N * .02, N, V, shin, d, s, a);
  vec3 c = alb * (d + a) + s * spec + alb * emit;
  gl_FragColor = vec4(fogA(c, vW, a), 1.);
}`;
// The woman: alpha-tested billboard, lit like everything else
const WOMAN_FS = `
uniform sampler2D map;
void main(){
  vec4 tx = texture2D(map, vUv); if (tx.a < .5) discard;
  vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N; vec3 V = normalize(cameraPosition - vW);
  vec3 d, s, a; lightAt(vW + N * .15, N, V, 0., d, s, a);
  vec3 lum = d * .8 + a * 1.4 + (d.r + d.g + d.b) * .08;
  vec3 c = tx.rgb * lum;
  gl_FragColor = vec4(fogA(c, vW, a), 1.);
}`;
// Night street through the glass: emissive picture + rain streaks
const STREET_FS = `
uniform sampler2D map; uniform float uStreetI;
void main(){
  vec3 c = texture2D(map, vUv).rgb * uStreetI;
  vec2 p = vUv * vec2(160., 3.);
  float col = floor(p.x); float sp = 1.6 + h21(vec2(col, 1.)) * .8;
  float y = fract(p.y + uTime * sp + h21(vec2(col, 2.)) * 5.);
  float streak = smoothstep(.06, .0, abs(y - .5)) * step(.55, h21(vec2(col, floor(p.y + uTime * sp + h21(vec2(col, 2.)) * 5.))));
  float lamp = exp(-pow(length((vUv - vec2(.3, .8)) * vec2(1., 1.6)), 2.) * 6.);
  c += vec3(.55, .5, .42) * streak * (.05 + .5 * lamp) * uStreetI;
  gl_FragColor = vec4(c, 1.);
}`;
// Glass of the entrance doors: faint green tint, rain drops running down, lettering seen from behind
const GLASS_FS = `
uniform sampler2D map;
void main(){
  vec3 N = normalize(vN); vec3 V = normalize(cameraPosition - vW);
  vec2 g = vec2(vW.x * 26., vW.y * 9.);
  vec2 cell = floor(g); float r = h21(cell);
  vec2 f = fract(g) - .5; f.y += fract(uTime * (.2 + r * .5) + r * 7.) - .5;
  float drop = smoothstep(.22, .12, length(f * vec2(1., 2.4))) * step(.62, r);
  vec3 d, s, a; lightAt(vW + vec3(0, 0, .05), vec3(0, 0, 1.), V, 60., d, s, a);
  vec4 lt = texture2D(map, vUv);
  vec3 c = vec3(.05, .07, .06) * (a * 4. + .1) + s * drop * 1.5 + vec3(.6, .62, .55) * lt.a * (d + a) * .5;
  float al = .1 + drop * .35 + lt.a * .55;
  gl_FragColor = vec4(c, al);
}`;
export function paint(o = {}) {
  return mat(
    PAINT_FS,
    {
      map: { value: o.map || null },
      color: { value: new THREE.Color(o.color ?? "#ffffff") },
      useMap: { value: o.map ? 1 : 0 },
      shin: { value: o.shin ?? 0 },
      spec: { value: o.spec ?? 0 },
      emit: { value: o.emit ?? 0 },
      alphaTest: { value: o.alphaTest ?? 0 },
    },
    o.side ? { side: o.side } : {},
  );
}
export function womanMat(map) {
  return mat(WOMAN_FS, { map: { value: map } }, { side: THREE.DoubleSide });
}

// ———————————————————— Geometry ————————————————————
class Geo {
  constructor() {
    this.p = [];
    this.n = [];
    this.u = [];
  }
  box(x0, y0, z0, x1, y1, z1) {
    const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
    g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    const ni = g.toNonIndexed();
    this.p.push(...ni.attributes.position.array);
    this.n.push(...ni.attributes.normal.array);
    this.u.push(...ni.attributes.uv.array);
  }
  quad(a, b, c, d, nrm) {
    // a b c d counter-clockwise seen from the side the normal points to
    for (const v of [a, b, c, a, c, d]) this.p.push(...v);
    for (let k = 0; k < 6; k++) this.n.push(...nrm);
    this.u.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
  }
  mesh(m) {
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute("normal", new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute("uv", new THREE.Float32BufferAttribute(this.u, 2));
    return new THREE.Mesh(g, m);
  }
}
const ZN = ZC - HW,
  ZS = ZC + HW; // inner faces of the stair / corridor walls
function plane(w, h, m, px, py, pz, ry = 0, rx = 0) {
  const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m);
  p.position.set(px, py, pz);
  p.rotation.order = "YXZ";
  p.rotation.set(rx, ry, 0);
  return p;
}

export function buildWorld(scene) {
  const T = { terr: TX.terrazzo(), carpet: TX.carpet(), lamp: TX.batten() };
  const out = { T, aoHide: [] };
  // —— walls ——
  const W = new Geo();
  const L = LOBBY;
  W.box(L.x0, 0, L.z0 - WT / 2, -1.25, L.h, L.z0 + WT / 2); // north, beside the doors
  W.box(1.25, 0, L.z0 - WT / 2, L.x1, L.h, L.z0 + WT / 2);
  W.box(-1.25, 2.45, L.z0 - WT / 2, 1.25, L.h, L.z0 + WT / 2);
  W.box(L.x1 - WT / 2, 0, L.z0, L.x1 + WT / 2, L.h, L.z1); // east
  W.box(L.x0, 0, L.z1 - WT / 2, L.x1, L.h, L.z1 + WT / 2); // south (behind the desk)
  W.box(L.x0 - WT / 2, 0, L.z0, L.x0 + WT / 2, L.h, ZN); // west, either side of the stair
  W.box(L.x0 - WT / 2, 0, ZS, L.x0 + WT / 2, L.h, L.z1);
  W.box(L.x0 - WT / 2, CEIL, ZN, L.x0 + WT / 2, L.h, ZS);
  for (let k = 0; k < 4; k++) {
    const xa = XL(k) - SEG,
      xb = XL(k);
    W.box(xa, k * FH - 0.6, ZN - WT, xb, (k + 1) * FH + CEIL + 0.2, ZN);
    W.box(xa, k * FH - 0.6, ZS, xb, (k + 1) * FH + CEIL + 0.2, ZS + WT);
  }
  const y4 = 4 * FH;
  W.box(XEND, y4 - 0.3, ZN - WT, X4, y4 + CEIL + 0.2, ZN);
  W.box(XEND, y4 - 0.3, ZS, X4, y4 + CEIL + 0.2, ZS + WT);
  // room 404 (its east wall is the end of the corridor, with the door)
  const [rz0, rz1] = ROOMZ;
  W.box(XEND - WT / 2, y4, rz0, XEND + WT / 2, y4 + CEIL, -5.35);
  W.box(XEND - WT / 2, y4, -4.45, XEND + WT / 2, y4 + CEIL, rz1);
  W.box(XEND - WT / 2, y4 + 2.1, -5.35, XEND + WT / 2, y4 + CEIL, -4.45);
  W.box(XROOM - WT / 2, y4, rz0, XROOM + WT / 2, y4 + CEIL, rz1);
  W.box(XROOM, y4, rz1 - WT / 2, XEND, y4 + CEIL, rz1 + WT / 2);
  W.box(XROOM, y4, rz0 - WT / 2, -50.6, y4 + CEIL, rz0 + WT / 2); // north wall with a window
  W.box(-49.2, y4, rz0 - WT / 2, XEND, y4 + CEIL, rz0 + WT / 2);
  W.box(-50.6, y4, rz0 - WT / 2, -49.2, y4 + 0.95, rz0 + WT / 2);
  W.box(-50.6, y4 + 2.15, rz0 - WT / 2, -49.2, y4 + CEIL, rz0 + WT / 2);
  out.walls = W.mesh(mat(WALL_FS));
  scene.add(out.walls);
  // —— stone: lobby floor, landings, steps ——
  const S = new Geo();
  S.box(L.x0, -0.2, L.z0, L.x1, 0, L.z1);
  for (let k = 0; k < 4; k++) {
    S.box(XL(k) - LAND, k * FH - 0.3, ZN, XL(k) + (k ? 0 : 0), k * FH, ZS);
    for (let s = 0; s < NST; s++) {
      const xs = XL(k) - LAND - s * (RUN / NST);
      S.box(
        xs - RUN / NST,
        k * FH + s * (FH / NST) - 0.25,
        ZN,
        xs,
        k * FH + (s + 1) * (FH / NST),
        ZS,
      );
    }
  }
  S.box(X4 - LAND, y4 - 0.3, ZN, X4, y4, ZS); // fourth landing
  out.stone = S.mesh(mat(STONE_FS, { map: { value: T.terr } }));
  scene.add(out.stone);
  // —— carpet: fourth-floor corridor and room ——
  const C = new Geo();
  C.quad([XEND, y4, ZS], [X4 - LAND, y4, ZS], [X4 - LAND, y4, ZN], [XEND, y4, ZN], [0, 1, 0]);
  C.quad([XROOM, y4, rz1], [XEND, y4, rz1], [XEND, y4, rz0], [XROOM, y4, rz0], [0, 1, 0]);
  out.carpet = C.mesh(mat(CARPET_FS, { map: { value: T.carpet } }, { side: THREE.DoubleSide }));
  scene.add(out.carpet);
  // —— ceilings ——
  const K = new Geo(),
    dn = [0, -1, 0];
  K.quad([L.x0, L.h, L.z0], [L.x1, L.h, L.z0], [L.x1, L.h, L.z1], [L.x0, L.h, L.z1], dn);
  for (let k = 0; k < 4; k++) {
    const a = XL(k),
      b = XL(k) - LAND,
      c = XL(k) - SEG,
      y0 = k * FH + CEIL,
      y1 = (k + 1) * FH + CEIL;
    K.quad([b, y0, ZN], [a, y0, ZN], [a, y0, ZS], [b, y0, ZS], dn);
    const sl = Math.hypot(RUN, FH),
      ny = [-FH / sl, -RUN / sl, 0];
    K.quad([c, y1, ZN], [b, y0, ZN], [b, y0, ZS], [c, y1, ZS], ny);
  }
  K.quad(
    [XEND, y4 + CEIL, ZN],
    [X4, y4 + CEIL, ZN],
    [X4, y4 + CEIL, ZS],
    [XEND, y4 + CEIL, ZS],
    dn,
  );
  K.quad(
    [XROOM, y4 + CEIL, rz0],
    [XEND, y4 + CEIL, rz0],
    [XEND, y4 + CEIL, rz1],
    [XROOM, y4 + CEIL, rz1],
    dn,
  );
  out.ceil = K.mesh(mat(CEIL_FS, {}, { side: THREE.DoubleSide }));
  scene.add(out.ceil);
  // —— tube battens ——
  const B = new Geo();
  for (const Lt of LIGHTS) {
    if (Lt.alongX) {
      const xa = Lt.x - 0.6,
        xb = Lt.x + 0.6,
        ya = ceilAt(xa) - 0.03,
        yb = ceilAt(xb) - 0.03;
      B.quad(
        [xa, ya, Lt.z - 0.06],
        [xa, ya, Lt.z + 0.06],
        [xb, yb, Lt.z + 0.06],
        [xb, yb, Lt.z - 0.06],
        dn,
      );
    } else {
      const y = L.h - 0.03;
      B.quad(
        [Lt.x - 0.06, y, Lt.z - 0.6],
        [Lt.x + 0.06, y, Lt.z - 0.6],
        [Lt.x + 0.06, y, Lt.z + 0.6],
        [Lt.x - 0.06, y, Lt.z + 0.6],
        dn,
      );
    }
  }
  // battens use their own uv: rebuild so v runs along the tube
  out.lampMat = mat(
    LAMP_FS,
    { map: { value: T.lamp }, uEmit: { value: 4.0 } },
    { side: THREE.DoubleSide },
  );
  out.lamps = B.mesh(out.lampMat);
  scene.add(out.lamps);
  return out;
}

// Props: the entrance, the street, the front desk and everything on it and behind it, signs, doors, the room
export function buildProps(scene) {
  const out = { aoHide: [] };
  const wood = paint({ color: "#4a2e1a", shin: 40, spec: 0.08 }),
    top = paint({ color: "#6d4a2c", shin: 60, spec: 0.16 }),
    metal = paint({ color: "#2b2b28", shin: 50, spec: 0.2 }),
    brass = paint({ color: "#b0904e", shin: 90, spec: 0.6 }),
    dark = paint({ color: "#141311" });
  const add = (o) => (scene.add(o), o);
  const box = (m, x0, y0, z0, x1, y1, z1) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0), m);
    b.position.set((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
    return add(b);
  };
  const Lz0 = LOBBY.z0,
    y4 = 4 * FH;
  // —— entrance: aluminium frames, glass, the street ——
  for (const fx of [-1.24, 0, 1.24])
    box(metal, fx - 0.03, 0, Lz0 - 0.05, fx + 0.03, 2.45, Lz0 + 0.05);
  box(metal, -1.25, 2.4, Lz0 - 0.05, 1.25, 2.46, Lz0 + 0.05);
  box(metal, -1.25, 0, Lz0 - 0.05, 1.25, 0.1, Lz0 + 0.05);
  box(metal, -1.0, 1.02, Lz0 - 0.07, -0.08, 1.06, Lz0 - 0.03);
  box(metal, 0.08, 1.02, Lz0 - 0.07, 1.0, 1.06, Lz0 - 0.03);
  const lc = document.createElement("canvas");
  lc.width = 1024;
  lc.height = 512;
  {
    const x = lc.getContext("2d");
    x.translate(1024, 0);
    x.scale(-1, 1); // painted on the outside: seen mirrored from the lobby
    x.fillStyle = "rgba(235,230,210,1)";
    x.textAlign = "center";
    x.font = "700 92px 'Noto Sans Ethiopic'";
    x.fillText("ሆቴል", 512, 190);
    x.font = "700 64px 'IBM Plex Sans Condensed'";
    x.fillText("H O T E L", 512, 280);
  }
  const lt = new THREE.CanvasTexture(lc);
  const glass = mat(GLASS_FS, { map: { value: lt } }, { transparent: true, depthWrite: false });
  out.glass = add(plane(2.44, 2.3, glass, 0, 1.25, Lz0 + 0.01));
  out.aoHide.push(out.glass);
  const stM = mat(STREET_FS, { map: { value: TX.street() }, uStreetI: { value: 1.0 } });
  out.streetM = stM;
  out.street = add(plane(16, 8, stM, 0, 3.3, -14));
  out.aoHide.push(out.street);
  const pave = paint({ color: "#2a2926", shin: 30, spec: 0.25 });
  const pv = add(plane(16, 7, pave, 0, -0.02, -10.5, 0, -Math.PI / 2));
  out.aoHide.push(pv);
  // —— lobby furniture: a wall clock over the door, a bench, a snake plant, a faded picture ——
  {
    const fc = document.createElement("canvas");
    fc.width = fc.height = 256;
    const x = fc.getContext("2d");
    x.fillStyle = "#e9e4d2";
    x.beginPath();
    x.arc(128, 128, 124, 0, 7);
    x.fill();
    x.fillStyle = "#1d1b17";
    for (let k = 0; k < 60; k++) {
      const a = (k / 60) * Math.PI * 2,
        r0 = k % 5 ? 112 : 100;
      x.save();
      x.translate(128 + Math.sin(a) * ((r0 + 118) / 2), 128 - Math.cos(a) * ((r0 + 118) / 2));
      x.rotate(a);
      x.fillRect(-(k % 5 ? 1 : 3), -(118 - r0) / 2, k % 5 ? 2 : 6, 118 - r0);
      x.restore();
    }
    x.font = "700 30px 'IBM Plex Sans Condensed'";
    x.textAlign = "center";
    x.textBaseline = "middle";
    for (let h = 1; h <= 12; h++) {
      const a = (h / 12) * Math.PI * 2;
      x.fillText(String(h), 128 + Math.sin(a) * 80, 130 - Math.cos(a) * 80);
    }
    const ft = new THREE.CanvasTexture(fc);
    ft.colorSpace = THREE.SRGBColorSpace;
    const cg = new THREE.Group();
    cg.position.set(0, 2.74, Lz0 + WT / 2 + 0.03);
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.05, 32), dark);
    rim.rotation.x = Math.PI / 2;
    cg.add(rim);
    cg.add(
      plane(0.32, 0.32, paint({ map: ft, shin: 60, spec: 0.15, alphaTest: 0.5 }), 0, 0, 0.026),
    );
    const hand = (len, w) => {
      const g = new THREE.Group();
      const b = new THREE.Mesh(new THREE.BoxGeometry(w, len, 0.004), dark);
      b.position.y = len / 2 - 0.015;
      g.add(b);
      g.position.z = 0.03;
      cg.add(g);
      return g;
    };
    out.clockH = hand(0.085, 0.012);
    out.clockM = hand(0.125, 0.008);
    add(cg);
  }
  for (let k = 0; k < 4; k++)
    box(wood, -3.5, 0.42 + k * 0.0, Lz0 + 0.12 + k * 0.1, -1.7, 0.46, Lz0 + 0.2 + k * 0.1);
  box(wood, -3.5, 0.46, Lz0 + 0.1, -1.7, 0.9, Lz0 + 0.14);
  for (const bx of [-3.45, -1.75]) box(dark, bx - 0.03, 0, Lz0 + 0.12, bx + 0.03, 0.42, Lz0 + 0.48);
  {
    const pot = new THREE.Mesh(
      new THREE.CylinderGeometry(0.2, 0.15, 0.42, 20),
      paint({ color: "#7a4a2e", shin: 20, spec: 0.05 }),
    );
    pot.position.set(2.3, 0.21, Lz0 + 0.45);
    add(pot);
    const leaf = paint({ color: "#3f5f34", shin: 30, spec: 0.08, side: THREE.DoubleSide });
    const R = mulberry(31);
    for (let k = 0; k < 11; k++) {
      const h = 0.55 + R() * 0.45,
        l = new THREE.Mesh(new THREE.PlaneGeometry(0.06, h), leaf);
      l.position.set(2.3 + (R() - 0.5) * 0.22, 0.42 + h / 2, Lz0 + 0.45 + (R() - 0.5) * 0.2);
      l.rotation.set((R() - 0.5) * 0.3, R() * 3, (R() - 0.5) * 0.35);
      add(l);
    }
  }
  {
    const pc = document.createElement("canvas");
    pc.width = 400;
    pc.height = 280;
    const x = pc.getContext("2d"),
      R = mulberry(8);
    const sky = x.createLinearGradient(0, 0, 0, 280);
    sky.addColorStop(0, "#a9b4a4");
    sky.addColorStop(1, "#d8cfae");
    x.fillStyle = sky;
    x.fillRect(0, 0, 400, 280);
    x.fillStyle = "#7d8a74";
    x.beginPath();
    x.moveTo(0, 190);
    for (let i = 0; i <= 20; i++)
      x.lineTo(i * 20, 150 + Math.sin(i * 0.7) * 20 - (i > 8 && i < 13 ? 30 : 0) + R() * 8);
    x.lineTo(400, 280);
    x.lineTo(0, 280);
    x.fill();
    x.fillStyle = "#5c6650";
    x.fillRect(0, 230, 400, 50);
    x.fillStyle = "rgba(200,180,120,.25)";
    x.fillRect(0, 0, 400, 280);
    const pt = new THREE.CanvasTexture(pc);
    pt.colorSpace = THREE.SRGBColorSpace;
    box(dark, 1.95, 1.55, Lz0 + WT / 2, 3.15, 2.4, Lz0 + WT / 2 + 0.03);
    add(plane(1.1, 0.77, paint({ map: pt }), 2.55, 1.975, Lz0 + WT / 2 + 0.032));
  }
  // —— front desk ——
  box(wood, -2.2, 0, -0.3, 1.8, 1.05, 0.25);
  box(top, -2.25, 1.05, -0.38, 1.85, 1.1, 0.32);
  // ledger, open on the counter in front of the camera
  out.ledgerTex = [TX.ledger(null), TX.ledger("Dawit Mekonnen")];
  out.ledgerM = paint({ map: out.ledgerTex[0], shin: 10, spec: 0.03 });
  add(plane(0.6, 0.42, out.ledgerM, 0, 1.104, -0.12, 0, -Math.PI / 2));
  // the bell
  const bell = new THREE.Group();
  bell.position.set(0.42, 1.1, -0.25);
  const bb = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 0.015, 24), dark);
  bb.position.y = 0.008;
  const bd = new THREE.Mesh(
    new THREE.SphereGeometry(0.04, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2),
    brass,
  );
  bd.position.y = 0.016;
  const bn = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.02, 8), brass);
  bn.position.y = 0.064;
  bell.add(bb, bd, bn);
  add(bell);
  // radio
  box(paint({ color: "#3a2f24", shin: 20, spec: 0.05 }), 1.15, 1.1, -0.2, 1.45, 1.27, -0.06);
  box(paint({ color: "#8c8676" }), 1.18, 1.13, -0.205, 1.32, 1.24, -0.2);
  // —— back wall: switchboard, phone, key rack, rules ——
  const zb = LOBBY.z1 - WT / 2;
  box(wood, -1.95, 1.1, zb - 0.1, -1.25, 1.6, zb);
  add(plane(0.66, 0.46, paint({ map: TX.switchboard() }), -1.6, 1.35, zb - 0.102, Math.PI));
  // the plane faces north (turned π), so texture u runs east → west
  out.lamp404 = new THREE.Mesh(
    new THREE.SphereGeometry(0.013, 12, 8),
    paint({ color: "#ff1a10", emit: 0 }),
  );
  out.lamp404.position.set(
    -1.6 + 0.33 - TX.LAMP404.u * 0.66,
    1.35 + 0.23 - TX.LAMP404.v * 0.46,
    zb - 0.104,
  );
  add(out.lamp404);
  out.redPos = out.lamp404.position.clone().add(new THREE.Vector3(0, 0, -0.03));
  box(wood, -1.95, 1.0, zb - 0.26, -1.25, 1.03, zb);
  out.phone = new THREE.Group();
  const pb = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.07, 0.18), dark);
  pb.position.set(0, 0.035, 0);
  out.phone.add(pb);
  // handset: grip along local y, ear and mouth cups hanging below (local −x is down once it lies on the cradle)
  const hm = paint({ color: "#2b2825", shin: 70, spec: 0.35 });
  out.handset = new THREE.Group();
  out.handset.add(new THREE.Mesh(new THREE.CapsuleGeometry(0.026, 0.17, 4, 10), hm));
  for (const sy of [-1, 1]) {
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.03, 0.05, 14), hm);
    cup.rotation.z = Math.PI / 2;
    cup.position.set(-0.03, sy * 0.095, 0);
    out.handset.add(cup);
  }
  out.handset.rotation.z = Math.PI / 2;
  out.handset.position.set(0, 0.09, 0);
  out.phone.add(out.handset);
  out.phone.position.set(-1.6, 1.03, zb - 0.13);
  add(out.phone);
  box(wood, -0.8, 1.15, zb - 0.03, 0.6, 1.85, zb);
  add(
    plane(
      1.4,
      0.7,
      paint({ map: TX.keyRack(), shin: 30, spec: 0.05 }),
      -0.1,
      1.5,
      zb - 0.032,
      Math.PI,
    ),
  );
  out.key = new THREE.Group();
  out.key.position.set(0.3, 1.11, zb - 0.01);
  const kp = plane(
    0.14,
    0.26,
    paint({ map: TX.key404(), alphaTest: 0.5, shin: 60, spec: 0.3 }),
    0,
    -0.13,
    0,
    Math.PI,
  );
  out.key.add(kp);
  out.key.visible = false;
  add(out.key);
  out.aoHide.push(out.key);
  add(plane(0.32, 0.44, paint({ map: TX.rules() }), 1.11, 1.57, zb - 0.004, Math.PI));
  for (const [px, py, r] of [
    [0.97, 1.78, 0.5],
    [1.25, 1.785, -0.4],
    [0.965, 1.36, -0.5],
    [1.26, 1.355, 0.6],
  ]) {
    const tp = plane(0.06, 0.02, paint({ color: "#d8c98a" }), px, py, zb - 0.006, Math.PI);
    tp.rotation.z = r;
    add(tp);
  }
  // —— the stair: landing doors with enamel signs, the roof door, the painted 4 ——
  const doorM = paint({ map: TX.door(), shin: 40, spec: 0.06 });
  const trim = paint({ color: "#2f3a2a", shin: 30, spec: 0.05 });
  const doorOn = (x, y, side, num, signTex) => {
    // side: -1 = north wall (faces south), +1 = south wall (faces north)
    const g = new THREE.Group();
    const zf = side < 0 ? ZN : ZS;
    g.position.set(x, y, zf);
    g.rotation.y = side < 0 ? 0 : Math.PI;
    const slab = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.08, 0.04), doorM);
    slab.position.set(0, 1.055, 0.02);
    g.add(slab);
    for (const sx of [-0.49, 0.49]) {
      const j = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.16, 0.05), trim);
      j.position.set(sx, 1.08, 0.025);
      g.add(j);
    }
    const hd = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.08, 0.05), trim);
    hd.position.set(0, 2.14, 0.025);
    g.add(hd);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), brass);
    knob.position.set(0.34, 1.0, 0.07);
    g.add(knob);
    if (num)
      g.add(plane(0.16, 0.08, paint({ map: TX.plate(num), shin: 60, spec: 0.25 }), 0, 1.55, 0.041));
    if (signTex) g.add(plane(0.36, 0.234, paint({ map: signTex }), 0, 2.42, 0.004));
    add(g);
    return g;
  };
  for (const k of [1, 2, 3]) doorOn(XL(k) - 1.1, k * FH, 1, null, TX.floorSign(String(k), "ፎቅ"));
  doorOn(XL(3) - 1.1, 3 * FH, -1, null, TX.floorSign("ROOF", "ወደ ጣሪያ"));
  add(
    plane(
      0.75,
      0.94,
      paint({ map: TX.painted4(), alphaTest: 0.08 }),
      X4 - 1.1,
      y4 + 1.45,
      ZS - 0.004,
      Math.PI,
    ),
  );
  // —— fourth-floor corridor ——
  doorOn(-39.8, 4 * FH, -1, 401);
  doorOn(-42.2, 4 * FH, 1, 402);
  doorOn(-44.6, 4 * FH, -1, 403);
  // 404: hinged on its north jamb, opening into the room
  out.door404 = new THREE.Group();
  out.door404.position.set(XEND, 4 * FH, -5.35);
  const s404 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.08, 0.88), doorM);
  s404.position.set(-0.02, 1.055, 0.45);
  out.door404.add(s404);
  const pl = plane(
    0.16,
    0.08,
    paint({ map: TX.plate(404), shin: 60, spec: 0.25 }),
    0.002,
    1.55,
    0.45,
    Math.PI / 2,
  );
  out.door404.add(pl);
  const kb = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), brass);
  kb.position.set(0.03, 1.0, 0.8);
  out.door404.add(kb);
  add(out.door404);
  for (const zz of [-5.39, -4.41])
    box(trim, XEND - 0.02, 4 * FH, zz - 0.04, XEND + 0.1, 4 * FH + 2.16, zz + 0.04);
  box(trim, XEND - 0.02, 4 * FH + 2.1, -5.43, XEND + 0.1, 4 * FH + 2.18, -4.37);
  // —— room 404 ——
  const sheet = paint({ map: TX.cloth(7, false) }),
    blanketM = paint({ map: TX.blanket() });
  box(wood, XROOM + 0.05, y4, -5.85, -50.4, y4 + 0.35, -3.95); // bed frame
  box(wood, XROOM + 0.02, y4, -5.9, XROOM + 0.1, y4 + 1.05, -3.9); // headboard
  box(sheet, XROOM + 0.1, y4 + 0.35, -5.8, -50.42, y4 + 0.52, -4.0); // mattress
  box(blanketM, -51.5, y4 + 0.52, -5.82, -50.38, y4 + 0.555, -3.98);
  box(sheet, XROOM + 0.15, y4 + 0.52, -5.6, -51.85, y4 + 0.62, -4.2); // pillow
  out.netela = box(
    paint({ map: TX.cloth(3, true) }),
    -50.95,
    y4 + 0.555,
    -5.1,
    -50.55,
    y4 + 0.61,
    -4.7,
  );
  box(wood, -51.9, y4, ROOMZ[1] - 0.6, -50.8, y4 + 1.95, ROOMZ[1] - 0.05); // wardrobe
  box(
    paint({ color: "#2a1a0f" }),
    -51.36,
    y4 + 0.1,
    ROOMZ[1] - 0.62,
    -51.34,
    y4 + 1.85,
    ROOMZ[1] - 0.6,
  );
  box(wood, -48.6, y4, -6.9, -48.15, y4 + 0.45, -6.45); // chair
  box(wood, -48.6, y4 + 0.45, -6.9, -48.56, y4 + 0.95, -6.45);
  // window: frame + glass, night beyond
  box(
    paint({ color: "#2b2620" }),
    -50.62,
    y4 + 0.93,
    ROOMZ[0] - 0.06,
    -49.18,
    y4 + 0.97,
    ROOMZ[0] + 0.1,
  );
  box(
    paint({ color: "#2b2620" }),
    -49.92,
    y4 + 0.95,
    ROOMZ[0] - 0.02,
    -49.88,
    y4 + 2.15,
    ROOMZ[0] + 0.02,
  );
  add(plane(1.4, 1.2, paint({ color: "#0b0d10", emit: 0.4 }), -49.9, y4 + 1.55, ROOMZ[0] - 0.03));
  // the dead bulb
  box(paint({ color: "#111" }), -49.905, y4 + 2.6, -4.905, -49.895, y4 + CEIL, -4.895);
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.045, 12, 8),
    paint({ color: "#bdb8a8", shin: 80, spec: 0.4 }),
  );
  bulb.position.set(-49.9, y4 + 2.56, -4.9);
  add(bulb);
  return out;
}
