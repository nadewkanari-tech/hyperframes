/* eslint-disable no-unused-vars -- inlined into index.html by build.py, beside the vendored PF / ROUGH / FLUBBER and BEATS */
// Anbessa: a "living illustration" edit. One painted still (and its eyes-closed twin) is brought to
// life by code: a cut-and-push camera on the beat, blinks, glowing irises whose pupils morph to slits
// on the drop (flubber), ochre drips and lion-mane strands drawn as pen strokes (perfect-freehand),
// embers, RGB split, flashes and grain, and a title card underlined with Rough.js.
// Everything is a pure function of t, drawn from one clock tween: seek-safe and deterministic.
const { OPEN, DROP, END, DUR } = BEATS;
const B = 60 / BEATS.BPM;
const NS = "http://www.w3.org/2000/svg";
const $ = (id) => document.getElementById(id);
function el(tag, attrs, parent) {
  const n = document.createElementNS(NS, tag);
  for (const k in attrs) n.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(n);
  return n;
}
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const smooth = (u) => (u <= 0 ? 0 : u >= 1 ? 1 : u * u * (3 - 2 * u));
const EASE = {
  lin: (u) => u,
  inout: (u) => smooth(u),
  out: (u) => 1 - Math.pow(1 - u, 3),
};
// eased keyframes [[t, v], ...]
function keys(t, arr) {
  if (t <= arr[0][0]) return arr[0][1];
  for (let i = 1; i < arr.length; i++) {
    if (t <= arr[i][0]) {
      const [a, va] = arr[i - 1],
        [b, vb] = arr[i];
      return va + (vb - va) * smooth((t - a) / (b - a));
    }
  }
  return arr[arr.length - 1][1];
}
function strokeToD(pts) {
  if (pts.length < 3) return "";
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)} Q`;
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i],
      [x1, y1] = pts[(i + 1) % pts.length];
    d += `${x0.toFixed(1)},${y0.toFixed(1)} ${((x0 + x1) / 2).toFixed(1)},${((y0 + y1) / 2).toFixed(1)} `;
  }
  return d + "Z";
}
// a pen stroke through [x, y, pressure] points
function pen(pts, size, opt) {
  return strokeToD(
    PF.getStroke(pts, {
      size,
      thinning: 0.6,
      smoothing: 0.6,
      streamline: 0.2,
      simulatePressure: false,
      last: true,
      start: { taper: (opt && opt.t0) || 0, cap: true },
      end: { taper: (opt && opt.t1) || 0, cap: true },
    }),
  );
}

// ---- the beat: every hit that moves the picture (kick, clap, the drop, the last hit)
const HITS = [
  [OPEN, { punch: 0.05, shake: 9, rgb: 5, flash: 0.22, white: 0, glow: 0 }],
  [DROP, { punch: 0.09, shake: 22, rgb: 16, flash: 0.5, white: 0.32, glow: 0.3 }],
  [DROP + 2 * B, { punch: 0.05, shake: 12, rgb: 10, flash: 0.28, white: 0, glow: 0.2 }],
  [DROP + 2.5 * B, { punch: 0.03, shake: 9, rgb: 3, flash: 0.1, white: 0, glow: 0.25 }],
  [DROP + 4 * B, { punch: 0.07, shake: 16, rgb: 9, flash: 0.32, white: 0, glow: 0.3 }],
  [DROP + 6 * B, { punch: 0.05, shake: 12, rgb: 10, flash: 0.28, white: 0, glow: 0.2 }],
  [DROP + 6.5 * B, { punch: 0.03, shake: 9, rgb: 3, flash: 0.1, white: 0, glow: 0.25 }],
  [END, { punch: 0.08, shake: 20, rgb: 14, flash: 0.55, white: 0.25, glow: 0.3 }],
];
function hit(t, k, tau) {
  let v = 0;
  for (const [th, h] of HITS) if (t >= th && h[k]) v += h[k] * Math.exp(-(t - th) / tau);
  return v;
}
function shake(t) {
  let x = 0,
    y = 0;
  HITS.forEach(([th, h], i) => {
    if (t < th) return;
    const d = t - th,
      e = h.shake * Math.exp(-d / 0.14);
    x += e * Math.sin(d * 58 + i * 1.7);
    y += e * 0.7 * Math.cos(d * 47 + i * 2.9);
  });
  return [x, y];
}

// ---- camera: shots in picture pixels (1280x720), [t0, t1, from [fx, fy, zoom], to, ease]; hard cuts between shots
const SHOTS = [
  [0, OPEN, [670, 400, 1.04], [670, 388, 1.1], "inout"],
  [OPEN, 5.0, [670, 388, 1.1], [656, 364, 1.38], "inout"],
  [5.0, DROP, [656, 364, 1.38], [648, 362, 1.46], "lin"], // the held breath before the drop
  [DROP, DROP + 2 * B, [425, 358, 2.0], [413, 354, 2.22], "out"], // left eye
  [DROP + 2 * B, DROP + 4 * B, [916, 358, 2.0], [928, 354, 2.22], "out"], // right eye
  [DROP + 4 * B, END - B / 2, [670, 386, 1.16], [668, 362, 1.56], "out"],
  [END - B / 2, END, [668, 362, 1.56], [668, 360, 1.63], "lin"],
  [END, DUR, [668, 362, 1.66], [668, 354, 1.76], "out"],
];
function cam(t) {
  let s = SHOTS[SHOTS.length - 1];
  for (const sh of SHOTS)
    if (t < sh[1]) {
      s = sh;
      break;
    }
  const u = EASE[s[4]](clamp((t - s[0]) / (s[1] - s[0]), 0, 1));
  return s[2].map((v, i) => v + (s[3][i] - v) * u);
}

// ---- blinks: the eyes-closed twin fades over the open picture
function blink(t, t0) {
  const d = t - t0;
  if (d < 0 || d > 0.26) return 0;
  if (d < 0.06) return smooth(d / 0.06);
  if (d < 0.13) return 1;
  return 1 - smooth((d - 0.13) / 0.13);
}
function shutness(t) {
  const wake = t < OPEN ? 1 : 1 - smooth((t - OPEN) / 0.09);
  return Math.max(wake, blink(t, 3.4), blink(t, DROP + 6 * B));
}

// ---- irises and pupils (flubber: the round pupil becomes a slit on the drop)
const IRIS = [
  {
    cx: 412,
    cy: 348,
    px: 414,
    py: 340,
    cat: [403, 334],
    g: $("irisL"),
    pup: $("pupL"),
    c: $("catL"),
  },
  {
    cx: 927,
    cy: 352,
    px: 927.5,
    py: 340,
    cat: [916, 336],
    g: $("irisR"),
    pup: $("pupR"),
    c: $("catR"),
  },
];
function circleD(cx, cy, r) {
  const k = r * 0.5523;
  return `M${cx},${cy - r} C${cx + k},${cy - r} ${cx + r},${cy - k} ${cx + r},${cy} C${cx + r},${cy + k} ${cx + k},${cy + r} ${cx},${cy + r} C${cx - k},${cy + r} ${cx - r},${cy + k} ${cx - r},${cy} C${cx - r},${cy - k} ${cx - k},${cy - r} ${cx},${cy - r} Z`;
}
function slitD(cx, cy, h, w) {
  return `M${cx},${cy - h} C${cx + w},${cy - h * 0.45} ${cx + w},${cy + h * 0.45} ${cx},${cy + h} C${cx - w},${cy + h * 0.45} ${cx - w},${cy - h * 0.45} ${cx},${cy - h} Z`;
}
IRIS.forEach((e) => {
  e.core = el("circle", { cx: e.cx, cy: e.cy, r: 40, fill: "url(#gIris)" }, e.g);
  e.halo = el("circle", { cx: e.cx, cy: e.cy + 6, r: 135, fill: "url(#gHalo)" }, $("halo"));
  e.round = circleD(e.px, e.py, 9.5);
  e.slit = slitD(e.cx + 1, e.cy + 2, 36, 7.5);
  e.morph = FLUBBER.interpolate(e.round, e.slit, { maxSegmentLength: 2 });
});

// ---- ochre drips: [x0, y0, length, t0, t1, width, seed]
const DRIPS = [
  [318, 416, 150, OPEN + 0.4, DROP + 1.5, 4.4, 1],
  [372, 424, 105, 2.6, DROP + 2.5, 3.2, 2],
  [442, 414, 175, DROP - 1.0, END, 3.8, 3],
  [880, 420, 135, OPEN + 1.0, DROP + 2.0, 4.2, 4],
  [946, 428, 165, 3.4, END - 0.3, 3.4, 5],
  [1012, 418, 95, DROP, END, 3.0, 6],
].map(([x0, y0, len, t0, t1, w, seed]) => {
  const g = $("drips");
  return {
    x0,
    y0,
    len,
    t0,
    t1,
    w,
    seed,
    body: el("path", { fill: "#4c0605", opacity: 0.9 }, g),
    shine: el("path", { fill: "#ff6a55", opacity: 0.16 }, g),
    bead: el("circle", { fill: "#5a0706", opacity: 0.92 }, g),
  };
});
function drawDrip(d, t) {
  const p = clamp((t - d.t0) / (d.t1 - d.t0), 0, 1);
  // runs in surges: fast, hesitate, fast
  const q = clamp(p + 0.06 * Math.sin(p * Math.PI * 3), 0, 1);
  const L = d.len * (1 - Math.pow(1 - q, 1.6));
  if (L < 2) {
    d.body.setAttribute("d", "");
    d.shine.setAttribute("d", "");
    d.bead.setAttribute("r", 0);
    return;
  }
  const pts = [],
    hi = [];
  for (let s = 0; s <= L; s += 3) {
    const x = d.x0 + 2.2 * Math.sin(s / 26 + d.seed) + 1.1 * Math.sin(s / 9 + d.seed * 2);
    const pr = 0.5 + 0.18 * Math.sin(s / 17 + d.seed * 3) + 0.4 * smooth((s - L + 18) / 18);
    pts.push([x, d.y0 + s, clamp(pr, 0.1, 1)]);
    hi.push([x - d.w * 0.22, d.y0 + s, clamp(pr * 0.5, 0.05, 1)]);
  }
  const tip = pts[pts.length - 1];
  d.body.setAttribute("d", pen(pts, d.w * 1.6, { t0: 4 }));
  d.shine.setAttribute("d", pen(hi, d.w * 0.38, { t0: 12, t1: 10 }));
  d.bead.setAttribute("cx", tip[0].toFixed(1));
  d.bead.setAttribute("cy", (tip[1] + d.w * 0.25).toFixed(1));
  d.bead.setAttribute("r", (d.w * 1.05).toFixed(2));
}

// ---- lion-mane strands: a resting curve that sways from its root, [x0, y0, x1, y1, bend, width, colour, phase]
const DARK = "#120b07",
  TAWNY = "#a37d52";
function makeStrands(defs, g, kind) {
  return defs.map(([x0, y0, x1, y1, bend, w, col, ph]) => ({
    x0,
    y0,
    x1,
    y1,
    bend,
    w,
    ph,
    n: el("path", { fill: col, opacity: kind === "near" ? 0.82 : col === TAWNY ? 0.62 : 0.8 }, g),
  }));
}
const MID = makeStrands(
  [
    [520, 40, 566, 335, 40, 2.3, DARK, 0.0],
    [598, 28, 640, 425, -30, 1.6, TAWNY, 1.3],
    [702, 18, 690, 300, 26, 2.1, DARK, 2.2],
    [762, 48, 826, 362, -35, 1.5, TAWNY, 3.1],
    [300, 58, 252, 282, 30, 2.5, DARK, 4.0],
    [1040, 60, 1092, 300, -25, 2.3, DARK, 5.2],
    [462, 30, 430, 252, 20, 1.4, TAWNY, 0.7],
    [868, 36, 900, 262, 22, 1.7, DARK, 2.8],
  ],
  $("strands"),
  "mid",
);
const NEAR = makeStrands(
  [
    [-60, -60, 420, 760, 140, 16, "#0a0605", 0.4],
    [1990, -40, 1520, 700, -120, 20, "#0a0605", 2.1],
    [1780, -80, 1640, 300, 60, 9, "#0d0806", 3.7],
  ],
  $("near-strands"),
  "near",
);
function drawStrand(s, t, amp, ox, oy) {
  const mx = (s.x0 + s.x1) / 2,
    my = (s.y0 + s.y1) / 2;
  const dx = s.x1 - s.x0,
    dy = s.y1 - s.y0,
    len = Math.hypot(dx, dy);
  const cx = mx - (dy / len) * s.bend,
    cy = my + (dx / len) * s.bend;
  const pts = [],
    N = 28;
  for (let i = 0; i <= N; i++) {
    const u = i / N,
      a = (1 - u) * (1 - u),
      b = 2 * (1 - u) * u,
      c = u * u;
    let x = a * s.x0 + b * cx + c * s.x1,
      y = a * s.y0 + b * cy + c * s.y1;
    const sw =
      amp *
      Math.pow(u, 1.6) *
      (Math.sin(t * 1.25 + s.ph + u * 1.4) + 0.35 * Math.sin(t * 2.9 + s.ph * 2));
    x += sw + ox;
    y += 0.25 * sw * u + oy;
    pts.push([x, y, 0.95 - 0.55 * u]);
  }
  s.n.setAttribute("d", pen(pts, s.w, { t1: len * 0.3 }));
}

// ---- embers and dust in front of the face
const MOTES = (() => {
  const R = rng(77),
    g = $("motes"),
    out = [];
  for (let i = 0; i < 54; i++) {
    const ember = i % 3 !== 0;
    out.push({
      x: R() * 1920,
      y: R() * 1180,
      r: 1.1 + R() * 2.6,
      v: 14 + R() * 42,
      sw: 8 + R() * 22,
      ph: R() * 6.28,
      f: 1.5 + R() * 3,
      late: ember && i % 2 === 0, // half the embers only arrive with the drop
      n: el("circle", { fill: ember ? "#ff7a3c" : "#9fe6ee" }, g),
    });
  }
  return out;
})();

// ---- title card: Rough.js rules either side of ANBESSA, drawn on after the last hit
const RULES = (() => {
  const gen = ROUGH.generator(),
    svg = $("t-lines"),
    out = [];
  [
    [560, 22, 780, 22, 11],
    [1140, 22, 1360, 22, 12],
  ].forEach(([x1, y1, x2, y2, seed]) => {
    gen
      .toPaths(
        gen.line(x1, y1, x2, y2, {
          seed,
          roughness: 1.6,
          bowing: 2.2,
          stroke: "#b5141c",
          strokeWidth: 2.2,
        }),
      )
      .forEach((p) => {
        const n = el(
          "path",
          {
            d: p.d,
            fill: "none",
            stroke: p.stroke,
            "stroke-width": p.strokeWidth,
            "stroke-linecap": "round",
          },
          svg,
        );
        const L = n.getTotalLength() + 4;
        n.setAttribute("stroke-dasharray", L);
        out.push({ n, L, rtl: x1 > 960 });
      });
  });
  return out;
})();

const stage = $("stage"),
  shut = $("shut"),
  dim = $("dim"),
  flash = $("flash"),
  white = $("white"),
  title = $("title"),
  tEn = $("t-en"),
  rgbR = $("rgbR"),
  rgbB = $("rgbB"),
  turb = $("turb");

function render(t) {
  // camera
  let [fx, fy, z] = cam(t);
  z *= 1 + hit(t, "punch", 0.13);
  const k = 1.5 * z,
    m = 34 / k;
  fx = clamp(fx, 640 / z + m, 1280 - 640 / z - m);
  fy = clamp(fy, 360 / z + m, 720 - 360 / z - m);
  const [sx, sy] = shake(t);
  const hx = 4 * Math.sin(t * 0.9) + 2.5 * Math.sin(t * 1.7 + 1),
    hy = 3 * Math.sin(t * 1.1 + 2) + 1.5 * Math.sin(t * 2.3);
  stage.style.transform = `translate(${(960 - fx * k + sx + hx).toFixed(2)}px, ${(540 - fy * k + sy + hy).toFixed(2)}px) scale(${k.toFixed(4)})`;

  // RGB split on the hits
  const split = hit(t, "rgb", 0.09);
  if (split > 0.3) {
    stage.style.filter = "url(#rgb)";
    rgbR.setAttribute("dx", (split / k).toFixed(2));
    rgbB.setAttribute("dx", (-split / k).toFixed(2));
  } else stage.style.filter = "none";

  // eyes
  const sh = shutness(t),
    eo = 1 - sh;
  shut.style.opacity = sh.toFixed(3);
  dim.style.opacity = keys(t, [
    [0, 1],
    [0.7, 0.5],
    [OPEN - 0.05, 0.42],
    [OPEN + 0.12, 0.1],
    [5.0, 0.08],
    [DROP - 0.02, 0.45],
    [DROP, 0],
    [END - B / 2, 0.03],
    [END - 0.02, 0.5],
    [END + 0.05, 0.6],
    [END + 0.8, 0.86],
    [DUR, 0.9],
  ]).toFixed(3);
  const glow =
    keys(t, [
      [0, 0],
      [OPEN, 0],
      [OPEN + 0.03, 1],
      [OPEN + 0.6, 0.5],
      [5.0, 0.62],
      [DROP - 0.02, 0.38],
      [DROP, 1],
      [DROP + 0.5, 0.72],
      [END - B / 2, 0.72],
      [END - 0.02, 0.95],
      [END + 0.03, 1.15],
      [END + 0.6, 0.9],
      [DUR, 0.85],
    ]) +
    hit(t, "glow", 0.2) +
    0.05 * Math.sin(t * 13) +
    0.03 * Math.sin(t * 29);
  const slitU = smooth((t - DROP) / 0.3);
  IRIS.forEach((e) => {
    e.core.setAttribute("opacity", clamp(glow * eo * 0.85, 0, 1).toFixed(3));
    e.halo.setAttribute("opacity", clamp(glow * eo * 0.62, 0, 1).toFixed(3));
    const on = t >= DROP ? eo : 0;
    e.pup.setAttribute("d", slitU <= 0 ? e.round : slitU >= 1 ? e.slit : e.morph(slitU));
    e.pup.setAttribute("opacity", (on * 0.97).toFixed(3));
    e.c.setAttribute("cx", e.cat[0] + 0.6 * Math.sin(t * 7));
    e.c.setAttribute("cy", e.cat[1]);
    e.c.setAttribute("opacity", (on * (0.8 + 0.2 * Math.sin(t * 11))).toFixed(3));
  });

  // drips, strands, motes
  DRIPS.forEach((d) => drawDrip(d, t));
  const gust = 9 + (30 * hit(t, "shake", 0.5)) / 22;
  MID.forEach((s) => drawStrand(s, t, gust, 0, 0));
  const ox = -(fx - 670) * 0.9 + sx * 1.6,
    oy = -(fy - 362) * 0.9 + sy * 1.6;
  NEAR.forEach((s) => drawStrand(s, t, gust * 2.4, ox, oy));
  const lateOn = smooth((t - DROP) / 0.4);
  MOTES.forEach((p) => {
    const y = ((((p.y - p.v * t) % 1180) + 1180) % 1180) - 50 + oy * 1.4;
    const x = p.x + p.sw * Math.sin(t * 0.8 + p.ph) + ox * 1.4;
    const fl = 0.45 + 0.35 * Math.sin(t * p.f + p.ph) + 0.2 * Math.sin(t * p.f * 2.3);
    const show = (p.late ? lateOn : 1) * smooth(t / 0.8);
    p.n.setAttribute("cx", x.toFixed(1));
    p.n.setAttribute("cy", y.toFixed(1));
    p.n.setAttribute("r", p.r);
    p.n.setAttribute("opacity", clamp(fl * show, 0, 1).toFixed(3));
  });

  // flashes
  flash.style.opacity = clamp(hit(t, "flash", 0.12), 0, 1).toFixed(3);
  white.style.opacity = clamp(hit(t, "white", 0.05), 0, 1).toFixed(3);

  // title
  const tu = smooth((t - END - 0.05) / 0.5);
  title.style.opacity = tu.toFixed(3);
  title.style.transform = `translateY(${((1 - tu) * 18).toFixed(1)}px)`;
  title.style.filter = tu < 1 ? `blur(${((1 - tu) * 6).toFixed(2)}px)` : "none";
  tEn.style.letterSpacing = (0.62 + 0.3 * (1 - tu)).toFixed(3) + "em";
  const ru = smooth((t - END - 0.4) / 0.55);
  RULES.forEach((r) =>
    r.n.setAttribute("stroke-dashoffset", ((r.rtl ? -1 : 1) * r.L * (1 - ru)).toFixed(1)),
  );

  // grain at twelve frames a second
  turb.setAttribute("seed", 1 + (Math.floor(t * 12) % 48));
}

const clock = { t: 0 };
render(0);
const tl = gsap.timeline({ paused: true });
tl.fromTo(
  clock,
  { t: 0 },
  { t: DUR, duration: DUR, ease: "none", onUpdate: () => render(clock.t) },
  0,
);
window.__timelines = window.__timelines || {};
window.__timelines["main"] = tl;
