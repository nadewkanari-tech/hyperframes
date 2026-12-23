// @scene id=title start=0 dur=7 bg=#000
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// Black. A single eye is painted in ink, opens, looks at us; the title; it shuts.
el("rect", { x: 0, y: 0, width: 1920, height: 1080, fill: "#050304" }, svg);
const W = grp(svg);
// a rough.js ink halo, hatched in red
const rc = ROUGH.svg(svg);
const halo = rc.circle(960, 430, 330, {
  seed: 7,
  roughness: 2.2,
  stroke: "#7a1a14",
  strokeWidth: 2.2,
  fill: "#5a120e",
  fillStyle: "hachure",
  hachureGap: 9,
  hachureAngle: -40,
  fillWeight: 1.4,
});
W.appendChild(halo);
const ring = rc.circle(960, 430, 360, {
  seed: 8,
  roughness: 1.6,
  stroke: "#a8261e",
  strokeWidth: 3,
});
W.appendChild(ring);
const E = grp(W);
const pts = samplePath(eyeShape(960, 430, 120, 56), 90, E);
const white = el("path", { d: eyeShape(960, 430, 116, 54), fill: "#efe2c6", opacity: 0 }, E);
const cl = uid("c");
const clp = el("path", { d: eyeShape(960, 430, 116, 1) }, el("clipPath", { id: cl }, defs));
const inner = grp(E, { "clip-path": `url(#${cl})` });
el("rect", { x: 820, y: 360, width: 280, height: 140, fill: "#efe2c6" }, inner);
const iris = el("circle", { cx: 960, cy: 430, r: 40, fill: "#6e1008" }, inner);
const pupil = el("ellipse", { cx: 960, cy: 430, rx: 9, ry: 30, fill: "#050202" }, inner);
const glint = el("circle", { cx: 972, cy: 416, r: 6, fill: "#fff", opacity: 0.85 }, inner);
const outline = el("path", { fill: "#0c0605" }, E);
const lidLine = el(
  "path",
  { fill: "none", stroke: "#0c0605", "stroke-width": 8, "stroke-linecap": "round" },
  E,
);
const glow = el(
  "ellipse",
  { cx: 960, cy: 430, rx: 200, ry: 110, fill: "#c0200f", opacity: 0, filter: `url(#${FX}-glow2)` },
  W,
);
W.insertBefore(glow, E);
const t1 = el(
  "text",
  {
    x: 960,
    y: 720,
    "text-anchor": "middle",
    "font-family": "Noto Serif Ethiopic",
    "font-weight": 700,
    "font-size": 84,
    fill: "#c9302a",
    opacity: 0,
  },
  svg,
);
t1.textContent = "ዘጠነኛው ዓይን";
const t2 = el(
  "text",
  {
    x: 960,
    y: 800,
    "text-anchor": "middle",
    "font-family": "EB Garamond",
    "font-weight": 400,
    "font-size": 50,
    "letter-spacing": 22,
    fill: "#e8dcc4",
    opacity: 0,
  },
  svg,
);
t2.textContent = "THE NINTH EYE";
const interp = FLUBBER.interpolate(eyeShape(960, 430, 116, 1), eyeShape(960, 430, 116, 54), {
  maxSegmentLength: 4,
});
function render(t) {
  const draw = sramp(t, 0.4, 2.3);
  const n = Math.max(2, Math.floor(pts.length * draw));
  outline.setAttribute(
    "d",
    t > 0.4
      ? pfPath(pts.slice(0, n), {
          size: 9,
          thinning: 0.5,
          start: { taper: 20 },
          end: { taper: draw < 1 ? 0 : 10 },
        })
      : "",
  );
  halo.setAttribute("opacity", (sramp(t, 0.2, 1.6) * 0.55 * (1 - sramp(t, 6.2, 6.9))).toFixed(3));
  ring.setAttribute("opacity", (sramp(t, 1.0, 2.0) * (1 - sramp(t, 6.2, 6.9))).toFixed(3));
  // open 2.6–3.4, shut 6.0–6.25
  const open = sramp(t, 2.6, 3.5) * (1 - sramp(t, 6.0, 6.25));
  const d = interp(open);
  clp.setAttribute("d", d);
  white.setAttribute("opacity", 0);
  lidLine.setAttribute("d", d);
  lidLine.setAttribute("opacity", open > 0.02 ? 1 : 0);
  const look = keys(
    [
      [3.5, 0],
      [4.1, -0.45],
      [4.8, 0.4],
      [5.4, 0],
    ],
    t,
  );
  iris.setAttribute("cx", 960 + look * 50);
  pupil.setAttribute("cx", 960 + look * 50);
  glint.setAttribute("cx", 972 + look * 50);
  pupil.setAttribute("rx", (9 + sramp(t, 5.3, 5.9) * 7).toFixed(2));
  glow.setAttribute("opacity", (open * 0.35 * (0.8 + 0.2 * Math.sin(t * 9))).toFixed(3));
  t1.setAttribute("opacity", (sramp(t, 3.6, 4.4) * (1 - sramp(t, 6.2, 6.8))).toFixed(3));
  t2.setAttribute("opacity", (sramp(t, 4.2, 5.0) * (1 - sramp(t, 6.2, 6.8))).toFixed(3));
  E.setAttribute("opacity", (1 - sramp(t, 6.3, 6.9)).toFixed(3));
}
