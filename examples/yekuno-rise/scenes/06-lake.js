// @scene id=lake start=22.8 dur=7 bg=#2c3c74
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// Lake Hayq at golden hour: an island with the round church of Saint Stephen among its trees; a reed boat crosses; the camera glides in.
const L = LIGHTS.gold;
const W = 1180; // the waterline
const [lSky, lSun, lFar, lIsl, lWater, lBoat, lReed] = stage(
  svg,
  [0.05, 0.08, 0.3, 0.6, 0.6, 0.8, 1.3],
);
sky(lSky.g, defs, "gold", { y0: -300, y1: W });
cloudBank(lSky.g, defs, 5, -900, 2000, 560, 8, "#ffc08a", 0.5, 0.8);
sunDisc(lSun.g, defs, 300, 1020, 56, "#fff6d8", "#ffb060");
hillBand(
  lFar.g,
  defs,
  3,
  -1200,
  2300,
  W - 40,
  120,
  "#6a5a7a",
  { ...L, key: [0.8, 0.7, 0.8], amb: [0.6, 0.55, 0.7] },
  0.3,
  "#e8a888",
);
hillBand(
  lFar.g,
  defs,
  6,
  -1200,
  2300,
  W - 6,
  60,
  "#4a4a5a",
  { ...L, key: [0.7, 0.62, 0.7], amb: [0.5, 0.45, 0.58] },
  0.4,
  "#d89878",
);
// the water: a gradient, the sun's path, shimmer lines
const wat = `M-1500,${W} H2600 V3200 H-1500 Z`;
el(
  "path",
  {
    d: wat,
    fill: lin(
      defs,
      [
        [0, "#e8a878"],
        [0.12, "#8a6a8a"],
        [0.5, "#3a3a62"],
        [1, "#1e2244"],
      ],
      0,
      0,
      0,
      1,
    ),
  },
  lWater.g,
);
el(
  "ellipse",
  {
    cx: 300,
    cy: W + 260,
    rx: 90,
    ry: 300,
    fill: "#ffd8a0",
    opacity: 0.45,
    filter: `url(#${FX}-blur8)`,
  },
  lWater.g,
);
const R = rng(7);
const shim = Array.from({ length: 60 }, () => ({
  x: -600 + R() * 2200,
  y: W + 10 + Math.pow(R(), 1.6) * 900,
  w: 20 + R() * 80,
  ph: R() * 6,
  e: el(
    "path",
    { stroke: "#ffe2b0", "stroke-width": 2.4, "stroke-linecap": "round", fill: "none" },
    lWater.g,
  ),
}));
// the island with its trees and church, and its reflection
const isl = grp(lIsl.g, { id: `${FX}-isl` });
const iD = `M200,${W} C260,${W - 80} 420,${W - 120} 560,${W - 120} C720,${W - 120} 860,${W - 70} 920,${W} Z`;
const ic = tone("#5a6a3a", L);
shape(isl, iD, celR(defs, ic[0], ic[1], L.ang, 0.6), { w: 3 });
for (let i = 0; i < 7; i++)
  eucalyptus(
    isl,
    defs,
    260 + i * 100 + R() * 30,
    W - 60 - Math.sin((i / 6) * Math.PI) * 50,
    260 + R() * 120,
    L,
    30 + i,
  );
roundChurch(isl, defs, L, 600, W - 112, 0.72);
el(
  "use",
  {
    href: `#${FX}-isl`,
    transform: `translate(0,${2 * W}) scale(1,-1)`,
    opacity: 0.2,
    filter: `url(#${FX}-blur8)`,
  },
  lWater.g,
);
// the boat with a monk paddling
const boatG = grp(lBoat.g);
const boat = tankwa(boatG, defs, L, 0, 0, 0.8);
const monk = person(boatG, defs, L, "monk", { near: "staff", lite: true });
// reeds in the foreground
const reeds = Array.from({ length: 14 }, (_, i) => {
  const c = R() < 0.5 ? "#2a2a1a" : "#3a3a22";
  return {
    x: -260 + i * 110 + R() * 60,
    h: 200 + R() * 520,
    ph: R() * 6,
    e: el(
      "path",
      { fill: "none", stroke: c, "stroke-width": 6 + R() * 3, "stroke-linecap": "round" },
      lReed.g,
    ),
    hd: el("path", { fill: c, stroke: INK, "stroke-width": 1.5 }, lReed.g),
  };
});
const birds = grp(lFar.g);
const flock = Array.from({ length: 6 }, (_, i) => ({
  x: 700 + i * 46,
  y: 760 + (i % 2) * 26,
  ph: R() * 6,
  e: el(
    "path",
    { fill: "none", stroke: "#2a1e28", "stroke-width": 3, "stroke-linecap": "round" },
    birds,
  ),
}));
const gr = grade(svg, defs, "#fff2e0", 0.55);
const layers = [lSky, lSun, lFar, lIsl, lWater, lBoat, lReed];
function render(t) {
  camApply(
    layers,
    camKeys(
      [
        [0, 520, 1180, 1.0],
        [7, 600, 1120, 1.4],
      ],
      t,
    ),
  );
  shim.forEach((s) => {
    const x = s.x + Math.sin(t * 0.8 + s.ph) * 20,
      w = s.w * (0.6 + 0.4 * Math.sin(t * 2 + s.ph));
    s.e.setAttribute("d", `M${x.toFixed(1)},${s.y.toFixed(1)} h${w.toFixed(1)}`);
    s.e.setAttribute("opacity", (0.25 + 0.35 * Math.sin(t * 1.6 + s.ph * 2) ** 2).toFixed(3));
  });
  const bx = -80 + t * 70,
    by = W + 300 + Math.sin(t * 1.4) * 3;
  boatG.setAttribute(
    "transform",
    `translate(${bx.toFixed(1)},${by.toFixed(1)}) rotate(${(Math.sin(t * 1.2) * 1.2).toFixed(2)})`,
  );
  const pad = Math.sin(t * 2.4);
  monk.set(
    mergeP(POSE.sit(), {
      x: 10,
      y: -40,
      s: 0.62,
      t,
      ground: false,
      nArm: [40 + pad * 40, 40],
      fArm: [30 + pad * 40, 50],
      nPropA: 120 + pad * 20,
      lean: 6 + pad * 6,
    }),
  );
  reeds.forEach((r) => {
    const sw = Math.sin(t * 1.3 + r.ph) * 16;
    const tx = r.x + sw,
      ty = 2100 - r.h;
    r.e.setAttribute("d", `M${r.x},2100 Q${r.x + sw * 0.4},${2100 - r.h * 0.6} ${tx},${ty}`);
    // the papyrus umbel: a fan of fine rays
    r.hd.setAttribute(
      "d",
      `M${tx},${ty} L${tx - 34 + sw * 0.3},${ty - 40} Q${tx + sw * 0.3},${ty - 58} ${tx + 34 + sw * 0.3},${ty - 40} Z`,
    );
  });
  flock.forEach((b, i) => {
    const x = b.x - t * 60,
      y = b.y - t * 6 + Math.sin(t + i) * 5,
      w = Math.sin(t * 7 + b.ph) * 7;
    b.e.setAttribute(
      "d",
      `M${x - 12},${y - w} Q${x - 6},${y - 4} ${x},${y} Q${x + 6},${y - 4} ${x + 12},${y - w}`,
    );
  });
}
