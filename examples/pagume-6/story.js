// Timeline: the single source of truth. Camera keyframes, lines, flickers, the woman, the lamps and tape events read from here.
// Coordinates: metres; x east, z south (-z = north). yaw 0 = facing north, +π/2 = west, π = south.
// Camera height HGT is measured above the floor under the camera (world.fy).
import { track, monotone } from "/core/lib.js";

const PI = Math.PI;
export const DUR = 138.0;

export const T = {
  roll: [0, 0.4],
  title: [0.6, 4.6],
  pick1: [5.3, 6.8], // tripod → hand, turn to the rules
  notice: [6.8, 14.8],
  rackPan: [14.8, 16.0],
  rack: [16.0, 18.9],
  set1: [18.9, 20.4], // back on the tripod
  f1: 22.6, // flicker: she is outside the glass
  f2: 28.0, // flicker: inside
  f3: 31.0, // flicker: at the counter
  hush1: [31.05, 32.3],
  pick2: [45.0, 46.2], // turn to the rack: the key
  keyLock: 47.0,
  toLedger: [49.6, 51.0],
  ledger: [51.0, 59.2],
  hush2: [57.4, 58.3],
  gone: 59.2, // she is no longer at the counter
  lift: [59.4, 60.2],
  walk: [60.2, 64.6],
  jumps: [66.0, 67.8, 69.4, 70.8, 72.2], // stair-light blinks: each time she is further up; after the last she is gone
  zoom: [66.4, 67.8],
  stepsEnd: 77.0,
  hush3: [77.0, 78.2],
  buzz: 78.2, // the 404 lamp, the buzzer
  whip: [78.4, 78.9],
  walkBack: [79.2, 83.4],
  rings: [
    [79.6, 80.8],
    [81.8, 83.0],
    [85.0, 86.2],
  ],
  handset: [86.6, 88.0], // the receiver lifts itself off the cradle
  dead: 91.2,
  recOff: 94.2,
  recOn: 94.8,
  climb2: [95.2, 99.6],
  roof: [99.8, 102.2],
  back: [102.2, 102.9],
  torch: 103.3,
  climb3: [103.6, 108.6],
  four: [108.8, 110.9],
  corridor: [110.9, 117.4],
  push: [117.6, 118.8],
  enter: [118.8, 120.4],
  bed: [120.4, 121.4],
  win: [121.4, 123.0],
  panBack: [123.0, 124.0],
  sitLock: 124.4,
  torchOff1: 125.6,
  torchOn2: 126.2,
  torchOff2: 126.7,
  hush4: [126.7, 127.9],
  tear: [129.8, 130.4],
  bell: 135.6,
  recOff2: 137.2,
};
export const LINES = [
  ["d1", 1.0],
  ["d2", 4.3],
  ["d3", 10.6],
  ["d4", 16.4],
  ["d5", 26.4],
  ["d6", 29.2],
  ["w1", 32.6],
  ["d7", 34.6],
  ["w2", 37.6],
  ["d8", 39.8],
  ["w3", 42.8],
  ["d9", 47.6],
  ["d10", 52.6],
  ["w4", 55.8],
  ["d11", 58.4],
  ["d12", 74.6],
  ["d13", 83.6],
  ["w5", 88.6],
  ["d14", 91.8],
  ["d15", 100.8],
  ["d16", 119.6],
  ["w6", 128.0],
].map(([id, t]) => ({ id, t, who: id[0] === "w" ? "HER" : "ME" }));

// —— Camera ——
const TRI = [0.0, 0.12],
  NOTE = [1.11, 1.8],
  RACK = [-0.1, 0.95],
  KEYV = [0.2, 1.25],
  LEDG = [-0.13, -0.1],
  UP = [-0.15, 0.4],
  STAIRV = [-2.1, -4.75],
  PHONEV = [-1.6, 1.62];
const K = (a) => a;
export const POS = track(
  K([
    [0, TRI],
    [T.pick1[0], TRI],
    [T.pick1[1], NOTE],
    [T.notice[1], NOTE],
    [T.rackPan[1], RACK],
    [T.rack[1], RACK],
    [T.set1[1], TRI],
    [T.pick2[0], TRI],
    [T.pick2[1], KEYV],
    [T.toLedger[0], KEYV],
    [T.toLedger[1], LEDG],
    [T.ledger[1], LEDG],
    [T.lift[1], UP],
    [61.0, [-1.2, 0.62]],
    [61.9, [-2.7, 0.25]],
    [63.2, [-2.85, -2.4]],
    [T.walk[1], STAIRV],
    [T.whip[1], STAIRV],
    [80.6, [-2.85, -2.4]],
    [82.2, [-2.75, 0.45]],
    [T.walkBack[1], PHONEV],
    [T.recOff, PHONEV],
    [T.recOff + 0.3, [-20.4, -4.9]],
    [T.climb2[0], [-20.4, -4.9]],
    [T.climb2[1], [-28.3, -4.75]],
    [T.roof[0] + 0.5, [-28.45, -4.35]],
    [T.roof[1], [-28.45, -4.35]],
    [T.back[1], [-28.6, -4.75]],
    [T.climb3[0], [-29.0, -4.85]],
    [T.climb3[1], [-36.0, -4.9]],
    [T.four[1], [-36.0, -4.9]],
    [T.corridor[1], [-46.5, -4.9]],
    [T.push[1], [-46.6, -4.9]],
    [T.enter[1], [-48.5, -4.9]],
    [T.tear[0], [-48.5, -4.9]],
    [T.tear[0] + 0.3, LEDG],
    [DUR, LEDG],
  ]),
);
export const YAW = monotone(
  K([
    [0, 0],
    [T.pick1[0], 0],
    [T.pick1[1], PI],
    [T.rack[1], PI],
    [T.set1[1], 0],
    [T.pick2[0], 0],
    [T.pick2[1], PI],
    [T.toLedger[0], PI],
    [T.toLedger[1], 0],
    [T.lift[1], 0],
    [60.7, 0.75],
    [63.2, 0.95],
    [T.walk[1], PI / 2],
    [T.whip[0], PI / 2],
    [T.whip[1], 3.22],
    [82.2, 3.3],
    [T.walkBack[1], PI],
    [T.recOff, PI],
    [T.recOff + 0.3, PI / 2],
    [T.climb2[1], PI / 2],
    [T.roof[0] + 0.7, 0.12],
    [T.roof[1], 0.12],
    [T.back[1], PI / 2],
    [T.four[0], PI / 2],
    [T.four[0] + 0.5, 2.8],
    [T.four[1] - 0.5, 2.8],
    [T.four[1], PI / 2],
    [T.enter[1], PI / 2],
    [T.bed[1], PI / 2],
    [T.win[0] + 0.9, 0.55],
    [T.win[1], 0.55],
    [T.panBack[1], PI / 2 + 0.03],
    [T.tear[0], PI / 2 + 0.03],
    [T.tear[0] + 0.3, 0],
    [DUR, 0],
  ]),
);
export const PITCH = monotone(
  K([
    [0, -0.1],
    [T.pick1[0], -0.1],
    [T.pick1[1], 0],
    [T.notice[1], 0],
    [T.rackPan[1], -0.02],
    [T.rack[1], -0.02],
    [T.set1[1], -0.1],
    [T.pick2[0], -0.1],
    [T.pick2[1], -0.24],
    [T.toLedger[0], -0.24],
    [T.toLedger[1], -1.555],
    [T.ledger[1], -1.555],
    [T.lift[1], -0.02],
    [T.walk[1], 0.06],
    [66.0, 0.1],
    [72.0, 0.2],
    [T.whip[0], 0.18],
    [T.whip[1], 0.0],
    [T.walkBack[1], -0.22],
    [T.recOff, -0.22],
    [T.recOff + 0.3, 0.14],
    [T.climb2[1], 0.12],
    [T.roof[0] + 0.7, 0.36],
    [T.roof[1], 0.36],
    [T.back[1], 0.14],
    [T.climb3[1], 0.1],
    [T.four[0] + 0.5, -0.04],
    [T.four[1] - 0.5, -0.04],
    [T.four[1], 0.0],
    [T.corridor[1], -0.02],
    [T.push[1], -0.04],
    [T.enter[1], -0.34],
    [T.bed[1], -0.34],
    [T.win[0] + 0.9, -0.02],
    [T.win[1], -0.02],
    [T.panBack[1], -0.2],
    [T.torchOn2, -0.2],
    [T.torchOn2 + 0.05, -0.02],
    [T.tear[0], -0.02],
    [T.tear[0] + 0.3, -1.565],
    [DUR, -1.565],
  ]),
);
// height of the lens above the floor under it
export const HGT = monotone(
  K([
    [0, 1.27],
    [T.pick1[0], 1.27],
    [T.pick1[1], 1.57],
    [T.notice[1], 1.57],
    [T.rackPan[1], 1.5],
    [T.rack[1], 1.5],
    [T.set1[1], 1.27],
    [T.pick2[0], 1.27],
    [T.pick2[1], 1.4],
    [T.toLedger[0], 1.4],
    [T.toLedger[1], 1.64],
    [T.ledger[1], 1.64],
    [T.lift[1], 1.55],
    [T.walk[1], 1.56],
    [T.walkBack[1], 1.4],
    [T.recOff, 1.4],
    [T.recOff + 0.3, 1.56],
    [T.tear[0], 1.56],
    [T.tear[0] + 0.3, 1.64],
    [DUR, 1.64],
  ]),
);
export const FOV = monotone(
  K([
    [0, 50],
    [T.zoom[0], 50],
    [T.zoom[1], 30],
    [T.whip[1] + 0.2, 30],
    [T.whip[1] + 0.9, 50],
    [DUR, 50],
  ]),
);
// Autofocus (metres): hunts with overshoot, then locks
export const FOCUS = monotone(
  K([
    [0, 6.5],
    [T.pick1[0], 6.5],
    [T.pick1[1] - 0.2, 2.0],
    [T.pick1[1] + 0.2, 0.4],
    [T.pick1[1] + 0.55, 0.72],
    [T.notice[1], 0.72],
    [T.rackPan[1], 2.4],
    [T.rackPan[1] + 0.4, 1.5],
    [T.rack[1], 1.55],
    [T.set1[1], 3],
    [T.set1[1] + 0.4, 6.5],
    [T.f1, 6.5],
    [T.f1 + 0.6, 4.0],
    [T.f1 + 1.1, 11],
    [T.f1 + 1.6, 8.6],
    [T.f2, 8.6],
    [T.f2 + 0.5, 2.0],
    [T.f2 + 0.9, 4.0],
    [T.f3, 4.0],
    [T.f3 + 0.5, 0.3],
    [T.f3 + 1.1, 1.6],
    [T.f3 + 1.6, 0.42],
    [T.pick2[0], 0.42],
    [T.pick2[1], 3.0],
    [T.keyLock - 0.3, 0.9],
    [T.keyLock, 1.3],
    [T.toLedger[0], 1.3],
    [T.toLedger[1], 0.3],
    [T.toLedger[1] + 0.4, 0.54],
    [T.ledger[1], 0.54],
    [T.lift[1], 2],
    [T.walk[1], 5],
    [66.0, 6],
    [T.zoom[1], 14],
    [T.zoom[1] + 0.3, 9],
    [72.0, 12],
    [T.whip[1], 6],
    [T.walkBack[1], 0.8],
    [T.recOff, 0.8],
    [T.recOff + 0.3, 4],
    [T.climb2[1], 3],
    [T.roof[0] + 0.7, 1.6],
    [T.roof[1], 1.6],
    [T.back[1], 5],
    [T.climb3[1], 3],
    [T.four[0] + 0.5, 0.9],
    [T.four[1], 4],
    [T.corridor[1], 1.2],
    [T.enter[1], 2.2],
    [T.bed[1], 2.2],
    [T.win[1], 2.5],
    [T.panBack[1], 3.5],
    [T.sitLock - 0.25, 1.2],
    [T.sitLock, 1.8],
    [T.torchOn2, 1.8],
    [T.torchOn2 + 0.2, 1.0],
    [T.tear[0], 1.0],
    [T.tear[0] + 0.3, 0.3],
    [T.tear[0] + 1.0, 0.9],
    [T.tear[0] + 1.5, 0.54],
    [DUR, 0.54],
  ]),
);
export const APER = monotone(
  K([
    [0, 3],
    [T.f3, 3],
    [T.f3 + 0.1, 9],
    [T.pick2[0], 9],
    [T.pick2[0] + 0.5, 3],
    [T.toLedger[1], 3],
    [T.toLedger[1] + 0.3, 2],
    [T.ledger[1], 2],
    [T.lift[0], 3],
    [T.enter[0], 3],
    [T.enter[1], 6],
    [T.tear[0], 6],
    [T.tear[0] + 0.3, 2],
    [DUR, 2],
  ]),
);
export const FEAR = monotone(
  K([
    [0, 0.08],
    [T.f1, 0.12],
    [T.f2, 0.45],
    [T.f3, 0.8],
    [T.ledger[1], 0.75],
    [T.walk[1], 0.6],
    [T.hush3[1], 0.95],
    [T.recOff, 0.85],
    [T.recOn, 0.55],
    [T.climb3[0], 0.7],
    [T.corridor[1], 0.85],
    [T.panBack[1], 1.0],
  ]),
);
// handheld (1) or still (0): the tripod, held breaths
export function HANDS(t) {
  if (t < T.pick1[0] + 0.05) return 0;
  if (t > T.set1[1] - 0.05 && t < T.pick2[0] + 0.05) return 0;
  if (t >= T.tear[0] + 0.25) return 0;
  for (const h of [T.hush2, T.hush3]) if (t > h[0] - 0.1 && t < h[1] + 0.2) return 0.15;
  return 1;
}
export function TORCH(t) {
  if (t < T.torch || t >= T.tear[0]) return 0;
  if (t >= T.torchOff2) return 0;
  if (t >= T.torchOff1 && t < T.torchOn2) return 0;
  return 1;
}

// —— The woman ——
// returns null (absent) or { x, z, pose, s (scale), bob (vertical) }
const STAIR_Z = -4.9;
export function WOMAN(t) {
  if (t >= T.f1 && t < T.f2) return { x: 0.25, z: -8.7, pose: "front", s: 1 };
  if (t >= T.f2 && t < T.f3) return { x: -0.35, z: -3.9, pose: "front", s: 1 };
  if (t >= T.f3 && t < T.gone) return { x: 0.02, z: -0.86, pose: "front", s: 1 };
  if (t >= T.gone && t < T.jumps[0]) {
    const u = Math.min(1, Math.max(0, (t - 60.0) / 6));
    return {
      x: -5.0 - 1.4 * u,
      z: STAIR_Z,
      pose: "back",
      s: 1,
      bob: 0.012 * Math.abs(Math.sin(t * Math.PI * 1.1)),
    };
  }
  const J = [-9.5, -13.0, -18.0, -23.8];
  for (let k = 0; k < 4; k++)
    if (t >= T.jumps[k] && t < T.jumps[k + 1]) return { x: J[k], z: STAIR_Z, pose: "back", s: 1 };
  if (t >= T.panBack[0] + 0.3 && t < T.torchOn2) return { x: -50.28, z: -4.9, pose: "sit", s: 1 };
  if (t >= T.torchOn2 && t < T.torchOff2 + 0.05)
    return { x: -49.45, z: -4.9, pose: "front", s: 1.1 };
  return null;
}

// —— OSD clock: evidence ——
export function clock(t) {
  if (t >= T.tear[0] + 0.3) return t < 134 ? "AM  6:12" : "AM  6:13";
  if (t >= T.recOn) return t < 120 ? "AM  3:07" : "AM  3:08";
  const s = 51 * 60 + 8 + t,
    m = Math.floor(s / 60);
  return m < 60
    ? `AM  2:${String(m).padStart(2, "0")}`
    : `AM  3:${String(m - 60).padStart(2, "0")}`;
}
export const battery = (t) => (t < T.recOn ? 3 : t < T.tear[0] + 0.3 ? 2 : 1);
