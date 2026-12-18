// @scene id=dynasty start=103.5 dur=6.5 bg=#1a1a3a
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// His line: a road of crowns across the highlands, one for each reign, from 1270 to 1974. The camera travels along it.
const L = LIGHTS.gold;
const [lSky, lFar, lRoad, lFx] = stage(svg, [0.1, 0.3, 1, 1]);
sky(lSky.g, defs, "gold", { y0: -200, y1: 1250 });
ambas(lFar.g, defs, 71, -1500, 4400, 1120, 300, "#5a4a7a", "#e0a090", 0.25, L);
fogBand(lFar.g, 1130, 120, "#f0b890", 0.4);
const gc = tone("#8a7a4a", L);
el(
  "rect",
  {
    x: -1500,
    y: 1250,
    width: 9000,
    height: 3000,
    fill: lin(
      defs,
      [
        [0, gc[0]],
        [0.3, gc[1]],
        [1, mixHex(gc[1], "#000", 0.4)],
      ],
      0,
      0,
      0,
      1,
    ),
  },
  lRoad.g,
);
// the road itself, a band going away to the right
line(lRoad.g, "M-400,1600 C800,1560 2400,1540 5200,1520", "#c8a870", 90, { opacity: 0.6 });
// crowns on posts, every 120 px; a few years marked
const N = 34,
  x0 = 300,
  dx = 140;
const crowns = [];
for (let i = 0; i < N; i++) {
  const x = x0 + i * dx,
    y = 1590 - i * 1.2;
  const g = grp(lRoad.g, { transform: `translate(${x},${y})` });
  line(g, "M0,0 V-150", "#4a2e1c", 9);
  el("ellipse", { cx: 0, cy: 2, rx: 30, ry: 7, fill: "#000", opacity: 0.3 }, g);
  const c = grp(g, { transform: "translate(0,-160)" });
  crownDraw(c, defs, L, "yek", 0, 0, 1.7);
  crowns.push(g);
}
const years = [
  [0, "1270"],
  [1, "1285"],
  [N - 1, "1974"],
].map(([i, y]) => {
  const g = grp(lRoad.g);
  const tl = textLine(g, defs, y, x0 + i * dx, 1720, 64, {
    weight: 700,
    fill: "#fff2d0",
    stroke: "#2a1410",
    sw: 4,
    w: 160,
  });
  return { i, tl };
});
const lab = grp(svg);
el("rect", { x: 160, y: 300, width: 760, height: 100, rx: 10, fill: "#1a0e0a", opacity: 0.7 }, lab);
const lt = textLine(lab, defs, "the Solomonic dynasty", 540, 368, 60, {
  weight: 700,
  fill: "#f6e2b0",
  w: 620,
});
const yr = el(
  "text",
  {
    x: 540,
    y: 620,
    "text-anchor": "middle",
    "font-family": '"EB Garamond", serif',
    "font-size": 170,
    "font-weight": 700,
    fill: "#fff2d0",
    stroke: "#2a1410",
    "stroke-width": 6,
    "paint-order": "stroke",
    opacity: 0,
  },
  svg,
);
const gr = grade(svg, defs, "#fff2e6", 0.55);
const layers = [lSky, lFar, lRoad, lFx];
function render(t) {
  const cx = lerp(420, x0 + (N - 1) * dx - 120, sramp(t, 0.6, 6.2));
  camApply(
    layers,
    camKeys(
      [
        [0, 420, 1380, 1.25],
        [6.5, 420, 1380, 1.0],
      ],
      t,
    ).x !== undefined
      ? { x: cx, y: 1420, z: lerp(1.5, 1.3, t / 6.5), r: 0 }
      : null,
  );
  crowns.forEach((g, i) => {
    const k = sramp(t, 0.2 + i * 0.16, 0.5 + i * 0.16);
    g.setAttribute("opacity", k.toFixed(3));
  });
  years.forEach(({ i, tl }) => tl.reveal(sramp(t, 0.4 + i * 0.16, 0.9 + i * 0.16)));
  lt.reveal(sramp(t, 0.4, 1.3));
  yr.textContent = Math.round(lerp(1270, 1974, sramp(t, 0.6, 6.2)));
  yr.setAttribute("opacity", sramp(t, 0.5, 1.0).toFixed(3));
  lab.setAttribute("opacity", (1 - sramp(t, 5.6, 6.3)).toFixed(3));
}
