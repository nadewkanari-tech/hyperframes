// @scene id=malot start=50.9 dur=5.1 bg=#04060f
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// Mount Malot by moonlight: a prison hut on the flat summit, a guard's torch going by. A rope down the cliff; Yekuno climbs down,
// drops the last stretch and runs into the dark.
const L = LIGHTS.moon;
const [lSky, lFar, lCliff, lAct, lFront] = stage(svg, [0.1, 0.3, 1, 1, 1.25]);
sky(lSky.g, defs, "night", { y0: -900, y1: 1600 });
moonDisc(lSky.g, defs, 260, 200, 60);
cloudBank(lSky.g, defs, 9, -800, 1900, 380, 6, "#5a6a9a", 0.4, 0.8);
ambas(lFar.g, defs, 31, -1200, 2400, 1500, 600, "#1e2846", "#3a4a72", 0.3, L, { rimK: 0.35 });
// the cliff of Malot: a sheer face on the right, the summit at y=240
const TOP = 240,
  foot = 1720;
const cl = tone("#4a4a62", L);
const cD = `M520,${TOP} L560,${TOP + 200} L540,${TOP + 600} L570,${TOP + 1000} L548,${foot} L2600,${foot} L2600,${TOP} Z`;
shape(
  lCliff.g,
  cD,
  lin(
    defs,
    [
      [0, cl[0]],
      [0.4, cl[1]],
      [1, mixHex(cl[1], "#000", 0.4)],
    ],
    0,
    0,
    1,
    0,
  ),
  { w: 3.6 },
);
texture(lCliff.g, cD, "tex", 0.4);
let cols = "";
for (let x = 620; x < 1400; x += 46 + (x % 7) * 4) cols += `M${x},${TOP + 10} L${x + 8},${foot} `;
line(lCliff.g, cols, "#22243a", 3, { opacity: 0.55 });
let cr = "";
const R = rng(5);
for (let i = 0; i < 40; i++)
  cr += `M${600 + R() * 600},${TOP + R() * 1400} l${(R() - 0.5) * 30},${60 + R() * 120} `;
line(lCliff.g, cr, "#1a1a2a", 2.4, { opacity: 0.5 });
line(
  lCliff.g,
  `M520,${TOP} L560,${TOP + 200} L540,${TOP + 600} L570,${TOP + 1000} L548,${foot}`,
  L.rim,
  3,
  { opacity: 0.5 },
);
// the summit: a hut and a guard with a torch
const hut = grp(lCliff.g);
shape(hut, `M700,${TOP} V${TOP - 100} H900 V${TOP} Z`, tone("#6a5a4a", L)[1], { w: 3 });
shape(hut, `M680,${TOP - 96} L800,${TOP - 200} L920,${TOP - 96} Z`, tone("#7a6a3a", L)[1], {
  w: 3,
});
const guard = person(lCliff.g, defs, L, "solP", { near: "torch", far: "spear", lite: true });
const gFire = flame(lCliff.g, defs, 0, 0, 0.6, 2);
// the rope
const rope = el(
  "path",
  { fill: "none", stroke: "#a08a6a", "stroke-width": 5, "stroke-linecap": "round" },
  lAct.g,
);
el("rect", { x: -1500, y: foot, width: 5000, height: 2000, fill: "#0c1020" }, lAct.g);
grassTufts(lAct.g, 4, -1000, 2000, foot + 10, 90, "#05070e", 30, 2.4);
const yek = person(lAct.g, defs, L, "yek", { sheath: true });
const gr = grade(svg, defs, "#d8e0ff", 0.6);
const layers = [lSky, lFar, lCliff, lAct, lFront];
const rx = 540;
function render(t) {
  // the climber: down the rope until 3.1 s, a drop, a landing crouch, then the run to the left
  let x = rx - 14,
    y,
    P;
  if (t < 3.1) {
    y = lerp(TOP + 120, foot - 360, smooth(t / 3.1));
    P = mergeP(POSE.climb(t * 1.4), {
      x,
      y,
      s: 0.85,
      dir: 1,
      t,
      look: 0.2,
      lookUp: -0.5,
      wind: 0.3,
    });
  } else if (t < 3.45) {
    const u = (t - 3.1) / 0.35;
    y = lerp(foot - 360, foot, u * u);
    P = mergeP(POSE.stand(t), {
      x,
      y,
      s: 0.85,
      dir: -1,
      t,
      nArm: [150, 20],
      fArm: [140, 20],
      legs: { n: [20, 30], f: [-10, 30] },
      wind: 0.8,
      look: 0.3,
    });
  } else if (t < 3.75) {
    y = foot;
    P = mergeP(POSE.kneel(), { x, y, s: 0.85, dir: -1, t, lean: 20, look: 0.6 });
  } else {
    const u = t - 3.75;
    x = rx - 14 - u * 420;
    y = foot;
    P = mergeP(POSE.run(u * 1.7), { x, y, s: 0.85, dir: -1, t, wind: 0.9, mouth: 0.4 });
  }
  yek.set(P);
  const sway = Math.sin(t * 2.2) * 6 * (t < 3.1 ? 1 : 0.3);
  rope.setAttribute(
    "d",
    `M${rx},${TOP} C${rx + 4},${TOP + 400} ${rx + sway},${foot - 700} ${rx + sway * 2},${foot - 300}`,
  );
  // the guard walks the edge of the summit with his torch
  const gx = 980 - Math.sin(t * 0.5) * 150;
  guard.set(
    mergeP(POSE.walk(t * 0.8, 0.8), {
      x: gx,
      y: TOP,
      s: 0.42,
      dir: t < 3 ? -1 : 1,
      t,
      nArm: [60, 40],
    }),
  );
  gFire.g.setAttribute(
    "transform",
    `translate(${(gx + (t < 3 ? -1 : 1) * 30).toFixed(1)},${TOP - 150}) scale(0.5)`,
  );
  gFire.set(t);
  const cy = t < 3.1 ? lerp(TOP + 300, foot - 300, smooth(t / 3.1)) : foot - 300;
  camApply(
    layers,
    camKeys(
      [
        [0, 600, 520, 1.15],
        [3.1, 600, 1300, 1.2],
        [5.1, 420, 1400, 1.12],
      ],
      t,
    ),
  );
}
