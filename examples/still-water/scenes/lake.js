// @scene id=lake fx=l dur=14 bg=#1a1428
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// Dusk on Lake Tana. Tesfaye rows his tankwa, laughs, and the net catches on something heavy.
const HZ = 880;
el(
  "rect",
  {
    x: -900,
    y: -900,
    width: 2900,
    height: HZ + 900,
    fill: grad(defs, "sky", [
      [0, "#140f22"],
      [0.55, "#47283a"],
      [0.9, "#a4584a"],
      [1, "#d07a52"],
    ]),
  },
  world,
);
el(
  "circle",
  { cx: 250, cy: HZ - 20, r: 180, fill: "#ffb070", opacity: 0.35, filter: `url(#${FX}-soft)` },
  world,
);
const sun = el(
  "circle",
  { cx: 250, cy: HZ - 10, r: 62, fill: "#ffc27a", stroke: OUT, "stroke-width": 3 },
  world,
);
let shore = `M-900,${HZ + 4} L-900,${HZ - 14}`;
const RS = rng(9);
for (let x = -900; x <= 2000; x += 52)
  shore += ` Q${x + 26},${(HZ - 40 - RS() * 34).toFixed(1)} ${x + 52},${(HZ - 14 - RS() * 10).toFixed(1)}`;
el(
  "path",
  { d: shore + ` L2000,${HZ + 4} Z`, fill: "#2a1a26", stroke: OUT, "stroke-width": 3 },
  world,
);
const isle = drawIsland(world, 860, HZ + 4, 0.42, false);
isle.glow(0.7);
const water = drawWater(world, HZ, {
  fill: "#2c2236",
  deep: "#120e1c",
  ripple: "#d88a62",
  spread: 1400,
  n: 70,
  seed: 2,
});
// the sun's road on the water
const road = [];
for (let i = 0; i < 14; i++)
  road.push(
    el(
      "path",
      { d: brush(`M${-40 - i * 9},0 L${40 + i * 9},0`, 4 + i * 0.5, i), fill: "#ffc890" },
      world,
    ),
  );
const papB = drawPapyrus(world, 120, HZ + 40, 0.45, 4, "#24161e");
// the net's float line, out from the bow
const floats = [];
for (let i = 0; i < 7; i++)
  floats.push(
    el("ellipse", { rx: 14, ry: 8, fill: "#c8a060", stroke: OUT, "stroke-width": 3 }, world),
  );
const rope = el("path", { d: "", fill: "none", stroke: "#2a1a0e", "stroke-width": 4 }, world);
const BM = drawBoatMan(world, "tesfaye", 300);
const tes = BM.man;
const wake = drawRings(world, 230, 1262, [9.15, 9.6], 0.8);
const papL = drawPapyrus(world, 40, 1640, 1.5, 6, "#0c080c");
const papR = drawPapyrus(world, 1050, 1700, 1.7, 7, "#0c080c");
const cam = camPath(world, {
  x: [
    [0, 600],
    [8, 520],
    [14, 430],
  ],
  y: [
    [0, 1060],
    [8, 1150],
    [14, 1140],
  ],
  s: [
    [0, 1.15],
    [8, 1.38],
    [14, 1.75],
  ],
  r: [
    [0, 0],
    [14, -1.2],
  ],
});
function render(t) {
  boilTick(t);
  // the snag: a hard jerk that rings down
  const sn = t - 9.13;
  const jerk = sn > 0 ? Math.exp(-sn * 2.4) * Math.sin(sn * 13) : 0;
  const shake = sn > 0 && sn < 0.6 ? (0.6 - sn) * 10 : 0;
  cam(t);
  const P = world.getAttribute("transform");
  world.setAttribute(
    "transform",
    P +
      ` translate(${(Math.sin(t * 71) * shake).toFixed(2)},${(Math.cos(t * 59) * shake).toFixed(2)})`,
  );
  water(t, 1);
  sun.setAttribute("cy", (HZ - 10 + t * 2.2).toFixed(1));
  road.forEach((r, i) => {
    r.setAttribute(
      "transform",
      `translate(${(250 + Math.sin(t * 1.2 + i) * (5 + i * 2)).toFixed(1)},${HZ + 14 + i * i * 3.2})`,
    );
    r.setAttribute("opacity", ((0.5 + 0.3 * Math.sin(t * 2 + i)) * (1 - t / 22)).toFixed(3));
  });
  papB(t);
  papL(t);
  papR(t);
  // the boat glides left while he rows; the snag stops it dead
  const glide = keys(t, [
    [0, 0],
    [9.13, 1],
  ]);
  const bx = 640 - glide * 130 + (sn > 0 ? -jerk * 16 : 0);
  const rot = Math.sin(t * 1.1) * 1.2 + (sn > 0 ? -jerk * 5 : 0);
  BM.B.setAttribute(
    "transform",
    `translate(${bx.toFixed(1)},${(1262 + Math.sin(t * 1.4) * 4).toFixed(1)}) rotate(${rot.toFixed(2)})`,
  );
  const rowing = keys(t, [
    [0, 1],
    [8.6, 1],
    [9.1, 0],
  ]);
  BM.row(t, rowing);
  // he laughs: head back, shaking
  const laugh = keys(t, [
    [4.85, 0],
    [5.1, 1],
    [6.0, 1],
    [6.6, 0],
  ]);
  const grab = keys(t, [
    [9.2, 0],
    [9.6, 1],
  ]);
  if (grab > 0) {
    poseArm(tes, 40 + grab * 38, -46 + grab * 30);
    poseArm(tes, 30 + grab * 46, -50 + grab * 34, 0, true);
    BM.paddle.setAttribute("opacity", (1 - grab).toFixed(3));
  }
  BM.lean(-grab * 8 + laugh * -4);
  const look = keys(t, [
    [9.3, 0],
    [10.2, 1],
  ]);
  tes.head.setAttribute(
    "transform",
    `rotate(${(laugh * (9 + Math.sin(t * 22) * 3) - look * 14).toFixed(2)},${tes.nk[0]},${tes.nk[1]})`,
  );
  tes.face.set(blinkAt(t, 0.7), laugh > 0.3 ? "sly" : look > 0.5 ? "sad" : "calm");
  // the float line: slack, then dragged down and toward the deep
  const bowX = bx - 320,
    bowY = 1262 - 132;
  const tight = keys(t, [
    [9.13, 0],
    [9.5, 1],
  ]);
  let d = `M${bowX.toFixed(1)},${bowY.toFixed(1)}`;
  floats.forEach((f, i) => {
    const u = (i + 1) / floats.length;
    const fx = bowX - 30 - u * (380 - tight * 120),
      fy = 1262 + 6 + Math.sin(t * 1.6 + i) * 3 + tight * u * 60;
    f.setAttribute("cx", fx.toFixed(1));
    f.setAttribute("cy", fy.toFixed(1));
    f.setAttribute("opacity", (1 - tight * u * 0.9).toFixed(3));
    d += ` L${fx.toFixed(1)},${fy.toFixed(1)}`;
  });
  rope.setAttribute("d", d);
  wake(t);
}
