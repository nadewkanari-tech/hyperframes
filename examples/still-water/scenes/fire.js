// @scene id=fire fx=r dur=12 bg=#05080f
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// He sits by the fire and smiles at their daughter. Too wide. On the wall, his shadow is not a man's.
const FLOOR = 1500;
const hut = drawHutInside(world, FLOOR);
hut.open(0);
// his shadow on the wall: the long thing, thrown by the fire
const SHG = el("g", { opacity: 0 }, hut.wall);
const shadow = drawThing(SHG, 1.0);
const fireG = el("g", { transform: `translate(520,${FLOOR + 150})` }, world);
const fire = drawFire(fireG, 1.3);
const almaz = cast(world, "almaz", 430);
almaz.P.setAttribute("transform", `translate(120,${FLOOR + 120}) scale(-1,1)`);
const hiwot = cast(world, "hiwot", 270);
hiwot.P.setAttribute("transform", `translate(330,${FLOOR + 190 + 270 * 0.25}) scale(-1,1)`);
sitPose(hiwot);
drawStool(world, 720, FLOOR + 160);
const tes = cast(world, "tesfayeWet", 450);
const grin = addGrin(tes);
const glint = addGlint(tes, "#cfe8ff");
const dripG = el("g", {}, world);
const drips = drawDrips(dripG, 10, 5, -70, 70, 60, 260);
const puddle = el(
  "ellipse",
  {
    cx: 0,
    cy: FLOOR + 175,
    rx: 0,
    ry: 0,
    fill: "#2a3a52",
    stroke: OUT,
    "stroke-width": 2,
    opacity: 0.8,
  },
  world,
);
const pool = lightPool(svg, el("g", {}, world), 520, FLOOR + 60, "#05030a");
function render(t) {
  boilTick(t);
  fire(t, 1);
  // he walks from the door to the stool and sits facing the child
  const go = keys(t, [
    [0, 0],
    [1.6, 1],
  ]);
  const sit = keys(t, [
    [1.5, 0],
    [2.0, 1],
  ]);
  const x = 880 - go * 160;
  tes.P.setAttribute(
    "transform",
    `translate(${x.toFixed(1)},${(FLOOR + 160 + sit * 450 * 0.25).toFixed(1)})`,
  );
  if (sit > 0.5) sitPose(tes);
  else walkPose(tes, t, go > 0 && go < 1 ? 1 : 0, 5);
  poseArm(tes, 10 + sit * 20, -10 - sit * 50);
  poseArm(tes, 8 + sit * 16, -10 - sit * 50, 0, true);
  tes.face.set(0, "calm");
  // the smile, then too wide: the mouth tears back past the cheek
  const sm = keys(t, [
    [2.6, 0],
    [3.2, 0.12],
    [6.5, 0.16],
    [7.5, 1],
  ]);
  grin(sm, t > 2.5 ? 1 : 0);
  glint(0.5 + sm * 0.5);
  const tilt = keys(t, [
    [6.4, 0],
    [7.6, 1],
  ]);
  tes.head.setAttribute(
    "transform",
    `rotate(${(tilt * 12 + Math.sin(t * 2) * tilt * 2).toFixed(2)},${tes.nk[0]},${tes.nk[1]})`,
  );
  dripG.setAttribute(
    "transform",
    `translate(${(x + 20).toFixed(1)},${(FLOOR - 140 + sit * 112).toFixed(1)})`,
  );
  drips(t, 1);
  puddle.setAttribute("cx", (x + 10).toFixed(1));
  puddle.setAttribute(
    "rx",
    keys(t, [
      [1.6, 20],
      [12, 120],
    ]).toFixed(1),
  );
  puddle.setAttribute(
    "ry",
    keys(t, [
      [1.6, 6],
      [12, 20],
    ]).toFixed(1),
  );
  // Hiwot: a shy look up, then she cannot look away
  const scared = keys(t, [
    [6.8, 0],
    [7.6, 1],
  ]);
  poseArm(hiwot, 30 + scared * 40, -60 - scared * 50);
  poseArm(hiwot, 20 + scared * 40, -60 - scared * 40, 0, true);
  hiwot.head.setAttribute(
    "transform",
    `rotate(${(-6 + scared * 8).toFixed(2)},${hiwot.nk[0]},${hiwot.nk[1]})`,
  );
  hiwot.face.set(scared > 0.3 ? 0 : blinkAt(t, 0.9), scared > 0.3 ? "fear" : "calm");
  // Almaz stands back by the wall, holding her netela to her mouth
  poseArm(almaz, 38, -142);
  poseArm(almaz, 20, -40, 0, true);
  almaz.face.set(blinkAt(t, 2.2), "fear");
  // the shadow climbs the wall behind him as the fire jumps
  const f = flick(t);
  SHG.setAttribute(
    "opacity",
    (
      keys(t, [
        [1.5, 0],
        [3, 0.4],
        [7.4, 0.62],
      ]) * f
    ).toFixed(3),
  );
  SHG.setAttribute(
    "transform",
    `translate(${(x + 80).toFixed(1)},${FLOOR + 40}) scale(${(0.9 + 0.08 * f).toFixed(3)},${(0.95 + 0.1 * f + tilt * 0.12).toFixed(3)})`,
  );
  shadow.set({
    fold: 0.45,
    sink: 0,
    armA: [20, -30],
    armB: [10, -20],
    head: tilt * 14,
    eye: 0,
    grin: sm,
  });
  pool(1050 * f, 0.88);
  // the camera: the three of them, then in to his face for "too wide", then back to see the child see it
  const [hx, hy] = toWorld(tes.head0, -tes.fa * 0.2, tes.fb * 0.3);
  camSet(
    world,
    spl(t, [
      [0, 600],
      [2.4, 560],
      [5.4, hx - 30],
      [6.4, hx - 10],
      [7.6, hx],
      [8.8, hx],
      [12, 520],
    ]),
    spl(t, [
      [0, 1360],
      [2.4, 1360],
      [5.4, hy],
      [6.4, hy],
      [7.6, hy],
      [8.8, hy],
      [12, 1380],
    ]),
    spl(t, [
      [0, 0.9],
      [2.4, 1.05],
      [5.4, 2.6],
      [6.4, 3.2],
      [7.6, 9.0],
      [8.8, 9.4],
      [12, 1.35],
    ]),
  );
}
