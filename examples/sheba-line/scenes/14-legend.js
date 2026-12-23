// @scene id=legend start=84.6 dur=15.4 plate=s14_aksum_dusk
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// Dusk over the stelae of Aksum as the camera pulls away. The honest ending: the golden line breaks, the Bible never
// names the queen, a thousand years separate Solomon from Aksum. LEGEND. And still: 1270 to 1974. Then the end card.
const wash = el(
  "rect",
  {
    x: 0,
    y: 0,
    width: 1080,
    height: 1000,
    fill: lin(
      defs,
      [
        [0, "#140e26", 0.95],
        [0.45, "#2a1838", 0.55],
        [1, "#3a1e3a", 0],
      ],
      0,
      0,
      0,
      1,
    ),
  },
  svg,
);
const G = "#f6d27a",
  INKD = "#2a1410";
const txt = (parent, str, x, y, size, o = {}) => {
  const e = el(
    "text",
    {
      x,
      y,
      "text-anchor": o.anchor || "middle",
      "font-family": o.font || '"EB Garamond", serif',
      "font-size": size,
      "font-weight": o.w || 400,
      fill: o.fill || G,
      stroke: o.stroke === undefined ? INKD : o.stroke,
      "stroke-width": o.sw || size * 0.08,
      "paint-order": "stroke",
      "letter-spacing": o.ls || 0,
      "font-style": o.it ? "italic" : "normal",
    },
    parent,
  );
  e.textContent = str;
  return e;
};
// 1. the golden line, Solomon to Haile Selassie, drawn down and then broken into falling pieces
const vineG = grp(svg);
const NODES = ["Solomon & Makeda", "Menelik I", "Yekuno Amlak · 1270", "Haile Selassie · 1974"];
const VX = 540,
  VY0 = 220,
  VY1 = 1000;
const vinePts = [];
for (let i = 0; i <= 120; i++) {
  const u = i / 120;
  vinePts.push([VX + Math.sin(u * 10) * 46 * Math.sin(u * Math.PI), lerp(VY0, VY1, u)]);
}
const PIECES = 7;
const pieces = [];
for (let k = 0; k < PIECES; k++) {
  const a = Math.floor((k / PIECES) * 120),
    b = Math.floor(((k + 1) / PIECES) * 120) + 1;
  const pts = vinePts.slice(a, b);
  const e = el("path", { fill: G, stroke: "#6a3a10", "stroke-width": 1.2 }, vineG);
  const R = rng(300 + k);
  pieces.push({
    e,
    pts,
    cx: pts[Math.floor(pts.length / 2)][0],
    cy: pts[Math.floor(pts.length / 2)][1],
    vx: (R() - 0.5) * 260,
    rot: (R() - 0.5) * 120,
    d: R() * 0.3,
  });
}
const nodes = NODES.map((n, i) => {
  const y = lerp(VY0, VY1, i / (NODES.length - 1));
  const g = grp(vineG, { opacity: 0 });
  el("circle", { cx: VX, cy: y, r: 16, fill: G, stroke: INKD, "stroke-width": 3 }, g);
  txt(g, n, VX + (i % 2 ? -40 : 40), y + 12, 40, { anchor: i % 2 ? "end" : "start", w: 700 });
  return { g, y, u: i / (NODES.length - 1) };
});
// 2. 1 Kings 10: the queen without a name
const card = grp(svg, { opacity: 0 });
el(
  "rect",
  {
    x: 172,
    y: 532,
    width: 760,
    height: 380,
    fill: "#000",
    opacity: 0.4,
    filter: `url(#${FX}-blur8)`,
  },
  card,
);
parchment(card, defs, 160, 520, 760, 380, { mottle: 0.3 });
line(card, "M182,542 H898 V878 H182 Z", "#7a1a12", 4);
txt(card, "1 Kings 10", 540, 620, 52, { fill: "#7a1a12", stroke: "none", w: 700 });
txt(card, "“And when the queen of Sheba heard", 540, 700, 36, {
  fill: INKD,
  stroke: "none",
  it: true,
});
txt(card, "of the fame of Solomon …”", 540, 748, 36, { fill: INKD, stroke: "none", it: true });
const never = txt(card, "her name is never given", 540, 836, 40, {
  fill: "#b8322a",
  stroke: "none",
  w: 700,
});
// 3. a rough.js timeline: Solomon, then a thousand years, then Aksum
const RC = ROUGH.svg(svg);
const tline = grp(svg, { opacity: 0 });
const tlineN = [];
const rp = (n) => {
  tline.appendChild(n);
  tlineN.push(n);
};
const TY = 760;
rp(RC.line(110, TY, 970, TY, { stroke: G, strokeWidth: 5, roughness: 1.4, seed: 2 }));
rp(RC.line(170, TY - 40, 170, TY + 40, { stroke: G, strokeWidth: 5, roughness: 1.2, seed: 3 }));
rp(RC.line(910, TY - 40, 910, TY + 40, { stroke: G, strokeWidth: 5, roughness: 1.2, seed: 4 }));
rp(
  RC.path(`M180,${TY - 70} Q540,${TY - 190} 900,${TY - 70}`, {
    stroke: "#fbe6b0",
    strokeWidth: 3,
    roughness: 1.6,
    seed: 5,
  }),
);
tlineN.forEach((n) => n.setAttribute("opacity", 0));
const tlineT = [
  txt(tline, "Solomon", 170, TY + 100, 48, { w: 700 }),
  txt(tline, "c. 950 BC", 170, TY + 150, 36, { fill: "#fbe6b0" }),
  txt(tline, "Aksum rises", 910, TY + 100, 48, { w: 700 }),
  txt(tline, "c. 100 AD", 910, TY + 150, 36, { fill: "#fbe6b0" }),
  txt(tline, "≈ 1,000 years", 540, TY - 170, 52, { fill: "#fbe6b0", it: true }),
];
tlineT.forEach((e) => e.setAttribute("opacity", 0));
// 4. the stamp
const stamp = grp(svg, { opacity: 0 });
stamp.appendChild(
  RC.rectangle(-300, -90, 600, 180, {
    stroke: "#e0402e",
    strokeWidth: 10,
    roughness: 2.4,
    seed: 11,
  }),
);
stamp.appendChild(
  RC.rectangle(-282, -72, 564, 144, {
    stroke: "#e0402e",
    strokeWidth: 3,
    roughness: 2.8,
    seed: 12,
  }),
);
txt(stamp, "LEGEND", 0, 40, 120, { fill: "#e0402e", stroke: "none", w: 700, ls: 16 });
// 5. and yet: seven centuries on the throne
const yrs = grp(svg, { opacity: 0 });
txt(yrs, "1270 – 1974", 540, 760, 120, { w: 700, sw: 9 });
txt(yrs, "seven centuries on the throne", 540, 840, 46, { fill: "#fbe6b0", it: true });
// 6. end card
const endG = grp(svg, { opacity: 0 });
el("rect", { x: 0, y: 0, width: 1080, height: 1920, fill: "#0b0608", opacity: 0.82 }, endG);
txt(endG, "The Queen, the King", 540, 700, 80, { w: 700, sw: 6 });
txt(endG, "and the Ark", 540, 796, 80, { w: 700, sw: 6 });
txt(endG, "ክብረ ነገሥት", 540, 900, 56, {
  font: '"Noto Serif Ethiopic", serif',
  w: 700,
  fill: "#fbe6b0",
});
const SRC = [
  "Sources: Kebra Nagast (14th century);",
  "1 Kings 10; Revised Constitution",
  "of Ethiopia (1955), Article 2.",
  "A legend, told as a legend.",
];
SRC.forEach((s, i) => txt(endG, s, 540, 1080 + i * 48, 34, { fill: "#d8c8a8", stroke: "none" }));
const motes = particles(svg, 71, 30, [0, 200, 1080, 1400], {
  r: 2,
  col: "#ffd890",
  vy: -12,
  glow: true,
  flicker: true,
});
const win = (t, a, b, f = 0.4) => sramp(t, a, a + f) * (1 - sramp(t, b - f, b));
function render(t) {
  // 1. the line draws down (0.2..1.6), then breaks (1.9..2.8)
  const draw = sramp(t, 0.2, 1.6),
    brk = sramp(t, 1.9, 2.9);
  vineG.setAttribute("opacity", (sramp(t, 0.1, 0.4) * (1 - sramp(t, 2.6, 3.0))).toFixed(3));
  pieces.forEach((p, k) => {
    const shown = clamp(draw * PIECES - k);
    if (shown <= 0) return p.e.setAttribute("d", "");
    const n = Math.max(2, Math.floor(p.pts.length * shown));
    const b = clamp((brk - p.d) / (1 - p.d));
    const tr =
      b > 0
        ? `translate(${(p.vx * b).toFixed(1)},${(b * b * 420).toFixed(1)}) rotate(${(p.rot * b).toFixed(1)} ${p.cx} ${p.cy})`
        : "";
    p.e.setAttribute("d", pfPath(p.pts.slice(0, n), { size: 12, thinning: 0.3 }));
    p.e.setAttribute("transform", tr);
    p.e.setAttribute("opacity", (1 - b * 0.9).toFixed(3));
  });
  nodes.forEach((nd) =>
    nd.g.setAttribute(
      "opacity",
      (sramp(draw, nd.u * 0.95, nd.u * 0.95 + 0.08) * (1 - brk)).toFixed(3),
    ),
  );
  // 2. the card
  const ck = win(t, 2.8, 4.5);
  card.setAttribute("opacity", ck.toFixed(3));
  card.setAttribute("transform", `translate(0,${((1 - sramp(t, 2.8, 3.3)) * 40).toFixed(1)})`);
  never.setAttribute("opacity", sramp(t, 3.4, 3.8).toFixed(3));
  // 3. the timeline, stroke by stroke
  tline.setAttribute("opacity", win(t, 4.6, 8.0).toFixed(3));
  tlineN.forEach((n, i) =>
    n.setAttribute("opacity", sramp(t, 4.7 + i * 0.35, 4.95 + i * 0.35).toFixed(3)),
  );
  [5.0, 5.2, 5.8, 6.0, 6.6].forEach((a, i) =>
    tlineT[i].setAttribute("opacity", sramp(t, a, a + 0.3).toFixed(3)),
  );
  // 4. LEGEND, stamped
  const sk = sramp(t, 8.3, 8.55);
  stamp.setAttribute("opacity", (sk * (1 - sramp(t, 9.5, 9.8))).toFixed(3));
  stamp.setAttribute(
    "transform",
    `translate(540,760) rotate(-8) scale(${lerp(1.7, 1, sk).toFixed(3)})`,
  );
  // 5. the years
  yrs.setAttribute("opacity", win(t, 9.7, 12.2).toFixed(3));
  // 6. the end card
  endG.setAttribute("opacity", sramp(t, 12.4, 13.2).toFixed(3));
  motes.set(t, 0.6);
}
