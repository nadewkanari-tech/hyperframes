// @scene id=door fx=d dur=16 bg=#05080f
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// Near midnight. Wet footprints come up from the lake to the hut. Inside, the door opens: Tesfaye, dripping. He does not blink.
const CUT = 3.0;
const A = el("g", {}, world);
const B = el("g", {}, world);
// --- A: the hut by the lake
const HZ = 980;
el(
  "rect",
  {
    x: -900,
    y: -900,
    width: 2900,
    height: HZ + 900,
    fill: grad(defs, "sky", [
      [0, "#03050b"],
      [1, "#141c2c"],
    ]),
  },
  A,
);
const stars = drawStars(el("g", {}, A), 60, 21, 1000);
const waterA = drawWater(A, HZ, { fill: "#0c1422", deep: "#05080f", spread: 220, n: 30, seed: 4 });
el(
  "path",
  {
    d: `M-900,${HZ + 150} C-200,${HZ + 120} 600,${HZ + 170} 2000,${HZ + 130} L2000,3000 L-900,3000 Z`,
    fill: "#1e1a18",
    stroke: OUT,
    "stroke-width": 4,
  },
  A,
);
el(
  "path",
  {
    d: `M-900,${HZ + 320} C0,${HZ + 300} 800,${HZ + 340} 2000,${HZ + 310} L2000,3000 L-900,3000 Z`,
    fill: `url(#${FX}-hatch)`,
    opacity: 0.6,
  },
  A,
);
const papA = drawPapyrus(A, 100, HZ + 160, 0.7, 3, "#0a0c10");
const tuk = drawTukul(A, 620, 1420, 1.5);
const papA2 = drawPapyrus(A, 1000, HZ + 200, 0.8, 5, "#0a0c10");
// wet footprints, from the water's edge to the door, appearing one by one with no one making them
const prints = [];
for (let i = 0; i < 9; i++) {
  const u = i / 8;
  const x = 200 + u * 400 + (i % 2 ? 26 : -26),
    y = HZ + 170 + u * 260;
  prints.push(
    el(
      "ellipse",
      {
        cx: x.toFixed(1),
        cy: y.toFixed(1),
        rx: 16 + u * 8,
        ry: 7 + u * 3,
        fill: "#4a6080",
        opacity: 0,
        transform: `rotate(${(-28 + u * 10).toFixed(1)},${x.toFixed(1)},${y.toFixed(1)})`,
      },
      A,
    ),
  );
}
const mistA = makeMist(el("g", {}, A), 10, 5, [-500, HZ - 120, 2100, 300], "#8e9ab0", 0.35);
// --- B: inside the hut
const FLOOR = 1500;
const hut = drawHutInside(B, FLOOR);
const fireG = el("g", { transform: `translate(520,${FLOOR + 150})` }, B);
const fire = drawFire(fireG, 1.3);
const almaz = cast(B, "almaz", 430);
const hiwot = cast(B, "hiwot", 270);
drawStool(B, 230, FLOOR + 160);
almaz.P.setAttribute("transform", `translate(230,${FLOOR + 160 + 430 * 0.25}) scale(-1,1)`);
sitPose(almaz);
hiwot.P.setAttribute("transform", `translate(360,${FLOOR + 190 + 270 * 0.25}) scale(-1,1)`);
sitPose(hiwot);
const tes = cast(hut.slot, "tesfayeWet", 480);
const glint = addGlint(tes, "#cfe8ff");
const dripG = el("g", {}, hut.slot);
const drips = drawDrips(dripG, 14, 9, -75, 75, -240, 0);
const puddle = el(
  "ellipse",
  {
    cx: 880,
    cy: FLOOR + 6,
    rx: 0,
    ry: 0,
    fill: "#2a3a52",
    stroke: OUT,
    "stroke-width": 2,
    opacity: 0.85,
  },
  B,
);
const pool = lightPool(svg, el("g", {}, B), 520, FLOOR + 60, "#05030a");
function render(t) {
  boilTick(t);
  const inB = t >= CUT;
  A.setAttribute("display", inB ? "none" : "inline");
  B.setAttribute("display", inB ? "inline" : "none");
  if (!inB) {
    stars(t, 0.8);
    waterA(t, 0.7);
    papA(t);
    papA2(t);
    mistA(t);
    tuk.light(0.5 * flick(t));
    prints.forEach((p, i) =>
      p.setAttribute(
        "opacity",
        (
          0.75 *
          keys(t, [
            [0.15 + i * 0.27, 0],
            [0.3 + i * 0.27, 1],
          ])
        ).toFixed(3),
      ),
    );
    camSet(
      world,
      spl(t, [
        [0, 500],
        [CUT, 600],
      ]),
      spl(t, [
        [0, 1130],
        [CUT, 1260],
      ]),
      spl(t, [
        [0, 1.0],
        [CUT, 1.45],
      ]),
    );
    return;
  }
  fire(t, 1);
  hut.open(
    keys(t, [
      [3.1, 0],
      [4.3, 1],
    ]),
  );
  // he stands in the doorway; the water keeps running off him and the puddle spreads
  drips(t, 1);
  puddle.setAttribute(
    "rx",
    keys(t, [
      [3.6, 30],
      [16, 190],
    ]).toFixed(1),
  );
  puddle.setAttribute(
    "ry",
    keys(t, [
      [3.6, 8],
      [16, 34],
    ]).toFixed(1),
  );
  poseArm(tes, 6, -6);
  poseArm(tes, 4, -4, 0, true);
  tes.face.set(0, "calm");
  glint(
    keys(t, [
      [9.4, 0.2],
      [11.6, 1],
    ]) *
      (0.8 + 0.2 * flick(t)),
  );
  tes.head.setAttribute(
    "transform",
    `rotate(${keys(t, [
      [6, 0],
      [12, -4],
    ]).toFixed(2)},${tes.nk[0]},${tes.nk[1]})`,
  );
  // Almaz turns from the fire to the door, and keeps staring
  const turn = keys(t, [
    [3.4, 0],
    [4.2, 1],
  ]);
  poseArm(almaz, 20 + turn * 30, -40 - turn * 30);
  poseArm(almaz, 14, -50, 0, true);
  almaz.head.setAttribute(
    "transform",
    `rotate(${(turn * -6).toFixed(2)},${almaz.nk[0]},${almaz.nk[1]})`,
  );
  almaz.face.set(turn > 0.5 ? 0 : blinkAt(t, 2), turn > 0.5 ? "fear" : "calm");
  poseArm(hiwot, 30, -60);
  poseArm(hiwot, 20, -60, 0, true);
  hiwot.face.set(blinkAt(t, 0.6), turn > 0.5 ? "sad" : "calm");
  pool(1000 * flick(t), 0.9);
  // the camera: the room, then slowly in to the doorway, then to his face
  const [hx, hy] = toWorld(tes.head0, -tes.fa * 0.3, 0);
  camSet(
    world,
    spl(t, [
      [CUT, 560],
      [6, 640],
      [11, 820],
      [16, hx],
    ]),
    spl(t, [
      [CUT, 1360],
      [6, 1300],
      [11, 1180],
      [16, hy + 10],
    ]),
    spl(t, [
      [CUT, 0.8],
      [6, 1.0],
      [11, 1.7],
      [16, 2.9],
    ]),
  );
}
