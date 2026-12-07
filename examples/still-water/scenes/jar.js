// @scene id=jar fx=j dur=18 bg=#05080f
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// Hiwot goes to the water jar. In the water, her father's face is screaming. Behind her, the man by the fire stands up.
const CUT1 = 6.4,
  CUT2 = 11.8,
  SCARE = 16.4;
const A = el("g", {}, world); // the room
const B = el("g", {}, world); // down into the jar
const FLOOR = 1500;
// --- A
const hut = drawHutInside(A, FLOOR);
hut.open(0);
const SHG = el("g", { opacity: 0 }, hut.wall);
const shadow = drawThing(SHG, 1.0);
const fireG = el("g", { transform: `translate(520,${FLOOR + 150})` }, A);
const fire = drawFire(fireG, 1.3);
drawJar(A, 120, FLOOR + 150, 0.78);
drawStool(A, 720, FLOOR + 160);
const tes = cast(A, "tesfayeWet", 450);
const grin = addGrin(tes);
const glint = addGlint(tes, "#cfe8ff");
const hiwot = cast(A, "hiwot", 270);
const poolA = lightPool(svg, el("g", {}, A), 520, FLOOR + 60, "#05030a");
// --- B: the jar's mouth, from above
el("rect", { x: -900, y: -900, width: 2900, height: 3800, fill: "#1a0e08" }, B);
el("circle", { cx: 540, cy: 1060, r: 520, fill: "#7e4426", stroke: OUT, "stroke-width": 8 }, B);
el("circle", { cx: 540, cy: 1060, r: 520, fill: `url(#${FX}-hatch)`, opacity: 0.5 }, B);
el("circle", { cx: 540, cy: 1060, r: 430, fill: "#5a2e18", stroke: OUT, "stroke-width": 6 }, B);
const cid = `${FX}-mouth`;
el("circle", { cx: 540, cy: 1060, r: 390 }, el("clipPath", { id: cid }, B));
const IN = el("g", { "clip-path": `url(#${cid})` }, B);
el("rect", { x: 0, y: 500, width: 1080, height: 1200, fill: WATER.deep }, IN);
const FG = el("g", {}, IN);
const handsG = el("g", {}, IN);
const palms = [-1, 1].map((sd) => {
  const P = el("g", {}, handsG);
  const r = drawReach(P, 0.55, "#4e5a5e");
  return { P, r, sd };
});
const face = drawFaceFront(FG, 1.15, {
  skin: "#4a5256",
  hair: "#0c1214",
  beard: true,
  white: "#c8ccc4",
  iris: "#05080f",
});
const veil = el(
  "rect",
  { x: 0, y: 500, width: 1080, height: 1200, fill: "#0a1220", opacity: 0.4 },
  IN,
);
const surf = drawWater(IN, 600, {
  ripplesOnly: true,
  x0: 100,
  x1: 1000,
  spread: 900,
  n: 30,
  seed: 3,
  ripple: "#8a9cbe",
});
el("circle", { cx: 540, cy: 1060, r: 390, fill: "none", stroke: OUT, "stroke-width": 6 }, B);
// her own small reflection's hair at the top edge: she is the one looking in
// --- the scare and the black, outside the camera
const scare = el("g", { opacity: 0 }, UI);
drawScare(el("g", { transform: "translate(540,1020)" }, scare));
const flash = el(
  "rect",
  { x: 0, y: 0, width: 1080, height: 1920, fill: "#e8e0d0", opacity: 0 },
  UI,
);
const black = el("rect", { x: 0, y: 0, width: 1080, height: 1920, fill: "#000", opacity: 0 }, UI);
function render(t) {
  boilTick(t);
  const inB = t >= CUT1 && t < CUT2;
  A.setAttribute("display", inB ? "none" : "inline");
  B.setAttribute("display", inB ? "inline" : "none");
  // --- the room
  const stand = keys(t, [
    [13.9, 0],
    [14.4, 1],
  ]);
  const tall = keys(t, [
    [14.2, 1],
    [15.8, 1.32],
  ]);
  const dim = keys(t, [
    [13.8, 1],
    [15.6, 0.45],
  ]);
  fire(t, dim);
  // the father on the stool: sitting, then standing, then taller than a man
  tes.P.setAttribute(
    "transform",
    `translate(720,${(FLOOR + 160 + (1 - stand) * 112).toFixed(1)}) scale(1,${tall.toFixed(3)})`,
  );
  if (stand < 0.5) sitPose(tes);
  else tes.legs.forEach((L, i) => poseLeg(tes, i, (1 - stand) * 60, 0));
  poseArm(tes, 30 - stand * 24, -60 + stand * 56);
  poseArm(tes, 26 - stand * 22, -60 + stand * 56, 0, true);
  tes.face.set(0, "calm");
  grin(
    keys(t, [
      [13.9, 0.3],
      [15.0, 1],
    ]),
    1,
  );
  glint(
    keys(t, [
      [13.9, 0.5],
      [14.6, 1],
    ]),
  );
  tes.head.setAttribute(
    "transform",
    `rotate(${(
      8 +
      keys(t, [
        [14.6, 0],
        [16, 10],
      ])
    ).toFixed(2)},${tes.nk[0]},${tes.nk[1]})`,
  );
  SHG.setAttribute(
    "opacity",
    (
      keys(t, [
        [0, 0.35],
        [13.9, 0.4],
        [15.4, 0.85],
      ]) * flick(t)
    ).toFixed(3),
  );
  SHG.setAttribute(
    "transform",
    `translate(800,${FLOOR + 40}) scale(${(0.95 + stand * 0.25).toFixed(3)},${(0.9 + stand * 0.45).toFixed(3)})`,
  );
  shadow.set({
    fold: 0.45 - stand * 0.4,
    sink: 0,
    armA: [20 + stand * 50, -30],
    armB: [10 + stand * 30, -20],
    head: stand * 14,
    eye: stand,
    grin: stand,
  });
  // Hiwot: up from the fire, to the jar, and she looks in
  const go = keys(t, [
    [0.3, 0],
    [2.4, 1],
  ]);
  const peer = keys(t, [
    [4.6, 0],
    [5.6, 1],
  ]);
  const turnBack = keys(t, [
    [15.0, 0],
    [15.8, 1],
  ]);
  const hx = 330 - go * 120;
  hiwot.P.setAttribute("transform", `translate(${hx.toFixed(1)},${FLOOR + 190}) scale(1,1)`);
  walkPose(hiwot, t, go > 0 && go < 1 ? 1 : 0, 6);
  hiwot.body.setAttribute(
    "transform",
    `rotate(${(-peer * 18).toFixed(2)},0,${(-270 * 0.49).toFixed(1)})`,
  );
  poseArm(hiwot, 20 + peer * 50, -30 - peer * 30);
  poseArm(hiwot, 16 + peer * 40, -30 - peer * 30, 0, true);
  hiwot.head.setAttribute(
    "transform",
    `rotate(${(-peer * 22 + turnBack * 30).toFixed(2)},${hiwot.nk[0]},${hiwot.nk[1]})`,
  );
  hiwot.face.set(t > CUT2 ? 0 : blinkAt(t, 0.4), t > 6 ? "fear" : "calm");
  poolA(1000 * flick(t) * (0.5 + 0.5 * dim), 0.88 + (1 - dim) * 0.1);
  // --- the jar: her father's face comes up out of the dark, screaming, his hands on the underside of the water
  const up = keys(t, [
    [6.8, 0],
    [8.0, 1],
  ]);
  const scream = keys(t, [
    [8.2, 0],
    [9.2, 1],
  ]);
  FG.setAttribute("opacity", (up * 0.85).toFixed(3));
  FG.setAttribute(
    "transform",
    `translate(540,${(1080 + (1 - up) * 60).toFixed(1)}) scale(${(0.8 + up * 0.2 + scream * 0.06).toFixed(3)})`,
  );
  face.set({ open: 1.25, lookY: -1, pupil: 0.55, fear: 1, mouth: ["calm", "scream", scream] });
  palms.forEach((p, i) => {
    p.P.setAttribute(
      "transform",
      `translate(${540 + p.sd * 230},${1380 + (1 - up) * 160}) rotate(${p.sd * 18})`,
    );
    p.r(
      keys(t, [
        [8.4, 0],
        [9.4, 0.62],
      ]) *
        (0.95 + 0.05 * Math.sin(t * 9 + i)),
      0.1,
      p.sd * 0.2,
    );
  });
  veil.setAttribute("opacity", (0.45 - up * 0.15).toFixed(3));
  surf(t, 0.6);
  // --- the scare, then black
  const s = t - SCARE;
  const on = s >= 0 && s < 0.62;
  scare.setAttribute("opacity", on ? 1 : 0);
  if (on) {
    const z = 0.3 + (1 - Math.exp(-s * 26)) * 1.25 + s * 0.5;
    scare.setAttribute(
      "transform",
      `translate(540,1020) scale(${z.toFixed(3)}) translate(-540,-1020)`,
    );
  }
  flash.setAttribute("opacity", on ? (0.7 * Math.exp(-s * 5)).toFixed(3) : 0);
  black.setAttribute("opacity", s >= 0.62 ? 1 : 0);
  // --- the camera
  const shake = t > 9 && t < CUT2 ? 4 : 0;
  if (inB)
    camSet(
      world,
      540 + Math.sin(t * 61) * shake,
      spl(t, [
        [CUT1, 1060],
        [CUT2, 1080],
      ]) +
        Math.cos(t * 47) * shake,
      spl(t, [
        [CUT1, 0.95],
        [CUT2, 1.5],
      ]),
    );
  else if (t < CUT1)
    camSet(
      world,
      spl(t, [
        [0, 420],
        [CUT1, 220],
      ]),
      spl(t, [
        [0, 1420],
        [CUT1, 1440],
      ]),
      spl(t, [
        [0, 1.2],
        [CUT1, 1.75],
      ]),
    );
  else {
    const [fx, fy] = toWorld(tes.head0, 0, 0);
    camSet(
      world,
      spl(t, [
        [CUT2, 420],
        [14, 470],
        [16.4, fx - 40],
      ]),
      spl(t, [
        [CUT2, 1380],
        [14, 1360],
        [16.4, fy + 120],
      ]),
      spl(t, [
        [CUT2, 1.0],
        [14, 1.08],
        [16.4, 1.75],
      ]),
    );
  }
}
