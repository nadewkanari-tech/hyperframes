// Export the film-time sound cues (narration, duel, battles, volleys, the musket shot, crowd moments) from story.js
// → tools/cues.json, read by score.py.
import fs from "node:fs";
import {
  A,
  B,
  HITS,
  DUST,
  DISARM,
  SHOT,
  MUSK,
  ALL_SHOTS,
  LINES,
  DUR,
  tOf,
  HOLD,
  BATTLES,
  VOLLEY,
  meleeEvents,
  DUEL_T0,
  DUEL_T1,
} from "../story.js";
const SWING = new Set([
  "thrust",
  "slash",
  "slashLow",
  "sweep",
  "upper",
  "hook",
  "overhead",
  "strike",
  "yank",
]);
const whoosh = [],
  steps = [];
for (const [who, K] of [
  ["A", A],
  ["B", B],
]) {
  K.forEach((k, i) => {
    const prev = K[i - 1];
    if (SWING.has(k[1]) && (!prev || prev[1] !== k[1]))
      whoosh.push({ t: tOf(k[0]) - 0.04, who, pose: k[1], slow: false });
    if (k[1] === "run") {
      const end = K[i + 1][0];
      for (let tau = k[0] + 0.04; tau < end; tau += 2 / 13) steps.push({ t: tOf(tau), who });
    }
  });
}
// the musketeer's run
for (let tau = MUSK.run[0] + 0.04; tau < MUSK.run[1]; tau += 2 / 13)
  steps.push({ t: tOf(tau), who: "A" });
const pan = (x) => Math.max(-0.8, Math.min(0.8, x / 5));
const guns = [
  ...Object.values(BATTLES).flatMap((Bt) =>
    Bt.guns.flatMap((g) => g.fire.map((t) => ({ t, pan: pan(g.x) }))),
  ),
  ...VOLLEY.turk.flatMap((g) => g.fire.map((t) => ({ t, pan: 0.5 }))),
  ...VOLLEY.portu.flatMap((g) =>
    g.fire.filter((t) => !(g.down && t > g.down)).map((t) => ({ t, pan: -0.5 })),
  ),
].sort((p, q) => p.t - q.t);
const ROUT = tOf(10.6) - 0.5;
const cues = {
  dur: DUR,
  shots: ALL_SHOTS,
  lines: LINES.map((l) => ({ id: l.id, at: l.at, dur: l.dur })),
  hits: HITS.map((h) => ({ ...h, t: tOf(h.tau), hold: HOLD[h.tau] || 0 })),
  dust: DUST.map(([tau, who]) => ({ t: tOf(tau), who })),
  whoosh,
  steps,
  disarm: tOf(DISARM),
  shieldLand: [tOf(DISARM + 0.6), tOf(DISARM + 0.96)],
  musket: tOf(MUSK.fire),
  shot: tOf(SHOT),
  swordLand: tOf(SHOT + 0.74),
  kneel: tOf(8.78),
  fall: tOf(10.3),
  slow: [tOf(8.3), tOf(8.95)],
  duelRuns: [tOf(2.2), tOf(5.95)],
  standoff: [tOf(5.95), tOf(7.6)],
  lastRun: [tOf(7.6), tOf(8.3)],
  duel: [DUEL_T0, DUEL_T1],
  rout: ROUT,
  melee: meleeEvents().map((e) => ({
    t: e.t,
    kind: e.kind,
    pan: pan(BATTLES[e.bt].pairs[e.pair].x),
  })),
  arrivals: Object.values(BATTLES).flatMap((Bt) => Bt.pairs.map((p) => p.arrive)),
  downs: [
    ...Object.values(BATTLES).flatMap((Bt) =>
      Bt.pairs.flatMap((p) => [p.downA, p.downB].filter(Boolean)),
    ),
    ...VOLLEY.portu.filter((g) => g.down).map((g) => g.down),
  ],
  guns,
  ahmadRaise: 19.75,
  skRaise: 24.0,
  wdRaise: 78.8,
  warCry: [25.7, 59.5, 80.7],
};
fs.writeFileSync(new URL("./cues.json", import.meta.url), JSON.stringify(cues, null, 1));
console.log(
  JSON.stringify({
    hits: cues.hits.map((h) => [h.kind, +h.t.toFixed(3)]),
    melee: cues.melee.length,
    guns: guns.length,
    shot: cues.shot,
    slow: cues.slow,
  }),
);
