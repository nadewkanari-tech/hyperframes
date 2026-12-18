// The Record, Part 3: The Campaigns — Archive Light Table. render(t) for the whole film.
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
// the n-th word of a line that starts with `needle` (0 = first)
function wtn(id, needle, n, fb = 0) {
  const l = LN[id],
    ws = l.words.filter((x) => norm(x[0]).startsWith(needle));
  return ws[n] ? ws[n][1] : l.t0 + fb * l.d;
}

// ---------------- the table ----------------
// c: centre (world), r: rotation (deg), k: world units per texture px, size: texture px
// four rows, read as a snake: left to right, right to left, left to right, right to left
const PG = [1200, 1800];
const IT = {
  buttaa: { c: [0, 0], r: -1.6, k: 1, size: PG, tex: "buttaa.jpg" },
  fig5: { c: [1450, 60], r: 1.6, k: 1, size: PG, tex: "fig5.jpg" },
  open: { c: [2900, -40], r: -1.2, k: 1, size: PG, tex: "open.jpg" },
  bokkuu: { c: [4350, 50], r: 1.4, k: 1, size: PG, tex: "bokkuu.jpg" },
  bali: { c: [5800, 0], r: -1.5, k: 1, size: PG, tex: "bali.jpg" },
  laws: { c: [7250, 40], r: 1.2, k: 1, size: PG, tex: "laws.jpg" },
  fig6: { c: [7250, 2140], r: -1.4, k: 1, size: PG, tex: "fig6.jpg" },
  berm: { c: [5800, 2100], r: 1.5, k: 1, size: PG, tex: "berm.jpg" },
  gabra: { c: [4350, 2160], r: -1.2, k: 1, size: PG, tex: "gabra.jpg" },
  master: { c: [2900, 2110], r: 1.6, k: 1, size: PG, tex: "master.jpg" },
  jugol: { c: [1450, 2150], r: -1.0, k: 1, size: PG, tex: "jugol.jpg" },
  fasil: { c: [0, 2120], r: 1.3, k: 1, size: PG, tex: "fasil.jpg" },
  harar: { c: [0, 4250], r: -1.5, k: 1, size: PG, tex: "harar.jpg" },
  roob: { c: [1450, 4210], r: 1.2, k: 1, size: PG, tex: "roob.jpg" },
  exterm: { c: [2900, 4260], r: -1.2, k: 1, size: PG, tex: "exterm.jpg" },
  susen: { c: [4350, 4220], r: 1.4, k: 1, size: PG, tex: "susen.jpg" },
  mulataa: { c: [5800, 4250], r: -1.6, k: 1, size: PG, tex: "mulataa.jpg" },
  treaty: { c: [7250, 4230], r: 1.1, k: 1, size: PG, tex: "treaty.jpg" },
  caffee: { c: [6525, 6370], r: -1.4, k: 1, size: PG, tex: "caffee.jpg" },
  nagarit: { c: [5075, 6340], r: 1.5, k: 1, size: PG, tex: "nagarit.jpg" },
  title: { c: [3625, 6380], r: -1.2, k: 0.72, size: [1654, 2339], tex: "title.jpg" },
  reclaim: { c: [2175, 6350], r: 1.3, k: 1, size: PG, tex: "reclaim.jpg" },
};
const KEYS = Object.keys(IT);
const toW = (it, p) => {
  const o = rot(
    [(p[0] - it.size[0] / 2) * it.k, (p[1] - it.size[1] / 2) * it.k],
    (it.r * Math.PI) / 180,
  );
  return [it.c[0] + o[0], it.c[1] + o[1]];
};
const hw = (k, p) => toW(IT[k], p);

// quoted passages: word-accurate line boxes (texture px) from the PDF's text layer (tools/quotebox.py),
// lit left to right as the voice reaches them; the rest of the page dims until `end`
const PAS = [
  {
    id: "rhy",
    k: "buttaa",
    b: [
      [277, 715, 1010, 745],
      [80, 749, 575, 779],
    ],
    t0: wt("n02", "every", 0.4) - 0.1,
    t1: E.n02,
  },
  {
    id: "twl",
    k: "buttaa",
    b: [
      [719, 818, 1010, 848],
      [80, 852, 426, 882],
    ],
    t0: wt("n05", "twelve", 0.8) - 0.3,
    t1: E.n05,
  },
  {
    id: "dec",
    k: "bokkuu",
    b: [[278, 992, 996, 1021]],
    t0: wt("n06", "only", 0.1) - 0.1,
    t1: wt("n06", "war", 0.35, true) + 0.1,
  },
  {
    id: "bali",
    k: "bali",
    b: [
      [979, 581, 1120, 611],
      [190, 616, 809, 645],
    ],
    t0: wt("n08", "first", 0.2) - 0.1,
    t1: wt("n08", "bali", 0.4, true) + 0.1,
  },
  {
    id: "laws",
    k: "laws",
    b: [
      [803, 922, 1010, 951],
      [80, 957, 622, 986],
    ],
    t0: wt("n09", "this", 0.4) - 0.2,
    t1: wt("n09", "laws", 0.5, true) + 0.1,
  },
  {
    id: "berm",
    k: "berm",
    b: [
      [799, 1266, 1010, 1295],
      [80, 1300, 1011, 1330],
    ],
    t0: wt("n12", "did", 0.45) - 0.1,
    t1: E.n12,
  },
  {
    id: "gab",
    k: "gabra",
    b: [
      [914, 1198, 1120, 1227],
      [190, 1232, 895, 1262],
    ],
    t0: wt("n14", "began", 0.7) - 0.1,
    t1: wt("n14", "killing", 0.85, true) + 0.1,
  },
  {
    id: "mas",
    k: "master",
    b: [
      [597, 820, 1120, 849],
      [190, 854, 415, 884],
    ],
    t0: wt("n15", "destroying", 0.8) - 0.1,
    t1: E.n15,
  },
  {
    id: "haz",
    k: "master",
    b: [
      [490, 1576, 1120, 1605],
      [190, 1611, 887, 1640],
    ],
    t0: wt("n16", "marched", 0.4) - 0.1,
    t1: E.n16,
  },
  {
    id: "jug",
    k: "jugol",
    b: [
      [729, 544, 1010, 573],
      [80, 578, 688, 608],
    ],
    t0: wt("n17", "from", 0.4) - 0.1,
    t1: wt("n17", "jugal", 0.8, true) + 0.1,
  },
  {
    id: "fas",
    k: "fasil",
    b: [
      [529, 785, 1120, 815],
      [190, 820, 1055, 849],
    ],
    t0: wt("n18", "marks", 0.7) - 0.4,
    t1: E.n18,
  },
  {
    id: "har",
    k: "harar",
    b: [
      [863, 1094, 1010, 1123],
      [80, 1128, 589, 1158],
    ],
    t0: wt("n19", "1568", 0.45) - 0.1,
    t1: wt("n19", "treaty", 0.75, true) + 0.1,
  },
  {
    id: "rob",
    k: "roob",
    b: [
      [532, 854, 1010, 883],
      [80, 888, 308, 918],
    ],
    t0: wt("n20", "confederacies", 0.6) - 0.1,
    t1: E.n20,
  },
  {
    id: "ext",
    k: "exterm",
    b: [
      [320, 544, 1011, 573],
      [80, 578, 560, 608],
    ],
    t0: wt("n21", "near", 0.6) - 0.1,
    t1: E.n21,
  },
  {
    id: "sus",
    k: "susen",
    b: [[467, 647, 936, 677]],
    t0: wt("n23", "around", 0.75),
    t1: E.n23,
  },
  {
    id: "mul",
    k: "mulataa",
    b: [
      [289, 1145, 930, 1174],
      [160, 1179, 535, 1209],
    ],
    t0: wt("n24", "struck", 0.3) - 0.2,
    t1: wt("n24", "once", 0.6, true) + 0.1,
  },
  {
    id: "cov",
    k: "treaty",
    b: [
      [182, 1303, 1010, 1332],
      [80, 1337, 310, 1366],
    ],
    t0: wtn("n25", "two", 1, 0.6) - 0.1,
    t1: E.n25,
  },
  {
    id: "caf",
    k: "caffee",
    b: [
      [485, 1367, 1120, 1396],
      [190, 1401, 405, 1430],
    ],
    t0: wt("n26", "held", 0.3) - 0.2,
    t1: wt("n26", "jam", 0.5, true) + 0.1,
  },
  {
    id: "nag",
    k: "nagarit",
    b: [
      [367, 1398, 1010, 1427],
      [80, 1432, 144, 1462],
    ],
    t0: wt("n27", "not", 0.75) - 0.1,
    t1: E.n27,
  },
  {
    id: "abs",
    k: "title",
    b: [
      [306, 1184, 1471, 1210],
      [100, 1225, 598, 1251],
    ],
    t0: wt("n29", "war", 0.3) - 0.1,
    t1: wt("n29", "land", 0.6, true) + 0.1,
  },
  {
    id: "has",
    k: "reclaim",
    b: [
      [226, 1576, 1119, 1605],
      [190, 1611, 856, 1640],
    ],
    t0: wt("n30", "return", 0.45) - 0.1,
    t1: E.n30,
  },
  {
    id: "fat",
    k: "reclaim",
    b: [
      [866, 545, 1120, 574],
      [190, 579, 542, 609],
    ],
    t0: wt("n31", "father", 0.3) - 0.2,
    t1: wt("n31", "sudan", 0.5, true) + 0.1,
  },
];
const PA = Object.fromEntries(PAS.map((p) => [p.id, p]));
const QC = (pa) => {
  const b = pa.b;
  return [
    (Math.min(...b.map((q) => q[0])) + Math.max(...b.map((q) => q[2]))) / 2,
    (b[0][1] + b[b.length - 1][3]) / 2,
  ];
};
const PW = (pa) => hw(pa.k, QC(pa)); // the passage's centre on the table
function litP(pa, t) {
  // progress of each line, as one sweep across all of them
  const ws = pa.b.map((q) => q[2] - q[0]),
    tot = ws.reduce((a, b) => a + b, 0),
    u = seg(t, pa.t0, pa.t1),
    f = (eio(u) * 0.15 + u * 0.85) * tot;
  let acc = 0;
  return ws.map((w) => {
    const v = clamp((f - acc) / w, 0, 1);
    acc += w;
    return v;
  });
}

// figure coordinates (texture px), read off the scans
// Figure 5, the cycle of the Gadaas of the 16th century (p. 301): the ten class boxes
const F5 = {
  malbaa: [597, 1023, 722, 1088],
  muudanaa: [737, 1083, 889, 1146],
  kiilolee: [827, 1192, 951, 1255],
  biifolee: [844, 1331, 968, 1395],
  michillee: [766, 1457, 902, 1519],
  harmuufaa: [568, 1510, 751, 1572],
  roobalee: [396, 1453, 548, 1516],
  birmajii: [357, 1329, 481, 1392],
  mulataa: [355, 1191, 503, 1255],
  duuloo: [440, 1079, 564, 1142],
};
const F5K = Object.keys(F5);
// Figure 6, the general direction of expansion (p. 323): the three powers as the author draws them
const F6 = {
  aby: { c: [567, 600], r: [100, 158] },
  adal: { c: [755, 645], r: [185, 72] },
  oro: { c: [617, 800], r: [112, 165] },
};

// ---------------- the calendar: twelve classes, 1522-1618 ----------------
const CLASSES = [
  ["Malbaa", 1522],
  ["Muudanaa", 1530],
  ["Kiilolee", 1538],
  ["Biifolee", 1546],
  ["Michillee", 1554],
  ["Harmuufaa", 1562],
  ["Roobalee", 1570],
  ["Birmajii", 1578],
  ["Mul'ataa", 1586],
  ["Duuloo", 1594],
  ["Malbaa II", 1602],
  ["Muudanaa II", 1610],
];
// when each class becomes the one in the voice
const CLT = [
  T.n08 + 0.2,
  T.n09 + 0.2,
  T.n11 + 0.2,
  T.n14 + 0.2,
  T.n15 + 0.2,
  wt("n18", "harmufa", 0.15) - 0.1,
  T.n20 + 0.2,
  T.n23 + 0.2,
  T.n24 + 0.2,
  T.n26 + 0.2,
  wt("n26", "then", 0.6) - 0.1,
  wt("n27", "1611", 0.45) - 0.1,
];
const CL_DONE = wt("n28", "12th", 0.45) - 0.1;
const CELLS = Array.from({ length: 12 }, (_, i) => wt("n05", "twelve", 0.8) + 0.1 + i * 0.09);
const RIB = { t0: T.n05 + 0.4, t1: E.n28 + 1.2 };
const curClass = (t) => CLT.filter((x) => t >= x).length - 1;

// ---------------- the section tracker ----------------
const SECT = [
  { t0: T.n05 - 0.2, t1: E.n07 + 1.4, no: "1", txt: "The rhythm" },
  { t0: T.n08 - 0.6, t1: E.n17 + 1.6, no: "2", txt: "The fathers · 1522–1562" },
  { t0: T.n18 - 0.6, t1: E.n25 + 1.6, no: "3", txt: "The sons · 1562–1602" },
  { t0: T.n26 - 0.6, t1: E.n28 + 1.6, no: "4", txt: "Into the 1600s" },
  { t0: T.n29 - 0.6, t1: E.n32 + 1.0, no: "5", txt: "Liberation, or expansion?" },
];

// ---------------- beat times ----------------
const NAMES = ["malba", "mudana", "kilole", "bifole", "michile"].map((w, i) =>
  wt("n03", w, 0.22 + 0.07 * i),
);
const GEN = [wtn("n07", "fathers", 0, 0.7) - 0.1, wtn("n07", "sons", 1, 0.88) - 0.1];
const POW = [wt("n11", "both", 0.6), wt("n11", "both", 0.6) + 0.5];
const FRONTS = wt("n20", "opened", 0.7) - 0.2;
const DIRS = [0, 1, 2].map((i) => wt("n24", "three", 0.5) + 0.2 + i * 0.45);
const ADDS = [wt("n25", "copied", 0.35) - 0.3, wtn("n25", "two", 1, 0.6) - 0.3];
const CAUSE = [
  wt("n32", "vacuum", 0.2) - 0.2,
  wt("n32", "drought", 0.38) - 0.2,
  wt("n32", "rhythm", 0.5) - 0.3,
];
const SYS = wt("n32", "not", 0.85) - 0.1;
const LAW2 = [wtn("n09", "every", 0, 0.6) - 0.1, wtn("n09", "every", 1, 0.8) - 0.1];
const MICH = [
  wt("n15", "law", 0.3) - 0.3,
  wt("n15", "horses", 0.4) - 0.1,
  wt("n15", "stayed", 0.6) - 0.2,
];

// ---------------- camera ----------------
const LR = 330,
  MAG = 2.5; // loupe radius (world) and its magnification
const left = (p, z, px = 300) => [p[0] + px / z, p[1]]; // put p left of centre, to leave room for a card
const P_ = Object.fromEntries(PAS.map((p) => [p.id, PW(p)]));
const F5_C = hw("fig5", [662, 1300]),
  F6_C = hw("fig6", [640, 720]),
  OPEN_C = hw("open", [650, 700]);
const TABLE_C = [3625, 3180];
const D = {
  berm: { drop: wt("n12", "did", 0.45) - 1.5, lift: E.n13 + 0.6 },
  ext: { drop: wt("n21", "near", 0.6) - 1.4, lift: E.n22 + 0.6 },
  nag: { drop: wt("n27", "not", 0.75) - 1.6, lift: E.n27 + 1.0 },
  has: { drop: wt("n30", "return", 0.45) - 1.5, lift: E.n30 + 0.9 },
};
for (const d of Object.values(D)) {
  d.dive = d.drop + 0.45;
  d.full = d.dive + 1.35;
  d.rise = d.lift - 1.0;
}
const diveKeys = (d, p, rot0, away) => [
  [d.drop - 0.05, add2(p, [70, 60]), 0.52, rot0],
  [d.dive, p, 0.55, rot0 + 0.4],
  [d.full, p, 3.7, rot0 + 0.4],
  [d.rise, p, 3.7, rot0 + 0.4],
  [d.lift, add2(p, away), 0.5, rot0 - 0.2],
];
// read a passage: arrive, then drift a little until the line ends
const read = (t0, t1, p, z, r, px = 300) => [
  [t0, left(p, z, px), z, r],
  [t1, add2(left(p, z * 1.03, px), [10, 8]), z * 1.03, r],
];
const CAM = [
  // t, centre, zoom, rotation (deg)
  [0.0, hw("buttaa", [600, 820]), 0.34, -1.6],
  [T.n01 + 1.4, left(hw("buttaa", [600, 760]), 0.6, 300), 0.6, -1.6],
  ...read(T.n02 + 0.8, E.n02 + 0.2, P_.rhy, 0.92, -1.6),
  ...read(T.n03 + 1.0, E.n03 + 0.2, F5_C, 0.95, 1.6, 320),
  // the author's chapter, then the title
  [T.n04 + 1.6, OPEN_C, 0.62, -1.2],
  [E.n04 + 0.2, add2(OPEN_C, [10, 40]), 0.65, -1.2],
  [T.n05 - 0.4, add2(OPEN_C, [-900, 0]), 0.4, -0.6],
  // 1. the rhythm
  ...read(T.n05 + 1.4, E.n05 + 0.2, P_.twl, 0.9, -1.6),
  ...read(T.n06 + 1.4, E.n06 + 0.2, P_.dec, 0.9, 1.4),
  ...read(T.n07 + 1.4, E.n07 + 0.3, F5_C, 0.9, 1.6, 320),
  // 2. the fathers
  ...read(T.n08 + 1.4, E.n08 + 0.2, P_.bali, 0.9, -1.5),
  [T.n09 + 1.4, left(P_.laws, 0.9, 300), 0.9, 1.2],
  [E.n10 + 0.2, add2(left(P_.laws, 0.94, 300), [10, 20]), 0.94, 1.2],
  ...read(T.n11 + 1.4, E.n11 + 0.2, F6_C, 0.85, -1.4, 320),
  [T.n12 + 1.0, left(hw("berm", [600, 1150]), 0.6, 300), 0.6, 1.5],
  ...diveKeys(D.berm, P_.berm, 1.5, [300, 200]),
  ...read(T.n14 + 1.4, E.n14 + 0.2, P_.gab, 0.9, -1.2),
  [T.n15 + 1.2, left(hw("master", [600, 880]), 0.72, 300), 0.72, 1.6],
  [E.n15 + 0.2, add2(left(P_.mas, 0.9, 300), [10, 0]), 0.9, 1.6],
  ...read(T.n16 + 1.2, E.n16 + 0.2, P_.haz, 0.88, 1.6),
  ...read(T.n17 + 1.2, E.n17 + 0.2, P_.jug, 0.9, -1.0),
  // 3. the sons
  ...read(T.n18 + 1.6, E.n18 + 0.2, P_.fas, 0.88, 1.3),
  ...read(T.n19 + 1.6, E.n19 + 0.2, P_.har, 0.9, -1.5),
  ...read(T.n20 + 1.4, E.n20 + 0.2, P_.rob, 0.9, 1.2),
  [T.n21 + 1.0, left(hw("exterm", [600, 760]), 0.62, 300), 0.62, -1.2],
  ...diveKeys(D.ext, P_.ext, -1.2, [300, 220]),
  ...read(T.n23 + 1.4, E.n23 + 0.2, P_.sus, 0.9, 1.4),
  ...read(T.n24 + 1.4, E.n24 + 0.2, P_.mul, 0.9, -1.6),
  ...read(T.n25 + 1.4, E.n25 + 0.2, P_.cov, 0.9, 1.1),
  // 4. into the 1600s
  ...read(T.n26 + 1.6, E.n26 + 0.2, P_.caf, 0.9, -1.4),
  [T.n27 + 1.2, left(hw("nagarit", [600, 1250]), 0.6, 300), 0.6, 1.5],
  ...diveKeys(D.nag, P_.nag, 1.5, [-200, -300]),
  [T.n28 + 1.0, hw("nagarit", [640, 900]), 0.45, 1.3],
  [E.n28 + 0.4, hw("nagarit", [660, 880]), 0.46, 1.2],
  // 5. liberation, or expansion?
  ...read(T.n29 + 1.6, E.n29 + 0.2, P_.abs, 0.8, -1.2, 330),
  [T.n30 + 1.0, left(hw("reclaim", [600, 1400]), 0.6, 300), 0.6, 1.3],
  ...diveKeys(D.has, P_.has, 1.3, [200, -500]),
  ...read(T.n31 + 1.4, E.n31 + 0.2, P_.fat, 0.9, 1.3),
  [T.n32 + 1.4, [2900, 6380], 0.31, 0.2],
  [E.n32 + 0.2, [2940, 6370], 0.32, 0.2],
  // the whole table
  [T.n33 + 0.8, TABLE_C, 0.125, 0],
  [DUR, add2(TABLE_C, [50, 0]), 0.12, 0],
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
function dive(lw, d, pa) {
  const s0 = camAt(d.drop).z * MAG,
    s1 = camAt(d.lift).z * MAG;
  return {
    lw,
    pa,
    ...d,
    S: track([
      [d.drop, s0],
      [d.dive, 1.4],
      [d.full, 1.14],
      [d.rise, 1.26],
      [d.lift, s1],
    ]),
    C: track2([
      [d.drop, lw],
      [d.full, add2(lw, [0, -10])],
      [d.rise, lw],
      [d.lift, lw],
    ]),
  };
}
const DIVES = [
  dive(P_.berm, D.berm, PA.berm),
  dive(P_.ext, D.ext, PA.ext),
  dive(P_.nag, D.nag, PA.nag),
  dive(P_.has, D.has, PA.has),
];
// how long each passage stays lit (and its page dimmed)
PAS.forEach((pa) => {
  const dv = DIVES.find((d) => d.pa === pa);
  pa.end = dv ? dv.rise : pa.t1 + 1.6;
});
PA.rhy.end = E.n02 + 0.4;
PA.twl.end = E.n05 + 0.5;
PA.dec.end = E.n06 + 0.4;
PA.bali.end = E.n08 + 0.4;
PA.laws.end = E.n10 + 0.4;
PA.gab.end = E.n14 + 0.4;
PA.mas.end = E.n15 + 0.3;
PA.haz.end = E.n16 + 0.4;
PA.jug.end = E.n17 + 0.5;
PA.fas.end = E.n18 + 0.5;
PA.har.end = E.n19 + 0.5;
PA.sus.end = E.n23 + 0.5;
PA.mul.end = E.n24 + 0.5;
PA.cov.end = E.n25 + 0.5;
PA.caf.end = E.n26 + 0.5;
PA.abs.end = E.n29 + 0.5;
PA.fat.end = E.n31 + 0.5;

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
const OFF = E.n34 + 0.9;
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
for (const id of [
  "n02",
  "n03",
  "n04",
  "n06",
  "n07",
  "n08",
  "n09",
  "n11",
  "n12",
  "n14",
  "n15",
  "n16",
  "n17",
  "n18",
  "n19",
  "n20",
  "n21",
  "n23",
  "n24",
  "n25",
  "n26",
  "n27",
  "n28",
  "n29",
  "n30",
  "n31",
  "n32",
])
  EV.push({ t: T[id] + 0.3, type: "sweep" });
EV.push({ t: T.n05 - 0.3, type: "sweep" }, { t: T.n33 + 0.2, type: "sweep" });
for (const pa of PAS) EV.push({ t: pa.t0, type: "lit" }, { t: pa.t1 - 0.15, type: "pen" });
for (const v of NAMES) EV.push({ t: v, type: "tick" });
for (const c of CELLS) EV.push({ t: c, type: "rtick" });
for (const c of CLT) EV.push({ t: c, type: "drum" });
EV.push({ t: CL_DONE, type: "drum" });
for (const g of GEN) EV.push({ t: g, type: "plate" });
for (const p of POW) EV.push({ t: p, type: "plate" });
EV.push({ t: FRONTS, type: "plate" });
for (const x of [...DIRS, ...ADDS, ...CAUSE, ...LAW2, ...MICH]) EV.push({ t: x, type: "tick" });
EV.push({ t: E.n04 + 0.3, type: "title" }, { t: T.n33 + 0.2, type: "index" });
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
vec3 tableBase(vec2 w){                                // the lit panel; x -3600..11000, y -2800..9400
  vec2 cd = (w - vec2(3700., 3300.)) / vec2(11100., 9300.);
  return vec3(0.968, 0.976, 0.986)*((1. - 0.12*dot(cd, cd)) + (vn(w*0.045) - 0.5)*0.010 + (vn(w*0.006) - 0.5)*0.012);
}
float edgeD(vec2 w){ vec2 lo = vec2(-3600., -2800.), hi = vec2(11000., 9400.); vec2 d = min(w - lo, hi - w); return min(d.x, d.y); }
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
// drawing in a page's own texture pixels: on the table, or inside the lens
function onItem(c, cam, k, fn) {
  const it = IT[k],
    o = w2s(it.c, cam),
    s = cam.z * it.k;
  c.save();
  c.translate(o[0], o[1]);
  c.rotate(cam.th + (it.r * Math.PI) / 180);
  c.scale(s, s);
  c.translate(-it.size[0] / 2, -it.size[1] / 2);
  fn(1 / s);
  c.restore();
}
function onItemLens(c, st, k, fn) {
  const it = IT[k],
    o = int2s(it.c, st),
    s = st.S * it.k;
  c.save();
  c.translate(o[0], o[1]);
  c.rotate(st.cam.th + (it.r * Math.PI) / 180);
  c.scale(s, s);
  c.translate(-it.size[0] / 2, -it.size[1] / 2);
  fn(1 / s);
  c.restore();
}
function box(c, x0, y0, x1, y1, lw, col = SIG, fill = null) {
  if (fill) {
    c.fillStyle = fill;
    c.fillRect(x0, y0, x1 - x0, y1 - y0);
  }
  c.strokeStyle = col;
  c.lineWidth = lw;
  c.beginPath();
  c.roundRect(x0, y0, x1 - x0, y1 - y0, 4 * lw);
  c.stroke();
}
const FILL = "rgba(46,75,255,0.10)";

// world-anchored item tags: number, short title, identifier
const DG = "zenodo.18436246";
const TAGS = [
  ["buttaa", 0.0, "01", "Demmeksa, Duula Galaa, p. 282", DG],
  ["fig5", T.n03, "02", "Duula Galaa, p. 301 · Figure 5", DG],
  ["open", T.n04 + 0.6, "03", "Duula Galaa, p. 277", DG],
  ["bokkuu", T.n06, "04", "Duula Galaa, p. 283", DG],
  ["bali", T.n08, "05", "Duula Galaa, p. 289", DG],
  ["laws", T.n09, "06", "Duula Galaa, p. 292", DG],
  ["fig6", T.n11, "07", "Duula Galaa, p. 323 · Figure 6", DG],
  ["berm", T.n12, "08", "Duula Galaa, p. 294 · Bermudez", DG],
  ["gabra", T.n14, "09", "Duula Galaa, p. 297", DG],
  ["master", T.n15, "10", "Duula Galaa, p. 299", DG],
  ["jugol", T.n17, "11", "Duula Galaa, p. 300", DG],
  ["fasil", T.n18, "12", "Duula Galaa, p. 319", DG],
  ["harar", T.n19, "13", "Duula Galaa, p. 320", DG],
  ["roob", T.n20, "14", "Duula Galaa, p. 322", DG],
  ["exterm", T.n21, "15", "Duula Galaa, p. 324", DG],
  ["susen", T.n23, "16", "Duula Galaa, p. 326", DG],
  ["mulataa", T.n24, "17", "Duula Galaa, p. 332", DG],
  ["treaty", T.n25, "18", "Duula Galaa, p. 338", DG],
  ["caffee", T.n26, "19", "Duula Galaa, p. 339", DG],
  ["nagarit", T.n27, "20", "Duula Galaa, p. 350", DG],
  ["title", T.n29, "21", "Duula Galaa, title record", "CC BY 4.0"],
  ["reclaim", T.n30, "22", "Duula Galaa, p. 281", DG],
];
function tableTags(c, t, st) {
  const cam = st.cam;
  for (const [k, t0, no, ti, id] of TAGS) {
    const it = IT[k],
      a =
        eo(seg(t, t0 + 0.4, t0 + 0.9)) *
        (1 - seg(t, T.n33 - 0.2, T.n33 + 0.3)) *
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
      w = tw + 60 + 76;
    wipe(c, x - 4, y - 4, w + 8, 72, k);
    plate(c, x, y, w, 64, 1.1);
    c.fillStyle = SIG;
    c.fillRect(x, y, 3, 64);
    text(c, `sec-${s.no}`, s.no, x + 28, y + 42, "500 26px PM", "#8fa0ff");
    text(c, `sec-${s.no}-t`, s.txt, x + 76, y + 42, "500 26px PS", WHITE);
    c.restore();
  }
}

// the calendar ribbon: twelve eight-year classes, 1522-1618, under the tracker
function ribbon(c, t) {
  const k = eo(seg(t, RIB.t0, RIB.t0 + 0.5)),
    out = seg(t, RIB.t1, RIB.t1 + 0.4);
  if (k <= 0 || out >= 1) return;
  const x = 56,
    y = 128,
    cw = 46,
    gap = 6,
    w = 12 * cw + 11 * gap + 56,
    h = 104;
  c.save();
  c.globalAlpha = 1 - out;
  wipe(c, x - 4, y - 4, w + 8, h + 8, k);
  plate(c, x, y, w, h, 1.1);
  c.fillStyle = SIG;
  c.fillRect(x, y, 3, h);
  const cur = curClass(t),
    done = t >= CL_DONE;
  for (let i = 0; i < 12; i++) {
    const a = eo(seg(t, CELLS[i], CELLS[i] + 0.25));
    if (a <= 0) continue;
    const cx = x + 28 + i * (cw + gap),
      cy = y + 22;
    c.save();
    c.globalAlpha *= a;
    const gen =
      t > GEN[0] && t < E.n07 + 0.8
        ? i < 5 && t < GEN[1]
          ? 1
          : i >= 5 && i < 10 && t >= GEN[1]
            ? 1
            : 0
        : 0;
    if (done || i < cur) c.fillStyle = "rgba(143,160,255,0.55)";
    else if (i === cur) c.fillStyle = SIG;
    else c.fillStyle = gen ? "rgba(46,75,255,0.75)" : "rgba(250,250,247,0.12)";
    c.fillRect(cx, cy, cw, 18);
    if (i === cur && !done) {
      c.strokeStyle = WHITE;
      c.lineWidth = 2;
      c.strokeRect(cx - 1, cy - 1, cw + 2, 20);
    }
    c.restore();
  }
  // the label: the class in the voice, or the frame of the whole
  let lab = "BUTTAA WARS · 1522–1618 · TWELVE CLASSES";
  if (t > GEN[0] && t < E.n07 + 0.8)
    lab = t < GEN[1] ? "THE FATHERS · 1522–1562" : "THE SONS · 1562–1602";
  else if (done) lab = "TWELVE CLASSES · 96 YEARS · 1522–1618";
  else if (cur >= 0) {
    const [n, y0] = CLASSES[cur];
    lab = `${String(cur + 1).padStart(2, "0")} · ${n.toUpperCase()} · ${y0}–${y0 + 8}`;
  }
  text(c, "rib-l", lab, x + 28, y + 80, "500 22px PM", "#c3ccff");
  c.restore();
}

// marks on the pages (world-anchored; hidden under the loupe)
function tableMarks(c, t, st) {
  const cam = st.cam;
  // Figure 5: the fathers named one by one; the two generations; then the class in the voice
  if (t > NAMES[0] - 0.2 && t < OFF)
    onItem(c, cam, "fig5", (px) => {
      const a = 1 - seg(t, T.n33 + 2, T.n33 + 3);
      c.globalAlpha = a;
      F5K.forEach((key, i) => {
        let k = 0,
          on = false;
        if (i < 5 && t < E.n03 + 0.8) {
          k = eo(seg(t, NAMES[i], NAMES[i] + 0.3));
          on = t < (NAMES[i + 1] ?? E.n03 + 0.3);
        } else if (t > GEN[0] && t < E.n07 + 0.8) {
          k = i < 5 ? eo(seg(t, GEN[0], GEN[0] + 0.4)) : eo(seg(t, GEN[1], GEN[1] + 0.4));
          on = i < 5 ? t < GEN[1] : true;
        } else if (t > CLT[0]) {
          const cur = curClass(t);
          k = cur === i || (i < cur && cur < 10) ? 1 : 0;
          on = cur === i;
        }
        if (k <= 0) return;
        const q = F5[key];
        c.save();
        c.globalAlpha *= k;
        box(c, q[0] - 6, q[1] - 6, q[2] + 6, q[3] + 6, (on ? 6 : 3) * px, SIG, on ? FILL : null);
        c.restore();
      });
    });
  // Figure 6: the Oromo between two powers
  {
    const ORO = wt("n11", "oromo", 0.5) - 0.1;
    const a = 1 - seg(t, E.n11 + 0.6, E.n11 + 1.2);
    if (t > ORO - 0.2 && a > 0)
      onItem(c, cam, "fig6", (px) => {
        c.globalAlpha = a;
        for (const [kk, ti] of [
          ["oro", ORO],
          ["aby", POW[0]],
          ["adal", POW[1]],
        ]) {
          const k = eo(seg(t, ti, ti + 0.5));
          if (k <= 0) continue;
          const e = F6[kk];
          c.save();
          c.beginPath();
          c.ellipse(
            e.c[0],
            e.c[1],
            e.r[0],
            e.r[1],
            0,
            -Math.PI / 2,
            -Math.PI / 2 + k * Math.PI * 2,
          );
          c.strokeStyle = SIG;
          c.lineWidth = (kk === "oro" ? 6 : 4) * px;
          c.stroke();
          if (kk === "oro") {
            c.globalAlpha *= 0.7 * k;
            c.fillStyle = "rgba(46,75,255,0.10)";
            c.fill();
          }
          c.restore();
        }
      });
  }
  // lit passages: a pen line under each line as the voice reaches it
  for (const pa of PAS) {
    if (DIVES.some((d) => d.pa === pa && t > d.drop - 0.4 && t < d.lift + 0.4)) continue;
    if (t < pa.t0 || t > pa.end + 0.8) continue;
    const ps = litP(pa, t),
      a = 1 - seg(t, pa.end, pa.end + 0.8);
    onItem(c, cam, pa.k, (px) => {
      c.globalAlpha = a;
      pa.b.forEach((q, i) => {
        if (ps[i] > 0) line(c, [q[0], q[3] + 6], [lerp(q[0], q[2], ps[i]), q[3] + 6], 3.5 * px);
      });
    });
  }
}

// a card whose rows appear one by one at their own times (screen right)
function listCard(c, t, o) {
  const k = eo(seg(t, o.t0, o.t0 + 0.5)),
    out = seg(t, o.t1, o.t1 + 0.4);
  if (k <= 0 || out >= 1) return;
  const rh = o.rh || 70,
    w = o.w || 750;
  const h = 92 + o.rows.length * rh + (o.foot ? 80 : 0) + 44;
  const x = o.x ?? 1120,
    y = o.y ?? 74;
  c.save();
  c.globalAlpha = 1 - out;
  wipe(c, x - 4, y - 4, w + 8, h + 8, k);
  plate(c, x, y, w, h, 1.1);
  c.fillStyle = SIG;
  c.fillRect(x, y, 3, h);
  text(c, `${o.id}-h`, o.head, x + 30, y + 52, "500 22px PM", "#a9b6ff");
  const cur = o.rows.filter((r) => t >= r[1]).length - 1;
  o.rows.forEach(([s, ti, sub], i) => {
    const a = eo(seg(t, ti, ti + 0.35));
    if (a <= 0) return;
    const yy = y + 92 + i * rh,
      on = o.hl !== false && i === cur && t < (o.hlEnd ?? o.t1);
    c.save();
    c.globalAlpha = (1 - out) * a * (on || o.hl === false ? 1 : 0.72);
    if (on) {
      c.fillStyle = "rgba(46,75,255,0.35)";
      c.fillRect(x + 12, yy - 4, w - 24, rh - 8);
      c.fillStyle = SIG;
      c.fillRect(x + 12, yy - 4, 5, rh - 8);
    }
    text(c, `${o.id}-${i}`, s, x + 36, yy + (sub ? 28 : 40), o.font || "500 28px PS", WHITE);
    if (sub) text(c, `${o.id}-s${i}`, sub, x + 36, yy + 56, "400 21px PS", DIMW);
    c.restore();
  });
  if (o.foot) {
    const e = eo(seg(t, o.foot[1], o.foot[1] + 0.4));
    if (e > 0) {
      c.save();
      c.globalAlpha = (1 - out) * e;
      const yy = y + 92 + o.rows.length * rh + 8;
      c.fillStyle = SIG;
      c.beginPath();
      c.roundRect(x + 30, yy, w - 60, 58, 3);
      c.fill();
      text(c, `${o.id}-f`, o.foot[0], x + 52, yy + 38, "500 25px PS", WHITE);
      c.restore();
    }
  }
  if (o.src) text(c, `${o.id}-src`, o.src, x + 30, y + h - 20, "400 18px PM", DIMW);
  c.restore();
}

// what the record shows, and where it comes from (the whole table)
const SRC = [
  ["Demmeksa, Duula Galaa (2018), in New Order in East Africa", "doi 10.5281/zenodo.18436246"],
  ["quoted there: Bahrey 1593 (tr. Getachew Haile 2002)", "Atsme Giyorgis (Tafla 1987)"],
  ["and: Bermudez · Hassen 1990 · Bokku 2011 · Delebo", "CC BY 4.0"],
];
function summary(c, t) {
  const t0 = T.n33 + 0.2;
  const k = eo(seg(t, t0, t0 + 0.6)),
    out = seg(t, OFF - 0.35, OFF);
  if (k <= 0 || out >= 1) return;
  const x = 470,
    y = 110,
    w = 980,
    h = 800;
  c.save();
  c.globalAlpha = 1 - out;
  wipe(c, x - 4, y - 4, w + 8, h + 8, k);
  plate(c, x, y, w, h, 1.15);
  c.fillStyle = SIG;
  c.fillRect(x, y, 4, h);
  text(c, "su-h", "PART 3 · WHAT THE RECORD SHOWS", x + 50, y + 66, "500 24px PM", "#a9b6ff");
  const ITEMS = [
    ["wars declared by an assembly", "wars"],
    ["on a fixed eight-year calendar", "calendar"],
    ["fought by classes with names", "classes"],
    ["an ordered army, not a horde", "ordered"],
    ["against two powers expanding too", "powers"],
  ];
  ITEMS.forEach(([s, w0], i) => {
    const ti = wt("n33", w0, 0.1 + 0.18 * i) - 0.1,
      a = eo(seg(t, ti, ti + 0.35));
    if (a <= 0) return;
    const yy = y + 140 + i * 64;
    c.save();
    c.globalAlpha = (1 - out) * a;
    c.strokeStyle = "#8fa0ff";
    c.lineWidth = 4;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(x + 52, yy - 12);
    c.lineTo(x + 64, yy);
    c.lineTo(x + 86, yy - 26);
    c.stroke();
    text(c, `su-${i}`, s, x + 110, yy, "600 38px SF", WHITE);
    c.restore();
  });
  const sy = y + 500;
  line(c, [x + 50, sy - 30], [x + w - 50, sy - 30], 1.5, "rgba(250,250,247,0.25)");
  SRC.forEach(([a1, a2], i) => {
    const a = eo(seg(t, t0 + 1.0 + i * 0.25, t0 + 1.4 + i * 0.25));
    c.save();
    c.globalAlpha = (1 - out) * a;
    text(c, `src-${i}`, a1, x + 50, sy + 14 + i * 42, "500 21px PS", WHITE);
    text(c, `srci-${i}`, a2, x + w - 50, sy + 14 + i * 42, "400 18px PM", DIMW, { align: "right" });
    c.restore();
  });
  const nx = eo(seg(t, T.n34 + 0.1, T.n34 + 0.5));
  if (nx > 0) {
    c.save();
    c.globalAlpha = (1 - out) * nx;
    c.fillStyle = SIG;
    c.beginPath();
    c.roundRect(x + 50, y + h - 96, 500, 58, 3);
    c.fill();
    text(c, "su-next", "NEXT · PART 4 · THE MYTHS", x + 74, y + h - 57, "500 26px PM", WHITE);
    c.restore();
  }
  c.restore();
}

// reading cards (screen right)
const CX = 1120,
  CW = 750;
const HC = "#a9b6ff";
const H_ = (s) => [s, 22, "500 22px PM", HC];
const BIG = (s, z = 44) => [s, z, `600 ${z}px SF`];
const MID = (s, z = 34) => [s, z, `500 ${z}px PS`];
const SUB = (s, z = 22) => [s, z, `400 ${z}px PS`, DIMW];
const CARDS = [
  [
    T.n01 + 1.0,
    E.n02 + 0.6,
    [
      H_("THE WITNESS"),
      BIG("Abba Bahrey, 1593"),
      SUB("a monk of the Christian kingdom"),
      SUB("his record: Amharic translation by Getachew Haile, 2002"),
    ],
    "Duula Galaa, pp. 282, 286",
    "wit",
  ],
  [
    T.n05 + 1.2,
    E.n05 + 0.6,
    [
      H_("THE BUTTAA WARS"),
      BIG("12 campaigns · 1522–1618"),
      SUB("one after each eight-year handover of power"),
    ],
    "Duula Galaa, p. 282, after Jalata 2005",
    "but",
  ],
  [
    T.n06 + 1.0,
    E.n06 + 0.6,
    [
      H_("WHO DECLARES WAR"),
      BIG("the assembly only"),
      SUB("the war leader carries the Abbaa Bokkuu's sceptre as proof"),
    ],
    "Duula Galaa, p. 283",
    "dec",
  ],
  [
    T.n07 + 1.0,
    E.n07 + 0.7,
    [
      H_("TWO GENERATIONS"),
      MID("the fathers · 1522–1562"),
      MID("the sons · 1562–1602"),
      SUB("a son governs forty years after his father"),
    ],
    "Duula Galaa, pp. 287, 301",
    "gen",
  ],
  [
    T.n08 + 1.0,
    E.n08 + 0.6,
    [
      H_("CLASS 1 · MALBAA · 1522–1530"),
      BIG("into Bali"),
      SUB("where was Bali? On the Awash, or near today's Bale:"),
      SUB("disputed"),
    ],
    "Duula Galaa, pp. 282, 289",
    "c1",
  ],
  [
    T.n11 + 1.0,
    E.n11 + 0.6,
    [
      H_("CLASS 3 · KIILOLEE · 1538–1546"),
      BIG("two fronts"),
      SUB("the Christian kingdom and Adal · lowland Dawwaro taken"),
    ],
    "Duula Galaa, pp. 293–294 · map p. 323",
    "c3",
  ],
  [
    D.berm.full + 0.3,
    D.berm.rise + 0.3,
    [
      H_("AN EYEWITNESS · BERMUDEZ, 1540s"),
      BIG("“advanced collected in bodies"),
      BIG("like squadrons”"),
      SUB("a Portuguese commander on the Dawwaro frontier"),
    ],
    "Duula Galaa, p. 294, after Pankhurst 1997",
    "bm",
  ],
  [
    T.n14 + 1.0,
    E.n14 + 0.6,
    [
      H_("CLASS 4 · BIIFOLEE · 1546–1554"),
      BIG("Waj and Fatagar"),
      SUB("captives kept, not killed: “gabra”"),
    ],
    "Duula Galaa, pp. 295, 297",
    "c4",
  ],
  [
    T.n16 + 1.0,
    E.n16 + 0.6,
    [
      H_("HAZALO · 1559"),
      BIG("Adal's army destroyed"),
      SUB("on its march home from killing Emperor Galawdewos"),
    ],
    "Duula Galaa, pp. 299–300",
    "haz",
  ],
  [
    T.n17 + 1.0,
    E.n17 + 0.7,
    [
      H_("HARAR · 1559–1567"),
      BIG("the Jugol wall"),
      SUB("built against the Oromo · a World Heritage site today"),
    ],
    "Duula Galaa, p. 300, after Delebo",
    "jug",
  ],
  [
    T.n18 + 1.2,
    E.n18 + 0.6,
    [
      H_("CLASS 6 · HARMUUFAA · 1562–1570"),
      BIG("the sons take over"),
      SUB("Fasil, royal governor of Damot, killed"),
    ],
    "Duula Galaa, pp. 316, 319",
    "c6",
  ],
  [
    T.n19 + 1.0,
    E.n19 + 0.6,
    [
      H_("HARAR · 1568"),
      BIG("a peace treaty"),
      SUB("the emir and the Abbaa Gadaas · drought 1567–1570"),
    ],
    "Duula Galaa, p. 320, after Levine 1974",
    "tre",
  ],
  [
    T.n20 + 1.0,
    E.n20 + 0.6,
    [
      H_("CLASS 7 · ROOBALEE · 1570–1578"),
      BIG("several fronts at once"),
      SUB("directed from Odaa Nabee, near Addis Ababa"),
    ],
    "Duula Galaa, p. 322",
    "c7",
  ],
  [
    D.ext.full + 0.3,
    T.n22 + 0.2,
    [
      H_("THE KINGDOM STRIKES BACK"),
      MID("Emperor Sarsa Dengel · r. 1563–1597"),
      BIG("“exterminated”"),
      SUB("three Marawwaa branches, near Lake Tana, 1577–78"),
    ],
    "Duula Galaa, p. 324, after Tafla 1987",
    "ext",
  ],
  [
    T.n22 + 0.5,
    D.ext.rise + 0.3,
    [
      H_("BOTH WAYS"),
      BIG("victories and defeats", 40),
      SUB("on every side, in the same chronicles"),
    ],
    "Duula Galaa, pp. 321–325",
    "bw",
  ],
  [
    T.n23 + 1.0,
    E.n23 + 0.6,
    [
      H_("CLASS 8 · BIRMAJII · 1578–1586"),
      BIG("one slow mass"),
      SUB("c. 1580: the boy Susenyos is captured"),
    ],
    "Duula Galaa, pp. 325–326",
    "c8",
  ],
  [
    T.n26 + 1.0,
    E.n26 + 0.6,
    [
      H_("CLASS 10 · DUULOO · 1594–1602"),
      BIG("a Caffee in Gojjam"),
      SUB("then: slower, and divided"),
    ],
    "Duula Galaa, pp. 339, 347",
    "c10",
  ],
  [
    D.nag.full + 0.3,
    D.nag.rise + 0.3,
    [
      H_("1611 · SUSENYOS"),
      BIG("“not only as Luba"),
      BIG("but also as a king”"),
      SUB("adopted among the Oromo · emperor 1607–1632"),
    ],
    "Duula Galaa, p. 350, after Tafla 1987",
    "sus",
  ],
  [
    T.n28 + 0.6,
    E.n28 + 0.8,
    [H_("1522–1618"), BIG("twelve classes"), SUB("ninety-six years, eight at a time")],
    "Duula Galaa, pp. 287–352",
    "all",
  ],
  [
    T.n29 + 1.0,
    E.n29 + 0.7,
    [
      H_("THE AUTHOR'S THESIS"),
      BIG("Duula Galaa"),
      SUB("“restorative movements to reclaim dispossessed"),
      SUB("ancestral lands”"),
    ],
    "Duula Galaa, title record, abstract",
    "the",
  ],
  [
    D.has.full + 0.3,
    D.has.rise + 0.3,
    [
      H_("THE NARROW CLAIM · SUPPORTED"),
      MID("a return to land the Christian state took", 30),
      SUB("“at least in the south of what is today Shewa”"),
      SUB("Mohammed Hassen, 1990"),
    ],
    "Duula Galaa, p. 281",
    "nar",
  ],
  [
    T.n31 + 1.0,
    E.n31 + 0.7,
    [
      H_("THE WIDE CLAIM · CONTESTED"),
      MID("a Father Land from Tanzania to Sudan", 30),
      MID("descent from ancient Kush", 30),
      SUB("some sources, in the author's words, “await validation”"),
    ],
    "Duula Galaa, pp. 279, 281, 331",
    "wid",
  ],
];

function overlay(t, st) {
  const c = ov;
  TXT = [];
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, W, H);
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
  tableMarks(c, t, st);
  c.restore();
  lensMarks(c, t, st);
  for (const [t0, t1, rows, src, id] of CARDS) card(c, t, t0, t1, CX, 74, CW, rows, src, id);
  listCard(c, t, {
    id: "nm",
    t0: T.n03 + 0.6,
    t1: E.n03 + 0.6,
    head: "THE CLASSES BAHREY NAMED · THE FATHERS",
    rows: CLASSES.slice(0, 5).map(([n, y0], i) => [`${n} · ${y0}–${y0 + 8}`, NAMES[i]]),
    rh: 60,
    font: "500 30px PS",
    src: "Duula Galaa, p. 301 · Figure 5",
  });
  listCard(c, t, {
    id: "c2",
    t0: T.n09 + 1.0,
    t1: E.n10 + 0.7,
    head: "CLASS 2 · MUUDANAA · 1530–1538 · TWO LAWS",
    rows: [
      ["all the warrior grades must fight", LAW2[0]],
      ["every new class must free new land", LAW2[1]],
    ],
    rh: 70,
    foot: ["“the turning point”, in the author's reading", T.n10 + 0.3],
    src: "Duula Galaa, p. 292, after Bokku 2011",
  });
  listCard(c, t, {
    id: "c5",
    t0: T.n15 + 0.8,
    t1: E.n15 + 0.6,
    head: "CLASS 5 · MICHILLEE · 1554–1562",
    rows: [
      ["a new war law", MICH[0]],
      ["a cavalry", MICH[1]],
      ["they stay on the land they take", MICH[2]],
    ],
    rh: 66,
    src: "Duula Galaa, pp. 298–299, citing Bahrey",
  });
  listCard(c, t, {
    id: "c9",
    t0: T.n24 + 0.8,
    t1: E.n24 + 0.6,
    head: "CLASS 9 · MUL'ATAA · 1586 · THREE DIRECTIONS",
    rows: [
      ["Maccaa", DIRS[0], "from Gindabarat"],
      ["Tuulamaa", DIRS[1], "from Amonat and Walaqa"],
      ["Marawwaa and Wallo", DIRS[2], "from the Bashilo and Mille rivers"],
    ],
    rh: 80,
    foot: ["Bahrey's record ends: 1593", wt("n24", "record", 0.8) - 0.2],
    src: "Duula Galaa, p. 332, after Etefa 2012",
  });
  listCard(c, t, {
    id: "atg",
    t0: T.n25 + 0.8,
    t1: E.n25 + 0.6,
    head: "ATSME GIYORGIS ADDS",
    rows: [
      ["the kingdom copies Oromo shields, songs, decorations", ADDS[0]],
      ["a covenant of peace, except in Foollee", ADDS[1], "Foollee: the month of the handover"],
    ],
    rh: 84,
    font: "500 26px PS",
    src: "Duula Galaa, pp. 337–338, after Tafla 1987",
  });
  listCard(c, t, {
    id: "cau",
    t0: T.n32 + 0.8,
    t1: E.n32 + 0.6,
    head: "OTHER CAUSES HISTORIANS WEIGH",
    rows: [
      ["the vacuum after the Adal war", CAUSE[0]],
      ["drought and famine", CAUSE[1]],
      ["the eight-year rhythm itself", CAUSE[2]],
    ],
    rh: 64,
    hlEnd: SYS,
    foot: ["not chaos, but a system", SYS],
    src: "e.g. Hassen 1990; Pankhurst 1997",
  });
  titleCard(c, t);
  tracker(c, t);
  ribbon(c, t);
  summary(c, t);
  subtitles(c, t);
}

function lensMarks(c, t, st) {
  const dv = st.dive;
  if (!dv || st.full < 0.02) return;
  const pa = dv.pa;
  const ps = litP(pa, t);
  c.save();
  c.globalAlpha = st.full;
  onItemLens(c, st, pa.k, (px) => {
    pa.b.forEach((q, i) => {
      if (ps[i] > 0) line(c, [q[0], q[3] + 6], [lerp(q[0], q[2], ps[i]), q[3] + 6], 3.5 * px);
    });
  });
  c.restore();
}

// the title, once the author is on the table
function titleCard(c, t) {
  const t0 = E.n04 + 0.35,
    t1 = T.n05 + 0.4;
  const k = eo(seg(t, t0, t0 + 0.6)),
    out = seg(t, t1, t1 + 0.5);
  if (k <= 0 || out >= 1) return;
  const x = 440,
    y = 330,
    w = 1040,
    h = 330;
  c.save();
  c.globalAlpha = 1 - out;
  wipe(c, x - 4, y - 4, w + 8, h + 8, k);
  plate(c, x, y, w, h, 1.15);
  c.fillStyle = SIG;
  c.fillRect(x, y, 6, h);
  text(c, "ti0", "THE RECORD · PART 3", x + 70, y + 84, "500 28px PM", "#8fa0ff");
  text(c, "ti1", "The Campaigns", x + 66, y + 196, "600 112px SF", WHITE);
  text(c, "ti2", "Twelve wars, eight years apart: 1522–1618", x + 70, y + 268, "400 32px PS", DIMW);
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
  const dimT =
    0.4 * ss(seg(t, E.n04 + 0.2, E.n04 + 0.8)) * (1 - ss(seg(t, T.n05 + 0.3, T.n05 + 0.9)));
  const dimS = 0.32 * ss(seg(t, T.n33, T.n33 + 0.6)) * (1 - ss(seg(t, OFF - 0.3, OFF)));
  gl.uniform1f(U("uSceneDim"), dimT + dimS);
  const la = [],
    lb = [],
    lp = [],
    gw = [];
  const g = glowRecord(t);
  const Z4 = [0, 0, 0, 0];
  KEYS.forEach((k) => {
    // the passage on this page that is lit now, if any
    let pa = null;
    for (const q of PAS) if (q.k === k && t >= q.t0 - 1.0 && t <= q.end + 0.9) pa = q;
    if (pa) {
      const ps = litP(pa, t),
        dim = ss(seg(t, pa.t0 - 0.8, pa.t0 - 0.2)) * (1 - ss(seg(t, pa.end, pa.end + 0.8)));
      la.push(...pa.b[0]);
      lb.push(...(pa.b[1] || Z4));
      lp.push(t > pa.end + 0.8 ? 0 : ps[0], t > pa.end + 0.8 ? 0 : ps[1] || 0, dim);
    } else {
      la.push(...Z4);
      lb.push(...Z4);
      lp.push(0, 0, 0);
    }
    gw.push(g);
  });
  gl.uniform4fv(U("uLa"), la);
  gl.uniform4fv(U("uLb"), lb);
  gl.uniform3fv(U("uLp"), lp);
  gl.uniform1fv(U("uGlow"), gw);
}

// shared engine helpers this part does not draw with
void [lerp2, ring, dot];

let IMG = {};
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
