// scene purge p 11 #2a1e1c
// layers: outside hall throne king lords young huddle near
/* eslint-disable no-unused-vars -- scene body: mk.py wraps it, and the template reads render() and INK */
// THE PURGE: the old lords are waved out, younger men bow in; outside, the old lords whisper.
const INK = true;
const FLOOR = 1650;
// outside the hall (right of x 1400): night, a torch-lit wall
el("rect", { x: 1380, y: -900, width: 2400, height: 3800, fill: "#141a2a" }, L.outside);
el(
  "path",
  {
    d: `M1380,${FLOOR} L3800,${FLOOR} L3800,2900 L1380,2900 Z`,
    fill: "#2a2420",
    stroke: OUT,
    "stroke-width": 5,
  },
  L.outside,
);
for (let y = FLOOR - 640; y < FLOOR; y += 64)
  el("path", { d: `M1380,${y} L3800,${y}`, stroke: "#20283a", "stroke-width": 3 }, L.outside);
const torch = drawFire(
  el("g", { transform: `translate(2280,${FLOOR - 430})` }, L.outside),
  0.35,
  true,
);
el(
  "path",
  { d: `M2280,${FLOOR - 430} L2280,${FLOOR - 300}`, stroke: "#4a2a18", "stroke-width": 12 },
  L.outside,
);
drawCourt(L.hall, FLOOR);
// the doorway at the end of the hall
el(
  "path",
  {
    d: `M1300,${FLOOR} L1300,${FLOOR - 600} L1460,${FLOOR - 600} L1460,${FLOOR} Z`,
    fill: "#3a2a1a",
    stroke: OUT,
    "stroke-width": 6,
  },
  L.hall,
);
el(
  "path",
  {
    d: `M1320,${FLOOR} L1320,${FLOOR - 580} L1440,${FLOOR - 580} L1440,${FLOOR} Z`,
    fill: "#141a2a",
  },
  L.hall,
);
el(
  "path",
  {
    d: `M120,${FLOOR - 250} L300,${FLOOR - 250} L300,${FLOOR - 200} L120,${FLOOR - 200} Z`,
    fill: "#8a2438",
    stroke: OUT,
    "stroke-width": 4,
  },
  L.throne,
);
const king = cast(L.king, "menas", 440);
const OX = [520, 700, 880, 1060];
const olds = ["oldLord", "oldLord2", "oldLord", "oldLord2"].map((w) => cast(L.lords, w, 430));
const youngs = ["youngMan", "youngMan2", "youngMan", "youngMan2"].map((w) => cast(L.young, w, 410));
const huddle = ["oldLord", "oldLord2", "oldLord"].map((w) => cast(L.huddle, w, 430));
const pool = lightPool(svg, L.near, 2280, FLOOR - 300, "#05060c");
stamp(tl, "THE OLD GUARD", 0.3, 3.2, 640, 130, 38);
stamp(tl, "YOUNGER · MORE OBEDIENT", 3.8, 6.6, 640, 130, 38);
const cam = camPath(world, {
  x: [
    [0, 640],
    [2.0, 860],
    [3.6, 1020],
    [5.2, 680],
    [6.4, 640],
    [7.0, 1100],
    [8.4, 2140],
    [11, 2200],
  ],
  y: [
    [0, 1260],
    [2.0, 1290],
    [3.6, 1300],
    [5.2, 1290],
    [6.4, 1280],
    [7.0, 1300],
    [8.4, 1330],
    [11, 1340],
  ],
  s: [
    [0, 0.95],
    [2.0, 1.0],
    [3.6, 1.0],
    [5.2, 0.97],
    [6.4, 1.0],
    [7.0, 1.0],
    [8.4, 1.35],
    [11, 1.6],
  ],
});
function render(t) {
  boilTick(t);
  torch(t, 1);
  pool(
    t < 6.8 ? 3000 : 900,
    t < 6.8
      ? 0
      : keys(t, [
          [6.8, 0],
          [8.2, 0.85],
        ]),
  );
  // Minas sweeps them out with his arm
  place(king, 210, FLOOR - 225, 1, true);
  sitPose(king);
  const sweep = Math.max(
    0,
    Math.sin(
      Math.min(
        1,
        keys(t, [
          [0.4, 0],
          [3.0, 1],
        ]),
      ) *
        Math.PI *
        3,
    ),
  );
  const beck = keys(t, [
    [3.6, 0],
    [4.0, 1],
    [6.0, 1],
    [6.4, 0],
  ]);
  poseArm(king, 30 + sweep * 70 + beck * 50, -20 - sweep * 30 - beck * 40);
  poseArm(king, 12, -40, 0, true);
  king.face.set(blinkAt(t), sweep > 0.3 ? "sad" : "sly");
  // one by one, the old men turn and walk out through the door
  olds.forEach((o, i) => {
    const go = keys(t, [
      [0.6 + i * 0.5, 0],
      [0.8 + i * 0.5, 1],
    ]);
    const out = keys(t, [
      [0.8 + i * 0.5, 0],
      [3.6 + i * 0.5, 1],
    ]);
    const x = OX[i] + out * (1500 - OX[i]);
    place(o, x, FLOOR + 30 - i * 6, 1, go > 0.5);
    walkPose(o, t + i, out > 0 && out < 1 ? 0.8 : 0, 5.5);
    poseArm(o, 8, -14);
    o.face.set(blinkAt(t, i), go > 0.5 ? "sad" : "calm");
    o.P.setAttribute("opacity", out < 0.98 ? 1 : 0);
  });
  // the young men come in from the door, take the places, and bow
  youngs.forEach((y, i) => {
    const come = keys(t, [
      [3.6 + i * 0.35, 0],
      [5.6 + i * 0.35, 1],
    ]);
    const x = 1400 + come * (OX[i] - 1400);
    const bow = keys(t, [
      [5.7 + i * 0.2, 0],
      [6.1 + i * 0.2, 1],
    ]);
    place(y, x, FLOOR + 30 - i * 6);
    walkPose(y, t + i, come > 0 && come < 1 ? 0.9 : 0, 6.5);
    y.body.setAttribute("transform", `rotate(${(-bow * 22).toFixed(2)},0,${y.hip})`);
    poseArm(y, 8 + bow * 20, -14 - bow * 40);
    y.face.set(blinkAt(t, i + 1), "calm");
    y.P.setAttribute("opacity", come > 0.01 ? 1 : 0);
  });
  // outside, in the torchlight, the old lords put their heads together
  huddle.forEach((h, i) => {
    place(h, 2040 + i * 190, FLOOR + 30 - (i % 2) * 14, 1, i === 0);
    const lean = Math.sin(t * 1.3 + i) * 2 - 6;
    h.body.setAttribute("transform", `rotate(${(i === 0 ? -lean : lean).toFixed(2)},0,${h.hip})`);
    h.head.setAttribute(
      "transform",
      `rotate(${(Math.sin(t * 2 + i * 2) * 5).toFixed(2)},${h.nk[0]},${h.nk[1]})`,
    );
    poseArm(h, 20 + (i === 1 ? 40 + Math.sin(t * 4) * 10 : 0), -50);
    h.face.set(blinkAt(t, i + 2), "fear");
  });
  cam(t);
}
