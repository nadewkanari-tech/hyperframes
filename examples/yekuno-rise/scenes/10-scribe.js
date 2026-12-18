// @scene id=scribe start=42.7 dur=5.1 bg=#120a08
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// Long after: a scribe by lamplight writes the traditions down. The two faceless figures from the smoke are drawn on his page,
// line by line with perfect-freehand, and the page dates itself: "written long after".
const L = LIGHTS.torch;
const [lW, lAct, lPage, lTop] = stage(svg, [0.8, 1, 1, 1]);
const wl = tone("#5a3e2e", L);
el("rect", { x: -1400, y: -1400, width: 4000, height: 4400, fill: wl[1] }, lW.g);
texture(lW.g, "M-1400,-1400 H2600 V3000 H-1400 Z", "mottle", 0.7);
// shelves of manuscripts behind
for (let r = 0; r < 3; r++) {
  shape(lW.g, `M-200,${400 + r * 260} H1300 V${420 + r * 260} H-200 Z`, tone("#4a2a18", L)[0], {
    w: 2.4,
  });
  for (let i = 0; i < 16; i++) {
    const h = 120 + ((i * 37) % 60);
    shape(
      lW.g,
      `M${-160 + i * 90},${400 + r * 260} v${-h} h${60 + ((i * 13) % 20)} v${h} Z`,
      tone(["#6a2a1a", "#3a2a1a", "#7a5a2a"][(i + r) % 3], L)[0],
      { w: 2.2 },
    );
  }
}
const scribe = person(lAct.g, defs, L, "scribe", { near: "pen" });
shape(
  lAct.g,
  "M440,1400 L860,1400 L840,1430 L460,1430 Z M430,1430 H460 V1700 H430 Z M780,1430 H810 V1700 H780 Z",
  tone("#5a3020", L)[0],
  { w: 2.6 },
);
shape(lAct.g, "M-1400,1700 H2600 V3200 H-1400 Z", tone("#3a2418", L)[1], { w: 3 });
// the page, tilted toward us
const page = grp(lPage.g, { transform: "translate(640,1400) scale(0.62) translate(-640,-1400)" });
const pgX = (q) => [640 + (q[0] - 640) * 0.62, 1400 + (q[1] - 1400) * 0.62];
parchment(page, defs, 470, 1150, 340, 250);
const R = rng(8);
let txt = "";
for (let i = 0; i < 9; i++) txt += `M490,${1176 + i * 13} h${150 + R() * 140} `;
const lines = line(page, txt, "#2a1810", 3, { opacity: 0.0 });
// the two figures, drawn as ink outlines with perfect-freehand
const figPts = (x, y, w) =>
  samplePath(
    w
      ? `M${x},${y} m-14,0 a14,14 0 1,0 28,0 a14,14 0 1,0 -28,0 M${x - 8},${y + 16} C${x - 26},${y + 50} ${x - 34},${y + 90} ${x - 36},${y + 110} L${x + 36},${y + 110} C${x + 34},${y + 90} ${x + 26},${y + 50} ${x + 8},${y + 16}`
      : `M${x},${y} m-14,0 a14,14 0 1,0 28,0 a14,14 0 1,0 -28,0 M${x - 12},${y + 16} L${x - 30},${y + 36} L${x - 24},${y + 110} L${x + 24},${y + 110} L${x + 30},${y + 36} L${x + 12},${y + 16}`,
    140,
    svg,
  );
const fA = figPts(600, 1220, false),
  fB = figPts(690, 1224, true);
const inkA = el("path", { fill: "#2a1810" }, page),
  inkB = el("path", { fill: "#2a1810" }, page);
const qA = el(
  "text",
  {
    x: 600,
    y: 1228,
    "text-anchor": "middle",
    "font-size": 22,
    "font-weight": 700,
    "font-family": '"EB Garamond", serif',
    fill: "#b8322a",
    opacity: 0,
  },
  page,
);
qA.textContent = "?";
const qB = qA.cloneNode(true);
qB.setAttribute("x", 690);
qB.setAttribute("y", 1232);
page.appendChild(qB);
const lamp = flame(lPage.g, defs, 880, 1380, 0.7, 6);
shape(lPage.g, "M850,1400 Q880,1370 910,1400 Q880,1410 850,1400 Z", "#8a6a3a", { w: 2 });
const tag = grp(svg);
el("rect", { x: 240, y: 440, width: 600, height: 96, rx: 8, fill: "#1a0e0a", opacity: 0.75 }, tag);
const tg = textLine(tag, defs, "written down long after", 540, 504, 56, {
  fill: "#f0dcb0",
  w: 440,
});
const lr = lightRig(svg, defs, "#2a1610");
const gr = grade(svg, defs, "#fff0e0", 0.7);
const layers = [lW, lAct, lPage, lTop];
function render(t) {
  camApply(
    layers,
    camKeys(
      [
        [0, 560, 1340, 1.3],
        [1.6, 600, 1330, 1.6],
        [5.1, 640, 1320, 2.3],
      ],
      t,
    ),
  );
  // the pen follows whichever figure is being drawn
  const kA = sramp(t, 0.6, 2.2),
    kB = sramp(t, 2.0, 3.6);
  const nA = Math.floor(kA * fA.length),
    nB = Math.floor(kB * fB.length);
  inkA.setAttribute("d", nA > 2 ? pfPath(fA.slice(0, nA), { size: 3, thinning: 0.4 }) : "");
  inkB.setAttribute("d", nB > 2 ? pfPath(fB.slice(0, nB), { size: 3, thinning: 0.4 }) : "");
  qA.setAttribute("opacity", sramp(t, 2.2, 2.6).toFixed(3));
  qB.setAttribute("opacity", sramp(t, 3.6, 4.0).toFixed(3));
  lines.setAttribute("opacity", 0.5);
  const tip =
    kB > 0 && kB < 1
      ? fB[Math.max(0, nB - 1)]
      : kA < 1
        ? fA[Math.max(0, nA - 1)]
        : fB[fB.length - 1];
  const tp = pgX(tip);
  scribe.set(
    mergeP(POSE.sit(), {
      x: 400,
      y: 1700,
      s: 1.05,
      t,
      nHandW: [tp[0] + 4, tp[1] + 3],
      fArm: [40, 70],
      lean: 14,
      look: 0.4,
      lookUp: -0.5,
      nPropA: -50,
    }),
  );
  lamp.set(t);
  tg.reveal(sramp(t, 2.6, 3.4));
  tag.setAttribute("opacity", sramp(t, 2.4, 2.8).toFixed(3));
  const fl = 0.85 + fbm(t * 5, 1) * 0.2;
  lr.set(700, 1000, 1400, fl, ["#fff4e0", "#f0b880", "#7a4a3a", "#2a1610"], 0.4, "#ffa040");
}
