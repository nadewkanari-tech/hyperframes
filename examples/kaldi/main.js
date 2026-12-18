// Kaldi and the Dancing Goats — six woodblock views on one handscroll
import { clamp, lerp, seg, ss, eio, hash } from "/core/lib.js";
import {
  W,
  H,
  PAL,
  TX,
  mk,
  buildTextures,
  inkify,
  stampLayer,
  stampFn,
  drawSeal,
  cartouche,
  sealCanvas,
} from "./print.js";
import { VIEWS, CROP1, LAST, lastCherry } from "./views.js";
import { kaldi, goat, cleric, POSE, walkPose } from "./figures.js";
import { DUR, T, VO, SLOT, SH, TOP, N, REVEAL_DUR } from "./story.js";

const cv = document.getElementById("c"),
  ctx = cv.getContext("2d");
const QS = new URLSearchParams(location.search);
const NOSUB = QS.has("nosub");
const J = async (f) => {
  try {
    const r = await fetch(f);
    if (r.ok) return await r.json();
  } catch {
    /* missing file */
  }
  return null;
};
const LINES = (await J("lines.json")) || [],
  DURS = (await J("voices/dur.json")) || {};
const LINE = Object.fromEntries(LINES.map((l) => [l.id, l]));

await document.fonts.load("600 40px Geez", "ቡናቃልዲ፩");
await document.fonts.load("500 40px Shippori", "Aa");
await document.fonts.load("700 40px Shippori", "Aa");
buildTextures();

// —— Subtitles: held for max(1.8 s, speech + 0.75 s, reading time) ——
const readT = (s) => s.replace(/\s/g, "").length / 15 + 1.5;
export const SUBS = Object.entries(VO).map(([id, t0]) => {
  const text = LINE[id]?.show || LINE[id]?.text || "";
  const d = DURS[id] ?? text.length * 0.065;
  return { id, t0, t1: t0 + Math.max(1.8, d + 0.75, readT(text) + 0.1), text };
});
SUBS.forEach((s, i) => {
  if (SUBS[i + 1] && s.t1 > SUBS[i + 1].t0 - 0.1) s.t1 = SUBS[i + 1].t0 - 0.1;
});

// —— Colour block cache ——
const REG = [
  [0, 0],
  [2.2, -1.3],
  [-1.8, 1.9],
  [1.5, 2.2],
];
const SHIFT = [
  [4, -5],
  [-6, 4],
  [5, 5],
  [-5, -4],
];
const cache = new Map();
function layer(v, name) {
  const k = v.id + ":" + name;
  if (cache.has(k)) return cache.get(k);
  const d = v.layers[name],
    c = mk(W, v.h || H),
    x = c.getContext("2d");
  d.draw(x);
  const hk = hash(k.length * 7.3 + k.charCodeAt(0) + k.charCodeAt(k.length - 1));
  inkify(c, {
    speck: d.speck ?? 0.3,
    grain: (d.grain || 0) * 1.7,
    gx: hk * 400 - 200,
    baren: d.baren ?? (d.g ? 0.38 : 0.12),
    bx: (hk - 0.5) * 300,
    by: (hash(hk) - 0.5) * 200,
  });
  cache.set(k, c);
  return c;
}
// ink-take of block g on sheet i at time t (sheet 0 prints at the opening, sheet 5 prints for night and washes back to paper)
function revFor(i, g, t) {
  if (i === 0) return clamp((t - T.print1[g]) / REVEAL_DUR);
  if (i === 5) {
    if (t < T.wash[0]) return clamp((t - T.print6[g]) / REVEAL_DUR);
    return 1 - clamp((t - T.wash[3 - g]) / 0.55);
  }
  return 1;
}

// —— View cartouches (Ge'ez numerals + Amharic titles; series tab ቡና, "coffee") ——
const CART = [
  { x: 120, y: 74, title: "፩ የቃልዲ መስክ" },
  { x: 1800, y: 74, title: "፪ ፍየሎቹ ጨፈሩ" },
  { x: 120, y: 74, title: "፫ ቃልዲ ጨፈረ" },
  { x: 120, y: 74, title: "፬ የተራራው ገዳም" },
  { x: 1800, y: 74, title: "፭ እሳቱ" },
  { x: 120, y: 74, title: "፮ የሌሊት ጸሎት" },
];
const CART_T = ["v1", "v2", "v3", "v4", "v5", "v6"].map((k) => T.cart[k]);

function drawSheet(i, t, M) {
  const v = VIEWS[i],
    h = SH[i],
    FR = { x0: 44, y0: 38, x1: W - 44, y1: h - 38 };
  ctx.save();
  ctx.setTransform(...M);
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, W, h);
  ctx.clip();
  for (let oy = 0, k = 0; oy < h; oy += H, k++) {
    ctx.save();
    ctx.translate((i + k) % 2 ? W : 0, oy);
    ctx.scale((i + k) % 2 ? -1 : 1, 1);
    ctx.drawImage(TX.paper, 0, 0);
    ctx.restore();
  }
  const clipFR = () => {
    ctx.save();
    ctx.beginPath();
    ctx.rect(FR.x0, FR.y0, FR.x1 - FR.x0, FR.y1 - FR.y0);
    ctx.clip();
  };
  const border = () => {
    const r = revFor(i, 0, t);
    if (r <= 0) return;
    stampFn(
      ctx,
      (x) => {
        x.strokeStyle = PAL.sumi;
        x.lineWidth = 3.4;
        x.strokeRect(FR.x0, FR.y0, FR.x1 - FR.x0, FR.y1 - FR.y0);
        x.lineWidth = 1.3;
        x.strokeRect(FR.x0 - 9, FR.y0 - 9, FR.x1 - FR.x0 + 18, FR.y1 - FR.y0 + 18);
      },
      r,
      SHIFT[0],
    );
  };
  clipFR();
  const R = {
    L: (name) => {
      const g = v.layers[name].g;
      stampLayer(ctx, layer(v, name), revFor(i, g, t), REG[g], SHIFT[g]);
    },
    D: (g, fn) => {
      const r = revFor(i, g, t);
      if (r <= 0) return;
      if (r >= 1) {
        ctx.save();
        ctx.translate(...REG[g]);
        fn(ctx);
        ctx.restore();
      } else stampFn(ctx, fn, r, SHIFT[g]);
    },
    free: (fn) => {
      ctx.restore();
      ctx.restore();
      fn(ctx);
      ctx.save();
      ctx.beginPath();
      ctx.rect(0, 0, W, h);
      ctx.clip();
      clipFR();
    },
  };
  let freeFns = [];
  v.paint(ctx, t, { ...R, free: (fn) => freeFns.push(fn) });
  ctx.restore();
  border();
  const ct = CART_T[i],
    C = CART[i],
    ck = revFor(i, 0, t);
  if (ct && t > ct[0] && ck > 0) {
    const p = Math.min(ck, clamp((t - ct[0]) / 0.35)),
      sp = clamp((t - ct[1]) / 0.3);
    stampFn(
      ctx,
      (x) => {
        C._b = cartouche(x, C.x, C.y, C.title);
      },
      p,
      [0, -14],
    );
    if (C._b) {
      ctx.save();
      ctx.globalAlpha = ck;
      drawSeal(ctx, "ቡ", C.x, C._b.y0 + C._b.h + 56, 60, sp, {
        seed: i + 3,
        rot: (hash(i) - 0.5) * 0.08,
      });
      ctx.restore();
    }
  }
  if (i === 0) titleCard(t);
  if (i === 5) finale(t);
  ctx.drawImage(TX.fiber, 0, 0);
  if (h > H) {
    ctx.save();
    ctx.translate(W, H);
    ctx.scale(-1, 1);
    ctx.drawImage(TX.fiber, 0, 0);
    ctx.restore();
  }
  ctx.restore();
  // things that leave the print (the aroma) are drawn outside both clips
  for (const fn of freeFns) fn(ctx);
  ctx.restore();
}

// The night print keeps one cherry and gains a seal once the rest has washed away
function finale(t) {
  const r = t < T.wash[0] ? revFor(5, 3, t) : 1;
  if (r > 0) stampFn(ctx, (x) => lastCherry(x, 1), r, SHIFT[3]);
  drawSeal(ctx, "ቡና", LAST[0] + 150, LAST[1] - 66, 86, clamp((t - T.seal) / 0.3), {
    seed: 41,
    rot: 0.04,
  });
}

// Film title: a horizontal slip laid on the first print, lifted away later
function titleCard(t) {
  if (!QS.has("title") && (t < T.title[0] || t > T.title[1] + 0.6)) return;
  const a = QS.has("title") ? 1 : clamp((t - T.title[0]) / 0.3),
    out = QS.has("title") ? 0 : ss(seg(t, T.title[1], T.title[1] + 0.6));
  ctx.save();
  ctx.globalAlpha = 1 - out;
  ctx.translate(0, -out * 30);
  stampFn(ctx, (x) => titleSlip(x, 250, 96), a, [0, -12]);
  drawSeal(ctx, "ቃልዲ", 1000, 262, 76, QS.has("title") ? 1 : clamp((t - T.title[0] - 0.45) / 0.3), {
    seed: 9,
    rot: 0.03,
  });
  ctx.restore();
}
function titleSlip(x, x0, y0, w = 760, h = 156) {
  x.fillStyle = "#f3e7c6";
  x.fillRect(x0, y0, w, h);
  x.fillStyle = PAL.beniL;
  x.fillRect(x0, y0 + h - 40, w, 40);
  x.strokeStyle = PAL.sumi;
  x.lineWidth = 3;
  x.strokeRect(x0, y0, w, h);
  x.lineWidth = 1.2;
  x.strokeRect(x0 + 6, y0 + 6, w - 12, h - 12);
  x.lineWidth = 1.5;
  x.beginPath();
  x.moveTo(x0 + 6, y0 + h - 40);
  x.lineTo(x0 + w - 6, y0 + h - 40);
  x.stroke();
  x.fillStyle = PAL.sumi;
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.font = "700 50px Shippori";
  x.fillText("Kaldi and the Dancing Goats", x0 + w / 2, y0 + 60);
  x.font = "500 21px Shippori";
  x.fillText(
    "S I X   V I E W S   O F   T H E   C O F F E E   H I G H L A N D S",
    x0 + w / 2,
    y0 + h - 20,
  );
}

// —— Camera (world = handscroll coordinates; sheets share a bottom edge at y = 1080) ——
const C = (i) => [SLOT(i) + 960, 540];
const V4TOP = TOP(3) + 540,
  PUSH = [SLOT(5) + LAST[0] + 70, LAST[1] - 34];
function camera(t) {
  let cx,
    cy,
    z = 1;
  const pan = (a, b, t0, t1, za = 1, zb = 1) => {
    const u = eio(seg(t, t0, t1));
    return [
      lerp(a[0], b[0], u),
      lerp(a[1], b[1], u),
      Math.exp(lerp(Math.log(za), Math.log(zb), u)),
    ];
  };
  const crop = [SLOT(0) + CROP1[0], CROP1[1]];
  const v3end = [C(2)[0] - 60, 590],
    wide = [C(4)[0] - 90, 300];
  if (t < T.pull[0]) {
    [cx, cy] = crop;
    z = lerp(3.3, 3.15, seg(t, 0, T.pull[0]));
  } else if (t < T.pull[1]) {
    const u = eio(seg(t, ...T.pull));
    z = Math.exp(lerp(Math.log(3.15), 0, u));
    const k = (3.15 / z - 1) / 2.15;
    cx = lerp(C(0)[0], crop[0], k);
    cy = lerp(540, crop[1], k);
  } else if (t < T.pan12[0]) [cx, cy] = C(0);
  else if (t < T.pan12[1]) [cx, cy] = pan(C(0), C(1), ...T.pan12);
  else if (t < T.pan23[0]) [cx, cy] = C(1);
  else if (t < T.pan23[1]) [cx, cy] = pan(C(1), C(2), ...T.pan23);
  else if (t < T.pan34[0]) {
    const u = ss(seg(t, T.pan23[1], T.pan34[0]));
    cx = lerp(C(2)[0], v3end[0], u);
    cy = lerp(540, v3end[1], u);
    z = 1 + 0.07 * u;
  } else if (t < T.pan34[1]) [cx, cy, z] = pan(v3end, C(3), ...T.pan34, 1.07, 1);
  else if (t < T.pan45[0]) {
    [cx] = C(3);
    cy = lerp(540, V4TOP, eio(seg(t, ...T.tilt)));
  } else if (t < T.pan45[1]) [cx, cy] = pan([C(3)[0], V4TOP], C(4), ...T.pan45);
  else if (t < T.pan56[0]) {
    const u = eio(seg(t, ...T.wide));
    cx = lerp(C(4)[0], wide[0], u);
    cy = lerp(540, wide[1], u);
    z = lerp(1, 0.82, u);
  } else if (t < T.pan56[1]) [cx, cy, z] = pan(wide, C(5), ...T.pan56, 0.82, 1);
  else {
    const u = eio(seg(t, ...T.push));
    cx = lerp(C(5)[0], PUSH[0], u);
    cy = lerp(540, PUSH[1], u);
    z = Math.exp(lerp(0, Math.log(2.3), u));
  }
  return { cx, cy, z };
}
const camMatrix = (c) => [c.z, 0, 0, c.z, W / 2 - c.z * c.cx, H / 2 - c.z * c.cy];

// —— Mounting scroll ——
const BAND = [-1010, 1180],
  TOTAL = SLOT(0) + W;
function drawScroll(M) {
  ctx.save();
  ctx.setTransform(...M);
  ctx.fillStyle = PAL.mount;
  ctx.fillRect(-60, BAND[0], TOTAL + 120, BAND[1] - BAND[0]);
  ctx.globalAlpha = 0.55;
  ctx.globalCompositeOperation = "multiply";
  for (let X = -60; X < TOTAL + 60; X += W)
    for (let Y = BAND[0]; Y < BAND[1]; Y += H) ctx.drawImage(TX.paper, X, Y);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = PAL.mountD;
  ctx.fillRect(-60, BAND[0], TOTAL + 120, 34);
  ctx.fillRect(-60, BAND[1] - 34, TOTAL + 120, 34);
  const rx = -160,
    rw = 150,
    g = ctx.createLinearGradient(rx, 0, rx + rw, 0);
  g.addColorStop(0, "#8f7a55");
  g.addColorStop(0.35, "#d8c69c");
  g.addColorStop(1, "#8a744e");
  ctx.fillStyle = g;
  ctx.fillRect(rx, BAND[0] - 30, rw, BAND[1] - BAND[0] + 60);
  ctx.fillStyle = "#3a2a1c";
  ctx.fillRect(rx + 30, BAND[0] - 120, rw - 60, 90);
  ctx.fillRect(rx + 30, BAND[1] + 30, rw - 60, 90);
  ctx.restore();
}

// —— Subtitles: a horizontal cartouche ——
function subBox(s) {
  ctx.font = "500 42px Shippori";
  const w = ctx.measureText(s.text).width + 150,
    h = 74;
  return { x0: (W - w) / 2, y0: H - 72 - h, w, h };
}
function subtitle(t) {
  const s = SUBS.find((s) => t >= s.t0 - 0.05 && t < s.t1);
  if (!s) return;
  const a = clamp((t - s.t0 + 0.05) / 0.22),
    fo = 1 - clamp((t - (s.t1 - 0.25)) / 0.25),
    { x0, y0, w, h } = subBox(s);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = fo;
  stampFn(
    ctx,
    (x) => {
      x.fillStyle = "rgba(243,231,198,.96)";
      x.fillRect(x0, y0, w, h);
      x.strokeStyle = PAL.sumi;
      x.lineWidth = 2.6;
      x.strokeRect(x0, y0, w, h);
      x.lineWidth = 1;
      x.strokeRect(x0 + 5, y0 + 5, w - 10, h - 10);
      x.fillStyle = PAL.sumi;
      x.textAlign = "left";
      x.textBaseline = "middle";
      x.font = "500 42px Shippori";
      x.fillText(s.text, x0 + 96, y0 + h / 2 + 2);
    },
    a,
    [0, 0],
  );
  const sc = sealCanvas("ቡ", 40, { seed: 17 });
  ctx.globalCompositeOperation = "multiply";
  ctx.globalAlpha = fo * a * 0.92;
  ctx.drawImage(sc, x0 + 30, y0 + h / 2 - sc.height / 2);
  ctx.restore();
}

// —— Test page: the cast ——
function testFigs() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(TX.paper, 0, 0);
  const ps = [
    "stand",
    "staff",
    "wonder",
    "eat",
    "crouch",
    "jump",
    "danceA",
    "danceB",
    "danceC",
    "kneel",
    "look",
  ];
  ps.forEach((p, i) => kaldi(ctx, 110 + i * 165, 330, 240, { pose: POSE[p], cherry: p === "eat" }));
  kaldi(ctx, 1840, 330, 240, { pose: walkPose(0.6, 0.22), basket: 1 });
  ["stand", "graze", "rear", "rear2", "leap", "hop", "butt"].forEach((p, i) =>
    goat(ctx, 140 + i * 250, 650, 150, {
      pose: p,
      coat: i % 2 ? PAL.cloth : "#4a3a2c",
      coatF: i % 2 ? "#d6c9a8" : "#33281e",
      patch: i % 2 ? null : PAL.cloth,
    }),
  );
  cleric(ctx, 200, 1020, 300, {
    who: "abbot",
    flip: true,
    handful: true,
    pose: { ...POSE.stand, an: [1.1, 1.0] },
  });
  cleric(ctx, 480, 1020, 300, {
    who: "abbot",
    flip: true,
    pose: { ...POSE.stand, an: [2.6, 0.5] },
  });
  cleric(ctx, 760, 1020, 300, { who: "abbot", cross: true });
  cleric(ctx, 1060, 1020, 260, {
    who: "monk",
    sit: true,
    cup: true,
    pose: { ...POSE.stand, an: [1.2, 1.5], eye: "wide" },
  });
  cleric(ctx, 1340, 1020, 260, {
    who: "monk",
    candleF: true,
    mequamia: true,
    pose: { ...POSE.stand, af: [1.1, 0.9] },
  });
  cleric(ctx, 1640, 1020, 260, {
    who: "abbot",
    sit: true,
    flip: true,
    cup: true,
    pose: { ...POSE.stand, an: [1.3, 1.4], eye: "wide" },
  });
  ctx.drawImage(TX.fiber, 0, 0);
}
function poster() {
  renderFrame(+(QS.get("pt") || 21.6), true);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  titleSlip(ctx, 580, 64, 760, 156);
  drawSeal(ctx, "ቃልዲ", 1376, 196, 76, 1, { seed: 9, normal: true });
  ctx.restore();
}
function render(t) {
  if (QS.get("test") === "figs") return testFigs(t);
  if (QS.has("poster")) return poster();
  renderFrame(t, NOSUB);
}
function renderFrame(t, nosub) {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalAlpha = 1;
  ctx.globalCompositeOperation = "source-over";
  ctx.fillStyle = "#161a22";
  ctx.fillRect(0, 0, W, H);
  const cam = camera(t),
    M = camMatrix(cam);
  drawScroll(M);
  const hw = W / 2 / cam.z,
    hh = H / 2 / cam.z;
  for (let i = 0; i < N; i++) {
    const x0 = SLOT(i),
      y0 = TOP(i);
    if (x0 + W < cam.cx - hw || x0 > cam.cx + hw || y0 > cam.cy + hh || y0 + SH[i] < cam.cy - hh)
      continue;
    drawSheet(i, t, [M[0], M[1], M[2], M[3], M[4] + M[0] * x0, M[5] + M[3] * y0]);
  }
  if (!nosub) subtitle(t);
}

// —— Reading check: subtitles and the title slip ——
window.TEXTS = (t) => {
  const out = [];
  const s = SUBS.find((s) => t >= s.t0 && t < s.t1);
  if (s) {
    const b = subBox(s);
    out.push({ id: s.id, text: s.text, x: b.x0, y: b.y0, w: b.w, h: b.h });
  }
  if (t >= T.title[0] + 0.3 && t < T.title[1]) {
    const c = camera(t),
      sx = W / 2 + c.z * (SLOT(0) + 250 - c.cx),
      sy = H / 2 + c.z * (96 - c.cy);
    out.push({
      id: "title",
      text: "Kaldi and the Dancing Goats",
      x: sx,
      y: sy,
      w: 760 * c.z,
      h: 156 * c.z,
    });
  }
  return out;
};

// —— Events (foley, voice, music cues) ——
function events() {
  const ev = [],
    add = (type, t, o = {}) => ev.push({ t: +t.toFixed(3), type, ...o });
  for (const [id, t0] of Object.entries(VO)) add("vo", t0, { id });
  T.print1.forEach((t) => {
    add("block", t - 0.12, { v: 0.6 });
    add("baren", t, { d: 0.36, v: 0.75 });
  });
  T.print6.forEach((t) => {
    add("block", t - 0.1, { v: 0.55 });
    add("baren", t, { d: 0.34, v: 0.7 });
  });
  T.wash.forEach((t) => add("lift", t, { d: 0.5, v: 0.6 }));
  add("slip", T.title[0] - 0.05, { v: 0.6 });
  add("seal", T.title[0] + 0.45, { v: 0.8 });
  add("slip", T.title[1], { v: 0.4 });
  for (const k of ["v1", "v2", "v3", "v4", "v5", "v6"]) {
    add("slip", T.cart[k][0], { v: 0.45 });
    add("seal", T.cart[k][1], { v: 0.8 });
  }
  add("seal", T.seal, { v: 1.2 });
  for (const k of ["pan12", "pan23", "pan34", "pan45", "pan56"])
    add("scroll", T[k][0], { d: T[k][1] - T[k][0], v: k === "pan34" ? 0.9 : 0.7 });
  add("scroll", T.tilt[0], { d: T.tilt[1] - T.tilt[0], v: 0.35 });
  add("amb", 0.3, { w: "highland", d: T.pan12[1] });
  add("amb", T.pan12[0] + 0.3, { w: "evening", d: T.pan34[1] - T.pan12[0] });
  add("amb", T.pan34[0] + 0.3, { w: "wind", d: T.pan45[1] - T.pan34[0] });
  add("amb", T.pan45[0] + 0.4, { w: "fire", d: T.pan56[1] - T.pan45[0] });
  add("amb", T.print6[0], { w: "night", d: T.wash[3] + 0.6 - T.print6[0] });
  [3.4, 5.6, 7.9].forEach((t) => add("bell", t, { v: 0.5 }));
  [4.4, 8.6].forEach((t) => add("bleat", t, { v: 0.5 }));
  for (let t = T.danceGo; t < T.pan23[1]; t += 0.25) add("hoof", t, { v: 0.5 + hash(t) * 0.4 });
  for (let t = T.danceGo; t < T.pan23[1]; t += 0.5)
    add("bell", t + hash(t * 3) * 0.12, { v: 0.55 });
  [11.4, 13.8, 17.4, 25.4].forEach((t) => add("bleat", t, { v: 0.7 }));
  add("crunch", T.eat[0] + 0.75);
  add("crunch", T.eat[0] + 1.15);
  add("whoosh", T.jump[0] - 0.05, { v: 0.8 });
  add("thump", T.jump[1], { v: 0.9 });
  for (let t = T.jump[1] + 0.25; t < T.dance[1]; t += 0.25) add("hoof", t, { v: 0.45 });
  for (let t = T.climb[0] + 0.2; t < T.climb[1]; t += 0.55) add("step", t, { v: 0.5 });
  add("creak", 29.6);
  add("creak", 32.1);
  add("stone", T.bell, { v: 1 });
  add("whoosh", T.throw[0], { v: 0.6 });
  add("sizzle", T.fly[1] - 0.05, { v: 1 });
  add("ma", T.ma[0], { d: T.ma[1] - T.ma[0] });
  add("crackle", T.crackle, { v: 1 });
  for (let t = T.crackle + 0.7; t < T.pan56[1]; t += 0.3 + hash(t) * 0.5)
    add("pop", t, { v: 0.5 + hash(t * 7) * 0.5 });
  add("rise", T.smoke, { d: 5.5 });
  add("gliss", T.print6[0] - 0.05);
  add("cup", T.print6[3] + 0.2);
  add("pour", T.pour[0] + 0.35, { d: T.pour[1] - T.pour[0] - 0.6 });
  add("end", DUR - 0.2);
  return ev.sort((a, b) => a.t - b.t);
}

window.render = render;
window.DUR = DUR;
window.EV = events();
window.SUBS = SUBS;
render(parseFloat(QS.get("t") ?? "20"));
window.READY = true;
