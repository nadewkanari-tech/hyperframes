// @scene id=jerusalem start=22.8 dur=3.2 plate=s04_jeru_dusk
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// Jerusalem at dusk. Swallows over the walls, smoke from the houses, a glint on the Temple; the name writes itself.
const smokeG = grp(svg);
const smoke = particles(smokeG, 3, 16, [200, 760, 700, 300], {
  r: 18,
  col: "#e8d0c0",
  vy: -24,
  wob: 18,
});
smoke.g.setAttribute("filter", `url(#${FX}-blur8)`);
const glintG = grp(svg, { style: "mix-blend-mode:screen" });
const glint = el("path", { fill: "#fff4d0" }, glintG);
const halo = el(
  "circle",
  { r: 60, fill: "#ffd890", opacity: 0.5, filter: `url(#${FX}-glow2)` },
  glintG,
);
const birds = grp(svg);
const B = [];
for (let i = 0; i < 12; i++) {
  B.push({
    e: el(
      "path",
      { fill: "none", stroke: "#2a1a28", "stroke-width": 2.6, "stroke-linecap": "round" },
      birds,
    ),
    cx: 300 + (i % 4) * 140,
    cy: 420 + Math.floor(i / 4) * 70,
    r: 80 + (i % 3) * 40,
    ph: i * 1.3,
  });
}
const name = textLine(svg, defs, "Jerusalem", 540, 300, 76, {
  fill: "#f6d27a",
  weight: 700,
  stroke: "#2a1410",
  sw: 6,
  w: 440,
  ls: 6,
});
function render(t) {
  const [gx, gy] = anchorAt(TRACK, "temple", t);
  const k = sramp(t, 0.8, 1.4) * (1 - sramp(t, 2.0, 2.8));
  glint.setAttribute("d", starD(gx - 14, gy - 120, 26 * (0.4 + k), 0.18, 4));
  glint.setAttribute("opacity", k.toFixed(3));
  halo.setAttribute("cx", gx - 14);
  halo.setAttribute("cy", gy - 120);
  halo.setAttribute("opacity", (k * 0.6).toFixed(3));
  B.forEach((b) => {
    const a = t * 1.6 + b.ph,
      x = b.cx + Math.cos(a) * b.r,
      y = b.cy + Math.sin(a * 1.3) * b.r * 0.35,
      w = Math.sin(t * 10 + b.ph) * 6;
    b.e.setAttribute(
      "d",
      `M${x - 10},${y - w} Q${x - 4},${y - 3} ${x},${y} Q${x + 4},${y - 3} ${x + 10},${y - w}`,
    );
  });
  smoke.set(t, 0.3);
  name.reveal(sramp(t, 0.3, 1.6));
  name.g.setAttribute("opacity", (1 - sramp(t, 2.7, 3.2)).toFixed(3));
}
