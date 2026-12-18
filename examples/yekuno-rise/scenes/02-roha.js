// @scene id=roha start=4.6 dur=4 bg=#3a2018
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// Roha from above: the cross church in its pit, pilgrims in white circling the rim, cloud shadows sliding over the rock.
const L = LIGHTS.day;
const [lG, lP, lC] = stage(svg, [1, 1, 1.15]);
const plan = rockChurchPlan(lG.g, defs, L, 300);
const P = plan.P;
// pilgrims seen from above: a white gabi, a dark head, walking around the rim
const R = rng(12);
const pil = Array.from({ length: 22 }, (_, i) => {
  const g = grp(lP.g);
  const b = grp(g);
  el("ellipse", { cx: 10, cy: 12, rx: 30, ry: 22, fill: "#000", opacity: 0.3 }, b);
  // the shawl from above: shoulders wide, a fold down the back; the head forward
  shape(
    b,
    "M-30,-6 C-30,-22 -10,-26 0,-26 C10,-26 30,-22 30,-6 C30,14 18,26 0,30 C-18,26 -30,14 -30,-6 Z",
    R() < 0.8 ? "#f4eee2" : "#e2d2b0",
    { w: 2.6 },
  );
  line(
    b,
    "M0,-18 C2,0 0,14 -2,26 M-18,-14 C-16,2 -12,16 -8,24 M18,-14 C16,2 12,16 8,24",
    "#bfb4a0",
    2,
  );
  line(b, "M-27,6 C-22,20 -10,27 0,28 C10,27 22,20 27,6", TIBEB[i % 3], 4);
  if (i % 3 === 0) line(b, "M24,-30 L30,10", "#4a2e1c", 4);
  el("circle", { cx: 0, cy: -22, r: 11, fill: "#2a1810", stroke: INK, "stroke-width": 2 }, b);
  return { g, b, u: i / 22 + R() * 0.02, sp: 0.012 + R() * 0.006, off: 80 + R() * 50 };
});
// a point on a square loop around the pit, u in 0..1
const loop = (u, off) => {
  const s = P + off,
    q = ((u % 1) + 1) % 1,
    k = q * 4,
    f = k % 1;
  if (k < 1) return [-s + f * 2 * s, -s, 0];
  if (k < 2) return [s, -s + f * 2 * s, 90];
  if (k < 3) return [s - f * 2 * s, s, 180];
  return [-s, s - f * 2 * s, 270];
};
// cloud shadows
const cl = grp(lC.g, { style: "mix-blend-mode:multiply" });
const clouds = [0, 1, 2].map((i) =>
  el(
    "ellipse",
    { rx: 520 + i * 120, ry: 300, fill: "#5a4a6a", opacity: 0.45, filter: `url(#${FX}-fog)` },
    cl,
  ),
);
const gr = grade(svg, defs, "#fff4e6", 0.6);
const layers = [lG, lP, lC];
function render(t) {
  const c = camKeys(
    [
      [0, -60, -40, 0.78, -12],
      [4, 0, 30, 1.06, 4],
    ],
    t,
  );
  camApply(layers, c);
  pil.forEach((p) => {
    const [x, y, a] = loop(p.u + t * p.sp, p.off);
    const step = Math.sin(t * 9 + p.u * 40) * 1.5;
    p.g.setAttribute(
      "transform",
      `translate(${x.toFixed(1)},${(y + step).toFixed(1)}) rotate(${a + 90})`,
    );
  });
  clouds.forEach((e, i) => {
    e.setAttribute("cx", (-1400 + i * 900 + t * 160).toFixed(1));
    e.setAttribute("cy", (-700 + i * 700).toFixed(1));
  });
}
