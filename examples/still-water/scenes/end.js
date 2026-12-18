// @scene id=end fx=e dur=10 bg=#05080f
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// The lake again. The rule. "Do not look down." Under the water, eyes open.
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
const stars = drawStars(el("g", {}, world), 80, 6, 900);
const moon = drawMoon(world, 300, 280, 40, HZ);
let shore = `M-900,${HZ + 4} L-900,${HZ - 14}`;
const RS = rng(18);
for (let x = -900; x <= 2000; x += 46)
  shore += ` Q${x + 23},${(HZ - 34 - RS() * 30).toFixed(1)} ${x + 46},${(HZ - 12 - RS() * 8).toFixed(1)}`;
el(
  "path",
  { d: shore + ` L2000,${HZ + 4} Z`, fill: "#05070d", stroke: OUT, "stroke-width": 3 },
  world,
);
const isle = drawIsland(world, 820, HZ + 2, 0.32, true);
const water = drawWater(world, HZ, { spread: 1500, n: 70, seed: 15 });
// the empty tankwa, far out
const boat = el("g", { transform: `translate(380,${HZ + 60}) scale(0.28)` }, world);
drawTankwa(boat, 1);
const FG = el("g", {}, world);
const face = drawFaceFront(FG, 1.7, {
  skin: "#5e4232",
  hair: "#120c10",
  beard: true,
  white: "#d8d0c0",
  iris: "#0a0608",
  glow: "#e8f6ff",
});
const veil = el(
  "rect",
  { x: -900, y: HZ + 2, width: 2900, height: 2400, fill: WATER.mid, opacity: 0.5 },
  world,
);
const surf = drawWater(world, HZ, {
  ripplesOnly: true,
  spread: 1500,
  n: 40,
  seed: 2,
  ripple: "#7a8cae",
});
const mist = makeMist(el("g", {}, world), 9, 8, [-500, HZ - 60, 2100, 260], "#8a96b0", 0.22);
// the title, held on the frame (not in the camera)
const T = el("g", { opacity: 0 }, UI);
el(
  "text",
  {
    x: 540,
    y: 960,
    "text-anchor": "middle",
    "font-family": "EB Garamond, serif",
    "font-weight": 700,
    "font-size": 118,
    "letter-spacing": 14,
    fill: "#e8e2d4",
  },
  T,
).textContent = "STILL WATER";
el(
  "text",
  {
    x: 540,
    y: 1080,
    "text-anchor": "middle",
    "font-family": "Noto Serif Ethiopic, serif",
    "font-weight": 700,
    "font-size": 82,
    fill: "#c8402e",
  },
  T,
).textContent = "ጸጥ ያለ ውሃ";
const flash = el(
  "rect",
  { x: 0, y: 0, width: 1080, height: 1920, fill: "#e8e0d0", opacity: 0 },
  UI,
);
const black = el("rect", { x: 0, y: 0, width: 1080, height: 1920, fill: "#000", opacity: 0 }, UI);
const RUSH = 8.45;
function render(t) {
  boilTick(t);
  stars(t, 1);
  moon(t);
  water(t, 1);
  surf(
    t,
    keys(t, [
      [6, 0.9],
      [7.4, 0.2],
    ]),
  );
  mist(t);
  isle.bell(0);
  T.setAttribute(
    "opacity",
    keys(t, [
      [0.6, 0],
      [1.8, 1],
      [5.6, 1],
      [6.6, 0],
    ]).toFixed(3),
  );
  // under the surface, the face waits; on the last words its eyes open, and it comes up
  const open = keys(t, [
    [7.3, 0],
    [7.6, 1.2],
    [7.9, 1],
  ]);
  const sm = keys(t, [
    [7.8, 0],
    [8.4, 1],
  ]);
  const r = t - RUSH;
  const rush = r > 0 ? Math.min(1, r / 0.4) : 0;
  FG.setAttribute(
    "opacity",
    keys(t, [
      [2, 0.1],
      [7.2, 0.4],
      [7.8, 0.75],
      [RUSH, 1],
    ]).toFixed(3),
  );
  FG.setAttribute(
    "transform",
    `translate(540,${(1330 - rush * 260).toFixed(1)}) skewX(${(Math.sin(t * 0.9) * 3 * (1 - rush)).toFixed(2)}) scale(${(1 + rush * rush * 3.2).toFixed(3)})`,
  );
  veil.setAttribute("opacity", (0.5 * (1 - rush)).toFixed(3));
  face.set({ open, lookY: -0.8, pupil: 0.6, glow: open, evil: open, mouth: ["calm", "grin", sm] });
  flash.setAttribute(
    "opacity",
    r > 0.25 && r < 0.6 ? (0.6 * Math.exp(-(r - 0.25) * 8)).toFixed(3) : 0,
  );
  black.setAttribute("opacity", r >= 0.5 ? 1 : 0);
  camSet(
    world,
    540,
    spl(t, [
      [0, 840],
      [6, 1100],
      [RUSH, 1260],
    ]),
    spl(t, [
      [0, 1.0],
      [6, 1.15],
      [RUSH, 1.45],
    ]),
  );
}
