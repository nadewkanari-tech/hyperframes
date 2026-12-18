// @scene id=caravan start=17 dur=5.8 plate=s03_dunes_sunset
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// Makeda's caravan crosses the crest of a dune at sunset, in silhouette: loaded camels, the queen under a parasol,
// Tamrin leading on foot.
const L = LIGHTS.sil;
const sunG = grp(svg, { style: "mix-blend-mode:screen" });
const sg = rad(
  defs,
  [
    [0, "#fff6d8", 1],
    [0.12, "#ffe0a0", 0.9],
    [0.4, "#ffb070", 0.35],
    [1, "#ff8050", 0],
  ],
  0.5,
  0.5,
  0.5,
);
const sun = el("circle", { r: 420, fill: sg }, sunG);
const rip = ripples(svg, 17, 70, "#7a3428", "#ffc8a0", { op: 0.28, shade: "#5a1830" });
const act = grp(svg);
const C = [
  { k: "camel", load: true, u: 0 },
  { k: "camel", rider: true, crown: true, u: 1.7 },
  { k: "camel", load: true, u: 3.4 },
  { k: "walker", u: 4.9 },
].map((c) => ({
  ...c,
  a:
    c.k === "camel"
      ? camel(act, defs, L, "#24161c", { load: c.load, rider: c.rider, crown: c.crown })
      : person(act, defs, L, "tamrin", { near: "staff", lite: true }),
}));
const parasol = el("path", { fill: "#24161c" }, act);
const sand = particles(svg, 12, 60, [-100, 400, 1300, 900], {
  r: 1.8,
  col: "#ffd8a0",
  vx: 90,
  vy: 4,
  wob: 6,
});
function render(t) {
  const sx = 860;
  sun.setAttribute("cx", sx);
  sun.setAttribute("cy", (skyAt(TRACK, sx, t) - 200).toFixed(1));
  const ppm = chainAt(TRACK, "crest", 6, t)[2];
  C.forEach((c, i) => {
    const x = 1000 - c.u * 210 + t * 80 - 460;
    const u = x / 60;
    const y = skyAt(TRACK, x, t);
    if (c.k === "camel") {
      const s = (ppm * 3.4) / 280;
      c.a.set({ x, y: y + 4, s, ph: u * 0.9 + i * 0.25 });
      if (c.rider) {
        const hx = x + 8 * s,
          hy = y - 340 * s;
        parasol.setAttribute(
          "d",
          `M${hx - 70 * s},${hy - 30 * s} Q${hx},${hy - 110 * s} ${hx + 70 * s},${hy - 30 * s} Z M${hx - 2 * s},${hy - 70 * s} L${hx + 2 * s},${hy - 70 * s} L${hx + 2 * s},${hy + 40 * s} L${hx - 2 * s},${hy + 40 * s} Z`,
        );
      }
    } else {
      const s = (ppm * 1.75) / RIGH;
      c.a.set(mergeP(POSE.walk(u * 0.8), { x, y: y + 4, s, t, nPropA: 70, nArm: [-10, 30] }));
    }
  });
  rip.set(TRACK, t, "near_l");
  sand.set(t, 0.6);
}
