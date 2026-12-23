// The Record — Archive Light Table. render(t) for the whole film.
// One continuous camera over one light table. World units = page pixels at 200 dpi (200 = 1 inch).
// Every object sits on the table with a centre, a rotation and a scale (texture px -> world).
// Picture: one WebGL2 fragment shader (table, backlit paper, the loupe); marks, cards, subtitles on a 2D canvas.
import { T, E, DUR, LINES, CUES } from "./timeline.js";

const W = 1920,
  H = 1080;
const SIG = "#2e4bff",
  INK = "#15171a",
  WHITE = "rgba(250,250,247,0.97)",
  DIMW = "rgba(250,250,247,0.62)";

// ---------------- helpers ----------------
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => clamp((t - a) / (b - a), 0, 1);
const ss = (x) => x * x * (3 - 2 * x);
const eio = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const eo = (x) => 1 - Math.pow(1 - x, 3);
const lerp = (a, b, x) => a + (b - a) * x;
const lerp2 = (a, b, x) => [lerp(a[0], b[0], x), lerp(a[1], b[1], x)];
const add2 = (a, b) => [a[0] + b[0], a[1] + b[1]];
function track(keys) {
  // monotone cubic (Fritsch–Carlson), [t, v]
  keys = keys.slice().sort((a, b) => a[0] - b[0]);
  const n = keys.length,
    d = [],
    m = [];
  for (let i = 0; i < n - 1; i++)
    d.push((keys[i + 1][1] - keys[i][1]) / Math.max(1e-6, keys[i + 1][0] - keys[i][0]));
  for (let i = 0; i < n; i++)
    m.push(i === 0 || i === n - 1 ? 0 : d[i - 1] * d[i] <= 0 ? 0 : (d[i - 1] + d[i]) / 2);
  for (let i = 0; i < n - 1; i++) {
    if (d[i] === 0) {
      m[i] = m[i + 1] = 0;
      continue;
    }
    const a = m[i] / d[i],
      b = m[i + 1] / d[i],
      s = a * a + b * b;
    if (s > 9) {
      const k = 3 / Math.sqrt(s);
      m[i] = k * a * d[i];
      m[i + 1] = k * b * d[i];
    }
  }
  return (t) => {
    if (t <= keys[0][0]) return keys[0][1];
    if (t >= keys[n - 1][0]) return keys[n - 1][1];
    let i = 0;
    while (t > keys[i + 1][0]) i++;
    const h = keys[i + 1][0] - keys[i][0],
      u = (t - keys[i][0]) / h,
      u2 = u * u,
      u3 = u2 * u;
    return (
      (2 * u3 - 3 * u2 + 1) * keys[i][1] +
      (u3 - 2 * u2 + u) * h * m[i] +
      (-2 * u3 + 3 * u2) * keys[i + 1][1] +
      (u3 - u2) * h * m[i + 1]
    );
  };
}
const track2 = (keys) => {
  const x = track(keys.map((k) => [k[0], k[1][0]])),
    y = track(keys.map((k) => [k[0], k[1][1]]));
  return (t) => [x(t), y(t)];
};
const rot = (v, a) => {
  const c = Math.cos(a),
    s = Math.sin(a);
  return [c * v[0] - s * v[1], s * v[0] + c * v[1]];
};

// word times from the voice (speech-to-text alignment); fallback: a fraction of the line
const LN = Object.fromEntries(LINES.map((l) => [l.id, l]));
const norm = (s) => s.toLowerCase().replace(/[^a-z0-9']/g, "");
function wt(id, needle, fb = 0, end = false) {
  const l = LN[id],
    w = l.words.find((x) => norm(x[0]).startsWith(needle));
  return w ? w[end ? 2 : 1] : l.t0 + fb * l.d;
}

// ---------------- the table ----------------
// c: centre (world), r: rotation (deg), k: world units per texture px, size: texture px
const IT = {
  hond: { c: [0, 0], r: -1.2, k: 1.93, size: [2000, 1454], tex: "hondius.jpg" },
  as5: { c: [4900, -250], r: -2.0, k: 1, size: [1200, 1800], tex: "as5.jpg" },
  dg14: { c: [6350, 150], r: 2.2, k: 1, size: [1200, 1800], tex: "dg14.jpg" },
  rf6: { c: [7800, -200], r: -1.4, k: 1, size: [1200, 1800], tex: "rf6.jpg" },
  dg11: { c: [9350, 150], r: 2.6, k: 1, size: [1200, 1800], tex: "dg11.jpg" },
  stan: { c: [8000, 3050], r: -1.2, k: 1.4, size: [2600, 1800], tex: "stanford.jpg" },
  dg20: { c: [5100, 3050], r: 2.0, k: 1, size: [1200, 1800], tex: "dg20.jpg" },
  dg39: { c: [3500, 2900], r: -2.4, k: 1, size: [1200, 1800], tex: "dg39.jpg" },
  dg42: { c: [1300, 5250], r: 1.6, k: 1, size: [1200, 1800], tex: "dg42.jpg" },
  dg25: { c: [8650, 5350], r: -2.0, k: 1, size: [1200, 1800], tex: "dg25.jpg" },
  dg1: { c: [10350, 5450], r: 2.5, k: 0.95, size: [1654, 2339], tex: "dg1.jpg" },
};
const KEYS = Object.keys(IT);
const toW = (it, p) => {
  const o = rot(
    [(p[0] - it.size[0] / 2) * it.k, (p[1] - it.size[1] / 2) * it.k],
    (it.r * Math.PI) / 180,
  );
  return [it.c[0] + o[0], it.c[1] + o[1]];
};

// quoted passages: word-accurate boxes (texture px) from the PDFs' text layer (sources/quote_boxes.json)
const Q = {
  dg11: [
    [799, 1266, 1010, 1295],
    [80, 1300, 1011, 1330],
  ],
  dg20: [
    [997, 682, 1120, 712],
    [190, 716, 879, 746],
  ],
  dg39: [
    [883, 974, 1040, 1003],
    [270, 1008, 596, 1038],
  ],
  dg42: [
    [629, 1461, 1120, 1490],
    [190, 1495, 779, 1524],
  ],
  dg25: [
    [899, 1383, 1120, 1413],
    [190, 1418, 449, 1447],
  ],
};
const QC = (id) => {
  const b = Q[id];
  return [(Math.min(b[0][0], b[1][0]) + Math.max(b[0][2], b[1][2])) / 2, (b[0][1] + b[1][3]) / 2];
};
// lit passages: progress across both lines, timed to the voice
const LIT = {
  dg11: [wt("n12", "did"), wt("n12", "squadrons", 1, true)],
  dg20: [wt("n18", "gab", 0.25), wt("n18", "assembly", 0.7, true)],
  dg39: [wt("n21", "raised", 0.8), wt("n21", "government", 1, true)],
  dg25: [wt("n28", "reclaiming", 0.2), wt("n28", "homeland", 0.4, true)],
};
function litP(id, t) {
  // progress of each of the two lines
  const b = Q[id],
    r = LIT[id];
  if (!r) return [0, 0];
  const w0 = b[0][2] - b[0][0],
    w1 = b[1][2] - b[1][0],
    p = eio(seg(t, r[0], r[1])) * 0.15 + seg(t, r[0], r[1]) * 0.85;
  const f = p * (w0 + w1);
  return [clamp(f / w0, 0, 1), clamp((f - w0) / w1, 0, 1)];
}

// map marks (texture px)
const HN = { adel: [1520, 550], amara: [1227, 877], damut: [660, 893], xoa: [1040, 917] };
const HN_GAP = [1000, 1020]; // the centre and south, where no 'Galla' appears
const ST = {
  limmu: [
    [440, 700],
    [950, 700],
  ],
  enarea: [
    [650, 866],
    [1012, 866],
  ],
  jimma: [
    [405, 1036],
    [722, 1036],
  ],
  saka: [872, 802],
  jiren: [867, 960],
};
const ST_C = [720, 860];
// the Gadaa cycle on Duula Galaa p. 301 (figure 5), in drawing order, with the classes' years (Bahrey's list)
const CYC = [
  ["Malbaa", [656, 1054], 1522],
  ["Muudanaa", [816, 1112], 1530],
  ["Kiilolee", [886, 1220], 1538],
  ["Biifolee", [904, 1362], 1546],
  ["Michillee", [832, 1486], 1554],
  ["Harmuufa", [656, 1540], 1562],
  ["Roobalee", [470, 1482], 1570],
  ["Birmajii", [422, 1360], 1578],
  ["Mul’ataa", [430, 1220], 1586],
  ["Duuloo", [500, 1110], 1594],
];
const CYC_C = [663, 1297];
const AS5_FIG = [570, 888],
  AS5_F = [354, 1150],
  AS5_S = [838, 1150];
const RF6_TOP = [628, 520],
  RF6_ROW = [
    [230, 880],
    [1030, 880],
  ],
  RF6_C = [628, 690];
const DG1 = { author: [100, 167, 607, 193], pub: [100, 542, 577, 568], c: [800, 520] };

// ---------------- the claims ----------------
const CLAIMS = [
  {
    no: "CLAIM 1",
    txt: ["They had no government", "and no kingdoms."],
    t0: T.n04,
    strike: E.n15 + 0.7,
  },
  {
    no: "CLAIM 2",
    txt: ["They destroyed the peoples", "in their path."],
    t0: T.n05,
    strike: E.n23 + 0.6,
  },
  {
    no: "CLAIM 3",
    txt: ["They rose only because", "Adal broke the highlands."],
    t0: T.n06,
    strike: E.n26 + 0.7,
  },
];
const PLATE_X = 2350,
  PLATE_W = 1750,
  PLATE_H = 600,
  PLATE_Y = [-1080, -300, 480];
// the section tracker (screen, top left): which claim is on the table now
const SECT = [
  {
    t0: T.n08 - 0.6,
    t1: E.n15 + 2.0,
    no: "CLAIM 1",
    txt: "No government, no kingdoms",
    strike: CLAIMS[0].strike,
  },
  {
    t0: T.n16 - 0.6,
    t1: E.n23 + 1.9,
    no: "CLAIM 2",
    txt: "They destroyed the peoples in their path",
    strike: CLAIMS[1].strike,
  },
  {
    t0: T.n24 - 0.6,
    t1: E.n26 + 2.0,
    no: "CLAIM 3",
    txt: "They rose only because Adal broke the highlands",
    strike: CLAIMS[2].strike,
  },
  {
    t0: T.n27 - 0.6,
    t1: E.n28 + 1.4,
    no: "THE SOURCE",
    txt: "Where the evidence stops",
    strike: 1e9,
  },
];

// ---------------- the ruler (world, row C) ----------------
const RUL = { x0: 2600, x1: 7400, y: 5640, y0: 1500, y1: 1900 };
const yr = (y) => lerp(RUL.x0, RUL.x1, (y - RUL.y0) / (RUL.y1 - RUL.y0));
const BARS = [
  {
    lab: "Adal war",
    a: 1529,
    b: 1543,
    y: 4760,
    t0: wt("n24", "1529", 0.6),
    t1: wt("n24", "1543", 0.85, true),
    dir: 1,
  },
  {
    lab: "Oromo advance",
    a: 1522,
    b: 1700,
    y: 5070,
    t0: wt("n25", "and", 0.6),
    t1: wt("n25", "gone", 1, true),
    dir: 1,
    pre: wt("n25", "began", 0.4),
  },
  {
    lab: "Menelik’s conquests",
    a: 1878,
    b: 1900,
    y: 5380,
    t0: wt("n26", "land", 0.45),
    t1: wt("n26", "directions", 0.8, true),
    dir: -1,
  },
];
const RUL_C = [(RUL.x0 + RUL.x1) / 2, 5330];

// ---------------- camera ----------------
const hw = (k, p) => toW(IT[k], p);
const LR = 330,
  MAG = 2.5; // loupe radius (world, ≈1.65 in) and its magnification
const L_CYC = hw("dg14", CYC_C),
  L_SQ = hw("dg11", QC("dg11")),
  L_GAB = hw("dg20", QC("dg20")),
  L_SUS = hw("dg39", QC("dg39"));
const NAMES_C = hw("hond", [1090, 790]);
const TABLE_C = [4550, 2450];
const D = {
  // loupe times
  cyc: { drop: T.n09 + 0.15, lift: E.n09 + 1.25 },
  sq: { drop: T.n12 + 0.9, lift: E.n12 + 1.3 },
  gab: { drop: T.n18 - 0.2, lift: E.n18 + 1.2 },
  sus: { drop: wt("n21", "war", 0.4) - 0.4, lift: E.n21 + 1.25 },
};
for (const d of Object.values(D)) {
  d.dive = d.drop + 0.45;
  d.full = d.dive + 1.35;
  d.rise = d.lift - 1.0;
}
const CAM = [
  // t, centre, zoom, rotation (deg)
  [0.0, [60, 40], 0.355, -1.2],
  [T.n01 + 2.0, [20, 20], 0.385, -0.6],
  [T.n02 - 0.15, NAMES_C, 0.47, -0.2],
  [wt("n02", "adel", 0.05) + 0.4, add2(NAMES_C, [60, -40]), 0.66, 0.6],
  [E.n02 + 0.2, add2(NAMES_C, [0, 60]), 0.71, 0.9],
  [T.n03 + 2.0, [1350, -260], 0.3, 0.6],
  [E.n07 + 0.3, [1450, -260], 0.32, 0.9],
  // Gadaa: age-sets page
  [T.n08 + 1.7, hw("as5", AS5_FIG), 0.62, -1.4],
  [wt("n08", "eight", 0.8) + 0.2, add2(hw("as5", AS5_FIG), [20, 40]), 0.66, -1.7],
  // the cycle under the loupe
  [D.cyc.drop - 0.05, add2(L_CYC, [70, 60]), 0.52, 1.6],
  [D.cyc.dive, L_CYC, 0.55, 2.2],
  [D.cyc.full, L_CYC, 3.7, 2.2],
  [D.cyc.rise, L_CYC, 3.7, 2.2],
  [D.cyc.lift, add2(L_CYC, [300, 80]), 0.55, 0.5],
  // assemblies
  [T.n10 + 1.2, hw("rf6", RF6_C), 0.78, -1.4],
  [E.n10, add2(hw("rf6", RF6_C), [0, 30]), 0.82, -1.4],
  [T.n11 + 1.6, [6450, -150], 0.36, -0.4],
  [E.n11 + 0.6, [6550, -150], 0.37, -0.2],
  // the squadrons line
  [D.sq.drop - 0.05, add2(L_SQ, [-90, -70]), 0.52, 2.0],
  [D.sq.dive, L_SQ, 0.55, 2.6],
  [D.sq.full, L_SQ, 3.7, 2.6],
  [D.sq.rise, L_SQ, 3.7, 2.6],
  [D.sq.lift, add2(L_SQ, [-400, 500]), 0.42, 0.5],
  // the Gibe kingdoms on the 1910 map
  [T.n13 + 1.9, hw("stan", ST_C), 0.95, -1.2],
  [E.n13, add2(hw("stan", ST_C), [10, 20]), 1.02, -1.2],
  [T.n14 + 1.4, add2(hw("stan", ST_C), [260, -180]), 0.62, -0.6],
  [E.n15 + 1.0, add2(hw("stan", ST_C), [300, -200]), 0.6, -0.4],
  // claim 2: gabbaro
  [T.n16 + 2.0, IT.dg20.c, 0.42, 1.4],
  [D.gab.drop - 0.05, add2(L_GAB, [70, -60]), 0.52, 1.6],
  [D.gab.dive, L_GAB, 0.55, 2.0],
  [D.gab.full, L_GAB, 3.7, 2.0],
  [D.gab.rise, L_GAB, 3.7, 2.0],
  [D.gab.lift, add2(IT.dg20.c, [0, 60]), 0.42, 1.0],
  [E.n19 + 0.4, add2(IT.dg20.c, [-20, 60]), 0.45, 0.8],
  // Susenyos
  [T.n21 + 0.6, IT.dg39.c, 0.42, -2.0],
  [D.sus.drop - 0.05, add2(L_SUS, [-60, -80]), 0.52, -2.0],
  [D.sus.dive, L_SUS, 0.55, -2.4],
  [D.sus.full, L_SUS, 3.7, -2.4],
  [D.sus.rise, L_SUS, 3.7, -2.4],
  [D.sus.lift, add2(L_SUS, [300, 500]), 0.4, -1.0],
  [T.n22 + 2.4, [3900, 4000], 0.25, 0],
  [E.n23 + 0.4, [4150, 4250], 0.235, 0],
  // claim 3: the ruler
  [T.n24 + 1.2, RUL_C, 0.345, 0],
  [E.n26 + 0.8, add2(RUL_C, [40, 0]), 0.365, 0],
  // the source
  [T.n27 + 2.2, hw("dg1", DG1.c), 0.98, 2.5],
  [E.n27 + 0.3, add2(hw("dg1", DG1.c), [10, 30]), 1.02, 2.5],
  [T.n28 + 1.8, hw("dg25", QC("dg25")), 0.95, -2.0],
  [E.n28 + 0.3, add2(hw("dg25", QC("dg25")), [20, 0]), 0.98, -2.0],
  // the whole table
  [T.n29 + 2.6, TABLE_C, 0.128, 0],
  [DUR, add2(TABLE_C, [60, 0]), 0.125, 0],
];
const camC = track2(CAM.map((k) => [k[0], k[1]]));
const camLZ = track(CAM.map((k) => [k[0], Math.log(k[2])]));
const camR = track(CAM.map((k) => [k[0], k[3]]));
const camAt = (t) => ({ c: camC(t), z: Math.exp(camLZ(t)), th: (camR(t) * Math.PI) / 180 });
function w2s(w, cam) {
  const d = rot([(w[0] - cam.c[0]) * cam.z, (w[1] - cam.c[1]) * cam.z], cam.th);
  return [W / 2 + d[0], H / 2 + d[1]];
}

// ---------------- the loupe dives ----------------
// inside the lens: scale S (screen px per world unit) and centre ic (world), from the physical loupe to the reading and back
function dive(lw, d, keysS, keysC) {
  const s0 = camAt(d.drop).z * MAG,
    s1 = camAt(d.lift).z * MAG;
  return {
    lw,
    ...d,
    S: track([[d.drop, s0], ...keysS, [d.lift, s1]]),
    C: track2([[d.drop, lw], ...keysC, [d.lift, lw]]),
  };
}
const DV = {
  cyc: dive(
    L_CYC,
    D.cyc,
    [
      [D.cyc.dive, 1.4],
      [D.cyc.full, 1.02],
      [D.cyc.rise, 1.06],
    ],
    [
      [D.cyc.full, L_CYC],
      [D.cyc.rise, L_CYC],
    ],
  ),
  sq: dive(
    L_SQ,
    D.sq,
    [
      [D.sq.dive, 1.4],
      [D.sq.full, 1.12],
      [E.n12, 1.22],
      [D.sq.rise, 1.24],
    ],
    [
      [D.sq.full, add2(L_SQ, [0, -30])],
      [D.sq.rise, add2(L_SQ, [0, -10])],
    ],
  ),
  gab: dive(
    L_GAB,
    D.gab,
    [
      [D.gab.dive, 1.4],
      [D.gab.full, 1.18],
      [D.gab.rise, 1.3],
    ],
    [
      [D.gab.full, add2(L_GAB, [0, -20])],
      [D.gab.rise, add2(L_GAB, [10, 0])],
    ],
  ),
  sus: dive(
    L_SUS,
    D.sus,
    [
      [D.sus.dive, 1.4],
      [D.sus.full, 1.12],
      [D.sus.rise, 1.3],
    ],
    [
      [D.sus.full, add2(L_SUS, [0, -90])],
      [LIT.dg39[0] - 0.3, add2(L_SUS, [0, -20])],
      [D.sus.rise, add2(L_SUS, [0, 0])],
    ],
  ),
};
const DIVES = Object.values(DV);

function shot(t) {
  const cam = camAt(t);
  let dv = null;
  for (const d of DIVES) if (t >= d.drop - 0.4 && t <= d.lift + 0.4) dv = d;
  const st = {
    cam,
    t,
    on: 0,
    A: 0,
    lift: 1,
    ls: [0, 0],
    R: 0,
    S: 1,
    ic: [0, 0],
    k: 0.16,
    dive: dv,
    full: 0,
  };
  if (dv) {
    const inn = seg(t, dv.drop - 0.4, dv.drop),
      out = seg(t, dv.lift, dv.lift + 0.4);
    st.on = 1;
    st.A = eo(inn) * (1 - ss(out));
    st.lift = 1 + 0.35 * (1 - eo(inn)) + 0.35 * eo(out);
    st.ls = w2s(dv.lw, cam);
    st.R = LR * cam.z * st.lift;
    const tt = clamp(t, dv.drop, dv.lift);
    st.S = dv.S(tt);
    st.ic = dv.C(tt);
    if (t < dv.drop || t > dv.lift) st.S = cam.z * MAG * st.lift;
    st.k =
      0.16 * (1 - ss(seg(t, dv.dive + 0.3, dv.full - 0.1))) +
      0.16 * ss(seg(t, dv.rise + 0.3, dv.lift));
    st.full = ss(seg(t, dv.dive + 0.5, dv.full)) * (1 - ss(seg(t, dv.rise, dv.rise + 0.6)));
  }
  return st;
}
function int2s(w, st) {
  const q = [(w[0] - st.ic[0]) * st.S, (w[1] - st.ic[1]) * st.S];
  const r = rot(q, st.cam.th);
  return [st.ls[0] + r[0], st.ls[1] + r[1]];
}

// the light: flicker on at the start, off at the end (the record keeps glowing a little longer)
const OFF = E.n31 + 0.7;
function lightAt(t) {
  if (t < 0.25) return 0.03;
  if (t < 0.36) return 0.5;
  if (t < 0.5) return 0.08;
  if (t < 0.62) return 0.75;
  if (t < 0.9) return 0.42 + 0.5 * seg(t, 0.62, 0.9);
  if (t < OFF) return 1;
  if (t < OFF + 0.08) return 0.35;
  if (t < OFF + 0.16) return 0.7;
  return 0.03;
}
const glowRecord = (t) => (t < OFF ? 0 : 0.9 * (1 - ss(seg(t, OFF + 0.5, DUR - 0.4))));

// ---------------- sound events (for mix.py) ----------------
const EV = [];
EV.push(
  { t: 0.0, type: "switch" },
  { t: 0.36, type: "starter" },
  { t: 0.62, type: "starter" },
  { t: OFF, type: "switch" },
);
for (const d of DIVES)
  EV.push(
    { t: d.drop, type: "loupe" },
    { t: d.dive + 0.2, type: "push" },
    { t: d.lift - 0.05, type: "lift" },
  );
for (const k of [
  T.n03 + 0.4,
  T.n08 + 0.2,
  wt("n08", "eight", 0.8) + 0.2,
  T.n10 + 0.1,
  T.n11 + 0.2,
  T.n13 + 0.3,
  T.n14 + 0.2,
  T.n16 + 0.3,
  T.n20 + 0.2,
  T.n22 + 0.5,
  T.n24 + 0.1,
  T.n27 + 0.4,
  T.n28 + 0.3,
  T.n29 + 0.4,
])
  EV.push({ t: k, type: "sweep" });
for (const c of CLAIMS) EV.push({ t: c.t0 + 0.1, type: "plate" }, { t: c.strike, type: "pen" });
for (const r of Object.values(LIT))
  EV.push({ t: r[0], type: "lit" }, { t: r[1] - 0.2, type: "pen" });
const RINGS = []; // ring marks on the maps and pages: [item, texture px, radius, t0]
RINGS.push(
  ["hond", HN.adel, 70, wt("n02", "adel", 0.05)],
  ["hond", HN.amara, 80, wt("n02", "amara", 0.15)],
  ["hond", HN.damut, 70, wt("n02", "damut", 0.25)],
  ["hond", HN.xoa, 50, wt("n02", "zoar", 0.32)],
);
RINGS.push(
  ["stan", ST.saka, 26, wt("n13", "limuen", 0.6) + 0.2],
  ["stan", ST.jiren, 26, wt("n13", "gimma", 0.75) + 0.2],
);
for (const r of RINGS) EV.push({ t: r[3], type: "tick" });
for (let i = 0; i < CYC.length; i++)
  EV.push({ t: lerp(T.n09 + 0.25, E.n09 - 0.5, i / (CYC.length - 1)), type: "tick" });
for (const b of BARS) EV.push({ t: b.t0, type: "pen" });
for (let y = RUL.y0; y <= RUL.y1; y += 50)
  EV.push({ t: T.n24 + 0.6 + ((y - RUL.y0) / 400) * 1.2, type: "rtick" });
EV.push({ t: T.n30 + 0.2, type: "index" });
EV.sort((a, b) => a.t - b.t);
window.EV = EV;
window.DUR = DUR;

// ---------------- WebGL ----------------
const cv = document.getElementById("gl");
const gl = cv.getContext("webgl2", { preserveDrawingBuffer: true, antialias: false });
const ov = document.getElementById("ov").getContext("2d");
const N = KEYS.length;
const VS = `#version 300 es
in vec2 p; void main(){ gl_Position = vec4(p, 0., 1.); }`;
const FS = `#version 300 es
precision highp float;
${KEYS.map((k, i) => `uniform sampler2D tx${i};`).join("\n")}
uniform vec4 uIt[${N}];            // centre.xy, rotation (rad), world per texel
uniform vec4 uLa[${N}], uLb[${N}]; // two lit line boxes (texture px)
uniform vec3 uLp[${N}];            // progress a, progress b, dim of the rest
uniform float uGlow[${N}];
uniform vec2 uCam; uniform float uZ, uRot, uT, uLight;
uniform vec2 uLensC; uniform float uLensR, uLensOn, uLensA, uLift, uFull;
uniform vec2 uIntC; uniform float uS, uK, uSceneDim;
out vec4 o;
float h21(vec2 p){ p = fract(p*vec2(123.34, 456.21)); p += dot(p, p+45.32); return fract(p.x*p.y); }
float vn(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(h21(i),h21(i+vec2(1,0)),f.x), mix(h21(i+vec2(0,1)),h21(i+vec2(1,1)),f.x), f.y); }
vec2 rot(vec2 v, float a){ float c=cos(a), s=sin(a); return vec2(c*v.x-s*v.y, s*v.x+c*v.y); }
float band(vec2 px, vec4 b, float p){                 // a text line lit left to right up to progress p
  float fe = 10.;
  float ex = smoothstep(b.x - 16., b.x + 4., px.x) * (1. - smoothstep(mix(b.x, b.z, p) - 4., mix(b.x, b.z, p) + 22., px.x));
  float ey = smoothstep(b.y - fe, b.y + fe*0.3, px.y) * (1. - smoothstep(b.w - fe*0.3, b.w + fe, px.y));
  return ex * ey * step(0.001, p);
}
vec3 tableBase(vec2 w){                                // the lit panel; x -3200..12300, y -2700..7500
  vec2 cd = (w - vec2(4500., 2400.)) / vec2(11500., 8000.);
  return vec3(0.968, 0.976, 0.986)*((1. - 0.12*dot(cd, cd)) + (vn(w*0.045) - 0.5)*0.010 + (vn(w*0.006) - 0.5)*0.012);
}
float edgeD(vec2 w){ vec2 lo = vec2(-3200., -2700.), hi = vec2(12300., 7500.); vec2 d = min(w - lo, hi - w); return min(d.x, d.y); }
vec3 surround(vec2 w, float e){
  vec3 frame = vec3(0.33, 0.34, 0.35) + 0.05*vn(vec2(w.x*0.006, w.y*1.2)) - 0.14*smoothstep(0., 90., e + 90.);
  vec3 desk = vec3(0.055, 0.058, 0.062) + 0.012*vn(w*0.009);
  return e > -90. ? frame : desk;
}
vec3 paper(vec3 L, vec3 tex, float lit, float dim){
  vec3 base = L * tex * vec3(0.93, 0.915, 0.885);
  vec3 ink = L * pow(tex, vec3(1.5)) * 1.06 * vec3(0.99, 0.985, 0.97);
  return mix(base * mix(1., 0.72, dim), ink, lit);
}
vec3 scene(vec2 w, float fp){
  vec3 B = tableBase(w);
  float e = edgeD(w);
  vec3 col = e > 0. ? B*uLight + vec3(0.035, 0.037, 0.04)*(1. - uLight) : surround(w, e);
  vec2 sz, uv, px; float lg, ed; vec3 L, tex; float lit;
${KEYS.map(
  (k, i) => `  sz = vec2(textureSize(tx${i}, 0));
  uv = (rot(w - uIt[${i}].xy, -uIt[${i}].z)/uIt[${i}].w + sz*0.5)/sz;
  if (uv.x > 0. && uv.y > 0. && uv.x < 1. && uv.y < 1.){
    px = uv*sz; lg = max(uLight, uGlow[${i}]);
    L = B*lg + vec3(0.03)*(1. - lg);
    { vec2 f = vec2(fp/uIt[${i}].w)/sz; tex = textureGrad(tx${i}, uv, vec2(f.x, 0.), vec2(0., f.y)).rgb; }
    lit = max(band(px, uLa[${i}], uLp[${i}].x), band(px, uLb[${i}], uLp[${i}].y));
    col = paper(L, tex, lit, uLp[${i}].z);
    ed = min(min(px.x, sz.x - px.x), min(px.y, sz.y - px.y)) * uIt[${i}].w / fp;
    col *= 1. - 0.28*(1. - smoothstep(0.4, 2.2, ed));
  }`,
).join("\n")}
  return col;
}
void main(){
  vec2 s = vec2(gl_FragCoord.x, 1080. - gl_FragCoord.y);
  vec2 w = uCam + rot(s - vec2(960., 540.), -uRot) / uZ;
  vec2 dl = s - uLensC; float r = length(dl), rho = r / max(uLensR, 1.);
  vec3 table = scene(w, 1. / uZ);
  vec3 col = table;
  if (uLensOn > .5){
    vec2 sd = s - (uLensC + vec2(26., 34.)*(uLift - 1.)*uLensR/120.);
    float sr = length(sd)/uLensR;
    vec3 under = table * (1. - 0.22*(uLift - 1.)/0.35*uLensA*smoothstep(1.55, 1.05, sr));
    vec3 lc;
    if (rho < 1.0){
      vec3 c3;
      for (int i=0;i<3;i++){
        float k = uK*(1. + float(i-1)*0.10);
        vec2 q = dl / (1. + k*rho*rho) * (1. - float(i-1)*0.004*uK/0.16);
        vec2 wi = uIntC + rot(q, -uRot) / uS;
        c3[i] = scene(wi, 1. / uS)[i];
      }
      lc = c3;
      lc *= 1. - 0.30*smoothstep(0.78, 1.0, rho)*(1. - uFull);
      vec2 hp = dl/uLensR - vec2(-0.38, -0.46); lc += vec3(0.06)*exp(-dot(hp,hp)*7.)*(1. - uFull);
      vec2 hp2 = dl/uLensR - vec2(0.42, 0.50); lc += vec3(0.025)*exp(-dot(hp2,hp2)*14.)*(1. - uFull);
    } else if (rho < 1.065){
      float u = (rho - 1.0)/0.065; vec2 nd = dl / max(r, 1.);
      float lit = max(0., dot(nd, normalize(vec2(-0.55, -0.83))));
      float bev = exp(-pow((u - 0.18)/0.09, 2.))*0.9 + exp(-pow((u - 0.85)/0.07, 2.))*0.5;
      lc = vec3(0.040, 0.042, 0.046) + vec3(0.62, 0.64, 0.66)*pow(lit, 5.)*bev + 0.05*bev + vn(vec2(atan(dl.y, dl.x)*180., u*4.))*0.02;
    } else if (rho < 1.30){
      float u = (rho - 1.065)/0.235;
      vec2 s2 = uLensC + dl*(0.955 + 0.045*u);
      vec2 w2 = uCam + rot(s2 - vec2(960., 540.), -uRot) / uZ;
      lc = scene(w2, 1. / uZ)*0.93 + 0.035*uLight;
      lc *= 1. - 0.45*exp(-pow(u/0.05, 2.));
      lc += vec3(0.20, 0.21, 0.22)*exp(-pow((u - 0.93)/0.035, 2.))*uLight;
      lc *= 1. - 0.25*exp(-pow((u - 1.0)/0.015, 2.));
    } else {
      lc = under * (1. - (0.07*exp(-pow((rho - 1.31)/0.05, 2.)) + 0.03*exp(-pow((rho - 1.3)/0.25, 2.)))*(2. - uLift));
    }
    col = mix(under, lc, uLensA);
  }
  col *= 1. - uSceneDim;
  vec2 sv = (s - vec2(960., 540.)) / vec2(1100., 760.);
  col *= 1. - 0.10*dot(sv, sv);
  float g = h21(s + fract(uT*24.*0.6180339)*vec2(311.7, 217.3)) - 0.5;
  col += g*0.018;
  o = vec4(clamp(col, 0., 1.), 1.);
}`;
function shd(type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s));
  return s;
}
let prog = null;
const U = (n) => gl.getUniformLocation(prog, n);
if (gl) {
  prog = gl.createProgram();
  gl.attachShader(prog, shd(gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, shd(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
  gl.useProgram(prog);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
  const aLoc = gl.getAttribLocation(prog, "p");
  gl.enableVertexAttribArray(aLoc);
  gl.vertexAttribPointer(aLoc, 2, gl.FLOAT, false, 0, 0);
}
function tex(unit, src) {
  const t = gl.createTexture();
  gl.activeTexture(gl.TEXTURE0 + unit);
  gl.bindTexture(gl.TEXTURE_2D, t);
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
  gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const ext = gl.getExtension("EXT_texture_filter_anisotropic");
  if (ext) gl.texParameterf(gl.TEXTURE_2D, ext.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  return t;
}
const img = (src) =>
  new Promise((res, rej) => {
    const i = new Image();
    i.onload = () => res(i);
    i.onerror = () => rej(new Error("missing " + src));
    i.src = src;
  });

// ---------------- overlay ----------------
let TXT = []; // text registry for readcheck (id, text, box)
function text(c, id, s, x, y, font, color, opt = {}) {
  c.font = font;
  c.fillStyle = color;
  c.textBaseline = opt.base || "alphabetic";
  c.textAlign = opt.align || "left";
  c.fillText(s, x, y);
  if (id && c.globalAlpha > 0.6) {
    const m = c.measureText(s),
      wdt = m.width,
      x0 = opt.align === "right" ? x - wdt : opt.align === "center" ? x - wdt / 2 : x;
    const tf = c.getTransform(),
      p0 = tf.transformPoint({ x: x0, y: y - m.actualBoundingBoxAscent }),
      p1 = tf.transformPoint({ x: x0 + wdt, y: y + m.actualBoundingBoxDescent });
    TXT.push({
      id,
      text: s,
      x0: Math.min(p0.x, p1.x),
      y0: Math.min(p0.y, p1.y),
      x1: Math.max(p0.x, p1.x),
      y1: Math.max(p0.y, p1.y),
    });
  }
  c.textAlign = "left";
}
function wipe(c, x, y, w, h, k) {
  c.beginPath();
  c.rect(x, y, w * k, h);
  c.clip();
}
function ring(c, p, r, k, lw = 2.4, col = SIG) {
  c.strokeStyle = col;
  c.lineWidth = lw;
  c.beginPath();
  c.arc(p[0], p[1], r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k);
  c.stroke();
}
function dot(c, p, r = 3.5, col = SIG) {
  c.fillStyle = col;
  c.beginPath();
  c.arc(p[0], p[1], r, 0, Math.PI * 2);
  c.fill();
}
function plate(c, x, y, w, h, a = 1) {
  c.fillStyle = `rgba(14,15,17,${0.76 * a})`;
  c.beginPath();
  c.roundRect(x, y, w, h, 3);
  c.fill();
}
function line(c, a, b, lw = 2.4, col = SIG) {
  c.strokeStyle = col;
  c.lineWidth = lw;
  c.beginPath();
  c.moveTo(a[0], a[1]);
  c.lineTo(b[0], b[1]);
  c.stroke();
}
function withWorld(c, cam, fn) {
  c.save();
  c.translate(W / 2, H / 2);
  c.rotate(cam.th);
  c.scale(cam.z, cam.z);
  c.translate(-cam.c[0], -cam.c[1]);
  fn();
  c.restore();
}
const NOSUBS = /nosubs=1/.test(location.search);

function subtitles(c, t) {
  if (NOSUBS) return;
  for (const q of CUES) {
    if (t < q.t0 || t >= q.t1) continue;
    const a = Math.min(seg(t, q.t0, q.t0 + 0.12), 1 - seg(t, q.t1 - 0.12, q.t1));
    c.save();
    c.globalAlpha = a;
    c.font = "500 33px PS";
    const wm = c.measureText(q.text).width + 60,
      x0 = (W - wm) / 2,
      y0 = 958;
    plate(c, x0, y0, wm, 62, 1);
    c.fillStyle = SIG;
    c.fillRect(x0, y0, 3, 62);
    text(c, null, q.text, W / 2, y0 + 42, "500 33px PS", WHITE, { align: "center" });
    c.restore();
  }
}

// world-anchored item tags: number, short title, holder's identifier
const TAGS = [
  [
    "hond",
    0.0,
    "01",
    "Hondius, Abissinorum sive Pretiosi Ioannis Imperium, 1619",
    "LoC 2021668727",
  ],
  ["as5", T.n08, "02", "Demmeksa, Age-sets and Gadaa-grades, p. 6", "zenodo.18642769"],
  ["dg14", T.n08 + 2, "03", "Demmeksa, Duula Galaa, p. 301", "zenodo.18436246"],
  ["rf6", T.n10, "04", "Demmeksa, Gadaa System: Republican and Federal, p. 139", "zenodo.18643066"],
  ["dg11", T.n12, "05", "Duula Galaa, p. 294", "zenodo.18436246"],
  ["stan", T.n13, "06", "Stanford, The Nile Valley, 1910 (detail)", "LoC 2009580104"],
  ["dg20", T.n16, "07", "Duula Galaa, p. 313", "zenodo.18436246"],
  ["dg39", T.n20, "08", "Duula Galaa, p. 351", "zenodo.18436246"],
  ["dg42", T.n24, "09", "Duula Galaa, p. 356", "zenodo.18436246"],
  ["dg25", T.n27, "10", "Duula Galaa, p. 323", "zenodo.18436246"],
  ["dg1", T.n27, "11", "Duula Galaa, title record", "zenodo.18436246"],
];
function tableTags(c, t, st) {
  const cam = st.cam;
  for (const [k, t0, no, ti, id] of TAGS) {
    const it = IT[k],
      a =
        eo(seg(t, t0 + 0.4, t0 + 0.9)) *
        (1 - seg(t, T.n30 - 0.2, T.n30 + 0.3)) *
        (1 - seg(t, OFF - 0.3, OFF));
    if (a <= 0) continue;
    const p = w2s(toW(it, [0, -26 / it.k]), cam);
    c.save();
    c.translate(p[0], p[1]);
    c.rotate(cam.th + (it.r * Math.PI) / 180);
    const sc = clamp(cam.z / 0.45, 0.42, 1.25);
    c.scale(sc, sc);
    c.globalAlpha = a;
    text(c, null, no, 0, 0, "500 22px PM", SIG);
    text(c, null, ti, 40, 0, "500 21px PS", INK);
    c.font = "500 21px PS";
    const w1 = c.measureText(ti).width;
    text(c, null, id, 40 + w1 + 16, 0, "400 18px PM", "rgba(21,23,26,0.62)");
    c.restore();
  }
}

// a reading card, fixed on screen: label, lines, source
function card(c, t, t0, t1, x, y, w, rows, src, id) {
  const k = eo(seg(t, t0, t0 + 0.45)),
    out = seg(t, t1, t1 + 0.35);
  if (k <= 0 || out >= 1) return;
  let h = 36;
  for (const r of rows) h += r[1] + 12;
  h += src ? 44 : 8;
  c.save();
  c.globalAlpha = 1 - out;
  wipe(c, x - 4, y - 4, w + 8, h + 8, k);
  plate(c, x, y, w, h, 1.1);
  c.fillStyle = SIG;
  c.fillRect(x, y, 3, h);
  let yy = y + 30;
  rows.forEach((r, i) => {
    yy += r[1];
    text(c, `${id}${i}`, r[0], x + 30, yy, r[2], r[3] || WHITE);
    yy += 12;
  });
  if (src) text(c, `${id}s`, src, x + 30, yy + 22, "400 18px PM", DIMW);
  c.restore();
}

function claimPlates(c, t, cam) {
  withWorld(c, cam, () => {
    CLAIMS.forEach((cl, i) => {
      const k = eo(seg(t, cl.t0, cl.t0 + 0.5)) * (1 - seg(t, OFF - 0.2, OFF + 0.1));
      if (k <= 0) return;
      const x = PLATE_X,
        y = PLATE_Y[i];
      c.save();
      c.globalAlpha = k;
      wipe(c, x - 10, y - 10, PLATE_W + 20, PLATE_H + 20, k);
      plate(c, x, y, PLATE_W, PLATE_H, 1.1);
      c.fillStyle = SIG;
      c.fillRect(x, y, 10, PLATE_H);
      text(c, null, cl.no, x + 90, y + 130, "500 64px PM", SIG);
      text(c, null, cl.txt[0], x + 90, y + 290, "600 104px SF", WHITE);
      text(c, null, cl.txt[1], x + 90, y + 420, "600 104px SF", WHITE);
      const s = seg(t, cl.strike, cl.strike + 0.4);
      if (s > 0) {
        c.font = "600 104px SF";
        const tw = Math.max(c.measureText(cl.txt[0]).width, c.measureText(cl.txt[1]).width);
        line(c, [x + 80, y + 262], [x + 80 + (tw + 30) * eo(s), y + 262], 12);
        line(c, [x + 80, y + 392], [x + 80 + (tw + 30) * eo(seg(s, 0.3, 1)), y + 392], 12);
        if (s >= 1)
          text(
            c,
            null,
            "NOT SUPPORTED BY THE RECORD",
            x + 90,
            y + 530,
            "500 52px PM",
            "rgba(250,250,247,0.85)",
          );
      }
      c.restore();
    });
  });
}

function tracker(c, t) {
  for (const s of SECT) {
    const k = eo(seg(t, s.t0, s.t0 + 0.5)),
      out = seg(t, s.t1, s.t1 + 0.4);
    if (k <= 0 || out >= 1) continue;
    const x = 56,
      y = 48;
    c.save();
    c.globalAlpha = 1 - out;
    c.font = "500 26px PS";
    const tw = c.measureText(s.txt).width,
      w = Math.max(tw, 200) + 60 + 170;
    wipe(c, x - 4, y - 4, w + 8, 140, k);
    plate(c, x, y, w, 64, 1.1);
    c.fillStyle = SIG;
    c.fillRect(x, y, 3, 64);
    text(c, `sec-${s.no}`, s.no, x + 26, y + 41, "500 22px PM", "#8fa0ff");
    text(c, `sec-${s.no}-t`, s.txt, x + 196, y + 42, "500 26px PS", WHITE);
    const v = seg(t, s.strike, s.strike + 0.35);
    if (v > 0) {
      line(c, [x + 190, y + 33], [x + 190 + (tw + 14) * eo(v), y + 33], 4, "#8fa0ff");
      const v2 = seg(t, s.strike + 0.3, s.strike + 0.6);
      if (v2 > 0) {
        c.globalAlpha = (1 - out) * v2;
        c.fillStyle = SIG;
        c.beginPath();
        c.roundRect(x, y + 74, 300, 40, 3);
        c.fill();
        text(c, `ver-${s.no}`, "NOT SUPPORTED", x + 18, y + 102, "500 22px PM", WHITE);
      }
    }
    c.restore();
  }
}

// marks on the table (world-anchored, hidden under the loupe)
function tableMarks(c, t, st) {
  const cam = st.cam;
  const S = (k, p) => w2s(toW(IT[k], p), cam);
  const endA = 1 - seg(t, OFF - 0.3, OFF);
  // the names on the 1619 map, then the gap
  const hA = 1 - seg(t, T.n03 + 1.0, T.n03 + 1.8);
  for (const [k, p, r, t0] of RINGS) {
    let a =
      k === "hond"
        ? hA
        : k === "stan"
          ? 1 - seg(t, E.n15 + 1.2, E.n15 + 1.8)
          : 1 - seg(t, E.n10 + 0.6, E.n10 + 1.2);
    if (t < t0 || a <= 0) continue;
    c.save();
    c.globalAlpha = a * endA;
    ring(c, S(k, p), r * IT[k].k * cam.z, eo(seg(t, t0, t0 + 0.4)), 2.6);
    c.restore();
  }
  const gk = seg(t, wt("n02", "people", 0.5), wt("n02", "people", 0.5) + 0.8) * hA;
  if (gk > 0) {
    const p = S("hond", HN_GAP),
      rx = 260 * IT.hond.k * cam.z,
      ry = 150 * IT.hond.k * cam.z;
    c.save();
    c.globalAlpha = Math.min(1, gk * 1.6);
    c.setLineDash([10, 9]);
    c.strokeStyle = SIG;
    c.lineWidth = 2.6;
    c.beginPath();
    c.ellipse(p[0], p[1], rx, ry, cam.th, 0, Math.PI * 2 * eo(gk));
    c.stroke();
    c.setLineDash([]);
    const q = [p[0] + rx * 0.62, p[1] + ry + 60];
    if (gk > 0.5) {
      const tk = eo(seg(gk, 0.5, 1));
      c.save();
      wipe(c, q[0] - 6, q[1] - 70, 560, 130, tk);
      plate(c, q[0], q[1] - 38, 520, 96, 1.1);
      text(c, "gap-a", "“Galla” / Oromo", q[0] + 22, q[1] - 2, "500 26px PS", WHITE);
      text(c, "gap-b", "not named anywhere on this map", q[0] + 22, q[1] + 36, "400 22px PS", DIMW);
      c.restore();
    }
    c.restore();
  }
  // age-sets page: the two generations
  const a5 =
    seg(t, wt("n08", "ladder", 0.4), wt("n08", "ladder", 0.4) + 0.5) *
    (1 - seg(t, D.cyc.drop - 0.6, D.cyc.drop - 0.2));
  if (a5 > 0) {
    c.save();
    c.globalAlpha = a5;
    annot(
      c,
      t,
      wt("n08", "ladder", 0.4),
      "as5f",
      S("as5", [AS5_F[0], 660]),
      130,
      "right",
      [
        ["400 20px PM", INK, "5 Gadaa classes"],
        ["500 28px PS", INK, "fathers’ generation"],
      ],
      true,
    );
    annot(
      c,
      t,
      wt("n08", "ladder", 0.4) + 0.4,
      "as5s",
      S("as5", [AS5_S[0], 660]),
      130,
      "left",
      [
        ["400 20px PM", INK, "5 Gadaa classes"],
        ["500 28px PS", INK, "sons’ generation"],
      ],
      true,
    );
    const e8 = seg(t, wt("n08", "eight", 0.8), wt("n08", "eight", 0.8) + 0.4);
    if (e8 > 0) {
      const p = S("as5", [570, 1330]);
      c.save();
      c.globalAlpha = a5 * e8;
      plate(c, p[0] - 200, p[1] - 10, 400, 64, 1.1);
      text(c, "as5-8", "8 years per grade", p[0], p[1] + 33, "500 28px PM", WHITE, {
        align: "center",
      });
      c.restore();
    }
    c.restore();
  }
  // the assemblies chart
  const ra = seg(t, T.n10 + 0.6, T.n10 + 1.0) * (1 - seg(t, E.n10 + 0.6, E.n10 + 1.2));
  if (ra > 0) {
    c.save();
    c.globalAlpha = ra;
    const tC = wt("n10", "chaffee", 0.55);
    annot(
      c,
      t,
      tC,
      "caf",
      S("rf6", [RF6_TOP[0] + 300, RF6_TOP[1] - 80]),
      120,
      "left",
      [
        ["400 20px PS", INK, "general assembly: makes and amends law"],
        ["600 38px SF", INK, "Caffee"],
      ],
      true,
    );
    const bx = eo(seg(t, tC, tC + 0.5));
    if (bx > 0) {
      const q = [
        [234, 448],
        [1022, 448],
        [1022, 594],
        [234, 594],
        [234, 448],
      ].map((p) => S("rf6", p));
      c.save();
      c.strokeStyle = SIG;
      c.lineWidth = 3.2;
      c.beginPath();
      const L = 4 * bx;
      for (let i = 0; i <= Math.floor(L) && i < 4; i++) {
        const a = q[i],
          b2 = q[i + 1],
          f = Math.min(1, L - i);
        if (i === 0) c.moveTo(a[0], a[1]);
        c.lineTo(lerp(a[0], b2[0], f), lerp(a[1], b2[1], f));
      }
      c.stroke();
      c.restore();
    }
    const tR = wt("n10", "regional", 0.75);
    const k = eo(seg(t, tR, tR + 0.5));
    if (k > 0) {
      const a = S("rf6", [RF6_ROW[0][0], RF6_ROW[0][1] + 80]),
        b = S("rf6", [lerp(RF6_ROW[0][0], RF6_ROW[1][0], k), RF6_ROW[1][1] + 80]);
      line(c, a, b, 3);
      if (k >= 1) {
        const m = S("rf6", [630, 1010]);
        text(c, "reg", "regional assemblies", m[0], m[1], "500 24px PS", INK, { align: "center" });
      }
    }
    c.restore();
  }
  // the Gibe kingdoms: names underlined on the 1910 map
  const sa = 1 - seg(t, E.n15 + 1.2, E.n15 + 1.8);
  if (t > T.n13 && sa > 0) {
    const und = [
      ["limmu", wt("n13", "limuen", 0.6)],
      ["enarea", wt("n13", "area", 0.68)],
      ["jimma", wt("n13", "gimma", 0.75)],
    ];
    c.save();
    c.globalAlpha = sa;
    for (const [k, t0] of und) {
      const u = eo(seg(t, t0, t0 + 0.5));
      if (u <= 0) continue;
      const [a, b] = ST[k];
      line(c, S("stan", a), S("stan", lerp2(a, b, u)), 3.2);
    }
    const lab = (p, t0, s1, s2, id) => {
      const k = eo(seg(t, t0 + 0.3, t0 + 0.7));
      if (k <= 0) return;
      const q = S("stan", p);
      c.save();
      c.globalAlpha *= k;
      text(c, id, s1, q[0] + 36, q[1] - 8, "500 22px PS", SIG);
      text(c, id + "b", s2, q[0] + 36, q[1] + 18, "400 17px PM", "rgba(21,23,26,0.7)");
      c.restore();
    };
    lab(ST.saka, wt("n13", "limuen", 0.6) + 0.2, "Saka", "capital, Limmu-Ennarea", "saka");
    lab(ST.jiren, wt("n13", "gimma", 0.75) + 0.2, "Jiren", "capital, Jimma", "jiren");
    c.restore();
  }
  // the title record: author, publisher
  const da = seg(t, T.n27 + 1.6, T.n27 + 2.0) * (1 - seg(t, E.n27 + 0.4, E.n27 + 1.0));
  if (da > 0) {
    c.save();
    c.globalAlpha = da;
    for (const [b, t0] of [
      [DG1.author, wt("n27", "one", 0.6)],
      [DG1.pub, wt("n27", "self", 0.75)],
    ]) {
      const u = eo(seg(t, t0, t0 + 0.5));
      if (u <= 0) continue;
      line(c, S("dg1", [b[0], b[3] + 6]), S("dg1", [lerp(b[0], b[2], u), b[3] + 6]), 3.2);
    }
    c.restore();
  }
  // the homeland line on p. 323: underline while lit
  const ua = 1 - seg(t, E.n28 + 0.5, E.n28 + 1.0);
  if (t > LIT.dg25[0] && ua > 0) {
    const [p0, p1] = litP("dg25", t),
      b = Q.dg25;
    c.save();
    c.globalAlpha = ua;
    if (p0 > 0)
      line(
        c,
        S("dg25", [b[0][0], b[0][3] + 5]),
        S("dg25", [lerp(b[0][0], b[0][2], p0), b[0][3] + 5]),
        3,
      );
    if (p1 > 0)
      line(
        c,
        S("dg25", [b[1][0], b[1][3] + 5]),
        S("dg25", [lerp(b[1][0], b[1][2], p1), b[1][3] + 5]),
        3,
      );
    c.restore();
  }
}

function annot(c, t, t0, id, a, rise, align, lines, pl = false) {
  const k = seg(t, t0, t0 + 0.45);
  if (k <= 0) return;
  const pr = 9 * eo(seg(t, t0, t0 + 0.25));
  ring(c, a, pr, 1, 2);
  dot(c, a, 3);
  const b = [a[0], a[1] - rise],
    lk = eo(seg(t, t0 + 0.08, t0 + 0.4));
  c.strokeStyle = INK;
  c.lineWidth = 1.5;
  c.beginPath();
  c.moveTo(a[0], a[1] - pr);
  c.lineTo(a[0], lerp(a[1] - pr, b[1], lk));
  c.stroke();
  if (lk >= 1) {
    c.beginPath();
    c.moveTo(b[0], b[1]);
    c.lineTo(b[0] + (align === "left" ? 34 : -34) * eo(seg(t, t0 + 0.4, t0 + 0.6)), b[1]);
    c.stroke();
  }
  const tk = eo(seg(t, t0 + 0.35, t0 + 0.85));
  if (tk > 0) {
    let y = b[1] - 16;
    const blocks = [];
    for (let i = lines.length - 1; i >= 0; i--) {
      const [f, col, s] = lines[i];
      c.font = f;
      blocks.push([f, col, s, y, c.measureText(s).width]);
      y -=
        parseFloat(f.split(" ")[1]) * 0.82 +
        (i > 0 ? parseFloat(lines[i - 1][0].split(" ")[1]) * 0.28 : 0) +
        12;
    }
    const top = y,
      wmax = Math.max(...blocks.map((q) => q[4]));
    c.save();
    c.beginPath();
    c.rect(
      align === "left" ? b[0] - 24 : b[0] + 24 - (wmax + 50) * tk,
      top - 34,
      (wmax + 50) * tk,
      b[1] - top + 40,
    );
    c.clip();
    if (pl)
      plate(
        c,
        align === "left" ? b[0] - 18 : b[0] - wmax - 22,
        top - 4,
        wmax + 40,
        b[1] - top - 2,
        1.15,
      );
    blocks.forEach(([f, col, s, yy, ww], j) =>
      text(
        c,
        `${id}${j}`,
        s,
        align === "left" ? b[0] : b[0] - ww,
        yy,
        f,
        pl ? (j === blocks.length - 1 ? WHITE : DIMW) : col,
      ),
    );
    c.restore();
  }
}

// inside the lens: the Gadaa cycle, class by class; the lit quotations underlined
function lensMarks(c, t, st) {
  const dv = st.dive;
  if (!dv || st.full < 0.5) return;
  const P = (k, p) => int2s(toW(IT[k], p), st);
  c.save();
  c.globalAlpha = seg(st.full, 0.5, 1);
  if (dv === DV.cyc) {
    const t0 = T.n09 + 0.25,
      t1 = E.n09 - 0.5,
      n = CYC.length;
    const f = seg(t, t0, t1) * (n - 1),
      i = Math.min(n - 1, Math.floor(f + 1e-6));
    const cc = P("dg14", CYC_C);
    // the path walked so far, box to box, then the current class ringed
    const pts = CYC.map((q) => P("dg14", q[1]));
    c.strokeStyle = SIG;
    c.lineWidth = 4;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(pts[0][0], pts[0][1]);
    for (let j = 1; j <= i; j++) c.lineTo(pts[j][0], pts[j][1]);
    if (i < n - 1) {
      const u = eio(clamp(f - i, 0, 1));
      c.lineTo(lerp(pts[i][0], pts[i + 1][0], u), lerp(pts[i][1], pts[i + 1][1], u));
    }
    c.stroke();
    for (let j = 0; j < i; j++) dot(c, pts[j], 6);
    const bw = 68 * st.S,
      bh = 31 * st.S,
      kq = eo(seg(f, i, i + 0.35));
    c.save();
    c.translate(pts[i][0], pts[i][1]);
    c.rotate(st.cam.th + (IT.dg14.r * Math.PI) / 180);
    c.strokeStyle = SIG;
    c.lineWidth = 4;
    c.beginPath();
    c.roundRect(
      (-bw * (0.8 + 0.2 * kq)) / 1,
      -bh * (0.8 + 0.2 * kq),
      2 * bw * (0.8 + 0.2 * kq),
      2 * bh * (0.8 + 0.2 * kq),
      8,
    );
    c.globalAlpha *= kq;
    c.stroke();
    c.restore();
    // the readout at the centre of the ring
    const cur = CYC[i];
    plate(c, cc[0] - 150, cc[1] - 66, 300, 132, 1.1);
    text(c, "cyc-y", `${cur[2]}–${cur[2] + 8}`, cc[0], cc[1] - 8, "500 40px PM", WHITE, {
      align: "center",
    });
    text(c, "cyc-n", `Gadaa ${cur[0]}`, cc[0], cc[1] + 38, "500 28px PS", "#a9b6ff", {
      align: "center",
    });
  }
  const id = dv === DV.sq ? "dg11" : dv === DV.gab ? "dg20" : dv === DV.sus ? "dg39" : null;
  if (id) {
    const [p0, p1] = litP(id, t),
      b = Q[id];
    if (p0 > 0)
      line(c, P(id, [b[0][0], b[0][3] + 6]), P(id, [lerp(b[0][0], b[0][2], p0), b[0][3] + 6]), 3.5);
    if (p1 > 0)
      line(c, P(id, [b[1][0], b[1][3] + 6]), P(id, [lerp(b[1][0], b[1][2], p1), b[1][3] + 6]), 3.5);
  }
  c.restore();
}

// the ruler laid on the table: 1500 to 1900, three spans
function ruler(c, t, cam) {
  const k0 = seg(t, T.n24 + 0.5, T.n24 + 1.9),
    a = 1 - seg(t, OFF - 0.3, OFF);
  if (k0 <= 0) return;
  withWorld(c, cam, () => {
    c.save();
    c.globalAlpha = a;
    const xe = lerp(RUL.x0, RUL.x1, eio(k0));
    c.strokeStyle = INK;
    c.lineWidth = 8;
    c.beginPath();
    c.moveTo(RUL.x0, RUL.y);
    c.lineTo(xe, RUL.y);
    c.stroke();
    for (let y = RUL.y0; y <= RUL.y1; y += 10) {
      const x = yr(y);
      if (x > xe) break;
      const big = y % 50 === 0,
        h = y % 100 === 0 ? 90 : big ? 60 : 30;
      c.lineWidth = big ? 5 : 3;
      c.beginPath();
      c.moveTo(x, RUL.y);
      c.lineTo(x, RUL.y + h);
      c.stroke();
      if (y % 100 === 0)
        text(c, null, String(y), x, RUL.y + 200, "500 84px PM", INK, { align: "center" });
    }
    for (const b of BARS) {
      if (b.pre && t > b.pre) {
        // the start mark: 1522, "immediately before"
        const k = eo(seg(t, b.pre, b.pre + 0.4));
        c.save();
        c.globalAlpha = a * k;
        c.fillStyle = SIG;
        c.beginPath();
        c.arc(yr(b.a), b.y, 60, 0, Math.PI * 2);
        c.fill();
        if (t < b.t1)
          text(c, null, String(b.a), yr(b.a), b.y - 90, "500 72px PM", SIG, { align: "center" });
        c.restore();
      }
      const k = seg(t, b.t0, b.t1);
      if (k <= 0) continue;
      const xa = b.dir > 0 ? yr(b.a) : yr(b.b),
        xb = b.dir > 0 ? lerp(yr(b.a), yr(b.b), eio(k)) : lerp(yr(b.b), yr(b.a), eio(k));
      c.fillStyle = SIG;
      c.fillRect(Math.min(xa, xb), b.y - 55, Math.max(14, Math.abs(xb - xa)), 110);
      // arrowhead in the direction of travel
      c.beginPath();
      c.moveTo(xb + b.dir * 110, b.y);
      c.lineTo(xb, b.y - 95);
      c.lineTo(xb, b.y + 95);
      c.closePath();
      c.fill();
      const x0 = Math.min(yr(b.a), yr(b.b)),
        x1 = Math.max(yr(b.a), yr(b.b));
      text(c, null, b.lab, b.dir > 0 ? x0 : x1, b.y - 80, "500 80px PS", INK, {
        align: b.dir > 0 ? "left" : "right",
      });
      if (k >= 1)
        text(
          c,
          null,
          `${b.a}–${b.b}`,
          b.dir > 0 ? x1 + 150 : x0 - 150,
          b.y + 26,
          "500 72px PM",
          SIG,
          { align: b.dir > 0 ? "left" : "right" },
        );
    }
    c.restore();
  });
}

// two records side by side: the Mongols and the Oromo, held under one standard
function compare(c, t) {
  const t0 = T.n15 + 0.3,
    t1 = E.n15 + 1.6;
  const a = eo(seg(t, t0, t0 + 0.45)) * (1 - seg(t, t1, t1 + 0.4));
  if (a <= 0) return;
  c.save();
  c.globalAlpha = a;
  const y0 = 250,
    cw = 640,
    ch = 420,
    x1 = 290,
    x2 = x1 + cw + 60;
  const col = (x, id, head, yrs, rows) => {
    plate(c, x, y0, cw, ch, 1.15);
    c.fillStyle = SIG;
    c.fillRect(x, y0, 3, ch);
    text(c, id + "h", head, x + 34, y0 + 74, "600 52px SF", WHITE);
    text(c, id + "y", yrs, x + 34, y0 + 118, "500 22px PM", "#a9b6ff");
    rows.forEach((r, i) => {
      const k = eo(seg(t, t0 + 0.6 + i * 0.5, t0 + 1.0 + i * 0.5));
      if (k <= 0) return;
      c.save();
      c.globalAlpha = a * k;
      text(c, `${id}${i}a`, r[0], x + 34, y0 + 186 + i * 74, "400 20px PM", DIMW);
      text(c, `${id}${i}b`, r[1], x + 34, y0 + 216 + i * 74, "500 27px PS", WHITE);
      c.restore();
    });
  };
  col(x1, "mo", "Mongols", "13th–14th c.", [
    ["WAY OF LIFE", "pastoral, mobile, no cities"],
    ["EXPANSION", "by the sword, at vast cost"],
    ["REMEMBERED FOR", "an empire and its states"],
  ]);
  col(x2, "or", "Oromo", "16th–19th c.", [
    ["WAY OF LIFE", "pastoral, governed by Gadaa"],
    ["EXPANSION", "by war and by adoption"],
    ["BUILT", "Gibe kingdoms, Yejju regency"],
  ]);
  const k = eo(seg(t, wt("n15", "same", 0.8), wt("n15", "same", 0.8) + 0.5));
  if (k > 0) {
    c.save();
    c.globalAlpha = a * k;
    c.fillStyle = SIG;
    c.beginPath();
    c.roundRect(W / 2 - 200, y0 + ch + 30, 400, 60, 3);
    c.fill();
    text(c, "same", "ONE STANDARD", W / 2, y0 + ch + 71, "500 28px PM", WHITE, { align: "center" });
    c.restore();
  }
  c.restore();
}

// a crop of the actual page inside a card (Pankhurst's words, p. 356)
let IMG = {};
function cropCard(c, t) {
  const t0 = wt("n25", "immediately", 0.3) - 0.3,
    t1 = E.n25 - 0.2;
  const a = eo(seg(t, t0, t0 + 0.45)) * (1 - seg(t, t1, t1 + 0.4));
  if (a <= 0 || !IMG.dg42) return;
  const x = 520,
    y = 120,
    w = 820,
    h = 270;
  c.save();
  c.globalAlpha = a;
  wipe(c, x - 4, y - 4, w + 8, h + 8, a);
  plate(c, x, y, w, h, 1.15);
  c.fillStyle = SIG;
  c.fillRect(x, y, 3, h);
  text(c, "pk-a", "PANKHURST, 1997, p. 281", x + 30, y + 44, "500 20px PM", "#a9b6ff");
  c.fillStyle = "rgb(236,234,228)";
  c.fillRect(x + 30, y + 64, w - 60, 132);
  c.drawImage(IMG.dg42, 180, 1452, 950, 80, x + 30, y + 70, w - 60, ((w - 60) * 80) / 950);
  const [p0, p1] = (() => {
    const b = Q.dg42,
      f = seg(t, wt("n25", "immediately", 0.3), wt("n25", "incursions", 0.6, true));
    const w0 = b[0][2] - b[0][0],
      w1 = b[1][2] - b[1][0],
      q = f * (w0 + w1);
    return [clamp(q / w0, 0, 1), clamp((q - w0) / w1, 0, 1)];
  })();
  const sx = (w - 60) / 950,
    ox = x + 30 - 180 * sx,
    oy = y + 70 - 1452 * sx;
  const b = Q.dg42;
  if (p0 > 0)
    line(
      c,
      [ox + b[0][0] * sx, oy + (b[0][3] + 4) * sx],
      [ox + lerp(b[0][0], b[0][2], p0) * sx, oy + (b[0][3] + 4) * sx],
      3,
    );
  if (p1 > 0)
    line(
      c,
      [ox + b[1][0] * sx, oy + (b[1][3] + 4) * sx],
      [ox + lerp(b[1][0], b[1][2], p1) * sx, oy + (b[1][3] + 4) * sx],
      3,
    );
  text(c, "pk-b", "Duula Galaa, p. 356 · zenodo.18436246", x + 30, y + 236, "400 18px PM", DIMW);
  c.restore();
}

// the index: claims and sources, gathered from the table
const ROWS = [
  ["01", "Hondius, Empire of Prester John", "1619", "LoC 2021668727", "hond"],
  ["02", "Stanford, The Nile Valley", "1910", "LoC 2009580104", "stan"],
  ["03", "Demmeksa, Duula Galaa", "2018", "doi 10.5281/zenodo.18436246", "dg11"],
  ["04", "Demmeksa, Age-sets and Gadaa-grades", "", "doi 10.5281/zenodo.18642769", "as5"],
  [
    "05",
    "Demmeksa, Gadaa System: Republican and Federal",
    "",
    "doi 10.5281/zenodo.18643066",
    "rf6",
  ],
  ["06", "quoted there: Pankhurst 1997 · Hassen 1990", "", "Bermudes, via Pankhurst", "dg42"],
];
function indexPanel(c, t, st) {
  const tI = T.n30 - 0.4,
    a = eo(seg(t, tI, tI + 0.5)) * (1 - seg(t, T.n31 + 0.6, T.n31 + 1.2));
  if (a <= 0) return;
  const x0 = 1040,
    y0 = 92,
    rw = 800,
    rh = 70;
  c.save();
  c.globalAlpha = a;
  plate(c, x0 - 32, y0 - 40, rw + 64, 260 + ROWS.length * rh, 1.2);
  text(c, "ix-h", "The record", x0, y0 + 16, "600 40px SF", WHITE);
  text(c, "ix-h2", "INDEX · 3 CLAIMS · 6 SOURCES", x0 + 230, y0 + 12, "500 18px PM", "#a9b6ff");
  CLAIMS.forEach((cl, i) => {
    const y = y0 + 66 + i * 40;
    text(c, `ixc${i}`, `${cl.no}  ${cl.txt.join(" ")}`, x0, y, "400 21px PS", DIMW);
    c.font = "400 21px PS";
    const tw = c.measureText(`${cl.no}  ${cl.txt.join(" ")}`).width;
    line(c, [x0, y - 7], [x0 + tw, y - 7], 2, "#8fa0ff");
    text(c, null, "NOT SUPPORTED", x0 + rw, y, "500 18px PM", "#8fa0ff", { align: "right" });
  });
  c.restore();
  ROWS.forEach((r, i) => {
    const t0 = tI + 0.5 + i * 0.3,
      k = eio(seg(t, t0, t0 + 0.6));
    if (k <= 0) return;
    const from = w2s(IT[r[4]].c, st.cam),
      to = [x0, y0 + 230 + i * rh],
      p = lerp2(from, to, k);
    c.save();
    c.globalAlpha = a * Math.min(1, k * 2);
    const done = k >= 1;
    line(c, [x0, to[1] - 34], [x0 + rw, to[1] - 34], 1, "rgba(250,250,247,0.16)");
    text(c, done ? `ix${i}a` : null, r[0], p[0], p[1], "500 20px PM", "#8fa0ff");
    text(c, done ? `ix${i}b` : null, r[1], p[0] + 44, p[1], "500 23px PS", WHITE);
    if (r[2]) text(c, null, r[2], p[0] + rw, p[1], "400 20px PM", DIMW, { align: "right" });
    text(
      c,
      done ? `ix${i}c` : null,
      r[3],
      p[0] + 44,
      p[1] + 26,
      "400 16px PM",
      "rgba(250,250,247,0.5)",
    );
    c.restore();
  });
}

function overlay(t, st) {
  const c = ov;
  TXT = [];
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, W, H);
  const cam = st.cam;
  const lensClip = () => {
    if (st.on && st.A > 0.5) {
      c.beginPath();
      c.rect(0, 0, W, H);
      c.arc(st.ls[0], st.ls[1], st.R * 1.31, 0, Math.PI * 2, true);
      c.clip("evenodd");
    }
  };
  c.save();
  lensClip();
  tableTags(c, t, st);
  claimPlates(c, t, cam);
  tableMarks(c, t, st);
  ruler(c, t, cam);
  c.restore();
  lensMarks(c, t, st);
  // reading cards (screen)
  card(
    c,
    t,
    T.n11 + 0.4,
    E.n11 + 0.9,
    1080,
    640,
    720,
    [
      ["GADAA · WHAT THE PAGES SHOW", 22, "500 22px PM", "#a9b6ff"],
      ["A state without a capital", 52, "600 52px SF"],
      ["elected terms · general assemblies · written-down law", 24, "400 24px PS", DIMW],
    ],
    "Demmeksa: Age-sets p. 6; Duula Galaa p. 301; Republican p. 139",
    "cap",
  );
  card(
    c,
    t,
    wt("n12", "portuguese", 0.25) - 0.2,
    D.sq.rise + 0.2,
    1120,
    74,
    740,
    [
      ["EYEWITNESS", 22, "500 22px PM", "#a9b6ff"],
      ["João Bermudes, Portuguese envoy", 34, "500 34px PS"],
      ["in Ethiopia under Gelawdewos (r. 1540–59)", 24, "400 24px PS", DIMW],
    ],
    "quoted in Pankhurst 1997, p. 284 · Duula Galaa p. 294",
    "bm",
  );
  card(
    c,
    t,
    T.n13 + 2.3,
    E.n13 + 1.2,
    1100,
    74,
    760,
    [
      ["GIBE KINGDOMS · 19TH CENTURY", 22, "500 22px PM", "#a9b6ff"],
      ["Limmu-Ennarea · Jimma · Gomma", 36, "500 36px PS"],
      ["Guma · Gera", 36, "500 36px PS"],
    ],
    "map: Stanford, The Nile Valley, 1910 (LoC)",
    "gibe",
  );
  card(
    c,
    t,
    T.n14 + 0.3,
    E.n14 + 0.5,
    1100,
    74,
    760,
    [
      ["ERA OF THE PRINCES · c. 1786–1853", 22, "500 22px PM", "#a9b6ff"],
      ["Yejju Oromo lords", 40, "600 40px SF"],
      ["regents of the imperial court at Gondar", 26, "400 26px PS", DIMW],
    ],
    null,
    "yej",
  );
  compare(c, t);
  card(
    c,
    t,
    wt("n18", "by", 0.85) - 0.3,
    D.gab.lift + 0.3,
    1120,
    74,
    720,
    [
      ["HASSEN 1990, p. 65", 22, "500 22px PM", "#a9b6ff"],
      ["adopted gabbaro communities", 34, "500 34px PS"],
      ["ask for their own Caffee: “probably granted”", 26, "400 26px PS", DIMW],
    ],
    "Duula Galaa p. 313",
    "gab",
  );
  card(
    c,
    t,
    D.sus.full + 0.6,
    D.sus.rise + 0.2,
    1120,
    74,
    720,
    [
      ["SUSENYOS · WAR ON THE AGEW · 1607–16", 22, "500 22px PM", "#a9b6ff"],
      ["“methodical plundering”", 34, "500 34px PS"],
      ["Mohammed Hassen 1990, pp. 70–71", 26, "400 26px PS", DIMW],
    ],
    "quoted in Duula Galaa p. 351",
    "sus",
  );
  card(
    c,
    t,
    T.n22 + 0.4,
    E.n23 + 0.6,
    1090,
    560,
    760,
    [
      ["1880s–1890s", 22, "500 22px PM", "#a9b6ff"],
      ["Menelik II conquers the south", 40, "600 40px SF"],
      ["Gadaa assemblies banned", 28, "400 28px PS", DIMW],
    ],
    "Duula Galaa (Menelik, Gadaa ban: after Baissa)",
    "men",
  );
  card(
    c,
    t,
    wt("n24", "14", 0.5) - 0.1,
    E.n26 + 0.5,
    1400,
    60,
    440,
    [
      ["ADAL WAR", 22, "500 22px PM", "#a9b6ff"],
      ["14 years", 64, "500 64px PM"],
    ],
    "1529–1543",
    "r14",
  );
  card(
    c,
    t,
    wt("n25", "century", 0.75) - 0.2,
    E.n26 + 0.5,
    1400,
    262,
    440,
    [
      ["OROMO ADVANCE AFTER ADAL", 22, "500 22px PM", "#a9b6ff"],
      ["≈150 years", 64, "500 64px PM"],
    ],
    "1543 – c. 1700",
    "r150",
  );
  cropCard(c, t);
  card(
    c,
    t,
    wt("n28", "disputed", 0.65) - 0.2,
    E.n28 + 0.8,
    1060,
    560,
    800,
    [
      ["THE AUTHOR’S READING", 22, "500 22px PM", "#a9b6ff"],
      ["expansion = reclaiming an ancestral homeland", 30, "500 30px PS"],
    ],
    null,
    "home",
  );
  verdictHome(c, t);
  tracker(c, t);
  indexPanel(c, t, st);
  subtitles(c, t);
}
function verdictHome(c, t) {
  const t0 = wt("n28", "one", 0.85),
    a = 1 - seg(t, E.n28 + 0.8, E.n28 + 1.2);
  if (t < t0 - 0.6 || a <= 0) return;
  const x = 1090,
    y = 730;
  c.save();
  c.globalAlpha = a * eo(seg(t, t0 - 0.6, t0 - 0.2));
  plate(c, x - 30, y - 50, 800, 110, 1.1);
  text(c, "set", "settled fact", x, y + 20, "500 36px PS", WHITE);
  const s = seg(t, wt("n28", "settled", 0.95) - 0.1, wt("n28", "settled", 0.95) + 0.25);
  c.font = "500 36px PS";
  const tw = c.measureText("settled fact").width;
  if (s > 0) line(c, [x - 6, y + 8], [x - 6 + (tw + 12) * eo(s), y + 8], 5, "#8fa0ff");
  const v = seg(t, t0, t0 + 0.4);
  if (v > 0) {
    c.save();
    c.globalAlpha *= v;
    c.fillStyle = SIG;
    c.beginPath();
    c.roundRect(x + tw + 40, y - 26, 380, 64, 3);
    c.fill();
    text(c, "oneview", "one view, disputed", x + tw + 62, y + 18, "500 32px PS", WHITE);
    c.restore();
  }
  c.restore();
}

// ---------------- page contract ----------------
function setU(st, t) {
  const cam = st.cam;
  gl.uniform2f(U("uCam"), ...cam.c);
  gl.uniform1f(U("uZ"), cam.z);
  gl.uniform1f(U("uRot"), cam.th);
  gl.uniform1f(U("uT"), t);
  gl.uniform1f(U("uLight"), lightAt(t));
  gl.uniform2f(U("uLensC"), ...st.ls);
  gl.uniform1f(U("uLensR"), st.R);
  gl.uniform1f(U("uLensOn"), st.on);
  gl.uniform1f(U("uLensA"), st.A);
  gl.uniform1f(U("uLift"), st.lift);
  gl.uniform1f(U("uFull"), st.full);
  gl.uniform2f(U("uIntC"), ...st.ic);
  gl.uniform1f(U("uS"), st.S);
  gl.uniform1f(U("uK"), st.k);
  const dimCmp =
    0.42 * ss(seg(t, T.n15 + 0.1, T.n15 + 0.6)) * (1 - ss(seg(t, E.n15 + 1.4, E.n15 + 2.0)));
  const dimIx =
    0.3 * ss(seg(t, T.n30 - 0.4, T.n30 + 0.3)) * (1 - ss(seg(t, T.n31 + 0.6, T.n31 + 1.4)));
  gl.uniform1f(U("uSceneDim"), dimCmp + dimIx);
  const la = [],
    lb = [],
    lp = [],
    gw = [];
  const g = glowRecord(t);
  KEYS.forEach((k) => {
    const b = Q[k] || [
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ];
    la.push(...b[0]);
    lb.push(...b[1]);
    let p = [0, 0],
      dim = 0;
    if (LIT[k]) {
      p = litP(k, t);
      const r = LIT[k],
        end =
          k === "dg25"
            ? E.n28 + 0.4
            : (DIVES.find((d) => d.lw === (k === "dg11" ? L_SQ : k === "dg20" ? L_GAB : L_SUS))
                ?.rise ?? r[1] + 2);
      dim = ss(seg(t, r[0] - 0.8, r[0] - 0.2)) * (1 - ss(seg(t, end, end + 0.8)));
      if (t > end + 0.8) p = [0, 0];
    }
    lp.push(p[0], p[1], dim);
    gw.push(k === "hond" ? 0 : g);
  });
  gl.uniform4fv(U("uLa"), la);
  gl.uniform4fv(U("uLb"), lb);
  gl.uniform3fv(U("uLp"), lp);
  gl.uniform1fv(U("uGlow"), gw);
}
window.render = (t) => {
  const st = shot(t);
  if (gl) {
    gl.viewport(0, 0, W, H);
    setU(st, t);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }
  overlay(t, st);
  if (gl) gl.finish();
};
window.TEXTS = (t) => {
  window.render(t);
  return TXT;
};
async function load() {
  for (const f of [
    "400 20px PS",
    "500 20px PS",
    "600 20px PS",
    "400 20px PM",
    "500 20px PM",
    "600 20px SF",
  ])
    await document.fonts.load(f);
  const ims = await Promise.all(KEYS.map((k) => img("assets/tex/" + IT[k].tex)));
  KEYS.forEach((k, i) => {
    IMG[k] = ims[i];
  });
  if (gl) {
    ims.forEach((im, i) => {
      tex(i, im);
      gl.uniform1i(U("tx" + i), i);
    });
    gl.uniform4fv(
      U("uIt"),
      KEYS.flatMap((k) => [IT[k].c[0], IT[k].c[1], (IT[k].r * Math.PI) / 180, IT[k].k]),
    );
  }
  window.SUBCHECK_CUES = CUES;
}
load().then(() => {
  window.render(0);
  window.READY = true;
});
