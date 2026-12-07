// scene exchange x 10 #3a2a20
// layers: sky far mid river left right boys near
/* eslint-disable no-unused-vars -- scene body: mk.py wraps it, and the template reads render() and INK */
// 1544: two mothers, two sons, one dry riverbed. Minas walks home; Muhammad walks back to the Imam's side.
const INK = true;
const defs = svg.querySelector("defs");
defs.insertAdjacentHTML(
  "beforeend",
  `<linearGradient id="x-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6a8aa8"/><stop offset="0.7" stop-color="#e8d8b0"/></linearGradient>`,
);
const GY = 1620;
el("rect", { x: -1200, y: -900, width: 4400, height: 3600, fill: "url(#x-sky)" }, L.sky);
drawAmbas(L.far, 1360, ["#9a8a7a", "#7a6a5a"], 14);
el(
  "path",
  {
    d: `M-1200,${GY - 40} C-400,${GY - 80} 300,${GY - 20} 540,${GY} C780,${GY - 20} 1500,${GY - 80} 2300,${GY - 40} L2300,2900 L-1200,2900 Z`,
    fill: "#8a6a42",
    stroke: OUT,
    "stroke-width": 5,
  },
  L.mid,
);
el(
  "path",
  {
    d: `M-1200,${GY + 60} C0,${GY + 30} 1100,${GY + 70} 2300,${GY + 40} L2300,2900 L-1200,2900 Z`,
    fill: `url(#${FX}-hatch)`,
    opacity: 0.6,
  },
  L.mid,
);
// the dry riverbed: pale stones down the middle
const RR = rng(4);
for (let i = 0; i < 40; i++) {
  const x = 400 + RR() * 280,
    y = GY + RR() * 500;
  el(
    "ellipse",
    {
      cx: x + (y - GY) * 0.2,
      cy: y,
      rx: 18 + RR() * 22,
      ry: 9 + RR() * 8,
      fill: "#c8b898",
      stroke: OUT,
      "stroke-width": 3,
    },
    L.river,
  );
}
// the Ethiopian side (left) and the Imam's side (right)
const sebla = cast(L.left, "sebla", 400);
const ethG = [cast(L.left, "warrior", 420), cast(L.left, "warrior2", 410)];
ethG.forEach((g) => (g.sp = spear(g.hand, 400)));
const fl1 = el("g", {}, L.left);
const flagE = banner(fl1, 520, "eth");
const del = cast(L.right, "delwambara", 400);
const adG = [cast(L.right, "harari", 420), cast(L.right, "harari", 410)];
adG.forEach((g) => (g.sp = spear(g.hand, 400)));
const minas = cast(L.boys, "minasYemen", 330);
const muh = cast(L.boys, "muhammad", 290);
stamp(tl, "1544 · THE EXCHANGE", 0.4, 5.6, 640, 130, 38);
stamp(tl, "SABLA WANGEL", 6.3, 9.6, 640, 130, 32);
stamp(tl, "DEL WAMBARA", 6.6, 9.6, 720, 560, 32);
const cam = camPath(world, {
  x: [
    [0, 540],
    [3.0, 540],
    [5.6, 545],
    [7.6, 540],
    [10, 540],
  ],
  y: [
    [0, 1250],
    [3.0, 1330],
    [5.6, 1350],
    [7.6, 1290],
    [10, 1280],
  ],
  s: [
    [0, 1.0],
    [3.0, 1.3],
    [5.6, 1.5],
    [7.6, 1.08],
    [10, 1.12],
  ],
});
function render(t) {
  boilTick(t);
  // the mothers and their guards wait on the two banks
  place(sebla, 110, GY + 30, 1, true);
  place(del, 970, GY + 30);
  ethG.forEach((g, i) => {
    place(g, -90 - i * 150, GY + 10 - i * 20, 1, true);
    poseArm(g, 24, -50);
    upright(g.sp, 24, -50, -16);
    g.face.set(blinkAt(t, i), "calm");
  });
  adG.forEach((g, i) => {
    place(g, 1170 + i * 150, GY + 10 - i * 20);
    poseArm(g, 24, -50);
    upright(g.sp, 24, -50, -16);
    g.face.set(blinkAt(t, i + 2), "calm");
  });
  fl1.setAttribute("transform", `translate(-20,${GY - 20})`);
  // the two boys cross in the riverbed, look at each other, and walk on
  const u = keys(t, [
    [0.8, 0],
    [3.4, 0.5],
    [4.6, 0.5],
    [7.2, 1],
  ]);
  const mx = 880 - u * 640,
    hx = 200 + u * 640;
  const w1 = t > 0.8 && t < 7.2 && !(t > 3.4 && t < 4.6) ? 1 : 0;
  place(minas, mx, GY + 60);
  walkPose(minas, t, w1, 6.5);
  place(muh, hx, GY + 90, 1, true);
  walkPose(muh, t + 0.5, w1, 6.5);
  const look = keys(t, [
    [3.3, 0],
    [3.7, 1],
    [4.4, 1],
    [4.8, 0],
  ]);
  minas.head.setAttribute(
    "transform",
    `rotate(${(look * 8).toFixed(2)},${minas.nk[0]},${minas.nk[1]})`,
  );
  minas.face.set(blinkAt(t), look > 0.5 ? "sad" : "calm");
  muh.face.set(blinkAt(t, 1), look > 0.5 ? "sad" : "calm");
  [minas, muh].forEach((b) => {
    poseArm(b, 8 + w1 * Math.sin(t * 6.5) * 14, -14);
    poseArm(b, 8 - w1 * Math.sin(t * 6.5) * 14, -14, 0, true);
  });
  // the mothers open their arms as their sons reach them
  const hug = keys(t, [
    [6.4, 0],
    [7.4, 1],
  ]);
  [sebla, del].forEach((m, i) => {
    poseArm(m, 14 + hug * 90, -20 - hug * 40);
    poseArm(m, 10 + hug * 80, -20 - hug * 40, 0, true);
    m.face.set(blinkAt(t, 3 + i), hug > 0.3 ? "happy" : "sad");
  });
  cam(t);
}
