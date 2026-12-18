// @scene id=zion start=52.6 dur=9.8 plate=s11_zion
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// Aksum today, at dusk: the chapel of Mary of Zion behind its fence. Gold light leaks round the shut door; the
// guardian monk stands at the gate with his hand cross and censer, and when we come close he raises the cross: no further.
const L = LIGHTS.dusk;
const doorG = grp(svg, { style: "mix-blend-mode:screen" });
const crack = el("path", { fill: "none", stroke: "#ffe7a0", "stroke-linejoin": "round" }, doorG);
const crackGlow = el(
  "path",
  { fill: "none", stroke: "#ffc860", "stroke-linejoin": "round", filter: `url(#${FX}-glow2)` },
  doorG,
);
const spill = el("ellipse", { fill: "#ffcf70", filter: `url(#${FX}-glow2)` }, doorG);
const act = grp(svg);
const monk = person(act, defs, L, "monk", { near: "cross" });
const censer = grp(act);
const chain = el("path", { fill: "none", stroke: "#3a2a1a", "stroke-width": 2 }, censer);
const pot = el("path", { fill: "#c8963a", stroke: INK, "stroke-width": 2 }, censer);
const smokeG = grp(svg);
smokeG.setAttribute("filter", `url(#${FX}-blur8)`);
const smoke = [];
for (let i = 0; i < 16; i++)
  smoke.push({ e: el("circle", { fill: "#e8e0d8" }, smokeG), ph: i / 16 });
const cap = grp(svg);
const t1 = textLine(cap, defs, "Aksum", 540, 260, 84, {
  fill: "#f6d27a",
  weight: 700,
  stroke: "#2a1410",
  sw: 6,
  w: 300,
  ls: 4,
});
const t2 = textLine(cap, defs, "Church of Our Lady Mary of Zion", 540, 330, 40, {
  fill: "#fbe6b0",
  stroke: "#2a1410",
  sw: 4,
  w: 620,
});
function render(t) {
  // the door: a 1.3 m by 2.4 m leaf, its edges leaking light
  const [dx, dy, dp] = anchorAt(TRACK, "zion_door", t);
  const hw = 0.66 * dp,
    hh = 2.35 * dp;
  const d = `M${dx - hw},${dy} L${dx - hw},${dy - hh} L${dx + hw},${dy - hh} L${dx + hw},${dy} M${dx - 2},${dy - hh + 6} L${dx - 2},${dy - 4}`;
  const glow =
    (0.35 + 0.65 * sramp(t, 1.0, 6.0)) * (0.85 + 0.15 * Math.sin(t * 7.3) * Math.sin(t * 3.1));
  crack.setAttribute("d", d);
  crack.setAttribute("stroke-width", (0.03 * dp).toFixed(1));
  crack.setAttribute("opacity", glow.toFixed(3));
  crackGlow.setAttribute("d", d);
  crackGlow.setAttribute("stroke-width", (0.14 * dp).toFixed(1));
  crackGlow.setAttribute("opacity", (glow * 0.8).toFixed(3));
  spill.setAttribute("cx", dx);
  spill.setAttribute("cy", dy + 0.05 * dp);
  spill.setAttribute("rx", (1.2 * dp).toFixed(1));
  spill.setAttribute("ry", (0.16 * dp).toFixed(1));
  spill.setAttribute("opacity", (glow * 0.5).toFixed(3));
  // the guardian at the gate, to the right of the path
  const m = onAnchor(TRACK, "zion_gate", t, 1.7, 1.15);
  const stop = sramp(t, 7.1, 7.7);
  const swing = Math.sin(t * 2.2) * (1 - stop);
  monk.set(
    mergeP(POSE.stand(t), {
      x: m.x,
      y: m.y,
      s: m.s,
      dir: -1,
      t,
      nArm: [lerp(30, 104, stop), lerp(60, 8, stop)],
      nPropA: lerp(-70, -90, stop),
      fArm: [-6 + swing * 14, 10],
      lean: stop * 4,
      look: lerp(0.1, 0.6, stop),
      lookUp: lerp(-0.15, 0, stop),
      brow: stop * 0.7,
      blink: (t > 3.2 && t < 3.35) || (t > 6.0 && t < 6.15) ? 1 : 0,
    }),
  );
  // censer hangs from the far hand on a chain
  const fh = monk.joints.fH;
  const hx = m.x - fh[0] * m.s,
    hy = m.y + fh[1] * m.s;
  const len = 70 * m.s,
    a = swing * 0.35;
  const px = hx + Math.sin(a) * len,
    py = hy + Math.cos(a) * len;
  chain.setAttribute("d", `M${hx},${hy} L${px},${py}`);
  chain.setAttribute("stroke-width", Math.max(1, 2 * m.s).toFixed(2));
  const r = 12 * m.s;
  pot.setAttribute(
    "d",
    `M${px - r},${py} C${px - r},${py + r * 1.4} ${px + r},${py + r * 1.4} ${px + r},${py} C${px + r * 0.6},${py - r * 0.9} ${px - r * 0.6},${py - r * 0.9} ${px - r},${py} Z`,
  );
  // incense: rises, drifts and spreads
  smoke.forEach((p) => {
    const u = (t * 0.32 + p.ph) % 1;
    const sx = px + Math.sin(u * 7 + p.ph * 12) * 26 * m.s * (0.3 + u) - u * 50 * m.s;
    const sy = py - 6 * m.s - u * 300 * m.s;
    p.e.setAttribute("cx", sx.toFixed(1));
    p.e.setAttribute("cy", sy.toFixed(1));
    p.e.setAttribute("r", ((6 + 26 * u) * m.s).toFixed(1));
    p.e.setAttribute("opacity", (0.4 * Math.sin(u * Math.PI)).toFixed(3));
  });
  t1.reveal(sramp(t, 0.6, 1.6));
  t2.reveal(sramp(t, 1.2, 2.4));
  cap.setAttribute("opacity", (1 - sramp(t, 5.2, 6.0)).toFixed(3));
}
