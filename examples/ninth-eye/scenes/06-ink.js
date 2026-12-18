// @scene id=ink start=56 dur=12 bg=#1c100a
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// The ink moves by itself. His pen is in the air. In the empty centre the ninth eye draws itself, and opens.
el("rect", { x: -2000, y: -2000, width: 6000, height: 5000, fill: "#2a170e" }, svg);
const W = grp(svg);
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
  W,
);
const S = scrollTop(W, defs);
for (let i = 0; i < 8; i++) S.eye(i, 1);
// the lifted hand: higher, so its shadow falls further away
const handG = grp(svg);
const hand = handTop(handG, defs);
const dark = grp(svg, { style: "mix-blend-mode:multiply" });
const lg = uid("r");
const rg = el(
  "radialGradient",
  { id: lg, cx: 1500, cy: 420, r: 1500, gradientUnits: "userSpaceOnUse" },
  defs,
);
const stops = [
  ["0", "#fff0d0"],
  ["0.45", "#d8a070"],
  ["1", "#2a1420"],
].map(([o, c]) => el("stop", { offset: o, "stop-color": c }, rg));
el("rect", { x: -2000, y: -2000, width: 6000, height: 5000, fill: `url(#${lg})` }, dark);
const flash = el("rect", { x: 0, y: 0, width: 1920, height: 1080, fill: "#000", opacity: 0 }, svg);
const layers = [
  { g: W, p: 1 },
  { g: dark, p: 1 },
  { g: handG, p: 1.12 },
];
function render(t) {
  camApply(layers, {
    x: keys(
      [
        [0, 960],
        [6, 905],
        [12, 905],
      ],
      t,
    ),
    y: 540,
    z: keys(
      [
        [0, 1.25],
        [6, 1.6],
        [9, 2.0],
        [12, 2.9],
      ],
      t,
    ),
  });
  // trembling hand, lifted, pen off the paper
  const tr = (fbm(t * 9, 3) - 0.5) * 6;
  hand.setAttribute(
    "transform",
    `translate(${1130 + tr},${650 + tr * 0.6}) scale(0.78) rotate(-8)`,
  );
  hand.setAttribute("opacity", (1 - sramp(t, 7, 8)).toFixed(3));
  // ink crawls from the eight eyes toward the centre
  S.crawl(sramp(t, 1.0, 6.0));
  // the ninth eye: appears as a line, then opens; it looks left, right, then at us
  const vis = sramp(t, 4.6, 6.0),
    open = sramp(t, 6.6, 8.2);
  const look = [
    keys(
      [
        [8.2, 0],
        [8.8, -0.8],
        [9.6, 0.8],
        [10.3, 0],
      ],
      t,
    ),
    keys(
      [
        [8.2, 0],
        [10.3, 0.1],
      ],
      t,
    ),
  ];
  S.ninth(vis, open, look, open * (0.45 + 0.15 * Math.sin(t * 10)), sramp(t, 9, 10));
  // the eight painted eyes turn to look at it
  const turn = sramp(t, 8.6, 9.6);
  for (let i = 0; i < 8; i++) {
    const a = EYE8[i][2];
    S.eyeLook(i, -Math.cos(a) * turn, -Math.sin(a) * turn);
  }
  // the candle dips as it opens
  const k = 1 - 0.35 * sramp(t, 6.6, 8) + (fbm(t * 6, 5) - 0.5) * 0.12;
  stops[0].setAttribute("stop-color", mixC("#3a2030", "#fff0d0", k));
  stops[1].setAttribute("stop-color", mixC("#2a1420", "#d8a070", k));
  flash.setAttribute("opacity", sramp(t, 11.6, 12).toFixed(3));
}
