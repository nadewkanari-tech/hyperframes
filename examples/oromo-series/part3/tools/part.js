/* eslint-disable */ // a fragment of film.js: tools/assemble.py joins it to the shared engine and drops this line; film.js is linted whole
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
