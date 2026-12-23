// The Oromo Expansion — the reel's timeline: shots, narration and subtitle cards, the duel choreography and its
// time map, and the melee loops. The duel is authored in ACTION time τ; a time map turns it into film time:
// hit-stops freeze the fighters for a few frames on each impact and the final cross runs in slow motion.
export const DUR = 86;
export const W = 1080,
  H = 1920;

// —— shots (film time) ——
export const DUEL_T0 = 48.0,
  DUEL_T1 = 62.0;
export const SHOTS = [
  { id: "map1", set: "map", a: 0, b: 9.6 },
  { id: "map2", set: "map", a: 9.6, b: 19.6 },
  { id: "odaa", set: "odaa", a: 19.6, b: 27.0 },
  { id: "camp", set: "battle", a: 27.0, b: 32.2 },
  { id: "ridge", set: "battle", a: 32.2, b: 37.4 },
  { id: "charge", set: "battle", a: 37.4, b: 41.6 },
  { id: "melee", set: "battle", a: 41.6, b: 48.0 },
  // the duel's own shots are cut on action time, below
  { id: "map3", set: "map", a: 62.0, b: 71.0 },
  { id: "end", set: "odaa", a: 71.0, b: DUR },
];

// —— narration: line start (film time) and length; subtitle cards split at sentence breaks (offsets from the ASR) ——
export const LINES = [
  { id: "n1", at: 1.0, dur: 2.882, cards: [[0, "The 1500s. The highlands of Ethiopia."]] },
  {
    id: "n2",
    at: 4.4,
    dur: 4.73,
    cards: [[0, "Years of war with the Adal sultanate had left the Christian empire exhausted."]],
  },
  { id: "n3", at: 9.8, dur: 2.868, cards: [[0, "From the south, the Oromo began to move north."]] },
  {
    id: "n4",
    at: 13.2,
    dur: 5.726,
    cards: [
      [0, "The empire's chroniclers called it an invasion."],
      [2.85, "Historians call it the great Oromo expansion."],
    ],
  },
  {
    id: "n5",
    at: 20.0,
    dur: 6.455,
    cards: [
      [0, "Oromo society ran on gadaa."],
      [2.5, "Every eight years, a new generation took power, and led its own wars."],
    ],
  },
  {
    id: "n6",
    at: 27.4,
    dur: 4.69,
    cards: [[0, "In 1593, a monk named Bahrey asked why the empire kept losing."]],
  },
  {
    id: "n7",
    at: 32.6,
    dur: 4.047,
    cards: [[0, "Among the Oromo, he wrote, every man of the age-set was a warrior."]],
  },
  {
    id: "n8",
    at: 37.6,
    dur: 4.012,
    cards: [[0, "Emperor Sarsa Dengel fought them for decades, and won many battles."]],
  },
  {
    id: "n9",
    at: 62.6,
    dur: 3.284,
    cards: [[0, "But battles were won and lost, and the movement did not stop."]],
  },
  {
    id: "n10",
    at: 66.4,
    dur: 4.118,
    cards: [[0, "Within a century, Oromo groups had settled across much of the highlands."]],
  },
  {
    id: "n11",
    at: 71.4,
    dur: 7.334,
    cards: [
      [0, "In time, the peoples intertwined."],
      [2.25, "By the 1750s, an emperor's mother was Oromo,"],
      [5.45, "and Oromo was spoken at court."],
    ],
  },
  {
    id: "n12",
    at: 79.6,
    dur: 3.245,
    cards: [[0, "Today, the Oromo are Ethiopia's largest people."]],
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

// —— the duel: time map ——
const TAU0 = 0.6; // the duel opens at τ = 0.6, film time DUEL_T0
const HOLDS = [
  [3.2, 0.1], // spear meets shotel
  [3.58, 0.07], // shotel on shield
  [4.3, 0.06], // spear on shield
  [4.72, 0.05], // the hook bites
  [5.3, 0.06], // shotel into the ground
  [8.0, 0.26], // the final cross
];
const SLOW = [[7.8, 8.18, 0.2]];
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

// —— the duel: choreography [τ, pose, x, ease, air, flip]. Pose holds until the next key; position eases into it.
// 'run' cycles r0–r3, 'breath' alternates guard/guard2 (or the pose's own pair). A = Abba Duula (spear, faces +x),
// B = the Abyssinian commander (shotel, faces −x). flip (optional) turns a fighter round after the final pass.
// x is authored at the test's scale and squeezed by SX for the vertical frame.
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
  [7.2, "run", -2.1],
  [7.82, "leap", -0.95, "i"],
  [7.92, "overhead", -0.45, "o", 0.95],
  [8.0, "strike", 0.15, "l", 0.55],
  [8.18, "strike", 2.0, "o", 0],
  [8.3, "strikeH", 2.0],
  [9.3, "broken", 2.0, null, 0, true],
  [9.9, "broken", 1.7, "io", 0, true],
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
  [7.2, "run", 1.9],
  [7.82, "run", 0.95, "i"],
  [7.86, "low", 0.8, "o"],
  [7.98, "upper", 0.1, "l"],
  [8.18, "upper", -2.0, "o"],
  [8.3, "upperH", -2.0],
  [9.4, "empty", -2.0, null, 0, true],
  [10.0, "empty", -1.7, "io", 0, true],
]);
export const Z = { A: 0.12, B: -0.12 };
export const DISARM = 4.85, // Duula's shield is torn away by the hook
  BREAK = 8.0; // the final cross: the spear snaps, the shotel is torn from the commander's hand

// —— impacts: τ, kind, contact point ('A'/'B' weapon tip, 'offA'/'offB' shield hand, 'mid'), power ——
export const HITS = [
  { tau: 3.2, kind: "clash", at: "A", p: 1.0 },
  { tau: 3.58, kind: "shield", at: "offA", p: 0.7 },
  { tau: 3.8, kind: "whiff", at: "B", p: 0.3 },
  { tau: 4.3, kind: "shield", at: "offB", p: 0.6 },
  { tau: 4.52, kind: "whiff", at: "A", p: 0.3 },
  { tau: 4.72, kind: "hook", at: "offA", p: 0.6 },
  { tau: 5.3, kind: "ground", at: "B", p: 0.8 },
  { tau: 5.56, kind: "whiff", at: "A", p: 0.35 },
  { tau: 8.0, kind: "final", at: "mid", p: 1.6 },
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
  [8.18, "A"],
  [8.18, "B"],
  [9.9, "A"],
  [10.0, "B"],
];
const T = tOf;
export const DUEL_SHOTS = [
  { id: "dEst", set: "battle", a: DUEL_T0, b: T(2.2) },
  { id: "dCharge", set: "battle", a: T(2.2), b: T(3.42) },
  { id: "dFlurry", set: "battle", a: T(3.42), b: T(4.6) },
  { id: "dDisarm", set: "battle", a: T(4.6), b: T(5.95) },
  { id: "dStand", set: "battle", a: T(5.95), b: T(7.2) },
  { id: "dPass", set: "battle", a: T(7.2), b: T(8.5) },
  { id: "dAfter", set: "battle", a: T(8.5), b: DUEL_T1 },
];
export const ALL_SHOTS = [...SHOTS, ...DUEL_SHOTS].sort((p, q) => p.a - q.a);
export const shotAt = (t) =>
  ALL_SHOTS.find((s) => t >= s.a && t < s.b) || ALL_SHOTS[ALL_SHOTS.length - 1];

// —— the melee (41.6–48): pairs locked in looping exchanges. Each loop: A thrusts into B's shield, then B cuts and
// A blocks. kinds: [A side (Oromo), B side (Abyssinian)]. Some pairs end with one man down.
export const MELEE_T0 = 41.6,
  MELEE_T1 = 48.0,
  LOOP = 1.3;
export const PAIRS = [
  { x: -2.6, z: -2.2, a: "oromo", b: "aby", ph: 0.45, arrive: 41.3 },
  { x: 2.4, z: -2.8, a: "oromo", b: "abyS", ph: 0.8, arrive: 41.7 },
  { x: -1.2, z: -5.0, a: "oromo", b: "aby", ph: 0.25, arrive: 41.5, downB: 45.2 },
  { x: 1.8, z: -6.4, a: "oromo", b: "abyS", ph: 0.65, arrive: 41.9 },
  { x: -3.6, z: -7.8, a: "oromo", b: "aby", ph: 1.0, arrive: 42.1, downA: 46.4 },
  { x: 3.8, z: -0.8, a: "oromo", b: "aby", ph: 0.15, arrive: 41.4, front: true },
  { x: -0.4, z: -9.6, a: "oromo", b: "abyS", ph: 0.55, arrive: 42.3 },
  { x: 2.6, z: -10.6, a: "oromo", b: "aby", ph: 0.9, arrive: 42.4 },
  { x: -3.0, z: 1.8, a: "oromo", b: "aby", ph: 0.35, arrive: 41.2, downB: 46.9, front: true },
  { x: 0.6, z: -3.9, a: "oromo", b: "abyS", ph: 0.1, arrive: 41.6 },
];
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
// musketeers on the Abyssinian flank: x, z, firing times (film)
export const GUNS = [
  { x: 5.2, z: -4.2, fire: [38.6, 42.4, 45.1] },
  { x: 5.8, z: -6.4, fire: [39.3, 43.5, 46.6] },
  { x: 4.6, z: -8.6, fire: [40.1, 44.3, 47.2] },
];

// melee contacts in film time: { t, pair, kind, at, p } — loops run from arrival until a man is down (front pairs
// leave the field when the duel starts)
export function meleeEvents() {
  const E = [];
  PAIRS.forEach((pr, i) => {
    const end = Math.min(pr.downA ?? 1e9, pr.downB ?? 1e9, pr.front ? DUEL_T0 : DUEL_T1);
    for (let k = -1; k < 40; k++)
      for (const [u, kind, at, p] of LOOP_HITS) {
        const t = pr.arrive - pr.ph * LOOP + k * LOOP + u;
        if (t >= pr.arrive + 0.05 && t < end - 0.1) E.push({ t, pair: i, kind, at, p, u });
      }
  });
  return E.sort((p, q) => p.t - q.t);
}
