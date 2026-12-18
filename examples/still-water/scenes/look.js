// @scene id=look fx=k dur=14 bg=#05080f
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// He hauls the net and looks down. His face looks back up at him from the water, and it smiles first.
const CUT1 = 4.4,
  CUT2 = 10.6,
  CUT3 = 11.8;
const A = el("g", {}, world); // the boat, from the side
const B = el("g", {}, world); // the water, looking down
// --- A: the side view
const HZ = 840;
el(
  "rect",
  {
    x: -900,
    y: -900,
    width: 2900,
    height: HZ + 900,
    fill: grad(defs, "sky", [
      [0, "#05070e"],
      [1, "#1c2638"],
    ]),
  },
  A,
);
const waterA = drawWater(A, HZ, {
  fill: "#0e1626",
  deep: "#05080f",
  spread: 1400,
  n: 60,
  seed: 14,
});
const mA = makeMist(el("g", {}, A), 12, 3, [-600, HZ - 200, 2300, 900], "#8e9ab0", 0.45);
const BM = drawBoatMan(A, "tesfaye", 300, { front: true });
const tes = BM.man;
BM.at(-150);
// the net coming up over the side, dripping
const net = el("g", {}, A);
const netP = el("path", { d: "", fill: `url(#${FX}-hatch)`, stroke: OUT, "stroke-width": 3 }, net);
const netL = el(
  "path",
  { d: "", fill: "none", stroke: "#3a3020", "stroke-width": 2, opacity: 0.8 },
  net,
);
const DG = el("g", {}, A);
const drips = drawDrips(DG, 12, 4, -60, 60, 0, 300);
const BX = 540,
  BY = 1300;
// --- B: straight down into the water, the reflection
el("rect", { x: -900, y: -900, width: 2900, height: 3800, fill: WATER.mid }, B);
el(
  "ellipse",
  {
    cx: 760,
    cy: 640,
    rx: 120,
    ry: 110,
    fill: "#c8d2e8",
    opacity: 0.28,
    filter: `url(#${FX}-soft)`,
  },
  B,
);
const RG = el("g", {}, B);
const refl = drawFaceFront(RG, 1.7, {
  skin: "#5e4232",
  hair: "#120c10",
  beard: true,
  white: "#d8d0c0",
  iris: "#0a0608",
  glow: "#e8f6ff",
});
const veil = el(
  "rect",
  { x: -900, y: -900, width: 2900, height: 3800, fill: "#0a1222", opacity: 0.38 },
  B,
);
const surf = drawWater(B, -900, {
  ripplesOnly: true,
  spread: 3600,
  n: 70,
  seed: 9,
  ripple: "#8a9cbe",
});
// the reed edge of the boat across the top of the frame, and his hands on it
const edge = el("g", {}, B);
el(
  "path",
  {
    d: "M-600,300 C0,330 1080,330 1700,300 L1700,-900 L-600,-900 Z",
    fill: "#8c723e",
    stroke: OUT,
    "stroke-width": 6,
  },
  edge,
);
el(
  "path",
  { d: "M-600,300 C0,330 1080,330 1700,300 L1700,180 L-600,180 Z", fill: `url(#${FX}-hatch)` },
  edge,
);
[200, 260].forEach((y) =>
  el(
    "path",
    {
      d: `M-600,${y} C0,${y + 24} 1080,${y + 24} 1700,${y}`,
      stroke: "#5a4220",
      "stroke-width": 4,
      fill: "none",
    },
    edge,
  ),
);
[
  [330, 300],
  [760, 300],
].forEach(([x, y]) => {
  const hd = el("g", { transform: `translate(${x},${y})` }, edge);
  [-30, -10, 10, 30].forEach((dx) =>
    el(
      "path",
      {
        d: `M${dx},-40 C${dx - 2},0 ${dx},30 ${dx + 2},44`,
        stroke: OUT,
        "stroke-width": 24,
        "stroke-linecap": "round",
        fill: "none",
      },
      hd,
    ),
  );
  [-30, -10, 10, 30].forEach((dx) =>
    el(
      "path",
      {
        d: `M${dx},-40 C${dx - 2},0 ${dx},30 ${dx + 2},44`,
        stroke: "#6a4030",
        "stroke-width": 17,
        "stroke-linecap": "round",
        fill: "none",
      },
      hd,
    ),
  );
});
const camB = camPath(world, {
  x: [
    [CUT1, 540],
    [CUT2, 540],
    [CUT3, 540],
    [14, 540],
  ],
  y: [
    [CUT1, 860],
    [CUT2, 1060],
    [CUT3, 1070],
    [14, 1130],
  ],
  s: [
    [CUT1, 1.0],
    [CUT2, 1.22],
    [CUT3, 1.25],
    [14, 1.9],
  ],
});
function render(t) {
  boilTick(t);
  const inB = (t >= CUT1 && t < CUT2) || t >= CUT3;
  A.setAttribute("display", inB ? "none" : "inline");
  B.setAttribute("display", inB ? "inline" : "none");
  // A: hand over hand, then the lean over the side
  waterA(t, 0.8);
  mA(t * 1.4);
  BM.B.setAttribute(
    "transform",
    `translate(${BX},${(BY + Math.sin(t * 1.2) * 3).toFixed(1)}) rotate(${(
      Math.sin(t * 0.8) * 1.4 +
      keys(t, [
        [2.6, 0],
        [3.4, -3],
      ])
    ).toFixed(2)})`,
  );
  const haul = keys(t, [
    [0, 0],
    [2.6, 1],
  ]);
  const lean = keys(t, [
    [2.6, 0],
    [3.3, 1],
  ]);
  const ph = Math.sin(t * 5.5) * (1 - lean);
  poseArm(tes, 70 + ph * 30 + lean * 40, -60 + ph * 20 - lean * 30);
  poseArm(tes, 70 - ph * 30 + lean * 30, -60 - ph * 20 - lean * 20, 0, true);
  BM.paddle.setAttribute("opacity", 0);
  BM.lean(-lean * 46);
  tes.head.setAttribute(
    "transform",
    `rotate(${(-lean * 30).toFixed(2)},${tes.nk[0]},${tes.nk[1]})`,
  );
  const frozen = t >= CUT2;
  tes.face.set(frozen ? 0 : blinkAt(t, 0.3), lean > 0.4 ? "fear" : "sad");
  // the net: a sagging mesh from his two hands down into the lake, dripping
  const [ax, ay] = toWorld(tes.hand, 0, 20);
  const [bx2, by2] = toWorld(tes.handB, 0, 20);
  const wl = BY + 4;
  const nOn = 1 - lean;
  netP.setAttribute(
    "d",
    `M${ax.toFixed(1)},${ay.toFixed(1)} C${(ax - 40).toFixed(1)},${(ay + 80).toFixed(1)} ${(ax - 90).toFixed(1)},${(wl - 40).toFixed(1)} ${(ax - 120).toFixed(1)},${wl} L${(bx2 + 60).toFixed(1)},${wl} C${(bx2 + 30).toFixed(1)},${(wl - 60).toFixed(1)} ${(bx2 + 10).toFixed(1)},${(by2 + 60).toFixed(1)} ${bx2.toFixed(1)},${by2.toFixed(1)} Z`,
  );
  let ml = "";
  for (let k = 1; k < 6; k++) {
    const u = k / 6;
    ml += `M${(ax - 120 * u).toFixed(1)},${(ay + (wl - ay) * u).toFixed(1)} L${(bx2 + 60 * u).toFixed(1)},${(by2 + (wl - by2) * u).toFixed(1)} `;
  }
  netL.setAttribute("d", ml);
  net.setAttribute("opacity", nOn.toFixed(3));
  DG.setAttribute(
    "transform",
    `translate(${((ax + bx2) / 2).toFixed(1)},${Math.min(ay, by2).toFixed(1)}) scale(1,${Math.max(0.1, (wl - Math.min(ay, by2)) / 300).toFixed(3)})`,
  );
  drips(t, 1);
  // the camera: A drifts from the boat to his head as he leans; C holds his frozen face, close
  if (inB) camB(t);
  else {
    const [hx, hy] = toWorld(tes.head0, -tes.fa * 0.3, 0);
    if (t < CUT1) {
      const u = spl(t, [
        [0, 0],
        [CUT1, 1],
      ]);
      camSet(world, 520 + (hx - 520) * u, 1150 + (hy + 40 - 1150) * u, 1.45 + u * 0.6);
    } else camSet(world, hx, hy, 5.4 + (t - CUT2) * 0.4);
  }
  // B: the reflection. It fears what he fears, until it smiles first. Then the water goes still.
  const sm = keys(t, [
    [9.3, 0],
    [10.45, 1],
  ]);
  const still = keys(t, [
    [9.3, 1],
    [12, 0],
  ]);
  surf(t, 0.25 + 0.65 * still);
  RG.setAttribute(
    "transform",
    `translate(540,${1130 + Math.sin(t) * 6}) skewX(${(Math.sin(t * 1.1) * 3 * still).toFixed(2)})`,
  );
  veil.setAttribute("opacity", (0.4 - sm * 0.2).toFixed(3));
  const look = keys(t, [
    [4.4, 0],
    [6.4, 1],
  ]);
  refl.set({
    open: 1.1 - sm * 0.25,
    lookY: -look,
    pupil: 1 - sm * 0.45,
    glow: sm,
    fear: (1 - sm) * look,
    evil: sm,
    mouth: ["calm", "grin", sm],
  });
}
