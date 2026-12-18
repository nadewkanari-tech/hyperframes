// scene revolt r 12.5 #2a3a4a
// layers: sky sea cliff rock lords leader near
/* eslint-disable no-unused-vars -- scene body: mk.py wraps it, and the template reads render() and INK */
// 1560, THE EDGE OF THE PLATEAU ABOVE THE RED SEA: Yeshaq raises the green banner and crowns Tazkaro.
const INK = true;
const defs = svg.querySelector("defs");
defs.insertAdjacentHTML(
  "beforeend",
  `<linearGradient id="r-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a4a7a"/><stop offset="0.6" stop-color="#d88a6a"/><stop offset="0.8" stop-color="#f0c08a"/></linearGradient>`,
);
const GY = 1640;
el("rect", { x: -1300, y: -1400, width: 4600, height: 4400, fill: "url(#r-sky)" }, L.sky);
const sea = drawSea(L.sea, 1180, ["#3a6a8a", "#2f5a7a", "#244a6a", "#1a3a58"]);
el(
  "path",
  {
    d: `M-1300,${GY - 260} C-600,${GY - 300} 0,${GY - 180} 400,${GY - 120} C700,${GY - 80} 1400,${GY - 60} 2300,${GY - 70} L2300,3000 L-1300,3000 Z`,
    fill: "#6a5a3a",
    stroke: OUT,
    "stroke-width": 5,
  },
  L.cliff,
);
el(
  "path",
  {
    d: `M-1300,${GY - 100} C0,${GY - 60} 1100,${GY + 30} 2300,${GY + 20} L2300,3000 L-1300,3000 Z`,
    fill: `url(#${FX}-hatch)`,
    opacity: 0.6,
  },
  L.cliff,
);
// the rock Yeshaq stands on
el(
  "path",
  {
    d: `M380,${GY + 40} L420,${GY - 80} L600,${GY - 110} L760,${GY - 70} L800,${GY + 40} Z`,
    fill: "#7a6a52",
    stroke: OUT,
    "stroke-width": 5,
  },
  L.rock,
);
const lords = ["oldLord", "oldLord2", "oldLord", "youngMan2", "oldLord2"].map((w) => {
  const r = cast(L.lords, w, 400);
  r.sp = spear(r.hand, 400);
  return r;
});
const yeshaq = cast(L.leader, "yeshaq", 450);
const flagG = el("g", {}, yeshaq.handB);
const flag = banner(flagG, 520, "green");
const taz = cast(L.leader, "tazkaro", 420);
const tCrown = crownFor(taz);
const flyC = looseCrown(L.leader, taz.fa, taz.fb);
stamp(tl, "1560", 0.4, 3.2, 640, 130, 44);
stamp(tl, "BAHR NEGASH YESHAQ", 3.4, 7.2, 640, 130, 38);
stamp(tl, "TAZKARO · MINAS'S NEPHEW", 8.7, 12.2, 640, 130, 36);
const cam = camPath(world, {
  x: [
    [0, 900],
    [2.4, 700],
    [4.0, 600],
    [7.2, 640],
    [9.4, 760],
    [12.5, 790],
  ],
  y: [
    [0, 1000],
    [2.4, 1200],
    [4.0, 1240],
    [7.2, 1240],
    [9.4, 1250],
    [12.5, 1220],
  ],
  s: [
    [0, 1.12],
    [2.4, 1.12],
    [4.0, 1.25],
    [7.2, 1.3],
    [9.4, 1.55],
    [12.5, 1.72],
  ],
});
function render(t) {
  boilTick(t);
  sea(t * 0.6);
  // the discontented lords gather; they lift their spears when he rebels
  const cheer =
    keys(t, [
      [6.5, 0],
      [7.0, 1],
    ]) *
    (0.75 + 0.25 * Math.sin(t * 5));
  lords.forEach((l, i) => {
    const x = [-120, 60, 1060, 1230, 1400][i],
      y = GY + 30 + (i % 2) * 24;
    place(l, x, y, 1, i < 2);
    const sd = 24 + cheer * 120,
      eb = -50 + cheer * 30;
    poseArm(l, sd, eb);
    upright(l.sp, sd, eb, -16 - cheer * 30);
    l.face.set(blinkAt(t, i), cheer > 0.3 ? "happy" : "sad");
  });
  // Yeshaq on the rock: speaks, raises the banner, then lifts a crown onto Tazkaro's head
  place(yeshaq, 540, GY - 90, 1, true);
  const raise = keys(t, [
    [6.3, 0],
    [6.8, 1],
  ]);
  poseArm(yeshaq, 30 + raise * 120, -40 + raise * 20, 0, true);
  upright(flagG, 30 + raise * 120, -40 + raise * 20, -raise * 10);
  flag(t);
  const lift = keys(t, [
    [7.5, 0],
    [8.2, 1],
    [8.9, 0.75],
    [9.6, 0],
  ]);
  poseArm(yeshaq, 20 + lift * 120, -30 - lift * 30);
  yeshaq.face.set(blinkAt(t, 3), t > 6.3 ? "sly" : "calm");
  const kneel = keys(t, [
    [7.2, 0],
    [7.7, 1],
    [9.2, 1],
    [9.8, 0],
  ]);
  place(taz, 720, GY - 70 + kneel * 60, 1, false);
  taz.legs.forEach((_, i) => poseLeg(taz, i, kneel * (i ? -20 : 70), kneel * (i ? -60 : -90)));
  const fist =
    (1 - kneel) *
    keys(t, [
      [10, 0],
      [10.6, 1],
    ]);
  poseArm(taz, 10 + fist * 150, -20 + fist * 10);
  taz.face.set(blinkAt(t, 1), t > 10 ? "happy" : "calm");
  // the crown travels from Yeshaq's hand to Tazkaro's head
  const [hx, hy] = worldPt(yeshaq.hand, 0, -10, world);
  const [tx, ty] = worldPt(taz.head0, 0, 0, world);
  const k = keys(t, [
    [8.2, 0],
    [8.9, 1],
  ]);
  flyC.setAttribute(
    "transform",
    `translate(${(hx + (tx - hx) * k).toFixed(1)},${(hy + (ty - hy) * k).toFixed(1)})`,
  );
  flyC.setAttribute("opacity", t > 7.6 && t < 8.9 ? 1 : 0);
  tCrown.setAttribute("opacity", t >= 8.9 ? 1 : 0);
  cam(t);
}
