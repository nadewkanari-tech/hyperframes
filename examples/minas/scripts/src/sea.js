// scene sea s 10 #2a2a3a
// layers: sky far shore town ship sea pasha near
/* eslint-disable no-unused-vars -- scene body: mk.py wraps it, and the template reads render() and INK */
// ACROSS THE RED SEA TO ZABID: a gift to the pasha, and a turban for the boy.
const INK = true;
const defs = svg.querySelector("defs");
defs.insertAdjacentHTML(
  "beforeend",
  `<linearGradient id="s-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a3060"/><stop offset="0.55" stop-color="#c86a5a"/><stop offset="0.85" stop-color="#f0b070"/></linearGradient>
   <radialGradient id="s-sun" cx="0.5" cy="0.5" r="0.5"><stop offset="0" stop-color="#ffe0a0" stop-opacity="0.9"/><stop offset="1" stop-color="#ff9a5a" stop-opacity="0"/></radialGradient>`,
);
const SEA = 1500;
el("rect", { x: -1200, y: -900, width: 5200, height: 3600, fill: "url(#s-sky)" }, L.sky);
el("circle", { cx: 1500, cy: 1330, r: 460, fill: "url(#s-sun)" }, L.sky);
el(
  "circle",
  { cx: 1500, cy: 1360, r: 110, fill: "#ffd890", stroke: OUT, "stroke-width": 5 },
  L.sky,
);
drawRidge(L.far, SEA - 40, "#6a4a5a", 12, 70);
// the Yemeni shore at Zabid: a sand bank, white houses with domes, a minaret, palms
const SX = 2300;
el(
  "path",
  {
    d: `M${SX - 300},${SEA + 60} C${SX},${SEA - 60} ${SX + 800},${SEA - 80} ${SX + 1800},${SEA - 70} L${SX + 1800},2900 L${SX - 300},2900 Z`,
    fill: "#d8b880",
    stroke: OUT,
    "stroke-width": 5,
  },
  L.shore,
);
el(
  "path",
  {
    d: `M${SX - 200},${SEA + 120} C${SX + 200},${SEA + 40} ${SX + 900},${SEA + 30} ${SX + 1800},${SEA + 40} L${SX + 1800},2900 L${SX - 200},2900 Z`,
    fill: `url(#${FX}-hatch)`,
    opacity: 0.5,
  },
  L.shore,
);
const town = L.town;
[
  [SX + 260, 240, 200],
  [SX + 520, 200, 300],
  [SX + 780, 260, 230],
  [SX + 1040, 220, 180],
].forEach(([x, w, h]) => {
  el(
    "path",
    {
      d: `M${x - w / 2},${SEA - 40} L${x - w / 2},${SEA - 40 - h} L${x + w / 2},${SEA - 40 - h} L${x + w / 2},${SEA - 40} Z`,
      fill: "#efe6d2",
      stroke: OUT,
      "stroke-width": 4,
    },
    town,
  );
  el(
    "path",
    {
      d: `M${x - w * 0.3},${SEA - 40 - h} A${w * 0.3},${w * 0.3} 0 0 1 ${x + w * 0.3},${SEA - 40 - h} Z`,
      fill: "#e8dcc4",
      stroke: OUT,
      "stroke-width": 4,
    },
    town,
  );
  el(
    "path",
    {
      d: `M${x - 20},${SEA - 40} L${x - 20},${SEA - 100} Q${x},${SEA - 128} ${x + 20},${SEA - 100} L${x + 20},${SEA - 40} Z`,
      fill: "#4a3020",
      stroke: OUT,
      "stroke-width": 3,
    },
    town,
  );
});
el(
  "path",
  {
    d: `M${SX + 650},${SEA - 40} L${SX + 650},${SEA - 520} L${SX + 700},${SEA - 520} L${SX + 700},${SEA - 40} Z`,
    fill: "#efe6d2",
    stroke: OUT,
    "stroke-width": 4,
  },
  town,
);
el(
  "path",
  {
    d: `M${SX + 640},${SEA - 520} L${SX + 675},${SEA - 600} L${SX + 710},${SEA - 520} Z`,
    fill: "#3a8a5a",
    stroke: OUT,
    "stroke-width": 4,
  },
  town,
);
el(
  "path",
  { d: `M${SX + 630},${SEA - 400} L${SX + 720},${SEA - 400}`, stroke: OUT, "stroke-width": 6 },
  town,
);
[SX + 100, SX + 1250].forEach((x) => {
  el(
    "path",
    {
      d: `M${x},${SEA - 40} C${x + 10},${SEA - 200} ${x - 10},${SEA - 320} ${x + 20},${SEA - 400}`,
      fill: "none",
      stroke: "#5a3a22",
      "stroke-width": 12,
      "stroke-linecap": "round",
    },
    town,
  );
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * Math.PI * 2;
    el(
      "path",
      {
        d: `M${x + 20},${SEA - 400} Q${x + 20 + Math.cos(a) * 70},${SEA - 440 + Math.sin(a) * 40} ${x + 20 + Math.cos(a) * 130},${SEA - 380 + Math.sin(a) * 60}`,
        fill: "none",
        stroke: "#2f6a3a",
        "stroke-width": 14,
        "stroke-linecap": "round",
      },
      town,
    );
  }
});
const sea = drawSea(L.sea, SEA + 10);
const gal = el("g", {}, L.ship);
const galley = drawGalley(gal, 1.15);
const boy = cast(gal, "minasBoy", 240);
const boyT = cast(L.pasha, "minasBoy", 300);
const boyY = cast(L.pasha, "minasYemen", 300);
const chainA = shackles(boy, L.ship);
const chainB = shackles(boyT, L.pasha);
const chainC = shackles(boyY, L.pasha);
const pasha = cast(L.pasha, "ozdemir", 440);
const guard = cast(L.pasha, "jan", 420);
const gun = musket(guard.hand, 260);
stamp(tl, "THE RED SEA", 0.6, 2.6, 640, 130, 38);
stamp(tl, "ZABID · YEMEN", 2.9, 9.4, 640, 130, 38);
const cam = camPath(world, {
  x: [
    [0, 520],
    [2.6, 1500],
    [4.4, 2660],
    [6.0, 2820],
    [10, 2860],
  ],
  y: [
    [0, 1250],
    [2.6, 1260],
    [4.4, 1250],
    [6.0, 1200],
    [10, 1170],
  ],
  s: [
    [0, 1.0],
    [2.6, 0.92],
    [4.4, 1.12],
    [6.0, 1.5],
    [10, 1.75],
  ],
});
function render(t) {
  boilTick(t);
  sea(t);
  galley(t);
  // the galley rows from the African side to the Yemeni shore
  const gx = keys(t, [
    [0, 420],
    [4.0, 2150],
    [4.6, 2200],
  ]);
  const bob = Math.sin(t * 1.8) * 8,
    tilt = Math.sin(t * 1.5) * 1.6;
  gal.setAttribute(
    "transform",
    `translate(${gx.toFixed(1)},${(SEA + 40 + bob).toFixed(1)}) rotate(${tilt.toFixed(2)})`,
  );
  place(boy, 40, -46, 1, true);
  poseArm(boy, 30, -70);
  poseArm(boy, 30, -70, 0, true);
  boy.face.set(blinkAt(t), "sad");
  chainA(20);
  const ashore = t > 4.6;
  boy.P.setAttribute("opacity", ashore ? 0 : 1);
  // ashore: the boy before the pasha; the turban comes at "convert"
  const tur = keys(t, [
    [7.3, 0],
    [7.8, 1],
  ]);
  [boyT, boyY].forEach((b, i) => {
    place(b, SX + 380, SEA + 70, 1, true);
    poseArm(b, 30, -70);
    poseArm(b, 30, -70, 0, true);
    b.face.set(blinkAt(t, 1), t > 7.4 ? "sad" : "fear");
    b.P.setAttribute("opacity", ashore ? (i ? tur : 1 - tur).toFixed(3) : 0);
  });
  chainB(ashore && tur < 0.5 ? 20 : null);
  chainC(ashore && tur >= 0.5 ? 20 : null);
  place(pasha, SX + 620, SEA + 70);
  const give = keys(t, [
    [6.4, 0],
    [7.3, 1],
    [8.2, 0.3],
  ]);
  poseArm(pasha, 20 + give * 70, -30 - give * 30);
  poseArm(pasha, 14, -30, 0, true);
  pasha.face.set(blinkAt(t, 2), "sly");
  place(guard, SX + 860, SEA + 60);
  poseArm(guard, 26, -60);
  upright(gun, 26, -60, 12);
  guard.face.set(blinkAt(t, 3), "calm");
  cam(t);
}
