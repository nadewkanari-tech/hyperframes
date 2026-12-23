// @scene id=pull fx=p dur=10 bg=#05080f
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// Hands come up out of the lake, take his hand, and the water closes over him. Then only the empty boat.
const HZ = 840;
el(
  "rect",
  {
    x: -1400,
    y: -900,
    width: 3900,
    height: HZ + 900,
    fill: grad(defs, "sky", [
      [0, "#05070e"],
      [1, "#1c2638"],
    ]),
  },
  world,
);
const isle = drawIsland(world, 1300, HZ + 4, 0.4, true);
const water = drawWater(world, HZ, {
  x0: -1600,
  x1: 2700,
  fill: "#0e1626",
  deep: "#05080f",
  spread: 1500,
  n: 80,
  seed: 14,
});
const mistFar = makeMist(el("g", {}, world), 16, 3, [-1200, HZ - 220, 3400, 500], "#8e9ab0", 0.5);
const BX = 540,
  BY = 1300;
const BM = drawBoatMan(world, "tesfaye", 300, { front: true });
const tes = BM.man;
BM.paddle.setAttribute("opacity", 0);
// the paddle, left floating
const oar = el("g", {}, world);
el(
  "path",
  { d: "M-150,0 L130,0", stroke: "#3a2614", "stroke-width": 9, "stroke-linecap": "round" },
  oar,
);
el(
  "path",
  {
    d: "M100,-12 C140,-16 180,-8 190,0 C180,8 140,16 100,12 Z",
    fill: "#5a3a20",
    stroke: OUT,
    "stroke-width": 3,
  },
  oar,
);
// the hands
const HG = el("g", { "clip-path": `url(#${FX}-above)` }, world);
el(
  "rect",
  { x: -3000, y: -3000, width: 6000, height: 3000 + 1304 },
  el("clipPath", { id: `${FX}-above` }, world),
);
const reachA = drawReach(el("g", {}, HG), 0.62, "#5a666a");
const reachB = drawReach(el("g", {}, HG), 0.56, "#4e5a5e");
const SG = el("g", {}, world);
const splash = drawSplash(SG, 0.9);
const RG = el("g", {}, world);
const rings = drawRings(RG, 0, 0, [3.5, 3.9, 4.6], 1.2);
const near = makeMist(el("g", {}, world), 10, 31, [-1200, 1200, 3400, 600], "#7c88a0", 0.3);
let HX = 0,
  HY = 0,
  WX = 0;
function render(t) {
  boilTick(t);
  // where his hand hangs before the pull: measured from the leaning pose, so any seek order gives the same answer
  BM.B.setAttribute("transform", `translate(${BX},${BY}) rotate(-3)`);
  BM.at(-150);
  BM.lean(-40);
  poseArm(tes, 64, -8);
  [HX, HY] = toWorld(tes.hand, 0, 30);
  WX = HX;
  water(t, 0.8);
  mistFar(t * 1.4);
  near(t);
  isle.bell(0);
  // the boat: leaning over the side at first, then rocking hard once he is gone, then slowly settling
  const gone = t - 3.45;
  const rock = gone > 0 ? Math.exp(-gone * 0.45) * Math.sin(gone * 2.6) * 9 : 0;
  const drift = keys(t, [
    [3.4, 0],
    [10, 1],
  ]);
  BM.B.setAttribute(
    "transform",
    `translate(${(BX + drift * 60).toFixed(1)},${(BY + Math.sin(t * 1.2) * 3).toFixed(1)}) rotate(${(-3 + rock).toFixed(2)})`,
  );
  // him: leaning over the side, hand hanging toward the water, until it is taken
  const yank = keys(t, [
    [2.95, 0],
    [3.45, 1],
  ]);
  const tense = keys(t, [
    [0.8, 0],
    [2.4, 1],
  ]);
  BM.lean(-40 - yank * 60);
  poseArm(
    tes,
    64 +
      keys(t, [
        [2.95, 0],
        [3.2, 50],
      ]),
    -8 + yank * 10,
  );
  poseArm(tes, 70 - tense * 20, -60, 0, true);
  tes.head.setAttribute(
    "transform",
    `rotate(${(-30 + tense * 8 + Math.sin(t * 37) * tense * 0.8).toFixed(2)},${tes.nk[0]},${tes.nk[1]})`,
  );
  tes.face.set(0, "fear");
  // he is dragged down past the waterline (the boat clips him there)
  BM.at(-150 - yank * 160, 108 + yank * 420);
  if (t < 2.9) {
    const [hx, hy] = toWorld(tes.hand, 0, 30);
    HX = hx;
    HY = hy;
    WX = hx;
  }
  // two grey arms rise toward his hand, close on it, and pull back down
  const rise = keys(t, [
    [1.2, 0],
    [2.9, 1],
    [3.2, 1],
    [3.6, 0],
  ]);
  const curl = keys(t, [
    [2.7, 0],
    [2.95, 1],
  ]);
  HG.setAttribute("opacity", rise > 0.01 ? 1 : 0);
  const wy = BY + 4;
  HG.children[0].setAttribute(
    "transform",
    `translate(${(WX - 50 - 0.5 * 160 * 0.62).toFixed(1)},${wy})`,
  );
  HG.children[1].setAttribute(
    "transform",
    `translate(${(WX + 10 - 0.15 * 160 * 0.56).toFixed(1)},${wy})`,
  );
  const over = keys(t, [
    [2.2, 220],
    [2.95, 0],
  ]);
  const ra = Math.max(0, ((wy - HY + over) / 0.62 - 40) / 520),
    rb = Math.max(0, ((wy - HY + over * 0.8) / 0.56 - 40) / 520);
  reachA(rise * ra, curl, 0.5 * (1 - curl * 0.3));
  reachB(rise * rb, curl, 0.15);
  SG.setAttribute("transform", `translate(${(WX - 40).toFixed(1)},${wy})`);
  splash(
    keys(t, [
      [3.35, 0],
      [4.6, 1],
    ]),
  );
  RG.setAttribute("transform", `translate(${(WX - 40).toFixed(1)},${wy})`);
  rings(t);
  // the paddle, knocked loose, drifts away
  oar.setAttribute(
    "transform",
    `translate(${(WX - 220 - drift * 260).toFixed(1)},${(wy + 10 + Math.sin(t * 1.3) * 4).toFixed(1)}) rotate(${(-8 + drift * 30).toFixed(2)})`,
  );
  oar.setAttribute(
    "opacity",
    keys(t, [
      [3.4, 0],
      [3.7, 1],
    ]).toFixed(3),
  );
  // the camera: close on him and the hands, a jolt on the pull, then the long pull back to the empty boat
  const jolt = t > 3.0 && t < 3.8 ? (3.8 - t) * 16 : 0;
  camSet(
    world,
    spl(t, [
      [0, 520],
      [3.0, WX + 20],
      [4.2, WX + 40],
      [10, 600],
    ]) +
      Math.sin(t * 67) * jolt,
    spl(t, [
      [0, 1180],
      [3.0, 1220],
      [4.2, 1220],
      [10, 1120],
    ]) +
      Math.cos(t * 53) * jolt,
    spl(t, [
      [0, 1.7],
      [3.0, 1.9],
      [4.2, 1.8],
      [10, 0.82],
    ]),
  );
}
