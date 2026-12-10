// Timeline: the single source of truth. Camera keyframes, lines, knocks, lights, focus, tape events and subtitles all read from here
// Coordinates: metres; x east, z south (-z = north, down the corridor); yaw 0 = facing north, +π/2 = facing west, −π/2 = facing east
import { track, monotone } from "/core/lib.js";

const PI = Math.PI;
// Time warp: keyframes are written in "original" time; the notice hold is stretched so the rules can be read
const WARP = [
  [0, 0],
  [12.5, 12.5],
  [16.9, 20.1],
];
export function W(t) {
  for (let i = 0; i < WARP.length - 1; i++) {
    const [a, A] = WARP[i],
      [b, B] = WARP[i + 1];
    if (t <= b) return A + ((t - a) * (B - A)) / (b - a);
  }
  const [a, A] = WARP[WARP.length - 1];
  return A + (t - a);
}
const K = (arr) => arr.map(([t, v]) => [W(t), v]);
export const DUR = W(62.0);

const T0 = {
  capOff: 2.2, // lens cap comes off (black before)
  afLock: 3.4,
  title: [3.0, 7.0],
  chime0: 2.5,
  p1: 3.1,
  pan: [9.0, 10.5],
  notice: [11.8, 17.0],
  knock1: [18.2, 18.55],
  o2: 19.4,
  lookDown: [21.5, 22.6],
  knock2: [24.0, 24.35],
  o3: 25.2,
  knock3: [28.4, 28.75],
  answer: [29.6, 29.95], // knocks from inside 303
  tilt: [30.4, 31.2],
  feetL: [31.4, 31.75],
  feetR: [31.85, 32.2],
  hush: [32.6, 34.5], // held breath: digital silence
  chime1: 34.5,
  p2: 35.0,
  o4: 39.15,
  back: [39.5, 43.4],
  gapOut: 40.8, // the light under 303 goes out
  wave: [42.0, 43.2], // lights black out, far to near
  tear: [43.4, 44.0], // tracking tear → 5:58 AM
  drop: [47.6, 48.2], // the camera falls to the carpet
  chime2: 50.5,
  p3: 51.1,
  batBlink: 57.0,
  batEmpty: 59.4, // picture freezes
  recOff: 60.6,
};
export const T = Object.fromEntries(
  Object.entries(T0).map(([k, v]) => [k, Array.isArray(v) ? v.map(W) : W(v)]),
);
export const radio = [W(20.0), W(29.6)];

export const LINES = [
  { id: "o1", t: W(0.5), who: "ME" },
  { id: "p1", t: T.p1, who: "PA" },
  { id: "o2", t: T.o2, who: "ME" },
  { id: "o3", t: T.o3, who: "ME" },
  { id: "p2", t: T.p2, who: "PA" },
  { id: "o4", t: T.o4, who: "ME" },
  { id: "p3", t: T.p3, who: "PA" },
];
export const CHIMES = [T.chime0, T.chime1, T.chime2];
export const KNOCKS = [...T.knock1, ...T.knock2, ...T.knock3]
  .map((t) => ({ t, inside: false }))
  .concat(T.answer.map((t) => ({ t, inside: true })));

// —— Camera ——
const D301 = [-0.3, -2.0],
  NOTE = [-0.07, -3.3],
  D302 = [0.3, -5.0],
  D303 = [-0.3, -8.0],
  D303c = [0.12, -8.0],
  BACK = [0.2, -4.0];
export const POS = track(
  K([
    [0, D301],
    [9.0, D301],
    [10.5, [-0.25, -2.6]],
    [11.8, NOTE],
    [17.0, NOTE],
    [17.9, D301],
    [20.5, D301],
    [22.0, [0.05, -3.7]],
    [23.4, D302],
    [26.5, D302],
    [27.9, D303],
    [30.4, D303],
    [31.2, D303c],
    [37.0, D303c],
    [38.4, D303],
    [39.5, D303],
    [43.4, BACK],
    [62.0, BACK],
  ]),
);
export const YAW = monotone(
  K([
    [0, PI / 2],
    [9.0, PI / 2],
    [10.5, 0.12],
    [11.2, 0.6],
    [11.8, PI / 2],
    [17.0, PI / 2],
    [20.5, PI / 2],
    [21.3, 0.05],
    [22.6, 0.0],
    [23.4, -PI / 2],
    [26.5, -PI / 2],
    [27.2, 0.0],
    [27.9, PI / 2],
    [39.5, PI / 2],
    [41.5, 0.55],
    [43.4, 0.3],
    [47.6, 0.3],
    [48.2, 0.16],
    [62.0, 0.16],
  ]),
);
export const PITCH = monotone(
  K([
    [0, -0.02],
    [9.0, -0.02],
    [10.5, -0.05],
    [11.8, 0.0],
    [17.0, 0.0],
    [17.9, -0.02],
    [20.5, -0.02],
    [21.3, -0.1],
    [21.6, -1.2],
    [22.4, -1.15],
    [22.8, -0.08],
    [23.4, -0.03],
    [27.9, -0.03],
    [30.4, -0.04],
    [31.2, -0.5],
    [37.0, -0.48],
    [38.4, -0.12],
    [39.5, -0.1],
    [43.4, -0.05],
    [47.6, -0.05],
    [48.2, 0.07],
    [62.0, 0.07],
  ]),
);
// Height offset: crouch for the notice (lens parallel to the paper) and down to the gap under 303
export const CAMH = monotone(
  K([
    [0, -0.08],
    [9.0, -0.08],
    [10.5, 0],
    [11.8, -0.16],
    [17.0, -0.16],
    [17.9, -0.08],
    [20.5, -0.05],
    [27.9, -0.05],
    [30.4, -0.05],
    [31.2, -1.1],
    [37.0, -1.1],
    [38.4, -0.05],
    [43.4, 0],
    [47.6, 0],
  ]),
);
export const FOV = monotone(
  K([
    [0, 52],
    [62.0, 52],
  ]),
);
// Autofocus (metres): cap off → hunt → lock on the plate; the gap: hunt, lock
export const FOCUS = monotone(
  K([
    [0, 0.4],
    [2.2, 0.4],
    [2.6, 3.0],
    [3.0, 0.3],
    [3.4, 0.57],
    [9.0, 0.57],
    [10.0, 5],
    [11.2, 3],
    [11.8, 0.3],
    [12.2, 0.6],
    [12.5, 0.47],
    [17.0, 0.47],
    [17.9, 0.57],
    [20.5, 0.57],
    [21.3, 4],
    [23.4, 0.6],
    [26.5, 0.6],
    [27.9, 0.57],
    [30.4, 0.57],
    [31.2, 2.5],
    [31.6, 0.4],
    [31.95, 2.2],
    [32.2, 1.05],
    [37.0, 1.05],
    [38.4, 0.57],
    [39.5, 0.6],
    [43.4, 4.2],
    [47.6, 4.2],
    [48.2, 0.3],
    [48.8, 6],
    [62.0, 6],
  ]),
);
export const APER = monotone(
  K([
    [0, 3.0],
    [62.0, 3.0],
  ]),
);
export const FEAR = monotone(
  K([
    [0, 0.12],
    [20, 0.18],
    [28.4, 0.25],
    [29.7, 0.9],
    [32.4, 0.8],
    [34.6, 0.95],
    [38.4, 0.75],
    [43.4, 0.9],
  ]),
);
// handheld on (1) / frozen (0): the held breath, and after the tear there is no hand at all
export function HANDS(t) {
  if (t > T.hush[0] - 0.1 && t < T.hush[1] + 0.25) return 0;
  if (t >= T.tear[1] - 0.05) return 0;
  return 1;
}

// —— OSD clock: evidence ——
export function clock(t) {
  if (t < T.tear[0] + 0.3) return t < W(30.0) ? "AM  3:10" : "AM  3:11";
  return t < W(55) ? "AM  5:58" : "AM  5:59";
}
export const battery = (t) =>
  t < T.tear[0] + 0.3 ? 3 : t < T.batBlink ? 1 : t < T.batEmpty ? 1 : 0;
