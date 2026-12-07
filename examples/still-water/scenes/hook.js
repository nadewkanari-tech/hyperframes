// @scene id=hook fx=h dur=12 bg=#05080f
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// The lake at night. A pale face lies under the surface with its eyes shut; on "look down at the water" they open.
const HZ = 760;
el(
  "rect",
  {
    x: -900,
    y: -900,
    width: 2900,
    height: HZ + 900,
    fill: grad(defs, "sky", [
      [0, "#03050b"],
      [0.75, "#0c1424"],
      [1, "#1c2840"],
    ]),
  },
  world,
);
const stars = drawStars(el("g", {}, world), 80, 4, 900);
const moon = drawMoon(world, 770, 300, 44, HZ);
// the far shore: a low black line of trees
let shore = `M-900,${HZ + 4} L-900,${HZ - 14}`;
const RS = rng(8);
for (let x = -900; x <= 2000; x += 46)
  shore += ` Q${x + 23},${(HZ - 34 - RS() * 30).toFixed(1)} ${x + 46},${(HZ - 12 - RS() * 8).toFixed(1)}`;
el(
  "path",
  { d: shore + ` L2000,${HZ + 4} Z`, fill: "#05070d", stroke: OUT, "stroke-width": 3 },
  world,
);
const isle = drawIsland(world, 240, HZ + 2, 0.3, true);
const STRIKE = [6.45];
const rings = bellRings(world, 240 + 230 * 0.3, HZ - 80, STRIKE);
const water = drawWater(world, HZ, { spread: 1500, n: 70, seed: 5 });
// the face under the water
const FG = el("g", {}, world);
const face = drawFaceFront(FG, 1.7, {
  skin: "#7b8a96",
  hair: "#0a1016",
  white: "#c8d4de",
  iris: "#05080f",
  glow: "#e8f6ff",
});
el(
  "rect",
  { x: -900, y: HZ + 2, width: 2900, height: 2400, fill: WATER.mid, opacity: 0.42 },
  world,
);
const surf = drawWater(world, HZ, {
  ripplesOnly: true,
  spread: 1500,
  n: 40,
  seed: 11,
  ripple: "#7a8cae",
});
const mist = makeMist(el("g", {}, world), 9, 3, [-500, HZ - 60, 2100, 260], "#8a96b0", 0.22);
const cam = camPath(world, {
  x: [
    [0, 560],
    [12, 540],
  ],
  y: [
    [0, 860],
    [5, 1010],
    [12, 1270],
  ],
  s: [
    [0, 1.0],
    [6, 1.12],
    [12, 1.5],
  ],
});
function render(t) {
  boilTick(t);
  cam(t);
  stars(t, 1);
  moon(t);
  water(t, 1);
  surf(t, 0.9);
  mist(t);
  isle.bell(bellSwing(t, STRIKE));
  rings(t);
  // the face rises toward the surface; its eyes open on "look down", and look up at you
  const op = keys(t, [
    [0, 0.12],
    [4, 0.3],
    [9.3, 0.5],
    [10.4, 0.82],
  ]);
  const sway = Math.sin(t * 0.9) * 3;
  FG.setAttribute(
    "transform",
    `translate(${(540 + Math.sin(t * 0.6) * 10).toFixed(1)},1340) skewX(${sway.toFixed(2)}) scale(${(1 + Math.sin(t * 1.3) * 0.012).toFixed(4)},1)`,
  );
  FG.setAttribute("opacity", op.toFixed(3));
  const open = keys(t, [
    [9.45, 0],
    [9.75, 1.15],
    [10.1, 1],
  ]);
  face.set({ open, lookY: -0.8, pupil: 0.7, glow: open * 0.9, fear: 0, evil: 0.3 * open });
}
