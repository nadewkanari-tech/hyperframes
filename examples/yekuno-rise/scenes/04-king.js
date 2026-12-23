// @scene id=king start=13 dur=5.2 bg=#140a0c
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// The Zagwe court: the old king on his throne under torchlight, priests shaking sistrums, incense rising. A slow dolly in.
const L = LIGHTS.torch;
const [lWall, lMid, lKing, lFront, lFx] = stage(svg, [0.7, 0.9, 1, 1.2, 1]);
// the hall: stone wall, two arches, hangings in purple and gold
const wall = tone("#7a5a48", L);
el("rect", { x: -1400, y: -1400, width: 4000, height: 4400, fill: wall[1] }, lWall.g);
texture(lWall.g, "M-1400,-1400 H2600 V3000 H-1400 Z", "mottle", 0.6);
const R = rng(21);
let blocks = "";
for (let y = -1400; y < 3000; y += 90)
  for (let x = -1400 + ((y / 90) % 2) * 80; x < 2600; x += 160)
    blocks += `M${x},${y} h160 M${x},${y} v90 `;
line(lWall.g, blocks, mixHex(wall[1], "#000", 0.3), 2, { opacity: 0.35 });
[
  [-40, 0.9],
  [1120, 0.9],
].forEach(([x]) => {
  const d = `M${x - 170},1500 V420 Q${x - 170},180 ${x},180 Q${x + 170},180 ${x + 170},420 V1500 Z`;
  shape(lWall.g, d, "#1a0c0e", { w: 4 });
});
const hang = (x) => {
  const d = `M${x - 120},140 H${x + 120} V900 L${x},960 L${x - 120},900 Z`;
  const c = tone("#4e2060", L);
  shape(lWall.g, d, celR(defs, c[0], c[1], L.ang, 0.62), { w: 3 });
  line(
    lWall.g,
    `M${x - 120},200 H${x + 120} M${x - 120},860 H${x + 120}`,
    tone("#d9a43a", L)[0],
    8,
  );
  line(lWall.g, crossD(60, 16, x, 520), tone("#d9a43a", L)[0], 6);
};
hang(300);
hang(780);
// floor
const fl = tone("#5a3a2a", L);
shape(
  lMid.g,
  "M-1400,1500 H2600 V3200 H-1400 Z",
  lin(
    defs,
    [
      [0, fl[0]],
      [1, mixHex(fl[1], "#000", 0.5)],
    ],
    0,
    0,
    0,
    1,
  ),
  { w: 3 },
);
shape(lMid.g, "M120,1500 L960,1500 L1100,1640 L-20,1640 Z", tone("#7a2a2a", L)[0], { w: 2.6 });
// torches on the wall
const torches = [
  [160, 760],
  [920, 760],
].map(([x, y], i) => {
  shape(
    lWall.g,
    `M${x - 8},${y} L${x + 8},${y} L${x + 14},${y + 90} L${x - 14},${y + 90} Z`,
    "#3a2014",
    { w: 2.4 },
  );
  return flame(lWall.g, defs, x, y, 1.1, 7 + i);
});
// the king on his throne, facing right toward his court
throne(lKing.g, defs, L, 470, 1520, 1.25);
const king = person(lKing.g, defs, L, "zag", { far: "staff", sheath: false });
// priests with sistrums, near the camera, facing the king
const priests = [
  [800, 1660, -1, 0],
  [990, 1760, -1, 0.4],
].map(([x, y, d, ph]) => ({
  p: person(lFront.g, defs, L, "priest", { near: "sistrum", lite: true }),
  x,
  y,
  d,
  ph,
}));
const smoke = particles(lFx.g, 8, 40, [700, 600, 300, 1000], {
  r: 10,
  col: "#d8c8c0",
  vy: -40,
  wob: 30,
});
smoke.g.setAttribute("filter", `url(#${FX}-blur8)`);
const embers = particles(lFx.g, 9, 30, [0, 300, 1080, 1400], {
  r: 2,
  col: "#ffc070",
  vy: -30,
  glow: true,
  flicker: true,
});
const lr = lightRig(svg, defs, "#2a1418");
const gr = grade(svg, defs, "#fff0e0", 0.6);
const layers = [lWall, lMid, lKing, lFront, lFx];
function render(t) {
  camApply(
    layers,
    camKeys(
      [
        [0, 560, 1260, 1.12],
        [5.2, 500, 1080, 1.62],
      ],
      t,
    ),
  );
  king.set(
    mergeP(POSE.sit(), {
      seat: true,
      x: 480,
      y: 1520 - 1.25 * 176,
      s: 1.18,
      t,
      fArm: [40, 70],
      fPropA: -90,
      lean: -2,
      look: 0.1,
      blink: t > 2.4 && t < 2.55 ? 1 : 0,
      brow: -0.3,
    }),
  );
  priests.forEach((q) => {
    const sh = Math.sin((t + q.ph) * 14) * 6;
    q.p.set(
      mergeP(POSE.stand(t + q.ph), {
        x: q.x + Math.sin((t + q.ph) * 1.7) * 6,
        y: q.y,
        s: 1.2,
        dir: q.d,
        t,
        nArm: [100 + sh, 40],
        nPropA: -60 + sh * 2,
        tilt: Math.sin((t + q.ph) * 1.7) * 3,
        look: 0.2,
      }),
    );
  });
  torches.forEach((f) => f.set(t));
  smoke.set(t, 0.35);
  embers.set(t, 0.8);
  const fl = 0.85 + fbm(t * 5, 3) * 0.2;
  lr.set(540, 900, 1500, fl, ["#fff4e0", "#f0b888", "#8a5050", "#3a2028"], 0.5, "#ff9a3a");
}
