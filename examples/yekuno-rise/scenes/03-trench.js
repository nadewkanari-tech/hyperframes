// @scene id=trench start=8.6 dur=4.4 bg=#2a1410
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// Down in the trench: masons on ledges cut in the trench walls strike chisels into the living rock; dust hangs in the light.
// The camera cranes up the facade, past the rim, to the sky.
const L = LIGHTS.church;
const [lSky, lBack, lFac, lMid, lFront, lFx] = stage(svg, [0.4, 0.85, 1, 1, 1.12, 1]);
sky(lSky.g, defs, "day");
cloudBank(lSky.g, defs, 4, -600, 1700, -520, 6, "#ffffff", 0.7, 0.9);
// the back wall of the pit, up to the rim, where the plateau meets the sky
const bw = tone("#9a6248", L);
const rim0 = -300;
const back = `M-900,${rim0} L-300,${rim0 - 14} L200,${rim0 + 6} L700,${rim0 - 10} L1300,${rim0 + 4} L2000,${rim0} V2600 H-900 Z`;
shape(
  lBack.g,
  back,
  lin(
    defs,
    [
      [0, bw[0]],
      [0.15, mixHex(bw[1], "#000", 0.1)],
      [1, mixHex(bw[1], "#000", 0.45)],
    ],
    0,
    0,
    0,
    1,
  ),
  { w: 3 },
);
texture(lBack.g, back, "mottle", 0.6);
line(
  lBack.g,
  `M-900,${rim0} L-300,${rim0 - 14} L200,${rim0 + 6} L700,${rim0 - 10} L1300,${rim0 + 4} L2000,${rim0}`,
  L.rim,
  4,
  { opacity: 0.7 },
);
const R = rng(14);
let strata = "";
for (let i = 0; i < 26; i++)
  strata += `M${-900 + R() * 400},${rim0 + 80 + i * 100 + R() * 30} q${700 + R() * 300},${(R() - 0.5) * 30} ${2600},${(R() - 0.5) * 40} `;
line(lBack.g, strata, mixHex(bw[1], "#000", 0.3), 2.4, { opacity: 0.35 });
for (let i = 0; i < 5; i++)
  acacia(lBack.g, defs, -200 + i * 330 + R() * 60, rim0 + 4, 0.5, L, "#4a6a32", i);
const fac = grp(lFac.g, { transform: "translate(540,1760)" });
rockChurchFacade(fac, defs, L, 520, 1500);
// near walls of the trench, framing the shot, with ledges and masons cutting them back
const Ld = { ...L, key: L.key.map((v) => v * 0.62) };
trenchWall(lFront.g, defs, Ld, 200, -1, -1400, 2600, 7);
trenchWall(lFront.g, defs, Ld, 880, 1, -1400, 2600, 8);
const masons = [];
[
  [200, 1330, 1],
  [880, 1000, -1],
  [200, 640, 1],
].forEach(([x, y, d], i) => {
  const lx = x + d * 70;
  shape(
    lFront.g,
    `M${x - d * 20},${y} H${lx + d * 90} V${y + 34} H${x - d * 20} Z`,
    tone("#8a5a42", Ld)[0],
    { w: 3 },
  );
  const m = person(lFront.g, defs, L, "mason", { near: "mallet", far: "chisel", lite: i > 0 });
  masons.push({ m, x: lx + d * 10, y, d: -d, ph: i * 0.37 });
});
const rays = godRays(lFx.g, defs, 760, -700, 112, 2600, 14, 7, "#fff0c8", 0.26);
const dust = particles(lFx.g, 31, 70, [200, -200, 700, 2000], {
  r: 2.4,
  col: "#ffe8c0",
  vy: -6,
  wob: 14,
});
const puffs = [];
masons.forEach((s) => {
  for (let k = 0; k < 7; k++)
    puffs.push(
      puff(lFront.g, s.x + s.d * 110, s.y - 170, 0.5 + k * 0.72 + s.ph, {
        n: 6,
        col: "#e0c0a0",
        life: 0.9,
        s: 0.7,
      }),
    );
});
const lr = lightRig(svg, defs, "#5a3a3a");
const layers = [lSky, lBack, lFac, lMid, lFront, lFx];
function render(t) {
  camApply(
    layers,
    camKeys(
      [
        [0, 540, 1220, 1.0],
        [1.2, 540, 1150, 1.02],
        [4.4, 540, 80, 1.08],
      ],
      t,
    ),
  );
  masons.forEach((s) => {
    // a strike every 0.72 s: raise, hit (fast), rebound; the swing hits the wall at u=0.5
    const u = (((t - s.ph) % 0.72) + 0.72) % 0.72,
      lift = u < 0.5 ? smooth(u / 0.5) : 1 - Math.pow((u - 0.5) / 0.22, 0.5);
    s.m.set(
      mergeP(POSE.kneel(), {
        x: s.x,
        y: s.y,
        s: 0.7,
        dir: s.d,
        t,
        nArm: [60 + lift * 100, 30 + lift * 40],
        fArm: [80, 66],
        lean: 12,
        look: 0.3,
        nPropA: -20,
      }),
    );
  });
  puffs.forEach((f) => f(t));
  rays.set(t);
  dust.set(t, 0.8);
  lr.set(
    700,
    200 + t * 60,
    1300,
    0.9,
    ["#fff6e0", "#f0c898", "#8a5a50", "#5a3a3a"],
    0.35,
    "#ffd090",
  );
}
