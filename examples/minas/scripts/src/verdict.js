// scene verdict v 9.5 #1a120e
// layers: room writer desk book fx dark
/* eslint-disable no-unused-vars -- scene body: mk.py wraps it, and the template reads render() and INK */
// THE VERDICT: a Jesuit at his desk writes the line that stuck.
const INK = true;
const FLOOR = 1660;
el("rect", { x: -900, y: -900, width: 2900, height: 3800, fill: "#4a3424" }, L.room);
el(
  "rect",
  { x: -900, y: -900, width: 2900, height: 3800, fill: `url(#${FX}-hatch)`, opacity: 0.5 },
  L.room,
);
// a shelf of books and a small window
for (let i = 0; i < 14; i++)
  el(
    "path",
    {
      d: `M${-60 + i * 46},${FLOOR - 820} L${-60 + i * 46},${FLOOR - 990 + (i % 3) * 20} L${-24 + i * 46},${FLOOR - 990 + (i % 3) * 20} L${-24 + i * 46},${FLOOR - 820} Z`,
      fill: ["#7a2a2a", "#2a4a6a", "#5a4a2a", "#2f5a3a"][i % 4],
      stroke: OUT,
      "stroke-width": 3,
    },
    L.room,
  );
el(
  "path",
  { d: `M-90,${FLOOR - 820} L600,${FLOOR - 820}`, stroke: "#2a1a10", "stroke-width": 14 },
  L.room,
);
el(
  "path",
  {
    d: `M760,${FLOOR - 1100} L760,${FLOOR - 820} Q860,${FLOOR - 1180} 960,${FLOOR - 820} L960,${FLOOR - 1100} Z`,
    fill: "#1a2440",
    stroke: OUT,
    "stroke-width": 5,
  },
  L.room,
);
el(
  "path",
  {
    d: `M-900,${FLOOR} L2000,${FLOOR} L2000,2900 L-900,2900 Z`,
    fill: "#2a1c14",
    stroke: OUT,
    "stroke-width": 5,
  },
  L.room,
);
// the desk, the open book, the candle
el(
  "path",
  {
    d: `M300,${FLOOR - 220} L960,${FLOOR - 220} L960,${FLOOR} L300,${FLOOR} Z`,
    fill: "#4a3020",
    stroke: OUT,
    "stroke-width": 4,
  },
  L.desk,
);
el(
  "path",
  {
    d: `M330,${FLOOR - 190} L930,${FLOOR - 190} L930,${FLOOR - 40} L330,${FLOOR - 40} Z`,
    fill: "none",
    stroke: "#2a1a10",
    "stroke-width": 4,
  },
  L.desk,
);
el(
  "path",
  {
    d: `M280,${FLOOR - 250} L980,${FLOOR - 250} L980,${FLOOR - 220} L280,${FLOOR - 220} Z`,
    fill: "#6a4a2a",
    stroke: OUT,
    "stroke-width": 4,
  },
  L.desk,
);
const book = el("g", { transform: `translate(500,${FLOOR - 256})` }, L.book);
el(
  "path",
  {
    d: "M-150,0 L0,10 L150,0 L150,-24 L0,-14 L-150,-24 Z",
    fill: "#f2e6cc",
    stroke: OUT,
    "stroke-width": 3.5,
  },
  book,
);
const lines = [];
for (let i = 0; i < 4; i++)
  lines.push(
    el(
      "path",
      { d: `M${-130},${-18 + i * 0} L-20,-12`, stroke: "#3a2a1a", "stroke-width": 2, opacity: 0 },
      book,
    ),
  );
const cand = el("g", { transform: `translate(780,${FLOOR - 250})` }, L.book);
el(
  "rect",
  { x: -12, y: -90, width: 24, height: 90, fill: "#f4ecd8", stroke: OUT, "stroke-width": 3 },
  cand,
);
const fl = el("path", { fill: "#ffd860", stroke: "#c8602a", "stroke-width": 2 }, cand);
const pool = lightPool(svg, L.dark, 560, FLOOR - 400, "#05030a");
// Lobo, seated, quill in hand
drawStool(L.writer, 230, FLOOR).setAttribute("transform", `translate(230,${FLOOR}) scale(1,1.6)`);
const lobo = cast(L.writer, "jesuit", 440);
jesuitCap(lobo);
sitPose(lobo);
const quill = el("g", {}, lobo.hand);
el(
  "path",
  {
    d: "M0,0 L-6,-110 C-30,-90 -34,-40 -8,-10 Z",
    fill: "#f4efe6",
    stroke: OUT,
    "stroke-width": 2.5,
  },
  quill,
);
stamp(tl, "JERÓNIMO LOBO · JESUIT", 0.4, 3.2, 640, 130, 36);
card(
  tl,
  `<div style="font-family:'EB Garamond',serif;font-style:italic;font-weight:700;font-size:60px;line-height:1.14;color:#2a1a10">“Menas was known to have all the bad qualities of his brother, but not any of the good.”</div><div style="font-family:'Playfair Display',serif;font-weight:700;font-size:28px;letter-spacing:0.12em;color:#7a1c14;margin-top:18px">JERÓNIMO LOBO</div>`,
  3.4,
  null,
  "top:1240px;background:#efe3c8;padding:34px 36px 34px;border:4px solid #22140f;box-shadow:10px 12px 0 rgba(0,0,0,0.55);transform:rotate(-1.5deg)",
);
const cam = camPath(world, {
  x: [
    [0, 520],
    [3.2, 470],
    [9.5, 480],
  ],
  y: [
    [0, 1420],
    [3.2, 1420],
    [9.5, 1400],
  ],
  s: [
    [0, 1.1],
    [3.2, 1.3],
    [9.5, 1.42],
  ],
});
function render(t) {
  boilTick(t);
  const h = 30 + Math.sin(t * 13) * 4 + Math.sin(t * 23) * 2;
  fl.setAttribute(
    "d",
    `M0,-90 C-10,-94 -8,${(-90 - h * 0.6).toFixed(1)} 0,${(-90 - h).toFixed(1)} C8,${(-90 - h * 0.6).toFixed(1)} 10,-94 0,-90 Z`,
  );
  pool(860 * flick(t), 0.78, 560, FLOOR - 400);
  place(lobo, 230, FLOOR - 138 + 0.245 * 440, 1, true);
  const scrib = Math.sin(t * 9) * 4 * (t < 7.4 ? 1 : 0);
  poseArm(lobo, 70 + scrib, -60 + scrib);
  upright(quill, 70 + scrib, -60 + scrib, 30);
  poseArm(lobo, 60, -70, 0, true);
  // on "none of the good" he looks up at us, pleased with himself
  const up = keys(t, [
    [7.3, 0],
    [7.8, 1],
  ]);
  lobo.head.setAttribute(
    "transform",
    `rotate(${(-12 + up * 18).toFixed(2)},${lobo.nk[0]},${lobo.nk[1]})`,
  );
  lobo.face.set(blinkAt(t), up > 0.5 ? "sly" : "calm");
  lines.forEach((l, i) => {
    const k = keys(t, [
      [0.6 + i * 0.7, 0],
      [1.2 + i * 0.7, 1],
    ]);
    l.setAttribute(
      "d",
      `M${i < 2 ? -130 : 20},${-16 + (i % 2) * 6} L${((i < 2 ? -130 : 20) + k * 110).toFixed(1)},${-14 + (i % 2) * 6}`,
    );
    l.setAttribute("opacity", k > 0 ? 1 : 0);
  });
  cam(t);
}
