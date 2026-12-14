// @scene id=catch start=108 dur=10 bg=#1c1a20
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// The scroll in morning light: nine eyes now. The angel's face has become Haile's. It looks up at us.
el("rect", { x: -2000, y: -2000, width: 6000, height: 5000, fill: "#3a3230" }, svg);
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
        [0, "#8a6a50"],
        [1, "#3a2a22"],
      ],
      0.5,
      0.5,
      0.6,
    ),
  },
  W,
);
const S = scrollTop(W, defs);
for (let i = 0; i < 8; i++) {
  S.eye(i, 1);
  S.eyeLook(i, 0, 0);
}
S.ninth(1, 1, [0, 0], 0, 1);
const light = grp(svg, { style: "mix-blend-mode:multiply" });
el(
  "rect",
  {
    x: -2000,
    y: -2000,
    width: 6000,
    height: 5000,
    fill: rad(
      defs,
      [
        [0, "#f4f0ea"],
        [0.6, "#b8b4bc"],
        [1, "#3a3644"],
      ],
      0.3,
      0.4,
      0.9,
      false,
    ),
  },
  light,
);
const layers = [
  { g: W, p: 1 },
  { g: light, p: 0 },
];
function render(t) {
  // start on the nine eyes, travel left to the angel, push in on the face
  camApply(layers, {
    x: keys(
      [
        [0, 905],
        [1.6, 905],
        [3.6, 385],
        [10, 385],
      ],
      t,
    ),
    y: keys(
      [
        [0, 540],
        [3.6, 520],
        [10, 512],
      ],
      t,
    ),
    z: keys(
      [
        [0, 1.5],
        [1.6, 1.55],
        [3.6, 1.9],
        [10, 3.0],
      ],
      t,
    ),
  });
  // the ninth eye glances, then is still
  S.ninth(
    1,
    1,
    [
      keys(
        [
          [0, 0.5],
          [1.2, 0],
        ],
        t,
      ),
      0,
    ],
    0,
    1,
  );
  S.angel(
    sramp(t, 3.4, 6.2),
    keys(
      [
        [6.6, 0],
        [7.6, -1],
        [8.4, 0],
      ],
      t,
    ),
  );
}
