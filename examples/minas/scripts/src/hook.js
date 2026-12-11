// scene hook h 13 #2a1418
// layers: sky far mid army fight tent minas crown fx near
/* eslint-disable no-unused-vars -- scene body: mk.py wraps it, and the template reads render() and INK */
// FATAGAR, MARCH 1559: Gelawdewos falls; his crown rolls to his brother's feet; it does not fit.
const INK = true;
const defs = svg.querySelector("defs");
defs.insertAdjacentHTML(
  "beforeend",
  `<linearGradient id="h-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2a1420"/><stop offset="0.5" stop-color="#8a3a2a"/><stop offset="0.8" stop-color="#e08a4a"/></linearGradient>
   <radialGradient id="h-sun" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#ffd890" stop-opacity="0.9"/><stop offset="1" stop-color="#ff9a4a" stop-opacity="0"/></radialGradient>`,
);
CAST.gb = Object.assign({}, CAST.gelawdewos, { crown: false });
const GY = 1650;
el("rect", { x: -900, y: -900, width: 4200, height: 3600, fill: "url(#h-sky)" }, L.sky);
el("circle", { cx: 1100, cy: 1180, r: 420, fill: "url(#h-sun)" }, L.sky);
el(
  "circle",
  { cx: 1100, cy: 1180, r: 120, fill: "#ffcf80", stroke: OUT, "stroke-width": 5 },
  L.sky,
);
const far = el("g", {}, L.far);
drawAmbas(far, 1300, ["#7a3a34", "#5a2a2e", "#3a1c24"], 6);
const far2 = el("g", { transform: "translate(1400,0)" }, L.far);
drawAmbas(far2, 1300, ["#7a3a34", "#5a2a2e", "#3a1c24"], 9);
el(
  "path",
  {
    d: `M-900,${GY - 20} C0,${GY - 40} 1200,${GY - 10} 3300,${GY - 30} L3300,2900 L-900,2900 Z`,
    fill: "#4a2e22",
    stroke: OUT,
    "stroke-width": 5,
  },
  L.mid,
);
el(
  "path",
  {
    d: `M-900,${GY + 60} C0,${GY + 40} 1200,${GY + 70} 3300,${GY + 50} L3300,2900 L-900,2900 Z`,
    fill: `url(#${FX}-hatch)`,
    opacity: 0.7,
  },
  L.mid,
);
// the battle behind: two lines of spearmen pressing in
const backA = army(L.army, {
  who: ["harari"],
  rows: 2,
  cols: 7,
  H: 210,
  x: -260,
  y: GY - 60,
  dx: 95,
  weapon: "spear",
  seed: 3,
  facing: "right",
});
const backB = army(L.army, {
  who: ["warrior", "warrior2"],
  rows: 2,
  cols: 6,
  H: 210,
  x: 430,
  y: GY - 60,
  dx: 95,
  weapon: "spear",
  shields: true,
  seed: 8,
});
el(
  "rect",
  { x: -900, y: GY - 300, width: 4200, height: 300, fill: "#2a1418", opacity: 0.35 },
  L.army,
);
// Gelawdewos on his horse, charging left into the Harari horsemen
const kingH = drawHorse(el("g", {}, L.fight), 0.8, "#f2ece0", "#7a1f3a");
const king = mount(kingH, "gelawdewos", 400);
const lance = spear(king.hand, 420);
const fallen = cast(L.fight, "gb", 400);
const riders = [0, 1].map((i) => {
  const h = drawHorse(el("g", {}, L.fight), 0.74, i ? "#5a3a2a" : "#3a2a22", "#2f6a3a");
  const r = mount(h, "harari", 380);
  const s = scimitar(r.hand, 150);
  return { h, r, s };
});
const gunner = cast(L.fight, "harari", 380);
const gun = musket(gunner.hand, 240);
const smoke = makeSmoke(L.fx, 4, 300, 1310, 3.55, 9, 46);
// the near ground: grass tufts, a dropped shield, broken spears, dark rocks at the frame edge
const RG = rng(21);
for (let i = 0; i < 46; i++) {
  const x = -700 + i * 78 + RG() * 40,
    y = GY + 90 + RG() * 420;
  el(
    "path",
    {
      d: `M${x},${y} l-10,-34 M${x + 6},${y} l4,-42 M${x + 12},${y} l16,-30`,
      stroke: "#2a1a12",
      "stroke-width": 4,
      "stroke-linecap": "round",
    },
    L.near,
  );
}
el(
  "path",
  {
    d: `M120,${GY + 330} L520,${GY + 250}`,
    stroke: "#6a4a2a",
    "stroke-width": 9,
    "stroke-linecap": "round",
  },
  L.near,
);
el(
  "ellipse",
  { cx: 1220, cy: GY + 300, rx: 70, ry: 30, fill: "#8a5a32", stroke: OUT, "stroke-width": 4 },
  L.near,
);
el(
  "ellipse",
  { cx: 1220, cy: GY + 294, rx: 16, ry: 8, fill: "#c8a060", stroke: OUT, "stroke-width": 2.5 },
  L.near,
);
el(
  "path",
  {
    d: `M-700,2300 L-700,${GY + 480} C-400,${GY + 380} -200,${GY + 420} 0,${GY + 520} L80,2300 Z M2400,2300 L2400,${GY + 420} C2200,${GY + 380} 2000,${GY + 460} 1900,${GY + 560} L1880,2300 Z`,
    fill: "#1e1210",
    stroke: OUT,
    "stroke-width": 5,
  },
  L.near,
);
// Minas, waiting by the royal tent
const tent = drawTent(L.tent, 2020, GY - 10, 0.95, "#6a2626", "#8a3a2e");
const minas = cast(L.minas, "minasYoung", 430);
const headCrown = crownFor(minas);
const crown = looseCrown(L.crown, 21, 27);
const cam = camPath(world, {
  x: [
    [0, 660],
    [3.4, 560],
    [4.4, 640],
    [6.2, 1350],
    [7.4, 1700],
    [9.4, 1735],
    [13, 1765],
  ],
  y: [
    [0, 1110],
    [3.4, 1170],
    [4.4, 1170],
    [6.2, 1200],
    [7.4, 1250],
    [9.4, 1275],
    [13, 1290],
  ],
  s: [
    [0, 1.0],
    [3.4, 1.14],
    [4.4, 1.14],
    [6.2, 1.05],
    [7.4, 1.2],
    [9.4, 1.55],
    [13, 1.85],
  ],
});
stamp(tl, "FATAGAR · MARCH 1559", 0.6, 4.6, 640, 130, 38);
stamp(tl, "MINAS · ADMAS SAGAD I", 7.9, 12.4, 640, 130, 38);
function render(t) {
  boilTick(t);
  tent(t);
  backA.pose(t, 0.5, Math.sin(t * 1.3) * 20, 0.3 + 0.3 * Math.sin(t * 2));
  backB.pose(t + 1, 0.5, -Math.sin(t * 1.3) * 20, 0.3 + 0.3 * Math.cos(t * 2));
  // the charge
  const kx = keys(t, [
    [0, 1180],
    [3.6, 640],
    [4.2, 600],
    [6.5, -400],
  ]);
  const hit = keys(t, [
    [3.62, 0],
    [3.9, 1],
  ]);
  kingH.G.setAttribute(
    "transform",
    `translate(${kx.toFixed(1)},${GY}) rotate(${(
      hit *
      (1 -
        keys(t, [
          [4.3, 0],
          [4.8, 1],
        ])) *
      12
    ).toFixed(2)},140,0) scale(0.8)`,
  );
  kingH.set(t, 1, 10);
  king.P.setAttribute("opacity", t < 3.7 ? 1 : 0);
  poseArm(king, 70, -20);
  upright(lance, 70, -20, -62);
  king.face.set(blinkAt(t), "calm");
  // he falls, the crown flies
  const fx = 640 + hit * 40;
  fallen.P.setAttribute("opacity", t >= 3.7 ? 1 : 0);
  fallPose(
    fallen,
    fx,
    GY + 10,
    keys(t, [
      [3.7, 0.15],
      [4.3, 1],
    ]),
    -1,
    true,
  );
  poseArm(fallen, 150, -30);
  poseArm(fallen, 120, -20, 0, true);
  fallen.face.set(t > 4.3 ? 1 : 0, "fear");
  riders.forEach((R, i) => {
    const x = keys(t, [
      [0, -520 - i * 260],
      [3.4, 250 - i * 220],
      [5, 330 - i * 220],
    ]);
    R.h.G.setAttribute(
      "transform",
      `translate(${x.toFixed(1)},${GY + 20 + i * 14}) scale(-0.74,0.74)`,
    );
    R.h.set(
      t + i,
      keys(t, [
        [3.6, 1],
        [4.6, 0.2],
      ]),
      10,
    );
    const sw = 120 + Math.sin(t * 5 + i) * 40;
    poseArm(R.r, sw, -40);
    upright(R.s, sw, -40, -40);
    R.r.face.set(blinkAt(t, i), "sly");
  });
  place(gunner, 260, GY + 40, 1, true);
  const aim = keys(t, [
    [2.4, 0],
    [3.0, 1],
  ]);
  poseArm(gunner, 30 + aim * 62, -20 - aim * 40);
  upright(gun, 30 + aim * 62, -20 - aim * 40, 12 - aim * 98);
  poseArm(gunner, 20 + aim * 50, -40, 0, true);
  gunner.face.set(blinkAt(t, 2), "sly");
  smoke(t);
  // the crown: up from his head, a long arc, a landing and a roll to Minas's feet
  const u = keys(t, [
    [3.75, 0],
    [6.1, 1],
  ]);
  const roll = keys(t, [
    [6.1, 0],
    [7.0, 1],
  ]);
  let cx = 650 + (1450 - 650) * u + roll * 230,
    cy = 1130 + (1630 - 1130) * u - Math.sin(u * Math.PI) * 520,
    cr = u * 900 + roll * 520;
  const grab = keys(t, [
    [7.45, 0],
    [7.55, 1],
  ]);
  const [hx, hy] = worldPt(minas.hand, 0, 0, world);
  if (grab > 0) {
    cx = hx;
    cy = hy - 8;
    cr = 0;
  }
  crown.setAttribute(
    "transform",
    `translate(${cx.toFixed(1)},${cy.toFixed(1)}) rotate(${cr.toFixed(1)}) scale(1.25)`,
  );
  crown.setAttribute("opacity", t > 3.72 && t < 8.75 ? 1 : 0);
  // Minas: watches, stoops for it, lifts it on, and it sits wrong
  place(minas, 1760, GY + 6);
  const stoop = keys(t, [
    [6.9, 0],
    [7.45, 1],
    [7.9, 0],
  ]);
  minas.body.setAttribute("transform", `rotate(${(-stoop * 26).toFixed(2)},0,${minas.hip})`);
  const lift = keys(t, [
    [7.6, 0],
    [8.7, 1],
  ]);
  const sd = 18 + stoop * 50 + lift * 150,
    eb = -10 - lift * 70;
  const drop = keys(t, [
    [8.8, 0],
    [9.4, 1],
  ]);
  poseArm(minas, sd + (6 - sd) * drop, eb + (-10 - eb) * drop);
  poseArm(minas, 8, -20, 0, true);
  const slip = keys(t, [
    [9.75, 0],
    [10.25, 1],
  ]);
  headCrown.setAttribute("opacity", t >= 8.75 ? 1 : 0);
  headCrown.setAttribute(
    "transform",
    `rotate(${(-8 - slip * 16).toFixed(2)}) translate(${(slip * -4).toFixed(1)},${(slip * 13).toFixed(1)})`,
  );
  minas.head.setAttribute(
    "transform",
    `rotate(${keys(t, [
      [5.8, 0],
      [6.4, -8],
      [9.6, -8],
      [10.4, 6],
    ]).toFixed(2)},${minas.nk[0]},${minas.nk[1]})`,
  );
  minas.face.set(blinkAt(t, 1.3), t > 10.1 ? "sad" : t > 5.9 ? "fear" : "calm");
  cam(t);
}
