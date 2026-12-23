/* eslint-disable */ // a fragment of film.js: tools/assemble.py joins it to the shared engine and drops this line; film.js is linted whole
// the n-th word of a line that starts with `needle` (0 = first)
function wtn(id, needle, n, fb = 0) {
  const l = LN[id],
    ws = l.words.filter((x) => norm(x[0]).startsWith(needle));
  return ws[n] ? ws[n][1] : l.t0 + fb * l.d;
}

// ---------------- the table ----------------
// c: centre (world), r: rotation (deg), k: world units per texture px, size: texture px
// three rows, read as a snake: left to right, right to left, left to right
const PG = [1200, 1800];
const IT = {
  defame: { c: [0, 0], r: -1.5, k: 1, size: PG, tex: "defame.jpg" },
  title: { c: [1450, 30], r: 1.2, k: 0.72, size: [1654, 2339], tex: "title.jpg" },
  assim: { c: [2900, -30], r: -1.2, k: 1, size: PG, tex: "assim.jpg" },
  sult: { c: [4350, 40], r: 1.5, k: 1, size: PG, tex: "sult.jpg" },
  subj: { c: [4350, 2140], r: -1.3, k: 1, size: PG, tex: "subj.jpg" },
  client: { c: [2900, 2100], r: 1.4, k: 1, size: PG, tex: "client.jpg" },
  dhal: { c: [1450, 2150], r: -1.6, k: 1, size: PG, tex: "dhal.jpg" },
  sovr: { c: [0, 2110], r: 1.2, k: 1, size: PG, tex: "sovr.jpg" },
  equal: { c: [0, 4250], r: -1.4, k: 1, size: PG, tex: "equal.jpg" },
  assem: { c: [1450, 4210], r: 1.5, k: 1, size: PG, tex: "assem.jpg" },
  marry: { c: [2900, 4260], r: -1.1, k: 1, size: PG, tex: "marry.jpg" },
  agew: { c: [4350, 4220], r: 1.3, k: 1, size: PG, tex: "agew.jpg" },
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
const pas = (id, k, b, t0, t1) => ({ id, k, b, t0, t1 });
const PAS = [
  pas(
    "def",
    "defame",
    [
      [794, 1164, 1120, 1193],
      [190, 1198, 530, 1227],
    ],
    wt("n03", "nation", 0.6) - 0.3,
    E.n03,
  ),
  pas(
    "dis",
    "assim",
    [
      [771, 1267, 1120, 1297],
      [190, 1302, 345, 1331],
    ],
    wt("n06", "continuous", 0.2) - 0.1,
    wt("n06", "displacement", 0.4, true) + 0.1,
  ),
  pas(
    "zag",
    "sult",
    [
      [596, 441, 1010, 470],
      [80, 475, 792, 504],
    ],
    wt("n06", "continue", 0.6) - 0.1,
    E.n06,
  ),
  pas(
    "sev",
    "sult",
    [
      [187, 544, 1010, 573],
      [80, 578, 273, 608],
    ],
    wt("n07", "seven", 0.3) - 0.1,
    E.n07,
  ),
  pas(
    "amd",
    "sult",
    [
      [417, 784, 1010, 814],
      [80, 819, 674, 848],
    ],
    wt("n08", "annexed", 0.7) - 0.2,
    E.n08,
  ),
  pas(
    "aun",
    "sult",
    [
      [670, 1266, 1010, 1295],
      [80, 1300, 753, 1330],
    ],
    wt("n10", "chief", 0.45) - 0.4,
    E.n10,
  ),
  pas(
    "sub",
    "subj",
    [
      [925, 783, 1120, 812],
      [190, 817, 641, 847],
    ],
    wt("n14", "politically", 0.5) - 0.1,
    wt("n14", "subjects", 0.7, true) + 0.1,
  ),
  pas("cli", "client", [[146, 681, 622, 711]], wt("n15", "not", 0.75) - 0.1, E.n15),
  pas("dha", "dhal", [[413, 509, 915, 539]], wt("n16", "they", 0.8) - 0.2, E.n16),
  pas(
    "yab",
    "dhal",
    [
      [289, 716, 1011, 745],
      [80, 750, 167, 780],
    ],
    wt("n17", "prestigious", 0.7) - 0.6,
    E.n17,
  ),
  pas(
    "nat",
    "sovr",
    [
      [431, 1369, 1011, 1398],
      [80, 1403, 527, 1433],
    ],
    T.n18 + 0.6,
    wt("n18", "adoption", 0.4, true) + 0.1,
  ),
  pas(
    "eq",
    "equal",
    [
      [1060, 1439, 1120, 1468],
      [190, 1473, 768, 1502],
    ],
    wtn("n18", "they", 0, 0.8) - 0.1,
    E.n18,
  ),
  pas(
    "asm",
    "assem",
    [[190, 716, 879, 746]],
    wt("n19", "demanded", 0.55) - 0.1,
    wt("n19", "assembly", 0.8, true) + 0.1,
  ),
  pas(
    "mar",
    "marry",
    [
      [849, 304, 1120, 333],
      [190, 338, 860, 368],
    ],
    wt("n20", "allowed", 0.6) - 0.1,
    E.n20,
  ),
  pas(
    "ali",
    "marry",
    [
      [1031, 613, 1120, 643],
      [190, 648, 729, 677],
    ],
    wt("n21", "settled", 0.3) - 0.3,
    wt("n21", "dem", 0.5, true) + 0.1,
  ),
  pas("arm", "agew", [[286, 338, 930, 368]], wt("n21", "formed", 0.8) - 0.1, E.n21),
  pas(
    "cas",
    "client",
    [
      [950, 612, 1010, 642],
      [80, 647, 823, 677],
    ],
    wt("n23", "considered", 0.7) - 0.4,
    E.n23,
  ),
  pas(
    "slv",
    "assem",
    [
      [714, 1404, 1120, 1434],
      [190, 1439, 439, 1468],
    ],
    wt("n24", "no", 0.45) - 0.1,
    wt("n24", "slavery", 0.6, true) + 0.1,
  ),
  pas(
    "moo",
    "equal",
    [
      [679, 820, 1119, 849],
      [190, 854, 389, 884],
    ],
    wtn("n25", "took", 0, 0.8) - 0.1,
    E.n25,
  ),
  pas(
    "cru",
    "agew",
    [
      [883, 974, 1040, 1003],
      [270, 1008, 596, 1038],
    ],
    wt("n26", "raised", 0.8) - 0.1,
    E.n26,
  ),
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

// ---------------- the three stories (the ledger) ----------------
// in the order the voice names them; each section tests one, and its verdict is written in when the section ends
const STORIES = [
  {
    txt: "no state, only war",
    t0: wt("n02", "state", 0.15) - 0.1,
    v: "a state without a king",
    vt: E.n32 - 0.4,
  },
  {
    txt: "every people wiped out",
    t0: wt("n02", "wiped", 0.45) - 0.1,
    v: "conquest, and a way in",
    vt: E.n22 - 0.3,
  },
  {
    txt: "the land lost only to them",
    t0: wt("n02", "lost", 0.8) - 0.3,
    v: "contested for centuries",
    vt: E.n12 - 0.3,
  },
];
const LEDGER = { t0: T.n05 + 0.4, t1: E.n32 + 1.2 };
// which story the voice is testing now (index into STORIES), or -1
const curStory = (t) =>
  t >= T.n05 - 0.3 && t < E.n12 + 0.8
    ? 2
    : t >= T.n13 - 0.3 && t < E.n26 + 0.8
      ? 1
      : t >= T.n27 - 0.3 && t < E.n32 + 0.8
        ? 0
        : -1;

// ---------------- the section tracker ----------------
const SECT = [
  { t0: T.n05 - 0.2, t1: E.n12 + 1.4, no: "1", txt: "Before 1522" },
  { t0: T.n13 - 0.6, t1: E.n22 + 1.4, no: "2", txt: "A way in" },
  { t0: T.n23 - 0.6, t1: E.n26 + 1.4, no: "3", txt: "The limits" },
  { t0: T.n27 - 0.6, t1: E.n32 + 1.0, no: "4", txt: "A mirror: the Mongols" },
];

// ---------------- beat times ----------------
const DEB = [wt("n09", "debated", 0.35) - 0.1, wt("n09", "direction", 0.6) - 0.1];
const VAC = [
  wt("n12", "explain", 0.15) - 0.1,
  wt("n12", "only", 0.5) - 0.1,
  wt("n12", "first", 0.85) - 0.2,
];
const WORDS = [
  wt("n16", "they", 0.8) - 0.1,
  wt("n17", "called", 0.15) + 0.2,
  wt("n17", "prestigious", 0.7) + 0.3,
];
const WAYS = [
  T.n18 + 0.5,
  wt("n18", "naturalization", 0.18) - 0.1,
  wt("n18", "adoption", 0.35) - 0.1,
];
const KSIDE = [wt("n21", "settled", 0.3) - 0.2, wt("n21", "under", 0.6) - 0.1];
// the comparison card: rows (Mongols, then the Oromo column)
const CMP_M = [
  wt("n28", "herders", 0.15) - 0.1,
  wt("n28", "assembly", 0.45) - 0.1,
  wt("n28", "law", 0.65) - 0.1,
  wt("n28", "units", 0.85) - 0.1,
  wt("n29", "violent", 0.3) - 0.2,
  wt("n29", "within", 0.45) - 0.1,
  wt("n30", "remembered", 0.1) - 0.1,
];
const CMP_O = [
  wt("n31", "oromo", 0.05) - 0.1,
  wt("n31", "assembly", 0.12) - 0.1,
  wt("n31", "own", 0.25) - 0.1,
  wt("n31", "calendar", 0.4) - 0.1,
  wt("n32", "every", 0.4) - 0.1,
  wt("n31", "absorbed", 0.8) - 0.1,
  wt("n32", "same", 0.85) - 0.1,
];
const CMP = { t0: T.n27 + 0.6, t1: E.n32 + 0.8 };

// ---------------- camera ----------------
const LR = 330,
  MAG = 2.5; // loupe radius (world) and its magnification
const left = (p, z, px = 300) => [p[0] + px / z, p[1]]; // put p left of centre, to leave room for a card
const P_ = Object.fromEntries(PAS.map((p) => [p.id, PW(p)]));
const TITLE_C = hw("title", [827, 900]);
const TABLE_C = [2175, 2120];
const D = {
  def: { drop: wt("n03", "nation", 0.6) - 1.4, lift: E.n03 + 0.9 },
  eq: { drop: wtn("n18", "they", 0, 0.8) - 1.4, lift: E.n18 + 0.9 },
  moo: { drop: wtn("n25", "took", 0, 0.8) - 1.4, lift: E.n25 + 0.9 },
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
const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
// ---------------- the map sheet: the Horn, drawn on a sheet laid on the table (overlay) ----------------
// coastline from Natural Earth (land, 1:50m, public domain), clipped and simplified; places approximate
const HORN_LAND = [
  [
    [54.0, 21.0],
    [54.0, 16.95],
    [53.61, 16.76],
    [53.3, 16.72],
    [52.45, 16.39],
    [52.24, 16.17],
    [52.17, 15.96],
    [52.22, 15.66],
    [51.32, 15.23],
    [50.53, 15.04],
    [50.17, 14.85],
    [49.91, 14.83],
    [49.35, 14.64],
    [49.05, 14.46],
    [48.93, 14.27],
    [48.67, 14.05],
    [48.28, 14.0],
    [47.99, 14.05],
    [47.41, 13.66],
    [46.79, 13.47],
    [45.66, 13.34],
    [45.39, 13.07],
    [45.16, 13.0],
    [45.04, 12.82],
    [44.75, 12.76],
    [44.62, 12.82],
    [44.36, 12.67],
    [44.01, 12.61],
    [43.63, 12.74],
    [43.49, 12.7],
    [43.48, 12.84],
    [43.23, 13.27],
    [43.28, 13.69],
    [43.23, 13.86],
    [43.09, 14.01],
    [42.94, 14.94],
    [42.86, 15.13],
    [42.66, 15.23],
    [42.7, 15.33],
    [42.79, 15.27],
    [42.72, 15.65],
    [42.84, 16.03],
    [42.7, 16.74],
    [42.39, 17.12],
    [42.3, 17.44],
    [41.66, 18.01],
    [41.43, 18.45],
    [41.23, 18.68],
    [41.12, 19.08],
    [40.76, 19.75],
    [40.08, 20.27],
    [39.88, 20.29],
    [39.73, 20.39],
    [39.26, 21.0],
    [37.14, 21.0],
    [37.23, 20.56],
    [37.19, 20.4],
    [37.25, 19.58],
    [37.47, 18.82],
    [37.92, 18.56],
    [38.2, 18.25],
    [38.28, 18.29],
    [38.57, 18.07],
    [39.03, 17.09],
    [39.3, 15.92],
    [39.42, 15.79],
    [39.5, 15.53],
    [39.63, 15.45],
    [39.72, 15.21],
    [39.79, 15.12],
    [39.86, 15.47],
    [40.04, 15.33],
    [40.08, 15.15],
    [40.2, 15.01],
    [40.55, 14.93],
    [40.8, 14.74],
    [41.18, 14.62],
    [41.66, 13.98],
    [42.24, 13.59],
    [42.4, 13.21],
    [42.52, 13.22],
    [42.73, 13.02],
    [42.8, 12.86],
    [42.97, 12.81],
    [43.0, 12.9],
    [43.3, 12.46],
    [43.41, 12.19],
    [43.34, 12.03],
    [42.8, 11.74],
    [42.64, 11.56],
    [42.52, 11.57],
    [42.54, 11.51],
    [42.91, 11.59],
    [43.16, 11.57],
    [43.44, 11.35],
    [43.85, 10.78],
    [44.28, 10.47],
    [44.94, 10.44],
    [45.82, 10.84],
    [46.56, 10.75],
    [47.4, 11.17],
    [47.71, 11.11],
    [48.02, 11.14],
    [48.57, 11.32],
    [49.06, 11.27],
    [50.11, 11.53],
    [50.47, 11.73],
    [50.64, 11.94],
    [50.79, 11.98],
    [51.26, 11.83],
    [51.08, 11.33],
    [51.14, 10.66],
    [51.03, 10.44],
    [51.19, 10.48],
    [51.19, 10.55],
    [51.37, 10.48],
    [51.39, 10.39],
    [51.21, 10.43],
    [50.93, 10.34],
    [50.82, 9.43],
    [50.43, 8.85],
    [50.1, 8.2],
    [49.85, 7.96],
    [49.67, 7.47],
    [49.24, 6.78],
    [49.05, 6.17],
    [47.98, 4.5],
    [46.88, 3.29],
    [46.05, 2.47],
    [44.92, 1.81],
    [44.33, 1.39],
    [43.47, 0.62],
    [41.98, -0.97],
    [41.63, -1.58],
    [41.27, -1.95],
    [41.0, -1.95],
    [40.97, -2.0],
    [28.0, -2.0],
    [28.0, 21.0],
    [54.0, 21.0],
  ],
  [
    [42.59, 15.3],
    [42.55, 15.32],
    [42.6, 15.43],
    [42.59, 15.3],
  ],
  [
    [40.08, 16.08],
    [40.11, 15.99],
    [39.99, 16.04],
    [40.08, 16.08],
  ],
  [
    [53.76, 12.64],
    [54.0, 12.66],
    [54.0, 12.35],
    [53.6, 12.34],
    [53.31, 12.53],
    [53.53, 12.72],
    [53.76, 12.64],
  ],
  [
    [41.99, 16.71],
    [42.06, 16.71],
    [42.06, 16.8],
    [42.17, 16.71],
    [42.16, 16.57],
    [42.07, 16.67],
    [41.9, 16.68],
    [41.78, 16.85],
    [41.86, 16.89],
    [41.86, 17.0],
    [41.95, 16.94],
    [41.99, 16.71],
  ],
  [
    [40.14, 15.7],
    [40.18, 15.64],
    [40.25, 15.7],
    [40.41, 15.63],
    [40.4, 15.58],
    [39.98, 15.61],
    [39.95, 15.7],
    [40.07, 15.68],
    [39.94, 15.74],
    [40.0, 15.83],
    [39.95, 15.89],
    [40.1, 15.84],
    [40.14, 15.7],
  ],
  [
    [42.76, 13.7],
    [42.69, 13.67],
    [42.73, 13.75],
    [42.8, 13.77],
    [42.76, 13.7],
  ],
  [
    [42.79, 13.97],
    [42.69, 14.01],
    [42.76, 14.07],
    [42.79, 13.97],
  ],
];
const MAP = { c: [6150, 260], r: 0.8, w: 1500, h: 1600, S: 88, lon0: 40.25, lat0: 9.6 };
const mapL = (lon, lat) => [(lon - MAP.lon0) * MAP.S, (MAP.lat0 - lat) * MAP.S + 40];
const mapW = (lon, lat) => {
  const o = rot(mapL(lon, lat), (MAP.r * Math.PI) / 180);
  return [MAP.c[0] + o[0], MAP.c[1] + o[1]];
};
const MAP_V = mapW(39.4, 10.2); // where the camera looks
// layers drawn onto the map, each at its own time (they stay once drawn)
const ML = {
  aksum: T.n08 + 1.4,
  zagwe: T.n08 + 2.2,
  sult: T.n08 + 3.4,
  amde: wt("n08", "expansion", 0.45) - 0.9,
  annex: wt("n08", "annexed", 0.75) - 0.1,
  oromo: T.n09 + 0.5,
  deb: DEB[0],
  dir: DEB[1],
  adal: wt("n11", "adal", 0.1) - 0.1,
  over: wt("n11", "overran", 0.35) - 0.2,
  wd: wt("n11", "1543", 0.6) - 0.1,
  vac: T.n12 + 0.3,
  adv: wt("n12", "advance", 0.2) - 0.2,
};

// ---------------- archive prints: images slid onto the table beside the reading cards ----------------
// zone R: under the reading card (screen right); zone L: under the ledger (screen left)
const PRINTS = [
  {
    img: "loc1619map.jpg",
    t0: T.n05 + 0.9,
    t1: PA.dis.t0 + 0.4,
    cap: "“Abyssinia, or the Empire of Prester John”",
    sub: "map, 1619 · Library of Congress",
  },
  {
    img: "cma160940.jpg",
    t0: T.n06 + 0.5,
    t1: E.n06 + 0.5,
    cap: "A gospel book: Saint Luke",
    sub: "Tigray, c. 1440–80 · Cleveland Museum of Art, CC0",
  },
  {
    img: "aic186387.jpg",
    t0: T.n07 + 0.5,
    t1: E.n07 + 0.4,
    cap: "Processional cross",
    sub: "Ethiopia, 15th century · Art Institute of Chicago, CC0",
  },
  {
    img: "locplough.jpg",
    t0: T.n13 + 1.8,
    t1: E.n13 + 0.5,
    cap: "Ploughing in the highlands",
    sub: "William Simpson, 1868 · Library of Congress",
  },
  {
    img: "locwoman.jpg",
    t0: T.n22 + 0.5,
    t1: E.n22 + 0.7,
    cap: "An Oromo woman",
    sub: "William Simpson, 1868 · Library of Congress",
  },
  {
    img: "cma170803.jpg",
    zone: "L",
    t0: CMP_M[1] - 0.3,
    t1: CMP_M[4] - 0.5,
    cap: "Hulagu Khan holds court",
    sub: "Chingiz-nama, c. 1596 · Cleveland Museum of Art, CC0",
  },
  {
    img: "cma125579.jpg",
    zone: "L",
    t0: CMP_M[4] - 0.5,
    t1: CMP_M[5] - 0.5,
    cap: "The siege of Arbela, under Hulagu",
    sub: "Chingiz-nama, c. 1596 · Cleveland Museum of Art, CC0",
  },
  {
    img: "cma123434.jpg",
    zone: "L",
    t0: CMP_M[5] - 0.5,
    t1: CMP.t1,
    cap: "A Shahnama for the Mongol court",
    sub: "Tabriz, 1330–35 · Cleveland Museum of Art, CC0",
  },
];

const CAM = [
  // t, centre, zoom, rotation (deg)
  [0.0, hw("defame", [600, 760]), 0.3, -1.5],
  [T.n01 + 1.4, left(hw("defame", [600, 900]), 0.5, 300), 0.5, -1.5],
  [E.n02, add2(left(hw("defame", [600, 1000]), 0.55, 300), [10, 20]), 0.55, -1.5],
  ...diveKeys(D.def, P_.def, -1.5, [300, 200]),
  // the author's chapter, then the title
  [T.n04 + 1.6, TITLE_C, 0.42, 1.2],
  [E.n04 + 0.2, add2(TITLE_C, [10, 40]), 0.44, 1.2],
  [T.n05 - 0.4, mid(TITLE_C, hw("assim", [600, 900])), 0.32, 0],
  // 1. before 1522
  [T.n05 + 1.2, left(hw("assim", [600, 1150]), 0.6, 300), 0.6, -1.2],
  [PA.dis.t0 - 0.2, left(P_.dis, 0.9, 300), 0.9, -1.2],
  ...read(PA.zag.t0 - 0.6, E.n06 + 0.2, P_.zag, 0.9, 1.5),
  ...read(T.n07 + 1.2, E.n07 + 0.2, P_.sev, 0.9, 1.5),
  // the map: Aksum, the Zagwe, the sultanates, Amde Tsion
  [T.n08 + 1.0, left(MAP_V, 0.84, 140), 0.84, 0.8],
  [PA.amd.t0 - 1.4, add2(left(MAP_V, 0.87, 140), [6, 10]), 0.87, 0.8],
  ...read(PA.amd.t0 - 0.2, E.n08 + 0.2, P_.amd, 0.88, 1.5),
  // what is debated: back to the map
  [T.n09 + 0.6, left(add2(MAP_V, [0, 90]), 0.84, 140), 0.84, 0.8],
  [E.n09 + 0.2, add2(left(add2(MAP_V, [0, 90]), 0.87, 140), [6, 10]), 0.87, 0.8],
  ...read(T.n10 + 1.2, E.n10 + 0.2, P_.aun, 0.9, 1.5),
  // the Adal war and the vacuum, on the map
  [T.n11 + 1.0, left(add2(MAP_V, [40, -40]), 0.8, 140), 0.8, 0.8],
  [E.n11 + 0.2, left(add2(MAP_V, [20, 0]), 0.84, 140), 0.84, 0.8],
  [E.n12 + 0.2, add2(left(add2(MAP_V, [0, 60]), 0.87, 140), [6, 10]), 0.87, 0.8],
  // 2. a way in
  [T.n13 + 1.6, hw("subj", [600, 900]), 0.42, -1.3],
  [E.n13 + 0.2, add2(hw("subj", [600, 860]), [10, 10]), 0.44, -1.3],
  ...read(T.n14 + 1.0, E.n14 + 0.2, P_.sub, 0.9, -1.3),
  ...read(T.n15 + 1.2, E.n15 + 0.2, P_.cli, 0.92, 1.4),
  ...read(T.n16 + 1.2, E.n16 + 0.2, P_.dha, 0.92, -1.6),
  ...read(T.n17 + 0.8, E.n17 + 0.2, P_.yab, 0.9, -1.6),
  ...read(T.n18 + 0.4, PA.nat.t1 + 0.6, P_.nat, 0.9, 1.2),
  ...diveKeys(D.eq, P_.eq, -1.4, [300, -200]),
  ...read(T.n19 + 1.2, E.n19 + 0.2, P_.asm, 0.92, 1.5),
  ...read(T.n20 + 1.2, E.n20 + 0.2, P_.mar, 0.9, -1.1),
  ...read(T.n21 + 0.8, PA.ali.t1 + 0.3, P_.ali, 0.9, -1.1),
  ...read(PA.arm.t0 - 0.9, E.n21 + 0.2, P_.arm, 0.9, 1.3),
  [T.n22 + 0.8, mid(hw("marry", [600, 900]), hw("agew", [600, 900])), 0.3, 0],
  [E.n22 + 0.2, add2(mid(hw("marry", [600, 900]), hw("agew", [600, 900])), [20, 0]), 0.31, 0],
  // 3. the limits
  ...read(T.n23 + 1.6, E.n23 + 0.2, P_.cas, 0.9, 1.4),
  ...read(T.n24 + 1.4, E.n24 + 0.2, P_.slv, 0.9, 1.5),
  [T.n25 + 1.0, left(hw("equal", [600, 900]), 0.6, 300), 0.6, -1.4],
  ...diveKeys(D.moo, P_.moo, -1.4, [400, 200]),
  [T.n26 + 0.9, mid(hw("equal", [600, 900]), hw("agew", [600, 900])), 0.34, 0],
  ...read(T.n26 + 2.6, E.n26 + 0.2, P_.cru, 0.9, 1.3),
  // 4. the mirror: the whole table, dimmed, under the comparison
  [T.n27 + 1.4, add2(TABLE_C, [-900, 0]), 0.2, 0],
  [E.n32 + 0.2, add2(TABLE_C, [-860, 20]), 0.205, 0],
  // the whole table
  [T.n33 + 0.8, TABLE_C, 0.16, 0],
  [DUR, add2(TABLE_C, [50, 0]), 0.153, 0],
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
const DIVES = [dive(P_.def, D.def, PA.def), dive(P_.eq, D.eq, PA.eq), dive(P_.moo, D.moo, PA.moo)];
// how long each passage stays lit (and its page dimmed)
PAS.forEach((pa) => {
  const dv = DIVES.find((d) => d.pa === pa);
  pa.end = dv ? dv.rise : pa.t1 + 1.0;
});
PA.dis.end = PA.zag.t0 - 0.9;
PA.zag.end = E.n06 + 0.4;
PA.sev.end = E.n07 + 0.4;
PA.amd.end = E.n08 + 0.4;
PA.aun.end = E.n10 + 0.4;
PA.sub.end = E.n14 + 0.4;
PA.cli.end = E.n15 + 0.4;
PA.dha.end = E.n16 + 0.3;
PA.yab.end = E.n17 + 0.3;
PA.nat.end = PA.nat.t1 + 0.4;
PA.asm.end = E.n19 + 0.4;
PA.mar.end = E.n20 + 0.4;
PA.ali.end = PA.arm.t0 - 1.1;
PA.arm.end = E.n21 + 0.4;
PA.cas.end = E.n23 + 0.4;
PA.slv.end = E.n24 + 0.4;
PA.cru.end = E.n26 + 0.4;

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
  "n03",
  "n04",
  "n06",
  "n07",
  "n08",
  "n10",
  "n11",
  "n13",
  "n14",
  "n15",
  "n16",
  "n18",
  "n19",
  "n20",
  "n21",
  "n22",
  "n23",
  "n24",
  "n25",
  "n26",
  "n27",
])
  EV.push({ t: T[id] + 0.3, type: "sweep" });
EV.push({ t: T.n05 - 0.3, type: "sweep" }, { t: T.n33 + 0.2, type: "sweep" });
for (const pa of PAS) EV.push({ t: pa.t0, type: "lit" }, { t: pa.t1 - 0.15, type: "pen" });
for (const s of STORIES) EV.push({ t: s.t0, type: "tick" }, { t: s.vt, type: "verdict" });
for (const x of [...DEB, ...VAC, ...WORDS, ...WAYS, ...KSIDE]) EV.push({ t: x, type: "tick" });
for (const x of CMP_M) EV.push({ t: x, type: "rtick" });
for (const x of CMP_O) EV.push({ t: x, type: "plate" });
EV.push({ t: E.n04 + 0.3, type: "title" }, { t: T.n33 + 0.2, type: "index" });
for (const p of PRINTS) EV.push({ t: p.t0, type: "print" }, { t: p.t1 - 0.1, type: "unprint" });
for (const k of Object.keys(ML)) EV.push({ t: ML[k], type: "mark" });
for (const w of WAYS) EV.push({ t: w + 0.9, type: "join" });
EV.sort((a, b) => a.t - b.t);
window.EV = EV;
window.DUR = DUR;
