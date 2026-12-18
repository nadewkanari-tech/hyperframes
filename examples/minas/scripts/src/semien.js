// scene semien m 9.5 #3a4a5a
// layers: sky far peaks fort army king dust near
/* eslint-disable no-unused-vars -- scene body: mk.py wraps it, and the template reads render() and INK */
// SEMIEN, 1559: the march on the Beta Israel; spears raised at a mountain; nothing; the march back.
const INK = true;
const defs = svg.querySelector("defs");
defs.insertAdjacentHTML(
  "beforeend",
  `<linearGradient id="m-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5a7a9a"/><stop offset="0.7" stop-color="#c8d0c8"/></linearGradient>`,
);
const GY = 1680;
el("rect", { x: -1500, y: -1200, width: 5200, height: 4200, fill: "url(#m-sky)" }, L.sky);
const mist = makeMist(L.far, 8, 3, [-1200, 900, 4000, 400], "#eef2f4", 0.5);
drawAmbas(L.far, 1250, ["#8a9aa0", "#6a7a80"], 21);
// the Semien spires: tall, sheer, flat-topped
const peak = (x, w, h, c) => {
  el(
    "path",
    {
      d: `M${x - w},${GY - 80} L${x - w * 0.55},${GY - 80 - h * 0.7} L${x - w * 0.35},${GY - 80 - h} L${x + w * 0.3},${GY - 80 - h * 1.02} L${x + w * 0.45},${GY - 80 - h * 0.72} L${x + w},${GY - 80} Z`,
      fill: c,
      stroke: OUT,
      "stroke-width": 5,
      "stroke-linejoin": "round",
    },
    L.peaks,
  );
  el(
    "path",
    {
      d: `M${x + w * 0.05},${GY - 80 - h} L${x + w * 0.3},${GY - 80 - h * 1.02} L${x + w * 0.45},${GY - 80 - h * 0.72} L${x + w},${GY - 80} L${x + w * 0.2},${GY - 80} Z`,
      fill: `url(#${FX}-hatch)`,
      opacity: 0.8,
    },
    L.peaks,
  );
};
peak(300, 260, 640, "#5a6a5a");
peak(-500, 300, 520, "#4a5a50");
peak(2100, 360, 820, "#5a6a5a");
peak(1250, 280, 600, "#4f5f52");
// the Beta Israel stronghold up on the high amba: huts and a wall, defenders along the edge
const FT = GY - 80 - 820;
el(
  "path",
  {
    d: `M1880,${FT + 10} L2300,${FT + 4} L2300,${FT - 40} L1880,${FT - 34} Z`,
    fill: "#9a8a6a",
    stroke: OUT,
    "stroke-width": 4,
  },
  L.fort,
);
[1930, 2060, 2200].forEach((x) => drawTukul(L.fort, x, FT - 30, 0.32));
const defenders = army(L.fort, {
  who: ["warrior2", "warrior"],
  rows: 1,
  cols: 6,
  H: 120,
  x: 1880,
  y: FT - 30,
  dx: 72,
  weapon: "spear",
  seed: 5,
});
el(
  "path",
  {
    d: `M-1500,${GY - 90} C0,${GY - 110} 1500,${GY - 70} 3700,${GY - 100} L3700,3000 L-1500,3000 Z`,
    fill: "#6a6a4a",
    stroke: OUT,
    "stroke-width": 5,
  },
  L.peaks,
);
el(
  "path",
  {
    d: `M-1500,${GY + 40} C0,${GY + 20} 1500,${GY + 60} 3700,${GY + 30} L3700,3000 L-1500,3000 Z`,
    fill: `url(#${FX}-hatch)`,
    opacity: 0.6,
  },
  L.peaks,
);
// the imperial army marching right, Minas riding at its head
const host = army(L.army, {
  who: ["warrior", "warrior2"],
  rows: 2,
  cols: 8,
  H: 330,
  x: -300,
  y: GY + 40,
  dx: 150,
  weapon: "spear",
  shields: true,
  seed: 12,
  facing: "right",
  rowDy: 60,
});
const horse = drawHorse(el("g", {}, L.king), 0.78, "#f2ece0", "#3a2a5a");
const king = mount(horse, "menas", 400);
const dust = makeMist(L.dust, 10, 8, [-900, GY - 40, 3200, 160], "#c8b890", 0.45);
stamp(tl, "SEMIEN · 1559", 0.5, 3.4, 640, 130, 38);
const nothing = stamp(tl, "IT SETTLED NOTHING", 3.8, 5.6, 1500, 250, 46);
nothing.style.borderColor = "#c8402a";
const cam = camPath(world, {
  x: [
    [0, 500],
    [3.0, 1500],
    [4.6, 1900],
    [5.6, 1800],
    [7.0, 700],
    [9.5, 300],
  ],
  y: [
    [0, 1300],
    [3.0, 1150],
    [4.6, 1000],
    [5.6, 1050],
    [7.0, 1320],
    [9.5, 1340],
  ],
  s: [
    [0, 1.0],
    [3.0, 0.82],
    [4.6, 0.86],
    [5.6, 0.8],
    [7.0, 0.95],
    [9.5, 1.05],
  ],
  r: [
    [0, 0],
    [5.6, 0],
    [6.3, -2],
    [7.0, 0],
  ],
});
function render(t) {
  boilTick(t);
  mist(t * 2);
  dust(t * 3);
  // marching up to the mountain, halting, then turning for home
  const back =
    keys(t, [
      [5.6, 0],
      [6.0, 1],
    ]) > 0.5;
  const fwd = keys(t, [
    [0, 0],
    [3.7, 900],
  ]);
  const ret = keys(t, [
    [6.0, 0],
    [9.5, -900],
  ]);
  const dx = fwd + ret;
  const walking = t < 3.7 || t > 6.0 ? 1 : 0;
  host.pose(
    t,
    walking,
    dx,
    keys(t, [
      [3.8, 0],
      [4.3, 1],
      [5.4, 1],
      [5.8, 0],
    ]),
  );
  host.men.forEach((m) =>
    m.r.P.setAttribute(
      "transform",
      m.r.P.getAttribute("transform").replace(/scale\([^)]*\)/, `scale(${back ? 1 : -1},1)`),
    ),
  );
  horse.G.setAttribute(
    "transform",
    `translate(${(1160 + dx).toFixed(1)},${GY + 70}) scale(${back ? 0.78 : -0.78},0.78)`,
  );
  horse.set(t, walking * 0.7, 6);
  poseArm(king, 40 + (1 - walking) * 70, -30);
  king.face.set(blinkAt(t), t > 4.2 ? "sad" : "calm");
  // the defenders on the heights simply hold their ground
  defenders.pose(t, 0, Math.sin(t * 0.7) * 6, 0.5 + 0.5 * Math.sin(t * 3));
  cam(t);
}
