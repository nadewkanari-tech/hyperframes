// The Record, Part 5: Kingdoms and Conquest — Archive Light Table. render(t) for the whole film.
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
// three rows, read as a snake: left to right, right to left, left to right
const PG = [1200, 1800],
  PS = [1220, 1800]; // single-page scans (Background to Self-determination)
const IT = {
  bruce: { c: [0, 0], r: -1.5, k: 1, size: PG, tex: "bruce.jpg" },
  title: { c: [1450, 30], r: 1.2, k: 0.72, size: [1654, 2339], tex: "title.jpg" },
  masters: { c: [2900, -30], r: -1.2, k: 1, size: PG, tex: "masters.jpg" },
  mootii: { c: [4350, 40], r: 1.5, k: 1, size: PG, tex: "mootii.jpg" },
  impose: { c: [4350, 2140], r: -1.3, k: 1, size: PG, tex: "impose.jpg" },
  conq: { c: [2900, 2100], r: 1.4, k: 1, size: PS, tex: "conq.jpg" },
  rifles: { c: [1450, 2150], r: -1.6, k: 1, size: PS, tex: "rifles.jpg" },
  halved: { c: [0, 2110], r: 1.2, k: 1, size: PG, tex: "halved.jpg" },
  ban: { c: [0, 4250], r: -1.4, k: 1, size: PG, tex: "ban.jpg" },
  boorana: { c: [1450, 4210], r: 1.5, k: 1, size: PG, tex: "boorana.jpg" },
  unesco: { c: [2900, 4260], r: -1.1, k: 1, size: PG, tex: "unesco.jpg" },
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
    "smp",
    "bruce",
    [
      [334, 766, 1039, 796],
      [270, 801, 348, 830],
    ],
    wt("n02", "violence", 0.7) - 0.1,
    E.n02,
  ),
  pas(
    "mas",
    "masters",
    [
      [190, 820, 1119, 849],
      [190, 854, 544, 884],
    ],
    wt("n06", "masters", 0.35) - 0.3,
    E.n06,
  ),
  pas(
    "mon",
    "mootii",
    [
      [773, 1514, 1021, 1548],
      [120, 1554, 431, 1587],
    ],
    wt("n11", "set", 0.3) - 0.1,
    wt("n11", "monarchies", 0.5, true) + 0.1,
  ),
  pas(
    "imp",
    "impose",
    [
      [731, 153, 1080, 187],
      [180, 192, 511, 226],
    ],
    wt("n13", "self", 0.2) - 0.1,
    wt("n13", "leaders", 0.45, true) + 0.1,
  ),
  pas(
    "ces",
    "impose",
    [
      [269, 351, 1080, 384],
      [180, 390, 708, 424],
    ],
    wt("n13", "under", 0.7) - 0.1,
    E.n13,
  ),
  pas("trp", "conq", [[262, 308, 673, 337]], wt("n16", "tripled", 0.85) - 0.9, E.n16),
  pas(
    "fel",
    "conq",
    [
      [951, 205, 1214, 234],
      [35, 239, 504, 269],
    ],
    T.n17 + 0.2,
    wt("n17", "fell", 0.4, true) + 0.1,
  ),
  pas(
    "rif",
    "rifles",
    [[7, 823, 735, 852]],
    wt("n18", "715", 0.5) - 0.6,
    wt("n18", "rifles", 0.65, true),
  ),
  pas("spr", "rifles", [[391, 892, 830, 921]], wt("n18", "spears", 0.88) - 0.1, E.n18),
  pas(
    "hal",
    "halved",
    [[180, 667, 719, 701]],
    wt("n21", "genocide", 0.12) - 0.6,
    wt("n21", "halved", 0.2, true) + 0.4,
  ),
  pas("apo", "conq", [[416, 205, 939, 234]], wt("n22", "first", 0.85) - 0.3, E.n22),
  pas("ban", "ban", [[567, 681, 1010, 711]], wt("n24", "menel", 0.6) - 0.1, E.n24),
  pas(
    "era",
    "halved",
    [
      [978, 1181, 1080, 1215],
      [180, 1221, 1044, 1254],
    ],
    wt("n25", "banning", 0.5) - 0.1,
    E.n25,
  ),
  pas(
    "mtw",
    "rifles",
    [[350, 1405, 703, 1435]],
    wt("n26", "banned", 0.6) - 0.1,
    wt("n26", "association", 0.85, true),
  ),
  pas(
    "jud",
    "boorana",
    [
      [496, 390, 1020, 424],
      [120, 430, 227, 463],
    ],
    wt("n27", "judgments", 0.75) - 0.1,
    E.n27,
  ),
  pas(
    "une",
    "unesco",
    [
      [1038, 446, 1080, 480],
      [180, 486, 895, 520],
    ],
    wt("n28", "indigenous", 0.6) - 0.1,
    E.n28,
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

// ---------------- the era strip: 1550-2030, an event at a time ----------------
const ERA = [
  [1770, "Bruce at Gondar", T.n01 + 0.6],
  [1600, "the advance slows", wt("n03", "1600", 0.55) - 0.1],
  [1610, "northern groups join the kingdom", T.n05 + 0.3],
  [1755, "Iyoas, an Oromo mother", wt("n07", "ioas", 0.3) - 0.1],
  [1784, "the Yejju regents", T.n08 + 0.3],
  [1853, "Ras Ali II defeated", wt("n08", "1853", 0.8) - 0.1],
  [1830, "kingdoms of the Gibe", T.n12 + 0.3],
  [1880, "Menelik's conquest", T.n16 + 0.3],
  [1888, "the great famine, 1888–1892", wt("n21", "famine", 0.65) - 0.1],
  [1896, "Adwa", T.n23 + 0.3],
  [1885, "Gadaa banned", wt("n24", "1885", 0.8) - 0.1],
  [1991, "suppressed, until 1991", wt("n25", "1991", 0.3) - 0.1],
  [1967, "the Mecha-Tulama association banned", T.n26 + 0.4],
  [2016, "UNESCO", T.n28 + 0.3],
].sort((a, b) => a[2] - b[2]);
const STRIP = { t0: T.n01 + 0.4, t1: E.n28 + 1.2 };
const curEra = (t) => ERA.filter((e) => t >= e[2]).length - 1;

// ---------------- the section tracker ----------------
const SECT = [
  { t0: T.n05 - 0.4, t1: E.n09 + 1.4, no: "1", txt: "Lords at Gondar" },
  { t0: T.n10 - 0.6, t1: E.n15 + 1.4, no: "2", txt: "Kings of their own" },
  { t0: T.n16 - 0.6, t1: E.n23 + 1.4, no: "3", txt: "The conquest" },
  { t0: T.n24 - 0.6, t1: E.n28 + 1.0, no: "4", txt: "Banned, and kept" },
];

// ---------------- beat times ----------------
const STOP = [
  wt("n03", "chronicles", 0.1) - 0.1,
  wt("n03", "prefers", 0.25) - 0.1,
  wt("n03", "something", 0.75) - 0.1,
];
// the voice's word times for the five names (speech-to-text hears them as Limuan, Jimma, Gama, Gama, Jira)
const GIBE = [
  wt("n12", "limu", 0.3) - 0.1,
  wt("n12", "jim", 0.38) - 0.1,
  wt("n12", "gama", 0.46) - 0.1,
  wt("n12", "and", 0.54) - 0.25,
  wt("n12", "jira", 0.62) - 0.1,
];
const FELL = [T.n17 + 0.3, wt("n17", "kaffa", 0.55) - 0.1, wt("n17", "harar", 0.85) - 0.2];
const NOT1 = [wt("n19", "gobana", 0.45) - 0.6, wt("n19", "jim", 0.75) - 0.3];
const NAME = [
  wt("n22", "unification", 0.35) - 0.2,
  wt("n22", "colonial", 0.65) - 0.1,
  wt("n22", "first", 0.85) - 0.2,
];

// ---------------- camera ----------------
const LR = 330,
  MAG = 2.5; // loupe radius (world) and its magnification
const left = (p, z, px = 300) => [p[0] + px / z, p[1]]; // put p left of centre, to leave room for a card
const P_ = Object.fromEntries(PAS.map((p) => [p.id, PW(p)]));
const TITLE_C = hw("title", [827, 900]);
const TABLE_C = [2175, 2120];
const D = {
  smp: { drop: wt("n02", "violence", 0.7) - 1.4, lift: E.n02 + 0.9 },
  mas: { drop: wt("n06", "masters", 0.35) - 1.6, lift: E.n06 + 0.9 },
  rif: { drop: wt("n18", "715", 0.5) - 1.5, lift: wt("n18", "most", 0.85) - 0.3 },
  une: { drop: wt("n28", "indigenous", 0.6) - 1.4, lift: E.n28 + 1.0 },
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
// ---------------- the map sheet: the kingdom and the south, laid on the table (overlay) ----------------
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
const MAP = { c: [6150, 1500], r: -0.6, w: 1500, h: 1600, S: 88, lon0: 40.25, lat0: 9.6 };
const mapL = (lon, lat) => [(lon - MAP.lon0) * MAP.S, (MAP.lat0 - lat) * MAP.S + 40];
const mapW = (lon, lat) => {
  const o = rot(mapL(lon, lat), (MAP.r * Math.PI) / 180);
  return [MAP.c[0] + o[0], MAP.c[1] + o[1]];
};
// map views: where the camera looks, and how close
const MV = (lon, lat, z, px = 140) => left(mapW(lon, lat), z, px);
// layers drawn onto the map, each at its own time (they stay once drawn)
const ML = {
  gondar: T.n05 + 1.2,
  north: wt("n05", "yeju", 0.35) - 0.2,
  join: wt("n05", "join", 0.85) - 0.3,
  iyoas: T.n07 + 1.2,
  regents: T.n08 + 0.8,
  ali: wt("n08", "1853", 0.8) - 0.1,
  gibe: T.n12 + 0.4,
  shewa: T.n16 + 1.0,
  exp: wt("n16", "south", 0.4) - 0.1,
  fell: FELL[1],
  harar: FELL[2],
  gobana: NOT1[0],
  agree: NOT1[1],
  adwa: T.n23 + 0.8,
  army: wt("n23", "army", 0.25) - 0.1,
  south: T.n27 + 0.6,
};

// ---------------- archive prints: images slid onto the table beside the reading cards ----------------
const PRINTS = [
  {
    img: "locbruce2004679936.jpg",
    t0: T.n01 + 1.0,
    t1: E.n01 + 0.4,
    cap: "James Bruce, 1730–1794",
    sub: "frontispiece, 1830 · Library of Congress",
  },
  {
    img: "locqueen.jpg",
    t0: T.n05 + 1.6,
    t1: E.n05 + 0.3,
    cap: "A Wallo queen, her son and a Muslim cleric",
    sub: "engraving, 1869 · Library of Congress",
  },
  {
    img: "cma535124.jpg",
    t0: T.n07 + 0.8,
    t1: E.n07 + 0.4,
    cap: "The Twelve Apostles, a diptych",
    sub: "Gondar, c. 1700 · Cleveland Museum of Art, CC0",
  },
  {
    img: "loctheodore.jpg",
    t0: wt("n08", "1853", 0.8) - 0.6,
    t1: E.n08 + 0.4,
    cap: "Tewodros II",
    sub: "William Simpson, 1868 · Library of Congress",
  },
  {
    img: "locplough.jpg",
    t0: T.n20 + 0.8,
    t1: E.n20 + 0.4,
    cap: "Ploughing in the highlands",
    sub: "William Simpson, 1868 · Library of Congress",
  },
];

const CAM = [
  // t, centre, zoom, rotation (deg)
  [0.0, hw("bruce", [600, 760]), 0.3, -1.5],
  [T.n01 + 1.4, left(hw("bruce", [600, 760]), 0.55, 300), 0.55, -1.5],
  ...diveKeys(D.smp, P_.smp, -1.5, [300, 200]),
  [T.n03 + 1.2, left(hw("bruce", [600, 1100]), 0.5, 300), 0.5, -1.5],
  [E.n03, add2(left(hw("bruce", [600, 1150]), 0.52, 300), [10, 10]), 0.52, -1.5],
  // the author's chapter, then the title
  [T.n04 + 1.6, TITLE_C, 0.42, 1.2],
  [E.n04 + 0.2, add2(TITLE_C, [10, 40]), 0.44, 1.2],
  [T.n05 - 0.4, mid(TITLE_C, hw("masters", [600, 900])), 0.32, 0],
  // 1. lords at Gondar
  [T.n05 + 1.0, MV(38.4, 11.9, 0.84), 0.84, -0.6],
  [E.n05 + 0.1, add2(MV(38.4, 11.9, 0.87), [6, 10]), 0.87, -0.6],
  ...diveKeys(D.mas, P_.mas, -1.2, [-300, -250]),
  [T.n07 + 1.0, MV(38.4, 11.9, 0.84), 0.84, -0.6],
  [E.n08 + 0.2, add2(MV(38.4, 11.9, 0.87), [6, 10]), 0.87, -0.6],
  [T.n09 + 0.8, hw("masters", [560, 640]), 0.34, -0.6],
  [E.n09 + 0.2, hw("masters", [580, 660]), 0.36, -0.6],
  // 2. kings of their own
  [T.n10 + 1.2, left(hw("mootii", [600, 1300]), 0.6, 300), 0.6, 1.5],
  ...read(T.n11 + 0.6, E.n11 + 0.2, P_.mon, 0.9, 1.5),
  [T.n12 + 0.8, MV(37.0, 8.0, 0.95), 0.95, -0.6],
  [E.n12 + 0.1, add2(MV(37.0, 8.0, 0.98), [6, 10]), 0.98, -0.6],
  ...read(T.n13 + 0.6, PA.imp.t1 + 0.5, P_.imp, 0.9, -1.3),
  ...read(PA.ces.t0 - 0.6, E.n13 + 0.2, P_.ces, 0.9, -1.3),
  [T.n14 + 1.0, left(hw("impose", [600, 700]), 0.6, 300), 0.6, -1.3],
  [E.n15 + 0.2, add2(left(hw("impose", [600, 760]), 0.58, 300), [10, 10]), 0.58, -1.3],
  // 3. the conquest
  [T.n16 + 0.8, MV(38.6, 8.2, 0.72), 0.72, -0.6],
  [PA.trp.t0 - 1.7, add2(MV(38.6, 8.2, 0.74), [6, 10]), 0.74, -0.6],
  ...read(PA.trp.t0 - 0.2, E.n16 + 0.2, P_.trp, 0.9, 1.4),
  ...read(T.n17 + 0.2, PA.fel.t1 + 0.3, P_.fel, 0.9, 1.4),
  [PA.fel.t1 + 1.8, MV(38.6, 8.2, 0.72), 0.72, -0.6],
  [E.n17 + 0.2, add2(MV(38.6, 8.2, 0.74), [6, 10]), 0.74, -0.6],
  [T.n18 + 1.0, left(hw("rifles", [600, 700]), 0.6, 300), 0.6, -1.6],
  ...diveKeys(D.rif, P_.rif, -1.6, [100, 120]),
  ...read(PA.spr.t0 - 0.3, E.n18 + 0.2, P_.spr, 0.9, -1.6),
  [T.n19 + 1.0, MV(37.6, 8.6, 0.84), 0.84, -0.6],
  [E.n19 + 0.2, add2(MV(37.6, 8.6, 0.87), [6, 10]), 0.87, -0.6],
  [T.n20 + 1.0, left(hw("halved", [600, 600]), 0.6, 300), 0.6, 1.2],
  ...read(PA.hal.t0 - 0.8, E.n21 + 0.2, P_.hal, 0.9, 1.2),
  ...read(T.n22 + 1.6, E.n22 + 0.2, P_.apo, 0.88, 1.4),
  [T.n23 + 0.9, MV(38.8, 11.8, 0.76), 0.76, -0.6],
  [E.n23 + 0.2, add2(MV(38.8, 11.8, 0.79), [6, 10]), 0.79, -0.6],
  // 4. banned, and kept
  ...read(T.n24 + 1.4, E.n24 + 0.2, P_.ban, 0.9, -1.4),
  ...read(T.n25 + 1.4, E.n25 + 0.2, P_.era, 0.9, 1.2),
  ...read(T.n26 + 1.4, E.n26 + 0.2, P_.mtw, 0.9, -1.6),
  [T.n27 + 0.7, MV(38.9, 6.4, 0.84), 0.84, -0.6],
  [PA.jud.t0 - 1.7, add2(MV(38.9, 6.4, 0.87), [6, 10]), 0.87, -0.6],
  ...read(PA.jud.t0 - 0.2, E.n27 + 0.2, P_.jud, 0.9, 1.5),
  [T.n28 + 0.8, left(hw("unesco", [600, 600]), 0.6, 300), 0.6, -1.1],
  ...diveKeys(D.une, P_.une, -1.1, [200, 200]),
  // the whole table
  [T.n29 + 0.8, TABLE_C, 0.16, 0],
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
const DIVES = [
  dive(P_.smp, D.smp, PA.smp),
  dive(P_.mas, D.mas, PA.mas),
  dive(P_.rif, D.rif, PA.rif),
  dive(P_.une, D.une, PA.une),
];
// how long each passage stays lit (and its page dimmed)
PAS.forEach((pa) => {
  const dv = DIVES.find((d) => d.pa === pa);
  pa.end = dv ? dv.rise : pa.t1 + 1.0;
});
PA.mon.end = E.n11 + 0.4;
PA.imp.end = PA.ces.t0 - 0.9;
PA.ces.end = E.n13 + 0.4;
PA.trp.end = E.n16 + 0.3;
PA.fel.end = E.n17 + 0.4;
PA.spr.end = E.n18 + 0.4;
PA.hal.end = E.n21 + 0.4;
PA.apo.end = E.n22 + 0.4;
PA.ban.end = E.n24 + 0.4;
PA.era.end = E.n25 + 0.4;
PA.mtw.end = E.n26 + 0.4;
PA.jud.end = E.n27 + 0.4;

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
const OFF = E.n30 + 0.9;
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
  "n07",
  "n08",
  "n10",
  "n11",
  "n12",
  "n13",
  "n16",
  "n17",
  "n19",
  "n20",
  "n22",
  "n23",
  "n24",
  "n25",
  "n26",
  "n27",
])
  EV.push({ t: T[id] + 0.3, type: "sweep" });
EV.push({ t: T.n05 - 0.3, type: "sweep" }, { t: T.n29 + 0.2, type: "sweep" });
for (const pa of PAS) EV.push({ t: pa.t0, type: "lit" }, { t: pa.t1 - 0.15, type: "pen" });
for (const e of ERA) EV.push({ t: e[2], type: "era", y: e[0] });
for (const x of [...STOP, ...GIBE, ...FELL, ...NOT1, ...NAME]) EV.push({ t: x, type: "tick" });
EV.push({ t: E.n04 + 0.3, type: "title" }, { t: T.n29 + 0.2, type: "index" });
for (const p of PRINTS) EV.push({ t: p.t0, type: "print" }, { t: p.t1 - 0.1, type: "unprint" });
for (const k of Object.keys(ML)) EV.push({ t: ML[k], type: "mark" });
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
const DG = "zenodo.18436246",
  GP = "ssrn.6085427",
  BS = "zenodo.18289923";
const TAGS = [
  ["bruce", 0.0, "01", "Demmeksa, Duula Galaa, p. 335", DG],
  ["title", T.n04, "02", "Duula Galaa, title record", "CC BY 4.0"],
  ["masters", T.n05, "03", "Duula Galaa, p. 359", DG],
  ["mootii", T.n10, "04", "Gadaa System in Practice, p. 228", GP],
  ["impose", T.n12, "05", "Gadaa System in Practice, p. 229", GP],
  ["conq", T.n16, "06", "Background to Self-determination, p. 7", BS],
  ["rifles", T.n18, "07", "Background to Self-determination, p. 8", BS],
  ["halved", T.n19, "08", "Gadaa System in Practice, p. 237", GP],
  ["ban", T.n24, "09", "Duula Galaa, p. 344", DG],
  ["boorana", T.n26, "10", "Gadaa System in Practice, p. 238", GP],
  ["unesco", T.n27, "11", "Gadaa System in Practice, p. 241", GP],
];
function tableTags(c, t, st) {
  const cam = st.cam;
  for (const [k, t0, no, ti, id] of TAGS) {
    const it = IT[k],
      a =
        eo(seg(t, t0 + 0.4, t0 + 0.9)) *
        (1 - seg(t, T.n29 - 0.2, T.n29 + 0.3)) *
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

// the era strip: 1550-2030, each dated event dropped on the line as the voice reaches it
function eraStrip(c, t) {
  const k = eo(seg(t, STRIP.t0, STRIP.t0 + 0.5)),
    out = seg(t, STRIP.t1, STRIP.t1 + 0.4);
  if (k <= 0 || out >= 1) return;
  const x = 56,
    y = 128,
    w = 600,
    h = 180,
    a0 = x + 40,
    a1 = x + w - 40,
    ay = y + 92;
  const X = (yr) => a0 + ((yr - 1550) / 480) * (a1 - a0);
  c.save();
  c.globalAlpha = 1 - out;
  wipe(c, x - 4, y - 4, w + 8, h + 8, k);
  plate(c, x, y, w, h, 1.1);
  c.fillStyle = SIG;
  c.fillRect(x, y, 3, h);
  text(c, "era-h", "THE YEARS · 1550–2030", x + 28, y + 42, "500 20px PM", "#a9b6ff");
  line(c, [a0, ay], [a1, ay], 2, "rgba(250,250,247,0.35)");
  for (let yr = 1600; yr <= 2000; yr += 100) {
    line(c, [X(yr), ay - 7], [X(yr), ay + 7], 2, "rgba(250,250,247,0.35)");
    text(c, `era-y${yr}`, String(yr), X(yr), ay + 32, "400 17px PM", DIMW, { align: "center" });
  }
  const cur = curEra(t);
  ERA.forEach((e, i) => {
    if (t < e[2]) return;
    const a = eo(seg(t, e[2], e[2] + 0.35)),
      on = i === cur;
    c.save();
    c.globalAlpha *= a;
    c.fillStyle = on ? WHITE : "rgba(143,160,255,0.75)";
    c.beginPath();
    c.arc(X(e[0]), ay, on ? 8 : 5, 0, Math.PI * 2);
    c.fill();
    if (on) {
      c.strokeStyle = SIG;
      c.lineWidth = 3;
      c.beginPath();
      c.arc(X(e[0]), ay, 14 * (0.6 + 0.4 * a), 0, Math.PI * 2);
      c.stroke();
    }
    c.restore();
  });
  if (cur >= 0) {
    const e = ERA[cur],
      a = eo(seg(t, e[2], e[2] + 0.35));
    c.save();
    c.globalAlpha *= a;
    text(c, "era-v", String(e[0]), x + 28, y + h - 20, "500 22px PM", "#8fa0ff");
    text(c, "era-t", e[1], x + 104, y + h - 20, "500 23px PS", WHITE);
    c.restore();
  }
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

// what the record shows, and where it comes from (the whole table)
const SRC = [
  ["Demmeksa, Duula Galaa (2018), in New Order in East Africa", "doi 10.5281/zenodo.18436246"],
  ["Demmeksa, Gadaa System in Practice (SSRN)", "doi 10.2139/ssrn.6085427"],
  ["Demmeksa, Background to Self-determination (2018)", "doi 10.5281/zenodo.18289923"],
  ["items marked general history are not from these chapters", "CC BY 4.0"],
];
function summary(c, t) {
  const t0 = T.n29 + 0.2;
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
  text(c, "su-h", "PART 5 · WHAT THE RECORD SHOWS", x + 50, y + 66, "500 24px PM", "#a9b6ff");
  const ITEMS = [
    ["stopped by disease and division", "stopped"],
    ["lords at Gondar", "lords"],
    ["kings in the Gibe", "kings"],
    ["a conquest by rifles, remembered two ways", "conquest"],
    ["a system banned, and kept", "system"],
  ];
  ITEMS.forEach(([s, w0], i) => {
    const ti = wt("n29", w0, 0.05 + 0.2 * i) - 0.1,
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
  const nx = eo(seg(t, T.n30 + 0.1, T.n30 + 0.5));
  if (nx > 0) {
    c.save();
    c.globalAlpha = (1 - out) * nx;
    c.fillStyle = SIG;
    c.beginPath();
    c.roundRect(x + 50, y + h - 96, 600, 58, 3);
    c.fill();
    text(c, "su-next", "NEXT · PART 6 · THE FEDERATION", x + 74, y + h - 57, "500 26px PM", WHITE);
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
const GH = "general history";
const CARDS = [
  [
    D.smp.full + 0.3,
    D.smp.rise + 0.3,
    [
      H_("JAMES BRUCE · GONDAR, 1770s"),
      BIG("“whole provinces conquered"),
      BIG("by them became desert”"),
      SUB("smallpox among the Oromo, as quoted in the chapter"),
    ],
    "Duula Galaa, p. 335",
    "smp",
  ],
  [
    T.n05 + 1.2,
    E.n05 + 0.6,
    [
      H_("FROM THE EARLY 1600s"),
      BIG("Yejju · Wallo · Raya"),
      SUB("northern Oromo groups ally with the kingdom, and join it"),
    ],
    "Duula Galaa, p. 359",
    "yej",
  ],
  [
    D.mas.full + 0.3,
    D.mas.rise + 0.3,
    [
      H_("IN THE CHAPTER'S WORDS"),
      BIG("“the masters of the"),
      BIG("Abyssinian kingdom”"),
      SUB("ruling it, directly and indirectly, for almost a century"),
    ],
    "Duula Galaa, p. 359",
    "mas",
  ],
  [
    T.n07 + 1.0,
    E.n07 + 0.6,
    [H_("IYOAS · CROWNED 1755"), BIG("an Oromo mother"), SUB("Oromo spoken at his court")],
    GH,
    "iyo",
  ],
  [
    T.n08 + 1.0,
    E.n08 + 0.6,
    [
      H_("THE YEJJU REGENTS · 1780s–1853"),
      BIG("emperors in name only", 40),
      SUB("Ras Ali II defeated in 1853 by Kassa, crowned Tewodros"),
    ],
    GH,
    "reg",
  ],
  [
    T.n09 + 1.0,
    E.n09 + 0.6,
    [
      H_("THE COST, AS THE CHAPTER COUNTS IT"),
      MID("more Oromo assimilated"),
      MID("Oromo unity lost"),
      SUB("until the late 19th century"),
    ],
    "Duula Galaa, p. 359",
    "cst",
  ],
  [
    T.n10 + 1.2,
    E.n10 + 0.6,
    [
      H_("THE SOUTH-WEST · 19TH CENTURY"),
      BIG("trade, wealth, war leaders", 40),
      SUB("abbaa duulaa: the leader of a campaign"),
    ],
    "Gadaa System in Practice, p. 228",
    "trd",
  ],
  [
    PA.mon.t0 - 0.2,
    E.n11 + 0.6,
    [
      H_("MOOTII · KINGS"),
      BIG("“a few Oromo monarchies”", 40),
      SUB("set up with the wealthy traders as their clients"),
    ],
    "Gadaa System in Practice, p. 228",
    "mon",
  ],
  [
    PA.imp.t0 - 0.2,
    E.n13 + 0.6,
    [
      H_("THE AUTHOR'S VERDICT"),
      BIG("“a self-imposition”"),
      SUB("of the wealthy and a few war leaders"),
      SUB("Gadaa no longer a government there, still a culture"),
    ],
    "Gadaa System in Practice, p. 229",
    "imp",
  ],
  [
    T.n14 + 0.8,
    E.n14 + 0.6,
    [H_("EVERYWHERE ELSE"), BIG("Gadaa, a full government"), SUB("until the end of the century")],
    "Gadaa System in Practice, p. 229",
    "els",
  ],
  [
    T.n15 + 0.8,
    E.n15 + 0.6,
    [
      H_("IN SHORT"),
      BIG("kingdoms: late, out of trade", 40),
      SUB("a step away from Gadaa, in the author's view"),
    ],
    "Gadaa System in Practice, pp. 228–229",
    "kng",
  ],
  [
    PA.trp.t0 - 0.2,
    E.n16 + 0.6,
    [
      H_("MENELIK OF SHEWA · TO 1900"),
      BIG("“three folds”"),
      SUB("the kingdom's territory, by the end of the 19th century"),
    ],
    "Background to Self-determination, p. 7",
    "trp",
  ],
  [
    D.rif.full + 0.3,
    D.rif.rise + 0.3,
    [
      H_("FIREARMS · 1869–1900"),
      BIG("715,000 rifles"),
      SUB("from Britain, France, Italy and Russia"),
      SUB("the author's figure, citing earlier historians"),
    ],
    "Background to Self-determination, p. 8",
    "rif",
  ],
  [
    PA.spr.t0 - 0.2,
    E.n18 + 0.6,
    [H_("ON THE OTHER SIDE"), BIG("spears, swords, shields", 40), SUB("“made of skin”")],
    "Background to Self-determination, p. 8",
    "spr",
  ],
  [
    T.n20 + 1.0,
    E.n20 + 0.6,
    [
      H_("AFTER THE CONQUEST"),
      BIG("land to settlers and soldiers", 38),
      SUB("the nafxanyaa · a tenancy the author calls servitude"),
    ],
    "Background to Self-determination, p. 20 · Gadaa in Practice, p. 237",
    "naf",
  ],
  [
    PA.hal.t0 - 0.2,
    E.n21 + 0.6,
    [
      H_("THE AUTHOR'S FIGURE · DISPUTED"),
      BIG("“reduced them to half”", 40),
      SUB("the same years: the great famine of 1888–1892,"),
      SUB("with a cattle plague (general history)"),
    ],
    "Gadaa System in Practice, p. 237",
    "hal",
  ],
  [
    T.n23 + 1.0,
    E.n23 + 0.6,
    [
      H_("ADWA · 1896"),
      BIG("Italy defeated"),
      SUB("an army drawn from many peoples · independence kept"),
      SUB("a triumph to some, a conquest to others"),
    ],
    GH,
    "adw",
  ],
  [
    PA.ban.t0 - 0.2,
    E.n24 + 0.6,
    [H_("BANNED · 1885"), BIG("Menelik's formal ban", 40), SUB("the chapter, citing Baissa")],
    "Duula Galaa, p. 344",
    "ban",
  ],
  [
    PA.era.t0 - 0.2,
    E.n25 + 0.6,
    [
      H_("1890s–1991"),
      BIG("it survived"),
      SUB("“banning, suppression, and several attempts"),
      SUB("to eradicate its symbolic manifestations”"),
    ],
    "Gadaa System in Practice, p. 237",
    "srv",
  ],
  [
    PA.mtw.t0 - 0.2,
    E.n26 + 0.6,
    [
      H_("1967 · HAILE SELASSIE I"),
      BIG("the MTWA banned", 40),
      SUB("Matcha-Tulama Welfare Association · leaders imprisoned"),
    ],
    "Background to Self-determination, p. 8",
    "mtw",
  ],
  [
    PA.jud.t0 - 0.2,
    E.n27 + 0.6,
    [
      H_("BOORANA · GUJI · KARRAYYU"),
      BIG("Gadaa never stopped", 40),
      SUB("judgments passed against government officials"),
    ],
    "Gadaa System in Practice, p. 238",
    "jud",
  ],
  [
    D.une.full + 0.3,
    D.une.rise + 0.3,
    [
      H_("UNESCO · 2016"),
      BIG("intangible heritage"),
      BIG("of humanity"),
      SUB("“an indigenous democratic socio-political system”"),
    ],
    "Gadaa System in Practice, p. 241",
    "une",
  ],
];

// ---------------- the map sheet (world-anchored, drawn over the table) ----------------
const KC = "#2e4bff", // the kingdom
  OC = "#b45309"; // the Oromo
const sceneDimAt = (t) =>
  0.4 * ss(seg(t, E.n04 + 0.2, E.n04 + 0.8)) * (1 - ss(seg(t, T.n05 + 0.3, T.n05 + 0.9))) +
  0.32 * ss(seg(t, T.n29, T.n29 + 0.6)) * (1 - ss(seg(t, OFF - 0.3, OFF)));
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
  // 1. lords at Gondar: the northern Oromo join the kingdom
  // the northern story steps back once the conquest begins
  const nb = 1 - ss(seg(t, ML.exp - 1.2, ML.exp - 0.2));
  mDot(
    c,
    37.47,
    12.6,
    fadeIn(t, ML.gondar),
    KC,
    nb > 0.01 ? "Gondar · the royal court" : "Gondar",
    0,
    -24,
    "center",
    "500 32px PS",
  );
  const na = fadeIn(t, ML.north);
  mDot(c, 39.6, 12.75, na, OC, "Raya", 22, 12);
  mDot(c, 39.55, 11.85, na, OC, "Yejju", 22, 12);
  mDot(c, 39.63, 11.13, na, OC, "Wallo", 22, 12);
  const jg = grow(t, ML.join, 1.8);
  mArrow(c, [39.35, 11.85], [38.6, 12.7], [37.75, 12.62], jg, OC, 8);
  mText(
    c,
    "allied, then joined, from the early 1600s",
    39.9,
    13.6,
    fadeIn(t, ML.join + 0.5) * nb,
    OC,
    "500 30px PS",
  );
  const ip = Math.sin(Math.PI * seg(t, ML.iyoas, ML.iyoas + 2.4));
  if (ip > 0 && nb > 0) mEll(c, 37.47, 12.6, 0.45, 0.45, KC, null, null, ip, 6);
  mText(
    c,
    "Iyoas, 1755: an Oromo mother",
    37.3,
    13.5,
    fadeIn(t, ML.iyoas) * nb,
    KC,
    "500 28px PS",
    "center",
  );
  mArrow(c, [39.4, 11.7], [38.5, 11.6], [37.75, 12.35], grow(t, ML.regents, 1.6) * nb, OC, 12);
  mText(
    c,
    "the Yejju regents, 1780s–1853",
    38.55,
    10.55,
    fadeIn(t, ML.regents + 0.6) * nb,
    OC,
    "600 32px PS",
    "center",
  );
  mText(
    c,
    "Ras Ali II defeated, 1853",
    38.55,
    10.1,
    fadeIn(t, ML.ali) * nb,
    "rgba(40,44,48,0.85)",
    "500 28px PS",
    "center",
  );
  // 2. the Gibe kingdoms (positions approximate)
  const GB = [
    ["Limmu-Ennarea", 37.05, 8.35, 0],
    ["Gumma", 36.45, 8.25, 2],
    ["Gomma", 36.6, 7.85, 3],
    ["Jimma", 36.85, 7.62, 1],
    ["Gera", 36.25, 7.55, 4],
  ];
  const gb = 1 - ss(seg(t, ML.exp - 1.2, ML.exp - 0.2));
  for (const [nm, lo, la, i] of GB)
    mDot(
      c,
      lo,
      la,
      fadeIn(t, GIBE[i]),
      OC,
      i === 1 || gb > 0.01 ? nm : "",
      i <= 1 ? 20 : -20,
      10,
      i <= 1 ? "left" : "right",
      "500 30px PS",
    );
  mText(
    c,
    "THE GIBE KINGDOMS (approx.)",
    36.7,
    9.0,
    fadeIn(t, ML.gibe) * gb,
    OC,
    "500 28px PM",
    "center",
  );
  // 3. the conquest from Shewa
  mDot(c, 38.75, 9.05, fadeIn(t, ML.shewa), KC, "Shewa · Menelik", 0, -24, "center");
  const ex = (d) => grow(t, ML.exp + d, 1.8);
  mArrow(c, [38.6, 8.9], [37.4, 8.6], [36.6, 7.4], ex(0), KC, 9);
  mArrow(c, [38.7, 8.85], [38.9, 7.6], [38.4, 6.4], ex(0.3), KC, 9);
  mArrow(c, [38.9, 8.9], [40.6, 8.3], [41.9, 9.15], ex(0.6), KC, 9);
  mArrow(c, [38.5, 9.1], [37.2, 9.4], [35.9, 9.0], ex(0.9), KC, 9);
  mArrow(c, [38.8, 8.85], [39.4, 6.4], [38.6, 4.6], ex(1.2), KC, 9);
  mText(c, "south, east and west, to 1900", 39.75, 7.3, fadeIn(t, ML.exp + 0.8), KC, "600 30px PS");
  const fx = (lo, la, nm, tt, dx = 22, al = "left") => {
    const a = fadeIn(t, tt);
    if (a <= 0) return;
    const p = mapL(lo, la);
    c.save();
    c.globalAlpha *= a;
    c.strokeStyle = "#8a1c1c";
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(p[0] - 14, p[1] - 14);
    c.lineTo(p[0] + 14, p[1] + 14);
    c.moveTo(p[0] + 14, p[1] - 14);
    c.lineTo(p[0] - 14, p[1] + 14);
    c.stroke();
    halo(c, nm, p[0] + dx, p[1] + 10, "500 28px PS", "#8a1c1c", al);
    c.restore();
  };
  fx(36.25, 7.15, "Kaffa", ML.fell, -22, "right");
  fx(37.75, 6.85, "Wolaita", ML.fell + 0.25);
  fx(38.5, 6.95, "Sidama", ML.fell + 0.5);
  fx(42.12, 9.31, "Harar", ML.harar);
  // 4. not one people against another
  mText(
    c,
    "Ras Gobana Dacche, an Oromo general",
    38.95,
    10.25,
    fadeIn(t, ML.gobana),
    KC,
    "500 28px PS",
  );
  const ag = fadeIn(t, ML.agree);
  mEll(c, 36.85, 7.62, 0.32, 0.32, "#1f7a3a", null, null, ag, 5);
  mDot(c, 36.55, 9.08, ag, "#1f7a3a", "Leeqaa", -22, 10, "right", "500 30px PS");
  mText(c, "by agreement", 36.3, 8.55, ag, "#1f7a3a", "600 30px PS", "right");
  // 5. Adwa
  mDot(c, 38.9, 14.16, fadeIn(t, ML.adwa), KC, "Adwa, 1896", 22, 12, "left", "600 36px PS");
  mText(
    c,
    "ITALIAN ERITREA",
    38.2,
    15.6,
    fadeIn(t, ML.adwa + 0.4),
    "rgba(40,44,48,0.7)",
    "500 28px PM",
    "center",
  );
  mArrow(c, [38.8, 9.3], [38.2, 11.8], [38.85, 13.85], grow(t, ML.army, 2.0), KC, 10);
  // 6. the south: Gadaa kept governing
  const sa = fadeIn(t, ML.south);
  mDot(c, 38.3, 4.7, sa, OC, "Boorana", 22, 12);
  mDot(c, 38.9, 5.8, fadeIn(t, ML.south + 0.3), OC, "Guji", 22, 12);
  mDot(c, 39.95, 8.85, fadeIn(t, ML.south + 0.6), OC, "Karrayyu", 22, -14);
  mText(
    c,
    "Gadaa never stopped governing",
    39.6,
    4.1,
    fadeIn(t, ML.south + 1.0),
    OC,
    "600 30px PS",
  );
  c.restore(); // clip
  // frame and title block
  c.strokeStyle = "rgba(21,23,26,0.8)";
  c.lineWidth = 2.5;
  c.strokeRect(f0[0], f0[1], f1[0] - f0[0], f1[1] - f0[1]);
  text(c, null, "THE KINGDOM AND THE SOUTH · c. 1600–1900", f0[0], f0[1] - 34, "500 36px PM", INK);
  text(
    c,
    null,
    "schematic · places approximate",
    f1[0],
    f0[1] - 34,
    "400 22px PM",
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
    id: "stp",
    t0: T.n03 + 0.2,
    t1: E.n03 + 0.6,
    head: "WHY THE ADVANCE STOPPED",
    rows: [
      ["the kingdom's chronicles", STOP[0], "its soldiers"],
      ["the chapter", STOP[1], "Bruce, and the disease"],
      ["by the 1600s", STOP[2], "two societies living inside each other"],
    ],
    rh: 84,
    font: "500 28px PS",
    src: "Duula Galaa, p. 335",
  });
  listCard(c, t, {
    id: "gib",
    t0: T.n12 + 0.2,
    t1: E.n12 + 0.6,
    head: "THE GIBE KINGDOMS",
    rows: [
      ["Limmu-Ennarea", GIBE[0]],
      ["Jimma", GIBE[1], "the strongest, rich on trade"],
      ["Gumma", GIBE[2]],
      ["Gomma", GIBE[3]],
      ["Gera", GIBE[4]],
    ],
    rh: 72,
    font: "600 32px SF",
    src: GH,
  });
  listCard(c, t, {
    id: "fel",
    t0: T.n17 + 0.2,
    t1: E.n17 + 0.6,
    head: "FORMERLY INDEPENDENT · FELL",
    rows: [
      ["Oromo republics and kingdoms", FELL[0]],
      ["Kaffa · Wolaita · Sidama", FELL[1]],
      ["the emirate of Harar", FELL[2]],
    ],
    rh: 66,
    font: "500 29px PS",
    src: "Background to Self-determination, p. 7",
  });
  listCard(c, t, {
    id: "not",
    t0: T.n19 + 0.3,
    t1: E.n19 + 0.6,
    head: "NOT ONE PEOPLE AGAINST ANOTHER",
    rows: [
      ["Ras Gobana Dacche", NOT1[0], "an Oromo general, among Menelik's most successful"],
      ["Jimma · the Leeqaa states", NOT1[1], "submitted by agreement, kept their thrones a while"],
    ],
    rh: 84,
    font: "600 30px SF",
    src: GH,
  });
  listCard(c, t, {
    id: "nam",
    t0: T.n22 + 0.3,
    t1: E.n22 + 0.6,
    head: "WHAT TO CALL IT",
    rows: [
      ["unification", NAME[0], "of old territories"],
      ["colonial conquest", NAME[1], "the author's school"],
      ["“merely an apologist thesis”", NAME[2], "the author, on the first"],
    ],
    rh: 84,
    font: "600 30px SF",
    src: "Background to Self-determination, p. 7",
  });
  titleCard(c, t);
  tracker(c, t);
  eraStrip(c, t);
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
  const x = 360,
    y = 330,
    w = 1200,
    h = 330;
  c.save();
  c.globalAlpha = 1 - out;
  wipe(c, x - 4, y - 4, w + 8, h + 8, k);
  plate(c, x, y, w, h, 1.15);
  c.fillStyle = SIG;
  c.fillRect(x, y, 6, h);
  text(c, "ti0", "THE RECORD · PART 5", x + 70, y + 84, "500 28px PM", "#8fa0ff");
  text(c, "ti1", "Kingdoms and Conquest", x + 66, y + 192, "600 88px SF", WHITE);
  text(
    c,
    "ti2",
    "Lords at Gondar, kings in the Gibe, and the conquest of the south",
    x + 70,
    y + 268,
    "400 30px PS",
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
