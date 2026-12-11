// scene tazkaro z 11 #2a2a2a
// layers: sky far mid cliffg chase court cliff dusk near
/* eslint-disable no-unused-vars -- scene body: mk.py wraps it, and the template reads render() and INK */
// THE ROUT, THE PARDON, AND THE ROCK OF LAMALMON ("it was said")
const INK = true;
const defs = svg.querySelector("defs");
defs.insertAdjacentHTML(
  "beforeend",
  `<linearGradient id="z-sky" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#a8b8c0"/><stop offset="0.55" stop-color="#c88a6a"/><stop offset="1" stop-color="#3a2a4a"/></linearGradient>`,
);
const GY = 1640;
el("rect", { x: -1300, y: -1200, width: 5600, height: 4200, fill: "url(#z-sky)" }, L.sky);
drawAmbas(L.far, 1330, ["#8a8a80", "#6a6a62"], 41);
const far2 = el("g", { transform: "translate(1500,60)" }, L.far);
drawAmbas(far2, 1330, ["#6a5a62", "#4a3a4a"], 44);
el(
  "path",
  {
    d: `M-1300,${GY - 30} C0,${GY - 60} 1200,${GY - 10} 2100,${GY - 30} L2100,3000 L-1300,3000 Z`,
    fill: "#7a6a42",
    stroke: OUT,
    "stroke-width": 5,
  },
  L.mid,
);
el(
  "path",
  {
    d: `M-1300,${GY + 60} C0,${GY + 30} 1200,${GY + 70} 2100,${GY + 40} L2100,3000 L-1300,3000 Z`,
    fill: `url(#${FX}-hatch)`,
    opacity: 0.6,
  },
  L.mid,
);
// the rout: the emperor's spearmen drive the rebels off to the right
const host = army(L.chase, {
  who: ["warrior", "warrior2"],
  rows: 2,
  cols: 6,
  H: 300,
  x: -900,
  y: GY + 40,
  dx: 140,
  weapon: "spear",
  shields: true,
  seed: 2,
  facing: "right",
});
const rebels = army(L.chase, {
  who: ["youngMan", "oldLord", "youngMan2"],
  rows: 1,
  cols: 6,
  H: 300,
  x: 100,
  y: GY + 50,
  dx: 130,
  weapon: "spear",
  seed: 9,
  facing: "right",
});
// the pardon: Minas, two guards, Tazkaro on his knees
const king = cast(L.court, "menas", 440);
const taz = cast(L.court, "tazkaro", 420);
const gd = [cast(L.court, "warrior", 420), cast(L.court, "warrior2", 420)];
gd.forEach((g) => (g.sp = spear(g.hand, 420)));
// the rock of Lamalmon at dusk, far to the right
drawCliff(L.cliff, 2700, GY - 40, "#3a2e34");
const walkers = [
  cast(L.cliff, "warrior", 380),
  cast(L.cliff, "tazkaro", 380),
  cast(L.cliff, "warrior2", 380),
];
const dusk = el(
  "rect",
  { x: -1300, y: -1200, width: 5600, height: 4200, fill: "#1a1020", opacity: 0 },
  L.dusk,
);
stamp(tl, "MINAS ROUTS THE REBELS", 0.4, 3.4, 640, 130, 38);
stamp(tl, "PARDONED", 5.2, 6.8, 1600, 380, 46);
stamp(tl, "THE ROCK OF LAMALMON", 7.2, 10.6, 640, 130, 38);
const cam = camPath(world, {
  x: [
    [0, -100],
    [3.2, 800],
    [4.2, 640],
    [6.6, 640],
    [8.0, 2350],
    [11, 2520],
  ],
  y: [
    [0, 1290],
    [3.2, 1290],
    [4.2, 1310],
    [6.6, 1310],
    [8.0, 1300],
    [11, 1340],
  ],
  s: [
    [0, 1.0],
    [3.2, 1.0],
    [4.2, 1.25],
    [6.6, 1.3],
    [8.0, 1.05],
    [11, 1.25],
  ],
});
function render(t) {
  boilTick(t);
  const run = keys(t, [
    [0, 0],
    [3.8, 1400],
  ]);
  host.pose(t, t < 3.6 ? 1 : 0, run * 0.6, t < 3.6 ? 0.6 : 0);
  rebels.pose(t, 1, run * 0.8, 0);
  rebels.men.forEach((m) => m.r.face.set(0, "fear"));
  const vis = t < 3.9 ? 1 : 0;
  L.chase.setAttribute("opacity", vis);
  L.court.setAttribute("opacity", 1 - vis);
  // the pardon
  place(king, 360, GY + 40, 1, true);
  const wave = keys(t, [
    [5.0, 0],
    [5.5, 1],
    [6.4, 1],
    [6.8, 0],
  ]);
  poseArm(king, 14 + wave * 80, -20 + wave * 10);
  poseArm(king, 10, -30, 0, true);
  king.face.set(blinkAt(t), wave > 0.5 ? "sly" : "sad");
  const rise = keys(t, [
    [5.8, 0],
    [6.4, 1],
  ]);
  place(taz, 700, GY + 40 + (1 - rise) * 60);
  taz.legs.forEach((_, i) =>
    poseLeg(taz, i, (1 - rise) * (i ? -20 : 70), (1 - rise) * (i ? -60 : -90)),
  );
  taz.body.setAttribute("transform", `rotate(${(-(1 - rise) * 16).toFixed(2)},0,${taz.hip})`);
  poseArm(taz, 30 + (1 - rise) * 40, -60);
  poseArm(taz, 30 + (1 - rise) * 40, -60, 0, true);
  taz.face.set(blinkAt(t, 1), rise > 0.5 ? "calm" : "fear");
  gd.forEach((g, i) => {
    place(g, 880 + i * 160, GY + 30 - i * 10);
    poseArm(g, 24, -50);
    upright(g.sp, 24, -50, -16);
    g.face.set(blinkAt(t, 2 + i), "calm");
  });
  // dusk; the walk to the edge; then only the guards
  dusk.setAttribute(
    "opacity",
    keys(t, [
      [6.8, 0],
      [7.8, 0.3],
      [9.0, 0.3],
      [9.3, 0.55],
    ]).toFixed(3),
  );
  const w = keys(t, [
    [7.2, 0],
    [9.0, 1],
  ]);
  walkers.forEach((r, i) => {
    place(r, 2080 + i * 150 + w * 330, GY - 40, 1, true);
    walkPose(r, t + i, w > 0 && w < 1 ? 0.8 : 0, 5.5);
    r.face.set(blinkAt(t, i), i === 1 ? "sad" : "calm");
    poseArm(r, 10, -20);
  });
  walkers[1].P.setAttribute("opacity", t < 9.15 ? 1 : 0);
  const look = keys(t, [
    [9.3, 0],
    [9.8, 1],
  ]);
  [walkers[0], walkers[2]].forEach((r) =>
    r.head.setAttribute("transform", `rotate(${(look * 22).toFixed(2)},${r.nk[0]},${r.nk[1]})`),
  );
  cam(t);
}
