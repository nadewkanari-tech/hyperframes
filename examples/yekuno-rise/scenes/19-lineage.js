// @scene id=lineage start=81.5 dur=10.9 bg=#2a1810
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// The royal past, as later texts wrote it: on a page, a vine grows up from Yekuno Amlak to the kings of Aksum,
// and on up to Solomon and the Queen of Sheba. The camera climbs with it.
const [lPage, lFx] = stage(svg, [1, 1.1]);
el("rect", { x: -2000, y: -3000, width: 5000, height: 7000, fill: "#2a1810" }, lPage.g);
const G = genealogy(lPage.g, defs);
// a quill that follows the growing tip
const quill = grp(lFx.g);
shape(quill, "M0,0 L-14,-40 C-30,-120 -10,-240 40,-320 C40,-220 20,-120 6,-38 Z", "#f4ece0", {
  w: 2.4,
});
line(quill, "M0,0 L20,-300", "#c8bca8", 2);
const motes = particles(lFx.g, 3, 40, [100, -1600, 900, 3300], {
  r: 2,
  col: "#ffe8b0",
  vy: -10,
  glow: true,
});
const lr = lightRig(svg, defs, "#5a3a28");
const gr = grade(svg, defs, "#fff4e0", 0.6);
const layers = [lPage, lFx];
function render(t) {
  // 0–4.3: Yekuno's medallion; 4.3–6.1 the vine climbs to Aksum; 6.1–9.7 on to Solomon and Sheba
  camApply(
    layers,
    camKeys(
      [
        [0, 540, 1180, 1.05],
        [3.4, 540, 1000, 0.95],
        [6.0, 540, 10, 1.0],
        [9.2, 540, -1000, 1.0],
        [10.9, 540, 40, 0.58],
      ],
      t,
    ),
  );
  const kY = sramp(t, 0.2, 1.2);
  G.yk.m.setAttribute("opacity", kY.toFixed(3));
  G.yk.lb.reveal(sramp(t, 0.8, 1.8));
  G.yk.gz.reveal(sramp(t, 1.2, 2.2));
  const kL = sramp(t, 3.0, 5.0),
    kU = sramp(t, 6.0, 8.2);
  // the lower stretch grows upward from Yekuno: reverse the points so the stroke starts at the bottom
  const lowRev = G.lower.slice().reverse(),
    upRev = G.upper.slice().reverse();
  G.draw(
    G.vL,
    G.lL.map(([u, e]) => [1 - u, e]),
    lowRev,
    kL,
  );
  G.draw(
    G.vU,
    G.lU.map(([u, e]) => [1 - u, e]),
    upRev,
    kU,
  );
  const kA = sramp(t, 4.6, 5.4);
  G.aks.m.setAttribute("opacity", kA.toFixed(3));
  G.aks.lb.reveal(sramp(t, 4.9, 5.9));
  G.aks.gz.reveal(sramp(t, 5.2, 6.2));
  const kS = sramp(t, 7.8, 8.8);
  G.top.m.setAttribute("opacity", kS.toFixed(3));
  G.top.lb.reveal(sramp(t, 8.2, 9.4));
  G.top.gz.reveal(sramp(t, 8.6, 9.8));
  const tip =
    t < 6
      ? lowRev[Math.max(0, Math.floor(kL * (lowRev.length - 1)))]
      : upRev[Math.max(0, Math.floor(kU * (upRev.length - 1)))];
  quill.setAttribute(
    "transform",
    `translate(${tip[0].toFixed(1)},${tip[1].toFixed(1)}) rotate(${(20 + Math.sin(t * 8) * 4).toFixed(1)})`,
  );
  quill.setAttribute(
    "opacity",
    (sramp(t, 2.8, 3.1) * (1 - sramp(t, 8.3, 8.8)) * (t > 5.1 && t < 6.0 ? 0.0 : 1)).toFixed(3),
  );
  motes.set(t, 0.5);
  lr.set(540, 900, 1400, 0.95, ["#fff8ec", "#f8dcb0", "#a07a58", "#5a3a28"], 0.3, "#ffd090");
}
