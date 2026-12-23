// @scene id=end start=118 dur=6 bg=#000
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// Title and credits on black.
el("rect", { x: 0, y: 0, width: 1920, height: 1080, fill: "#050304" }, svg);
const g = grp(svg);
const t1 = el(
  "text",
  {
    x: 960,
    y: 470,
    "text-anchor": "middle",
    "font-family": "Noto Serif Ethiopic",
    "font-weight": 700,
    "font-size": 76,
    fill: "#c9302a",
  },
  g,
);
t1.textContent = "ዘጠነኛው ዓይን";
const t2 = el(
  "text",
  {
    x: 960,
    y: 548,
    "text-anchor": "middle",
    "font-family": "EB Garamond",
    "font-weight": 400,
    "font-size": 46,
    "letter-spacing": 20,
    fill: "#e8dcc4",
  },
  g,
);
t2.textContent = "THE NINTH EYE";
const cr = [
  "An original story, after the protective scrolls of the Ethiopian highlands.",
  "Drawn in code with HyperFrames and GSAP · rough.js · perfect-freehand · flubber",
  "Voice: Kokoro · Sound: Lemo-Opuscar",
];
const crs = cr.map((s, i) => {
  const e = el(
    "text",
    {
      x: 960,
      y: 680 + i * 44,
      "text-anchor": "middle",
      "font-family": "EB Garamond",
      "font-weight": 400,
      "font-size": 28,
      fill: "#a89c88",
    },
    g,
  );
  e.textContent = s;
  return e;
});
function render(t) {
  t1.setAttribute("opacity", (sramp(t, 0.2, 1.2) * (1 - sramp(t, 5.0, 5.9))).toFixed(3));
  t2.setAttribute("opacity", (sramp(t, 0.6, 1.6) * (1 - sramp(t, 5.0, 5.9))).toFixed(3));
  crs.forEach((e, i) =>
    e.setAttribute(
      "opacity",
      (sramp(t, 1.6 + i * 0.3, 2.4 + i * 0.3) * (1 - sramp(t, 5.0, 5.9))).toFixed(3),
    ),
  );
}
