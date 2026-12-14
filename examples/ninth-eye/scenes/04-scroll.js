// @scene id=scroll start=32 dur=15 bg=#1c100a
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// From above: he paints the eight eyes, one for each watch of the night, numbering them ፩–፰.
// The centre stays empty. The camera pulls back to the whole scroll, then sinks into the empty centre.
el("rect", { x: -2000, y: -2000, width: 6000, height: 5000, fill: "#2a170e" }, svg);
const W = grp(svg);
const table = grp(W);
el(
  "ellipse",
  {
    cx: 960,
    cy: 560,
    rx: 1100,
    ry: 640,
    fill: rad(
      defs,
      [
        [0, "#7a4c2c"],
        [1, "#3a2010"],
      ],
      0.5,
      0.5,
      0.6,
    ),
  },
  table,
);
for (let i = 0; i < 40; i++)
  line(
    table,
    `M${-200 + i * 60},-200 C${-160 + i * 60},400 ${-260 + i * 60},800 ${-200 + i * 60},1400`,
    "#2e180c",
    2,
    { opacity: 0.35 },
  );
const S = scrollTop(W, defs);
S.text(1);
// ink horn and the candle base in the corner of the frame
shape(
  W,
  "M1760,860 C1730,860 1722,820 1740,800 L1780,800 C1798,820 1790,860 1760,860 Z",
  "#2a1a12",
  { w: 2 },
);
const hand = handTop(W, defs);
// warm candle light from the right
const dark = grp(svg, { style: "mix-blend-mode:multiply" });
const lg = uid("r");
const rg = el(
  "radialGradient",
  { id: lg, cx: 1500, cy: 420, r: 1500, gradientUnits: "userSpaceOnUse" },
  defs,
);
[
  ["0", "#fff0d0"],
  ["0.45", "#d8a070"],
  ["1", "#2a1420"],
].forEach(([o, c]) => el("stop", { offset: o, "stop-color": c }, rg));
el("rect", { x: -2000, y: -2000, width: 6000, height: 5000, fill: `url(#${lg})` }, dark);
const layers = [
  { g: W, p: 1 },
  { g: dark, p: 1 },
];
const T0 = 0.5,
  STEP = 1.05;
function render(t) {
  // eight eyes, each painted over ~0.95 s, the pen following the outline
  let pen = null;
  for (let i = 0; i < 8; i++) {
    const p = clamp((t - (T0 + i * STEP)) / 0.95);
    S.eye(i, p);
    if (p > 0 && p < 1) {
      const e = S.eyes[i];
      if (p < 0.55) pen = e.pts[Math.min(e.pts.length - 1, Math.floor((e.pts.length * p) / 0.55))];
      else pen = [e.x + Math.sin(p * 40) * 10, e.y + Math.cos(p * 33) * 5];
    }
  }
  const tEnd = T0 + 8 * STEP;
  if (!pen) {
    const i = clamp(Math.floor((t - T0) / STEP), 0, 7);
    pen = t < T0 ? [EYE8[0][0], EYE8[0][1] - 30] : [S.eyes[i].x + 20, S.eyes[i].y - 10];
  }
  // after the eighth eye the hand lifts and leaves
  const leave = sramp(t, tEnd, tEnd + 1.6);
  const lift = Math.max(leave, (t - T0) % STEP > 0.95 ? 0.4 : 0);
  hand.setAttribute(
    "transform",
    `translate(${(pen[0] + leave * 700).toFixed(1)},${(pen[1] + leave * 500 - lift * 10).toFixed(1)}) scale(${(0.7 + lift * 0.04).toFixed(3)})`,
  );
  // camera: close on the star panel, pull back to the whole scroll, then sink into the empty centre
  const c = {
    x: keys(
      [
        [0, 905],
        [9.6, 905],
        [11.6, 960],
        [12.2, 960],
        [15, 905],
      ],
      t,
    ),
    y: keys(
      [
        [0, 540],
        [9.6, 540],
        [11.6, 540],
        [15, 540],
      ],
      t,
    ),
    z: keys(
      [
        [0, 1.55],
        [8.6, 1.45],
        [11.4, 1.0],
        [12.2, 1.0],
        [15, 2.7],
      ],
      t,
    ),
  };
  camApply(layers, c);
  rg.setAttribute("r", (1500 * (0.95 + fbm(t * 5, 2) * 0.1)).toFixed(1));
}
