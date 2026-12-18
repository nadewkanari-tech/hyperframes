/* eslint-disable no-unused-vars -- inlined into index.html by build.py, beside the vendored PF / ROUGH / FLUBBER and BEATS */
// Motalami: a "living illustration" reel. Fourteen cel-shaded stills are brought to life by code:
// a cut-and-push camera locked to the score, code-drawn eyelids that open and blink, glowing irises,
// embers, ash, falling feathers and anime speed lines drawn as pen strokes (perfect-freehand), god
// rays, a sun that morphs into a cross (flubber), title rules drawn with Rough.js, RGB split, flashes
// and grain, and kinetic captions that tell the story. Everything is a pure function of t.
const B = 60 / BEATS.BPM;
const DUR = BEATS.DUR;
const bt = (b) => b * B; // beats -> seconds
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

// ---- the beat: every hit that moves the picture
const HITS = [];
const H = (b, h) => HITS.push([bt(b), h]);
H(BEATS.OPEN, { punch: 0.05, shake: 8, rgb: 5, flash: 0.25 });
H(BEATS.TITLE, { punch: 0.04, shake: 10, rgb: 6, flash: 0.2 });
function groove(s, bars, heavy) {
  for (let i = 0; i < bars; i++) {
    const b = s + 4 * i,
      g = heavy ? 1.3 : 1;
    if (i > 0) H(b, { punch: 0.035 * g, shake: 9 * g, rgb: 5 * g, flash: 0.1 * g });
    H(b + 2, { punch: 0.025 * g, shake: 7 * g, rgb: 9 * g, flash: 0.14 * g });
    H(b + 2.5, { punch: 0.02 * g, shake: 5 * g });
  }
}
H(BEATS.DROP1, { punch: 0.1, shake: 24, rgb: 16, flash: 0.55, white: 0.3 });
groove(BEATS.DROP1, 5, false);
H(BEATS.BREAK, { white: 0.75, punch: 0.03 });
H(BEATS.MONK, { punch: 0.03, shake: 5, flash: 0.1 });
for (let b = BEATS.RISE; b < BEATS.DROP2; b++) H(b, { punch: 0.03, shake: 8, rgb: 4 });
H(BEATS.DROP2, { punch: 0.1, shake: 24, rgb: 16, flash: 0.55, white: 0.3 });
groove(BEATS.DROP2, 2, true);
H(76, { white: 0.22, punch: 0.04, shake: 10, rgb: 8 });
H(BEATS.CALM, { white: 0.6 });
H(BEATS.END, { punch: 0.08, shake: 20, rgb: 14, flash: 0.55, white: 0.25 });
function hit(t, k, tau) {
  let v = 0;
  for (const [th, h] of HITS) if (t >= th && h[k]) v += h[k] * Math.exp(-(t - th) / tau);
  return v;
}
function shake(t) {
  let x = 0,
    y = 0;
  HITS.forEach(([th, h], i) => {
    if (t < th || !h.shake) return;
    const d = t - th,
      e = h.shake * Math.exp(-d / 0.14);
    x += e * Math.sin(d * 58 + i * 1.7);
    y += e * 0.7 * Math.cos(d * 47 + i * 2.9);
  });
  return [x, y];
}

// ---- shots: [beat0, beat1, picture, from [fx, fy, zoom], to, ease, look]; hard cuts between them.
// look: eyes (code-drawn lids + glow, k4 only), fire, embers, ash, feathers, speed, rays [x, y] in
// picture px, dark (extra dim), warm (golden soft-light), glyph (the sun becomes a cross).
const SHOTS = [
  [0, 12, "k4", [488, 214, 3.0], [488, 216, 3.35], "inout", { eyes: 1, fire: 0.3 }],
  [12, 18, "k1", [640, 420, 1.12], [600, 250, 1.32], "inout", { fire: 0.6, embers: 0.6 }],
  [18, 22, "k3", [980, 420, 1.45], [560, 330, 1.45], "inout", { fire: 0.7, embers: 0.9 }],
  [22, 24, "k4", [488, 230, 1.9], [488, 225, 2.05], "lin", { eyes: 1, fire: 0.4 }],
  [
    24,
    26,
    "r3",
    [540, 300, 1.5],
    [528, 272, 1.75],
    "out",
    { fire: 1, embers: 1, ash: 1, speed: 1 },
  ],
  [26, 30, "r2", [820, 330, 1.3], [600, 370, 1.45], "out", { fire: 0.6, embers: 0.8, ash: 0.6 }],
  [30, 34, "r1", [600, 420, 1.15], [680, 220, 1.4], "out", { fire: 0.6, embers: 0.9, ash: 0.8 }],
  [34, 40, "r4", [330, 280, 1.55], [980, 450, 1.55], "inout", { fire: 0.4, embers: 0.6, ash: 0.5 }],
  [40, 44, "a1", [700, 520, 1.9], [690, 500, 2.05], "lin", { dark: 0.35, embers: 0.4 }],
  [44, 50, "a1", [690, 480, 1.6], [600, 230, 1.25], "out", { rays: [608, 128], feathers: 1 }],
  [50, 53, "a2", [680, 250, 1.35], [640, 420, 1.3], "inout", { rays: [688, 144], feathers: 1 }],
  [53, 56, "a3", [420, 330, 1.15], [440, 300, 1.3], "inout", { rays: [480, 176], feathers: 0.6 }],
  [
    56,
    62,
    "g2",
    [1040, 380, 1.7],
    [1060, 330, 1.95],
    "inout",
    { rays: [990, -20], raysAmt: 0.5, embers: 0.3 },
  ],
  [62, 68, "g4", [640, 380, 1.12], [640, 360, 1.2], "inout", { fire: 0.3, embers: 0.4 }],
  [68, 69, "g1", [400, 200, 2.0], [400, 196, 2.06], "out", { fire: 0.4, embers: 0.6 }],
  [69, 70, "g1", [1010, 300, 2.0], [1010, 296, 2.06], "out", {}],
  [70, 71, "g1", [410, 170, 2.5], [410, 166, 2.58], "out", { fire: 0.5, embers: 0.7 }],
  [71, 72, "g1", [1010, 290, 2.5], [1010, 286, 2.58], "out", {}],
  [
    72,
    74,
    "g4",
    [200, 330, 1.7],
    [190, 320, 1.85],
    "out",
    { fire: 1.1, embers: 1, ash: 0.8, speed: 1 },
  ],
  [74, 76, "g4", [640, 360, 1.12], [640, 350, 1.22], "out", { fire: 0.8, embers: 0.9, ash: 1 }],
  [76, 78, "g2", [640, 360, 1.2], [640, 360, 1.3], "lin", { dark: 0.6, glyph: 1, embers: 0.5 }],
  [78, 80, "g4", [1150, 360, 1.7], [1150, 340, 1.85], "out", { fire: 0.4, ash: 0.6 }],
  [
    80,
    88,
    "k2",
    [560, 300, 1.25],
    [560, 200, 1.75],
    "inout",
    { warm: 1, rays: [700, -60], raysAmt: 0.55, embers: 0.4 },
  ],
  [
    88,
    95,
    "k4",
    [488, 236, 2.0],
    [488, 232, 2.25],
    "out",
    { eyes: 1, dark: 0.82, fire: 0.3, embers: 0.5 },
  ],
].map(([b0, b1, img, from, to, ease, look]) => ({
  t0: bt(b0),
  t1: bt(b1),
  img,
  from,
  to,
  ease,
  look,
}));
function shotAt(t) {
  for (const s of SHOTS) if (t < s.t1) return s;
  return SHOTS[SHOTS.length - 1];
}
const IMGS = {};
SHOTS.forEach((s) => (IMGS[s.img] = $("i-" + s.img)));

// ---- k4's eyes: lids drawn in code over the open painted eyes. [corner A, corner B, upper apex, lower apex, iris]
const EYES = [
  { A: [401, 196], B: [456, 212], U: [425, 192.5], L: [429, 212.5], I: [428, 204], s: "L" },
  { A: [523, 224], B: [571, 229.5], U: [545, 217.5], L: [547, 232], I: [545, 225], s: "R" },
].map((e) => {
  const ctl = (P) => [2 * P[0] - (e.A[0] + e.B[0]) / 2, 2 * P[1] - (e.A[1] + e.B[1]) / 2];
  e.cu = ctl(e.U);
  e.cl = ctl(e.L);
  e.lid = $("lid" + e.s);
  e.lash = $("lash" + e.s);
  e.lid.removeAttribute("fill");
  const lid = el("path", { fill: e.s === "L" ? "#2b1309" : "#26110a" }, e.lid.parentNode);
  const lash = el(
    "path",
    { fill: "none", stroke: "#0a0302", "stroke-width": 2.6, "stroke-linecap": "round" },
    e.lash.parentNode,
  );
  e.lid.remove();
  e.lash.remove();
  e.lid = lid;
  e.lash = lash;
  $("alm" + e.s + "p").setAttribute(
    "d",
    `M${e.A[0] - 3},${e.A[1]} Q${e.cu[0]},${e.cu[1] - 4} ${e.B[0] + 3},${e.B[1]} Q${e.cl[0]},${e.cl[1] + 3} ${e.A[0] - 3},${e.A[1]} Z`,
  );
  e.core = el("circle", { cx: e.I[0], cy: e.I[1], r: 11, fill: "url(#gEye)" }, $("eyeg"));
  e.halo = el("circle", { cx: e.I[0], cy: e.I[1] + 2, r: 46, fill: "url(#gHalo)" }, $("eyeg"));
  return e;
});
function lidPaths(e, c) {
  // the lid's lower edge slides from the upper lid line down to the lower one
  const m = [e.cu[0] + (e.cl[0] - e.cu[0]) * c, e.cu[1] - 3 + (e.cl[1] + 4 - e.cu[1] + 3) * c];
  const [A, Bp] = [e.A, e.B];
  return [
    `M${A[0] - 4},${A[1] - 2} Q${e.cu[0]},${e.cu[1] - 10} ${Bp[0] + 4},${Bp[1] - 2} Q${m[0].toFixed(1)},${m[1].toFixed(1)} ${A[0] - 4},${A[1] - 2} Z`,
    `M${A[0]},${A[1]} Q${m[0].toFixed(1)},${m[1].toFixed(1)} ${Bp[0]},${Bp[1]}`,
  ];
}
function blink(t, t0) {
  const d = t - t0;
  if (d < 0 || d > 0.26) return 0;
  if (d < 0.06) return smooth(d / 0.06);
  if (d < 0.13) return 1;
  return 1 - smooth((d - 0.13) / 0.13);
}
function closedness(t) {
  if (t < bt(12)) {
    const wake = t < bt(BEATS.OPEN) ? 1 : 1 - smooth((t - bt(BEATS.OPEN)) / 0.12);
    return Math.max(wake, blink(t, bt(8.5)));
  }
  if (t < bt(24)) return smooth((t - bt(23.35)) / 0.16);
  return Math.max(smooth((t - bt(93.4)) / 0.55), blink(t, bt(90.5)));
}

// ---- particles in screen space
const EMBERS = (() => {
  const R = rng(91),
    g = $("embers"),
    out = [];
  for (let i = 0; i < 70; i++)
    out.push({
      x: R() * 1920,
      y: R() * 1180,
      r: 1.2 + R() * 2.8,
      v: 40 + R() * 90,
      sw: 10 + R() * 30,
      ph: R() * 6.28,
      f: 2 + R() * 4,
      lvl: R(),
      n: el("circle", { fill: i % 4 === 0 ? "#ffd27a" : "#ff6a1f" }, g),
    });
  return out;
})();
const ASH = (() => {
  const R = rng(17),
    g = $("ash"),
    out = [];
  for (let i = 0; i < 46; i++)
    out.push({
      x: R() * 1920,
      y: R() * 1180,
      s: 2 + R() * 4,
      v: 30 + R() * 50,
      sw: 20 + R() * 40,
      ph: R() * 6.28,
      lvl: R(),
      n: el("rect", { fill: "#8d8680" }, g),
    });
  return out;
})();
const FEATHERS = (() => {
  const R = rng(5),
    g = $("feathers"),
    out = [];
  for (let i = 0; i < 16; i++) {
    const len = 46 + R() * 50,
      bend = (R() - 0.5) * 16;
    const vane = [],
      quill = [];
    for (let j = 0; j <= 20; j++) {
      const u = j / 20,
        x = -len / 2 + u * len,
        y = bend * Math.sin(u * Math.PI);
      vane.push([x, y, Math.pow(Math.sin(Math.PI * Math.min(1, u * 1.15)), 0.6) * 0.95 + 0.05]);
      quill.push([x - 3, y + 0.5, 0.5]);
    }
    const n = el("g", {}, g);
    el(
      "path",
      { d: pen(vane, len * 0.32, { t0: 2, t1: len * 0.3 }), fill: "#f7eedb", opacity: 0.9 },
      n,
    );
    el("path", { d: pen(quill, 1.6, { t1: 20 }), fill: "#b89a64", opacity: 0.9 }, n);
    out.push({
      x: R() * 1920,
      y: R() * 1200,
      v: 45 + R() * 50,
      sw: 50 + R() * 80,
      ph: R() * 6.28,
      rot: R() * 360,
      spin: 30 + R() * 50,
      sc: 0.6 + R() * 0.9,
      n,
    });
  }
  return out;
})();
const SPEED = (() => {
  const nodes = [];
  for (let i = 0; i < 34; i++) nodes.push(el("path", { fill: "#fff7ea" }, $("speed")));
  return { nodes, seed: -1 };
})();
function drawSpeed(t, amt) {
  const seed = Math.floor(t * 15);
  if (amt <= 0) {
    $("speed").setAttribute("opacity", 0);
    return;
  }
  $("speed").setAttribute("opacity", amt.toFixed(3));
  if (seed === SPEED.seed) return;
  SPEED.seed = seed;
  const R = rng(1000 + seed);
  SPEED.nodes.forEach((n) => {
    const a = R() * Math.PI * 2,
      r0 = 560 + R() * 260,
      r1 = 1250;
    const ca = Math.cos(a),
      sa = Math.sin(a);
    const pts = [];
    for (let j = 0; j <= 6; j++) {
      const r = r1 - (r1 - r0) * (j / 6);
      pts.push([960 + ca * r * 1.25, 540 + sa * r * 0.9, 1 - j / 7]);
    }
    n.setAttribute("d", pen(pts, 6 + R() * 10, { t1: 160 }));
    n.setAttribute("opacity", (0.25 + R() * 0.45).toFixed(2));
  });
}
const RAYS = (() => {
  const g = $("rayg"),
    out = [],
    R = rng(33);
  for (let i = 0; i < 11; i++) {
    const w = 0.03 + R() * 0.05,
      L = 1500 + R() * 600;
    out.push({
      base: (i - 5) * 0.16 + (R() - 0.5) * 0.08,
      sp: 0.2 + R() * 0.3,
      ph: R() * 6.28,
      n: el(
        "path",
        {
          d: `M0,0 L${L},${-L * w} L${L},${L * w} Z`,
          fill: "url(#gRay)",
          opacity: (0.35 + R() * 0.5).toFixed(2),
        },
        g,
      ),
    });
  }
  return out;
})();

// ---- the sun becomes a cross (flubber), circled by a Rough.js ring
const GLYPH = (() => {
  const star = [];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2 - Math.PI / 2,
      r = i % 2 === 0 ? 200 : 120;
    star.push([r * Math.cos(a), r * Math.sin(a)]);
  }
  const a = 34,
    w = 95,
    L = 200,
    cross = [];
  for (let q = 0; q < 4; q++) {
    const ang = (q * Math.PI) / 2;
    const rot = ([x, y]) => [
      x * Math.cos(ang) - y * Math.sin(ang),
      x * Math.sin(ang) + y * Math.cos(ang),
    ];
    [
      [-a, -a],
      [-w, -L],
      [w, -L],
      [a, -a],
    ].forEach((p) => cross.push(rot(p)));
  }
  const ptsD = (p) => "M" + p.map(([x, y]) => `${x.toFixed(1)},${y.toFixed(1)}`).join(" L") + " Z";
  const gen = ROUGH.generator(),
    ring = [];
  gen
    .toPaths(gen.circle(0, 0, 560, { seed: 7, roughness: 1.4, stroke: "#f0c060", strokeWidth: 3 }))
    .forEach((p) => {
      const n = el(
        "path",
        { d: p.d, fill: "none", stroke: p.stroke, "stroke-width": 3, "stroke-linecap": "round" },
        $("ring"),
      );
      const len = n.getTotalLength() + 4;
      n.setAttribute("stroke-dasharray", len);
      ring.push({ n, len });
    });
  return {
    starD: ptsD(star),
    crossD: ptsD(cross),
    morph: FLUBBER.interpolate(star, cross, { maxSegmentLength: 2 }),
    ring,
  };
})();

// ---- end title rules (Rough.js), drawn outward from MOTALAMI
const RULES = (() => {
  const gen = ROUGH.generator(),
    svg = $("end-lines"),
    out = [];
  [
    [480, 30, 680, 30, 11],
    [1240, 30, 1440, 30, 12],
  ].forEach(([x1, y1, x2, y2, seed]) => {
    gen
      .toPaths(
        gen.line(x1, y1, x2, y2, {
          seed,
          roughness: 1.6,
          bowing: 2.2,
          stroke: "#d9a441",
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
        out.push({ n, L, rtl: x1 < 960 });
      });
  });
  return out;
})();

// ---- kinetic captions: [beat0, beat1, text]; *word* = gold
const CAPS = [
  [5, 11, "Thirteenth century. South of the *Abay*."],
  [12.5, 17.5, "One kingdom made the highlands *tremble*."],
  [26, 29.75, "*Shewa* paid it tribute."],
  [30, 33.75, "The armies sent against it were *destroyed*."],
  [34.5, 39.5, "Its raiders reached *Zorare*, in Shewa,"],
  [40, 43.75, "and carried off a woman, *Egzi’e* *Haraya*."],
  [46, 50.5, "Legend says the Archangel *Michael*"],
  [50.5, 55.5, "came for her, and brought her *home*."],
  [57, 61.75, "Her son became a monk: *Tekle* *Haymanot*."],
  [62.5, 67.5, "Years later, he walked into *Damot*"],
  [68, 71.5, "and stood before the *king*."],
  [73, 79.5, "The sacred groves of *Däsk* fell."],
  [81, 84.25, "The Acts of Tekle Haymanot say"],
  [84.25, 87.5, "*Motalami* was baptized."],
].map(([b0, b1, text]) => {
  const d = document.createElement("div");
  d.className = "cap";
  const words = text.split(" ").map((w) => {
    const s = document.createElement("span");
    const em = w.includes("*");
    s.className = em ? "w em" : "w";
    s.textContent = w.replace(/\*/g, "");
    d.appendChild(s);
    return s;
  });
  $("caps").appendChild(d);
  return { t0: bt(b0), t1: bt(b1), d, words, on: false };
});
function drawCaps(t) {
  let bg = 0;
  CAPS.forEach((c) => {
    bg = Math.max(bg, smooth((t - c.t0 + 0.1) / 0.3) * (1 - smooth((t - c.t1) / 0.3)));
    const live = t >= c.t0 && t < c.t1;
    if (!live) {
      if (c.on) {
        c.d.style.opacity = 0;
        c.on = false;
      }
      return;
    }
    c.on = true;
    c.d.style.opacity = (1 - smooth((t - (c.t1 - 0.22)) / 0.22)).toFixed(3);
    c.words.forEach((w, i) => {
      const u = smooth((t - c.t0 - i * 0.075) / 0.32);
      w.style.opacity = u.toFixed(3);
      w.style.transform = `translateY(${((1 - u) * 16).toFixed(1)}px)`;
      w.style.filter = u < 1 ? `blur(${((1 - u) * 8).toFixed(2)}px)` : "none";
    });
  });
  $("capbg").style.opacity = bg.toFixed(3);
}
function card(node, t, t0, t1) {
  const u = smooth((t - t0) / 0.55),
    o = t1 ? 1 - smooth((t - (t1 - 0.3)) / 0.3) : 1;
  node.style.opacity = (u * o).toFixed(3);
  node.style.transform = `translateY(${((1 - u) * 20).toFixed(1)}px)`;
  node.style.filter = u < 1 ? `blur(${((1 - u) * 7).toFixed(2)}px)` : "none";
  const en = node.querySelector(".en");
  en.style.letterSpacing = (0.6 + 0.35 * (1 - u)).toFixed(3) + "em";
}

const stage = $("stage"),
  lids = $("lids"),
  eyeglow = $("eyeglow"),
  dim = $("dim"),
  fireRect = $("fireRect"),
  rayg = $("rayg"),
  tint = $("tint"),
  flash = $("flash"),
  white = $("white"),
  glyph = $("glyph"),
  glyphP = $("glyphP"),
  cardDamot = $("card-damot"),
  cardEnd = $("card-end"),
  fine = $("fine"),
  rgbR = $("rgbR"),
  rgbB = $("rgbB"),
  turb = $("turb");
let lastImg = null;

function render(t) {
  const s = shotAt(t),
    L = s.look;
  if (lastImg !== s.img) {
    if (lastImg) IMGS[lastImg].style.display = "none";
    IMGS[s.img].style.display = "block";
    lastImg = s.img;
  }

  // camera
  const u = EASE[s.ease](clamp((t - s.t0) / (s.t1 - s.t0), 0, 1));
  let [fx, fy, z] = s.from.map((v, i) => v + (s.to[i] - v) * u);
  z *= 1 + hit(t, "punch", 0.13);
  const k = 1.5 * z,
    m = 34 / k;
  fx = clamp(fx, 640 / z + m, 1280 - 640 / z - m);
  fy = clamp(fy, 360 / z + m, 720 - 360 / z - m);
  const [sx, sy] = shake(t);
  const hx = 4 * Math.sin(t * 0.9) + 2.5 * Math.sin(t * 1.7 + 1),
    hy = 3 * Math.sin(t * 1.1 + 2) + 1.5 * Math.sin(t * 2.3);
  const tx = 960 - fx * k + sx + hx,
    ty = 540 - fy * k + sy + hy;
  stage.style.transform = `translate(${tx.toFixed(2)}px, ${ty.toFixed(2)}px) scale(${k.toFixed(4)})`;

  const split = hit(t, "rgb", 0.09);
  if (split > 0.3) {
    stage.style.filter = "url(#rgb)";
    rgbR.setAttribute("dx", (split / k).toFixed(2));
    rgbB.setAttribute("dx", (-split / k).toFixed(2));
  } else stage.style.filter = "none";

  // darkness: the opening comes out of black, the end sinks back
  const base = keys(t, [
    [0, 1],
    [0.9, 0.55],
    [bt(BEATS.OPEN) - 0.05, 0.5],
    [bt(BEATS.OPEN) + 0.15, 0.12],
  ]);
  const late =
    t >= bt(BEATS.END)
      ? keys(t, [
          [bt(BEATS.END), 0.4],
          [bt(BEATS.END) + 0.9, 1],
        ])
      : 1;
  dim.style.opacity = clamp(Math.max(t < bt(12) ? base : 0, (L.dark || 0) * late), 0, 0.95).toFixed(
    3,
  );

  // eyes (k4 only)
  if (L.eyes) {
    lids.style.display = "block";
    eyeglow.style.display = "block";
    const c = closedness(t);
    const glow =
      (t >= bt(BEATS.END) ? 1.15 : 0.55) *
      (1 - c) *
      (0.9 + 0.08 * Math.sin(t * 13) + 0.04 * Math.sin(t * 29));
    EYES.forEach((e) => {
      const [dl, dk] = lidPaths(e, c);
      e.lid.setAttribute("d", c < 0.02 ? "" : dl);
      e.lash.setAttribute("d", dk);
      e.lash.setAttribute("opacity", c < 0.02 ? 0 : 0.9);
      e.core.setAttribute("opacity", clamp(glow, 0, 1).toFixed(3));
      e.halo.setAttribute("opacity", clamp(glow * 0.8, 0, 1).toFixed(3));
    });
  } else {
    lids.style.display = "none";
    eyeglow.style.display = "none";
  }

  // fire flicker, warm tint
  const fl = 0.72 + 0.18 * Math.sin(t * 9.3) + 0.1 * Math.sin(t * 23.1 + 1);
  fireRect.setAttribute("opacity", clamp((L.fire || 0) * fl, 0, 1).toFixed(3));
  tint.style.opacity = ((L.warm || 0) * (0.32 + 0.04 * Math.sin(t * 2))).toFixed(3);

  // god rays from a point in the picture
  if (L.rays) {
    const ox = tx + L.rays[0] * k,
      oy = ty + L.rays[1] * k;
    const aim = Math.atan2(540 + 300 - oy, 960 - ox);
    const amt = (L.raysAmt || 0.9) * smooth((t - s.t0) / 0.4);
    rayg.setAttribute("opacity", amt.toFixed(3));
    RAYS.forEach((r) => {
      const a = aim + r.base * 1.6 + 0.05 * Math.sin(t * r.sp + r.ph);
      r.n.setAttribute(
        "transform",
        `translate(${ox.toFixed(1)} ${oy.toFixed(1)}) rotate(${((a * 180) / Math.PI).toFixed(2)})`,
      );
    });
  } else rayg.setAttribute("opacity", 0);

  // embers, ash, feathers drift with a little parallax against the camera
  const em = L.embers || 0,
    ash = L.ash || 0,
    fe = L.feathers || 0;
  EMBERS.forEach((p) => {
    if (p.lvl > em) {
      p.n.setAttribute("opacity", 0);
      return;
    }
    const y = ((((p.y - p.v * t) % 1180) + 1180) % 1180) - 50;
    const x = p.x + p.sw * Math.sin(t * 0.9 + p.ph);
    const f = 0.5 + 0.35 * Math.sin(t * p.f + p.ph) + 0.15 * Math.sin(t * p.f * 2.3);
    p.n.setAttribute("cx", x.toFixed(1));
    p.n.setAttribute("cy", y.toFixed(1));
    p.n.setAttribute("r", p.r);
    p.n.setAttribute("opacity", clamp(f, 0, 1).toFixed(3));
  });
  ASH.forEach((p) => {
    if (p.lvl > ash) {
      p.n.setAttribute("opacity", 0);
      return;
    }
    const y = ((((p.y + p.v * t) % 1180) + 1180) % 1180) - 50;
    const x = p.x + p.sw * Math.sin(t * 0.6 + p.ph);
    p.n.setAttribute("x", x.toFixed(1));
    p.n.setAttribute("y", y.toFixed(1));
    p.n.setAttribute("width", p.s);
    p.n.setAttribute("height", (p.s * 0.6).toFixed(1));
    p.n.setAttribute(
      "transform",
      `rotate(${((t * 90 + p.ph * 57) % 360).toFixed(1)} ${x.toFixed(1)} ${y.toFixed(1)})`,
    );
    p.n.setAttribute("opacity", 0.55);
  });
  $("feathers").setAttribute("opacity", fe.toFixed(2));
  if (fe > 0)
    FEATHERS.forEach((p) => {
      const y = ((((p.y + p.v * t) % 1240) + 1240) % 1240) - 70;
      const x = p.x + p.sw * Math.sin(t * 0.7 + p.ph);
      const r = p.rot + 35 * Math.sin(t * 1.1 + p.ph) + p.spin * Math.sin(t * 0.4 + p.ph);
      p.n.setAttribute(
        "transform",
        `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${r.toFixed(1)}) scale(${p.sc.toFixed(2)})`,
      );
    });
  drawSpeed(
    t,
    (L.speed || 0) * (1 - smooth((t - s.t0) / (s.t1 - s.t0))) * 0.9 + (L.speed || 0) * 0.1,
  );

  // the sun becomes a cross
  if (L.glyph) {
    const g0 = s.t0,
      gu = smooth((t - g0 - 0.15) / 0.9);
    glyph.setAttribute(
      "opacity",
      (smooth((t - g0) / 0.25) * (1 - smooth((t - (s.t1 - 0.2)) / 0.2))).toFixed(3),
    );
    glyphP.setAttribute("d", gu <= 0 ? GLYPH.starD : gu >= 1 ? GLYPH.crossD : GLYPH.morph(gu));
    const sc = 0.82 + 0.12 * smooth((t - g0) / (s.t1 - g0));
    glyph.setAttribute(
      "transform",
      `translate(960 470) rotate(${(-30 * (1 - gu)).toFixed(2)}) scale(${sc.toFixed(3)})`,
    );
    const ru = smooth((t - g0 - 0.3) / 0.9);
    GLYPH.ring.forEach((r) => r.n.setAttribute("stroke-dashoffset", (r.len * (1 - ru)).toFixed(1)));
  } else glyph.setAttribute("opacity", 0);

  // flashes
  flash.style.opacity = clamp(hit(t, "flash", 0.12), 0, 1).toFixed(3);
  white.style.opacity = clamp(hit(t, "white", 0.07), 0, 1).toFixed(3);

  // words
  drawCaps(t);
  if (t >= bt(BEATS.TITLE) - 0.1 && t < bt(23)) card(cardDamot, t, bt(BEATS.TITLE) + 0.05, bt(23));
  else cardDamot.style.opacity = 0;
  if (t >= bt(BEATS.END)) {
    card(cardEnd, t, bt(BEATS.END) + 0.3, 0);
    const ru = smooth((t - bt(BEATS.END) - 0.7) / 0.6);
    RULES.forEach((r) =>
      r.n.setAttribute("stroke-dashoffset", ((r.rtl ? -1 : 1) * r.L * (1 - ru)).toFixed(1)),
    );
    fine.style.opacity = smooth((t - bt(89.5)) / 0.5).toFixed(3);
  } else cardEnd.style.opacity = 0;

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
