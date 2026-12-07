// scene turks k 10 #2a3a4a
// layers: sky sea coast ship path jan fort deal near
/* eslint-disable no-unused-vars -- scene body: mk.py wraps it, and the template reads render() and INK */
// YESHAQ GOES TO THE TURKS: the galleys at the coast, the janissaries climb, Debarwa changes flags, muskets change hands.
const INK = true;
const defs = svg.querySelector("defs");
defs.insertAdjacentHTML(
  "beforeend",
  `<linearGradient id="k-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a7aa0"/><stop offset="0.7" stop-color="#e8d8b8"/></linearGradient>`,
);
const GY = 1640;
el("rect", { x: -1300, y: -1400, width: 5600, height: 4400, fill: "url(#k-sky)" }, L.sky);
const sea = drawSea(L.sea, 1600, ["#3a7a9a", "#2f6a8a", "#245a7a"]);
// the escarpment: a high plateau on the right, the coast down on the left
el(
  "path",
  {
    d: `M-1300,3000 L-1300,1720 C-600,1700 0,1690 200,1640 C400,1600 600,1300 760,1100 C900,960 1200,960 4300,960 L4300,3000 Z`,
    fill: "#8a7a52",
    stroke: OUT,
    "stroke-width": 5,
  },
  L.coast,
);
el(
  "path",
  {
    d: `M300,1625 C400,1530 440,1480 495,1430 C580,1340 680,1200 760,1100 C820,1040 860,1000 1000,975`,
    fill: "none",
    stroke: "#c8b088",
    "stroke-width": 26,
    "stroke-linecap": "round",
    opacity: 0.8,
  },
  L.path,
);
el(
  "path",
  {
    d: `M760,1100 C900,960 1200,960 4300,960 L4300,3000 L760,3000 Z`,
    fill: `url(#${FX}-hatch)`,
    opacity: 0.35,
  },
  L.coast,
);
const shipG = el("g", { transform: "translate(-80,1650)" }, L.ship);
const galley = drawGalley(shipG, 0.8);
// janissaries climbing the path, small with distance
const jans = [0, 1, 2, 3, 4, 5].map((i) => {
  const r = cast(L.jan, i % 2 ? "jan2" : "jan", 200);
  r.g = musket(r.hand, 130);
  return r;
});
// Debarwa on the plateau
const fort = drawFort(L.fort, 2300, 960, 0.7, "ottoman");
const fortFlags = fort.G.querySelectorAll("path");
const ethFlag = el("g", {}, L.fort);
const efl = el("path", { fill: "#e0b84a", stroke: OUT, "stroke-width": 2.5 }, ethFlag);
// the deal: Osman and Yeshaq over a crate of muskets
const osman = cast(L.deal, "osman", 450);
kavuk(osman, "#f6f1e6");
const yeshaq = cast(L.deal, "yeshaq", 440);
const ygun = musket(yeshaq.hand, 260);
const crate = drawCrate(L.deal, 2850, 990, 1);
const yH = drawHorse(el("g", {}, L.deal), 0.7, "#5a3a2a", "#2f6a3a");
const yR = mount(yH, "yeshaq", 380);
stamp(tl, "MASSAWA · THE OTTOMANS", 1.8, 4.6, 640, 130, 38);
stamp(tl, "DEBARWA", 5.0, 7.0, 640, 130, 42);
stamp(tl, "OSMAN PASHA", 7.2, 9.6, 640, 130, 36);
const cam = camPath(world, {
  x: [
    [0, 1800],
    [1.8, 1300],
    [3.2, 330],
    [4.6, 650],
    [5.6, 2300],
    [7.0, 2420],
    [8.2, 2830],
    [10, 2840],
  ],
  y: [
    [0, 760],
    [1.8, 900],
    [3.2, 1300],
    [4.6, 1150],
    [5.6, 760],
    [7.0, 760],
    [8.2, 760],
    [10, 740],
  ],
  s: [
    [0, 1.4],
    [1.8, 1.0],
    [3.2, 0.95],
    [4.6, 0.9],
    [5.6, 1.05],
    [7.0, 1.1],
    [8.2, 1.35],
    [10, 1.5],
  ],
});
function render(t) {
  boilTick(t);
  sea(t);
  galley(t);
  // Yeshaq rides to the edge of the plateau, looking down at the coast
  const rx = keys(t, [
    [0, 2300],
    [1.8, 1250],
    [2.4, 1180],
  ]);
  yH.G.setAttribute("transform", `translate(${rx.toFixed(1)},960) scale(0.7)`);
  yH.set(
    t,
    keys(t, [
      [1.6, 1],
      [2.3, 0],
    ]),
    9,
  );
  yR.face.set(blinkAt(t), "sly");
  poseArm(yR, 40, -60);
  yH.G.setAttribute("opacity", t < 4.6 ? 1 : 0);
  // the janissaries come up the escarpment path
  jans.forEach((r, i) => {
    const u = clampU(
      keys(t, [
        [1.6, 0],
        [6.0, 1],
      ]) *
        1.4 -
        i * 0.08,
    );
    const x = 330 + u * 640,
      y = lerpPts(x, [
        [300, 1625],
        [495, 1430],
        [760, 1100],
        [900, 1000],
        [1000, 975],
      ]);
    place(r, x, y, 1 - u * 0.25);
    walkPose(r, t + i, u > 0 && u < 1 ? 0.8 : 0, 6);
    poseArm(r, 20, -40);
    upright(r.g, 20, -40, 12);
    r.face.set(blinkAt(t, i), "calm");
    r.P.setAttribute("opacity", u < 0.99 ? 1 : 0);
  });
  // the flag over Debarwa: the emperor's gold comes down, the crescent goes up
  const sw = keys(t, [
    [5.2, 0],
    [6.0, 1],
  ]);
  fort.wave(t);
  const flagNodes = [...fort.blocks[2].querySelectorAll("path")].slice(-2);
  flagNodes.forEach((n) => n.setAttribute("opacity", sw.toFixed(3)));
  const w = Math.sin(t * 4) * 7;
  ethFlag.setAttribute(
    "transform",
    `translate(2300,960) scale(0.7) translate(0,${(sw * 120).toFixed(1)})`,
  );
  efl.setAttribute(
    "d",
    `M0,-540 C26,${-544 + w} 50,${-534 - w} 80,${-538 + w} L80,-490 C50,${-486 - w} 26,${-496 + w} 0,-490 Z`,
  );
  ethFlag.setAttribute("opacity", (1 - sw).toFixed(3));
  // the muskets: Osman opens a hand to the crate; Yeshaq lifts one out and admires it
  place(osman, 3060, 1000, 1, false);
  const offer = keys(t, [
    [7.0, 0],
    [7.5, 1],
  ]);
  poseArm(osman, 14 + offer * 70, -20 - offer * 20);
  osman.face.set(blinkAt(t, 2), "sly");
  place(yeshaq, 2620, 1000, 1, true);
  const take = keys(t, [
    [7.6, 0],
    [8.3, 1],
  ]);
  poseArm(yeshaq, 20 + take * 110, -40 - take * 50);
  upright(ygun, 20 + take * 110, -40 - take * 50, 12 - take * 80);
  ygun.setAttribute("opacity", take > 0.3 ? 1 : 0);
  yeshaq.face.set(blinkAt(t, 3), take > 0.5 ? "happy" : "sly");
  cam(t);
}
function lerpPts(x, P) {
  for (let i = 1; i < P.length; i++)
    if (x <= P[i][0])
      return P[i - 1][1] + ((x - P[i - 1][0]) / (P[i][0] - P[i - 1][0])) * (P[i][1] - P[i - 1][1]);
  return P[P.length - 1][1];
}
function clampU(v) {
  return Math.max(0, Math.min(1, v));
}
