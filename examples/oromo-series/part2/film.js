// The Record, Part 2: The Law — Archive Light Table. render(t) for the whole film.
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
const PG = [1200, 1800];
const IT = {
  maxim: { c: [0, 0], r: -1.6, k: 1, size: PG, tex: "maxim.jpg" },
  title: { c: [1550, 60], r: 1.8, k: 0.72, size: [1654, 2339], tex: "title.jpg" },
  legesse: { c: [3050, -40], r: -1.2, k: 1, size: PG, tex: "legesse.jpg" },
  supreme: { c: [4500, 70], r: 1.4, k: 1, size: PG, tex: "supreme.jpg" },
  caffee: { c: [5950, 0], r: -1.5, k: 1, size: PG, tex: "caffee.jpg" },
  tumaa: { c: [5950, 2140], r: 1.8, k: 1, size: PG, tex: "tumaa.jpg" },
  fig35: { c: [4500, 2160], r: -1.0, k: 1, size: PG, tex: "fig35.jpg" },
  fig33: { c: [3050, 2120], r: 1.6, k: 1, size: PG, tex: "fig33.jpg" },
  term: { c: [1550, 2180], r: -1.8, k: 1, size: PG, tex: "term.jpg" },
  war: { c: [0, 2120], r: 1.2, k: 1, size: PG, tex: "war.jpg" },
  fig32: { c: [0, 4220], r: -1.4, k: 1, size: PG, tex: "fig32.jpg" },
  arsi: { c: [1550, 4180], r: 1.6, k: 1, size: PG, tex: "arsi.jpg" },
  fig31: { c: [3050, 4240], r: -1.2, k: 1, size: PG, tex: "fig31.jpg" },
  pan: { c: [4500, 4180], r: 1.0, k: 1, size: PG, tex: "pan.jpg" },
  limits: { c: [5950, 4230], r: -1.6, k: 1, size: PG, tex: "limits2.jpg" },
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

// quoted passages: word-accurate line boxes (texture px) from the PDFs' text layer (tools/quotebox.py),
// lit left to right as the voice reaches them; the rest of the page dims until `end`
const PAS = [
  {
    id: "max",
    k: "maxim",
    b: [
      [240, 891, 1079, 921],
      [180, 931, 507, 960],
    ],
    t0: T.n01 + 0.2,
    t1: E.n01 + 0.2,
  },
  {
    id: "rec",
    k: "maxim",
    b: [
      [180, 1326, 1080, 1356],
      [180, 1366, 1002, 1395],
    ],
    t0: wt("n03", "every", 0.4) - 0.1,
    t1: E.n03 - 0.2,
  },
  {
    id: "sup",
    k: "supreme",
    b: [
      [120, 993, 1020, 1022],
      [120, 1032, 234, 1062],
    ],
    t0: wt("n09", "one", 0.62) - 0.1,
    t1: E.n09 - 0.1,
  },
  {
    id: "caf",
    k: "caffee",
    b: [
      [874, 1398, 1000, 1426],
      [260, 1438, 780, 1466],
    ],
    t0: wt("n12", "but", 0.75) - 0.1,
    t1: E.n12 - 0.1,
  },
  {
    id: "obj",
    k: "tumaa",
    b: [
      [534, 1185, 1020, 1215],
      [120, 1225, 630, 1254],
    ],
    t0: wt("n14", "single", 0.12) - 0.2,
    t1: wt("n14", "word", 0.45, true) + 0.2,
  },
  {
    id: "whip",
    k: "fig35",
    b: [[514, 1489, 1080, 1518]],
    t0: wt("n15", "whip", 0.35) - 0.3,
    t1: wt("n15", "ground", 0.5, true) + 0.2,
  },
  {
    id: "atk",
    k: "fig35",
    b: [
      [372, 1252, 1080, 1281],
      [180, 1291, 566, 1321],
    ],
    t0: wt("n16", "kings", 0.6) - 0.1,
    t1: E.n16 - 0.1,
  },
  {
    id: "rare",
    k: "fig33",
    b: [
      [937, 1517, 1080, 1547],
      [180, 1557, 478, 1586],
    ],
    t0: wt("n18", "honest", 0.75) - 0.1,
    t1: E.n18,
  },
  {
    id: "term",
    k: "term",
    b: [
      [978, 1163, 1080, 1192],
      [180, 1202, 584, 1232],
    ],
    t0: wt("n19", "morally", 0.6) - 0.1,
    t1: E.n19,
  },
  { id: "war", k: "war", b: [[229, 394, 808, 424]], t0: wt("n21", "as", 0.72) + 1.5, t1: E.n21 },
  {
    id: "arsi",
    k: "arsi",
    b: [
      [120, 869, 1020, 899],
      [120, 909, 581, 938],
    ],
    t0: wt("n26", "20", 0.3) - 0.1,
    t1: E.n26,
  },
  {
    id: "pan",
    k: "pan",
    b: [
      [257, 1104, 1020, 1133],
      [120, 1144, 416, 1173],
    ],
    t0: wt("n28", "assembly", 0.3) - 0.6,
    t1: wt("n28", "centuries", 0.45, true),
  },
  {
    id: "ref",
    k: "limits",
    b: [
      [287, 750, 1020, 780],
      [120, 790, 631, 819],
    ],
    t0: wt("n31", "reform", 0.5) - 0.3,
    t1: E.n31,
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
// Legesse's eighteen principles, as listed on p. 93: item n's line box
const LIST = { top: 394, bot: 1077, x0: 270, x1: 960 };
const ITEM = {
  1: [280, 394, 764, 423],
  3: [280, 497, 949, 527],
  5: [280, 566, 858, 596],
  8: [280, 669, 773, 699],
  15: [280, 944, 781, 974],
  17: [280, 1013, 861, 1043],
  18: [280, 1048, 879, 1077],
};
// Figure 3.3, structure of the Oromo polity (p. 147)
const F33 = {
  caffee: [673, 232, 810, 322],
  gga: [532, 358, 725, 450],
  qa: [762, 358, 953, 450],
  council: [542, 484, 715, 575],
  qaalluu: [790, 484, 926, 575],
  gov: [518, 610, 738, 702],
  exe: [385, 736, 522, 828],
  leg: [559, 736, 697, 828],
  jud: [734, 736, 871, 828],
  ag: [385, 863, 522, 955],
  al: [559, 863, 697, 955],
  se: [734, 863, 871, 955],
  duula: [910, 736, 1045, 828],
};
// Figure 3.2, the pyramid of assemblies (p. 140): bands from the top; half-width grows down the page
const PYR = {
  cx: 552,
  apex: 460,
  slope: 0.56,
  bands: [
    [460, 615],
    [615, 757],
    [757, 905],
    [905, 1053],
    [1053, 1200],
  ],
};
// Figure 3.1, higher assemblies (p. 139)
const F31 = {
  nation: [222, 438, 1035, 598],
  boor: [222, 605, 625, 762],
  baar: [631, 605, 1035, 762],
  reg: Array.from({ length: 8 }, (_, i) => [222 + i * 101.7, 778, 222 + i * 101.7 + 98, 934]),
};

// ---------------- the section tracker ----------------
const SECT = [
  { t0: T.n05 - 0.2, t1: E.n08 + 1.4, no: "1", txt: "An unwritten constitution" },
  { t0: T.n09 - 0.6, t1: E.n10 + 1.6, no: "2", txt: "Above everyone" },
  { t0: T.n11 - 0.6, t1: E.n16 + 1.6, no: "3", txt: "The assembly" },
  { t0: T.n17 - 0.6, t1: E.n19 + 1.6, no: "4", txt: "Accountability" },
  { t0: T.n20 - 0.6, t1: E.n24 + 1.6, no: "5", txt: "Separated powers" },
  { t0: T.n25 - 0.6, t1: E.n28 + 1.6, no: "6", txt: "A nation of assemblies" },
  { t0: T.n29 - 0.6, t1: E.n31 + 1.0, no: "7", txt: "The author's own limits" },
];

// ---------------- beat times ----------------
const VERD = [
  wt("n18", "praise", 0.12),
  wt("n18", "reprimand", 0.25),
  wt("n18", "remove", 0.38),
  wt("n18", "dismiss", 0.5),
];
const BR = [wt("n22", "executive", 0.3), wt("n22", "makes", 0.5), wt("n22", "keeps", 0.78)];
const PYT = [
  ["village", 0],
  ["sub", 0],
  ["district", 1],
  ["clan", 0],
  ["polity", 0],
].map(([w, n], i) => wtn("n25", w, n, 0.35 + 0.13 * i)); // bottom band first
const F31T = [
  T.n27 + 0.3,
  wt("n27", "regions", 0.25),
  wt("n27", "have", 0.55),
  wt("n27", "nation", 0.92),
];
const LIMT = [
  T.n29 + 0.4,
  T.n30 + 0.2,
  wt("n30", "leaders", 0.35) - 0.2,
  wt("n30", "children", 0.72) - 0.2,
  T.n31 + 0.3,
];

// ---------------- camera ----------------
const LR = 330,
  MAG = 2.5; // loupe radius (world) and its magnification
const left = (p, z, px = 300) => [p[0] + px / z, p[1]]; // put p left of centre, to leave room for a card
const PMX = PW(PA.max),
  PRC = PW(PA.rec),
  PSU = PW(PA.sup),
  PCA = PW(PA.caf),
  POB = PW(PA.obj),
  PWH = PW(PA.whip),
  PAT = PW(PA.atk),
  PRA = PW(PA.rare),
  PTE = PW(PA.term),
  PWA = PW(PA.war),
  PAR = PW(PA.arsi),
  PPA = PW(PA.pan),
  PRE = PW(PA.ref);
const LIST_C = hw("legesse", [610, 740]),
  F33_C = hw("fig33", [640, 600]),
  F32_C = hw("fig32", [552, 860]),
  F31_C = hw("fig31", [630, 690]),
  TITLE_C = hw("title", [827, 760]);
const TABLE_C = [2975, 2115];
const D = {
  sup: { drop: wt("n09", "one", 0.62) - 1.5, lift: E.n09 + 1.0 },
  obj: { drop: wt("n14", "single", 0.12) - 1.2, lift: E.n14 + 0.9 },
  war: { drop: T.n21 + 0.4, lift: E.n21 + 1.0 },
  pan: { drop: T.n28 + 0.3, lift: E.n28 + 1.0 },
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
const CAM = [
  // t, centre, zoom, rotation (deg)
  [0.0, hw("maxim", [600, 860]), 0.34, -1.6],
  [T.n01 + 1.4, left(PMX, 0.95, 280), 0.95, -1.4],
  [E.n02 + 0.2, add2(left(PMX, 0.98, 280), [10, 0]), 0.98, -1.4],
  [T.n03 + 1.2, left(PRC, 0.95, 280), 0.95, -1.4],
  [E.n03 + 0.2, add2(left(PRC, 0.98, 280), [10, 10]), 0.98, -1.4],
  // the author's chapter, then the title
  [T.n04 + 1.8, TITLE_C, 0.6, 1.4],
  [E.n04 + 0.2, add2(TITLE_C, [10, 40]), 0.63, 1.6],
  [T.n05 - 0.4, add2(TITLE_C, [-700, 0]), 0.42, 0.6],
  // 1. an unwritten constitution
  [T.n05 + 1.4, left(hw("maxim", [640, 1050]), 0.62, 280), 0.62, -1.2],
  [E.n06 + 0.2, add2(left(hw("maxim", [640, 1050]), 0.64, 280), [10, 20]), 0.64, -1.2],
  [T.n07 + 1.4, left(LIST_C, 0.8, 300), 0.8, -1.2],
  [E.n08 + 0.3, add2(left(LIST_C, 0.83, 300), [10, 10]), 0.83, -1.2],
  // 2. above everyone
  [T.n09 + 1.0, hw("supreme", [600, 900]), 0.5, 1.4],
  ...diveKeys(D.sup, PSU, 1.4, [300, -200]),
  [T.n10 + 1.6, left(hw("caffee", [600, 600]), 0.62, 300), 0.62, -1.5],
  [E.n10 + 0.2, add2(left(hw("caffee", [600, 600]), 0.64, 300), [10, 10]), 0.64, -1.5],
  // 3. the assembly
  [T.n11 + 1.2, left(PCA, 0.7, 300), 0.7, -1.5],
  [E.n12 + 0.2, add2(left(PCA, 0.74, 300), [10, 10]), 0.74, -1.5],
  [T.n13 + 1.5, left(hw("tumaa", [600, 900]), 0.55, 300), 0.55, 1.8],
  [D.obj.drop - 0.4, left(hw("tumaa", [600, 1000]), 0.56, 300), 0.56, 1.8],
  ...diveKeys(D.obj, POB, 1.8, [260, 260]),
  [T.n15 + 1.0, left(PWH, 0.85, 300), 0.85, -1.0],
  [E.n15 + 0.2, add2(left(PWH, 0.88, 300), [10, 0]), 0.88, -1.0],
  [T.n16 + 1.0, left(PAT, 0.9, 300), 0.9, -1.0],
  [E.n16 + 0.2, add2(left(PAT, 0.93, 300), [10, 0]), 0.93, -1.0],
  // 4. accountability
  [T.n17 + 1.5, left(hw("fig33", [600, 1300]), 0.62, 300), 0.62, 1.6],
  [T.n18 + 0.4, left(hw("fig33", [600, 1380]), 0.66, 300), 0.66, 1.6],
  [E.n18 + 0.2, add2(left(PRA, 0.9, 300), [10, 0]), 0.9, 1.6],
  [T.n19 + 1.2, left(PTE, 0.9, 300), 0.9, -1.8],
  [E.n19 + 0.2, add2(left(PTE, 0.93, 300), [10, 0]), 0.93, -1.8],
  // 5. separated powers
  [T.n20 + 1.4, hw("war", [600, 700]), 0.55, 1.2],
  ...diveKeys(D.war, PWA, 1.2, [400, 200]),
  [T.n22 + 1.6, left(F33_C, 0.95, 300), 0.95, 1.6],
  [E.n23 + 0.2, add2(left(F33_C, 0.98, 300), [10, 10]), 0.98, 1.6],
  [T.n24 + 1.6, left(LIST_C, 0.8, 300), 0.8, -1.2],
  [E.n24 + 0.3, add2(left(LIST_C, 0.83, 300), [10, 30]), 0.83, -1.2],
  // 6. a nation of assemblies
  [T.n25 + 1.6, left(F32_C, 0.85, 300), 0.85, -1.4],
  [E.n25 + 0.3, add2(left(F32_C, 0.88, 300), [0, 10]), 0.88, -1.4],
  [T.n26 + 1.0, left(PAR, 0.95, 300), 0.95, 1.6],
  [E.n26 + 0.2, add2(left(PAR, 0.98, 300), [10, 0]), 0.98, 1.6],
  [T.n27 + 1.2, left(F31_C, 0.9, 300), 0.9, -1.2],
  [E.n27 + 0.3, add2(left(F31_C, 0.93, 300), [10, 0]), 0.93, -1.2],
  ...diveKeys(D.pan, PPA, 1.0, [300, -200]),
  // 7. the author's own limits
  [T.n29 + 1.6, left(hw("limits", [600, 700]), 0.62, 330), 0.62, -1.6],
  [T.n31 + 0.4, left(PRE, 0.85, 330), 0.85, -1.6],
  [E.n31 + 0.2, add2(left(PRE, 0.88, 330), [10, 0]), 0.88, -1.6],
  // the whole table
  [T.n32 + 1.6, TABLE_C, 0.165, 0],
  [DUR, add2(TABLE_C, [50, 0]), 0.16, 0],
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
  dive(PSU, D.sup, PA.sup),
  dive(POB, D.obj, PA.obj),
  dive(PWA, D.war, PA.war),
  dive(PPA, D.pan, PA.pan),
];
// how long each passage stays lit (and its page dimmed)
PAS.forEach((pa) => {
  const dv = DIVES.find((d) => d.pa === pa);
  pa.end = dv ? dv.rise : pa.t1 + 2.2;
});
PA.max.end = E.n02 + 0.4;
PA.rec.end = E.n03 + 0.4;
PA.caf.end = E.n12 + 0.6;
PA.whip.end = E.n15 + 0.2;
PA.atk.end = E.n16 + 0.6;
PA.rare.end = E.n18 + 0.6;
PA.term.end = E.n19 + 0.6;
PA.arsi.end = E.n26 + 0.6;
PA.ref.end = E.n31 + 0.6;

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
const OFF = E.n33 + 0.9;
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
  T.n03 + 0.3,
  T.n04 + 0.4,
  T.n05 - 0.3,
  T.n07 + 0.3,
  T.n09 + 0.3,
  T.n10 + 0.4,
  T.n11 + 0.3,
  T.n13 + 0.4,
  T.n15 + 0.2,
  T.n16 + 0.2,
  T.n17 + 0.4,
  T.n19 + 0.3,
  T.n20 + 0.4,
  T.n22 + 0.4,
  T.n24 + 0.4,
  T.n25 + 0.4,
  T.n26 + 0.2,
  T.n27 + 0.3,
  T.n29 + 0.4,
  T.n31 + 0.2,
  T.n32 + 0.3,
])
  EV.push({ t: k, type: "sweep" });
for (const pa of PAS) EV.push({ t: pa.t0, type: "lit" }, { t: pa.t1 - 0.15, type: "pen" });
for (const v of VERD) EV.push({ t: v, type: "tick" });
for (const b of BR) EV.push({ t: b, type: "plate" });
for (const p of PYT) EV.push({ t: p, type: "rtick" });
for (const f of F31T.slice(1)) EV.push({ t: f, type: "plate" });
for (const l of LIMT) EV.push({ t: l, type: "tick" });
EV.push({ t: wt("n15", "whip", 0.35) + 0.25, type: "whip" });
EV.push({ t: E.n04 + 0.3, type: "title" }, { t: T.n32 + 0.2, type: "index" });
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
vec3 tableBase(vec2 w){                                // the lit panel; x -3600..9600, y -2800..7000
  vec2 cd = (w - vec2(3000., 2100.)) / vec2(10000., 7500.);
  return vec3(0.968, 0.976, 0.986)*((1. - 0.12*dot(cd, cd)) + (vn(w*0.045) - 0.5)*0.010 + (vn(w*0.006) - 0.5)*0.012);
}
float edgeD(vec2 w){ vec2 lo = vec2(-3600., -2800.), hi = vec2(9600., 7000.); vec2 d = min(w - lo, hi - w); return min(d.x, d.y); }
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
const TAGS = [
  ["maxim", 0.0, "01", "Demmeksa, Gadaa Constitution, p. 91", "zenodo.18642900"],
  ["title", T.n04 + 0.6, "02", "Gadaa Constitution, title record", "CC BY 4.0"],
  ["legesse", T.n07, "03", "Constitution, p. 93 · Legesse's eighteen", "zenodo.18642900"],
  ["supreme", T.n09, "04", "Constitution, p. 94", "zenodo.18642900"],
  ["caffee", T.n10, "05", "Constitution, p. 97", "zenodo.18642900"],
  ["tumaa", T.n13, "06", "Demmeksa, Republican and Federal, p. 170", "zenodo.18643066"],
  ["fig35", T.n15, "07", "Republican and Federal, p. 171 · Figure 3.5", "zenodo.18643066"],
  ["fig33", T.n17, "08", "Republican and Federal, p. 147 · Figure 3.3", "zenodo.18643066"],
  ["term", T.n19, "09", "Constitution, p. 99", "zenodo.18642900"],
  ["war", T.n20, "10", "Constitution, p. 96", "zenodo.18642900"],
  ["fig32", T.n25, "11", "Republican and Federal, p. 140 · Figure 3.2", "zenodo.18643066"],
  ["arsi", T.n26, "12", "Republican and Federal, p. 142", "zenodo.18643066"],
  ["fig31", T.n27, "13", "Republican and Federal, p. 139 · Figure 3.1", "zenodo.18643066"],
  ["pan", T.n28, "14", "Republican and Federal, p. 138", "zenodo.18643066"],
  ["limits", T.n29, "15", "Republican and Federal, p. 202", "zenodo.18643066"],
];
function tableTags(c, t, st) {
  const cam = st.cam;
  for (const [k, t0, no, ti, id] of TAGS) {
    const it = IT[k],
      a =
        eo(seg(t, t0 + 0.4, t0 + 0.9)) *
        (1 - seg(t, T.n32 - 0.2, T.n32 + 0.3)) *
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

// marks on the pages (world-anchored; hidden under the loupe)
function tableMarks(c, t, st) {
  const cam = st.cam;
  // the keepers of the law (p. 91)
  {
    const a =
      eo(seg(t, wt("n06", "senior", 0.15), wt("n06", "senior", 0.15) + 0.35)) *
      (1 - seg(t, E.n06 + 0.4, E.n06 + 1.0));
    if (a > 0)
      onItem(c, cam, "maxim", (px) => {
        c.globalAlpha = a;
        box(c, 296, 1280, 386, 1322, 4 * px, SIG, FILL);
      });
  }
  // Legesse's eighteen: the whole list, then the principles the voice names
  {
    const a = 1 - seg(t, E.n24 + 0.8, E.n24 + 1.4);
    if (t > T.n07 + 0.6 && a > 0)
      onItem(c, cam, "legesse", (px) => {
        c.globalAlpha = a;
        const k = eo(seg(t, T.n07 + 0.8, T.n07 + 1.6)) * (1 - seg(t, E.n08 + 0.6, E.n08 + 1.2));
        if (k > 0) {
          box(
            c,
            LIST.x0 - 30,
            LIST.top - 14,
            LIST.x1 + 20,
            lerp(LIST.top - 14, LIST.bot + 12, k),
            4 * px,
          );
          text(c, null, "18", LIST.x0 - 56, LIST.top + 30, "600 46px SF", SIG, { align: "right" });
        }
        const it15 = eo(seg(t, wt("n24", "balance", 0.2) - 0.2, wt("n24", "balance", 0.2) + 0.2));
        if (it15 > 0) {
          const q = ITEM[15];
          box(
            c,
            q[0] - 10,
            q[1] - 6,
            lerp(q[0] - 10, q[2] + 12, it15),
            q[3] + 6,
            4.5 * px,
            SIG,
            FILL,
          );
        }
      });
  }
  // Figure 3.3: the government, then the three branches, then the Qaalluu set apart
  {
    const a = 1 - seg(t, E.n23 + 0.8, E.n23 + 1.4);
    if (t > T.n22 && a > 0)
      onItem(c, cam, "fig33", (px) => {
        c.globalAlpha = a;
        const g = eo(seg(t, T.n22 + 0.4, T.n22 + 0.9));
        if (g > 0) box(c, ...F33.gov, 4 * px, SIG, null);
        [
          ["exe", "ag"],
          ["leg", "al"],
          ["jud", "se"],
        ].forEach(([b, n], i) => {
          const k = eo(seg(t, BR[i], BR[i] + 0.35));
          if (k <= 0) return;
          const on = t < (BR[i + 1] ?? E.n22 + 0.3);
          box(c, ...F33[b], (on ? 5 : 3) * px, SIG, on ? FILL : null);
          c.save();
          c.globalAlpha *= k;
          box(c, ...F33[n], (on ? 5 : 3) * px, SIG, on ? FILL : null);
          c.restore();
        });
        const q = eo(seg(t, wt("n23", "ritual", 0.2) - 0.1, wt("n23", "ritual", 0.2) + 0.4));
        if (q > 0) {
          c.save();
          c.globalAlpha *= q;
          box(c, ...F33.qa, 5 * px, SIG, FILL);
          box(c, ...F33.qaalluu, 5 * px, SIG, FILL);
          c.restore();
        }
      });
  }
  // Figure 3.2: the pyramid fills from the village up
  {
    const a = 1 - seg(t, E.n25 + 1.0, E.n25 + 1.6);
    if (t > PYT[0] - 0.2 && a > 0)
      onItem(c, cam, "fig32", (px) => {
        c.globalAlpha = a;
        const n = PYT.filter((p) => t >= p).length;
        for (let i = 0; i < n; i++) {
          const band = PYR.bands[4 - i],
            k = eo(seg(t, PYT[i], PYT[i] + 0.4)),
            on = i === n - 1,
            hwT = PYR.slope * (band[0] - PYR.apex),
            hwB = PYR.slope * (band[1] - PYR.apex);
          c.save();
          c.globalAlpha *= k;
          c.beginPath();
          c.moveTo(PYR.cx - hwT, band[0] + 4);
          c.lineTo(PYR.cx + hwT, band[0] + 4);
          c.lineTo(PYR.cx + hwB, band[1] - 4);
          c.lineTo(PYR.cx - hwB, band[1] - 4);
          c.closePath();
          c.fillStyle = on ? "rgba(46,75,255,0.18)" : "rgba(46,75,255,0.07)";
          c.fill();
          c.strokeStyle = SIG;
          c.lineWidth = (on ? 5 : 3) * px;
          c.stroke();
          c.restore();
        }
      });
  }
  // Figure 3.1: eight regions, two halves, one nation
  {
    const a = 1 - seg(t, E.n27 + 0.8, E.n27 + 1.4);
    if (t > F31T[1] - 0.2 && a > 0)
      onItem(c, cam, "fig31", (px) => {
        c.globalAlpha = a;
        F31.reg.forEach((r, i) => {
          const k = eo(seg(t, F31T[1] + i * 0.08, F31T[1] + i * 0.08 + 0.3));
          if (k > 0) {
            c.save();
            c.globalAlpha *= k;
            box(c, ...r, 3 * px, SIG, t < F31T[2] ? FILL : null);
            c.restore();
          }
        });
        for (const [kk, ti] of [
          ["boor", F31T[2]],
          ["baar", F31T[2] + 0.25],
          ["nation", F31T[3]],
        ]) {
          const k = eo(seg(t, ti, ti + 0.4));
          if (k <= 0) continue;
          const on = kk === "nation" ? true : t < F31T[3];
          c.save();
          c.globalAlpha *= k;
          box(c, ...F31[kk], (on ? 5 : 3) * px, SIG, on ? FILL : null);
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
    w = o.w || 700;
  const h = 92 + o.rows.length * rh + (o.foot ? 80 : 0) + 44;
  const x = o.x ?? 1170,
    y = o.y ?? 96;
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
  ["Demmeksa, Gadaa Constitution (2020)", "doi 10.5281/zenodo.18642900"],
  ["Demmeksa, Gadaa System: Republican and Federal (2020)", "doi 10.5281/zenodo.18643066"],
  ["quoted there: Legesse 2006 · Atsme Giyorgis (Tafla 1987)", "Teso et al. 2016"],
  ["both chapters: Gadaa System: Heritage of Humanity", "CC BY 4.0"],
];
function summary(c, t) {
  const t0 = T.n32 + 0.2;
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
  text(c, "su-h", "PART 2 · WHAT THE RECORD SHOWS", x + 50, y + 66, "500 24px PM", "#a9b6ff");
  const ITEMS = [
    ["a law above every office", "law"],
    ["made only by an assembly", "made"],
    ["a ruler who reports, and can be removed", "ruler"],
    ["a war leader under civilian rule", "war"],
    ["one voice that could say: wait", "hammered"],
  ];
  ITEMS.forEach(([s, w0], i) => {
    const ti = wt("n32", w0, 0.15 + 0.17 * i) - 0.1,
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
  const sy = y + 490;
  line(c, [x + 50, sy - 30], [x + w - 50, sy - 30], 1.5, "rgba(250,250,247,0.25)");
  SRC.forEach(([a1, a2], i) => {
    const a = eo(seg(t, t0 + 1.0 + i * 0.25, t0 + 1.4 + i * 0.25));
    c.save();
    c.globalAlpha = (1 - out) * a;
    text(c, `src-${i}`, a1, x + 50, sy + 14 + i * 42, "500 22px PS", WHITE);
    text(c, `srci-${i}`, a2, x + w - 50, sy + 14 + i * 42, "400 18px PM", DIMW, { align: "right" });
    c.restore();
  });
  const nx = eo(seg(t, T.n33 + 0.1, T.n33 + 0.5));
  if (nx > 0) {
    c.save();
    c.globalAlpha = (1 - out) * nx;
    c.fillStyle = SIG;
    c.beginPath();
    c.roundRect(x + 50, y + h - 96, 560, 58, 3);
    c.fill();
    text(c, "su-next", "NEXT · PART 3 · THE CAMPAIGNS", x + 74, y + h - 57, "500 26px PM", WHITE);
    c.restore();
  }
  c.restore();
}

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
  // reading cards (screen)
  const CX = 1120,
    CW = 750;
  const H2 = "500 22px PM",
    HC = "#a9b6ff";
  card(
    c,
    t,
    T.n01 + 1.0,
    E.n01 + 0.6,
    CX,
    74,
    CW,
    [
      ["FROM ORAL TRADITION", 22, H2, HC],
      ["50 principles · 550 laws", 46, "500 46px PM"],
    ],
    "Gadaa Constitution, p. 91",
    "fif",
  );
  card(
    c,
    t,
    T.n02 + 0.6,
    E.n02 + 0.8,
    CX,
    74,
    CW,
    [
      ["THE MAXIM", 22, H2, HC],
      ["Heerri shantama;", 44, "600 44px SF"],
      ["seerri dhibba shaniif shantama.", 44, "600 44px SF"],
      ["the constitution: fifty · the laws: five hundred and fifty", 22, "400 22px PS", DIMW],
    ],
    "Gadaa Constitution, p. 91",
    "max",
  );
  card(
    c,
    t,
    T.n03 + 1.0,
    E.n03 + 0.7,
    CX,
    74,
    CW,
    [
      ["EVERY EIGHT YEARS", 22, H2, HC],
      ["recited aloud to the assembly", 36, "500 36px PS"],
      ["article by article, for review and amendment", 24, "400 24px PS", DIMW],
    ],
    "Gadaa Constitution, p. 91",
    "rec",
  );
  card(
    c,
    t,
    T.n05 + 1.4,
    E.n06 + 0.7,
    CX,
    74,
    CW,
    [
      ["TWO LAYERS OF LAW", 22, H2, HC],
      ["heera · the constitution", 38, "600 38px SF"],
      ["seera · the laws the assembly makes", 38, "600 38px SF"],
      ["kept by the senior hayyuu, for life", 24, "400 24px PS", DIMW],
    ],
    "Gadaa Constitution, pp. 91–92",
    "lay",
  );
  card(
    c,
    t,
    T.n07 + 1.6,
    E.n07 + 0.8,
    CX,
    74,
    CW,
    [
      ["THE FIFTY PRINCIPLES", 22, H2, HC],
      ["18 · Asmarom Legesse, 2006", 34, "500 34px PS"],
      ["from fieldwork among the Borana, 1970s", 22, "400 22px PS", DIMW],
      ["+ 32 · Demmeksa, 2020", 34, "500 34px PS"],
      ["from common Oromo knowledge", 22, "400 22px PS", DIMW],
    ],
    "Gadaa Constitution, pp. 93, 103",
    "fifty",
  );
  card(
    c,
    t,
    T.n08 + 0.3,
    E.n08 + 1.0,
    CX,
    74,
    CW,
    [
      ["HOW THIS FILM USES THE LIST", 22, H2, HC],
      ["the 18: documented fieldwork", 32, "500 32px PS"],
      ["the 32: the author's proposal, “exploratory”", 32, "500 32px PS"],
      ["a reconstruction, for scholars to test", 24, "400 24px PS", DIMW],
    ],
    "Gadaa Constitution, p. 93",
    "use",
  );
  card(
    c,
    t,
    D.sup.full + 0.4,
    D.sup.rise + 0.3,
    CX,
    74,
    CW,
    [
      ["PRINCIPLE 1 · OLAANTUMMAA SEERAA", 22, H2, HC],
      ["no one above the law", 44, "600 44px SF"],
      ["not the Abbaa Gadaa, the war leader, the Qaalluu or the judges", 21, "400 21px PS", DIMW],
    ],
    "Gadaa Constitution, p. 94",
    "sup",
  );
  card(
    c,
    t,
    T.n10 + 1.4,
    E.n10 + 0.8,
    CX,
    74,
    CW,
    [
      ["THE “GREAT LAWMAKERS”", 22, H2, HC],
      ["Dawwe Gobbo · Borana", 34, "500 34px PS"],
      ["Makko Bili · Maccaa", 34, "500 34px PS"],
      ["they chaired the debate; they did not give the law", 22, "400 22px PS", DIMW],
    ],
    "Gadaa Constitution, p. 97",
    "glm",
  );
  card(
    c,
    t,
    T.n11 + 1.0,
    E.n11 + 0.8,
    CX,
    74,
    CW,
    [
      ["THE CAFFEE", 22, H2, HC],
      ["the highest authority", 44, "600 44px SF"],
      ["meets mid-term, every eight years", 24, "400 24px PS", DIMW],
    ],
    "Republican and Federal, p. 146",
    "caf",
  );
  card(
    c,
    t,
    T.n12 + 0.5,
    E.n12 + 0.7,
    CX,
    74,
    CW,
    [
      ["ASMAROM LEGESSE, 2006", 22, H2, HC],
      ["Oromo Democracy", 40, "600 40px SF"],
    ],
    "quoted in Gadaa Constitution, p. 97",
    "leg",
  );
  card(
    c,
    t,
    T.n13 + 1.2,
    E.n13 + 0.8,
    CX,
    74,
    CW,
    [
      ["SEERA TUMAA · “HAMMERED LAW”", 22, H2, HC],
      ["village → clan → district → Caffee", 34, "500 34px PS"],
      ["proposals are refined on the way up", 24, "400 24px PS", DIMW],
    ],
    "Republican and Federal, pp. 146, 170",
    "tum",
  );
  card(
    c,
    t,
    D.obj.full + 0.3,
    D.obj.rise + 0.3,
    CX,
    74,
    CW,
    [
      ["ONE WORD", 22, H2, HC],
      ["“Qabaddhe!”", 56, "600 56px SF"],
      ["“I have hold of it”: one rightful objection stops a law", 22, "400 22px PS", DIMW],
    ],
    "Republican and Federal, p. 170",
    "qab",
  );
  card(
    c,
    t,
    T.n15 + 0.7,
    E.n15 + 0.5,
    CX,
    74,
    CW,
    [
      ["CONSENSUS ONLY", 22, H2, HC],
      ["a whip strikes the ground", 40, "600 40px SF"],
      ["seera baasuu: the law is raised into force", 22, "400 22px PS", DIMW],
    ],
    "Republican and Federal, p. 171",
    "whp",
  );
  card(
    c,
    t,
    T.n16 + 1.0,
    E.n16 + 0.8,
    CX,
    74,
    CW,
    [
      ["THE COST", 22, H2, HC],
      ["attacked while in session", 40, "600 40px SF"],
      ["Atsme Giyorgis, as cited from Bairu Tafla (1987)", 22, "400 22px PS", DIMW],
    ],
    "Republican and Federal, p. 171",
    "cost",
  );
  listCard(c, t, {
    id: "rev",
    t0: T.n17 + 1.2,
    t1: E.n18 + 0.9,
    head: "THE MID-TERM REVIEW",
    rows: [
      ["the council reports to the Caffee", T.n17 + 1.3, "anyone may bring a grievance"],
      ["praise", VERD[0]],
      ["reprimand", VERD[1]],
      ["remove the Abbaa Gadaa", VERD[2]],
      ["dismiss the whole council", VERD[3]],
    ],
    rh: 66,
    foot: ["removal was rare (p. 147)", PA.rare.t0],
    src: "Constitution, p. 95 · Republican and Federal, p. 147",
  });
  card(
    c,
    t,
    T.n19 + 0.8,
    E.n19 + 0.8,
    CX,
    74,
    CW,
    [
      ["PRINCIPLE 8", 22, H2, HC],
      ["one term · eight years", 44, "600 44px SF"],
      ["no second term, no extension", 24, "400 24px PS", DIMW],
    ],
    "Constitution, p. 99, quoting Legesse 2006, p. 219",
    "one",
  );
  card(
    c,
    t,
    T.n20 + 1.0,
    D.war.drop + 0.2,
    CX,
    74,
    CW,
    [
      ["WAR AND PEACE · PRINCIPLE 3", 22, H2, HC],
      ["declared only by the Caffee", 40, "600 40px SF"],
      ["the Abbaa Duulaa carries it out: one war, one term", 22, "400 22px PS", DIMW],
    ],
    "Gadaa Constitution, pp. 95–96",
    "war",
  );
  listCard(c, t, {
    id: "br",
    t0: T.n22 + 1.0,
    t1: E.n22 + 0.7,
    head: "THREE BRANCHES",
    rows: [
      ["Abbaa Gadaa", BR[0], "the executive"],
      ["Abbaa Alangaa", BR[1], "enforces the law: close to a public prosecutor"],
      ["Abbaa Seeraa", BR[2], "keeps the laws in memory; chief justice"],
    ],
    rh: 84,
    src: "Republican and Federal, pp. 147, 152",
  });
  card(
    c,
    t,
    T.n23 + 0.6,
    E.n23 + 0.8,
    CX,
    74,
    CW,
    [
      ["RITUAL AND POLITICS APART", 22, H2, HC],
      ["Qaalluu: hereditary, no secular office", 32, "500 32px PS"],
      ["among the Borana: Gadaa councils move, Qaalluu stay", 22, "400 22px PS", DIMW],
    ],
    "Gadaa Constitution, pp. 101, 103",
    "qal",
  );
  card(
    c,
    t,
    T.n24 + 1.2,
    E.n24 + 0.8,
    CX,
    74,
    CW,
    [
      ["BALANCED OPPOSITION · PRINCIPLE 15", 22, H2, HC],
      ["neighbours in the cycle: rivals", 32, "500 32px PS"],
      ["one step apart: allies", 32, "500 32px PS"],
      ["fathers against sons; grandfathers with grandsons", 22, "400 22px PS", DIMW],
    ],
    "Gadaa Constitution, p. 102, after Legesse 2006",
    "bal",
  );
  listCard(c, t, {
    id: "pyr",
    t0: T.n25 + 1.0,
    t1: E.n25 + 0.9,
    head: "ONE LOCAL POLITY · FROM THE GROUND UP",
    rows: [
      "village · warra",
      "sub-district · qomoo",
      "district · sub-gosa",
      "clan · gosa",
      "the Caffee",
    ].map((s, i) => [s, PYT[i]]),
    rh: 62,
    src: "Republican and Federal, p. 140 · Figure 3.2",
  });
  listCard(c, t, {
    id: "ars",
    t0: T.n26 + 0.5,
    t1: E.n26 + 0.8,
    head: "THE ARSI CAFFEE (MANBADHA)",
    rows: [
      ["20 sub-moiety assemblies", wt("n26", "20", 0.3)],
      ["about 500 sub-clan assemblies", wt("n26", "500", 0.55)],
      ["close to 10,000 village assemblies", wt("n26", "10", 0.85)],
    ],
    rh: 64,
    hl: false,
    font: "500 32px PS",
    src: "Republican and Federal, p. 142, citing Teso et al. 2016",
  });
  card(
    c,
    t,
    T.n27 + 1.0,
    E.n27 + 0.8,
    CX,
    74,
    CW,
    [
      ["A CONFEDERATION", 22, H2, HC],
      ["8 regions → 2 halves → 1 nation", 38, "500 38px PM"],
      ["Booranaa and Baarentuu", 24, "400 24px PS", DIMW],
    ],
    "Republican and Federal, pp. 139–141 · Figure 3.1",
    "con",
  );
  card(
    c,
    t,
    D.pan.full + 0.3,
    D.pan.rise + 0.3,
    CX,
    74,
    CW,
    [
      ["IN PRINCIPLE ONLY", 22, H2, HC],
      ["the assembly of the whole nation", 30, "500 30px PS"],
      ["has not met for centuries", 44, "600 44px SF"],
    ],
    "Republican and Federal, p. 138",
    "pan",
  );
  listCard(c, t, {
    id: "lim",
    t0: T.n29 + 1.0,
    t1: E.n31 + 0.9,
    head: "THE AUTHOR'S OWN LIST OF WEAKNESSES",
    rows: [
      [
        "women: outside the grades and the vote",
        LIMT[0],
        "represented by husbands; the Siiqqee their own assembly",
      ],
      ["party: inherited from the father", LIMT[1]],
      ["first election: at 24 at most, peers only", LIMT[2]],
      ["“right birth”: a set window of years", LIMT[3]],
      ["memory: few written records", LIMT[4]],
    ],
    rh: 70,
    hlEnd: PA.ref.t0,
    foot: ["“it is high time to reform”", PA.ref.t0],
    src: "Republican and Federal, pp. 201–204",
  });
  titleCard(c, t);
  tracker(c, t);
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
  text(c, "ti0", "THE RECORD · PART 2", x + 70, y + 84, "500 28px PM", "#8fa0ff");
  text(c, "ti1", "The Law", x + 66, y + 196, "600 112px SF", WHITE);
  text(
    c,
    "ti2",
    "The constitution that was never written down",
    x + 70,
    y + 268,
    "400 32px PS",
    DIMW,
  );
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
  const dimS = 0.32 * ss(seg(t, T.n32, T.n32 + 0.6)) * (1 - ss(seg(t, OFF - 0.3, OFF)));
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
