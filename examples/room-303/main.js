// Room 303 — Liminal Found Footage
// three.js scene (720×540, 4:3) → GTAO + physical depth of field (autofocus) + bloom → VHS camcorder shader → 1920×1080 pillarboxed
import * as THREE from "three";
import { makePost } from "/core/three/post.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { clamp, seg, ss, lerp, hash, vnoise, env } from "/core/lib.js";
import {
  W as TW,
  DUR,
  T,
  LINES,
  CHIMES,
  KNOCKS,
  POS,
  YAW,
  PITCH,
  CAMH,
  FOV,
  FOCUS,
  APER,
  FEAR,
  HANDS,
  clock,
  battery,
  radio,
} from "./story.js";
import { buildWorld, buildProps, updateLights, U } from "./world.js";
import * as TX from "./tex.js";
import { makeLegs } from "./figures.js";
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
  "500 30px 'IBM Plex Mono'",
  "700 30px 'Noto Sans Ethiopic'",
])
  await document.fonts.load(f, f.includes("Ethiopic") ? "ሦስተኛ ፎቅ ዝግ መውጫ" : undefined);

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
  aoAmt: 0.75,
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
  vhs.uniforms.sharp.value = 0;
  vhs.uniforms.lumaW.value = 0.3;
  vhs.uniforms.chromaW.value = 0.01;
  vhs.uniforms.chromaShift.value = 0;
  vhs.uniforms.gain.value = 0;
  vhs.uniforms.jitter.value = 0;
  vhs.uniforms.barrel.value = 0;
  vhs.uniforms.dropout.value = 0;
  vhs.uniforms.smear.value = 0;
  vhs.uniforms.sat.value = 1;
}
post.composer.addPass(vhs);

const world = buildWorld(scene);
const props = buildProps(scene);
const legs = makeLegs(scene);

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
  WORDS = await fetchJ("voices/words.json", null);
const CAPS = buildCaps(DURS, WORDS);

// —— Gait: phase from distance walked ——
const DT = 1 / 240,
  NS = Math.ceil(DUR / DT) + 2,
  DIST = new Float32Array(NS);
for (let k = 1; k < NS; k++) {
  const a = POS((k - 1) * DT),
    b = POS(k * DT);
  DIST[k] = DIST[k - 1] + Math.hypot(b[0] - a[0], b[1] - a[1]);
}
const distAt = (t) => {
  const f = clamp(t / DT, 0, NS - 1.001),
    i = Math.floor(f);
  return lerp(DIST[i], DIST[i + 1], f - i);
};
const speedAt = (t) => (distAt(t + 0.15) - distAt(t - 0.15)) / 0.3;
const STRIDE = 0.7;

// —— Lights ——
const MORNING = T.tear[0] + 0.3;
function gLight(t) {
  if (t > T.wave[1] && t < MORNING) return 0.02; // total dark between the blackout and the tear
  return 1;
}
// the blackout wave: from the far end toward the camera; morning: every panel on, steady
function lightExtra(L, t, k) {
  if (t >= MORNING) return L.z > -58 ? 1.0 + 0.05 * Math.sin(L.ph) : 0.15;
  if (t > T.wave[0]) {
    const zc = lerp(-60, 3, seg(t, T.wave[0], T.wave[1]));
    if (L.z < zc) return 0;
  }
  // when 303 answers, the panels around it sag to a glow, so the light under the door is the brightest thing
  if (Math.abs(L.z + 8) < 4.5)
    k *=
      1 -
      0.8 *
        ss(seg(t, T.answer[0], T.answer[0] + 0.8)) *
        (1 - ss(seg(t, T.back[0], T.back[0] + 1.5)));
  return k;
}
function darkMem(t) {
  let s = 0,
    w = 0;
  for (let k = 0; k < 40; k++) {
    const d = k * 0.03,
      e = Math.exp(-d / 0.45);
    s += (1 - gLight(t - d)) * e;
    w += e;
  }
  return s / w;
}

// —— Handheld ——
const nz = (t, f, s) => vnoise(t * f + s * 17.3) - 0.5;
const knockJolt = (t) =>
  KNOCKS.filter((k) => !k.inside).reduce(
    (a, k) => a + (t > k.t ? Math.exp(-(t - k.t) / 0.06) * Math.sin((t - k.t) * 70) : 0),
    0,
  );
function camPose(t) {
  const [x, z] = POS(t);
  let yaw = YAW(t),
    pitch = PITCH(t),
    roll = 0;
  const sp = speedAt(t),
    amp = clamp(sp / 1.2),
    ph = (distAt(t) / STRIDE) * Math.PI,
    fear = FEAR(t);
  const hold = HANDS(t) * (1 - env(t, T.hush[0] - 0.12, T.hush[1] + 0.3, 0.1, 0.35));
  let y = 1.56 + CAMH(t);
  y += 0.03 * amp * (Math.abs(Math.sin(ph)) - 0.6);
  const sway = 0.017 * amp * Math.sin(ph);
  const br = Math.sin(t * Math.PI * 2 * 0.27);
  pitch +=
    (nz(t, 1.1, 1) * 0.016 +
      nz(t, 3.7, 2) * 0.005 * (1 + 2 * fear) +
      nz(t, 9.5, 3) * 0.0024 * fear +
      br * 0.006) *
      hold +
    knockJolt(t) * 0.006;
  yaw +=
    (nz(t, 0.9, 4) * 0.018 + nz(t, 3.3, 5) * 0.005 * (1 + 2 * fear) + 0.011 * amp * Math.sin(ph)) *
    hold;
  roll =
    (nz(t, 0.6, 6) * 0.035 + 0.014 * amp * Math.sin(ph) + nz(t, 7, 7) * 0.003 * fear) * hold +
    0.012 * HANDS(t);
  y += br * 0.006 * hold;
  const down = clamp(-pitch - 0.4, 0, 1) * (CAMH(t) > -0.5 ? 1 : 0);
  const rx = Math.cos(yaw),
    rz = -Math.sin(yaw);
  const fx = -Math.sin(yaw),
    fz = -Math.cos(yaw),
    reach = down * 0.22;
  let px = x + rx * sway * hold + fx * reach,
    py = y - down * 0.16,
    pz = z + rz * sway * hold + fz * reach;
  // The drop: nobody holds it; it falls, bounces once and lies tilted on the carpet
  if (t >= T.drop[0]) {
    const u = seg(t, T.drop[0], T.drop[0] + 0.42),
      fall = u * u;
    const bounce =
      t > T.drop[0] + 0.42
        ? Math.max(0, Math.sin(seg(t, T.drop[0] + 0.42, T.drop[1]) * Math.PI)) * 0.05
        : 0;
    py = lerp(py, 0.085, fall) + bounce;
    px += fx * 0.25 * u;
    pz += fz * 0.25 * u;
    roll = lerp(0, 0.36, ss(seg(t, T.drop[0] + 0.05, T.drop[0] + 0.5))) - bounce * 0.6;
    pitch =
      lerp(pitch, PITCH(t), 1) +
      (t < T.drop[0] + 0.42 ? -0.5 * Math.sin(u * Math.PI) : bounce * 1.5);
  }
  return { x: px, y: py, z: pz, yaw, pitch, roll, amp, ph, bx: x, bz: z };
}

// —— Light under 303 ——
const gapState = (t) => {
  const on = 1 - ss(seg(t, T.gapOut, T.gapOut + 0.25));
  const fl = ss(seg(t, T.feetL[0], T.feetL[1])) * on,
    fr = ss(seg(t, T.feetR[0], T.feetR[1])) * on;
  return t >= MORNING ? [0, 0, 0] : [on, fl, fr];
};
let lastGap = "";

function render(t) {
  const tv = Math.min(t, T.batEmpty); // the picture freezes when the battery dies
  const cp = camPose(tv);
  camera.position.set(cp.x, cp.y, cp.z);
  camera.rotation.set(cp.pitch, cp.yaw, cp.roll);
  const hf = (FOV(tv) * Math.PI) / 180;
  camera.fov = (2 * Math.atan(Math.tan(hf / 2) / (4 / 3)) * 180) / Math.PI;
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  legs.visible = tv < T.tear[0];
  legs.pose({ x: cp.bx, z: cp.bz, yaw: YAW(tv), phase: cp.ph, amp: cp.amp, stance: 0.02 });
  // Gap light and feet shadows
  const [on, fl, fr] = gapState(tv),
    key = [on, fl, fr].map((v) => v.toFixed(3)).join();
  if (key !== lastGap) {
    TX.drawGap(props.gap, on, fl, fr);
    lastGap = key;
  }
  props.gapM.uniforms.emit.value = 2.6 * on;
  U.uSpill.value = 0.55 * on;
  U.uFL.value = fl;
  U.uFR.value = fr;
  // After the tear every flag sign reads 303
  const all303 = tv >= MORNING;
  for (const f of props.flags) f.m.uniforms.map.value = all303 ? props.flag303 : f.t;
  // Lights
  const g = gLight(tv);
  updateLights(tv, g, lightExtra);
  U.uExitI.value =
    0.42 *
    (0.96 + 0.04 * Math.sin(tv * 90)) *
    (g > 0.5 ? 1 : 0.3) *
    (tv > T.wave[0] + 0.7 && tv < MORNING ? 0.2 : 1);
  U.uFogG.value = 0.35 + 0.65 * g;
  scene.background.copy(U.uFogCol.value).multiplyScalar(U.uFogG.value * 0.15);
  world.trofMat.uniforms.uEmit.value = 5.0;
  post.dof.focus = FOCUS(tv);
  post.dof.aper = APER(tv);
  // VHS
  const u = vhs.uniforms,
    dm = darkMem(tv);
  u.frame.value = Math.floor(t * 30);
  const awb = ss(seg(t, T.capOff, T.capOff + 1.6)),
    morn = tv >= MORNING ? 1 : 0;
  u.tint.value = [
    lerp(0.8, 1.0, awb) * (1 - 0.04 * morn),
    lerp(0.93, 1.0, awb),
    lerp(1.4, 0.96, awb) * (1 + 0.04 * Math.sin(t * 0.31)) * (1 + 0.07 * morn),
  ];
  // Lens cap: black until it comes off, then the exposure floods and settles
  const cap = t < T.capOff ? 0 : 1;
  const flood = t >= T.capOff ? 1 + 1.7 * Math.exp(-(t - T.capOff) / 0.32) : 1;
  u.expo.value = cap * flood * (1 + 0.45 * dm) * (0.97 + 0.03 * Math.sin(t * 0.47));
  u.gain.value = 0.032 + 0.08 * dm + 0.01 * FEAR(tv) + (1 - cap) * 0.1;
  let trk = 0,
    roll = 0;
  if (t < 0.35) {
    const k = 1 - seg(t, 0, 0.35);
    trk = k;
    roll = k * k * 0.3;
  }
  trk = Math.max(trk, env(t, T.tear[0], T.tear[1], 0.08, 0.25));
  if (t > T.tear[0] && t < T.tear[1])
    roll = (hash(Math.floor(t * 30) * 0.7) - 0.5) * 0.12 * (1 - seg(t, T.tear[1] - 0.2, T.tear[1]));
  if (t > T.drop[0] + 0.4 && t < T.drop[0] + 0.55) trk = Math.max(trk, 0.35); // the jolt of the landing scrambles a few lines
  if (t > T.recOff) trk = Math.max(trk, seg(t, T.recOff, T.recOff + 0.15));
  u.track.value = trk;
  u.roll.value = roll;
  u.off.value = t > T.recOff + 0.22 ? 1 : 0;
  drawOSD(osdCv, {
    hide: t > T.recOff + 0.22,
    t,
    rec: t < T.recOff,
    clock: clock(tv),
    date: "MAR.14.1996",
    bat: battery(t),
    batBlink: t >= T.batBlink,
    title: t >= T.title[0] && t < T.title[1] ? ["NIGHT ROUND", "3RD FL."] : null,
    titleN: Math.floor((t - T.title[0]) * 16),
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
CHIMES.forEach((c) => EV.push({ t: c, type: "chime", flat: c > T.tear[0] }));
KNOCKS.forEach((k) => EV.push({ t: k.t, type: "knock", inside: k.inside }));
{
  let last = 0;
  for (let t = 0; t < T.tear[0]; t += 1 / 120) {
    const n = Math.floor(distAt(t) / STRIDE);
    if (n > last) {
      last = n;
      EV.push({ t, type: "step", v: clamp(speedAt(t) / 1.2, 0.4, 1.1), back: t > T.back[0] });
    }
  }
}
EV.push(
  { t: 0.05, type: "recOn" },
  { t: T.capOff, type: "capOff" },
  { t: T.recOff, type: "recOff" },
);
EV.push(
  { t: T.tear[0], type: "tear", d: T.tear[1] - T.tear[0] },
  { t: T.hush[0], type: "hush", d: T.hush[1] - T.hush[0] },
);
EV.push({ t: T.drop[0], type: "drop" }, { t: T.drop[0] + 0.42, type: "land" });
EV.push({ t: T.wave[0], type: "wave", d: T.wave[1] - T.wave[0] }, { t: T.gapOut, type: "gapOut" });
EV.push({ t: radio[0], type: "radio", d: radio[1] - radio[0] });
EV.push({ t: T.batBlink, type: "batBlink" }, { t: T.batEmpty, type: "batEmpty" });
EV.push({ t: T.feetL[0], type: "creak" }, { t: T.feetR[0], type: "creak" });
for (const a of [2.5, 3.0, 11.9, 12.3, 31.25, 31.7, 32.0, 48.3].map(TW))
  EV.push({ t: a, type: "af" });
for (const [t, v] of [
  [9.0, 0.7],
  [10.6, 0.6],
  [11.5, 0.8],
  [17.1, 0.7],
  [21.3, 0.6],
  [22.7, 0.5],
  [23.0, 0.6],
  [27.0, 0.7],
  [30.4, 1.0],
  [37.0, 0.8],
  [39.5, 0.7],
])
  EV.push({ t: TW(t), type: "rustle", v });
EV.push({ t: DUR - 0.01, type: "end" });
CAPS.forEach((c) => EV.push({ t: c.t0, type: "cap", t1: c.t1, text: c.text }));
EV.sort((a, b) => a.t - b.t);

// texts for readcheck: the notice while held (the OSD title too)
window.TEXTS = (t) => {
  const o = [];
  if (t >= 12.3 && t < T.notice[1])
    o.push({
      id: "notice",
      text: "THIRD FLOOR CLOSED 1. Knock twice on every door. 2. Every room is empty. 3. If a room answers, it is still empty.",
      x0: 500,
      y0: 120,
      x1: 1420,
      y1: 960,
    });
  if (t >= T.title[0] + 1.2 && t < T.title[1])
    o.push({ id: "title", text: "NIGHT ROUND 3RD FL.", x0: 600, y0: 300, x1: 1320, y1: 520 });
  return o;
};
window.DUR = DUR;
window.EV = EV;
window.render = render;
window.CAPS = CAPS;
window.dbg = { camera, scene, post, vhs, U, props, camPose };
render(0);
window.READY = true;
