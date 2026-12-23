// @scene id=crowns start=62.4 dur=12 plate=s12_crowns
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// A hall of crowns, one for each ruler the line claimed. As we walk the colonnade, each crown gets its tag; the big
// caption names the one we are passing. Yekuno Amlak's crown gets a stamp: CLAIMED.
const KINGS = [
  ["Menelik I", "son of Solomon and Makeda · legend"],
  ["Ezana", "king of Aksum · 4th century"],
  ["Kaleb", "king of Aksum · 6th century"],
  ["the Zagwe", "kings outside the line", true],
  ["Yekuno Amlak", "1270 · claimed the line"],
  ["Amda Seyon", "1314 · the Kebra Nagast written down"],
  ["Zara Yaqob", "1434"],
  ["Lebna Dengel", "1508"],
  ["Fasilides", "1632"],
  ["Iyasu I", "1682"],
];
// the dimmed Zagwe crown: a veil over it
const veil = el("circle", { fill: "#0c0608", opacity: 0, filter: `url(#${FX}-blur8)` }, svg);
const tagG = grp(svg);
const tags = KINGS.map(([n, , dim], i) => {
  const g = grp(tagG, { opacity: 0 });
  const tx = el(
    "text",
    {
      "text-anchor": "middle",
      "font-family": '"EB Garamond", serif',
      "font-weight": 700,
      fill: dim ? "#a89a8a" : "#f6d27a",
      stroke: "#1a0c08",
      "paint-order": "stroke",
    },
    g,
  );
  tx.textContent = n;
  const ln = el("path", { stroke: dim ? "#a89a8a" : "#f6d27a", fill: "none", opacity: 0.7 }, g);
  return { g, tx, ln, dim };
});
// CLAIMED: a rough.js stamp
const RC = ROUGH.svg(svg);
const stamp = grp(svg, { opacity: 0 });
stamp.appendChild(
  RC.rectangle(-150, -44, 300, 88, { stroke: "#d8382a", strokeWidth: 6, roughness: 2.2, seed: 5 }),
);
stamp.appendChild(
  RC.rectangle(-140, -36, 280, 72, {
    stroke: "#d8382a",
    strokeWidth: 2.4,
    roughness: 2.6,
    seed: 9,
  }),
);
const stT = el(
  "text",
  {
    x: 0,
    y: 18,
    "text-anchor": "middle",
    "font-family": '"EB Garamond", serif',
    "font-weight": 700,
    "font-size": 54,
    "letter-spacing": 8,
    fill: "#d8382a",
  },
  stamp,
);
stT.textContent = "CLAIMED";
const capG = grp(svg);
const capN = el(
  "text",
  {
    x: 540,
    y: 300,
    "text-anchor": "middle",
    "font-family": '"EB Garamond", serif',
    "font-weight": 700,
    "font-size": 76,
    fill: "#f6d27a",
    stroke: "#2a1410",
    "stroke-width": 6,
    "paint-order": "stroke",
  },
  capG,
);
const capS = el(
  "text",
  {
    x: 540,
    y: 362,
    "text-anchor": "middle",
    "font-family": '"EB Garamond", serif',
    "font-size": 38,
    fill: "#fbe6b0",
    stroke: "#2a1410",
    "stroke-width": 4,
    "paint-order": "stroke",
  },
  capG,
);
const head = textLine(svg, defs, "the line of Solomon, as the book tells it", 540, 170, 34, {
  fill: "#e8d2a0",
  stroke: "#2a1410",
  sw: 3,
  w: 640,
});
const motes = particles(svg, 51, 30, [0, 200, 1080, 1200], {
  r: 2,
  col: "#ffd890",
  vy: -10,
  glow: true,
  flicker: true,
});
let lastCap = -1;
function render(t) {
  let cur;
  tags.forEach((g, i) => {
    const a = anchorAt(TRACK, "crown" + i, t);
    const depth = a[3],
      ppm = a[2];
    const vis = depth > 1.5 && depth < 40 && a[0] > -200 && a[0] < 1280;
    if (!vis) return g.g.setAttribute("opacity", 0);
    const op = sramp(30 - depth, 0, 8) * sramp(depth, 2.5, 5);
    const fs = Math.max(22, Math.min(64, ppm * 0.3));
    const y = a[1] - ppm * 1.0;
    g.tx.setAttribute("x", a[0].toFixed(1));
    g.tx.setAttribute("y", y.toFixed(1));
    g.tx.setAttribute("font-size", fs.toFixed(1));
    g.tx.setAttribute("stroke-width", (fs * 0.12).toFixed(2));
    g.ln.setAttribute("d", `M${a[0]},${y + fs * 0.25} L${a[0]},${a[1] - ppm * 0.32}`);
    g.ln.setAttribute("stroke-width", Math.max(1, fs * 0.05).toFixed(2));
    g.g.setAttribute("opacity", (op * (g.dim ? 0.7 : 1)).toFixed(3));
    if (i === 3) {
      veil.setAttribute("cx", a[0]);
      veil.setAttribute("cy", a[1] - ppm * 0.1);
      veil.setAttribute("r", (ppm * 0.7).toFixed(1));
      veil.setAttribute("opacity", (0.55 * op).toFixed(3));
    }
    if (i === 4) {
      const k = sramp(t, 6.2, 6.5);
      const sc = (ppm / 150) * lerp(1.8, 1, k);
      stamp.setAttribute(
        "transform",
        `translate(${(a[0] + ppm * 0.05).toFixed(1)},${(a[1] - ppm * 0.05).toFixed(1)}) rotate(-12) scale(${sc.toFixed(3)})`,
      );
      stamp.setAttribute("opacity", (k * sramp(depth, 3, 5)).toFixed(3));
    }
  });
  // the big caption follows the narration, not the walk
  cur = t < 3.7 ? 0 : t < 8.4 ? 4 : 5;
  if (cur !== lastCap) {
    capN.textContent = KINGS[cur][0];
    capS.textContent = KINGS[cur][1];
    lastCap = cur;
  }
  const sw = Math.min(...[3.7, 8.4].map((b) => Math.abs(t - b)));
  capG.setAttribute("opacity", (sramp(t, 0.6, 1.2) * sramp(sw, 0, 0.25)).toFixed(3));
  head.reveal(sramp(t, 0.2, 1.4));
  head.g.setAttribute("opacity", (1 - sramp(t, 4, 4.8)).toFixed(3));
  motes.set(t, 0.6);
}
