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
  [T.n05 + 1.2, left(hw("masters", [600, 700]), 0.6, 300), 0.6, -1.2],
  ...diveKeys(D.mas, P_.mas, -1.2, [-300, -250]),
  [T.n07 + 1.0, hw("masters", [500, 600]), 0.34, -0.6],
  [E.n09 + 0.2, hw("masters", [560, 640]), 0.36, -0.6],
  // 2. kings of their own
  [T.n10 + 1.2, left(hw("mootii", [600, 1300]), 0.6, 300), 0.6, 1.5],
  ...read(T.n11 + 0.6, E.n11 + 0.2, P_.mon, 0.9, 1.5),
  [T.n12 + 1.0, mid(hw("mootii", [600, 1300]), hw("impose", [600, 300])), 0.36, 0],
  ...read(T.n13 + 0.6, PA.imp.t1 + 0.5, P_.imp, 0.9, -1.3),
  ...read(PA.ces.t0 - 0.6, E.n13 + 0.2, P_.ces, 0.9, -1.3),
  [T.n14 + 1.0, left(hw("impose", [600, 700]), 0.6, 300), 0.6, -1.3],
  [E.n15 + 0.2, add2(left(hw("impose", [600, 760]), 0.58, 300), [10, 10]), 0.58, -1.3],
  // 3. the conquest
  ...read(T.n16 + 1.0, E.n16 + 0.2, P_.trp, 0.9, 1.4),
  ...read(T.n17 + 0.2, E.n17 + 0.2, P_.fel, 0.9, 1.4),
  [T.n18 + 1.0, left(hw("rifles", [600, 700]), 0.6, 300), 0.6, -1.6],
  ...diveKeys(D.rif, P_.rif, -1.6, [100, 120]),
  ...read(PA.spr.t0 - 0.3, E.n18 + 0.2, P_.spr, 0.9, -1.6),
  [T.n19 + 1.0, mid(hw("rifles", [600, 900]), hw("halved", [600, 900])), 0.3, 0],
  [E.n19 + 0.2, add2(mid(hw("rifles", [600, 900]), hw("halved", [600, 900])), [-20, 0]), 0.31, 0],
  [T.n20 + 1.0, left(hw("halved", [600, 600]), 0.6, 300), 0.6, 1.2],
  ...read(PA.hal.t0 - 0.8, E.n21 + 0.2, P_.hal, 0.9, 1.2),
  ...read(T.n22 + 1.6, E.n22 + 0.2, P_.apo, 0.88, 1.4),
  [T.n23 + 1.0, mid(hw("conq", [600, 900]), hw("rifles", [600, 900])), 0.26, 0.3],
  [E.n23 + 0.2, add2(mid(hw("conq", [600, 900]), hw("rifles", [600, 900])), [-20, 20]), 0.27, 0.3],
  // 4. banned, and kept
  ...read(T.n24 + 1.4, E.n24 + 0.2, P_.ban, 0.9, -1.4),
  ...read(T.n25 + 1.4, E.n25 + 0.2, P_.era, 0.9, 1.2),
  ...read(T.n26 + 1.4, E.n26 + 0.2, P_.mtw, 0.9, -1.6),
  ...read(T.n27 + 1.4, E.n27 + 0.2, P_.jud, 0.9, 1.5),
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
  ["Demmeksa, Gadaa System in Practice: Past and Present", "doi 10.2139/ssrn.6085427"],
  ["Demmeksa, Background to Self-determination", "doi 10.5281/zenodo.18289923"],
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
  const dimT =
    0.4 * ss(seg(t, E.n04 + 0.2, E.n04 + 0.8)) * (1 - ss(seg(t, T.n05 + 0.3, T.n05 + 0.9)));
  const dimS = 0.32 * ss(seg(t, T.n29, T.n29 + 0.6)) * (1 - ss(seg(t, OFF - 0.3, OFF)));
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
