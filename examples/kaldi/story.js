// Timeline (single source of truth): camera, printing, slips, narration and foley are all derived from here
export const DUR = 63.5;
export const q8 = (t) => Math.floor(t * 8) / 8; // figures and nature: 8 fps
export const q12 = (t) => Math.floor(t * 12) / 12; // fire, sparks, smoke: 12 fps

// Six sheets on one handscroll, read right to left (sheet 0 is rightmost). Sheet 3 is a tall hanging print.
export const GAP = 260,
  SW = 1920 + GAP,
  N = 6;
export const SLOT = (i) => (N - 1 - i) * SW;
export const SH = [1080, 1080, 1080, 2000, 1080, 1080]; // sheet heights
export const TOP = (i) => 1080 - SH[i]; // sheets share a bottom edge

export const T = {
  // block order on each printed sheet, indexed by block group g: [key, blues, greens, reds]
  print1: [0.3, 1.4, 0.85, 1.95],
  crop: [0, 2.9],
  pull: [2.9, 6.7],
  title: [5.4, 8.9],
  pan12: [9.3, 10.3],
  danceGo: 10.6,
  pan23: [19.4, 20.2],
  eat: [20.7, 22.4],
  startle: [22.4, 23.5],
  jump: [23.5, 24.6],
  dance: [24.6, 27.0],
  pan34: [27.0, 28.4],
  climb: [28.4, 35.0],
  tilt: [30.4, 33.8],
  bell: 33.95,
  pan45: [35.0, 35.8],
  lift: [38.7, 39.4],
  throw: [39.4, 39.8],
  fly: [39.55, 40.1],
  sparks: [39.95, 40.4],
  ma: [40.4, 42.2],
  crackle: 42.2,
  smoke: 42.5,
  sniff: 43.6,
  wide: [43.2, 46.4],
  pan56: [48.0, 48.8],
  print6: [48.9, 49.4, 49.85, 50.3],
  pour: [50.6, 51.8],
  wash: [56.2, 56.75, 57.3, 57.85], // un-printing: reds, greens, blues, key (each ~0.55 s)
  push: [57.4, 61.6],
  seal: 60.9,
  cart: {
    v1: [7.4, 7.8],
    v2: [18.3, 18.7],
    v3: [26.0, 26.4],
    v4: [34.1, 34.5],
    v5: [46.9, 47.3],
    v6: [54.8, 55.2],
  },
};
export const REVEAL_DUR = 0.34;

// Narration: line id → start time
export const VO = {
  k1: 2.2,
  k2: 10.9,
  k3: 15.7,
  k4: 20.7,
  k5: 28.9,
  k6: 35.4,
  k7: 44.6,
  k8: 49.9,
  k9: 53.8,
  k10: 57.8,
};
