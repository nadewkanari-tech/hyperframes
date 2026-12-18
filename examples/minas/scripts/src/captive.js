// scene captive c 12 #1a1c2a
// layers: sky far mid trees soldiers boy imam near
/* eslint-disable no-unused-vars -- scene body: mk.py wraps it, and the template reads render() and INK */
// WAG, MAY 1539: the boy prince is caught by the Imam's men; five years pass over his head.
const INK = true;
const defs = svg.querySelector("defs");
defs.insertAdjacentHTML(
  "beforeend",
  `<linearGradient id="c-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3a5a7a"/><stop offset="0.7" stop-color="#9ab0b8"/><stop offset="1" stop-color="#d8d0b0"/></linearGradient>`,
);
const GY = 1620;
const skyR = el(
  "rect",
  { x: -1200, y: -900, width: 4400, height: 3600, fill: "url(#c-sky)" },
  L.sky,
);
const night = el(
  "rect",
  { x: -1200, y: -900, width: 4400, height: 3600, fill: "#0a0c1a", opacity: 0 },
  L.sky,
);
const sun = el("circle", { r: 70, fill: "#ffe8a0", stroke: OUT, "stroke-width": 4 }, L.sky);
const moon = el("circle", { r: 50, fill: "#e8ecff", stroke: OUT, "stroke-width": 4 }, L.sky);
drawRidge(L.far, 1320, "#5a6a6a", 5, 160);
const far2 = el("g", { transform: "translate(1500,0)" }, L.far);
drawRidge(far2, 1320, "#5a6a6a", 7, 160);
el(
  "path",
  {
    d: `M-1200,${GY - 30} C0,${GY - 60} 1200,${GY} 3200,${GY - 40} L3200,2900 L-1200,2900 Z`,
    fill: "#6a5a3a",
    stroke: OUT,
    "stroke-width": 5,
  },
  L.mid,
);
el(
  "path",
  {
    d: `M-1200,${GY + 50} C0,${GY + 30} 1200,${GY + 70} 3200,${GY + 40} L3200,2900 L-1200,2900 Z`,
    fill: `url(#${FX}-hatch)`,
    opacity: 0.6,
  },
  L.mid,
);
[
  [-300, 1.1],
  [520, 0.8],
  [1500, 1.2],
  [2300, 0.9],
].forEach(([x, s]) => drawDeadTree(L.trees, x, GY - 10, s * 0.6, "#3a3020"));
drawTukul(L.trees, 1900, GY - 6, 0.7);
const boy = cast(L.boy, "minasBoy", 300);
const chain = shackles(boy, L.boy);
const men = [0, 1, 2].map((i) => {
  const r = cast(L.soldiers, "harari", 410);
  const s = spear(r.hand, 400);
  return { r, s };
});
const imamH = drawHorse(el("g", {}, L.imam), 0.8, "#2a2220", "#2f4a8a");
const imam = mount(imamH, "ahmad", 400);
const RG = rng(11);
for (let i = 0; i < 50; i++) {
  const x = -1100 + i * 90 + RG() * 50,
    y = GY + 100 + RG() * 400;
  el(
    "path",
    {
      d: `M${x},${y} l-10,-34 M${x + 6},${y} l4,-42 M${x + 12},${y} l16,-30`,
      stroke: "#3a2a18",
      "stroke-width": 4,
      "stroke-linecap": "round",
    },
    L.near,
  );
}
// the years tick by: a counter in the HTML layer
const host = svg.parentNode;
const yr = document.createElement("div");
yr.style.cssText = `position:absolute;left:130px;right:190px;top:700px;text-align:center;z-index:6;font-family:"Playfair Display",serif;font-weight:700;font-size:150px;color:#efe6d4;text-shadow:0 8px 0 #120a0c, 0 0 40px rgba(0,0,0,0.6);opacity:0`;
yr.textContent = "1539";
host.appendChild(yr);
tl.fromTo(
  yr,
  { opacity: 0, y: 20 },
  { opacity: 1, y: 0, duration: 0.5, ease: "power3.out", immediateRender: true },
  8.5,
);
stamp(tl, "WAG · MAY 1539", 2.4, 7.6, 640, 130, 38);
stamp(tl, "IMAM AHMAD 'GRAÑ'", 7.3, 8.4, 640, 470, 34);
const cam = camPath(world, {
  x: [
    [0, 980],
    [4.4, 520],
    [6.5, 420],
    [7.6, 700],
    [8.6, 760],
    [12, 820],
  ],
  y: [
    [0, 1260],
    [4.4, 1300],
    [6.5, 1330],
    [7.6, 1240],
    [8.6, 1160],
    [12, 1120],
  ],
  s: [
    [0, 1.05],
    [4.4, 1.2],
    [6.5, 1.45],
    [7.6, 1.15],
    [8.6, 0.92],
    [12, 0.85],
  ],
});
function render(t) {
  boilTick(t);
  // the days and nights of five years run across the sky once he is taken
  const yrs = keys(t, [
    [8.6, 0],
    [11.6, 5],
  ]);
  const ph = yrs * Math.PI * 2;
  const dark = t < 8.6 ? 0 : 0.5 - 0.5 * Math.cos(ph);
  night.setAttribute("opacity", (dark * 0.8).toFixed(3));
  sun.setAttribute("cx", (300 + (t < 8.6 ? 0 : (yrs % 1) * 1400)).toFixed(1));
  sun.setAttribute("cy", (t < 8.6 ? 700 : 1300 - Math.sin((yrs % 1) * Math.PI) * 700).toFixed(1));
  sun.setAttribute("opacity", (1 - dark).toFixed(3));
  moon.setAttribute("cx", (300 + ((yrs + 0.5) % 1) * 1400).toFixed(1));
  moon.setAttribute("cy", (1300 - Math.sin(((yrs + 0.5) % 1) * Math.PI) * 700).toFixed(1));
  moon.setAttribute("opacity", dark.toFixed(3));
  yr.textContent = String(1539 + Math.min(5, Math.floor(yrs + 0.0001)));
  // the boy runs left, is cut off, and stops
  const run = keys(t, [
    [0, 1400],
    [4.9, 470],
    [5.4, 430],
  ]);
  const moving = t < 5.2 ? 1 : 0;
  place(boy, run, GY + 4);
  walkPose(boy, t, moving, 11);
  const caught = keys(t, [
    [5.4, 0],
    [6.0, 1],
  ]);
  poseArm(boy, moving * Math.sin(t * 11) * 40 + caught * 30, -60 + caught * 20);
  poseArm(boy, -moving * Math.sin(t * 11) * 40 + caught * 30, -60 + caught * 20, 0, true);
  boy.face.set(blinkAt(t), t > 5.2 ? "fear" : "calm");
  boy.head.setAttribute(
    "transform",
    `rotate(${(
      caught * -10 +
      keys(t, [
        [7.2, 0],
        [7.7, -14],
      ])
    ).toFixed(2)},${boy.nk[0]},${boy.nk[1]})`,
  );
  chain(
    keys(t, [
      [5.9, 140],
      [6.5, 26],
    ]),
  );
  boy.P.querySelectorAll("rect").forEach((r) => r.setAttribute("opacity", t > 5.9 ? 1 : 0));
  // three of the Imam's men rise from the grass and close in
  men.forEach((m, i) => {
    const x =
      [180, 300, 720][i] +
      keys(t, [
        [4.4, 0],
        [5.6, i === 2 ? -150 : 60],
      ]);
    const rise = keys(t, [
      [3.9 + i * 0.25, 0],
      [4.6 + i * 0.25, 1],
    ]);
    place(m.r, x, GY + 40 + i * 18 + (1 - rise) * 200, 1, i < 2);
    walkPose(m.r, t, t > 4.4 && t < 5.6 ? 0.7 : 0, 7);
    poseArm(m.r, 30 + rise * 40, -50);
    upright(m.s, 30 + rise * 40, -50, -20 + rise * 10);
    poseArm(m.r, 40, -60, 0, true);
    m.r.face.set(blinkAt(t, i), "sly");
    m.r.P.setAttribute("opacity", rise.toFixed(3));
  });
  // the Imam rides up on the rise behind them
  const ix = keys(t, [
    [6.3, 1500],
    [7.6, 1020],
  ]);
  imamH.G.setAttribute("transform", `translate(${ix.toFixed(1)},${GY - 20}) scale(0.8)`);
  imamH.set(
    t,
    keys(t, [
      [7.3, 1],
      [7.8, 0.05],
    ]),
    9,
  );
  poseArm(imam, 60, -50);
  imam.face.set(blinkAt(t, 2), "sly");
  cam(t);
}
