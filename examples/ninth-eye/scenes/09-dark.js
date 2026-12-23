// @scene id=dark start=93 dur=7 bg=#000
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// Black. A heartbeat. For a moment, the eyes, very close. Then a thin grey line of dawn under the door.
el("rect", { x: 0, y: 0, width: 1920, height: 1080, fill: "#000" }, svg);
const E = grp(svg);
const EY = [
  [960, 520, 34],
  [880, 470, 20],
  [1050, 480, 22],
  [900, 590, 24],
  [1030, 600, 22],
  [960, 420, 16],
  [800, 540, 14],
  [1120, 545, 15],
];
const eyes = EY.map(([x, y, r]) => {
  const g = grp(E, { transform: `translate(${x},${y})` });
  el(
    "ellipse",
    { rx: r * 2.2, ry: r * 1.3, fill: "#ff8a2e", opacity: 0.35, filter: `url(#${FX}-glow)` },
    g,
  );
  const w = el("ellipse", { rx: r, ry: r * 0.6, fill: "#ffcf70" }, g);
  const p = el("ellipse", { rx: r * 0.2, ry: r * 0.5, fill: "#100400" }, g);
  return { g, w, p, r };
});
const dawn = el(
  "path",
  {
    d: "M640,1000 L1280,1000",
    stroke: "#9aa6c8",
    "stroke-width": 3,
    opacity: 0,
    filter: `url(#${FX}-blur3)`,
  },
  svg,
);
function render(t) {
  // they open at 2.2 and shut at 3.6, as if the dark blinked
  const o = sramp(t, 2.2, 2.6) * (1 - sramp(t, 3.4, 3.7));
  eyes.forEach((e, i) => {
    const v = clamp(o * 1.2 - i * 0.04);
    e.w.setAttribute("ry", (e.r * 0.6 * Math.max(v, 0.01)).toFixed(2));
    e.p.setAttribute("ry", (e.r * 0.5 * v).toFixed(2));
    e.g.setAttribute("opacity", v > 0.01 ? 1 : 0);
  });
  dawn.setAttribute("opacity", (sramp(t, 5.0, 6.8) * 0.8).toFixed(3));
}
