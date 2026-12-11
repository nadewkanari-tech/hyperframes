// Space: an endless hotel corridor (doors both sides, numbered), lit by one row of recessed panels stored in a data texture
import * as THREE from "three";
import { mulberry, hash } from "/core/lib.js";
import * as TX from "./tex.js";

export const H = 2.6; // ceiling height
export const LX = 2.4,
  LZ = 2.4; // light grid spacing
export const LOX = 0.0,
  LOZ = 1.2; // light grid origin: one row on the corridor centre line
const WT = 0.16;
const LN = 128,
  LOFF = 64;
export const XW = -0.95,
  XE = 0.95; // wall centre lines (inner faces at ±0.87)
export const FACE = 0.87;
export const EXIT = { z: -18.6 };
export const SPILL = { x: -FACE + 0.02, z: -8.0 }; // room 303

// Doors: alternate sides every 3 m, 301 on the west wall
export const DOORS = [];
for (let k = 0; k < 26; k++) DOORS.push({ num: 301 + k, side: k % 2 ? 1 : -1, z: -2.0 - 3 * k });
export const WALLS = [
  { a: "z", c: XW, s0: -90, s1: 2.6 },
  { a: "z", c: XE, s0: -90, s1: 2.6 },
  { a: "x", c: 2.5, s0: XW, s1: XE },
];

// ———————————————————— Light grid data ————————————————————
export const lightData = new Float32Array(LN * LN * 4);
export const lightTex = new THREE.DataTexture(lightData, LN, LN, THREE.RGBAFormat, THREE.FloatType);
lightTex.magFilter = lightTex.minFilter = THREE.NearestFilter;
export const LIGHTS = [];
{
  const R = mulberry(303);
  for (let j = -LOFF; j < LOFF; j++) {
    const x = LOX,
      z = LZ * j + LOZ;
    if (z > 2 || z < -88) continue;
    const r = R(),
      warm = (R() - 0.5) * 0.14,
      green = R() * 0.08;
    let kind = "ok";
    if (z < -30) kind = r < 0.25 ? "dead" : r < 0.35 ? "flicker" : "ok";
    if (z < -42) kind = r < 0.55 ? "dead" : "dim";
    if (z < -60) kind = "dim";
    if (Math.abs(z + 13.2) < 0.5) kind = "flicker";
    if (Math.abs(z - EXIT.z) < 1.3) kind = "dead"; // the red sign glows in a dark stretch
    const base = kind === "dead" ? 0 : kind === "dim" ? 0.08 + R() * 0.06 : 0.85 + R() * 0.3;
    LIGHTS.push({
      i: 0,
      j,
      x,
      z,
      base,
      col: [1 + warm, 1 + green, 0.82 - warm * 0.6],
      kind,
      ph: R() * 100,
    });
  }
}
export function updateLights(t, g = 1, extra = null) {
  lightData.fill(0);
  for (const L of LIGHTS) {
    let k = L.base;
    if (L.kind === "flicker") {
      const s = Math.floor(t * 24 + L.ph),
        h1 = hash(s * 1.7 + L.ph),
        h2 = hash(Math.floor(t * 1.3 + L.ph));
      k *= h2 < 0.35 ? (h1 < 0.5 ? 0.15 : 0.9) : 1.0;
    }
    if (extra) k = extra(L, t, k);
    const o = ((L.j + LOFF) * LN + (L.i + LOFF)) * 4;
    lightData[o] = L.col[0] * k * g;
    lightData[o + 1] = L.col[1] * k * g;
    lightData[o + 2] = L.col[2] * k * g;
    lightData[o + 3] = 1;
  }
  lightTex.needsUpdate = true;
}

// ———————————————————— Shaders ————————————————————
export const U = {
  uLights: { value: lightTex },
  uAmb: { value: 0.16 },
  uI: { value: 2.2 },
  uExitPos: { value: new THREE.Vector3(0, 2.2, EXIT.z) },
  uExitI: { value: 0.0 },
  uFogCol: { value: new THREE.Color(0.14, 0.15, 0.085) },
  uFogD: { value: 0.032 },
  uFogG: { value: 1 },
  uTime: { value: 0 },
  uSpill: { value: 0 },
  uFL: { value: 0 },
  uFR: { value: 0 },
};
const VS = `
varying vec3 vW; varying vec3 vN; varying vec2 vUv;
void main(){ vec4 w = modelMatrix * vec4(position, 1.); vW = w.xyz; vN = normalize(mat3(modelMatrix) * normal); vUv = uv;
  gl_Position = projectionMatrix * viewMatrix * w; }`;
const COMMON = `
uniform sampler2D uLights; uniform float uAmb, uI, uExitI, uFogD, uFogG, uTime, uSpill, uFL, uFR; uniform vec3 uExitPos, uFogCol;
varying vec3 vW; varying vec3 vN; varying vec2 vUv;
float h21(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float vn(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.-2.*f);
  return mix(mix(h21(i), h21(i+vec2(1,0)), f.x), mix(h21(i+vec2(0,1)), h21(i+vec2(1,1)), f.x), f.y); }
float fbm(vec2 p){ float a = .5, s = 0.; for (int k = 0; k < 5; k++){ s += a * vn(p); p = p * 2.03 + 17.1; a *= .5; } return s; }
// Light-grid lighting: the 5×5 surrounding lights (each approximated as a downward-facing area light), plus a "bounce light" that follows the local brightness
void lightAt(vec3 P, vec3 N, vec3 V, float shin, out vec3 dif, out vec3 spc, out vec3 amb){
  dif = vec3(0); spc = vec3(0); amb = vec3(0);
  float gi = floor((P.x - ${LOX.toFixed(2)}) / ${LX.toFixed(2)} + .5), gj = floor((P.z - ${LOZ.toFixed(2)}) / ${LZ.toFixed(2)} + .5);
  for (int di = -2; di <= 2; di++) for (int dj = -2; dj <= 2; dj++) {
    float i = gi + float(di), j = gj + float(dj);
    vec4 L = texture2D(uLights, (vec2(i, j) + ${LOFF}.5) / ${LN}.);
    if (L.a < .5) continue;
    vec3 lp = vec3(i * ${LX.toFixed(2)} + ${LOX.toFixed(2)}, ${(H - 0.02).toFixed(2)}, j * ${LZ.toFixed(2)} + ${LOZ.toFixed(2)});
    vec3 d = lp - P; float d2 = dot(d, d); vec3 l = d * inversesqrt(d2);
    float emit = .3 + .7 * max(l.y, 0.);
    float ndl = max(dot(N, l), 0.);
    dif += L.rgb * ndl * emit / (d2 + .3);
    if (shin > 0.) { vec3 hv = normalize(l + V); spc += L.rgb * pow(max(dot(N, hv), 0.), shin) * emit / (d2 + .3); }
    vec2 dh = d.xz; amb += L.rgb / (dot(dh, dh) + 3.);
  }
  dif *= uI; spc *= uI; amb *= uAmb;
  // Red light from the exit sign
  if (uExitI > 0.) { vec3 d = uExitPos - P; float d2 = dot(d, d); vec3 l = d * inversesqrt(d2);
    dif += vec3(1., .08, .04) * uExitI * (max(dot(N, l), 0.) * .9 + .04) / (d2 + .15); }
}
vec3 fog(vec3 c, vec3 P){ float d = length(P - cameraPosition); float f = 1. - exp(-d * uFogD); return mix(c, uFogCol * uFogG, f); }
// Fog colour follows the local brightness: where the lights are dead the fog is dark too (only then is the silhouette "a hole in the light")
vec3 fogA(vec3 c, vec3 P, vec3 a){ float d = length(P - cameraPosition); float f = 1. - exp(-d * uFogD);
  float k = clamp(dot(a, vec3(.333)) / (.2 * uAmb / .16), .15, 1.25); return mix(c, uFogCol * uFogG * k, f); }
`;
function mat(frag, extraU = {}, defs = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { ...U, ...extraU },
    vertexShader: VS,
    fragmentShader: COMMON + frag,
    defines: defs,
  });
}

// Walls: wallpaper (world-space UVs chosen by normal) + fading differences between widths + water stains + skirting board
const WALL_FS = `
uniform sampler2D map;
void main(){
  vec3 N = normalize(vN); vec3 V = normalize(cameraPosition - vW);
  float u = abs(N.x) > .5 ? vW.z * sign(N.x) : -vW.x * sign(N.z);
  float roll = floor(u / .53);
  vec3 alb = texture2D(map, vec2(u / .53, vW.y / .53)).rgb;
  alb *= .92 + .12 * h21(vec2(roll, 3.1));                       // each wallpaper width fades by a different amount
  float st = fbm(vec2(u * .9, vW.y * 1.4) + 5.);               // large stains
  alb *= mix(vec3(1.), vec3(.82, .74, .55), smoothstep(.55, .78, st) * .8);
  float wmask = smoothstep(.45, .65, fbm(vec2(u * .23, 7.)));   // only some wall sections have water stains
  float wet = (fbm(vec2(u * .8, 3.)) * .5 + .05) * wmask;       // water stains at the foot of the wall (tide marks at varying heights)
  float tide = smoothstep(wet + .05, wet - .06, vW.y) * wmask;
  alb *= mix(vec3(1.), vec3(.74, .63, .42), tide * .55);
  alb *= 1. - .2 * smoothstep(.04, 0., abs(vW.y - wet)) * step(.15, wet);   // dark edge of the tide mark
  alb *= mix(vec3(1.), vec3(.86, .8, .62), smoothstep(${(H - 0.35).toFixed(2)}, ${H.toFixed(2)}, vW.y) * .6); // nicotine yellow below the ceiling
  // Lifting seams: a thin dark line at the width edge + a little light beside it
  float sx = fract(u / .53) * .53;
  alb *= 1. - .4 * smoothstep(.008, 0., sx) * step(.3, h21(vec2(roll, 7.)));
  alb *= 1. + .12 * smoothstep(.012, .004, abs(sx - .012)) * step(.3, h21(vec2(roll, 7.)));
  // On a few widths the seam lifts in the upper half: showing the whitish paper back (a triangle) + a shadow under it
  if (h21(vec2(roll, 11.)) > .93) {
    float y0 = ${(H - 0.3).toFixed(2)} - 1.1 * h21(vec2(roll, 13.)), k = clamp((vW.y - y0) / (${H.toFixed(2)} - y0), 0., 1.);
    float wpe = .075 * k * (vW.y > y0 ? 1. : 0.);
    float tri = step(sx, wpe);
    alb = mix(alb, vec3(.8, .75, .58), tri * .9);
    alb *= 1. - .4 * smoothstep(.025, 0., sx - wpe) * step(wpe, sx) * step(.001, wpe);
  }
  // Occasional small stains (very few)
  float sp = vn(vec2(u * 3.1, vW.y * 3.1) + 40.);
  alb *= 1. - .22 * smoothstep(.86, .93, sp) * step(.6, h21(vec2(floor(u / 2.), 9.)));
  // Skirting board
  if (vW.y < .1) alb = vec3(.30, .24, .15) * (.9 + .1 * vn(vec2(u * 30., 1.)));
  vec3 d, s, a; lightAt(vW + N * .02, N, V, 0., d, s, a);
  vec3 c = alb * (d + a);
  gl_FragColor = vec4(fogA(c, vW, a), 1.);
}`;
// Carpet: pile + damp, darkened patches (darker and shinier) + dirtier near the walls
const FLOOR_FS = `
uniform sampler2D map;
void main(){
  vec3 N = vec3(0, 1, 0); vec3 V = normalize(cameraPosition - vW);
  vec3 alb = texture2D(map, vW.xz / .9).rgb;
  alb *= .9 + .2 * vn(vW.xz * 1.3);
  float damp = smoothstep(.5, .68, fbm(vW.xz * .45 + 3.));
  alb *= mix(1., .6, damp);
  alb = mix(alb, alb * vec3(.95, .9, .8), smoothstep(.6, .8, fbm(vW.xz * 1.1)) * .5);
  alb *= .88 + .24 * fbm(vW.xz * 7.);                                          // close-up pile mottling
  alb *= 1. - .16 * smoothstep(.64, .72, fbm(vW.xz * 2.3 + 11.));                 // small damp prints
  vec3 d, s, a; lightAt(vW, N, V, 22., d, s, a);
  vec3 c = alb * (d + a * .7) + s * (.012 + .09 * damp) * vec3(1., .95, .8);
  if (uSpill > 0.) {
    float dx = vW.x - ${SPILL.x.toFixed(3)}, dz = vW.z - ${SPILL.z.toFixed(3)};
    float wdt = .42 + dx * .55;
    float sp = uSpill * exp(-dx * 4.) * (1. - smoothstep(wdt - .06, wdt + .03, abs(dz))) * step(0., dx);
    float sw = .045 + dx * .12;
    float q1 = (dz + .12 + dx * .05) / sw, q2 = (dz - .12 - dx * .05) / sw;
    float sh = 1. - .92 * uFL * exp(-q1 * q1) - .92 * uFR * exp(-q2 * q2);
    c += (alb + .06) * vec3(1., .78, .5) * sp * max(sh, 0.) * 4.;
  }
  gl_FragColor = vec4(fogA(c, vW, a), 1.);
}`;
// Ceiling: mineral-fibre tiles + T-bar grid + yellow-brown water stains on a few tiles
const CEIL_FS = `
uniform sampler2D map;
void main(){
  vec3 N = vec3(0, -1, 0); vec3 V = normalize(cameraPosition - vW);
  vec2 q = vec2((vW.x + .2) / 1.2, (vW.z - 1.2) / 1.2);
  vec3 alb = texture2D(map, q).rgb;
  vec2 tile = floor(vec2((vW.x + .2) / .6, (vW.z - 1.2) / 1.2));
  float hs = h21(tile);
  alb *= .95 + .08 * hs;
  vec2 f0 = fract(vec2((vW.x + .2) / .6, (vW.z - 1.2) / 1.2));
  bool inner = f0.x > .03 && f0.x < .97 && f0.y > .015 && f0.y < .985;
  float kind = h21(tile + 71.);
  bool missing = kind > .992 && inner, vent = kind > .972 && kind <= .992, yell = kind > .93 && kind <= .972;
  if (yell) alb *= mix(vec3(.93, .86, .7), vec3(.8, .68, .45), smoothstep(.2, .5, length(f0 - .5)));   // whole tile yellowed
  if (vent) { vec2 g = (f0 - .5) * vec2(1., 2.); float sq = step(max(abs(g.x), abs(g.y)), .38);          // return-air vent: square grille
    float slot = step(.5, fract(g.y * 11.)); alb = mix(alb, mix(vec3(.2, .19, .16), vec3(.78, .76, .7), slot), sq);
    alb *= 1. - .3 * sq * step(.34, max(abs(g.x), abs(g.y))); }
  if (hs > .93 && !vent && !missing) { vec2 f = fract(vec2((vW.x + .2) / .6, (vW.z - 1.2) / 1.2)) - .5; f.x *= .5;
    float r = length(f + (vec2(h21(tile + 3.), h21(tile + 5.)) - .5) * .3); float ring = smoothstep(.22, .19, r) * (.5 + .5 * smoothstep(.12, .2, r));
    alb *= mix(vec3(1.), vec3(.72, .58, .34), ring * .8); }
  vec3 d, s, a; lightAt(vW - vec3(0, .05, 0), N, V, 0., d, s, a);
  vec3 c = alb * (d * .55 + a * 1.05);
  if (missing) c = vec3(.012, .01, .008) * (1. + 2. * smoothstep(.3, .0, min(min(f0.x, 1. - f0.x), min(f0.y, 1. - f0.y) * 2.)));   // a tile missing: a black hole, with a tiny bit of light at the edge
  gl_FragColor = vec4(fogA(c, vW, a), 1.);
}`;
// Fluorescent panels: emissive area = texture brightness × each light's own colour and brightness
const TROF_FS = `
uniform sampler2D map; uniform float uEmit;
void main(){
  vec2 cell = vec2(floor((vW.x - ${LOX.toFixed(2)}) / ${LX.toFixed(2)} + .5), floor((vW.z - ${LOZ.toFixed(2)}) / ${LZ.toFixed(2)} + .5));
  vec4 L = texture2D(uLights, (cell + ${LOFF}.5) / ${LN}.);
  vec3 tx = texture2D(map, vUv).rgb;
  float glow = smoothstep(.75, .95, dot(tx, vec3(.33)));
  vec3 c = mix(tx * .25 * (L.rgb * .3 + .05), tx * L.rgb * uEmit, glow);
  gl_FragColor = vec4(fog(c, vW), 1.);
}`;
// Generic: diffuse objects with a texture or flat colour (notices, corkboard, door, sockets, shoes and trousers…)
const PAINT_FS = `
uniform sampler2D map; uniform vec3 color; uniform float useMap, shin, spec, emit;
void main(){
  vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N; vec3 V = normalize(cameraPosition - vW);
  vec3 alb = color; if (useMap > .5) alb *= texture2D(map, vUv).rgb;
  vec3 d, s, a; lightAt(vW + N * .02, N, V, shin, d, s, a);
  vec3 c = alb * (d + a) + s * spec + alb * emit;
  gl_FragColor = vec4(fogA(c, vW, a), 1.);
}`;
// Silhouette: alpha test, takes almost no light (only a tiny bit), takes fog
const SIL_FS = `
uniform sampler2D map;
void main(){
  vec4 tx = texture2D(map, vUv); if (tx.a < .5) discard;
  vec3 N = normalize(vN); vec3 V = normalize(cameraPosition - vW);
  vec3 d, s, a; lightAt(vW + N * .05, N, V, 0., d, s, a);
  vec3 c = vec3(.012, .011, .009) * (d + a);
  gl_FragColor = vec4(fogA(c, vW, a), 1.);
}`;
export function silhouetteMat(map) {
  const m = mat(SIL_FS, { map: { value: map } });
  m.side = THREE.DoubleSide;
  return m;
}
export function paint(o = {}) {
  return mat(PAINT_FS, {
    map: { value: o.map || null },
    color: { value: new THREE.Color(o.color ?? "#ffffff") },
    useMap: { value: o.map ? 1 : 0 },
    shin: { value: o.shin ?? 0 },
    spec: { value: o.spec ?? 0 },
    emit: { value: o.emit ?? 0 },
  });
}

// ———————————————————— Geometry ————————————————————
function boxInto(pos, nor, uv, x0, y0, z0, x1, y1, z1) {
  const g = new THREE.BoxGeometry(x1 - x0, y1 - y0, z1 - z0);
  g.translate((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2);
  const ni = g.toNonIndexed();
  pos.push(...ni.attributes.position.array);
  nor.push(...ni.attributes.normal.array);
  uv.push(...ni.attributes.uv.array);
}
function merged(pos, nor, uv) {
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  return g;
}

export function buildWorld(scene) {
  const T = { wall: TX.wallpaper(), carpet: TX.carpet(), ceil: TX.ceiling(), trof: TX.troffer() };
  const P = [],
    N = [],
    UV = [];
  for (const w of WALLS) {
    if (w.a === "x") boxInto(P, N, UV, w.s0, 0, w.c - WT / 2, w.s1, H, w.c + WT / 2);
    else boxInto(P, N, UV, w.c - WT / 2, 0, w.s0, w.c + WT / 2, H, w.s1);
  }
  const walls = new THREE.Mesh(merged(P, N, UV), mat(WALL_FS, { map: { value: T.wall } }));
  scene.add(walls);
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(4, 100),
    mat(FLOOR_FS, { map: { value: T.carpet } }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(0, 0, -44);
  scene.add(floor);
  const ceil = new THREE.Mesh(
    new THREE.PlaneGeometry(4, 100),
    mat(CEIL_FS, { map: { value: T.ceil } }),
  );
  ceil.rotation.x = Math.PI / 2;
  ceil.position.set(0, H, -44);
  scene.add(ceil);
  const tp = [],
    tn = [],
    tu = [];
  for (const L of LIGHTS) {
    const x0 = L.x - 0.3,
      x1 = L.x + 0.3,
      z0 = L.z - 0.6,
      z1 = L.z + 0.6,
      y = H - 0.004;
    tp.push(x0, y, z0, x1, y, z0, x1, y, z1, x0, y, z0, x1, y, z1, x0, y, z1);
    for (let k = 0; k < 6; k++) tn.push(0, -1, 0);
    tu.push(0, 0, 1, 0, 1, 1, 0, 0, 1, 1, 0, 1);
  }
  const trofMat = mat(TROF_FS, { map: { value: T.trof }, uEmit: { value: 5.0 } });
  const trof = new THREE.Mesh(merged(tp, tn, tu), trofMat);
  scene.add(trof);
  return { walls, floor, ceil, trof, trofMat, T };
}

// Props: doors with plates and flag signs, the notice, the hanging exit sign, the light under 303
export function buildProps(scene) {
  const out = { flags: [] };
  const doorT = TX.door(),
    doorM = paint({ map: doorT, shin: 40, spec: 0.06 });
  const trimM = paint({ color: "#3a3a22", shin: 30, spec: 0.05 }),
    knobM = paint({ color: "#b4955a", shin: 80, spec: 0.5 });
  const f303 = TX.flag(303);
  out.flag303 = f303;
  for (const d of DOORS) {
    const s = d.side,
      xf = s * FACE; // wall face
    const g = new THREE.Group();
    g.position.set(xf, 0, d.z);
    g.rotation.y = s < 0 ? Math.PI / 2 : -Math.PI / 2; // local +z = into the corridor
    const slab = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2.085, 0.04), doorM);
    slab.position.set(0, 0.015 + 2.085 / 2, 0.02);
    g.add(slab);
    for (const sx of [-0.49, 0.49]) {
      const j = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.16, 0.05), trimM);
      j.position.set(sx, 1.08, 0.025);
      g.add(j);
    }
    const hd = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.08, 0.05), trimM);
    hd.position.set(0, 2.14, 0.025);
    g.add(hd);
    const knob = new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 8), knobM);
    knob.position.set(s < 0 ? 0.34 : -0.34, 1.0, 0.07);
    g.add(knob);
    const pl = new THREE.Mesh(
      new THREE.PlaneGeometry(0.16, 0.08),
      paint({ map: TX.plate(d.num), shin: 60, spec: 0.25 }),
    );
    pl.position.set(0, 1.55, 0.041);
    g.add(pl);
    // flag sign: perpendicular to the wall, above the door frame, numbers on both faces
    const ft = TX.flag(d.num);
    for (const face of [0, 1]) {
      const fm = paint({ map: ft });
      const f = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.16), fm);
      f.position.set(s < 0 ? -0.2 : 0.2, 2.32, 0.24);
      f.rotation.y =
        s < 0 ? (face ? Math.PI / 2 : -Math.PI / 2) : face ? -Math.PI / 2 : Math.PI / 2;
      f.position.x = 0;
      f.position.z = 0.26;
      g.add(f);
      out.flags.push({ m: fm, t: ft, num: d.num });
    }
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.02, 0.46), trimM);
    arm.position.set(0, 2.42, 0.23);
    g.add(arm);
    if (d.num === 303) {
      out.gap = TX.gapCanvas();
      TX.drawGap(out.gap, 1, 0, 0);
      const gm = paint({ map: out.gap.t, color: "#ffffff", emit: 0 });
      out.gapM = gm;
      const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.86, 0.016), gm);
      strip.position.set(0, 0.008, 0.041);
      g.add(strip);
    }
    scene.add(g);
  }
  // Notice beside 301, taped to the wallpaper
  {
    const g = new THREE.Group();
    g.position.set(-FACE + 0.002, 0, -3.3);
    g.rotation.y = Math.PI / 2;
    const sheet = new THREE.Mesh(new THREE.PlaneGeometry(0.34, 0.46), paint({ map: TX.notice() }));
    sheet.position.set(0, 1.4, 0.002);
    sheet.rotation.z = 0.012;
    g.add(sheet);
    for (const [px, py, r] of [
      [-0.15, 1.62, 0.5],
      [0.15, 1.625, -0.4],
      [-0.155, 1.18, -0.5],
      [0.16, 1.175, 0.6],
    ]) {
      const tape = new THREE.Mesh(
        new THREE.PlaneGeometry(0.06, 0.02),
        paint({ color: "#d8c98a", spec: 0.02 }),
      );
      tape.position.set(px, py, 0.004);
      tape.rotation.z = r;
      g.add(tape);
    }
    scene.add(g);
  }
  // Exit sign hanging from the ceiling across the corridor, both faces
  {
    const g = new THREE.Group();
    g.position.set(0, 2.3, EXIT.z);
    const box = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.24, 0.07), paint({ color: "#d9d4c4" }));
    g.add(box);
    const et = TX.exitSign();
    for (const s of [1, -1]) {
      const face = new THREE.Mesh(
        new THREE.PlaneGeometry(0.36, 0.2),
        paint({ map: et, color: "#ffffff", emit: 9 }),
      );
      face.position.z = s * 0.036;
      if (s < 0) face.rotation.y = Math.PI;
      g.add(face);
    }
    const rod = new THREE.Mesh(new THREE.BoxGeometry(0.015, 0.2, 0.015), trimM);
    rod.position.y = 0.2;
    g.add(rod);
    scene.add(g);
  }
  return out;
}
