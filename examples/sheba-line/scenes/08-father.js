// @scene id=father start=38.6 dur=5.6 plate=s08_throne_lamp
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// Years later, in Solomon's hall by lamplight. Menelik, grown, walks in and holds up his mother's ring; the king,
// come down from his throne, knows him at once and takes him by the shoulders.
const L = LIGHTS.lamp;
const act = grp(svg);
const sol = person(act, defs, L, "solomon");
const men = person(act, defs, L, "menelik", { near: "ring" });
const fx = grp(svg, { style: "mix-blend-mode:screen" });
const halo = el("circle", { r: 120, fill: "#ffd890", opacity: 0, filter: `url(#${FX}-glow2)` }, fx);
const motes = particles(svg, 14, 30, [0, 300, 1080, 1200], {
  r: 2,
  col: "#ffe0a0",
  vy: -8,
  glow: true,
});
function render(t) {
  // Menelik walks from the foreground toward the steps
  const w = sramp(t, 0, 2.2);
  const a0 = onAnchor(TRACK, "fg_l", t, 1.76),
    a1 = onAnchor(TRACK, "meet", t, 1.76, -0.6);
  const mx = lerp(a0.x, a1.x, w),
    my = lerp(a0.y, a1.y, w),
    ms = lerp(a0.s, a1.s, w);
  const so = onAnchor(TRACK, "foot", t, 1.8, 0.6);
  const show = sramp(t, 2.3, 2.8),
    know = sramp(t, 3.4, 4.2);
  const walking = t < 2.2;
  men.set(
    mergeP(
      walking ? POSE.walk(t * 0.9) : POSE.stand(t),
      walking ? {} : { nArm: [lerp(10, 120, show) - know * 40, lerp(20, 40, show)] },
      {
        x: mx,
        y: my,
        s: ms,
        t,
        nPropA: -90,
        lean: walking ? 4 : know * 8,
        look: 0.3,
        lookUp: 0.3 - know * 0.3,
        smile: know * 0.5,
      },
    ),
  );
  sol.set(
    mergeP(POSE.stand(t), {
      x: lerp(so.x, so.x - 30 * so.s, know),
      y: so.y,
      s: so.s,
      dir: -1,
      t,
      nArm: [lerp(10, 80, know), lerp(14, 30, know)],
      fArm: [lerp(-4, 70, know), lerp(12, 30, know)],
      lean: know * 6,
      look: 0.2,
      lookUp: -0.2,
      smile: know * 0.7,
      brow: lerp(0, 0.6, show) - know * 0.3,
      blink: t > 3.1 && t < 3.25 ? 1 : 0,
    }),
  );
  men.nearProp.style.display = t > 4.4 ? "none" : "";
  halo.setAttribute("cx", lerp(mx, so.x, 0.5));
  halo.setAttribute("cy", so.y - 1.4 * so.s * RIGH);
  halo.setAttribute("opacity", (know * 0.5 * (0.85 + 0.15 * Math.sin(t * 5))).toFixed(3));
  motes.set(t, 0.6);
}
