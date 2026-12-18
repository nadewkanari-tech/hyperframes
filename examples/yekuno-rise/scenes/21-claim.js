// @scene id=claim start=97.4 dur=6.1 bg=#2a1810
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// Back to the page. The vine between the kings of Aksum and Yekuno Amlak comes apart: the solid stroke morphs (flubber)
// into broken pieces that fall away, a question mark is left in the gap, and a red stamp (rough.js) says what it is.
const [lPage, lFx] = stage(svg, [1, 1.1]);
el("rect", { x: -2000, y: -3000, width: 5000, height: 7000, fill: "#2a1810" }, lPage.g);
const G = genealogy(lPage.g, defs);
G.draw(G.vU, G.lU, G.upper, 1);
G.draw(G.vL, G.lL, G.lower, 0);
[G.top, G.aks, G.yk].forEach((m) => {
  m.lb.reveal(1);
  m.gz.reveal(1);
});
// the broken stretch: the full vine path morphs into scattered fragments
const solid = limbD(
  G.lower.filter((_, i) => i % 4 === 0),
  14,
  12,
);
const R = rng(4);
const frags = [];
for (let i = 0; i < 6; i++) {
  const y0 = 60 + i * 155,
    x = 540 + (R() - 0.5) * 60;
  frags.push(`M${x - 7},${y0} L${x + 7},${y0 + 8} L${x + 9},${y0 + 70} L${x - 5},${y0 + 64} Z`);
}
const morphs = FLUBBER.separate(solid, frags, { single: true, maxSegmentLength: 8 });
const brk = el("path", { d: solid, fill: "#3a5a2a" }, lPage.g);
const fall = frags.map(() => R());
const q = el(
  "text",
  {
    x: 540,
    y: 420,
    "text-anchor": "middle",
    "font-family": '"EB Garamond", serif',
    "font-size": 240,
    "font-weight": 700,
    fill: "#7a1a12",
    opacity: 0,
  },
  lPage.g,
);
q.textContent = "?";
// the stamp
const rc = ROUGH.svg(svg);
const stamp = grp(lFx.g);
stamp.appendChild(
  rc.rectangle(150, 600, 780, 300, { stroke: "#b8221a", strokeWidth: 10, roughness: 2.4, seed: 5 }),
);
stamp.appendChild(
  rc.rectangle(172, 620, 736, 260, { stroke: "#b8221a", strokeWidth: 4, roughness: 2, seed: 6 }),
);
const s1 = el(
  "text",
  {
    x: 540,
    y: 730,
    "text-anchor": "middle",
    "font-family": '"EB Garamond", serif',
    "font-size": 104,
    "font-weight": 700,
    fill: "#b8221a",
    "letter-spacing": 6,
  },
  stamp,
);
s1.textContent = "A CLAIM,";
const s2 = el(
  "text",
  {
    x: 540,
    y: 846,
    "text-anchor": "middle",
    "font-family": '"EB Garamond", serif',
    "font-size": 104,
    "font-weight": 700,
    fill: "#b8221a",
    "letter-spacing": 6,
  },
  stamp,
);
s2.textContent = "NOT A FACT";
stamp.setAttribute("style", "mix-blend-mode:multiply");
const lr = lightRig(svg, defs, "#5a3a28");
const gr = grade(svg, defs, "#fff4e0", 0.6);
const layers = [lPage, lFx];
function render(t) {
  // start on the whole chain, then close in on the broken link
  camApply(
    layers,
    camKeys(
      [
        [0, 540, 100, 0.58],
        [1.6, 540, 300, 0.6],
        [3.4, 540, 520, 0.95],
        [6.1, 540, 540, 1.02],
      ],
      t,
    ),
  );
  const k = sramp(t, 0.6, 1.8);
  if (k <= 0) brk.setAttribute("d", solid);
  else {
    // FLUBBER.separate with single:true returns one interpolator giving the combined path
    brk.setAttribute("d", morphs(k));
  }
  const f = sramp(t, 1.8, 3.4);
  brk.setAttribute("transform", `translate(0,${(f * f * 260).toFixed(1)})`);
  brk.setAttribute("opacity", (1 - f).toFixed(3));
  q.setAttribute("opacity", sramp(t, 2.4, 3.0).toFixed(3));
  q.setAttribute(
    "transform",
    `translate(540,340) scale(${(0.8 + 0.2 * sramp(t, 2.4, 3.0)).toFixed(3)}) translate(-540,-340)`,
  );
  // the stamp lands at 2.7 s (film 100.1): drops in large and settles
  const ks = sramp(t, 2.6, 2.85);
  const sc = lerp(1.6, 1, ks);
  stamp.setAttribute("opacity", ks.toFixed(3));
  stamp.setAttribute(
    "transform",
    `translate(540,750) rotate(-6) scale(${sc.toFixed(3)}) translate(-540,-750)`,
  );
  lr.set(540, 900, 1400, 0.95, ["#fff8ec", "#f8dcb0", "#a07a58", "#5a3a28"], 0.3, "#ffd090");
}
