// Wayna Daga — the reel's timeline: shots, narration and subtitle cards, the three battles (Shimbra Kure 1529,
// Wofla 1542, Wayna Daga 1543), the duel at Wayna Daga and its time map. The duel is authored in ACTION time τ; a
// time map turns it into film time: hit-stops freeze the fighters on each impact and the musket shot runs slow.
export const W = 1080,
  H = 1920;

// —— the duel: time map ——
export const DUEL_T0 = 89.6;
const TAU0 = 0.6; // the duel opens at τ = 0.6, film time DUEL_T0
export const SHOT = 8.4; // the musket ball strikes the imam
const HOLDS = [
  [3.2, 0.1], // spear meets sword
  [3.58, 0.07], // sword on shield
  [4.3, 0.06], // spear on shield
  [4.72, 0.05], // the hook bites
  [5.3, 0.06], // sword into the ground
  [SHOT, 0.22], // the musket ball
];
const SLOW = [[8.3, 8.95, 0.22]];
const HOLD = Object.fromEntries(HOLDS.map(([a, h]) => [a, h]));
// Knots [t, τ, fx]: walk the breakpoints in τ. Inside a slow section film time runs 1/rate faster than τ; a hold adds
// film time with τ frozen. fx (effect time) follows τ but keeps moving at half speed through holds, so sparks fly on.
function knots() {
  const bps = [...new Set([...HOLDS.map((h) => h[0]), ...SLOW.flatMap((s) => [s[0], s[1]])])].sort(
    (p, q) => p - q,
  );
  const rateAt = (tau) => (SLOW.find(([a, b]) => tau >= a && tau < b) || [0, 0, 1])[2];
  const K = [[DUEL_T0, TAU0, TAU0]];
  let t = DUEL_T0,
    tau = TAU0,
    fx = TAU0;
  for (const bp of [...bps, 200]) {
    const r = rateAt(tau);
    t += (bp - tau) / r;
    fx += bp - tau;
    tau = bp;
    K.push([t, tau, fx]);
    const h = HOLD[bp];
    if (h) {
      t += h;
      fx += h * 0.5 * rateAt(bp);
      K.push([t, tau, fx]);
    }
  }
  return K;
}
const KS = knots();
function interp(K, i0, i1, v) {
  if (v <= K[0][i0]) return K[0][i1] + (v - K[0][i0]);
  for (let i = 1; i < K.length; i++)
    if (v <= K[i][i0]) {
      const a = K[i - 1],
        b = K[i],
        d = b[i0] - a[i0];
      return d <= 0 ? a[i1] : a[i1] + ((v - a[i0]) / d) * (b[i1] - a[i1]);
    }
  return K[K.length - 1][i1];
}
export const tauOf = (t) => interp(KS, 0, 1, t); // film → action
export const tOf = (tau) => interp(KS, 1, 0, tau); // action → film (start of a hold)
export const fxOf = (t) => interp(KS, 0, 2, t); // film → effect time
export { HOLD };
const T = tOf;
const r1 = (v) => Math.round(v * 10) / 10;
export const DUEL_T1 = r1(T(10.6) + 4.2);
export const DUR = r1(DUEL_T1 + 21.4);

// —— shots (film time) ——
export const SHOTS = [
  { id: "map1", set: "map", a: 0, b: 11.0 },
  { id: "camp", set: "battle", a: 11.0, b: 21.8, bt: "camp" },
  { id: "skRidge", set: "battle", a: 21.8, b: 25.6, bt: "sk" },
  { id: "skCharge", set: "battle", a: 25.6, b: 29.4, bt: "sk" },
  { id: "skMelee", set: "battle", a: 29.4, b: 36.0, bt: "sk" },
  { id: "map2", set: "map", a: 36.0, b: 46.8 },
  { id: "march", set: "battle", a: 46.8, b: 55.4, bt: "march" },
  { id: "wVolley1", set: "battle", a: 55.4, b: 57.8, bt: "wof" },
  { id: "wVolley2", set: "battle", a: 57.8, b: 60.2, bt: "wof" },
  { id: "wMelee", set: "battle", a: 60.2, b: 64.2, bt: "wof" },
  { id: "wCapture", set: "battle", a: 64.2, b: 68.6, bt: "cap" },
  { id: "map3", set: "map", a: 68.6, b: 76.4 },
  { id: "wdRidge", set: "battle", a: 76.4, b: 80.6, bt: "wd" },
  { id: "wdCharge", set: "battle", a: 80.6, b: 84.2, bt: "wd" },
  { id: "wdMelee", set: "battle", a: 84.2, b: DUEL_T0, bt: "wd" },
  // the duel's own shots are cut on action time, below
  { id: "map4", set: "map", a: DUEL_T1, b: r1(DUEL_T1 + 8.6) },
  { id: "end", set: "battle", a: r1(DUEL_T1 + 8.6), b: DUR, bt: "end" },
];

// —— narration: line start (film time) and length; subtitle cards split at sentence breaks (offsets from the ASR) ——
const AFTER = DUEL_T1;
export const LINES = [
  { id: "n1", at: 1.0, dur: 2.712, cards: [[0, "The Horn of Africa. The 1520s."]] },
  {
    id: "n2",
    at: 4.4,
    dur: 6.215,
    cards: [
      [0, "In the highlands, the Christian empire of Ethiopia."],
      [3.3, "In the lowlands, the Muslim sultanate of Adal."],
    ],
  },
  {
    id: "n3",
    at: 11.6,
    dur: 4.193,
    cards: [[0, "In Adal, the imam Ahmad ibn Ibrahim united the lowland clans."]],
  },
  {
    id: "n4",
    at: 16.1,
    dur: 5.466,
    cards: [
      [0, "Somalis call him Gurey. Ethiopians call him Gragn."],
      [3.75, "Both names mean “the left-handed”."],
    ],
  },
  {
    id: "n5",
    at: 22.2,
    dur: 5.417,
    cards: [[0, "In 1529, at Shimbra Kure, he destroyed the army of Emperor Lebna Dengel."]],
  },
  {
    id: "n6",
    at: 36.6,
    dur: 5.24,
    cards: [
      [0, "For fourteen years, his armies swept across the empire."],
      [3.25, "Churches and monasteries burned."],
    ],
  },
  {
    id: "n7",
    at: 42.2,
    dur: 4.391,
    cards: [
      [0, "The emperor became a fugitive in his own land."],
      [2.7, "He died in 1540."],
    ],
  },
  {
    id: "n8",
    at: 47.2,
    dur: 7.864,
    cards: [
      [0, "His son Gelawdewos had asked Portugal for help."],
      [2.95, "In 1541, four hundred musketeers landed, led by Cristóvão da Gama."],
    ],
  },
  {
    id: "n9",
    at: 55.8,
    dur: 5.879,
    cards: [
      [0, "Ahmad answered with Ottoman gunners."],
      [2.4, "At Wofla, in 1542, the Portuguese were broken."],
    ],
  },
  {
    id: "n10",
    at: 64.6,
    dur: 3.931,
    cards: [[0, "Their commander, da Gama, was captured, and executed."]],
  },
  {
    id: "n11",
    at: 69.2,
    dur: 6.167,
    cards: [
      [0, "The survivors joined the young emperor."],
      [2.25, "In February 1543, near Lake Tana, they met Ahmad again."],
    ],
  },
  { id: "n12", at: 77.0, dur: 1.993, cards: [[0, "This was Wayna Daga."]] },
  {
    id: "n13",
    at: 84.6,
    dur: 3.52,
    cards: [[0, "Ahmad fought at the front, where his men could see him."]],
  },
  { id: "n14", at: 95.4, dur: 2.315, cards: [[0, "Then a Portuguese musketeer found him."]] },
  {
    id: "n15",
    at: r1(T(9.1)),
    dur: 3.284,
    cards: [
      [0, "The imam fell."],
      [0.62, "When his army saw it, it broke and ran."],
    ],
  },
  {
    id: "n16",
    at: AFTER + 0.6,
    dur: 6.119,
    cards: [
      [0, "Adal's conquest was over."],
      [2.0, "Both lands lay exhausted, and into the emptiness, the Oromo moved north."],
    ],
  },
  {
    id: "n17",
    at: r1(DUEL_T1 + 9.2),
    dur: 7.133,
    cards: [
      [0, "Ethiopians remember Gragn as a destroyer."],
      [2.85, "Somalis remember Gurey as a hero."],
      [5.4, "Both remember Wayna Daga."],
    ],
  },
];
// flat list of cards: [a, b, text]
export const CARDS = LINES.flatMap((L) =>
  L.cards.map(([o, text], i) => [
    L.at + o - 0.05,
    i + 1 < L.cards.length ? L.at + L.cards[i + 1][0] - 0.08 : L.at + L.dur + 0.35,
    text,
  ]),
);

// —— the duel: choreography [τ, pose, x, ease, air, flip]. Pose holds until the next key; position eases into it.
// 'run' cycles r0–r3, 'breath' alternates guard/guard2. A = an imperial warrior (spear, faces +x), B = Imam Ahmad
// (sword, faces −x). x is authored at the Damot test's scale and squeezed by SX for the vertical frame.
export const SX = 0.62;
const sx = (keys) => keys.map((k) => [k[0], k[1], k[2] * SX, k[3], k[4], k[5]]);
export const A = sx([
  [0, "breath", -3.0],
  [2.2, "run", -3.0],
  [3.0, "windup", -1.9, "i"],
  [3.12, "thrust", -1.98, "o"],
  [3.2, "thrust", -1.72, "o"],
  [3.36, "guard", -1.9, "o"],
  [3.46, "block", -1.9],
  [3.62, "block", -2.08, "o"],
  [3.72, "leap", -2.08],
  [3.9, "leap", -2.22, "o", 0.62],
  [4.06, "guard", -2.3, "i", 0],
  [4.16, "windup", -2.3, "o"],
  [4.24, "thrust", -2.3],
  [4.3, "thrust", -2.0, "o"],
  [4.38, "windup", -2.1, "o"],
  [4.45, "thrust", -2.1],
  [4.52, "thrust", -1.8, "o"],
  [4.62, "guard", -1.82, "o"],
  [4.85, "stumble", -1.82],
  [5.0, "stumble", -1.3, "o"],
  [5.14, "duck", -1.32],
  [5.32, "duck", -2.4, "o"],
  [5.44, "sweep", -2.4],
  [5.56, "sweep", -2.0, "o"],
  [5.9, "guard", -2.1, "io"],
  [6.0, "breath", -2.1],
  [7.6, "run", -2.1],
  [8.38, "run", -0.95, "i"],
  [8.52, "guard", -0.8, "o"],
  [9.3, "breath", -0.8],
]);
export const B = sx([
  [0, "breath", 3.0],
  [2.2, "run", 3.0],
  [3.0, "raise", 1.6, "i"],
  [3.14, "slash", 1.7, "o"],
  [3.2, "slash", 1.38, "o"],
  [3.34, "raise", 1.2, "o"],
  [3.5, "slash", -0.4, "o"],
  [3.58, "slash", -0.75, "o"],
  [3.68, "slashLow", -0.75],
  [3.8, "slashLow", -0.95, "o"],
  [3.9, "guard", -0.8, "o"],
  [4.12, "guard", 1.0, "io"],
  [4.2, "block", 1.0],
  [4.34, "block", 1.2, "o"],
  [4.42, "duck", 1.2],
  [4.52, "duck", 1.5, "o"],
  [4.6, "hook", 1.5],
  [4.72, "hook", -0.2, "o"],
  [4.8, "yank", -0.2],
  [4.92, "yank", 0.4, "o"],
  [5.02, "raise", 0.4],
  [5.18, "raise", 0.2, "o"],
  [5.2, "slash", 0.2],
  [5.3, "slash", -0.1, "o"],
  [5.44, "leap", 0.0],
  [5.62, "leap", 0.9, "o", 0.55],
  [5.8, "guard", 1.6, "i", 0],
  [5.95, "guard", 1.9, "o"],
  [6.0, "breath", 1.9],
  [7.6, "run", 1.9],
  [8.3, "raise", 1.0, "i"],
  [SHOT, "hit", 0.95],
  [8.46, "hitE", 1.1],
  [8.7, "hitE", 1.3, "o"],
  [8.78, "kneelE", 1.3],
  [10.0, "kneelE", 1.36, "io"],
  [10.3, "fallE", 1.5, "o"],
]);
export const Z = { A: 0.12, B: -0.12 };
export const DISARM = 4.85; // the warrior's shield is torn away by the imam's hook
// the musketeer: runs in behind the warrior, kneels, aims, fires
export const MUSK = {
  x0: -9.0,
  x: -3.3,
  z: -1.1,
  run: [6.5, 7.45],
  fire: 8.34,
};

// —— impacts: τ, kind, contact point ('A'/'B' weapon tip, 'offA'/'offB' shield hand, 'chestB', 'mid'), power ——
export const HITS = [
  { tau: 3.2, kind: "clash", at: "A", p: 1.0 },
  { tau: 3.58, kind: "shield", at: "offA", p: 0.7 },
  { tau: 3.8, kind: "whiff", at: "B", p: 0.3 },
  { tau: 4.3, kind: "shield", at: "offB", p: 0.6 },
  { tau: 4.52, kind: "whiff", at: "A", p: 0.3 },
  { tau: 4.72, kind: "hook", at: "offA", p: 0.6 },
  { tau: 5.3, kind: "ground", at: "B", p: 0.8 },
  { tau: 5.56, kind: "whiff", at: "A", p: 0.35 },
  { tau: SHOT, kind: "shot", at: "chestB", p: 1.2 },
];
export const DUST = [
  [3.0, "A"],
  [3.0, "B"],
  [3.62, "A"],
  [4.06, "A"],
  [5.32, "A"],
  [5.56, "A"],
  [5.8, "B"],
  [3.5, "B"],
  [8.5, "A"],
  [8.78, "B"],
  [10.3, "B"],
];
export const DUEL_SHOTS = [
  { id: "dEst", a: DUEL_T0, b: T(2.2) },
  { id: "dCharge", a: T(2.2), b: T(3.42) },
  { id: "dFlurry", a: T(3.42), b: T(4.6) },
  { id: "dDisarm", a: T(4.6), b: T(5.95) },
  { id: "dStand", a: T(5.95), b: T(7.55) },
  { id: "dRun", a: T(7.55), b: T(8.2) },
  { id: "dShot", a: T(8.2), b: T(SHOT) },
  { id: "dFall", a: T(SHOT), b: T(10.6) },
  { id: "dRout", a: T(10.6), b: DUEL_T1 },
].map((s) => ({ ...s, set: "battle", bt: "wd" }));
export const ALL_SHOTS = [...SHOTS, ...DUEL_SHOTS].sort((p, q) => p.a - q.a);
export const shotAt = (t) =>
  ALL_SHOTS.find((s) => t >= s.a && t < s.b) || ALL_SHOTS[ALL_SHOTS.length - 1];

// —— the battles: pairs locked in looping exchanges. Each loop: A thrusts into B's shield, then B cuts and A blocks.
// A stands on the left and faces +x. 'charger' runs in from its side at ch0 while the other side holds; some pairs
// end with one man down.
export const LOOP = 1.3;
const POS = [
  [-2.6, -2.2, 0.45, 3.7],
  [2.4, -2.8, 0.8, 4.1],
  [-1.2, -5.0, 0.25, 3.9],
  [1.8, -6.4, 0.65, 4.3],
  [-3.6, -7.8, 1.0, 4.5],
  [3.8, -0.8, 0.15, 3.8],
  [-0.4, -9.6, 0.55, 4.7],
  [2.6, -10.6, 0.9, 4.8],
  [-3.0, 1.8, 0.35, 3.6],
  [0.6, -3.9, 0.1, 4.0],
];
function pairsOf(ch0, ak, bk, downs = {}, front = []) {
  return POS.map(([x, z, ph, dt], i) => ({
    x,
    z,
    ph,
    a: ak[i % ak.length],
    b: bk[i % bk.length],
    arrive: ch0 + dt,
    ...(downs[i] || {}),
    front: front.includes(i),
  }));
}
export const BATTLES = {
  // Shimbra Kure: the Adal army (A) charges the imperial line (B)
  sk: {
    ch0: 25.6,
    end: 36.0,
    charger: "A",
    pairs: pairsOf(
      25.6,
      ["adal", "adalS", "adal"],
      ["aby", "abyS"],
      { 2: { downB: 31.6 }, 4: { downA: 33.9 }, 8: { downB: 32.6 }, 1: { downB: 34.4 } },
      [5, 8],
    ),
    guns: [],
  },
  // Wofla: after the volleys, Adal swordsmen (B) rush the Portuguese (A)
  wof: {
    ch0: 59.4,
    end: 64.2,
    charger: "B",
    pairs: pairsOf(59.4, ["portuS", "portuS", "portuS"], ["adalS", "adal"], {
      0: { downA: 61.9 },
      3: { downA: 62.5 },
      8: { downA: 63.3 },
      6: { downA: 62.9 },
    }),
    guns: [],
  },
  // Wayna Daga: the imperial army and the Portuguese (A) charge the Adal line (B)
  wd: {
    ch0: 80.6,
    end: 0, // set below: the duel's end
    charger: "A",
    pairs: pairsOf(
      80.6,
      ["aby", "portuS", "abyS"],
      ["adal", "adalS"],
      { 2: { downB: 86.4 }, 4: { downA: 88.2 }, 8: { downB: 87.1 }, 7: { downB: 88.8 } },
      [5, 8],
    ),
    // Portuguese musketeers on the imperial flank (A side, facing +x); Ottoman gunners on the Adal flank
    guns: [
      { kind: "portu", x: -5.2, z: -4.2, flip: false, fire: [81.6, 84.6, 87.2] },
      { kind: "portu", x: -5.8, z: -6.4, flip: false, fire: [82.3, 85.5, 88.4] },
      { kind: "portu", x: -4.6, z: -8.6, flip: false, fire: [83.1, 86.3, 89.0] },
      { kind: "turk", x: 5.4, z: -7.4, flip: true, fire: [82.8, 86.0] },
      { kind: "turk", x: 6.0, z: -9.6, flip: true, fire: [83.6, 87.6] },
    ],
  },
};
BATTLES.wd.end = DUEL_T1;
// a melee loop, u in [0, LOOP): pose and x offset for each side, and the contacts
export const LOOP_A = [
  [0, "guard", -0.62],
  [0.16, "windup", -0.66],
  [0.28, "thrust", -0.4],
  [0.46, "guard", -0.6],
  [0.66, "guard2", -0.6],
  [0.8, "block", -0.66],
  [1.0, "guard", -0.62],
];
export const LOOP_B = [
  [0, "guard", 0.62],
  [0.22, "block", 0.66],
  [0.44, "guard", 0.6],
  [0.62, "raise", 0.64],
  [0.76, "slash", 0.4],
  [0.98, "guard", 0.6],
];
export const LOOP_HITS = [
  [0.3, "shield", "offB", 0.55],
  [0.8, "clash", "B", 0.55],
];
// melee contacts in film time: { t, bt, pair, kind, at, p } — loops run from arrival until a man is down (front
// pairs at Wayna Daga leave the field when the duel starts)
export function meleeEvents() {
  const E = [];
  for (const [bt, Bt] of Object.entries(BATTLES))
    Bt.pairs.forEach((pr, i) => {
      const end = Math.min(
        pr.downA ?? 1e9,
        pr.downB ?? 1e9,
        pr.front && bt === "wd" ? DUEL_T0 : Bt.end,
      );
      for (let k = -1; k < 40; k++)
        for (const [u, kind, at, p] of LOOP_HITS) {
          const t = pr.arrive - pr.ph * LOOP + k * LOOP + u;
          if (t >= pr.arrive + 0.05 && t < end - 0.1) E.push({ t, bt, pair: i, kind, at, p, u });
        }
    });
  return E.sort((p, q) => p.t - q.t);
}

// —— Wofla: the volley lines. Ottoman gunners (right, facing −x) and Portuguese (left, facing +x) in two ranks ——
export const VOLLEY = {
  turk: [0, 1, 2, 3, 4, 5].map((i) => ({
    x: 3.4 + (i % 2) * 0.9,
    z: -0.6 - Math.floor(i / 2) * 1.6 - (i % 2) * 0.5,
    fire: i % 2 ? [56.9, 58.7] : [55.9, 57.8, 59.5],
  })),
  portu: [0, 1, 2, 3, 4, 5].map((i) => ({
    x: -3.4 - (i % 2) * 0.9,
    z: -0.4 - Math.floor(i / 2) * 1.6 - (i % 2) * 0.5,
    fire: i % 2 ? [57.3] : [56.4, 58.2],
    down: { 1: 56.05, 2: 57.95, 4: 59.65 }[i],
  })),
};
// the march: Portuguese column, da Gama at its head, the banner in the second rank
export const MARCH = { t0: 46.8, t1: 55.4, speed: 1.35 };
