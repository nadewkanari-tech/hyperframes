// scene enderta e 10.5 #3a3030
// layers: sky far mid eth guns smoke king near dark
/* eslint-disable no-unused-vars -- scene body: mk.py wraps it, and the template reads render() and INK */
// ENDERTA, APRIL 1562: spears against muskets and cannon; the emperor's horse turns for the hills.
const INK = true;
const defs = svg.querySelector("defs");
defs.insertAdjacentHTML(
  "beforeend",
  `<linearGradient id="e-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a7a8a"/><stop offset="0.75" stop-color="#d8c8a8"/></linearGradient>`,
);
const GY = 1650;
el("rect", { x: -2200, y: -1400, width: 5800, height: 4400, fill: "url(#e-sky)" }, L.sky);
drawAmbas(L.far, 1320, ["#8a8070", "#6a6058", "#4a4440"], 51);
const far2 = el("g", { transform: "translate(-1700,0)" }, L.far);
drawAmbas(far2, 1320, ["#8a8070", "#6a6058", "#4a4440"], 53);
el(
  "path",
  {
    d: `M-2200,${GY - 30} C0,${GY - 60} 1500,${GY - 10} 3600,${GY - 30} L3600,3000 L-2200,3000 Z`,
    fill: "#7a6a4a",
    stroke: OUT,
    "stroke-width": 5,
  },
  L.mid,
);
el(
  "path",
  {
    d: `M-2200,${GY + 60} C0,${GY + 30} 1500,${GY + 70} 3600,${GY + 40} L3600,3000 L-2200,3000 Z`,
    fill: `url(#${FX}-hatch)`,
    opacity: 0.6,
  },
  L.mid,
);
// the emperor's spearmen charge right
const eth = army(L.eth, {
  who: ["warrior", "warrior2"],
  rows: 2,
  cols: 7,
  H: 300,
  x: -800,
  y: GY + 40,
  dx: 130,
  weapon: "spear",
  shields: true,
  seed: 6,
  facing: "right",
});
// the janissary line and two guns, facing left
const jan = army(L.guns, {
  who: ["jan", "jan2"],
  rows: 2,
  cols: 5,
  H: 300,
  x: 1250,
  y: GY + 40,
  dx: 120,
  weapon: "musket",
  seed: 7,
});
const cannons = [0, 1].map((i) =>
  drawCannon(
    el(
      "g",
      { transform: `translate(${1120 + i * 420},${GY + 90 + i * 20}) scale(1.1,1.1)` },
      L.guns,
    ),
    1,
  ),
);
const puffs = [];
jan.men.forEach((m, i) =>
  puffs.push(makeSmoke(L.smoke, 30 + i, m.x - 150, m.y - 190, 3.45 + (i % 5) * 0.06, 5, 34)),
);
const boom = [
  makeSmoke(L.smoke, 71, 960, GY - 10, 4.55, 10, 70),
  makeSmoke(L.smoke, 72, 1380, GY + 10, 4.7, 10, 70),
];
const flashes = [
  ...jan.men.map((m) => [m.x - 160, m.y - 190, 3.45]),
  [930, GY - 20, 4.55],
  [1350, GY, 4.7],
].map(([x, y, t0]) => ({
  e: el(
    "circle",
    { cx: x, cy: y, r: 30, fill: "#fff0a0", filter: `url(#${FX}-glow)`, opacity: 0 },
    L.smoke,
  ),
  t0,
}));
// Minas on his horse behind his men
const horse = drawHorse(el("g", {}, L.king), 0.78, "#f2ece0", "#3a2a5a");
const king = mount(horse, "menas", 400);
const mist = makeMist(L.dark, 10, 6, [-2200, 1100, 3200, 500], "#d8d4cc", 0.55);
stamp(tl, "ENDERTA · APRIL 1562", 0.4, 3.2, 640, 130, 38);
const cam = camPath(world, {
  x: [
    [0, -150],
    [2.4, 280],
    [3.2, 1100],
    [4.6, 1100],
    [6.0, 560],
    [7.4, 40],
    [10.5, -800],
  ],
  y: [
    [0, 1270],
    [2.4, 1270],
    [3.2, 1300],
    [4.6, 1300],
    [6.0, 1290],
    [7.2, 1280],
    [10.5, 1260],
  ],
  s: [
    [0, 1.15],
    [2.4, 1.12],
    [3.2, 1.0],
    [4.6, 1.0],
    [6.0, 1.08],
    [7.2, 1.15],
    [10.5, 1.1],
  ],
});
function render(t) {
  boilTick(t);
  mist(t * 4);
  // the charge, and the falling
  const adv = keys(t, [
    [0, 0],
    [3.4, 700],
    [4.6, 760],
  ]);
  eth.pose(t, t < 4.6 ? 1 : 0, adv, 0.4);
  eth.men.forEach((m, i) => {
    const t0 = 3.6 + (i % 7) * 0.22 + Math.floor(i / 7) * 0.4;
    const u = keys(t, [
      [t0, 0],
      [t0 + 0.5, 1],
    ]);
    if (u > 0) fallPose(m.r, m.x + adv, m.y, u, 1, true);
    if (u > 0) m.r.face.set(1, "fear");
  });
  jan.pose(
    t,
    0,
    0,
    keys(t, [
      [2.6, 0],
      [3.2, 1],
    ]),
  );
  puffs.forEach((p) => p(t));
  boom.forEach((p) => p(t));
  flashes.forEach((f) => f.e.setAttribute("opacity", t > f.t0 && t < f.t0 + 0.18 ? 1 : 0));
  cannons.forEach((c, i) => {
    const rec = keys(t, [
      [4.55 + i * 0.15, 0],
      [4.65 + i * 0.15, 1],
      [5.3 + i * 0.15, 0],
    ]);
    c.barrel.setAttribute("transform", `translate(${(rec * 26).toFixed(1)},0)`);
  });
  // Minas wheels his horse and rides for the mountains
  const flee = keys(t, [
    [7.4, 0],
    [10.5, 1],
  ]);
  const turned = t > 7.4;
  const hx = -260 + adv * 0.5 - flee * 1500;
  horse.G.setAttribute(
    "transform",
    `translate(${hx.toFixed(1)},${GY + 70}) scale(${turned ? 0.78 : -0.78},0.78)`,
  );
  horse.set(t, turned ? 1 : 0.6, turned ? 10 : 6);
  poseArm(king, turned ? 150 : 50, turned ? -60 : -30);
  king.face.set(blinkAt(t), t > 3.6 ? "fear" : "calm");
  // the guns shake the frame
  const sh =
    (t > 3.45 && t < 4.0 ? (4.0 - t) * 10 : 0) + (t > 4.55 && t < 5.6 ? (5.6 - t) * 16 : 0);
  cam(t);
  if (sh)
    world.setAttribute(
      "transform",
      `translate(${(Math.sin(t * 83) * sh).toFixed(1)},${(Math.cos(t * 71) * sh * 0.6).toFixed(1)}) ` +
        world.getAttribute("transform"),
    );
}
