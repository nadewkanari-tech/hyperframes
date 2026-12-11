// The Record, Part 4: The Myths — Archive Light Table. render(t) for the whole film.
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
vec3 tableBase(vec2 w){                                // the lit panel; x -3600..8000, y -3000..8200
  vec2 cd = (w - vec2(2200., 2600.)) / vec2(8700., 8400.);
  return vec3(0.968, 0.976, 0.986)*((1. - 0.12*dot(cd, cd)) + (vn(w*0.045) - 0.5)*0.010 + (vn(w*0.006) - 0.5)*0.012);
}
float edgeD(vec2 w){ vec2 lo = vec2(-3600., -3000.), hi = vec2(8000., 8200.); vec2 d = min(w - lo, hi - w); return min(d.x, d.y); }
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

// world-anchored item tags: number, short title, identifier
const DG = "zenodo.18436246";
const TAGS = [
  ["defame", 0.0, "01", "Demmeksa, Duula Galaa, p. 279", DG],
  ["title", T.n04, "02", "Duula Galaa, title record", "CC BY 4.0"],
  ["assim", T.n05, "03", "Duula Galaa, p. 277", DG],
  ["sult", T.n06, "04", "Duula Galaa, p. 278", DG],
  ["subj", T.n13, "05", "Duula Galaa, p. 311", DG],
  ["client", T.n15, "06", "Duula Galaa, p. 312", DG],
  ["dhal", T.n16, "07", "Duula Galaa, p. 328", DG],
  ["sovr", T.n18, "08", "Duula Galaa, p. 314", DG],
  ["equal", T.n18, "09", "Duula Galaa, p. 315", DG],
  ["assem", T.n19, "10", "Duula Galaa, p. 313", DG],
  ["marry", T.n20, "11", "Duula Galaa, p. 329", DG],
  ["agew", T.n21, "12", "Duula Galaa, p. 351", DG],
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
    c.globalAlpha = a * (1 - 0.75 * cmpDim(t));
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

// the ledger: the three stories, the one under test, and the verdicts as they are written in
function ledger(c, t) {
  const k = eo(seg(t, LEDGER.t0, LEDGER.t0 + 0.5)),
    out = seg(t, LEDGER.t1, LEDGER.t1 + 0.4);
  if (k <= 0 || out >= 1) return;
  const x = 56,
    y = 128,
    w = 560,
    rh = 70,
    h = 64 + STORIES.length * rh + 10;
  c.save();
  c.globalAlpha = 1 - out;
  wipe(c, x - 4, y - 4, w + 8, h + 8, k);
  plate(c, x, y, w, h, 1.1);
  c.fillStyle = SIG;
  c.fillRect(x, y, 3, h);
  text(c, "lg-h", "THREE STORIES · TESTED", x + 28, y + 42, "500 20px PM", "#a9b6ff");
  const cur = curStory(t);
  STORIES.forEach((s, i) => {
    const yy = y + 64 + i * rh,
      on = i === cur,
      v = eo(seg(t, s.vt, s.vt + 0.45));
    c.save();
    c.globalAlpha *= on ? 1 : 0.66;
    if (on) {
      c.fillStyle = "rgba(46,75,255,0.35)";
      c.fillRect(x + 12, yy - 2, w - 24, rh - 8);
      c.fillStyle = SIG;
      c.fillRect(x + 12, yy - 2, 5, rh - 8);
    }
    text(c, `lg-n${i}`, String(i + 1), x + 32, yy + 30, "500 22px PM", "#8fa0ff");
    text(c, `lg-${i}`, `“${s.txt}”`, x + 62, yy + 30, "500 24px PS", WHITE);
    if (v > 0) {
      // the story struck through, the record's answer under it
      c.font = "500 24px PS";
      const tw = c.measureText(`“${s.txt}”`).width;
      line(c, [x + 60, yy + 22], [x + 60 + tw * v, yy + 22], 2, "rgba(250,250,247,0.75)");
      c.globalAlpha *= v;
      text(c, `lg-v${i}`, `→ ${s.v}`, x + 62, yy + 56, "500 21px PM", "#c3ccff");
    }
    c.restore();
  });
  c.restore();
}

// marks on the pages (world-anchored; hidden under the loupe): a pen line under each lit line
function tableMarks(c, t, st) {
  const cam = st.cam;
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

// the mirror: the Mongols beside the Oromo, a row at a time (this film's comparison, not the author's)
const cmpDim = (t) =>
  ss(seg(t, CMP.t0 - 0.4, CMP.t0 + 0.4)) * (1 - ss(seg(t, CMP.t1 - 0.2, CMP.t1 + 0.4)));
const CMP_ROWS = [
  ["PEOPLE", "steppe herders, few cities", "herders and farmers, no capital"],
  ["ASSEMBLY", "the kurultai chose the khan", "the Caffee, every eight years"],
  ["LAW", "the Yassa", "Heera Gadaa"],
  ["ARMY", "units of 10, 100, 1,000", "classes on an eight-year calendar"],
  ["CONQUEST", "among the most violent in history", "violent, as on every side"],
  ["AFTER", "took on the faiths of Persia, China", "frontier groups absorbed"],
  ["REMEMBERED", "the violence, and law and trade", "by the same rule?"],
];
function compare(c, t) {
  const k = eo(seg(t, CMP.t0, CMP.t0 + 0.5)),
    out = seg(t, CMP.t1, CMP.t1 + 0.4);
  if (k <= 0 || out >= 1) return;
  const x = 680,
    y = 74,
    w = 1184,
    rh = 74,
    c0 = x + 30,
    c1 = x + 230,
    c2 = x + 700;
  const h = 150 + CMP_ROWS.length * rh + 70;
  c.save();
  c.globalAlpha = 1 - out;
  wipe(c, x - 4, y - 4, w + 8, h + 8, k);
  plate(c, x, y, w, h, 1.15);
  c.fillStyle = SIG;
  c.fillRect(x, y, 4, h);
  text(
    c,
    "cm-h",
    "A COMPARISON · THIS FILM'S, NOT THE AUTHOR'S",
    c0,
    y + 50,
    "500 21px PM",
    "#a9b6ff",
  );
  const hm = eo(seg(t, CMP_M[0] - 0.4, CMP_M[0])),
    ho = eo(seg(t, CMP_O[0], CMP_O[0] + 0.4));
  if (hm > 0) {
    c.save();
    c.globalAlpha *= hm;
    text(c, "cm-m", "MONGOLS · 13th c.", c1, y + 112, "600 34px SF", WHITE);
    c.restore();
  }
  if (ho > 0) {
    c.save();
    c.globalAlpha *= ho;
    text(c, "cm-o", "OROMO · 16th c.", c2, y + 112, "600 34px SF", WHITE);
    c.restore();
  }
  line(c, [c0, y + 134], [x + w - 30, y + 134], 1.5, "rgba(250,250,247,0.25)");
  CMP_ROWS.forEach(([lab, m, o], i) => {
    const yy = y + 150 + i * rh,
      a = eo(seg(t, CMP_M[i], CMP_M[i] + 0.35)),
      b = eo(seg(t, CMP_O[i], CMP_O[i] + 0.35));
    if (a <= 0) return;
    c.save();
    c.globalAlpha *= a;
    text(c, `cm-l${i}`, lab, c0, yy + 44, "500 19px PM", "#8fa0ff");
    text(c, `cm-a${i}`, m, c1, yy + 44, "500 26px PS", WHITE);
    if (b > 0) {
      c.globalAlpha *= b;
      const last = i === CMP_ROWS.length - 1;
      if (last) {
        c.fillStyle = SIG;
        c.beginPath();
        c.roundRect(c2 - 14, yy + 10, 440, 50, 3);
        c.fill();
      }
      text(c, `cm-b${i}`, o, c2, yy + 44, last ? "600 28px PS" : "500 26px PS", WHITE);
    }
    c.restore();
  });
  text(
    c,
    "cm-s",
    "general history · Demmeksa's chapters do not discuss the Mongols",
    c0,
    y + h - 26,
    "400 18px PM",
    DIMW,
  );
  c.restore();
}

// what the record shows, and where it comes from (the whole table)
const SRC = [
  ["Demmeksa, Duula Galaa (2018), in New Order in East Africa", "doi 10.5281/zenodo.18436246"],
  ["quoted there: Hassen 1990 · Atsme Giyorgis (Tafla 1987)", "Cerulli 1922 · Bermudez"],
  ["the Mongol comparison: general history, not the author's", "CC BY 4.0"],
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
  text(c, "su-h", "PART 4 · WHAT THE RECORD SHOWS", x + 50, y + 66, "500 24px PM", "#a9b6ff");
  const ITEMS = [
    ["land contested for centuries", "land"],
    ["a way for outsiders to become Oromo", "way"],
    ["absorption in both directions", "absorption"],
    ["real limits", "real"],
    ["a rule applied unevenly", "rule"],
  ];
  ITEMS.forEach(([s, w0], i) => {
    const ti = wt("n33", w0, 0.05 + 0.2 * i) - 0.1,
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
    c.roundRect(x + 50, y + h - 96, 720, 58, 3);
    c.fill();
    text(
      c,
      "su-next",
      "NEXT · PART 5 · KINGDOMS AND CONQUEST",
      x + 74,
      y + h - 57,
      "500 26px PM",
      WHITE,
    );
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
    D.def.full + 0.3,
    D.def.rise + 0.3,
    [
      H_("A WHOLE NATION DEFAMED"),
      BIG("“traitors, pagan, and cruel”"),
      SUB("after a war in Shewa, c. 1529: one historian's account (Jiksa),"),
      SUB("given in the chapter with caution"),
    ],
    "Duula Galaa, p. 279",
    "def",
  ],
  [
    T.n05 + 1.2,
    E.n05 + 0.6,
    [H_("BEFORE 1522"), BIG("a frontier of expanding powers", 40)],
    "Duula Galaa, pp. 277–278",
    "b15",
  ],
  [
    PA.zag.t0 - 0.2,
    E.n06 + 0.6,
    [
      H_("AKSUM · ZAGWE · c. 100–1270"),
      BIG("expansion south"),
      SUB("“including into the Oromo land”: the author's reading"),
    ],
    "Duula Galaa, pp. 277–278",
    "zag",
  ],
  [
    T.n07 + 1.0,
    E.n07 + 0.6,
    [
      H_("SEVEN SULTANATES · 14TH CENTURY"),
      MID("Ifat · Dawwaro · Arbabini · Hadiya"),
      MID("Sharka · Bali · Darra"),
    ],
    "Duula Galaa, p. 278, after Delebo",
    "sev",
  ],
  [
    T.n08 + 1.0,
    E.n08 + 0.6,
    [
      H_("AMDE TSION · r. 1314–1344"),
      BIG("the first great expansion south", 40),
      SUB("annexed Oromo communities, after Mohammed Hassen 1990"),
    ],
    "Duula Galaa, p. 278",
    "amd",
  ],
  [
    T.n10 + 1.0,
    E.n10 + 0.6,
    [
      H_("BEFORE THE WARS · 1540s"),
      BIG("a marriage alliance"),
      SUB("a Galaan chief and the aunt of Emperor Galawdewos"),
      SUB("reported by Bermudez"),
    ],
    "Duula Galaa, p. 278, after Gidada 2016",
    "aun",
  ],
  [
    T.n11 + 1.0,
    E.n11 + 0.6,
    [
      H_("THE ADAL WAR · 1529–1543"),
      BIG("Ahmad Gragn"),
      SUB("most of the Christian highlands overrun · both sides exhausted"),
    ],
    "Duula Galaa, p. 279 · general history",
    "adl",
  ],
  [
    T.n13 + 1.2,
    E.n13 + 0.6,
    [H_("THE SECOND STORY"), BIG("conquest, killing,"), BIG("and a way in")],
    "Duula Galaa, pp. 311–315, 327–329",
    "s2",
  ],
  [
    T.n14 + 1.0,
    E.n14 + 0.6,
    [H_("GABBARO"), BIG("“subjects”"), SUB("under Gadaa law, without a full voice in it")],
    "Duula Galaa, p. 311",
    "gab",
  ],
  [
    T.n15 + 1.0,
    E.n15 + 0.6,
    [H_("ARTISANS"), BIG("“not enslaved but clients”", 40), SUB("Cerulli, 1922, quoted")],
    "Duula Galaa, p. 312",
    "art",
  ],
  [
    D.eq.full + 0.3,
    D.eq.rise + 0.3,
    [
      H_("TENS OF THOUSANDS · THE AUTHOR'S ESTIMATE"),
      BIG("“equally Oromo"),
      BIG("as those born to Oromo”"),
    ],
    "Duula Galaa, p. 315",
    "eq",
  ],
  [
    T.n19 + 1.0,
    E.n19 + 0.6,
    [
      H_("EARLY 1600s · THE GABBARO"),
      BIG("their own assembly"),
      SUB("a second Caffee · Hassen 1990, pp. 65, 69"),
    ],
    "Duula Galaa, p. 313",
    "asm",
  ],
  [
    T.n20 + 1.0,
    E.n20 + 0.6,
    [
      H_("c. 1578 · GADAA BIRMAJII"),
      BIG("cross-marriage allowed"),
      SUB("with former enemies at peace · after Atsme Giyorgis"),
    ],
    "Duula Galaa, p. 329",
    "mar",
  ],
  [
    T.n22 + 0.6,
    E.n22 + 0.8,
    [H_("BOTH DIRECTIONS"), BIG("the record of a frontier", 40), SUB("not of an extermination")],
    "Duula Galaa, pp. 311–351",
    "bd",
  ],
  [
    T.n23 + 1.0,
    E.n23 + 0.6,
    [
      H_("THE LIMITS"),
      BIG("absorption is not equality", 40),
      SUB("gabbaro waited generations · artisans “a lower caste”"),
    ],
    "Duula Galaa, p. 312",
    "lim",
  ],
  [
    T.n24 + 1.0,
    E.n24 + 0.6,
    [
      H_("THE AUTHOR'S ARGUMENT · DEBATED"),
      BIG("no slavery under full Gadaa", 40),
      SUB("slavery took root only in the 19th century, he argues"),
    ],
    "Duula Galaa, pp. 313–315",
    "slv",
  ],
  [
    D.moo.full + 0.3,
    D.moo.rise + 0.3,
    [
      H_("THE LATER RECORD · 19TH CENTURY"),
      BIG("“the making and the trading"),
      BIG("of slaves”"),
      SUB("some Oromo kings (Mootii) and traders, with Arab and"),
      SUB("Abyssinian partners"),
    ],
    "Duula Galaa, p. 315",
    "moo",
  ],
  [
    T.n26 + 1.0,
    E.n26 + 0.6,
    [
      H_("SUSENYOS · r. 1607–1632"),
      BIG("“cruelty to the ‘art’"),
      BIG("of government”"),
      SUB("the Agaw ruined in his wars on the Oromo · Hassen 1990"),
    ],
    "Duula Galaa, p. 351",
    "cru",
  ],
];

// ---------------- the map sheet (world-anchored, drawn over the table) ----------------
const KC = "#2e4bff", // the kingdom
  SC = "#0f766e", // the sultanates, Adal
  OC = "#b45309"; // the Oromo
const sceneDimAt = (t) =>
  0.4 * ss(seg(t, E.n04 + 0.2, E.n04 + 0.8)) * (1 - ss(seg(t, T.n05 + 0.3, T.n05 + 0.9))) +
  0.32 * ss(seg(t, T.n33, T.n33 + 0.6)) * (1 - ss(seg(t, OFF - 0.3, OFF))) +
  0.42 * cmpDim(t);
function halo(c, s, x, y, font, col, align = "left") {
  c.font = font;
  c.textAlign = align;
  c.lineJoin = "round";
  c.strokeStyle = "rgba(244,240,231,0.92)";
  c.lineWidth = 9;
  c.strokeText(s, x, y);
  c.fillStyle = col;
  c.fillText(s, x, y);
  c.textAlign = "left";
}
function qpt(p0, p1, p2, u) {
  const a = (1 - u) * (1 - u),
    b = 2 * (1 - u) * u,
    d = u * u;
  return [a * p0[0] + b * p1[0] + d * p2[0], a * p0[1] + b * p1[1] + d * p2[1]];
}
// a curved arrow in map coordinates (lon, lat), drawn up to `u` of its length
function mArrow(c, a, m, b, u, col, lw = 7) {
  if (u <= 0) return;
  const p0 = mapL(...a),
    p1 = mapL(...m),
    p2 = mapL(...b);
  const n = 40,
    pts = [];
  for (let i = 0; i <= n * u; i++) pts.push(qpt(p0, p1, p2, i / n));
  const e = qpt(p0, p1, p2, u);
  pts.push(e);
  c.strokeStyle = col;
  c.lineWidth = lw;
  c.lineCap = "round";
  c.beginPath();
  pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p)));
  c.stroke();
  const q = qpt(p0, p1, p2, Math.max(0, u - 0.04)),
    ang = Math.atan2(e[1] - q[1], e[0] - q[0]),
    hs = lw * 4.2;
  c.fillStyle = col;
  c.beginPath();
  c.moveTo(e[0] + Math.cos(ang) * hs * 0.5, e[1] + Math.sin(ang) * hs * 0.5);
  c.lineTo(e[0] + Math.cos(ang + 2.5) * hs, e[1] + Math.sin(ang + 2.5) * hs);
  c.lineTo(e[0] + Math.cos(ang - 2.5) * hs, e[1] + Math.sin(ang - 2.5) * hs);
  c.closePath();
  c.fill();
}
function mDot(c, lon, lat, a, col, label, dx = 18, dy = 12, align = "left", font = "500 38px PS") {
  if (a <= 0) return;
  const p = mapL(lon, lat);
  c.save();
  c.globalAlpha *= a;
  c.fillStyle = col;
  c.beginPath();
  c.arc(p[0], p[1], 10 + 8 * (1 - a), 0, Math.PI * 2);
  c.fill();
  if (label) halo(c, label, p[0] + dx, p[1] + dy, font, col, align);
  c.restore();
}
function mText(c, s, lon, lat, a, col, font = "500 34px PS", align = "left") {
  if (a <= 0) return;
  const p = mapL(lon, lat);
  c.save();
  c.globalAlpha *= a;
  halo(c, s, p[0], p[1], font, col, align);
  c.restore();
}
function mEll(c, lon, lat, rx, ry, col, fill, dash, a, lw = 5) {
  if (a <= 0) return;
  const p = mapL(lon, lat);
  c.save();
  c.globalAlpha *= a;
  c.beginPath();
  c.ellipse(p[0], p[1], rx * MAP.S, ry * MAP.S, 0, 0, Math.PI * 2);
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (col) {
    c.setLineDash(dash || []);
    c.strokeStyle = col;
    c.lineWidth = lw;
    c.stroke();
    c.setLineDash([]);
  }
  c.restore();
}
const grow = (t, t0, d = 1.6) => ss(seg(t, t0, t0 + d));
const fadeIn = (t, t0) => eo(seg(t, t0, t0 + 0.45));
function drawMap(c, t, st) {
  const cam = st.cam,
    z = cam.z,
    o = w2s(MAP.c, cam),
    R = 1150 * z;
  if (o[0] + R < 0 || o[0] - R > W || o[1] + R < 0 || o[1] - R > H) return;
  const L = lightAt(t),
    hw2 = MAP.w / 2,
    hh = MAP.h / 2;
  c.save();
  c.translate(o[0], o[1]);
  c.rotate(cam.th + (MAP.r * Math.PI) / 180);
  c.scale(z, z);
  // the sheet, with its shadow on the table
  c.save();
  c.shadowColor = "rgba(0,0,0,0.30)";
  c.shadowBlur = 26;
  c.shadowOffsetY = 10;
  const pl = Math.round(244 * L),
    pl2 = Math.round(240 * L),
    pl3 = Math.round(231 * L);
  c.fillStyle = `rgb(${pl},${pl2},${pl3})`;
  c.fillRect(-hw2, -hh, MAP.w, MAP.h);
  c.restore();
  // the map frame
  const f0 = mapL(32.7, 17.5),
    f1 = mapL(47.8, 1.7);
  c.save();
  c.beginPath();
  c.rect(f0[0], f0[1], f1[0] - f0[0], f1[1] - f0[1]);
  c.clip();
  c.fillStyle = "#d6e0e5";
  c.fillRect(f0[0], f0[1], f1[0] - f0[0], f1[1] - f0[1]);
  c.beginPath();
  for (const ring of HORN_LAND)
    ring.forEach((p, i) => (i ? c.lineTo(...mapL(p[0], p[1])) : c.moveTo(...mapL(p[0], p[1]))));
  c.fillStyle = "#f2ede1";
  c.fill("evenodd");
  c.strokeStyle = "rgba(40,44,48,0.75)";
  c.lineWidth = 2.6;
  c.stroke();
  // lakes (outlines approximate)
  mEll(c, 37.3, 12.0, 0.3, 0.36, "rgba(40,44,48,0.6)", "#d6e0e5", null, 1, 2);
  mEll(c, 36.05, 3.6, 0.16, 1.0, "rgba(40,44,48,0.6)", "#d6e0e5", null, 1, 2);
  // graticule
  c.strokeStyle = "rgba(40,60,80,0.14)";
  c.lineWidth = 1.5;
  for (let lo = 35; lo <= 45; lo += 5) {
    c.beginPath();
    c.moveTo(...mapL(lo, 17.5));
    c.lineTo(...mapL(lo, 1.7));
    c.stroke();
  }
  for (let la = 5; la <= 15; la += 5) {
    c.beginPath();
    c.moveTo(...mapL(32.7, la));
    c.lineTo(...mapL(47.8, la));
    c.stroke();
  }
  const sea = "italic 400 34px SF";
  mText(c, "Red Sea", 41.2, 14.9, 1, "rgba(50,80,100,0.75)", sea);
  mText(c, "Gulf of Aden", 45.0, 12.35, 1, "rgba(50,80,100,0.75)", sea);
  mText(c, "Indian Ocean", 47.6, 3.0, 1, "rgba(50,80,100,0.75)", sea, "right");
  mText(c, "ARABIA", 44.6, 15.2, 1, "rgba(40,44,48,0.45)", "500 30px PM");
  mText(c, "L. Tana", 36.9, 12.0, 1, "rgba(50,80,100,0.8)", "italic 400 26px SF", "right");
  // layers
  // 1. Aksum and the Zagwe: the kingdom expanding south
  mArrow(c, [38.8, 13.85], [38.2, 12.8], [38.85, 11.05], grow(t, ML.zagwe), KC);
  mDot(c, 38.72, 14.12, fadeIn(t, ML.aksum), KC, "Aksum", 22, 12);
  mDot(c, 39.04, 12.03, fadeIn(t, ML.zagwe + 0.6), KC, "Lalibela · the Zagwe", 22, 12);
  mText(
    c,
    "expanding south, c. 100–1270",
    39.5,
    13.1,
    fadeIn(t, ML.zagwe + 0.9),
    KC,
    "500 30px PS",
  );
  // 2. the sultanates (approximate)
  const sa = fadeIn(t, ML.sult),
    pulse = 1 + 1.4 * Math.sin(Math.PI * seg(t, ML.annex, ML.annex + 1.2));
  mEll(c, 40.3, 8.7, 1.9, 1.5, SC, "rgba(15,118,110,0.10)", [16, 12], sa, 5 * pulse);
  mText(c, "SEVEN SULTANATES (approx.)", 42.4, 7.95, sa, SC, "500 30px PM");
  mText(c, "Ifat · Dawwaro · Arbabini", 42.4, 7.5, sa, SC, "400 30px PS");
  mText(c, "Hadiya · Sharka · Bali · Darra", 42.4, 7.1, sa, SC, "400 30px PS");
  // 3. Amde Tsion
  const ag = grow(t, ML.amde, 1.8);
  mArrow(c, [39.4, 11.3], [38.7, 10.2], [38.8, 8.3], ag, KC, 9);
  mArrow(c, [39.6, 11.2], [40.4, 10.6], [40.9, 9.5], ag, KC, 9);
  mText(
    c,
    "Amde Tsion, 1314–1344",
    38.35,
    9.6,
    fadeIn(t, ML.amde + 0.6),
    KC,
    "600 34px PS",
    "right",
  );
  // 4. the Oromo in the south, and what is debated
  mEll(c, 39.6, 5.7, 1.7, 0.95, null, "rgba(180,83,9,0.16)", null, fadeIn(t, ML.oromo));
  mText(
    c,
    "OROMO · southern highlands",
    39.6,
    5.75,
    fadeIn(t, ML.oromo),
    OC,
    "500 32px PM",
    "center",
  );
  const da = fadeIn(t, ML.deb);
  if (da > 0) {
    const b0 = mapL(36.4, 9.4),
      b1 = mapL(41.9, 7.0);
    c.save();
    c.globalAlpha *= da * 0.8;
    c.beginPath();
    c.rect(b0[0], b0[1], b1[0] - b0[0], b1[1] - b0[1]);
    c.clip();
    c.strokeStyle = "rgba(180,83,9,0.45)";
    c.lineWidth = 4;
    for (let x = b0[0] - 400; x < b1[0]; x += 34) {
      c.beginPath();
      c.moveTo(x, b1[1]);
      c.lineTo(x + (b1[1] - b0[1]), b0[1]);
      c.stroke();
    }
    c.restore();
    mText(c, "how far north before 1500: debated", 36.5, 6.6, da, OC, "500 30px PS");
  }
  const dp = Math.sin(Math.PI * seg(t, ML.dir, ML.dir + 1.6));
  if (dp > 0) {
    c.save();
    c.globalAlpha *= dp;
    mArrow(c, [38.8, 13.85], [38.2, 12.8], [38.85, 11.05], 1, KC, 16);
    mArrow(c, [39.4, 11.3], [38.7, 10.2], [38.8, 8.3], 1, KC, 16);
    c.restore();
  }
  mText(
    c,
    "the earlier expansion ran south",
    35.6,
    15.7,
    fadeIn(t, ML.dir + 0.3),
    KC,
    "600 32px PS",
  );
  // 5. Adal
  mDot(c, 42.12, 9.31, fadeIn(t, ML.adal), SC, "Harar · Adal", 22, 12);
  const og = grow(t, ML.over, 2.2);
  mArrow(c, [41.9, 9.5], [40.6, 10.3], [39.3, 9.8], og, SC, 10);
  mArrow(c, [41.9, 9.6], [40.4, 12.0], [38.2, 12.3], og, SC, 10);
  mText(c, "Ahmad Gragn, 1529–1543", 42.5, 10.55, fadeIn(t, ML.over + 0.5), SC, "600 34px PS");
  const wa = fadeIn(t, ML.wd);
  if (wa > 0) {
    const p = mapL(37.75, 11.75);
    c.save();
    c.globalAlpha *= wa;
    c.strokeStyle = SC;
    c.lineWidth = 7;
    c.beginPath();
    c.moveTo(p[0] - 18, p[1] - 18);
    c.lineTo(p[0] + 18, p[1] + 18);
    c.moveTo(p[0] + 18, p[1] - 18);
    c.lineTo(p[0] - 18, p[1] + 18);
    c.stroke();
    c.restore();
    mText(c, "Wayna Daga, 1543", 37.4, 11.3, wa, SC, "500 30px PS", "right");
  }
  // 6. the vacuum, and the Oromo advance
  mEll(c, 38.9, 10.6, 2.1, 1.7, null, "rgba(40,44,48,0.10)", null, fadeIn(t, ML.vac));
  mText(
    c,
    "both sides exhausted",
    37.2,
    10.35,
    fadeIn(t, ML.vac),
    "rgba(40,44,48,0.8)",
    "italic 400 32px SF",
    "center",
  );
  const vg = (d) => grow(t, ML.adv + d, 2.0);
  mArrow(c, [39.4, 6.5], [38.7, 8.6], [39.4, 11.4], vg(0), OC, 10);
  mArrow(c, [39.9, 6.5], [40.9, 7.6], [41.4, 9.0], vg(0.4), OC, 10);
  mArrow(c, [39.1, 6.5], [37.9, 7.4], [37.1, 9.5], vg(0.8), OC, 10);
  mText(
    c,
    "Oromo, from the 1520s",
    36.9,
    6.05,
    fadeIn(t, ML.adv + 0.6),
    OC,
    "600 34px PS",
    "right",
  );
  c.restore(); // clip
  // frame and title block
  c.strokeStyle = "rgba(21,23,26,0.8)";
  c.lineWidth = 2.5;
  c.strokeRect(f0[0], f0[1], f1[0] - f0[0], f1[1] - f0[1]);
  text(c, null, "THE HORN · c. 100–1550", f0[0], f0[1] - 34, "500 40px PM", INK);
  text(
    c,
    null,
    "schematic · places approximate · coast: Natural Earth",
    f1[0],
    f0[1] - 34,
    "400 24px PM",
    "rgba(21,23,26,0.6)",
    { align: "right" },
  );
  for (const lo of [35, 40, 45])
    text(c, null, `${lo}°E`, mapL(lo, 1.7)[0], f1[1] + 34, "400 22px PM", "rgba(21,23,26,0.55)", {
      align: "center",
    });
  for (const la of [5, 10, 15])
    text(
      c,
      null,
      `${la}°N`,
      f1[0] + 14,
      mapL(47.8, la)[1] + 8,
      "400 22px PM",
      "rgba(21,23,26,0.55)",
    );
  const dim = sceneDimAt(t);
  if (dim > 0) {
    c.fillStyle = `rgba(0,0,0,${dim})`;
    c.fillRect(-hw2, -hh, MAP.w, MAP.h);
  }
  c.restore();
}

// ---------------- archive prints ----------------
const PIM = {};
const PRINT_LOAD = [...new Set(PRINTS.map((p) => p.img))].map((f) =>
  img("assets/prints/" + f).then((im) => {
    PIM[f] = im;
  }),
);
const backOut = (u) => {
  const s = 1.4;
  u = clamp(u, 0, 1) - 1;
  return u * u * ((s + 1) * u + s) + 1;
};
function prints(c, t) {
  PRINTS.forEach((p, i) => {
    if (t < p.t0 || t > p.t1 + 0.7) return;
    const im = PIM[p.img];
    if (!im) return;
    const Lz = p.zone === "L";
    const zone = Lz ? { x: 56, y: 444, w: 580, h: 506 } : { x: 1150, y: 452, w: 712, h: 500 };
    const pad = 16,
      capH = 70;
    const s = Math.min((zone.w - 2 * pad) / im.width, (zone.h - 2 * pad - capH) / im.height);
    const iw = im.width * s,
      ih = im.height * s;
    c.font = "500 22px PS";
    const cw1 = c.measureText(p.cap).width;
    c.font = "400 16px PM";
    const cw = Math.max(cw1, c.measureText(p.sub).width);
    const pw = Math.min(zone.w, Math.max(iw + 2 * pad, cw + 2 * pad + 8)),
      ph = ih + 2 * pad + capH;
    const cx = Lz ? zone.x + pw / 2 : zone.x + zone.w - pw / 2,
      cy = zone.y + ph / 2;
    const ein = backOut(seg(t, p.t0, p.t0 + 0.75)),
      eout = ss(seg(t, p.t1, p.t1 + 0.6)),
      sg = Lz ? -1 : 1,
      r0 = i % 2 ? 1.4 : -1.2;
    const dx = sg * 760 * Math.pow(eout, 1.6),
      dy = (1 - ein) * 620;
    const rr = r0 + (1 - ein) * 8 * sg + eout * 6 * sg;
    c.save();
    c.translate(cx + dx, cy + dy);
    c.rotate((rr * Math.PI) / 180);
    c.save();
    c.shadowColor = "rgba(0,0,0,0.42)";
    c.shadowBlur = 30;
    c.shadowOffsetY = 14 + 10 * (1 - ein);
    c.fillStyle = "#f6f3ec";
    c.fillRect(-pw / 2, -ph / 2, pw, ph);
    c.restore();
    const k = 1 + 0.07 * seg(t, p.t0, p.t1 + 0.6),
      ix = -iw / 2,
      iy = -ph / 2 + pad;
    c.save();
    c.beginPath();
    c.rect(ix, iy, iw, ih);
    c.clip();
    c.drawImage(im, ix - (iw * (k - 1)) / 2, iy - ih * (k - 1) * 0.35, iw * k, ih * k);
    c.restore();
    c.strokeStyle = "rgba(21,23,26,0.18)";
    c.lineWidth = 1;
    c.strokeRect(ix, iy, iw, ih);
    text(c, null, p.cap, -pw / 2 + pad + 4, ph / 2 - 40, "500 22px PS", INK);
    text(c, null, p.sub, -pw / 2 + pad + 4, ph / 2 - 15, "400 16px PM", "rgba(21,23,26,0.62)");
    c.restore();
  });
}

// ---------------- ways in: a clan, and those who join it ----------------
const CLAN = Array.from({ length: 34 }, (_, i) => {
  const r = 128 * Math.sqrt((i + 0.5) / 34),
    a = i * 2.39996;
  return [r * Math.cos(a), r * Math.sin(a)];
});
function waysCard(c, t) {
  const t0 = T.n18 + 0.3,
    t1 = D.eq.drop + 0.2;
  const k = eo(seg(t, t0, t0 + 0.5)),
    out = seg(t, t1, t1 + 0.4);
  if (k <= 0 || out >= 1) return;
  const x = CX,
    y = 74,
    w = CW,
    h = 560,
    cx = x + 210,
    cy = y + 300;
  c.save();
  c.globalAlpha = 1 - out;
  wipe(c, x - 4, y - 4, w + 8, h + 8, k);
  plate(c, x, y, w, h, 1.1);
  c.fillStyle = SIG;
  c.fillRect(x, y, 3, h);
  text(c, "wy-h", "WAYS IN · BECOMING OROMO", x + 30, y + 52, "500 22px PM", "#a9b6ff");
  c.strokeStyle = "rgba(250,250,247,0.55)";
  c.lineWidth = 2;
  c.beginPath();
  c.arc(cx, cy, 158, 0, Math.PI * 2);
  c.stroke();
  text(c, "wy-c", "a clan (gosa)", cx, cy + 200, "500 22px PS", DIMW, { align: "center" });
  const members = 22,
    groups = [4, 5, 1];
  for (let i = 0; i < members; i++) {
    c.fillStyle = "#8fa0ff";
    c.beginPath();
    c.arc(cx + CLAN[i][0], cy + CLAN[i][1], 9, 0, Math.PI * 2);
    c.fill();
  }
  const rows = [
    ["moggaasaa", "a family adopted into a clan"],
    ["Oromsuu", "naturalization"],
    ["guddifachaa", "the adoption of individuals"],
  ];
  let slot = members;
  rows.forEach(([nm, sub], i) => {
    const ry = y + 160 + i * 128,
      a = eo(seg(t, WAYS[i], WAYS[i] + 0.35));
    if (a > 0) {
      c.save();
      c.globalAlpha *= a;
      text(c, `wy-${i}`, nm, x + 430, ry, "600 32px SF", WHITE);
      text(c, `wy-s${i}`, sub, x + 430, ry + 32, "400 20px PS", DIMW);
      c.restore();
    }
    for (let j = 0; j < groups[i]; j++, slot++) {
      const u = ss(seg(t, WAYS[i] + 0.5 + j * 0.12, WAYS[i] + 1.5 + j * 0.12));
      if (a <= 0) continue;
      const sx = x + 400 + j * 14,
        sy = ry - 10 + (j % 2) * 12,
        ex = cx + CLAN[slot][0],
        ey = cy + CLAN[slot][1];
      const mx = (sx + ex) / 2,
        my = Math.min(sy, ey) - 60;
      const px = (1 - u) * (1 - u) * sx + 2 * (1 - u) * u * mx + u * u * ex,
        py = (1 - u) * (1 - u) * sy + 2 * (1 - u) * u * my + u * u * ey;
      const g = Math.round(lerp(215, 143, u)),
        gg = Math.round(lerp(210, 160, u));
      c.save();
      c.globalAlpha *= a;
      c.fillStyle = `rgb(${g},${gg},255)`;
      c.beginPath();
      c.arc(px, py, 9, 0, Math.PI * 2);
      c.fill();
      c.restore();
    }
  });
  const fe = eo(seg(t, D.eq.drop - 1.6, D.eq.drop - 1.2));
  if (fe > 0) {
    c.save();
    c.globalAlpha *= fe;
    text(
      c,
      "wy-f",
      "the same rights, in the chapter's account",
      x + 430,
      y + h - 72,
      "500 21px PS",
      "#c3ccff",
    );
    c.restore();
  }
  text(c, "wy-src", "Duula Galaa, p. 314", x + 30, y + h - 24, "400 18px PM", DIMW);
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
  drawMap(c, t, st);
  tableTags(c, t, st);
  tableMarks(c, t, st);
  c.restore();
  lensMarks(c, t, st);
  prints(c, t);
  for (const [t0, t1, rows, src, id] of CARDS) card(c, t, t0, t1, CX, 74, CW, rows, src, id);
  listCard(c, t, {
    id: "st",
    t0: T.n02 - 0.2,
    t1: E.n02 + 0.6,
    head: "THREE STORIES, TOLD FOR CENTURIES",
    rows: STORIES.map((s, i) => [`${i + 1} · “${s.txt}”`, s.t0]),
    rh: 64,
    font: "500 30px PS",
  });
  listCard(c, t, {
    id: "deb",
    t0: T.n09 + 0.3,
    t1: E.n09 + 0.6,
    head: "WHAT IS DEBATED, AND WHAT IS NOT",
    rows: [
      ["how far north the Oromo lived before 1500", DEB[0], "debated"],
      ["which way the earlier expansion ran", DEB[1], "south: the kingdom was expanding"],
    ],
    rh: 84,
    font: "500 27px PS",
    src: "Duula Galaa, pp. 277–279",
  });
  listCard(c, t, {
    id: "vac",
    t0: T.n12 + 0.3,
    t1: E.n12 + 0.7,
    head: "THE VACUUM AFTER ADAL",
    rows: [
      ["explains the speed of the advance", VAC[0]],
      ["not the only cause of the kingdom's losses", VAC[1]],
    ],
    rh: 66,
    font: "500 27px PS",
    foot: ["Adal had taken much of the highlands first", VAC[2]],
  });
  listCard(c, t, {
    id: "mog",
    t0: T.n16 + 1.0,
    t1: E.n17 + 0.7,
    head: "MOGGAASAA · ADOPTION INTO A CLAN",
    rows: [
      ["dhalataa", WORDS[0], "“sons” · the same rights as those born to the clan"],
      ["ilmaan gosaa", WORDS[1], "“sons of the clan” · the Maccaa term"],
      ["yaabbataa", WORDS[2], "“riders” · adopted men in the cavalry"],
    ],
    rh: 84,
    font: "600 32px SF",
    src: "Duula Galaa, p. 328, after Hassen 1990, pp. 63–64",
  });
  waysCard(c, t);
  listCard(c, t, {
    id: "ks",
    t0: T.n21 + 0.4,
    t1: E.n21 + 0.6,
    head: "FROM THE KINGDOM'S SIDE",
    rows: [
      ["Sarsa Dengel settles friendly Oromo", KSIDE[0], "in Gojjam and Dembia · after Etefa 2012"],
      ["Oromo soldiers in Susenyos's army", KSIDE[1], "“an important part of the royal army”"],
    ],
    rh: 84,
    font: "500 27px PS",
    src: "Duula Galaa, pp. 329, 351",
  });
  compare(c, t);
  titleCard(c, t);
  tracker(c, t);
  ledger(c, t);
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
  text(c, "ti0", "THE RECORD · PART 4", x + 70, y + 84, "500 28px PM", "#8fa0ff");
  text(c, "ti1", "The Myths", x + 66, y + 196, "600 112px SF", WHITE);
  text(c, "ti2", "Three stories, tested against the record", x + 70, y + 268, "400 32px PS", DIMW);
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
  gl.uniform1f(U("uSceneDim"), sceneDimAt(t));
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
  await Promise.all(PRINT_LOAD); // the archive prints
  window.SUBCHECK_CUES = CUES;
}
load().then(() => {
  window.render(0);
  window.READY = true;
});
