// @scene id=title start=0 dur=9.6 plate=s01_aksum_dawn
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// Dawn over the stelae of Aksum. The title writes itself in gold; then the book's name, in Ge'ez and in English.
const sunG = grp(svg, { style: "mix-blend-mode:screen" });
const sg = rad(
  defs,
  [
    [0, "#fff0c8", 0.85],
    [0.3, "#ffc07a", 0.35],
    [1, "#ff9a50", 0],
  ],
  0.5,
  0.5,
  0.5,
);
const sunR = el("circle", { cx: 860, cy: 1060, r: 520, fill: sg }, sunG);
const birds = grp(svg);
const B = [];
for (let i = 0; i < 9; i++) {
  const b = el(
    "path",
    { fill: "none", stroke: "#2a1a24", "stroke-width": 3.2, "stroke-linecap": "round" },
    birds,
  );
  B.push({ e: b, x: -120 - i * 46 - (i % 3) * 30, y: 560 + (i % 4) * 34 + i * 6, ph: i * 0.7 });
}
const titleG = grp(svg);
const tA = textLine(titleG, defs, "The Queen, the King", 540, 300, 84, {
  fill: "#f6d27a",
  weight: 700,
  stroke: "#3a1a10",
  sw: 6,
  w: 820,
});
const tB = textLine(titleG, defs, "and the Ark", 540, 400, 84, {
  fill: "#f6d27a",
  weight: 700,
  stroke: "#3a1a10",
  sw: 6,
  w: 480,
});
const flour = el("path", { fill: "#f6d27a", stroke: "#3a1a10", "stroke-width": 1.5 }, titleG);
const flPts = [];
for (let i = 0; i <= 40; i++) {
  const u = i / 40;
  flPts.push([270 + u * 540, 440 + Math.sin(u * Math.PI * 3) * 10 * Math.sin(u * Math.PI)]);
}
const bookG = grp(svg, { opacity: 0 });
const tG = textLine(bookG, defs, "ክብረ ነገሥት", 540, 560, 64, {
  font: '"Noto Serif Ethiopic", serif',
  weight: 700,
  fill: "#fbe6b0",
  stroke: "#3a1a10",
  sw: 5,
  w: 420,
});
const tE = textLine(bookG, defs, "Kebra Nagast · the Glory of Kings", 540, 630, 40, {
  fill: "#fbe6b0",
  stroke: "#3a1a10",
  sw: 4,
  w: 640,
});
const motes = particles(svg, 5, 40, [0, 700, 1080, 900], {
  r: 2.2,
  col: "#ffe6b0",
  vy: -8,
  glow: true,
});
function render(t) {
  const sk = sramp(t, 0, 9.6);
  sunR.setAttribute("cy", (1080 - sk * 90).toFixed(1));
  sunG.setAttribute("opacity", (0.55 + sk * 0.35).toFixed(3));
  B.forEach((b, i) => {
    const x = b.x + t * 150,
      y = b.y - t * 12 + Math.sin(t * 2 + b.ph) * 8,
      w = Math.sin(t * 9 + b.ph) * 9;
    b.e.setAttribute(
      "d",
      `M${x - 14},${y - w} Q${x - 6},${y - 4} ${x},${y} Q${x + 6},${y - 4} ${x + 14},${y - w}`,
    );
  });
  tA.reveal(sramp(t, 0.5, 2.2));
  tB.reveal(sramp(t, 1.4, 2.8));
  const fl = sramp(t, 2.2, 3.4);
  const n = Math.max(2, Math.round(fl * flPts.length));
  flour.setAttribute(
    "d",
    fl > 0.02
      ? pfPath(flPts.slice(0, n), {
          size: 7,
          thinning: 0.7,
          start: { taper: 30 },
          end: { taper: 30 },
        })
      : "",
  );
  // the book's name comes in on "a book called the Kebra Nagast"
  bookG.setAttribute("opacity", (sramp(t, 5.4, 6.2) * (1 - sramp(t, 8.6, 9.4))).toFixed(3));
  tG.reveal(sramp(t, 5.5, 6.8));
  tE.reveal(sramp(t, 6.6, 7.8));
  titleG.setAttribute("opacity", (1 - sramp(t, 8.6, 9.4)).toFixed(3));
  motes.set(t, 0.7);
}
