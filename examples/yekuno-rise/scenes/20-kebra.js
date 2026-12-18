// @scene id=kebra start=92.4 dur=5 bg=#120a08
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// The book that told the story: the Kebra Nagast, written about forty years after Yekuno Amlak's death. A closed, tooled cover in candlelight.
const L = LIGHTS.torch;
const [lW, lB, lFx] = stage(svg, [0.7, 1, 1.15]);
el("rect", { x: -1400, y: -1400, width: 4000, height: 4400, fill: tone("#4a3226", L)[1] }, lW.g);
texture(lW.g, "M-1400,-1400 H2600 V3000 H-1400 Z", "mottle", 0.7);
const wood = tone("#6a3a22", L);
shape(
  lB.g,
  "M-600,1200 H1700 V3000 H-600 Z",
  lin(
    defs,
    [
      [0, wood[0]],
      [1, mixHex(wood[1], "#000", 0.4)],
    ],
    0,
    0,
    0,
    1,
  ),
  { w: 3 },
);
line(lB.g, "M-600,1300 H1700 M-600,1460 H1700 M-600,1640 H1700", mixHex(wood[1], "#000", 0.3), 3, {
  opacity: 0.5,
});
bookClosed(
  lB.g,
  defs,
  { ...L, key: L.key.map((v) => v * 1.2), amb: L.amb.map((v) => v * 1.8) },
  540,
  980,
  1.45,
);
const ttl = grp(lB.g);
const g1 = textLine(ttl, defs, "ክብረ ነገሥት", 528, 760, 80, {
  font: '"Noto Serif Ethiopic", serif',
  weight: 700,
  fill: "#f2d27a",
  stroke: "#3a1408",
  sw: 3,
  w: 420,
});
const g2 = textLine(ttl, defs, "KEBRA NAGAST", 528, 1290, 66, {
  weight: 700,
  fill: "#f2d27a",
  stroke: "#3a1408",
  sw: 3,
  ls: 6,
  w: 520,
});
const g3 = textLine(ttl, defs, "“the Glory of the Kings”", 528, 1360, 44, {
  fill: "#f6e6c0",
  w: 480,
});
const tag = grp(svg);
el(
  "rect",
  { x: 250, y: 300, width: 580, height: 120, rx: 10, fill: "#1a0e0a", opacity: 0.75 },
  tag,
);
const d1 = textLine(tag, defs, "written c. 1320", 540, 376, 62, {
  weight: 700,
  fill: "#f6e2b0",
  w: 460,
});
const d2 = grp(svg);
el("rect", { x: 170, y: 440, width: 740, height: 84, rx: 10, fill: "#1a0e0a", opacity: 0.75 }, d2);
const d2t = textLine(d2, defs, "Yekuno Amlak died in 1285", 540, 498, 46, {
  fill: "#f0dcb0",
  w: 600,
});
const c1 = candle(lFx.g, defs, 120, 1500, 1.8, 3),
  c2 = candle(lFx.g, defs, 980, 1540, 1.8, 6);
const motes = particles(lFx.g, 7, 30, [100, 300, 900, 1300], {
  r: 2,
  col: "#ffd090",
  vy: -8,
  glow: true,
  flicker: true,
});
const lr = lightRig(svg, defs, "#2a1610");
const gr = grade(svg, defs, "#fff0e0", 0.7);
const layers = [lW, lB, lFx];
function render(t) {
  camApply(
    layers,
    camKeys(
      [
        [0, 540, 1080, 0.82],
        [5, 540, 1020, 0.98],
      ],
      t,
    ),
  );
  g1.reveal(sramp(t, 0.2, 1.1));
  g2.reveal(sramp(t, 0.6, 1.5));
  g3.reveal(sramp(t, 1.0, 1.8));
  d1.reveal(sramp(t, 1.5, 2.3));
  tag.setAttribute("opacity", sramp(t, 1.3, 1.6).toFixed(3));
  d2t.reveal(sramp(t, 2.6, 3.5));
  d2.setAttribute("opacity", sramp(t, 2.4, 2.7).toFixed(3));
  c1.set(t);
  c2.set(t + 1);
  motes.set(t, 0.6);
  const f = 0.85 + fbm(t * 5, 2) * 0.2;
  lr.set(540, 960, 1700, f, ["#fffaf0", "#f8d8a8", "#9a6a50", "#3a2218"], 0.35, "#ffa040");
}
