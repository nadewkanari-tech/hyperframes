// @scene id=end start=110 dur=10 bg=#1a1a3a
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// Dusk at Lake Hayq. The crowned Yekuno Amlak, older now, stands on the shore and looks out; the camera pulls away
// until he is a small figure against the water. Then the end card: the sources and the credits.
const L = LIGHTS.dusk;
const W = 1200;
const [lSky, lSun, lFar, lWater, lAct, lFront] = stage(svg, [0.05, 0.08, 0.3, 0.6, 1, 1.3]);
sky(lSky.g, defs, "dusk", { y0: -300, y1: W });
cloudBank(lSky.g, defs, 6, -900, 2000, 640, 8, "#e88a6a", 0.5, 0.8);
sunDisc(lSun.g, defs, 760, W - 10, 70, "#fff0c8", "#ff9a5a");
hillBand(lFar.g, defs, 9, -1500, 2600, W - 10, 70, "#3a2a4a", L, 0.3, "#c87a5a");
el(
  "rect",
  {
    x: -1500,
    y: W,
    width: 5000,
    height: 3000,
    fill: lin(
      defs,
      [
        [0, "#f0a070"],
        [0.08, "#8a5a7a"],
        [0.4, "#3a2a52"],
        [1, "#1a1430"],
      ],
      0,
      0,
      0,
      1,
    ),
  },
  lWater.g,
);
el(
  "ellipse",
  {
    cx: 760,
    cy: W + 300,
    rx: 90,
    ry: 320,
    fill: "#ffc890",
    opacity: 0.45,
    filter: `url(#${FX}-blur8)`,
  },
  lWater.g,
);
const R = rng(3);
const shim = Array.from({ length: 50 }, () => ({
  x: -600 + R() * 2400,
  y: W + 10 + Math.pow(R(), 1.6) * 800,
  w: 20 + R() * 80,
  ph: R() * 6,
  e: el(
    "path",
    { stroke: "#ffd8a8", "stroke-width": 2.4, "stroke-linecap": "round", fill: "none" },
    lWater.g,
  ),
}));
// the shore and the king
const sh = tone("#4a3a3a", L);
const sD =
  "M-1500,1640 C-200,1600 500,1620 1200,1660 C1800,1690 2400,1700 3000,1700 V3200 H-1500 Z";
shape(
  lAct.g,
  sD,
  lin(
    defs,
    [
      [0, sh[0]],
      [1, mixHex(sh[1], "#000", 0.5)],
    ],
    0,
    0,
    0,
    1,
  ),
  { w: 3 },
);
grassTufts(lAct.g, 2, -1000, 2400, 1650, 80, "#1e161a", 30, 2.4);
const yek = person(
  lAct.g,
  defs,
  L,
  { ...COSTUMES.yek, crown: "yek", beardC: "#5a5450" },
  { sheath: true },
);
const reeds = grp(lFront.g);
for (let i = 0; i < 9; i++)
  line(reeds, `M${-200 + i * 70},2200 q10,-200 ${20 + i * 3},-${360 + (i % 3) * 90}`, "#120c10", 7);
// the end card
const card = grp(svg);
el("rect", { x: 0, y: 0, width: 1080, height: 1920, fill: "#0e0a0c" }, card);
const cl = [
  ["Yekuno Amlak", 520, 92, { weight: 700, fill: "#f6d27a" }],
  ["ይኩኖ አምላክ", 610, 64, { font: '"Noto Serif Ethiopic", serif', weight: 700, fill: "#e8c060" }],
  ["reigned 1270–1285 · origins unknown", 690, 40, { fill: "#e8dcc4" }],
  ["Sources", 860, 46, { weight: 700, fill: "#f6d27a" }],
  ["Taddesse Tamrat, Church and State in Ethiopia, 1270–1527 (1972)", 930, 31, { fill: "#e8dcc4" }],
  [
    "G. W. B. Huntingford, The Glorious Victories of Amda Seyon (1965)",
    980,
    31,
    { fill: "#e8dcc4" },
  ],
  ["Harold G. Marcus, A History of Ethiopia (1994)", 1030, 31, { fill: "#e8dcc4" }],
  ["Schooling, prison and escape follow later traditions.", 1130, 31, { fill: "#c8bca8" }],
  [
    "The descent from Aksum and Solomon is a dynastic claim, not history.",
    1176,
    31,
    { fill: "#c8bca8" },
  ],
  ["Narration: Kokoro TTS · Music and sound made for this film", 1300, 30, { fill: "#a89c88" }],
  [
    "Animated in code with HyperFrames, GSAP, rough.js, perfect-freehand and flubber",
    1346,
    28,
    { fill: "#a89c88" },
  ],
].map(([s, y, z, o]) =>
  textLine(card, defs, s, 540, y, z, { ...o, w: Math.min(980, s.length * z * 0.5) }),
);
const gr = grade(svg, defs, "#fff0e6", 0.55);
const layers = [lSky, lSun, lFar, lWater, lAct, lFront];
function render(t) {
  camApply(
    layers,
    camKeys(
      [
        [0, 520, 1380, 1.55],
        [4.6, 540, 1280, 0.95],
      ],
      t,
    ),
  );
  shim.forEach((s) => {
    const x = s.x + Math.sin(t * 0.8 + s.ph) * 20,
      w = s.w * (0.6 + 0.4 * Math.sin(t * 2 + s.ph));
    s.e.setAttribute("d", `M${x.toFixed(1)},${s.y.toFixed(1)} h${w.toFixed(1)}`);
    s.e.setAttribute("opacity", (0.25 + 0.35 * Math.sin(t * 1.6 + s.ph * 2) ** 2).toFixed(3));
  });
  yek.set(
    mergeP(POSE.stand(t, 0.6), {
      x: 470,
      y: 1660,
      s: 1.05,
      t,
      wind: 0.5,
      look: 0.0,
      lookUp: 0.1,
      blink: t > 2.2 && t < 2.32 ? 1 : 0,
    }),
  );
  const kc = sramp(t, 4.4, 5.0);
  card.setAttribute("opacity", kc.toFixed(3));
  cl.forEach((c, i) => c.reveal(sramp(t, 4.8 + i * 0.12, 5.6 + i * 0.12)));
}
