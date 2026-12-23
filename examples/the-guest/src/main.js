// The Guest: one timeline (timeline.json from tools/timeline.py) drives the picture, the subtitles and the mix.
// ?from=a&to=b renders a span (window.DUR = b − a); ?nosub=1 hides the subtitles; ?ssaa=N supersampling (default 1.5).
import * as THREE from "three";
import { Pipe } from "./post.js";
import { dispose } from "./stage.js";
import { ss, seg, clamp } from "./lib.js";
import { ext } from "./ext.js";
import { hut } from "./hut.js";

const W = 1080,
  H = 1920;
const Q = new URLSearchParams(location.search),
  SSAA = +(Q.get("ssaa") || 1.5);
const TL = await (await fetch("timeline.json")).json();
const FROM = Q.has("from") ? +Q.get("from") : 0,
  TO = Q.has("to") ? +Q.get("to") : TL.DUR;
window.DUR = +(TO - FROM).toFixed(3);
const BUILD = { EXT: ext, HUT: hut };
const TR = { cut: { type: "cut", dur: 0 }, dissolve: { type: "dissolve", dur: 0.9 } };
const plan = TL.SHOTS.map(([id, start, tr]) => ({ id, start, in: TR[tr] || TR.cut }));
plan.forEach((s, i) => {
  s.end = i + 1 < plan.length ? plan[i + 1].start + plan[i + 1].in.dur : TL.DUR;
});

const canvas = document.getElementById("c");
const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: false,
  powerPreference: "high-performance",
  preserveDrawingBuffer: true,
});
renderer.setPixelRatio(SSAA);
renderer.setSize(W, H, false);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.VSMShadowMap;
renderer.toneMapping = THREE.NoToneMapping;
renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
const pipe = new Pipe(renderer, W, H, SSAA);
await Promise.all([
  document.fonts.load("600 40px Cormorant", "The"),
  document.fonts.load("700 40px Cormorant", "GUEST"),
  document.fonts.load("700 40px Ethiopic", "እንግዳ"),
]);

const live = new Map();
function get(i) {
  if (!live.has(i)) live.set(i, BUILD[plan[i].id]({ H: TL.HIT, T0: plan[i].start }));
  return live.get(i);
}
function gc(keep) {
  for (const [i, s] of live)
    if (!keep.includes(i)) {
      dispose(s.S.scene);
      live.delete(i);
    }
}
function draw(i, t, target) {
  const s = get(i);
  s.update(t);
  pipe.shot(s.S.scene, s.S.cam, s.post(), target);
  return s.grade();
}

const sub = document.getElementById("sub"),
  en = sub.querySelector(".en");
let texts = [];
function R(t) {
  // the shot that starts last and has begun; during its dissolve-in the previous shot is drawn underneath
  let i = 0;
  for (let k = 0; k < plan.length; k++) if (t >= plan[k].start) i = k;
  const p = plan[i],
    tl = t - p.start;
  let g,
    mixB = 0;
  if (i > 0 && p.in.type !== "cut" && tl < p.in.dur) {
    draw(i - 1, t, pipe.rtA);
    g = draw(i, t, pipe.rtB);
    mixB = ss(tl / p.in.dur);
    gc([i - 1, i]);
  } else {
    g = draw(i, t, pipe.rtA);
    gc([i]);
  }
  pipe.final({ ...g, mixB, fade: (g.fade ?? 1) * (FROM === 0 ? ss(clamp(t / 0.35)) : 1) });
  let c = null,
    a = 0;
  for (const q of TL.cues)
    if (t > q.t0 && t < q.t1) {
      c = q;
      a = Math.min(ss(seg(t, q.t0, q.t0 + 0.2)), 1 - ss(seg(t, q.t1 - 0.22, q.t1)));
    }
  en.textContent = c ? c.en : "";
  sub.style.opacity = Q.has("nosub") ? 0 : a;
  texts = live.get(i)?.texts?.(t) || [];
}
window.render = (t) => R(FROM + t);
window.TEXTS = () => texts;
// sound events for the mixer (events.mjs exports them): every hit in the timeline, in film seconds
window.EV = Object.entries(TL.HIT).flatMap(([k, v]) =>
  (Array.isArray(v) ? v : [v]).map((t, j) => ({ t, type: k, j })),
);
window.READY = true;
