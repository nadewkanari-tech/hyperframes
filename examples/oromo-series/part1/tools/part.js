/* eslint-disable */ // a fragment of film.js: tools/assemble.py joins it to the shared engine and drops this line; film.js is linted whole
// ---------------- the table ----------------
// c: centre (world), r: rotation (deg), k: world units per texture px, size: texture px
const PG = [1200, 1800];
const IT = {
  bruce: { c: [0, 0], r: -1.6, k: 1, size: PG, tex: "bruce.jpg" },
  title: { c: [1550, 60], r: 1.8, k: 0.72, size: [1654, 2339], tex: "title.jpg" },
  ages: { c: [3050, -40], r: -1.2, k: 1, size: PG, tex: "ages.jpg" },
  table: { c: [4500, 70], r: 1.4, k: 1, size: PG, tex: "table.jpg" },
  ladder: { c: [4500, 2160], r: -1.0, k: 1, size: PG, tex: "ladder.jpg" },
  wheel: { c: [3050, 2120], r: 1.6, k: 1, size: PG, tex: "wheel.jpg" },
  gen: { c: [1550, 2180], r: -1.8, k: 1, size: PG, tex: "gen.jpg" },
  elect: { c: [0, 2120], r: 1.2, k: 1, size: PG, tex: "elect.jpg" },
  hand: { c: [0, 4220], r: -1.4, k: 1, size: PG, tex: "hand.jpg" },
  stag: { c: [1550, 4180], r: 1.6, k: 1, size: PG, tex: "stag.jpg" },
  lobo: { c: [3050, 4240], r: -1.2, k: 1, size: PG, tex: "lobo.jpg" },
  chron: { c: [4500, 4180], r: 1.0, k: 1, size: PG, tex: "chron.jpg" },
  unesco: { c: [5950, 4230], r: -1.6, k: 1, size: PG, tex: "unesco.jpg" },
  siiq: { c: [5950, 2140], r: 1.8, k: 1, size: PG, tex: "siiqqee.jpg" },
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
    k: "bruce",
    b: [
      [650, 1202, 1000, 1231],
      [260, 1242, 886, 1271],
    ],
    t0: wt("n02", "after", 0.35) - 0.1,
    t1: wt("n02", "reduced", 0.7, true) + 0.3,
  },
  {
    k: "bruce",
    b: [
      [840, 1360, 1000, 1390],
      [260, 1400, 999, 1429],
    ],
    t0: T.n21 + 1.0,
    t1: wt("n21", "garter", 0.6, true),
  },
  {
    k: "hand",
    b: [[120, 1344, 680, 1373]],
    t0: wt("n25", "give", 0.8) - 0.25,
    t1: wt("n25", "you", 0.97, true),
  },
  {
    k: "lobo",
    b: [
      [260, 1158, 1000, 1192],
      [260, 1198, 561, 1231],
    ],
    t0: wt("n27", "met", 0.45) - 0.1,
    t1: wt("n27", "hut", 0.62, true) + 0.4,
  },
  {
    k: "chron",
    b: [
      [961, 1179, 1020, 1212],
      [120, 1218, 929, 1252],
    ],
    t0: wt("n28", "oral", 0.6) - 0.1,
    t1: E.n28 - 0.2,
  },
  {
    k: "unesco",
    b: [
      [1038, 446, 1080, 480],
      [180, 486, 895, 520],
    ],
    t0: wt("n29", "indigenous", 0.65) - 0.35,
    t1: wt("n29", "system", 0.85, true),
  },
  {
    k: "siiq",
    b: [
      [240, 629, 1080, 659],
      [180, 669, 922, 699],
    ],
    t0: wt("n30", "married", 0.6) - 0.1,
    t1: wt("n30", "rights", 0.97, true),
  },
];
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
const AGES = Array.from({ length: 11 }, (_, i) => [130 + 80 * i, 688]); // Figure 1.1, the eleven boxes
const ROW = (i) => 830 + 51.5 * i; // Table 1.2, row centres
const STEP = [
  [215, 1077],
  [290, 1010],
  [358, 945],
  [425, 878],
  [492, 810],
  [563, 742],
  [633, 810],
  [703, 878],
  [770, 945],
  [837, 1010],
  [910, 1077],
]; // Figure 1.3, Dabballee .. Luba .. Gadamoojjii
const WHL = {
  c: [575, 800],
  r: 318,
  lab: [
    ["Malbaa", [703, 600]],
    ["Muudanaa", [782, 820]],
    ["Kiilolee", [570, 1005]],
    ["Biifolee", [358, 820]],
    ["Michillee", [438, 600]],
  ],
}; // Figure 1.9
const GEN = { fx: 500, sx: 690, rows: [811, 876, 941, 1007, 1070], fc: 355, sc: 840 }; // Figure 1.2
const ELA = [466, 1048],
  ELB = [724, 1048]; // Figure 1.5, election periods A and B
const STG = [
  [356, 836],
  [487, 800],
  [619, 763],
  [750, 726],
  [882, 689],
  [1013, 652],
]; // Figure 1.6, the governments Gadaa-5 .. Gadaa-5, one stair per eight years

// ---------------- the section tracker ----------------
const SECT = [
  { t0: T.n05 - 0.2, t1: E.n07 + 1.4, no: "1", txt: "Two clocks" },
  { t0: T.n08 - 0.6, t1: E.n13 + 1.6, no: "2", txt: "The ladder" },
  { t0: T.n14 - 0.6, t1: E.n17 + 1.6, no: "3", txt: "Five parties" },
  { t0: T.n18 - 0.6, t1: E.n23 + 1.6, no: "4", txt: "The election, in four stages" },
  { t0: T.n24 - 0.6, t1: E.n26 + 1.6, no: "5", txt: "The handover" },
  { t0: T.n27 - 0.6, t1: E.n29 + 1.6, no: "6", txt: "On the record" },
  { t0: T.n30 - 0.6, t1: E.n31 + 1.0, no: "7", txt: "The limits" },
];

// ---------------- grade times (the ladder) ----------------
const GT = (() => {
  const yu = wt("n12", "become", 0.32, true) + 0.15;
  return [
    wt("n09", "dabba", 0.02),
    wt("n09", "itim", 0.35),
    wt("n09", "kand", 0.66),
    T.n10 + 0.05,
    wt("n10", "raba", 0.55),
    wt("n11", "lubar", 0.08),
    yu,
    yu + 0.45,
    yu + 0.9,
    yu + 1.35,
    wt("n12", "god", 0.75),
  ];
})();
const GROWS = [
  ["I", "Dabballee", "sacred children", [0]],
  ["II", "Ittimakoo", "initiated, named", [1]],
  ["III", "Qondaala", "training, first election", [2]],
  ["IV", "Kuusa", "work, wealth, skill", [3]],
  ["V", "Raaba", "marriage", [4]],
  ["VI", "Luba", "eight years in power", [5]],
  ["VII–X", "Yuba I–IV", "advisers, teachers", [6, 7, 8, 9]],
  ["XI", "Gadamoojjii", "sacred retirement", [10]],
];
const WT = Array.from({ length: 5 }, (_, i) =>
  lerp(T.n15 + 0.35, wt("n15", "40", 0.55) - 0.1, i / 4),
);
const WEND = wt("n15", "circle", 0.85);
const GA = [wt("n16", "malba", 0.8), wt("n16", "mudana", 0.9)];
const STAGE = [T.n19 + 0.2, T.n20 + 0.2, T.n21 + 0.3, T.n22 + 0.2];

// ---------------- camera ----------------
const LR = 330,
  MAG = 2.5; // loupe radius (world) and its magnification
const left = (p, z, px = 300) => [p[0] + px / z, p[1]]; // put p left of centre, to leave room for a card
const BR1 = PW(PAS[0]),
  BR2 = PW(PAS[1]),
  HQ = PW(PAS[2]),
  LQ = PW(PAS[3]),
  CQ = PW(PAS[4]),
  UQ = PW(PAS[5]),
  SQ = PW(PAS[6]);
const AGES_F = hw("ages", [540, 690]),
  TAB_C = hw("table", [630, 1070]),
  LAD_F = hw("ladder", [563, 920]),
  WHEEL_C = hw("wheel", [575, 810]),
  GEN_C = hw("gen", [600, 880]),
  ELECT_F = hw("elect", [570, 950]),
  STAG_F = hw("stag", [580, 900]),
  TITLE_C = hw("title", [827, 760]);
const TABLE_C = [2975, 2115];
const D = {
  bru: { drop: T.n02 + 0.7, lift: E.n02 + 1.0 },
  hnd: { drop: wt("n25", "give", 0.8) - 2.2, lift: E.n25 + 1.2 },
  lob: { drop: wt("n27", "jesuit", 0.35) - 0.2, lift: E.n27 + 1.0 },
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
  [0.0, hw("bruce", [600, 860]), 0.34, -1.6],
  [T.n01 + 1.8, hw("bruce", [600, 980]), 0.47, -1.0],
  ...diveKeys(D.bru, BR1, -0.8, [160, -260]),
  [T.n03 + 1.6, left(hw("bruce", [600, 900]), 0.44, 260), 0.44, -1.0],
  [E.n03 + 0.2, left(hw("bruce", [600, 930]), 0.45, 260), 0.45, -0.8],
  // the author's chapter, then the title
  [T.n04 + 1.8, TITLE_C, 0.6, 1.4],
  [E.n04 + 0.2, add2(TITLE_C, [10, 40]), 0.63, 1.6],
  [T.n05 - 0.4, add2(TITLE_C, [700, 0]), 0.42, 0.6],
  // 1. two clocks
  [T.n05 + 1.4, AGES_F, 1.0, -1.0],
  [E.n05 + 0.2, add2(AGES_F, [20, 0]), 1.04, -1.1],
  [T.n06 + 1.2, TAB_C, 1.0, 1.3],
  [E.n06 + 0.2, add2(TAB_C, [10, 10]), 1.04, 1.3],
  [T.n07 + 1.0, add2(TAB_C, [60, 0]), 1.06, 1.4],
  [E.n07 + 0.4, add2(TAB_C, [80, 30]), 1.1, 1.4],
  // 2. the ladder
  [T.n08 + 1.5, left(LAD_F, 1.08, 330), 1.08, -1.0],
  [E.n12 + 0.2, add2(left(LAD_F, 1.12, 330), [10, 10]), 1.12, -1.0],
  [E.n13 + 0.3, add2(LAD_F, [120, -40]), 0.66, -0.6],
  // 3. five parties
  [T.n14 + 1.5, left(WHEEL_C, 0.95, 320), 0.95, 1.6],
  [E.n15 + 0.2, add2(left(WHEEL_C, 0.98, 320), [0, 10]), 0.98, 1.6],
  [T.n16 + 1.3, left(GEN_C, 0.9, 300), 0.9, -1.8],
  [E.n16 + 0.3, add2(left(GEN_C, 0.93, 300), [10, 10]), 0.93, -1.8],
  [T.n17 + 1.6, [2300, 2150], 0.36, 0],
  [E.n17 + 0.4, [2350, 2150], 0.35, 0],
  // 4. the election
  [T.n18 + 1.5, left(ELECT_F, 0.95, 330), 0.95, 1.2],
  [E.n20 + 0.3, add2(left(ELECT_F, 0.98, 330), [0, 10]), 0.98, 1.2],
  [T.n21 + 1.0, left(BR2, 1.0, 300), 1.0, -1.4],
  [E.n21 + 0.2, add2(left(BR2, 1.03, 300), [10, 0]), 1.03, -1.4],
  [T.n22 + 1.3, left(ELECT_F, 0.95, 330), 0.95, 1.2],
  [E.n23 + 0.3, add2(left(ELECT_F, 0.98, 330), [0, 10]), 0.98, 1.2],
  // 5. the handover
  [T.n24 + 1.6, left(hw("hand", [600, 900]), 0.55, 300), 0.55, -1.4],
  [D.hnd.drop - 0.9, left(hw("hand", [600, 980]), 0.56, 300), 0.56, -1.4],
  ...diveKeys(D.hnd, HQ, -1.4, [260, 260]),
  [T.n26 + 1.4, left(STAG_F, 0.85, 330), 0.85, 1.6],
  [E.n26 + 0.3, add2(left(STAG_F, 0.88, 330), [0, 10]), 0.88, 1.6],
  // 6. on the record
  [T.n27 + 1.4, hw("lobo", [600, 900]), 0.5, -1.2],
  ...diveKeys(D.lob, LQ, -1.2, [300, -200]),
  [T.n28 + 1.6, left(CQ, 1.0, 300), 1.0, 1.0],
  [E.n28 + 0.2, add2(left(CQ, 1.03, 300), [10, 0]), 1.03, 1.0],
  [T.n29 + 1.4, left(UQ, 1.0, 300), 1.0, -1.6],
  [E.n29 + 0.2, add2(left(UQ, 1.03, 300), [10, 0]), 1.03, -1.6],
  // 7. the limits
  [T.n30 + 1.7, left(SQ, 1.0, 300), 1.0, 1.8],
  [E.n30 + 0.2, add2(left(SQ, 1.03, 300), [10, 0]), 1.03, 1.8],
  [T.n31 + 2.0, [3600, 2100], 0.22, 0],
  [E.n31 + 0.2, [3650, 2110], 0.215, 0],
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
const DIVES = [dive(BR1, D.bru, PAS[0]), dive(HQ, D.hnd, PAS[2]), dive(LQ, D.lob, PAS[3])];
// how long each passage stays lit (and its page dimmed)
PAS.forEach((pa) => {
  const dv = DIVES.find((d) => d.pa === pa);
  pa.end = dv ? dv.rise : pa.t1 + 2.2;
});
PAS[1].end = E.n21 + 0.3;
PAS[4].end = E.n28 + 0.6;
PAS[5].end = E.n29 + 0.6;
PAS[6].end = E.n30 + 0.6;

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
  T.n03 + 0.5,
  T.n04 + 0.4,
  T.n05 - 0.3,
  T.n06 + 0.2,
  T.n08 + 0.2,
  E.n13,
  T.n14 + 0.3,
  T.n16 + 0.2,
  T.n17 + 0.4,
  T.n18 + 0.3,
  T.n21 + 0.1,
  T.n22 + 0.2,
  T.n24 + 0.4,
  T.n26 + 0.2,
  T.n27 + 0.3,
  T.n28 + 0.4,
  T.n29 + 0.3,
  T.n30 + 0.4,
  T.n31 + 0.5,
  T.n32 + 0.3,
])
  EV.push({ t: k, type: "sweep" });
for (const pa of PAS) EV.push({ t: pa.t0, type: "lit" }, { t: pa.t1 - 0.15, type: "pen" });
const AGT = AGES.map((_, i) =>
  lerp(wt("n05", "birth", 0.62), wt("n05", "beyond", 0.95, true) - 0.2, i / 10),
);
for (const a of AGT) EV.push({ t: a, type: "rtick" });
for (const g of GT) EV.push({ t: g, type: "tick" });
for (const w of WT) EV.push({ t: w, type: "tick" });
for (const g of GA) EV.push({ t: g, type: "pen" });
for (const s of STAGE) EV.push({ t: s, type: "plate" });
EV.push({ t: E.n04 + 0.3, type: "title" }, { t: T.n32 + 0.2, type: "index" });
EV.sort((a, b) => a.t - b.t);
window.EV = EV;
window.DUR = DUR;
