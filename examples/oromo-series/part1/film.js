// The Record, Part 1: The Ladder — Archive Light Table. render(t) for the whole film.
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
  [
    "bruce",
    0.0,
    "01",
    "Demmeksa, Age-sets and Gadaa-grades, p. 47 · quoting Bruce",
    "zenodo.18642769",
  ],
  ["title", T.n04 + 0.6, "02", "Age-sets and Gadaa-grades, title record", "CC BY 4.0"],
  ["ages", T.n05, "03", "Age-sets, p. 3 · Figure 1.1", "zenodo.18642769"],
  ["table", T.n06, "04", "Age-sets, p. 9 · Table 1.2", "zenodo.18642769"],
  ["ladder", T.n08, "05", "Age-sets, p. 8 · Figure 1.3", "zenodo.18642769"],
  ["wheel", T.n14, "06", "Age-sets, p. 80 · Figure 1.9", "zenodo.18642769"],
  ["gen", T.n16, "07", "Age-sets, p. 6 · Figure 1.2", "zenodo.18642769"],
  ["elect", T.n18, "08", "Age-sets, p. 48 · Figure 1.5", "zenodo.18642769"],
  ["hand", T.n24, "09", "Age-sets, p. 52", "zenodo.18642769"],
  ["stag", T.n26, "10", "Age-sets, p. 55 · Figure 1.6", "zenodo.18642769"],
  ["lobo", T.n27, "11", "Demmeksa, Gadaa System in Practice, p. 221", "ssrn.6085427"],
  ["chron", T.n28, "12", "Gadaa System in Practice, p. 240", "ssrn.6085427"],
  ["unesco", T.n29, "13", "Gadaa System in Practice, p. 241", "ssrn.6085427"],
  ["siiq", T.n30, "14", "Demmeksa, Gadaa Constitution, p. 127", "zenodo.18642900"],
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
  // 1. the eleven age-sets, one by one
  {
    const a = 1 - seg(t, E.n05 + 0.6, E.n05 + 1.2);
    if (t > AGT[0] - 0.1 && a > 0)
      onItem(c, cam, "ages", (px) => {
        c.globalAlpha = a;
        AGES.forEach((p, i) => {
          const k = eo(seg(t, AGT[i], AGT[i] + 0.3));
          if (k <= 0) return;
          const cur = i === AGES.filter((_, j) => t >= AGT[j]).length - 1;
          box(
            c,
            p[0] - 38,
            604 + 10 * (1 - k),
            p[0] + 38,
            770 - 10 * (1 - k),
            (cur ? 4.5 : 3) * px,
            SIG,
            cur ? FILL : null,
          );
        });
      });
  }
  // the table: rows named in the voice, then the grades column, then the grade that governs
  {
    const a = 1 - seg(t, E.n07 + 0.8, E.n07 + 1.4);
    if (t > T.n06 && a > 0)
      onItem(c, cam, "table", (px) => {
        c.globalAlpha = a;
        const rows = [
          [1, wt("n06", "boys", 0.18)],
          [2, wt("n06", "16", 0.32)],
          [4, wt("n06", "32", 0.66)],
        ];
        for (const [r, t0] of rows) {
          const k = eo(seg(t, t0, t0 + 0.35)),
            dim = 1 - 0.55 * seg(t, T.n07, T.n07 + 0.5);
          if (k <= 0) continue;
          c.save();
          c.globalAlpha = a * dim;
          box(c, 266, ROW(r) - 25, lerp(266, 596, k), ROW(r) + 25, 3 * px, SIG, FILL);
          c.restore();
        }
        const g = eo(seg(t, T.n07 + 0.6, T.n07 + 1.3));
        if (g > 0) box(c, 604, 806, 996, lerp(806, 1372, g), 4 * px, SIG);
        const v = eo(seg(t, wt("n07", "governs", 0.9) - 0.1, wt("n07", "governs", 0.9) + 0.3));
        if (v > 0) box(c, 610, ROW(5) - 24, lerp(610, 990, v), ROW(5) + 24, 4 * px, SIG, FILL);
      });
  }
  // 2. the ladder: a marker climbs, crosses the top, and comes down
  {
    const a = 1 - seg(t, E.n13 + 1.2, E.n13 + 1.8);
    if (t > GT[0] - 0.2 && a > 0)
      onItem(c, cam, "ladder", (px) => {
        c.globalAlpha = a;
        const n = GT.filter((g) => t >= g).length,
          i = Math.max(0, n - 1);
        const nxt = Math.min(10, i + 1),
          u = i < 10 ? eio(clamp((t - GT[i]) / 0.35, 0, 1)) * (t >= GT[nxt] - 0.35 ? 1 : 0) : 0;
        // the path walked so far
        c.strokeStyle = SIG;
        c.lineWidth = 5 * px;
        c.lineCap = "round";
        c.lineJoin = "round";
        c.beginPath();
        c.moveTo(STEP[0][0], STEP[0][1] - 40);
        for (let j = 1; j <= i; j++) c.lineTo(STEP[j][0], STEP[j][1] - 40);
        c.stroke();
        for (let j = 0; j <= i; j++) {
          const k = eo(seg(t, GT[j], GT[j] + 0.3));
          box(
            c,
            STEP[j][0] - 34,
            STEP[j][1] - 33,
            STEP[j][0] + 34,
            STEP[j][1] + 33,
            (j === i ? 5 : 3) * px,
            SIG,
            j === i ? FILL : null,
          );
          if (j < i) dot(c, [STEP[j][0], STEP[j][1] - 40], 7 * px);
          else {
            c.save();
            c.globalAlpha *= k;
            dot(c, [STEP[j][0], STEP[j][1] - 40 - 16 * (1 - k)], 13 * px);
            c.restore();
          }
        }
        // up, across, down: the whole arc once more on line 13
        const w = seg(t, T.n13 + 0.2, E.n13 - 0.2);
        if (w > 0) {
          c.save();
          c.globalAlpha = a * (1 - seg(w, 0.85, 1));
          c.lineWidth = 9 * px;
          c.strokeStyle = "rgba(46,75,255,0.55)";
          c.beginPath();
          const f = eio(w) * 10,
            j0 = Math.floor(f);
          c.moveTo(STEP[0][0], STEP[0][1] - 40);
          for (let j = 1; j <= j0; j++) c.lineTo(STEP[j][0], STEP[j][1] - 40);
          if (j0 < 10) {
            const p = lerp2(STEP[j0], STEP[j0 + 1], f - j0);
            c.lineTo(p[0], p[1] - 40);
          }
          c.stroke();
          c.restore();
        }
        void u;
      });
  }
  // 3. the wheel turns, party by party
  {
    const a = 1 - seg(t, E.n15 + 1.4, E.n15 + 2.0);
    if (t > WT[0] - 0.2 && a > 0)
      onItem(c, cam, "wheel", (px) => {
        c.globalAlpha = a;
        const n = WT.filter((g) => t >= g).length;
        WHL.lab.forEach(([, p], i) => {
          if (i >= n) return;
          const k = eo(seg(t, WT[i], WT[i] + 0.3));
          box(
            c,
            p[0] - 95,
            p[1] - 52 + 6 * (1 - k),
            p[0] + 95,
            p[1] + 52 - 6 * (1 - k),
            (i === n - 1 && t < WEND ? 5 : 3) * px,
            SIG,
            i === n - 1 && t < WEND ? FILL : null,
          );
        });
        const a0 = -Math.PI / 2 + 0.6,
          sw = seg(t, WT[0], WEND);
        if (sw > 0) {
          c.strokeStyle = SIG;
          c.lineWidth = 8 * px;
          c.lineCap = "round";
          c.beginPath();
          c.arc(WHL.c[0], WHL.c[1], WHL.r + 30, a0, a0 + Math.PI * 2 * eio(sw) * 0.985);
          c.stroke();
        }
      });
  }
  // fathers and sons: forty years apart
  {
    const a = 1 - seg(t, E.n16 + 1.2, E.n16 + 1.8);
    if (t > GA[0] - 0.2 && a > 0)
      onItem(c, cam, "gen", (px) => {
        c.globalAlpha = a;
        GA.forEach((g, i) => {
          const k = eo(seg(t, g, g + 0.5));
          if (k <= 0) return;
          const y = GEN.rows[i];
          box(c, 212, y - 27, 498, y + 27, 3.5 * px, SIG, FILL);
          const x1 = lerp(GEN.fx + 6, GEN.sx - 8, k);
          line(c, [GEN.fx + 6, y], [x1, y], 5 * px);
          if (k > 0.95) {
            c.fillStyle = SIG;
            c.beginPath();
            c.moveTo(GEN.sx - 6, y);
            c.lineTo(GEN.sx - 26, y - 11);
            c.lineTo(GEN.sx - 26, y + 11);
            c.fill();
            box(c, 692, y - 27, 988, y + 27, 3.5 * px, SIG, FILL);
          }
          c.save();
          c.globalAlpha *= eo(seg(t, g + 0.4, g + 0.8));
          plate(c, 540, y - 60, 112, 34, 1.1);
          text(c, `g40-${i}`, "+40 yrs", 596, y - 36, "500 20px PM", WHITE, { align: "center" });
          c.restore();
        });
      });
  }
  // 4. the election periods A and B
  {
    const a = 1 - seg(t, E.n23 + 0.8, E.n23 + 1.4);
    if (t > STAGE[0] - 0.2 && a > 0)
      onItem(c, cam, "elect", (px) => {
        c.globalAlpha = a;
        const kA = eo(seg(t, wt("n19", "end", 0.2), wt("n19", "end", 0.2) + 0.4));
        if (kA > 0) {
          ring(c, ELA, 40 * kA + 8, 1, 5 * px);
          box(c, 336, 918, 468, 952, 3.5 * px, SIG, FILL);
        }
        const kB = eo(seg(t, wt("n20", "16", 0.05), wt("n20", "16", 0.05) + 0.4));
        if (kB > 0) {
          ring(c, ELB, 40 * kB + 8, 1, 5 * px);
          line(c, [ELA[0] + 50, ELA[1]], [lerp(ELA[0] + 50, ELB[0] - 50, kB), ELB[1]], 4 * px);
          c.save();
          c.globalAlpha *= kB;
          plate(c, 528, 1000, 140, 34, 1.1);
          text(c, "ab16", "16 years", 598, 1024, "500 20px PM", WHITE, { align: "center" });
          c.restore();
        }
      });
  }
  // 5. staggered succession: one government after the next, each cell outlined in turn
  {
    const a = 1 - seg(t, E.n26 + 1.0, E.n26 + 1.6);
    if (t > T.n26 + 1.4 && a > 0)
      onItem(c, cam, "stag", (px) => {
        c.globalAlpha = a;
        const t0 = T.n26 + 1.6,
          t1 = wt("n26", "replace", 0.7, true);
        STG.forEach((p, j) => {
          const tj = lerp(t0, t1, j / (STG.length - 1)),
            k = eo(seg(t, tj, tj + 0.3));
          if (k <= 0) return;
          const on = t < lerp(t0, t1, (j + 1) / (STG.length - 1)) || j === STG.length - 1;
          box(
            c,
            p[0] - 66,
            p[1] - 19 - 4 * (1 - k),
            p[0] + 66,
            p[1] + 19 + 4 * (1 - k),
            (on ? 5 : 3.5) * px,
            SIG,
            on ? FILL : null,
          );
          if (j > 0) {
            const q = STG[j - 1];
            line(
              c,
              [q[0] + 66, q[1] - 19],
              [lerp(q[0] + 66, p[0] - 66, k), lerp(q[1] - 19, p[1] + 19, k)],
              2.5 * px,
            );
          }
        });
      });
  }
  // underlines under lit passages, on the table
  for (const pa of PAS) {
    if (st.dive && st.dive.pa === pa && st.full > 0.02) continue;
    const a = 1 - seg(t, pa.end, pa.end + 0.6);
    if (t < pa.t0 || a <= 0) continue;
    const ps = litP(pa, t);
    onItem(c, cam, pa.k, (px) => {
      c.globalAlpha = a;
      pa.b.forEach((q, i) => {
        if (ps[i] > 0) line(c, [q[0], q[3] + 6], [lerp(q[0], q[2], ps[i]), q[3] + 6], 3.5 * px);
      });
    });
  }
}

// inside the lens: the lit passage underlined as it is read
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
  text(c, "ti0", "THE RECORD · PART 1", x + 70, y + 84, "500 28px PM", "#8fa0ff");
  text(c, "ti1", "The Ladder", x + 66, y + 196, "600 112px SF", WHITE);
  text(
    c,
    "ti2",
    "How Gadaa organised a life, grade by grade",
    x + 70,
    y + 268,
    "400 32px PS",
    DIMW,
  );
  c.restore();
}

// the eleven grades, listed as the voice names them (screen right)
function gradeList(c, t) {
  const t0 = T.n08 + 1.2,
    t1 = E.n13 + 0.8;
  const k = eo(seg(t, t0, t0 + 0.5)),
    out = seg(t, t1, t1 + 0.4);
  if (k <= 0 || out >= 1) return;
  const x = 1300,
    y = 120,
    w = 570,
    rh = 62;
  const h = 96 + GROWS.length * rh + 54;
  c.save();
  c.globalAlpha = 1 - out;
  wipe(c, x - 4, y - 4, w + 8, h + 8, k);
  plate(c, x, y, w, h, 1.1);
  c.fillStyle = SIG;
  c.fillRect(x, y, 3, h);
  text(c, "gl-h", "THE ELEVEN GRADES · 8 YEARS EACH", x + 30, y + 52, "500 22px PM", "#a9b6ff");
  const cur = GT.filter((g) => t >= g).length - 1;
  GROWS.forEach(([no, nm, gl], i) => {
    const ti = GT[GROWS[i][3][0]],
      a = eo(seg(t, ti, ti + 0.35));
    if (a <= 0) return;
    const yy = y + 96 + i * rh + 30,
      on = GROWS[i][3].includes(cur) && t < T.n13;
    c.save();
    c.globalAlpha = (1 - out) * a * (on || t >= T.n13 ? 1 : 0.62);
    if (on) {
      c.fillStyle = "rgba(46,75,255,0.35)";
      c.fillRect(x + 12, yy - 36, w - 24, rh - 6);
      c.fillStyle = SIG;
      c.fillRect(x + 12, yy - 36, 5, rh - 6);
    }
    text(c, `gl-n${i}`, no, x + 34, yy + 2, "500 22px PM", "#a9b6ff");
    text(c, `gl-m${i}`, nm, x + 128, yy + 2, "500 28px PS", WHITE);
    text(c, `gl-g${i}`, gl, x + 330, yy + 2, "400 22px PS", DIMW);
    c.restore();
  });
  text(c, "gl-s", "Age-sets and Gadaa-grades, pp. 8–9", x + 30, y + h - 22, "400 18px PM", DIMW);
  c.restore();
}

// the election, stage by stage (screen right)
function stagesCard(c, t) {
  const t0 = T.n18 + 1.2,
    t1 = E.n23 + 0.9;
  const k = eo(seg(t, t0, t0 + 0.5)),
    out = seg(t, t1, t1 + 0.4);
  if (k <= 0 || out >= 1) return;
  const S4 = [
    ["1", "End of Qondaala", "six leaders elected on merit"],
    ["2", "+16 years · the Caffee", "clan delegates nominate three"],
    ["3", "The clan whose turn it is", "chooses the First Abbaa Gadaa"],
    ["4", "The Caffee", "examines him, and can refuse"],
  ];
  const x = 1250,
    y = 96,
    w = 620,
    rh = 118;
  const h = 92 + S4.length * rh + 128;
  c.save();
  c.globalAlpha = 1 - out;
  wipe(c, x - 4, y - 4, w + 8, h + 8, k);
  plate(c, x, y, w, h, 1.1);
  c.fillStyle = SIG;
  c.fillRect(x, y, 3, h);
  text(c, "st-h", "ELECTING THE ABBAA GADAA", x + 30, y + 52, "500 22px PM", "#a9b6ff");
  S4.forEach(([no, a1, a2], i) => {
    const a = eo(seg(t, STAGE[i], STAGE[i] + 0.4));
    if (a <= 0) return;
    const yy = y + 92 + i * rh,
      on = t < (STAGE[i + 1] ?? T.n23);
    c.save();
    c.globalAlpha = (1 - out) * a * (on ? 1 : 0.6);
    c.strokeStyle = on ? SIG : "rgba(143,160,255,0.6)";
    c.lineWidth = 3;
    c.beginPath();
    c.arc(x + 58, yy + 42, 24, 0, Math.PI * 2);
    c.stroke();
    if (on) {
      c.fillStyle = SIG;
      c.fill();
    }
    text(c, `st-n${i}`, no, x + 58, yy + 51, "500 24px PM", WHITE, { align: "center" });
    if (i < S4.length - 1)
      line(c, [x + 58, yy + 70], [x + 58, yy + rh + 12], 2, "rgba(143,160,255,0.5)");
    text(c, `st-a${i}`, a1, x + 104, yy + 36, "500 28px PS", WHITE);
    text(c, `st-b${i}`, a2, x + 104, yy + 72, "400 24px PS", DIMW);
    c.restore();
  });
  const e = eo(seg(t, wt("n23", "all", 0.45) - 0.1, wt("n23", "all", 0.45) + 0.4));
  if (e > 0) {
    c.save();
    c.globalAlpha = (1 - out) * e;
    const yy = y + 92 + S4.length * rh + 10;
    c.fillStyle = SIG;
    c.beginPath();
    c.roundRect(x + 30, yy, w - 60, 58, 3);
    c.fill();
    text(
      c,
      "st-eq",
      "all six: an equal vote, and each a veto",
      x + 52,
      yy + 38,
      "500 25px PS",
      WHITE,
    );
    c.restore();
  }
  text(c, "st-s", "Age-sets and Gadaa-grades, pp. 46–48", x + 30, y + h - 22, "400 18px PM", DIMW);
  c.restore();
}

// what the record shows, and where it comes from (the whole table)
const SRC = [
  ["Demmeksa, Age-sets and Gadaa-grades (2020)", "doi 10.5281/zenodo.18642769"],
  ["Demmeksa, Gadaa System in Practice", "doi 10.2139/ssrn.6085427"],
  ["Demmeksa, Gadaa Constitution", "doi 10.5281/zenodo.18642900"],
  ["quoted there: Bruce 1790 · Lobo 1620s · Legesse 2006", "all chapters CC BY 4.0"],
];
function summary(c, t) {
  const t0 = T.n32 + 0.2;
  const k = eo(seg(t, t0, t0 + 0.6)),
    out = seg(t, OFF - 0.35, OFF);
  if (k <= 0 || out >= 1) return;
  const x = 470,
    y = 120,
    w = 980,
    h = 760;
  c.save();
  c.globalAlpha = 1 - out;
  wipe(c, x - 4, y - 4, w + 8, h + 8, k);
  plate(c, x, y, w, h, 1.15);
  c.fillStyle = SIG;
  c.fillRect(x, y, 4, h);
  text(c, "su-h", "PART 1 · WHAT THE RECORD SHOWS", x + 50, y + 66, "500 24px PM", "#a9b6ff");
  const ITEMS = [
    ["elected leaders", "elected"],
    ["fixed terms", "fixed"],
    ["assemblies that could say no", "assemblies"],
    ["power that always moved on", "power"],
  ];
  ITEMS.forEach(([s, w0], i) => {
    const ti = wt("n32", w0, 0.4 + 0.15 * i) - 0.1,
      a = eo(seg(t, ti, ti + 0.35));
    if (a <= 0) return;
    const yy = y + 140 + i * 66;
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
    text(c, `su-${i}`, s, x + 110, yy, "600 40px SF", WHITE);
    c.restore();
  });
  const sy = y + 440;
  line(c, [x + 50, sy - 30], [x + w - 50, sy - 30], 1.5, "rgba(250,250,247,0.25)");
  SRC.forEach(([a1, a2], i) => {
    const a = eo(seg(t, t0 + 1.0 + i * 0.25, t0 + 1.4 + i * 0.25));
    c.save();
    c.globalAlpha = (1 - out) * a;
    text(c, `src-${i}`, a1, x + 50, sy + 14 + i * 42, "500 23px PS", WHITE);
    text(c, `srci-${i}`, a2, x + w - 50, sy + 14 + i * 42, "400 19px PM", DIMW, { align: "right" });
    c.restore();
  });
  const nx = eo(seg(t, T.n33 + 0.1, T.n33 + 0.5));
  if (nx > 0) {
    c.save();
    c.globalAlpha = (1 - out) * nx;
    c.fillStyle = SIG;
    c.beginPath();
    c.roundRect(x + 50, y + h - 96, 470, 58, 3);
    c.fill();
    text(c, "su-next", "NEXT · PART 2 · THE LAW", x + 74, y + h - 57, "500 26px PM", WHITE);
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
  card(
    c,
    t,
    T.n01 + 1.6,
    T.n02 + 0.4,
    CX,
    74,
    CW,
    [
      ["QUOTED ON P. 47", 22, "500 22px PM", "#a9b6ff"],
      ["James Bruce, Scottish traveller", 34, "500 34px PS"],
      ["Travels to Discover the Source of the Nile, 1790", 24, "400 24px PS", DIMW],
    ],
    "Bruce, pp. 403–404 · via Demmeksa, Age-sets p. 47",
    "bru",
  );
  card(
    c,
    t,
    wt("n03", "elected", 0.35) - 0.1,
    E.n03 + 0.7,
    CX,
    600,
    CW,
    [
      ["NOT A KING", 22, "500 22px PM", "#a9b6ff"],
      ["an elected office", 48, "600 48px SF"],
      ["one term · eight years", 28, "400 28px PS", DIMW],
    ],
    null,
    "king",
  );
  card(
    c,
    t,
    T.n14 + 1.6,
    E.n14 + 0.7,
    CX + 40,
    74,
    CW - 40,
    [
      ["FIVE PARTIES", 22, "500 22px PM", "#a9b6ff"],
      ["born into your father's party", 34, "500 34px PS"],
      ["each holds about one fifth of the people", 24, "400 24px PS", DIMW],
    ],
    "Age-sets and Gadaa-grades, p. 2",
    "par",
  );
  card(
    c,
    t,
    T.n15 + 0.5,
    E.n15 + 0.8,
    CX + 40,
    74 + 250,
    CW - 40,
    [
      ["THE CYCLE", 22, "500 22px PM", "#a9b6ff"],
      ["5 parties × 8 years = 40", 46, "500 46px PM"],
    ],
    "p. 80 · Figure 1.9",
    "cyc",
  );
  card(
    c,
    t,
    T.n16 + 1.4,
    E.n16 + 0.8,
    CX + 40,
    74,
    CW - 40,
    [
      ["FATHERS AND SONS", 22, "500 22px PM", "#a9b6ff"],
      ["five grades apart", 40, "600 40px SF"],
      ["a son takes office forty years after his father", 24, "400 24px PS", DIMW],
    ],
    "p. 6 · Figure 1.2; p. 80",
    "fs",
  );
  card(
    c,
    t,
    T.n17 + 1.8,
    E.n17 + 0.8,
    1060,
    640,
    800,
    [
      ["BY DESIGN", 22, "500 22px PM", "#a9b6ff"],
      ["no family, no generation, twice in a row", 34, "500 34px PS"],
    ],
    null,
    "twice",
  );
  card(
    c,
    t,
    T.n24 + 1.8,
    E.n24 + 0.6,
    CX + 40,
    74,
    CW - 40,
    [
      ["THE HANDOVER · EVERY 8 YEARS", 22, "500 22px PM", "#a9b6ff"],
      ["a week of seclusion", 40, "600 40px SF"],
      ["outgoing and incoming councils, together", 24, "400 24px PS", DIMW],
    ],
    "Age-sets and Gadaa-grades, p. 52",
    "sec",
  );
  card(
    c,
    t,
    T.n26 + 1.6,
    E.n26 + 0.8,
    CX + 40,
    74,
    CW - 40,
    [
      ["STAGGERED SUCCESSION", 22, "500 22px PM", "#a9b6ff"],
      ["+4 years as senior Raaba", 40, "600 40px SF"],
      ["beside the government in office", 24, "400 24px PS", DIMW],
    ],
    "p. 55 · Figure 1.6",
    "stg",
  );
  card(
    c,
    t,
    D.lob.full + 0.5,
    D.lob.rise + 0.2,
    CX,
    74,
    CW,
    [
      ["EYEWITNESS · 1620s", 22, "500 22px PM", "#a9b6ff"],
      ["Jerónimo Lobo, Jesuit", 34, "500 34px PS"],
      ["a leader chosen every eight years", 24, "400 24px PS", DIMW],
    ],
    "quoted in Gadaa System in Practice, p. 221",
    "lob",
  );
  card(
    c,
    t,
    T.n28 + 1.8,
    E.n28 + 0.8,
    CX + 40,
    74,
    CW - 40,
    [
      ["THE BORANA CHRONOLOGY", 22, "500 22px PM", "#a9b6ff"],
      ["1424 + 74 × 8 = 2016", 46, "500 46px PM"],
      ["seventy-four elected Abbaa Gadaas, by the chapter's count", 22, "400 22px PS", DIMW],
    ],
    "Gadaa System in Practice, p. 240 (after Legesse 2006)",
    "chr",
  );
  card(
    c,
    t,
    T.n29 + 1.6,
    E.n29 + 0.8,
    CX + 40,
    74,
    CW - 40,
    [
      ["UNESCO · 2016", 22, "500 22px PM", "#a9b6ff"],
      ["Intangible Cultural Heritage", 36, "600 36px SF"],
      ["11th session, Addis Ababa, 28 Nov – 2 Dec 2016", 22, "400 22px PS", DIMW],
    ],
    "Gadaa System in Practice, p. 241",
    "un",
  );
  card(
    c,
    t,
    wt("n30", "office", 0.2) - 0.1,
    E.n30 + 0.8,
    CX + 40,
    74,
    CW - 40,
    [
      ["THE LIMITS", 22, "500 22px PM", "#a9b6ff"],
      ["office: men only", 38, "600 38px SF"],
      ["Siiqqee: married women's own assemblies", 24, "400 24px PS", DIMW],
    ],
    "Gadaa Constitution, p. 127",
    "lim",
  );
  card(
    c,
    t,
    T.n31 + 0.6,
    E.n31 + 0.7,
    1060,
    560,
    800,
    [
      ["ALSO", 22, "500 22px PM", "#a9b6ff"],
      ["practice varied from region to region", 28, "500 28px PS"],
      ["much of the detail comes from oral tradition", 28, "500 28px PS"],
      ["central Oromia: political role broken by conquest, late 1800s", 22, "400 22px PS", DIMW],
    ],
    "Gadaa System in Practice, §4.1",
    "also",
  );
  titleCard(c, t);
  gradeList(c, t);
  stagesCard(c, t);
  tracker(c, t);
  summary(c, t);
  subtitles(c, t);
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
