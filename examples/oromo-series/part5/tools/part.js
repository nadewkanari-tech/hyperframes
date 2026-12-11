/* eslint-disable */ // a fragment of film.js: tools/assemble.py joins it to the shared engine and drops this line; film.js is linted whole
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
