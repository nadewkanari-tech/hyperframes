/* eslint-disable */ // a fragment of film.js: tools/assemble.py joins it to the shared engine and drops this line; film.js is linted whole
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
