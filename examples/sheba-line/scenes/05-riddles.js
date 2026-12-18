// @scene id=riddles start=26 dur=6 plate=s05_throne_day
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// Solomon's hall. Makeda (foreground) puts her hard questions; each "?" crosses the hall and, answered, turns into a
// small gold star (flubber). On "she turned to his God" she bows, palms open, and light falls from above.
const L = LIGHTS.day;
const raysG = grp(svg);
const rays = godRays(raysG, defs, 560, -200, 90, 2000, 18, 7, "#fff2c8", 0.3);
const act = grp(svg);
const sol = person(act, defs, L, "solomon");
const mak = person(act, defs, L, "makeda");
const qG = grp(svg);
const Q = [0, 1, 2].map((i) => ({
  e: el("path", { fill: "#fff0c0", stroke: "#3a2010", "stroke-width": 2.5 }, qG),
  t0: 0.4 + i * 0.75,
  t1: 2.2 + i * 0.35,
}));
const motes = particles(svg, 8, 40, [100, 300, 900, 1200], {
  r: 2,
  col: "#fff0c0",
  vy: -10,
  glow: true,
});
function render(t) {
  const st = onAnchor(TRACK, "seat", t, 1.78);
  const mk = onAnchor(TRACK, "meet", t, 1.7, -0.15);
  const bow = sramp(t, 3.6, 4.6);
  sol.set(
    mergeP(POSE.sit(), {
      x: st.x,
      y: st.y,
      s: st.s,
      dir: -1,
      t,
      nArm: [lerp(30, 70, sramp(t, 2.1, 2.6) * (1 - sramp(t, 3.4, 3.9))), 50],
      mouth: t > 2.2 && t < 3.5 ? Math.abs(Math.sin(t * 12)) * 0.4 : 0,
      look: 0.1,
      smile: bow * 0.4,
    }),
  );
  mak.set(
    mergeP(POSE.stand(t), {
      x: mk.x,
      y: mk.y,
      s: mk.s,
      t,
      nArm: [lerp(20, 70, sramp(t, 0.3, 0.8)) * (1 - bow) + bow * 60, lerp(30, 60, bow)],
      fArm: [lerp(-4, 50, bow), lerp(14, 70, bow)],
      lean: bow * 14,
      tilt: bow * 10,
      look: 0.1,
      lookUp: lerp(0.35, -0.2, bow),
      mouth: t > 0.3 && t < 2.2 ? Math.abs(Math.sin(t * 11)) * 0.45 : 0,
      blink: bow > 0.6 ? 0.8 : 0,
      smile: bow * 0.3,
    }),
  );
  // the questions fly from her to him and become stars
  const from = [mk.x + 0.4 * mk.s * RIGH, mk.y - 1.55 * mk.s * RIGH],
    to = [st.x - 0.2 * st.s * RIGH, st.y - 1.5 * st.s * RIGH];
  Q.forEach((q, i) => {
    const u = sramp(t, q.t0, q.t1);
    const x = lerp(from[0], to[0], u) + Math.sin(u * Math.PI) * 40 * (i - 1),
      y = lerp(from[1], to[1], u) - Math.sin(u * Math.PI) * 160;
    const m = sramp(t, q.t1, q.t1 + 0.5);
    const qd = questionD(x, y, 1.2),
      sd = starD(x, y - 20 - m * 40, 26);
    q.e.setAttribute(
      "d",
      m <= 0 ? qd : m >= 1 ? sd : FLUBBER.interpolate(qd, sd, { maxSegmentLength: 6 })(m),
    );
    q.e.setAttribute("fill", mixHex("#fff0c0", "#ffd04a", m));
    q.e.setAttribute("opacity", (sramp(t, q.t0, q.t0 + 0.2) * (1 - sramp(t, 4.6, 5.6))).toFixed(3));
    q.e.setAttribute("filter", m > 0.5 ? `url(#${FX}-blur3)` : "");
  });
  rays.set(t, 0.3 + bow * 1.2);
  motes.set(t, 0.5 + bow * 0.5);
}
