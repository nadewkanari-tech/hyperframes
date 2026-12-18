// scene jesuits j 11 #4a3a2a
// layers: sky far mid graves road portu king priests near
/* eslint-disable no-unused-vars -- scene body: mk.py wraps it, and the template reads render() and INK */
// THE PORTUGUESE: the graves of da Gama's men; then the bishop and his priests sent off to Fremona.
const INK = true;
const defs = svg.querySelector("defs");
defs.insertAdjacentHTML(
  "beforeend",
  `<linearGradient id="j-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7a9ab8"/><stop offset="0.75" stop-color="#e8dcb8"/></linearGradient>`,
);
const GY = 1640;
el("rect", { x: -1300, y: -900, width: 4800, height: 3800, fill: "url(#j-sky)" }, L.sky);
drawAmbas(L.far, 1330, ["#9a9a8a", "#7a7a6a"], 31);
el(
  "path",
  {
    d: `M-1300,${GY - 30} C0,${GY - 60} 1300,${GY - 10} 3500,${GY - 40} L3500,2900 L-1300,2900 Z`,
    fill: "#7a6a42",
    stroke: OUT,
    "stroke-width": 5,
  },
  L.mid,
);
el(
  "path",
  {
    d: `M-1300,${GY + 60} C0,${GY + 30} 1300,${GY + 70} 3500,${GY + 40} L3500,2900 L-1300,2900 Z`,
    fill: `url(#${FX}-hatch)`,
    opacity: 0.6,
  },
  L.mid,
);
// the graves: mounds with wooden crosses, a helmet hung on one
for (let i = 0; i < 6; i++) {
  const x = -620 + i * 170,
    y = GY + 40 + (i % 2) * 30;
  el(
    "path",
    {
      d: `M${x - 70},${y} Q${x},${y - 50} ${x + 70},${y} Z`,
      fill: "#5a4a2a",
      stroke: OUT,
      "stroke-width": 4,
    },
    L.graves,
  );
  el(
    "path",
    {
      d: `M${x},${y - 20} L${x},${y - 190} M${x - 46},${y - 140} L${x + 46},${y - 140}`,
      stroke: "#6a4a2a",
      "stroke-width": 12,
      "stroke-linecap": "round",
    },
    L.graves,
  );
}
const helm = el("g", { transform: `translate(-110,${GY - 80})` }, L.graves);
morion({ fa: 34, fb: 40, head0: helm });
// the road to Fremona, climbing away into the hills on the right
el(
  "path",
  {
    d: `M700,${GY + 600} C900,${GY + 200} 1400,${GY} 1900,${GY - 90} C2100,${GY - 130} 2300,${GY - 150} 2500,${GY - 160}`,
    fill: "none",
    stroke: "#c8b088",
    "stroke-width": 90,
    "stroke-linecap": "round",
  },
  L.road,
);
drawTukul(L.road, 2520, GY - 150, 0.32);
drawTukul(L.road, 2640, GY - 160, 0.26);
el(
  "path",
  {
    d: `M2580,${GY - 300} L2580,${GY - 380} M2556,${GY - 356} L2604,${GY - 356}`,
    stroke: "#6a4a2a",
    "stroke-width": 8,
    "stroke-linecap": "round",
  },
  L.road,
);
// the Portuguese, helmets and matchlocks, standing by their dead
const PX = [180, 340, 500];
const portu = PX.map((x, i) => {
  const r = cast(L.portu, i % 2 ? "portu2" : "portu", 410);
  morion(r);
  const g = musket(r.hand, 260);
  return { r, g, x };
});
// Minas and a guard; the bishop and two priests
const king = cast(L.king, "menas", 440);
const guard = cast(L.king, "warrior", 420);
const gsp = spear(guard.hand, 420);
const ovi = cast(L.priests, "oviedo", 420);
jesuitCap(ovi, true);
const cross = handCross(ovi.hand, 60);
const pr = [cast(L.priests, "jesuit", 400), cast(L.priests, "jesuit", 390)];
pr.forEach((p) => jesuitCap(p));
stamp(tl, "DA GAMA'S MEN · 1541–43", 1.8, 5.2, 640, 130, 38);
stamp(tl, "BISHOP ANDRÉS DE OVIEDO", 5.9, 8.0, 640, 130, 36);
stamp(tl, "FREMONA · NEAR ADWA", 8.3, 10.6, 640, 130, 38);
const cam = camPath(world, {
  x: [
    [0, -300],
    [2.4, 0],
    [4.6, 420],
    [6.2, 900],
    [7.6, 1150],
    [9.4, 1800],
    [11, 2250],
  ],
  y: [
    [0, 1300],
    [2.4, 1320],
    [4.6, 1300],
    [6.2, 1300],
    [7.6, 1300],
    [9.4, 1280],
    [11, 1240],
  ],
  s: [
    [0, 1.2],
    [2.4, 1.15],
    [4.6, 1.05],
    [6.2, 1.0],
    [7.6, 1.0],
    [9.4, 0.95],
    [11, 1.0],
  ],
});
function render(t) {
  boilTick(t);
  portu.forEach((p, i) => {
    place(p.r, p.x, GY + 50 + i * 10, 1, true);
    const turn = keys(t, [
      [5.4, 0],
      [5.9, 1],
    ]);
    poseArm(p.r, 20, -40);
    upright(p.g, 20, -40, 12);
    p.r.head.setAttribute(
      "transform",
      `rotate(${(-6 + turn * 10).toFixed(2)},${p.r.nk[0]},${p.r.nk[1]})`,
    );
    p.r.face.set(blinkAt(t, i), t > 5.8 ? "sad" : "calm");
  });
  // Minas points the churchmen down the road
  place(king, 1000, GY + 60, 1, true);
  const point = keys(t, [
    [5.4, 0],
    [5.9, 1],
    [10, 1],
  ]);
  poseArm(king, 12 + point * 85, -20 + point * 15);
  poseArm(king, 10, -30, 0, true);
  king.face.set(blinkAt(t, 2), "sad");
  place(guard, 1160, GY + 40, 1, true);
  poseArm(guard, 24, -50);
  upright(gsp, 24, -50, -16);
  guard.face.set(blinkAt(t, 3), "calm");
  // the bishop and his priests walk off up the road, growing small
  const go = keys(t, [
    [6.2, 0],
    [11, 1],
  ]);
  [ovi, ...pr].forEach((p, i) => {
    const u = Math.max(0, go - i * 0.06);
    const x = 1240 + i * 120 + u * 1100,
      y = GY + 70 - u * 210,
      s = 1 - u * 0.6;
    place(p, x, y, s, true);
    walkPose(p, t + i, u > 0 && u < 1 ? 0.8 : 0, 5.5);
    p.face.set(blinkAt(t, i + 4), "sad");
  });
  poseArm(ovi, 60, -70);
  upright(cross, 60, -70, 0);
  cam(t);
}
