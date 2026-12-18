// scene end n 18 #0a0c16
// layers: sky stars far banners mid camp fire king boy near mist
/* eslint-disable no-unused-vars -- scene body: mk.py wraps it, and the template reads render() and INK */
// EARLY 1563: a fever on the march; the son at the tent door; Turkish fires on the far ridges; the title.
const INK = true;
const defs = svg.querySelector("defs");
defs.insertAdjacentHTML(
  "beforeend",
  `<linearGradient id="n-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#05070f"/><stop offset="0.6" stop-color="#141c34"/><stop offset="0.85" stop-color="#2a3050"/></linearGradient>`,
);
const GY = 1640;
el("rect", { x: -2000, y: -1600, width: 5600, height: 5000, fill: "url(#n-sky)" }, L.sky);
const stars = drawStars(L.stars, 120, 9, 1200);
L.stars.setAttribute("transform", "translate(-800,-300) scale(2.2,1.4)");
drawRidge(L.far, 1350, "#1a2038", 13, 220);
const far2 = el("g", { transform: "translate(-1600,0)" }, L.far);
drawRidge(far2, 1350, "#1a2038", 15, 220);
const far3 = el("g", { transform: "translate(1600,0)" }, L.far);
drawRidge(far3, 1350, "#1a2038", 17, 220);
// on the far ridges: the red banners and camp fires of the Turks, a green rebel banner on another
const flags = [];
[
  [-140, 1200, "ottoman"],
  [90, 1215, "ottoman"],
  [1060, 1205, "ottoman"],
  [1260, 1190, "ottoman"],
  [1420, 1215, "green"],
].forEach(([x, y, k]) => {
  const g = el("g", { transform: `translate(${x},${y}) scale(0.55)` }, L.banners);
  flags.push(banner(g, 420, k));
  el("circle", { cx: 60, cy: 60, r: 26, fill: "#ffb050", filter: `url(#${FX}-glowBig)` }, g);
});
el(
  "path",
  {
    d: `M-2000,${GY - 30} C0,${GY - 70} 1500,${GY - 10} 3600,${GY - 40} L3600,3000 L-2000,3000 Z`,
    fill: "#1e1c24",
    stroke: OUT,
    "stroke-width": 5,
  },
  L.mid,
);
// the camp: the royal tent, the fire, the litter
const tent = drawTent(L.camp, 760, GY - 4, 1.0, "#5a2424", "#6e3030");
const fire = drawFire(el("g", { transform: `translate(320,${GY + 120})` }, L.fire), 0.8);
el(
  "path",
  {
    d: `M300,${GY + 30} L820,${GY + 30} L820,${GY + 60} L300,${GY + 60} Z`,
    fill: "#5a3a22",
    stroke: OUT,
    "stroke-width": 4,
  },
  L.camp,
);
el(
  "path",
  {
    d: `M310,${GY + 20} L810,${GY + 20} L810,${GY + 36} L310,${GY + 36} Z`,
    fill: "#c8b8a0",
    stroke: OUT,
    "stroke-width": 3,
  },
  L.camp,
);
const king = cast(L.king, "menas", 400);
const blanket = el(
  "path",
  {
    d: `M505,${GY + 26} C530,${GY - 60} 720,${GY - 60} 800,${GY + 20} Z`,
    fill: "#5a3a6a",
    stroke: OUT,
    "stroke-width": 4,
  },
  L.king,
);
const boy = cast(L.boy, "sarsaBoyBare", 300);
const pool = lightPool(svg, L.near, 420, GY - 100, "#03040a");
const mist = makeMist(L.mist, 10, 4, [-2000, 1250, 5200, 400], "#8a96b8", 0.35);
stamp(tl, "EARLY 1563 · ON THE MARCH", 0.4, 4.6, 640, 130, 36);
stamp(tl, "SARSA DENGEL", 6.6, 9.6, 640, 130, 40);
// the title
const host = svg.parentNode;
const T = document.createElement("div");
T.style.cssText = `position:absolute;left:130px;right:190px;top:700px;text-align:center;z-index:6`;
T.innerHTML = `<div id="n-t1" style="font-family:'Playfair Display',serif;font-weight:700;font-size:118px;line-height:1.0;letter-spacing:0.04em;color:#f1e7d2;text-shadow:0 0 40px rgba(190,30,20,0.8),0 8px 0 #120a0c">FOUR BAD<br>YEARS</div>
<div id="n-t2" style="font-family:'Noto Serif Ethiopic',serif;font-weight:700;font-size:64px;color:#e0b84a;margin-top:26px">ሚናስ · አድማስ ሰገድ</div>
<div id="n-t3" style="font-family:'Playfair Display',serif;font-weight:700;font-size:34px;letter-spacing:0.14em;color:#d9c9a8;margin-top:16px">MINAS · ADMAS SAGAD I · 1559–1563</div>`;
host.appendChild(T);
const sty = document.createElement("style");
sty.textContent = `@font-face { font-family: "Noto Serif Ethiopic"; src: url("assets/fonts/noto-serif-ethiopic-700.woff2") format("woff2"); font-weight: 700; font-display: block; }`;
host.appendChild(sty);
tl.fromTo(
  "#n-t1",
  { opacity: 0, scale: 0.92 },
  { opacity: 1, scale: 1, duration: 1.0, ease: "power3.out", immediateRender: true },
  12.4,
);
tl.fromTo(
  "#n-t2",
  { opacity: 0, y: 20 },
  { opacity: 1, y: 0, duration: 0.8, ease: "power3.out", immediateRender: true },
  13.9,
);
tl.fromTo(
  "#n-t3",
  { opacity: 0, y: 20 },
  { opacity: 1, y: 0, duration: 0.8, ease: "power3.out", immediateRender: true },
  14.3,
);
const cam = camPath(world, {
  x: [
    [0, 600],
    [3.0, 560],
    [5.0, 540],
    [7.4, 760],
    [10.4, 640],
    [18, 600],
  ],
  y: [
    [0, 1350],
    [3.0, 1480],
    [5.0, 1500],
    [7.4, 1420],
    [10.4, 1020],
    [18, 680],
  ],
  s: [
    [0, 1.05],
    [3.0, 1.5],
    [5.0, 1.6],
    [7.4, 1.3],
    [10.4, 0.64],
    [18, 0.56],
  ],
});
function render(t) {
  boilTick(t);
  stars(t, 1);
  tent(t);
  mist(t * 3);
  flags.forEach((f, i) => f(t + i));
  // the fever: shallow breathing that stops; the fire sinks
  const dead = keys(t, [
    [4.8, 0],
    [5.4, 1],
  ]);
  fire(t, 1 - dead * 0.65);
  pool(
    900 -
      dead * 260 +
      keys(t, [
        [8, 0],
        [11, 2600],
      ]),
    0.9 -
      keys(t, [
        [8, 0],
        [11, 0.45],
      ]),
    420,
    GY - 100,
  );
  place(king, 820, GY + 14, 1, true, -90);
  const br = (1 - dead) * Math.sin(t * 5) * 3;
  king.body.setAttribute("transform", `translate(0,${br.toFixed(2)})`);
  poseArm(king, 6, -4);
  king.face.set(t > 5.2 ? 1 : 0.55 + 0.2 * Math.sin(t * 2), "sad");
  blanket.setAttribute("transform", `translate(0,${(br * 0.6).toFixed(2)})`);
  // the boy comes to the tent door and looks out at the hills
  const come = keys(t, [
    [5.2, 0],
    [7.0, 1],
  ]);
  place(boy, 1300 - come * 400, GY + 40);
  walkPose(boy, t, come > 0 && come < 1 ? 0.9 : 0, 6);
  poseArm(boy, 8, -14);
  boy.face.set(blinkAt(t, 1), "sad");
  boy.head.setAttribute(
    "transform",
    `rotate(${keys(t, [
      [7.6, 0],
      [8.4, -12],
    ]).toFixed(2)},${boy.nk[0]},${boy.nk[1]})`,
  );
  cam(t);
}
