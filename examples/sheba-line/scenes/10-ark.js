// @scene id=ark start=47.4 dur=5.2 plate=s09_ark
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// The inner sanctum. Two sons of the priests come to the Ark, take the poles, lift it to their shoulders and carry it
// out toward us; the Ark's glow flares as it leaves its place.
const L = LIGHTS.church;
const act = grp(svg);
const A = person(act, defs, L, "priest");
const B = person(act, defs, L, {
  ...COSTUMES.priest,
  skin: SKIN.dark,
  cloakEdge: "#7a2a3a",
  sash: "#7a2a3a",
});
const fx = grp(svg, { style: "mix-blend-mode:screen" });
const flare = el(
  "circle",
  { r: 260, fill: "#ffe2a0", opacity: 0, filter: `url(#${FX}-glow2)` },
  fx,
);
const rays = godRays(fx, defs, 540, 900, -90, 900, 70, 9, "#ffe7b0", 0.2);
const motes = particles(fx, 41, 40, [0, 300, 1080, 1300], {
  r: 2.2,
  col: "#ffe6a8",
  vy: -14,
  glow: true,
  flicker: true,
});
function render(t) {
  // walk in from the sides (0..2.2), take hold (2.2..2.5), lift (2.5..3.5), carry (3.6..)
  const inW = sramp(t, 0, 2.2),
    lift = sramp(t, 2.5, 3.5),
    carry = t > 3.6;
  const fl = anchorAt(TRACK, "foot_l", t),
    fr = anchorAt(TRACK, "foot_r", t);
  const pl = anchorAt(TRACK, "pole_lf", t),
    pr = anchorAt(TRACK, "pole_rf", t);
  const sL = (fl[2] * 1.72) / RIGH,
    sR = (fr[2] * 1.74) / RIGH;
  const xL = lerp(fl[0] - 1.3 * fl[2], fl[0] - 0.18 * fl[2], inW),
    xR = lerp(fr[0] + 1.3 * fr[2], fr[0] + 0.18 * fr[2], inW);
  const walking = t < 2.2 || carry;
  const ph = t * 0.95;
  const hold = sramp(t, 2.1, 2.5);
  const bend = (1 - lift) * hold;
  const pose = (k) =>
    walking
      ? POSE.walk(ph + k, carry ? 0.55 : 1)
      : {
          ...POSE.stand(t + k),
          legs: { n: [6 + bend * 20, 6 + bend * 26], f: [-2 + bend * 14, 4 + bend * 20] },
        };
  A.set(
    mergeP(pose(0), {
      x: xL,
      y: fl[1],
      s: sL,
      t,
      nHandW:
        hold > 0.02
          ? [lerp(xL + 70 * sL, pl[0] - 6, hold), lerp(fl[1] - 150 * sL, pl[1] + 4, hold)]
          : null,
      fHandW:
        hold > 0.02
          ? [lerp(xL + 50 * sL, pl[0] - 26, hold), lerp(fl[1] - 150 * sL, pl[1] + 6, hold)]
          : null,
      lean: 4 + bend * 10 - lift * 4,
      look: 0.2,
      lookUp: lerp(-0.4, 0.1, lift),
      brow: 0.3,
      blink: t > 1.4 && t < 1.55 ? 1 : 0,
    }),
  );
  B.set(
    mergeP(pose(0.5), {
      x: xR,
      y: fr[1],
      s: sR,
      dir: -1,
      t,
      nHandW:
        hold > 0.02
          ? [lerp(xR - 70 * sR, pr[0] + 6, hold), lerp(fr[1] - 150 * sR, pr[1] + 4, hold)]
          : null,
      fHandW:
        hold > 0.02
          ? [lerp(xR - 50 * sR, pr[0] + 26, hold), lerp(fr[1] - 150 * sR, pr[1] + 6, hold)]
          : null,
      lean: 4 + bend * 10 - lift * 4,
      look: 0.2,
      lookUp: lerp(-0.4, 0.1, lift),
      brow: 0.3,
      blink: t > 2.9 && t < 3.05 ? 1 : 0,
    }),
  );
  const a = anchorAt(TRACK, "ark", t);
  const f = sramp(t, 2.6, 3.4) * (1 - 0.5 * sramp(t, 4.2, 5.2));
  flare.setAttribute("cx", a[0]);
  flare.setAttribute("cy", a[1]);
  flare.setAttribute("r", (180 + 160 * f).toFixed(1));
  flare.setAttribute("opacity", (0.18 + 0.5 * f).toFixed(3));
  rays.g.setAttribute("opacity", (0.4 + 0.6 * f).toFixed(3));
  motes.set(t, 0.8);
}
