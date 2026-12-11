// Damot Duel — the choreography. Everything is authored in ACTION time τ; a time map turns it into film time t:
// hit-stops freeze the fighters for a few frames on each impact, and the final pass runs in slow motion.
export const DUR = 17.5;

// —— time map ——
const HOLDS = [
  [3.2, 0.1], // spear meets shotel
  [3.58, 0.07], // shotel on shield
  [4.3, 0.06], // spear on shield
  [4.72, 0.05], // the hook bites
  [5.3, 0.06], // shotel into the ground
  [8.8, 0.24], // the final cross
];
const SLOW = [[8.6, 8.98, 0.2]];
// Knots [t, τ, fx]: walk the breakpoints in τ. Inside a slow section film time runs 1/rate faster than τ; a hold adds
// film time with τ frozen. fx (effect time) follows τ but keeps moving at half speed through holds, so sparks fly on.
function knots() {
  const bps = [...new Set([...HOLDS.map((h) => h[0]), ...SLOW.flatMap((s) => [s[0], s[1]])])].sort(
    (p, q) => p - q,
  );
  const rateAt = (tau) => (SLOW.find(([a, b]) => tau >= a && tau < b) || [0, 0, 1])[2];
  const K = [[0, 0, 0]];
  let t = 0,
    tau = 0,
    fx = 0;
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
const HOLD = Object.fromEntries(HOLDS.map(([a, h]) => [a, h]));
const KS = knots();
function interp(K, i0, i1, v) {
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
export const fxOf = (t) => interp(KS, 0, 2, t); // film → effect time (sparks keep flying through hit-stops, slowed in slow motion)
export { HOLD };

// —— choreography: [τ, pose, x, ease, air]. Pose holds until the next key; position eases into each key.
// 'run' cycles r0–r3, 'breath' alternates guard/guard2. A = Damot (spear, faces +x), B = Shewa (shotel, faces −x).
export const A = [
  [0, "breath", -4.2],
  [2.2, "run", -4.2],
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
  [8.0, "run", -2.1],
  [8.62, "leap", -0.95, "i"],
  [8.72, "overhead", -0.45, "o", 0.95],
  [8.8, "strike", 0.15, "l", 0.55],
  [8.98, "strike", 2.0, "o", 0],
  [9.1, "strikeH", 2.0],
  [10.9, "victory", 2.0],
];
export const B = [
  [0, "breath", 4.2],
  [2.2, "run", 4.2],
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
  [8.0, "run", 1.9],
  [8.62, "run", 0.95, "i"],
  [8.66, "low", 0.8, "o"],
  [8.78, "upper", 0.1, "l"],
  [8.98, "upper", -2.0, "o"],
  [9.1, "upperH", -2.0],
  [10.2, "upperB", -2.0],
  [10.5, "kneel", -2.0],
];
export const Z = { A: 0.12, B: -0.12 };
export const DISARM = 4.85, // the Damot shield is torn away
  SNAP = 10.2; // the shotel blade breaks

// —— impacts: τ, kind, who supplies the contact point ('A'/'B' weapon tip, 'mid' between both), power ——
export const HITS = [
  { tau: 3.2, kind: "clash", at: "A", p: 1.0 },
  { tau: 3.58, kind: "shield", at: "offA", p: 0.7 },
  { tau: 3.8, kind: "whiff", at: "B", p: 0.3 },
  { tau: 4.3, kind: "shield", at: "offB", p: 0.6 },
  { tau: 4.52, kind: "whiff", at: "A", p: 0.3 },
  { tau: 4.72, kind: "hook", at: "offA", p: 0.6 },
  { tau: 5.3, kind: "ground", at: "B", p: 0.8 },
  { tau: 5.56, kind: "whiff", at: "A", p: 0.35 },
  { tau: 8.8, kind: "final", at: "mid", p: 1.6 },
];
// footfalls that kick up dust: τ, who
export const DUST = [
  [3.0, "A"],
  [3.0, "B"],
  [3.62, "A"],
  [4.06, "A"],
  [5.32, "A"],
  [5.56, "A"],
  [5.8, "B"],
  [3.5, "B"],
  [8.98, "A"],
  [8.98, "B"],
  [10.5, "B"],
];

// —— shots (film time) ——
const T = tOf;
export const SHOTS = [
  { id: "est", a: 0, b: T(2.2) },
  { id: "charge", a: T(2.2), b: T(3.42) },
  { id: "flurry", a: T(3.42), b: T(4.6) },
  { id: "disarm", a: T(4.6), b: T(5.95) },
  { id: "standoff", a: T(5.95), b: T(8.0) },
  { id: "pass", a: T(8.0), b: T(9.3) },
  { id: "after", a: T(9.3), b: T(10.9) },
  { id: "crane", a: T(10.9), b: DUR },
];
export const shotAt = (t) => SHOTS.find((s) => t >= s.a && t < s.b) || SHOTS[SHOTS.length - 1];
