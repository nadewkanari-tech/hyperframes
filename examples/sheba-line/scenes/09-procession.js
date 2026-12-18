// @scene id=procession start=44.2 dur=3.2 plate=s10_dunes_night
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// By night Menelik rides south with the sons of the priests: torches and camels in silhouette along the crest of
// a dune under the moon. Whatever they carry is hidden in the loads; the book tells it, the film does not show it.
const L = LIGHTS.silMoon;
const skyG = grp(svg);
const stars = [];
{
  const R = rng(91);
  for (let i = 0; i < 90; i++) {
    const x = R() * 1080,
      y = 40 + R() * 600,
      r = 0.8 + R() * 1.8;
    stars.push({
      e: el("circle", { cx: x, cy: y, r, fill: "#eef2ff" }, skyG),
      ph: R() * 6,
      b: 0.35 + R() * 0.6,
    });
  }
}
const moonG = grp(skyG, { style: "mix-blend-mode:screen" });
const mg = rad(
  defs,
  [
    [0, "#f6f8ff", 1],
    [0.22, "#dfe8ff", 0.95],
    [0.3, "#b8cbff", 0.35],
    [1, "#7d95d8", 0],
  ],
  0.5,
  0.5,
  0.5,
);
el("circle", { cx: 0, cy: 0, r: 260, fill: mg }, moonG);
el("circle", { cx: 0, cy: 0, r: 62, fill: "#f4f6ff" }, moonG);
el("circle", { cx: -18, cy: -10, r: 12, fill: "#d8def0", opacity: 0.6 }, moonG);
el("circle", { cx: 16, cy: 18, r: 8, fill: "#d8def0", opacity: 0.5 }, moonG);
const rip = ripples(svg, 23, 60, "#151a34", "#8a9ad0", { op: 0.3, shade: "#080a20" });
const act = grp(svg);
const fx = grp(svg, { style: "mix-blend-mode:screen" });
const SP = 205;
const T = [
  { k: "walker", torch: true },
  { k: "walker" },
  { k: "rider" },
  { k: "camel" },
  { k: "walker", torch: true },
  { k: "camel" },
  { k: "walker" },
].map((c, i) => {
  const o = { ...c, x0: 180 + i * SP + (i % 2) * 18 };
  if (c.k === "camel") o.a = camel(act, defs, L, "#141420", { load: true });
  else if (c.k === "rider") {
    o.h = horse(act, defs, L, "#141420", { cloth: "#1e2a50" });
    o.a = person(act, defs, L, "menelik", { lite: true });
  } else o.a = person(act, defs, L, "priest", { near: c.torch ? "torch" : null, lite: true });
  if (c.torch) o.f = flame(fx, defs, 0, 0, 0.6, 7 + i);
  return o;
});
function render(t) {
  const mx = 700;
  moonG.setAttribute("transform", `translate(${mx},${(skyAt(TRACK, mx, t) - 330).toFixed(1)})`);
  stars.forEach((s) =>
    s.e.setAttribute("opacity", (s.b * (0.6 + 0.4 * Math.sin(t * 2.6 + s.ph))).toFixed(3)),
  );
  rip.set(TRACK, t, "near_l");
  const S = 0.56;
  T.forEach((c, i) => {
    const x = c.x0 - t * 64;
    const y = skyAt(TRACK, x, t) + 3;
    const ph = (t * 1.1 + i * 0.27) % 1;
    if (c.k === "camel") c.a.set({ x, y, s: S * 1.35, ph: t * 0.9 + i * 0.3, dir: -1 });
    else if (c.k === "rider") {
      const P = { x, y, s: S * 0.9, dir: -1, gait: "walk", ph, t };
      c.h.set(P);
      const st = c.h.seat(P);
      c.a.set(
        mergeP(POSE.ride(), {
          seat: true,
          x: st[0],
          y: st[1],
          s: S,
          dir: -1,
          t,
          lookUp: 0.15,
          nArm: [40, 40],
        }),
      );
    } else {
      c.a.set(
        mergeP(POSE.walk(t * 0.9 + i * 0.31), {
          x,
          y,
          s: S,
          dir: -1,
          t,
          nArm: c.torch ? [110, 20] : undefined,
          nPropA: c.torch ? -70 : 0,
        }),
      );
      if (c.torch) {
        const h = c.a.joints.nH;
        c.f.g.setAttribute(
          "transform",
          `translate(${(x - h[0] * S - 8).toFixed(1)},${(y + h[1] * S - 34).toFixed(1)}) scale(0.62)`,
        );
        c.f.set(t + i);
      }
    }
  });
}
