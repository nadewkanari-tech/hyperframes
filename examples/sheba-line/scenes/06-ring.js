// @scene id=ring start=32 dur=3.4 plate=s06_jeru_night
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// Night on the palace balcony. Before she leaves, Solomon puts a ring in Makeda's hand; it catches the lamplight.
const L = LIGHTS.moon;
const starsG = grp(svg);
const R = rng(77);
const stars = [];
for (let i = 0; i < 70; i++)
  stars.push({
    e: el("circle", { cx: R() * 1080, cy: R() * 700, r: 0.8 + R() * 1.8, fill: "#fff8e8" }, starsG),
    ph: R() * 6,
  });
const act = grp(svg);
const mak = person(act, defs, L, "makeda");
const sol = person(act, defs, L, "solomon");
const ringG = grp(svg);
propDraw(ringG, defs, LIGHTS.lamp, "ring");
const sparkG = grp(svg, { style: "mix-blend-mode:screen" });
const spark = el("path", { fill: "#fff4d0" }, sparkG);
const sparkHalo = el("circle", { r: 40, fill: "#ffd890", filter: `url(#${FX}-glow2)` }, sparkG);
function render(t) {
  const m = onAnchor(TRACK, "bal_c", t, 1.68, -0.75);
  const s = onAnchor(TRACK, "bal_c", t, 1.8, 0.75);
  const give = sramp(t, 0.5, 1.4),
    take = sramp(t, 1.5, 2.1);
  // where the hands meet, between them at chest height
  const meet = [lerp(m.x, s.x, 0.5), m.y - 1.05 * m.s * RIGH];
  sol.set(
    mergeP(POSE.stand(t), {
      x: s.x,
      y: s.y,
      s: s.s,
      dir: -1,
      t,
      nHandW:
        give > 0.01
          ? [lerp(s.x - 60 * s.s, meet[0] + 10, give), lerp(s.y - 160 * s.s, meet[1], give)]
          : null,
      nArm: [10, 20],
      lean: give * 6,
      look: 0.2,
      lookUp: -0.1,
      smile: 0.3,
      mouth: t > 0.2 && t < 1.2 ? Math.abs(Math.sin(t * 10)) * 0.3 : 0,
    }),
  );
  mak.set(
    mergeP(POSE.stand(t + 1), {
      x: m.x,
      y: m.y,
      s: m.s,
      t,
      nHandW:
        take > 0.01
          ? [lerp(m.x + 60 * m.s, meet[0] - 10, take), lerp(m.y - 150 * m.s, meet[1] + 4, take)]
          : null,
      nArm: [6, 16],
      look: lerp(0.2, -0.3, take),
      lookUp: lerp(0, -0.4, take),
      smile: take * 0.4,
      blink: t > 2.5 && t < 2.65 ? 1 : 0,
    }),
  );
  // the ring: in his fingers, then hers; after the hand-over it rides on her hand and catches the light
  const hand = take < 0.5 ? sol.joints.nH : mak.joints.nH;
  const owner = take < 0.5 ? s : m;
  const hx = owner.x + hand[0] * owner.s * (take < 0.5 ? -1 : 1),
    hy = owner.y + hand[1] * owner.s;
  ringG.setAttribute(
    "transform",
    `translate(${hx.toFixed(1)},${(hy - 6).toFixed(1)}) scale(${(owner.s * 1.6).toFixed(3)})`,
  );
  const gl = sramp(t, 1.9, 2.3) * (1 - sramp(t, 2.9, 3.4));
  spark.setAttribute("d", starD(hx + 10, hy - 30 * owner.s, 30 * gl + 1, 0.16, 4));
  sparkHalo.setAttribute("cx", hx + 10);
  sparkHalo.setAttribute("cy", hy - 30 * owner.s);
  sparkG.setAttribute("opacity", gl.toFixed(3));
  stars.forEach((st) =>
    st.e.setAttribute("opacity", (0.45 + 0.45 * Math.sin(t * 2.2 + st.ph)).toFixed(3)),
  );
}
