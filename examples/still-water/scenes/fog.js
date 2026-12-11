// @scene id=fog fx=f dur=14 bg=#0a0e18
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// Night falls, the mist comes in and the shore is gone. The island bell rings three times. He keeps his eyes up.
const HZ = 860;
el(
  "rect",
  {
    x: -900,
    y: -900,
    width: 2900,
    height: HZ + 900,
    fill: grad(defs, "sky", [
      [0, "#05070e"],
      [0.7, "#111a2a"],
      [1, "#24304a"],
    ]),
  },
  world,
);
const stars = drawStars(el("g", {}, world), 60, 12, 900);
let shore = `M-900,${HZ + 4} L-900,${HZ - 14}`;
const RS = rng(4);
for (let x = -900; x <= 2000; x += 50)
  shore += ` Q${x + 25},${(HZ - 34 - RS() * 28).toFixed(1)} ${x + 50},${(HZ - 12 - RS() * 8).toFixed(1)}`;
const shoreP = el(
  "path",
  { d: shore + ` L2000,${HZ + 4} Z`, fill: "#070a12", stroke: OUT, "stroke-width": 3 },
  world,
);
// the village lamps on the shore, going out one by one into the mist
const lamps = [-120, 10, 70, 190, 260, 380].map((x, i) =>
  el(
    "circle",
    { cx: x, cy: HZ - 20 - (i % 2) * 8, r: 7, fill: "#ffb060", filter: `url(#${FX}-glow)` },
    world,
  ),
);
const isle = drawIsland(world, 860, HZ + 4, 0.5, true);
const STRIKE = [6.1, 7.85, 8.63, 10.1];
const BELL = [860 + 230 * 0.5, HZ + 4 - 230 * 0.5];
const rings = bellRings(world, BELL[0], BELL[1], STRIKE);
const water = drawWater(world, HZ, {
  fill: "#0e1626",
  deep: "#05080f",
  spread: 1400,
  n: 64,
  seed: 8,
});
const mistFar = el("g", {}, world);
const mistF = makeMist(mistFar, 16, 7, [-600, HZ - 220, 2300, 380], "#8e9ab0", 0.6);
const BM = drawBoatMan(world, "tesfaye", 300);
const tes = BM.man;
const mistNear = el("g", {}, world);
const mistN = makeMist(mistNear, 10, 21, [-600, 1150, 2300, 500], "#7c88a0", 0.35);
const BX = 470,
  BY = 1290;
// the camera drifts to the island for the bell, then pushes in to his face (measured from the rig each frame)
const P = {
  x: [
    [0, 520],
    [5.4, 560],
    [8.4, 800],
    [10.6, 620],
    [14, 0],
  ],
  y: [
    [0, 1120],
    [5.4, 1080],
    [8.4, 930],
    [10.6, 1000],
    [14, 0],
  ],
  s: [
    [0, 1.2],
    [5.4, 1.25],
    [8.4, 1.35],
    [10.6, 1.6],
    [14, 3.2],
  ],
};
function render(t) {
  boilTick(t);
  stars(
    t,
    1 -
      keys(t, [
        [0, 0],
        [4, 0.8],
      ]),
  );
  water(t, 0.8);
  // the mist thickens until the shore is gone
  const fog = keys(t, [
    [0, 0.25],
    [3.3, 1],
  ]);
  mistFar.setAttribute("opacity", fog.toFixed(3));
  mistF(t * 1.6);
  mistNear.setAttribute(
    "opacity",
    keys(t, [
      [0, 0],
      [4, 0.8],
    ]).toFixed(3),
  );
  mistN(t * 1.2);
  shoreP.setAttribute(
    "opacity",
    (
      1 -
      keys(t, [
        [1.5, 0],
        [3.3, 0.92],
      ])
    ).toFixed(3),
  );
  lamps.forEach((l, i) =>
    l.setAttribute(
      "opacity",
      (1 -
        keys(t, [
          [0.4 + i * 0.45, 0],
          [0.9 + i * 0.45, 1],
        ])) *
        flick(t + i),
    ),
  );
  isle.bell(bellSwing(t, STRIKE));
  isle.glow(0.25 * flick(t));
  rings(t);
  // the boat: he rows on blind, then stops when the bell begins
  const rowing = keys(t, [
    [0, 1],
    [5.6, 1],
    [6.3, 0],
  ]);
  BM.B.setAttribute(
    "transform",
    `translate(${(
      BX +
      40 -
      keys(t, [
        [0, 0],
        [6.3, 1],
      ]) *
        40
    ).toFixed(
      1,
    )},${(BY + Math.sin(t * 1.3) * 4).toFixed(1)}) rotate(${(Math.sin(t * 0.9) * 1.6).toFixed(2)})`,
  );
  BM.row(t, rowing);
  // each strike: his head snaps toward the island, then he forces his eyes up to the sky
  let jolt = 0;
  STRIKE.forEach((s) => {
    const u = t - s;
    if (u > 0) jolt = Math.max(jolt, Math.exp(-u * 3) * Math.sin(Math.min(u * 18, Math.PI)));
  });
  const up = keys(t, [
    [6.2, 0],
    [7.0, 1],
  ]);
  tes.head.setAttribute(
    "transform",
    `rotate(${(-up * 16 + jolt * 6 + Math.sin(t * 31) * up * 0.8).toFixed(2)},${tes.nk[0]},${tes.nk[1]})`,
  );
  BM.lean(up * 6);
  tes.face.set(t > 11 ? 0 : blinkAt(t, 1.4), up > 0.4 ? "fear" : "calm");
  const [hx, hy] = toWorld(tes.head0, -tes.fa * 0.4, tes.fb * 0.2);
  P.x[4][1] = hx;
  P.y[4][1] = hy + 30;
  camSet(world, spl(t, P.x), spl(t, P.y), spl(t, P.s));
}
