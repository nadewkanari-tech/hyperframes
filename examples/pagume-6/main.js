// Pagume 6 — Liminal Found Footage
// three.js scene (720×540, 4:3) → GTAO + physical depth of field (autofocus) + bloom → VHS camcorder shader → 1920×1080 pillarboxed
import * as THREE from "three";
import { makePost } from "/core/three/post.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { clamp, seg, ss, lerp, hash, vnoise, env } from "/core/lib.js";
import {
  DUR,
  T,
  LINES,
  POS,
  YAW,
  PITCH,
  HGT,
  FOV,
  FOCUS,
  APER,
  FEAR,
  HANDS,
  TORCH,
  WOMAN,
  clock,
  battery,
} from "./story.js";
import { buildWorld, buildProps, updateLights, U, fy, X0, OLD } from "./world.js";
import { makeWoman } from "./figures.js";
import { VHS } from "./vhs.js";
import { drawOSD } from "./osd.js";
import { buildCaps, drawCaps } from "./subs.js";

const Q = new URLSearchParams(location.search);
const NOSUB = Q.has("nosub"),
  RAW = Q.has("raw");
for (const f of [
  "700 30px 'IBM Plex Sans Condensed'",
  "600 30px 'IBM Plex Sans Condensed'",
  "400 30px 'IBM Plex Sans'",
  "600 30px 'IBM Plex Sans'",
  "700 30px 'IBM Plex Sans'",
  "600 30px 'IBM Plex Mono'",
  "600 30px 'Caveat'",
  "500 30px 'Caveat'",
  "700 30px 'Noto Sans Ethiopic'",
  "600 30px 'Noto Sans Ethiopic'",
])
  await document.fonts.load(
    f,
    f.includes("Ethiopic")
      ? "የሌሊት ተረኛ መመሪያ ቁልፍ ስልክ ጳጉሜ ፮፭ ዓ.ም. እንግዳ ክፍል ሆቴል ሻይ ቡና ፎቅ ወደ ጣሪያ"
      : undefined,
  );

const W = 1920,
  H = 1080,
  SW = 720,
  SH = 540;
const renderer = new THREE.WebGLRenderer({ antialias: false, preserveDrawingBuffer: true });
renderer.setPixelRatio(1);
renderer.setSize(W, H);
renderer.toneMapping = THREE.NeutralToneMapping;
renderer.toneMappingExposure = 0.85;
document.getElementById("stage").appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0, 0, 0);
const camera = new THREE.PerspectiveCamera(40, 4 / 3, 0.03, 160);
camera.rotation.order = "YXZ";
const post = makePost(renderer, scene, camera, SW, SH, {
  ssaa: 1,
  ao: true,
  aoRadius: 0.5,
  aoThickness: 1.2,
  aoScale: 1.6,
  aoAmt: 0.7,
});
post.bloom.strength = 0.5;
post.bloom.radius = 0.55;
post.bloom.threshold = 1.1;
post.vig.uniforms.amt.value = 0;
post.vig.uniforms.contrast.value = 0;
post.vig.uniforms.sat.value = 1;
post.dof.maxCoc = 14;
const osdCv = document.createElement("canvas");
osdCv.width = SW;
osdCv.height = SH;
const osdTex = new THREE.CanvasTexture(osdCv);
osdTex.minFilter = osdTex.magFilter = THREE.LinearFilter;
osdTex.generateMipmaps = false;
const vhs = new ShaderPass(VHS);
vhs.uniforms.tOSD.value = osdTex;
vhs.uniforms.res.value = [W, H];
vhs.uniforms.src.value = [SW, SH];
if (RAW) {
  for (const k of ["sharp", "chromaShift", "gain", "jitter", "barrel", "dropout", "smear"])
    vhs.uniforms[k].value = 0;
  vhs.uniforms.lumaW.value = 0.3;
  vhs.uniforms.chromaW.value = 0.01;
  vhs.uniforms.sat.value = 1;
}
post.composer.addPass(vhs);

const world = buildWorld(scene);
const props = buildProps(scene);
const woman = makeWoman(scene);
// billboards and glass are not geometry for ambient occlusion
// the woman is hidden too, then stamped as "unoccluded" (white) into the AO map through her own cut-out
const aoHide = [...world.aoHide, ...props.aoHide, woman];
const aoStampMat = new THREE.MeshBasicMaterial({
  color: 0xffffff,
  map: woman.material.uniforms.map.value,
  alphaTest: 0.5,
  side: THREE.DoubleSide,
  depthTest: false,
});
const aoStamp = new THREE.Mesh(woman.geometry, aoStampMat);
const aoScene = new THREE.Scene();
aoScene.add(aoStamp);
if (post.dof.ao) {
  const ao = post.dof.ao;
  const r0 = ao.render.bind(ao);
  ao.render = (...a) => {
    const v = aoHide.map((o) => o.visible);
    aoHide.forEach((o) => (o.visible = false));
    r0(...a);
    aoHide.forEach((o, i) => (o.visible = v[i]));
    if (woman.visible) {
      woman.updateMatrixWorld();
      aoStamp.matrixAutoUpdate = false;
      aoStamp.matrix.copy(woman.matrixWorld);
      aoStampMat.map = woman.material.uniforms.map.value;
      const ac = renderer.autoClear;
      renderer.autoClear = false;
      renderer.setRenderTarget(ao.pdRenderTarget);
      renderer.render(aoScene, ao.camera);
      renderer.autoClear = ac;
    }
  };
}

const ov = document.getElementById("ov"),
  ox = ov.getContext("2d");
const fetchJ = async (p, d) => {
  try {
    const r = await fetch(p);
    return r.ok ? await r.json() : d;
  } catch {
    return d;
  }
};
const DURS = await fetchJ("voices/dur.json", {}),
  LJ = await fetchJ("lines.json", []);
const CAPS = buildCaps(DURS, LJ);

// —— Gait: phase from distance walked (horizontal) ——
const DT = 1 / 240,
  NS = Math.ceil(DUR / DT) + 2,
  DIST = new Float32Array(NS);
for (let k = 1; k < NS; k++) {
  const a = POS((k - 1) * DT),
    b = POS(k * DT),
    d = Math.hypot(b[0] - a[0], b[1] - a[1]);
  DIST[k] = DIST[k - 1] + (d > 1 ? 0 : d); // tape cuts teleport: not walking
}
const distAt = (t) => {
  const f = clamp(t / DT, 0, NS - 1.001),
    i = Math.floor(f);
  return lerp(DIST[i], DIST[i + 1], f - i);
};
const speedAt = (t) => (distAt(t + 0.15) - distAt(t - 0.15)) / 0.3;
const STRIDE = 0.62;

// —— Lights ——
const FLICKS = [T.f1, T.f2, T.f3]; // the whole lobby blinks; she has moved
const MORNING = T.tear[0] + 0.25;
const blink = (t, a, d = 0.12) => t >= a && t < a + d;
function gLight(t) {
  for (const f of FLICKS) if (blink(t, f)) return 0.03;
  return 1;
}
function lightExtra(L, t, k) {
  if (t >= MORNING) return L.zone === "lobby" ? L.base * 1.05 : 0;
  if (L.zone === "lobby") {
    // while she stands at the counter the tubes sag, and one stutters
    const near = env(t, T.f3, T.gone, 0.4, 0.6);
    k *= 1 - 0.18 * near;
    if (L.i === 1 && L.j === -1 && near > 0.5) k *= hash(Math.floor(t * 20)) < 0.25 ? 0.15 : 1;
  }
  if (L.zone === "stair") {
    for (const j of T.jumps) if (blink(t, j, 0.14)) return 0;
    if (t > T.recOn && L.x < -24 && L.x > OLD) k *= 0.85;
  }
  return k;
}
// scene brightness at the lens before auto-exposure (for gain and exposure lag)
function sceneL(t) {
  if (t >= MORNING) return 1;
  const x = POS(t)[0];
  let l = x > X0 ? 1 : x > OLD ? 0.75 : 0.08;
  l *= gLight(t);
  if (t > T.jumps[0] && t < T.recOff && x > X0)
    for (const j of T.jumps) if (blink(t, j, 0.14)) l *= 0.85;
  return Math.max(l, TORCH(t) * 0.55);
}
function darkMem(t) {
  let s = 0,
    w = 0;
  for (let k = 0; k < 30; k++) {
    const d = k * 0.03,
      e = Math.exp(-d / 0.45);
    s += (1 - sceneL(t - d)) * e;
    w += e;
  }
  return s / w;
}

// —— Handheld ——
const nz = (t, f, s) => vnoise(t * f + s * 17.3) - 0.5;
function camPose(t) {
  const [x, z] = POS(t);
  let yaw = YAW(t),
    pitch = PITCH(t),
    roll = 0;
  const sp = speedAt(t),
    amp = clamp(sp / 1.2),
    ph = (distAt(t) / STRIDE) * Math.PI,
    fear = FEAR(t),
    hold = HANDS(t);
  let y = fy(x) + HGT(t);
  y += 0.028 * amp * (Math.abs(Math.sin(ph)) - 0.6) * hold;
  const sway = 0.016 * amp * Math.sin(ph);
  const br = Math.sin(t * Math.PI * 2 * (0.27 + 0.2 * fear));
  pitch +=
    (nz(t, 1.1, 1) * 0.016 +
      nz(t, 3.7, 2) * 0.005 * (1 + 2 * fear) +
      nz(t, 9.5, 3) * 0.0026 * fear +
      br * 0.006) *
    hold;
  yaw +=
    (nz(t, 0.9, 4) * 0.018 + nz(t, 3.3, 5) * 0.005 * (1 + 2 * fear) + 0.011 * amp * Math.sin(ph)) *
    hold;
  roll =
    (nz(t, 0.6, 6) * 0.035 + 0.014 * amp * Math.sin(ph) + nz(t, 7, 7) * 0.003 * fear) * hold +
    0.012 * hold;
  y += br * 0.006 * hold;
  const rx = Math.cos(yaw),
    rz = -Math.sin(yaw);
  return { x: x + rx * sway * hold, y, z: z + rz * sway * hold, yaw, pitch, roll, amp, ph };
}

const fwd = new THREE.Vector3();
let lastPose = "";
function render(t) {
  const cp = camPose(t);
  camera.position.set(cp.x, cp.y, cp.z);
  camera.rotation.set(cp.pitch, cp.yaw, cp.roll);
  const hf = (FOV(t) * Math.PI) / 180;
  camera.fov = (2 * Math.atan(Math.tan(hf / 2) / (4 / 3)) * 180) / Math.PI;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  camera.getWorldDirection(fwd);
  // —— the woman ——
  const wm = WOMAN(t);
  woman.visible = !!wm;
  if (wm) {
    if (wm.pose !== lastPose) {
      woman.setPose(wm.pose);
      lastPose = wm.pose;
    }
    woman.position.set(wm.x, fy(wm.x) + (wm.bob || 0), wm.z);
    woman.scale.setScalar(wm.s);
    woman.rotation.y = Math.atan2(cp.x - wm.x, cp.z - wm.z);
  }
  // —— props ——
  // the wall clock keeps the tape's time until she arrives, then stops
  const cs =
    (t >= MORNING
      ? 6 * 3600 + 12 * 60 + (t - MORNING)
      : 2 * 3600 + 51 * 60 + 8 + Math.min(t, T.f3)) / 3600;
  props.clockH.rotation.z = -((cs % 12) / 12) * Math.PI * 2;
  props.clockM.rotation.z = -(cs % 1) * Math.PI * 2;
  props.key.visible = t >= T.f3 && t < MORNING;
  const ks = t - (T.pick2[1] - 0.35);
  props.key.rotation.z = ks > 0 ? 0.2 * Math.exp(-ks / 1.6) * Math.sin(ks * 4.2) : 0;
  const hs = ss(seg(t, T.handset[0], T.handset[1]));
  props.handset.position.set(0.01 * hs, 0.1 + 0.13 * hs, 0.05 * hs);
  props.handset.rotation.set(-0.3 * hs, 0, Math.PI / 2 - 0.18 * hs);
  props.handset.visible = t < MORNING;
  const red = t >= T.buzz && t < T.recOff ? 0.85 + 0.15 * Math.sin(t * 9) : 0;
  props.lamp404.material.uniforms.emit.value = red * 60;
  U.uRedI.value = red * 0.06;
  U.uRedPos.value.copy(props.redPos);
  props.door404.rotation.y = -lerp(0.32, 1.5, ss(seg(t, T.push[0], T.push[1])));
  props.netela.visible = t < T.panBack[0] + 0.3;
  props.ledgerM.uniforms.map.value = props.ledgerTex[t >= MORNING ? 1 : 0];
  // —— lights ——
  const g = gLight(t);
  updateLights(t, g, lightExtra);
  props.streetM.uniforms.uStreetI.value = t >= MORNING ? 0 : 0.9;
  U.uFogG.value = 0.35 + 0.65 * g;
  U.uFogD.value = cp.x > X0 ? 0.02 : 0.034;
  scene.background.copy(U.uFogCol.value).multiplyScalar(U.uFogG.value * 0.15);
  // the camcorder's lamp: stutters on, dies twice
  let ti = TORCH(t);
  if (t > T.torch && t < T.torch + 0.35) ti *= hash(Math.floor(t * 30)) < 0.4 ? 0.1 : 1;
  if (t > T.torchOff1 - 0.3 && t < T.torchOff1) ti *= hash(Math.floor(t * 30) + 7) < 0.5 ? 0.2 : 1;
  U.uTorchI.value = ti * 2.2;
  U.uTorchP.value.set(cp.x, cp.y - 0.06, cp.z).addScaledVector(fwd, 0.05);
  U.uTorchD.value.copy(fwd);
  world.lampMat.uniforms.uEmit.value = 4.0;
  post.dof.focus = FOCUS(t);
  post.dof.aper = APER(t);
  // —— VHS ——
  const u = vhs.uniforms,
    dm = darkMem(t);
  u.frame.value = Math.floor(t * 30);
  const morn = t >= MORNING ? 1 : 0;
  u.tint.value = [
    1.0 - 0.05 * morn + 0.03 * TORCH(t),
    1.0,
    (0.97 + 0.04 * Math.sin(t * 0.31)) * (1 + 0.08 * morn) - 0.06 * TORCH(t),
  ];
  const off = (t >= T.recOff && t < T.recOn) || t >= T.recOff2 ? 1 : 0;
  u.expo.value = (1 - off) * (1 + 1.3 * dm) * (0.97 + 0.03 * Math.sin(t * 0.47));
  u.gain.value = 0.03 + 0.13 * dm + 0.012 * FEAR(t);
  let trk = 0,
    roll = 0;
  const rollIn = (a) => {
    if (t >= a && t < a + 0.4) {
      const k = 1 - seg(t, a, a + 0.4);
      trk = Math.max(trk, k);
      roll = k * k * 0.3;
    }
  };
  rollIn(0);
  rollIn(T.recOn);
  trk = Math.max(trk, env(t, T.tear[0], T.tear[1], 0.08, 0.25));
  if (t > T.tear[0] && t < T.tear[1])
    roll = (hash(Math.floor(t * 30) * 0.7) - 0.5) * 0.12 * (1 - seg(t, T.tear[1] - 0.2, T.tear[1]));
  // when she arrives at the counter the picture shivers; the dark room drops lines
  if (t > T.f3 && t < T.f3 + 0.25) trk = Math.max(trk, 0.3);
  if (t > T.torchOff2 && t < T.tear[0]) trk = Math.max(trk, 0.06 + 0.1 * hash(Math.floor(t * 12)));
  for (const a of [T.recOff, T.recOff2])
    if (t > a - 0.12 && t < a) trk = Math.max(trk, seg(t, a - 0.12, a));
  u.track.value = trk;
  u.roll.value = roll;
  u.off.value = off;
  drawOSD(osdCv, {
    hide: off > 0,
    t,
    rec: !off,
    clock: clock(t),
    date: "SEP.11.1995",
    bat: battery(t),
    batBlink: t >= T.bell,
    title: t >= T.title[0] && t < T.title[1] ? ["NIGHT DESK", "PAGUME 6"] : null,
    titleN: Math.floor((t - T.title[0]) * 14),
  });
  osdTex.needsUpdate = true;
  U.uTime.value = t;
  post.composer.render();
  ox.clearRect(0, 0, W, H);
  if (!NOSUB) drawCaps(ox, CAPS, t);
}

// —— Events → events.json (the mixer reads the same times) ——
const EV = [];
LINES.forEach((l) => EV.push({ t: l.t, type: "line", id: l.id, who: l.who }));
{
  // the clerk's steps, by surface
  let last = Math.floor(distAt(0) / STRIDE);
  for (let t = 0; t < T.tear[0]; t += 1 / 120) {
    const n = Math.floor(distAt(t) / STRIDE);
    if (n > last) {
      last = n;
      const x = POS(t)[0];
      EV.push({
        t,
        type: "step",
        v: clamp(speedAt(t) / 1.2, 0.4, 1.1),
        surf: x > X0 ? "terrazzo" : x > -37.4 ? "stair" : "carpet",
      });
    }
  }
}
// her bare feet: slow, too even; after the stair lights blink she is further up, still climbing, until they stop
for (let t = 60.0, k = 0; t < T.stepsEnd; t += 0.64, k++) {
  const up = clamp((t - 60) / (T.stepsEnd - 60));
  EV.push({ t, type: "shuffle", far: up, alt: k % 2 });
}
EV.push(
  { t: 0.05, type: "recOn" },
  { t: T.recOff, type: "recOff" },
  { t: T.recOn, type: "recOn" },
  { t: T.recOff2, type: "recOff" },
);
for (const f of FLICKS) EV.push({ t: f, type: "flicker" });
for (const j of T.jumps) EV.push({ t: j, type: "flicker", far: 1 });
for (const [a, b] of [T.hush1, T.hush2, T.hush3, T.hush4])
  EV.push({ t: a, type: "hush", d: b - a });
EV.push({ t: T.tear[0], type: "tear", d: T.tear[1] - T.tear[0] });
for (const a of [T.pick1[0], T.pick2[0]]) EV.push({ t: a, type: "pickup" });
EV.push({ t: T.set1[1] - 0.15, type: "setdown" });
EV.push({ t: T.pick2[1] - 0.35, type: "keyswing" });
EV.push({ t: T.buzz, type: "buzz", d: T.recOff - T.buzz });
T.rings.forEach(([a, b]) => EV.push({ t: a, type: "ring", d: b - a }));
EV.push(
  { t: T.handset[0], type: "handset", d: T.handset[1] - T.handset[0] },
  { t: T.dead, type: "deadline" },
);
EV.push(
  { t: T.torch, type: "torch" },
  { t: T.torchOff1, type: "torchOff" },
  { t: T.torchOn2, type: "torch" },
  { t: T.torchOff2, type: "torchOff" },
);
EV.push({ t: T.push[0], type: "door", d: T.push[1] - T.push[0] });
EV.push({ t: T.bell, type: "bell" });
EV.push(
  { t: T.zoom[0], type: "zoom", d: T.zoom[1] - T.zoom[0] },
  { t: T.whip[1] + 0.2, type: "zoom", d: 0.7 },
);
EV.push({ t: T.whip[0], type: "whoosh" });
for (const a of [
  T.f1 + 0.6,
  T.f1 + 1.6,
  T.f2 + 0.5,
  T.f3 + 0.5,
  T.f3 + 1.6,
  T.keyLock,
  T.toLedger[1] + 0.4,
  T.zoom[1] + 0.3,
  T.sitLock,
  T.tear[0] + 1.5,
])
  EV.push({ t: a, type: "af" });
for (const [t, v] of [
  [5.4, 0.7],
  [14.9, 0.5],
  [18.9, 0.6],
  [45.1, 0.8],
  [49.7, 0.7],
  [59.5, 0.9],
  [78.4, 1.0],
  [99.8, 0.6],
  [108.9, 0.6],
  [121.4, 0.7],
  [123.0, 0.8],
])
  EV.push({ t, type: "rustle", v });
// in-world sound beds and their spans
EV.push(
  { t: 0, type: "radio", d: T.f3, warp: T.f1 },
  { t: MORNING, type: "radio", d: DUR - MORNING, far: 1 },
);
EV.push(
  { t: 0, type: "rain", d: T.recOff, inside: 1 },
  { t: T.recOn, type: "rain", d: T.tear[0] - T.recOn, inside: 0 },
);
EV.push(
  { t: T.f3, type: "drone", d: T.gone + 4 - T.f3 },
  { t: T.corridor[0], type: "drone", d: T.tear[0] - T.corridor[0] },
);
EV.push({ t: MORNING, type: "morning", d: DUR - MORNING });
EV.push({ t: DUR - 0.01, type: "end" });
CAPS.forEach((c) => EV.push({ t: c.t0, type: "cap", t1: c.t1, text: c.text }));
EV.sort((a, b) => a.t - b.t);
// the hum follows the lights near the camera: lobby / stair / dead
window.HUM = (t) => {
  if (t >= MORNING) return 1;
  if (t >= T.recOff && t < T.recOn) return 0;
  const x = POS(t)[0];
  return (x > X0 ? 1 : x > OLD ? 0.7 : 0.04) * gLight(t);
};
// sampled curves for the mix: the hum's light gate and the operator's fear (breathing)
{
  const hum = [],
    fear = [];
  for (let i = 0; i <= DUR * 20; i++) {
    hum.push(+window.HUM(i / 20).toFixed(3));
    fear.push(+FEAR(i / 20).toFixed(3));
  }
  EV.push({ t: 0, type: "curves", fps: 20, hum, fear });
}

// texts for readcheck: the rule sheet, the ledger (night and morning), the title
window.TEXTS = (t) => {
  const o = [];
  if (t >= T.pick1[1] + 0.6 && t < T.notice[1])
    o.push({
      id: "rules",
      text: "NIGHT DESK RULES 1. Film every guest who arrives after midnight. 2. This hotel has three floors: rooms 101 to 312. 3. On Pagume 6, if she asks for 404, give her the key. 4. Do not go up with her. Do not answer 404. 5. Never write your own name in the ledger.",
      x0: 420,
      y0: 60,
      x1: 1500,
      y1: 1020,
    });
  if (t >= T.toLedger[1] + 0.4 && t < T.ledger[1])
    o.push({
      id: "ledger",
      text: "PAGUME 6 1967 Mulugeta Haile 404 1971 Bekele Desta 404 1975 Girma Wolde 404 1979 Solomon Abate 404 1983 Tesfaye Kebede 404 1987 404",
      x0: 300,
      y0: 60,
      x1: 1620,
      y1: 1020,
    });
  if (t >= T.tear[0] + 1.5 && t < T.recOff2)
    o.push({ id: "ledger2", text: "1987 Dawit Mekonnen 404", x0: 300, y0: 60, x1: 1620, y1: 1020 });
  if (t >= T.title[0] + 1.2 && t < T.title[1])
    o.push({ id: "title", text: "NIGHT DESK PAGUME 6", x0: 600, y0: 300, x1: 1320, y1: 520 });
  return o;
};
window.DUR = DUR;
window.EV = EV;
window.render = render;
window.CAPS = CAPS;
window.dbg = { camera, scene, post, vhs, U, props, camPose, woman };
render(0);
window.READY = true;
