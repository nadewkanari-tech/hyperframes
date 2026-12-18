// @scene id=title start=0 dur=4.6 bg=#0a0c18
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// Dawn over the highlands. The sun comes up behind the ambas while the title is written in gold; the camera tilts down.
const L = LIGHTS.dawn;
const [lSky, lSun, lFar, lMid, lNear, lFront] = stage(svg, [0.05, 0.1, 0.25, 0.5, 0.8, 1.25]);
sky(lSky.g, defs, "dawn", { y0: 100, y1: 1150 });
cloudBank(lSky.g, defs, 3, -900, 2000, 420, 9, "#ff9a8a", 0.45, 0.8);
cloudBank(lSky.g, defs, 8, -900, 2000, 640, 7, "#ffc890", 0.5, 0.6);
const sun = sunDisc(lSun.g, defs, 640, 980, 64, "#fff6d8", "#ffb070");
ambas(lFar.g, defs, 11, -900, 2100, 1060, 220, "#6a5a90", "#f0b090", 0.15, L);
fogBand(lFar.g, 1070, 110, "#ffc8a0", 0.5);
ambas(lFar.g, defs, 17, -900, 2100, 1150, 300, "#5a4a80", "#d88a88", 0.35, L);
fogBand(lFar.g, 1160, 120, "#f0a890", 0.4);
ambas(lMid.g, defs, 23, -800, 2000, 1260, 360, "#3a2e5a", "#a86a7a", 0.6, L);
fogBand(lMid.g, 1270, 140, "#c88090", 0.3);
hillBand(lNear.g, defs, 7, -900, 2100, 1420, 90, "#4a3a3a", L, 0.8, "#c88a6a");
const R = rng(9);
for (let i = 0; i < 9; i++)
  acacia(
    lNear.g,
    defs,
    -300 + i * 220 + R() * 80,
    1400 + R() * 40,
    0.7 + R() * 0.3,
    L,
    "#3e5a30",
    i,
  );
hillBand(
  lFront.g,
  defs,
  13,
  -900,
  2100,
  1700,
  50,
  "#2a1e22",
  { ...L, key: [0.5, 0.42, 0.45] },
  1,
  "#6a4a40",
);
for (let i = 0; i < 5; i++)
  acacia(
    lFront.g,
    defs,
    -200 + i * 420 + R() * 60,
    1700,
    1.3 + R() * 0.4,
    { ...L, key: [0.42, 0.36, 0.4], amb: [0.3, 0.26, 0.32] },
    "#2a3a24",
    40 + i,
  );
grassTufts(lFront.g, 4, -600, 1700, 1720, 160, "#1e1a1c", 40, 2.4);
// birds: a loose flock crossing the sky
const birds = grp(lMid.g);
const flock = Array.from({ length: 9 }, (_, i) => ({
  x: -200 - i * 50 - R() * 60,
  y: 640 + (i % 3) * 30 + R() * 40,
  ph: R() * 6,
  e: el(
    "path",
    { fill: "none", stroke: "#2a1e28", "stroke-width": 3.2, "stroke-linecap": "round" },
    birds,
  ),
}));
const ttl = grp(svg);
const geez = textLine(ttl, defs, "ይኩኖ አምላክ", 540, 640, 150, {
  font: '"Noto Serif Ethiopic", serif',
  weight: 700,
  fill: "#f6d27a",
  stroke: "#3a1e10",
  sw: 6,
  w: 760,
});
const en = textLine(ttl, defs, "YEKUNO AMLAK", 540, 760, 78, {
  font: '"EB Garamond", serif',
  weight: 700,
  fill: "#fff0d0",
  stroke: "#2a1410",
  sw: 4,
  ls: 10,
  w: 760,
});
const sub = textLine(ttl, defs, "the rise of a king · 1270", 540, 836, 46, {
  fill: "#ffe8c8",
  stroke: "#2a1410",
  sw: 3,
  w: 560,
});
const layers = [lSky, lSun, lFar, lMid, lNear, lFront];
function render(t) {
  camApply(
    layers,
    camKeys(
      [
        [0, 540, 520, 1.05],
        [2.4, 540, 660, 1.08],
        [4.6, 540, 980, 1.18],
      ],
      t,
    ),
  );
  sun.setAttribute("transform", `translate(0,${(-sramp(t, 0, 4.6) * 160).toFixed(1)})`);
  flock.forEach((b, i) => {
    const x = b.x + t * 210,
      y = b.y - t * 18 + Math.sin(t * 1.3 + i) * 8,
      w = Math.sin(t * 9 + b.ph) * 9;
    b.e.setAttribute(
      "d",
      `M${x - 16},${y - w} Q${x - 8},${y - 6} ${x},${y} Q${x + 8},${y - 6} ${x + 16},${y - w}`,
    );
  });
  geez.reveal(sramp(t, 0.3, 1.5));
  en.reveal(sramp(t, 1.0, 2.0));
  sub.reveal(sramp(t, 1.6, 2.4));
  ttl.setAttribute("opacity", (1 - sramp(t, 3.4, 4.3)).toFixed(3));
  ttl.setAttribute("transform", `translate(0,${(-sramp(t, 3.2, 4.4) * 60).toFixed(1)})`);
}
