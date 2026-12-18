// @scene id=parents start=38.9 dur=3.8 bg=#06080f
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// Night by the lake. Yekuno sits at a fire; in the smoke above it two faceless figures are sketched (rough.js) — a father, a mother —
// and drift apart into the smoke before they can be made out.
const L = LIGHTS.moon;
const Lf = LIGHTS.torch;
const [lSky, lFar, lGround, lAct, lSmoke] = stage(svg, [0.1, 0.3, 1, 1, 0.8]);
sky(lSky.g, defs, "night", { y0: -300, y1: 1300 });
moonDisc(lSky.g, defs, 820, 300, 50);
hillBand(lFar.g, defs, 2, -1500, 2600, 1290, 60, "#1a2238", L, 0.3, "#5a6a9a");
el(
  "rect",
  {
    x: -2000,
    y: 1300,
    width: 6000,
    height: 400,
    fill: lin(
      defs,
      [
        [0, "#2a3658"],
        [1, "#0e1428"],
      ],
      0,
      0,
      0,
      1,
    ),
  },
  lFar.g,
);
el(
  "ellipse",
  {
    cx: 820,
    cy: 1380,
    rx: 40,
    ry: 90,
    fill: "#c8d4ff",
    opacity: 0.25,
    filter: `url(#${FX}-blur8)`,
  },
  lFar.g,
);
const gD = "M-1500,1560 C0,1540 1000,1550 2600,1570 V3200 H-1500 Z";
shape(
  lGround.g,
  gD,
  lin(
    defs,
    [
      [0, "#3a3028"],
      [1, "#0e0a08"],
    ],
    0,
    0,
    0,
    1,
  ),
  { w: 3 },
);
grassTufts(lGround.g, 6, -800, 2000, 1570, 70, "#14100c", 26, 2.2);
// the fire: stones, logs, flames
const fx = 560,
  fy = 1600;
for (let i = 0; i < 7; i++)
  el(
    "ellipse",
    {
      cx: fx - 90 + i * 30,
      cy: fy + 4,
      rx: 18,
      ry: 11,
      fill: "#4a4044",
      stroke: INK,
      "stroke-width": 2,
    },
    lAct.g,
  );
line(
  lAct.g,
  `M${fx - 60},${fy - 4} L${fx + 50},${fy - 24} M${fx - 50},${fy - 24} L${fx + 60},${fy - 4}`,
  "#3a2014",
  12,
);
const fire = flame(lAct.g, defs, fx, fy - 10, 1.9, 4);
const yek = person(lAct.g, defs, Lf, "yek", { sheath: true });
// the sketched parents, in the smoke
const rc = ROUGH.svg(svg);
const sil = grp(lSmoke.g, { style: "mix-blend-mode:screen" });
const fig = (x, y, woman, seed) => {
  const g = grp(sil);
  const head = rc.circle(x, y, 90, {
    stroke: "#e8d8c0",
    strokeWidth: 2.4,
    roughness: 1.6,
    fill: "#e8d8c0",
    fillStyle: "hachure",
    hachureGap: 7,
    seed,
  });
  const body = woman
    ? `M${x - 30},${y + 50} C${x - 80},${y + 120} ${x - 100},${y + 300} ${x - 110},${y + 420} L${x + 110},${y + 420} C${x + 100},${y + 300} ${x + 80},${y + 120} ${x + 30},${y + 50} Z`
    : `M${x - 40},${y + 50} L${x - 90},${y + 110} L${x - 70},${y + 420} L${x + 70},${y + 420} L${x + 90},${y + 110} L${x + 40},${y + 50} Z`;
  const b = rc.path(body, {
    stroke: "#e8d8c0",
    strokeWidth: 2.4,
    roughness: 1.8,
    fill: "#e8d8c0",
    fillStyle: "hachure",
    hachureGap: 9,
    hachureAngle: woman ? 50 : -40,
    seed: seed + 1,
  });
  g.appendChild(head);
  g.appendChild(b);
  const q = el(
    "text",
    {
      x,
      y: y + 22,
      "text-anchor": "middle",
      "font-family": '"EB Garamond", serif',
      "font-size": 72,
      "font-weight": 700,
      fill: "#ffe0b0",
    },
    g,
  );
  q.textContent = "?";
  return g;
};
const father = fig(440, 820, false, 3),
  mother = fig(680, 840, true, 9);
// smoke: soft columns rising from the fire, curling
const smokeG = grp(lSmoke.g);
const smk = Array.from({ length: 9 }, (_, i) => ({
  ph: i / 9,
  e: el("ellipse", { fill: "#7a7a8a", filter: `url(#${FX}-fog)` }, smokeG),
}));
const sparks = particles(lAct.g, 7, 26, [480, 1000, 160, 600], {
  r: 2.2,
  col: "#ffc070",
  vy: -90,
  wob: 20,
  glow: true,
  flicker: true,
});
const lr = lightRig(svg, defs, "#2a3458");
const layers = [lSky, lFar, lGround, lAct, lSmoke];
function render(t) {
  camApply(
    layers,
    camKeys(
      [
        [0, 620, 1240, 1.25],
        [3.8, 600, 1120, 1.4],
      ],
      t,
    ),
  );
  fire.set(t);
  yek.set(
    mergeP(POSE.sit(), {
      x: 800,
      y: 1600,
      s: 1.05,
      dir: -1,
      t,
      nArm: [40, 80],
      fArm: [36, 84],
      lean: 6,
      look: 0.2,
      lookUp: 0.6,
      blink: t > 1.7 && t < 1.82 ? 1 : 0,
    }),
  );
  // sketched in, then pulled apart by the smoke
  const kin = sramp(t, 0.3, 1.2),
    kout = sramp(t, 2.3, 3.6);
  [father, mother].forEach((g, i) => {
    const dx = (i ? 1 : -1) * kout * 140,
      dy = -kout * 220 - t * 10;
    g.setAttribute(
      "transform",
      `translate(${dx.toFixed(1)},${dy.toFixed(1)}) rotate(${((i ? 1 : -1) * kout * 8).toFixed(2)} ${i ? 680 : 440} 1000)`,
    );
    g.setAttribute("opacity", (kin * (1 - kout) * (0.75 + 0.1 * Math.sin(t * 7 + i))).toFixed(3));
  });
  smk.forEach((q, i) => {
    const u = (q.ph + t * 0.16) % 1;
    q.e.setAttribute("cx", (fx + Math.sin(u * 7 + i) * 60 * u).toFixed(1));
    q.e.setAttribute("cy", (fy - 80 - u * 1100).toFixed(1));
    q.e.setAttribute("rx", (60 + u * 160).toFixed(1));
    q.e.setAttribute("ry", (80 + u * 120).toFixed(1));
    q.e.setAttribute("opacity", (0.4 * Math.sin(u * Math.PI)).toFixed(3));
  });
  sparks.set(t, 1);
  const fl = 0.8 + fbm(t * 6, 4) * 0.3;
  lr.set(620, 1300, 1200, fl, ["#fff4e0", "#f0b070", "#6a5a7a", "#2a3458"], 0.55, "#ff8a30");
}
