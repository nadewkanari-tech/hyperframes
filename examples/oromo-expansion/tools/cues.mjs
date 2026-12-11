// Export the film-time sound cues (narration, duel, melee, guns, crowd moments) from story.js → tools/cues.json,
// read by score.py.
import fs from "node:fs";
import {
  A,
  B,
  HITS,
  DUST,
  DISARM,
  BREAK,
  ALL_SHOTS,
  LINES,
  DUR,
  tOf,
  HOLD,
  GUNS,
  PAIRS,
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
      whoosh.push({ t: tOf(k[0]) - 0.04, who, pose: k[1], slow: k[0] >= 7.8 && k[0] < 8.18 });
    if (k[1] === "run") {
      const end = K[i + 1][0];
      for (let tau = k[0] + 0.04; tau < end; tau += 2 / 13) steps.push({ t: tOf(tau), who });
    }
  });
}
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
  brk: tOf(BREAK),
  propLand: [tOf(BREAK + 0.5), tOf(BREAK + 0.62)],
  turn: [tOf(9.3), tOf(9.4)],
  slow: [tOf(7.8), tOf(8.18)],
  duelRuns: [tOf(2.2), tOf(7.2)],
  standoff: [tOf(5.95), tOf(7.2)],
  duel: [DUEL_T0, DUEL_T1],
  melee: meleeEvents().map((e) => ({
    t: e.t,
    kind: e.kind,
    pan: Math.max(-0.8, Math.min(0.8, PAIRS[e.pair].x / 5)),
  })),
  arrivals: PAIRS.map((p) => p.arrive),
  downs: PAIRS.flatMap((p) => [p.downA, p.downB].filter(Boolean)),
  guns: GUNS.flatMap((g) => g.fire),
  bokkuu: 21.6,
  spears: 23.9,
  ridgeRaise: 35.0,
  warCry: 37.5,
  parters: 60.15,
};
fs.writeFileSync(new URL("./cues.json", import.meta.url), JSON.stringify(cues, null, 1));
console.log(
  JSON.stringify({
    hits: cues.hits.map((h) => [h.kind, +h.t.toFixed(3)]),
    melee: cues.melee.length,
    slow: cues.slow,
    brk: cues.brk,
  }),
);
