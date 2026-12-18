// @scene id=born start=35.4 dur=3.2 plate=s07_terrace_dawn
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// Dawn on the terrace at home. Makeda holds her son; his name writes itself in gold.
const L = LIGHTS.dawn;
const glowG = grp(svg, { style: "mix-blend-mode:screen" });
const sg = rad(
  defs,
  [
    [0, "#fff2d0", 0.7],
    [0.4, "#ffc890", 0.25],
    [1, "#ff9a60", 0],
  ],
  0.5,
  0.5,
  0.5,
);
const glow = el("circle", { cx: 860, cy: 700, r: 600, fill: sg }, glowG);
const act = grp(svg);
const mak = person(act, defs, L, "makeda", { near: "baby" });
const name = textLine(svg, defs, "Menelik", 540, 330, 92, {
  fill: "#f6d27a",
  weight: 700,
  stroke: "#3a1a10",
  sw: 6,
  w: 380,
});
const sub = textLine(svg, defs, "son of Solomon and Makeda, says the book", 540, 400, 36, {
  fill: "#fbe6b0",
  stroke: "#3a1a10",
  sw: 4,
  w: 700,
});
const petals = particles(svg, 31, 18, [0, 200, 1080, 1300], {
  r: 4,
  col: "#f6c0a0",
  vy: 30,
  vx: -20,
  wob: 30,
});
function render(t) {
  const m = onAnchor(TRACK, "terrace_c", t, 1.68, 0.05);
  const rock = Math.sin(t * 2.4);
  mak.set(
    mergeP(POSE.stand(t), {
      x: m.x,
      y: m.y,
      s: m.s,
      t,
      nArm: [36 + rock * 3, 96],
      fArm: [30 + rock * 3, 100],
      nPropA: -14 + rock * 4,
      lean: 4,
      tilt: 8,
      look: 0.4,
      lookUp: -0.6,
      smile: 0.6,
      blink: t > 1.7 && t < 1.85 ? 1 : 0,
    }),
  );
  name.reveal(sramp(t, 0.5, 1.6));
  sub.reveal(sramp(t, 1.2, 2.2));
  const out = 1 - sramp(t, 2.8, 3.2);
  name.g.setAttribute("opacity", out.toFixed(3));
  sub.g.setAttribute("opacity", out.toFixed(3));
  glowG.setAttribute("opacity", (0.7 + 0.2 * Math.sin(t)).toFixed(3));
  petals.set(t, 0.5);
}
