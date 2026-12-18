// @scene id=constitution start=74.4 dur=10.2 plate=s13_crowns_end
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// The end of the colonnade: the last crowns, the 1955 constitution that wrote the legend into law, and Haile
// Selassie's crown, the last one, its lamp going down.
const KINGS = [
  [10, "Sahle Selassie", "king of Shewa · 1813"],
  [11, "Menelik II", "1889"],
  [12, "Zewditu", "1916"],
  [13, "Haile Selassie I", "1930 – 1974"],
];
const tagG = grp(svg);
const tags = KINGS.map(([k, n, d]) => {
  const g = grp(tagG, { opacity: 0 });
  const tx = el(
    "text",
    {
      "text-anchor": "middle",
      "font-family": '"EB Garamond", serif',
      "font-weight": 700,
      fill: "#f6d27a",
      stroke: "#1a0c08",
      "paint-order": "stroke",
    },
    g,
  );
  tx.textContent = n;
  const sub = el(
    "text",
    {
      "text-anchor": "middle",
      "font-family": '"EB Garamond", serif',
      fill: "#fbe6b0",
      stroke: "#1a0c08",
      "paint-order": "stroke",
    },
    g,
  );
  sub.textContent = d;
  const ln = el("path", { stroke: "#f6d27a", fill: "none", opacity: 0.7 }, g);
  return { k, g, tx, sub, ln };
});
// the parchment: Article 2 of the 1955 constitution
const card = grp(svg, { opacity: 0 });
const CX = 120,
  CY = 470,
  CW = 840,
  CH = 600;
el(
  "rect",
  {
    x: CX + 14,
    y: CY + 18,
    width: CW,
    height: CH,
    fill: "#000",
    opacity: 0.45,
    filter: `url(#${FX}-blur8)`,
  },
  card,
);
parchment(card, defs, CX, CY, CW, CH, { mottle: 0.3 });
line(card, `M${CX + 22},${CY + 22} H${CX + CW - 22} V${CY + CH - 22} H${CX + 22} Z`, "#7a1a12", 4);
line(card, `M${CX + 34},${CY + 34} H${CX + CW - 34} V${CY + CH - 34} H${CX + 34} Z`, "#c89a3a", 2);
const T = (str, y, size, o = {}) => {
  const e = el(
    "text",
    {
      x: 540,
      y,
      "text-anchor": "middle",
      "font-family": '"EB Garamond", serif',
      "font-size": size,
      "font-weight": o.w || 400,
      fill: o.fill || "#2a1410",
      "font-style": o.it ? "italic" : "normal",
    },
    card,
  );
  e.textContent = str;
  return e;
};
T("Revised Constitution of Ethiopia · 1955", CY + 96, 40, { w: 700, fill: "#7a1a12" });
T("Article 2", CY + 148, 34, { w: 700 });
const Q = [
  "“The Imperial dignity shall remain",
  "perpetually attached to the line of",
  "Haile Selassie I, … whose line descends",
  "without interruption from the dynasty",
  "of Menelik I, son of the Queen of Ethiopia,",
  "the Queen of Sheba, and King Solomon",
  "of Jerusalem.”",
];
const qEls = Q.map((s, i) => T(s, CY + 222 + i * 50, 35, { it: true }));
// hand-drawn underlines (perfect-freehand) under the claim
const UL = [
  [4, 205, 875],
  [5, 250, 830],
].map(([row, x0, x1], k) => {
  const e = el("path", { fill: "#b8322a", opacity: 0.85 }, card);
  const pts = [];
  for (let i = 0; i <= 40; i++) {
    const u = i / 40;
    pts.push([lerp(x0, x1, u), CY + 222 + row * 50 + 12 + Math.sin(u * 9 + k) * 2.2 - u * 3]);
  }
  return { e, pts, k };
});
const capG = grp(svg, { opacity: 0 });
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
capN.textContent = "Haile Selassie I";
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
capS.textContent = "1930 – 1974 · the last emperor";
// the last lamp goes down: darkness closes in on the hall
const dark = el(
  "rect",
  { x: 0, y: 0, width: 1080, height: 1920, fill: "#050203", opacity: 0 },
  svg,
);
const halo = el(
  "circle",
  {
    r: 90,
    fill: "#ffd890",
    opacity: 0,
    filter: `url(#${FX}-glow2)`,
    style: "mix-blend-mode:screen",
  },
  svg,
);
const motes = particles(svg, 61, 26, [0, 200, 1080, 1200], {
  r: 2,
  col: "#ffd890",
  vy: -10,
  glow: true,
  flicker: true,
});
function render(t) {
  const cardK = sramp(t, 3.4, 4.0) * (1 - sramp(t, 6.9, 7.4));
  tags.forEach((g) => {
    const a = anchorAt(TRACK, "crown" + g.k, t);
    const depth = a[3],
      ppm = a[2];
    if (!(depth > 1.5 && depth < 40 && a[0] > -200 && a[0] < 1280))
      return g.g.setAttribute("opacity", 0);
    const op = sramp(30 - depth, 0, 8) * sramp(depth, 2.5, 5) * (1 - cardK);
    const fs = Math.max(22, Math.min(64, ppm * 0.3));
    const y = a[1] - ppm * 1.0;
    g.tx.setAttribute("x", a[0].toFixed(1));
    g.tx.setAttribute("y", (y - fs * 0.7).toFixed(1));
    g.tx.setAttribute("font-size", fs.toFixed(1));
    g.tx.setAttribute("stroke-width", (fs * 0.12).toFixed(2));
    g.sub.setAttribute("x", a[0].toFixed(1));
    g.sub.setAttribute("y", y.toFixed(1));
    g.sub.setAttribute("font-size", (fs * 0.6).toFixed(1));
    g.sub.setAttribute("stroke-width", (fs * 0.07).toFixed(2));
    g.ln.setAttribute("d", `M${a[0]},${y + fs * 0.2} L${a[0]},${a[1] - ppm * 0.32}`);
    g.ln.setAttribute("stroke-width", Math.max(1, fs * 0.05).toFixed(2));
    g.g.setAttribute("opacity", op.toFixed(3));
    if (g.k === 13) {
      const lamp = 1 - sramp(t, 9.2, 9.9);
      halo.setAttribute("cx", a[0]);
      halo.setAttribute("cy", a[1] - ppm * 0.2);
      halo.setAttribute("r", (ppm * 0.9).toFixed(1));
      halo.setAttribute("opacity", (0.35 * sramp(t, 7.2, 8.0) * lamp).toFixed(3));
    }
  });
  // the card rises in, the claim gets underlined
  card.setAttribute("opacity", cardK.toFixed(3));
  card.setAttribute(
    "transform",
    `translate(0,${((1 - sramp(t, 3.4, 4.1)) * 60).toFixed(1)}) rotate(${(-1.2 + sramp(t, 3.4, 4.1) * 0.8).toFixed(2)} 540 770)`,
  );
  UL.forEach((u) => {
    const uk = sramp(t, 4.6 + u.k * 0.7, 5.3 + u.k * 0.7);
    const n = Math.max(2, Math.floor(u.pts.length * uk));
    u.e.setAttribute("d", uk > 0.01 ? pfPath(u.pts.slice(0, n), { size: 6, thinning: 0.5 }) : "");
  });
  capG.setAttribute("opacity", (sramp(t, 7.3, 7.9) * (1 - sramp(t, 9.6, 10.1))).toFixed(3));
  dark.setAttribute("opacity", (0.3 * cardK + 0.85 * sramp(t, 9.3, 10.2)).toFixed(3));
  motes.set(t, 0.6 * (1 - sramp(t, 9.2, 10)));
}
