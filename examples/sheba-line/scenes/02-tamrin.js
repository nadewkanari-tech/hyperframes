// @scene id=tamrin start=9.6 dur=7.4 plate=s02_terrace_eve
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// Evening on Makeda's terrace at Aksum. Tamrin the merchant, back from Jerusalem, tells her of a king wiser than any man;
// as he talks, the city he saw sketches itself in the torch smoke (rough.js) and fades.
const L = LIGHTS.torch;
const back = grp(svg),
  act = grp(svg),
  fx = grp(svg);
const tam = person(act, defs, L, "tamrin", { near: "staff" });
const mak = person(act, defs, L, "makeda");
// the told city: rough.js linework, drawn on stroke by stroke
const RC = ROUGH.svg(svg);
const sk = grp(fx, { opacity: 0 });
const skN = [];
function rp(node) {
  sk.appendChild(node);
  skN.push(node);
}
const OX = 300,
  OY = 520;
rp(
  RC.path(`M${OX},${OY + 220} L${OX + 480},${OY + 220}`, {
    stroke: "#ffe7b8",
    strokeWidth: 3,
    roughness: 1.6,
    seed: 3,
  }),
);
[
  [0, 150, 70],
  [70, 120, 60],
  [140, 180, 80],
  [330, 140, 70],
  [400, 110, 80],
].forEach(([x, h, w], i) =>
  rp(
    RC.rectangle(OX + x, OY + 220 - h, w, h, {
      stroke: "#ffe7b8",
      strokeWidth: 2.4,
      roughness: 1.8,
      seed: 10 + i,
    }),
  ),
);
rp(
  RC.rectangle(OX + 220, OY + 20, 110, 200, {
    stroke: "#ffd27a",
    strokeWidth: 3,
    roughness: 1.4,
    seed: 21,
  }),
);
rp(RC.line(OX + 205, OY + 40, OX + 205, OY + 220, { stroke: "#ffd27a", strokeWidth: 3, seed: 22 }));
rp(RC.line(OX + 345, OY + 40, OX + 345, OY + 220, { stroke: "#ffd27a", strokeWidth: 3, seed: 23 }));
rp(RC.circle(OX + 205, OY + 36, 22, { stroke: "#ffd27a", strokeWidth: 2.4, seed: 24 }));
rp(RC.circle(OX + 345, OY + 36, 22, { stroke: "#ffd27a", strokeWidth: 2.4, seed: 25 }));
// a crown above it all, and a little star of wisdom
rp(
  RC.path(
    `M${OX + 230},${OY - 60} L${OX + 240},${OY - 110} L${OX + 262},${OY - 78} L${OX + 275},${OY - 120} L${OX + 290},${OY - 78} L${OX + 310},${OY - 110} L${OX + 320},${OY - 60} Z`,
    {
      stroke: "#ffd27a",
      strokeWidth: 3.2,
      roughness: 1.2,
      seed: 26,
      fill: "rgba(255,210,122,0.25)",
      fillStyle: "hachure",
      hachureGap: 7,
    },
  ),
);
skN.forEach((n) => n.setAttribute("opacity", 0));
sk.setAttribute("filter", `url(#${FX}-glow)`);
const smoke = particles(fx, 4, 10, [220, 560, 640, 500], {
  r: 30,
  col: "#e8d8c0",
  vy: -30,
  wob: 26,
});
smoke.g.setAttribute("filter", `url(#${FX}-blur8)`);
const embers = particles(fx, 9, 26, [120, 700, 860, 700], {
  r: 2,
  col: "#ffcf80",
  vy: -40,
  glow: true,
  flicker: true,
});
function render(t) {
  // keep both inside the frame as the camera pushes in
  const [cx, , cp] = anchorAt(TRACK, "terrace_c", t);
  const half = Math.min(1.0, (cx - 170) / cp, (900 - cx) / cp);
  const a = onAnchor(TRACK, "terrace_c", t, 1.72, -half);
  const b = onAnchor(TRACK, "terrace_c", t, 1.68, half);
  const talk =
    t > 0.3 && t < 7.0 ? Math.abs(Math.sin(t * 11)) * 0.5 * (0.6 + 0.4 * Math.sin(t * 3.1)) : 0;
  const ges = sramp(t, 1.0, 1.8) - sramp(t, 5.8, 6.6);
  tam.set(
    mergeP(POSE.stand(t), {
      x: a.x,
      y: a.y,
      s: a.s,
      t,
      nArm: [-20, 20],
      nPropA: 80,
      fArm: [lerp(10, 110, ges) + Math.sin(t * 2.4) * 8 * ges, lerp(20, 30, ges)],
      lean: 4 + ges * 4,
      mouth: talk,
      look: 0.2,
      lookUp: ges * 0.25,
      brow: 0.3,
    }),
  );
  const wonder = sramp(t, 3.4, 4.6);
  mak.set(
    mergeP(POSE.stand(t + 2), {
      x: b.x,
      y: b.y,
      s: b.s,
      dir: -1,
      t,
      nArm: [lerp(8, 40, wonder), lerp(14, 80, wonder)],
      fArm: [-4, 14],
      lean: -2 + wonder * 3,
      look: lerp(0.1, -0.2, wonder),
      lookUp: wonder * 0.45,
      blink: t > 2.6 && t < 2.75 ? 1 : 0,
      smile: wonder * 0.5,
    }),
  );
  // the sketch draws itself line by line, glows, then drifts up into the smoke
  const on = sramp(t, 1.4, 5.0),
    off = sramp(t, 6.2, 7.3);
  skN.forEach((n, i) => n.setAttribute("opacity", clamp(on * skN.length - i).toFixed(3)));
  sk.setAttribute("opacity", (1 - off).toFixed(3));
  sk.setAttribute("transform", `translate(0,${(-off * 60 - t * 4).toFixed(1)})`);
  smoke.set(t, 0.25);
  embers.set(t, 0.8);
}
