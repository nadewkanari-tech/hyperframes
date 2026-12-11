// Export the film-time sound cues from the choreography (story.js) → tools/cues.json, read by score.py.
import fs from "node:fs";
import { A, B, HITS, DUST, DISARM, SNAP, SHOTS, DUR, tOf, HOLD } from "../story.js";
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
      whoosh.push({ t: tOf(k[0]) - 0.04, who, pose: k[1], slow: k[0] >= 8.6 && k[0] < 8.98 });
    if (k[1] === "run") {
      const end = K[i + 1][0];
      for (let tau = k[0] + 0.04; tau < end; tau += 2 / 13) steps.push({ t: tOf(tau), who });
    }
  });
}
const cues = {
  dur: DUR,
  shots: SHOTS,
  hits: HITS.map((h) => ({ ...h, t: tOf(h.tau), hold: HOLD[h.tau] || 0 })),
  dust: DUST.map(([tau, who]) => ({ t: tOf(tau), who })),
  whoosh,
  steps,
  disarm: tOf(DISARM),
  shieldLand: [tOf(DISARM + 0.6), tOf(DISARM + 0.96)],
  snap: tOf(SNAP),
  shardLand: tOf(SNAP + 0.42),
  kneel: tOf(10.5),
  victory: tOf(10.9),
  slow: [tOf(8.6), tOf(8.98)],
  charge2: tOf(8.0),
};
fs.writeFileSync(new URL("./cues.json", import.meta.url), JSON.stringify(cues, null, 1));
console.log(
  JSON.stringify({
    hits: cues.hits.map((h) => [h.kind, +h.t.toFixed(3)]),
    whoosh: cues.whoosh.map((w) => +w.t.toFixed(2)),
    steps: cues.steps.length,
    slow: cues.slow,
  }),
);
