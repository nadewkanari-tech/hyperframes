// @scene id=throne start=78 dur=3.5 bg=#120a08
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// King now: Yekuno on the throne with the sword across his knees. In the shadows two courtiers lean together and whisper. The camera pulls back.
const L = LIGHTS.torch;
const [lWall, lMid, lKing, lFront] = stage(svg, [0.7, 0.9, 1, 1.25]);
const wall = tone("#6a4a3a", L);
el("rect", { x: -1400, y: -1400, width: 4000, height: 4400, fill: wall[1] }, lWall.g);
texture(lWall.g, "M-1400,-1400 H2600 V3000 H-1400 Z", "mottle", 0.6);
const hang = (x, c) => {
  const d = `M${x - 120},140 H${x + 120} V900 L${x},960 L${x - 120},900 Z`;
  const cc = tone(c, L);
  shape(lWall.g, d, celR(defs, cc[0], cc[1], L.ang, 0.62), { w: 3 });
  line(
    lWall.g,
    `M${x - 120},200 H${x + 120} M${x - 120},860 H${x + 120}`,
    tone("#d9a43a", L)[0],
    8,
  );
};
hang(300, "#2f6a45");
hang(780, "#2f6a45");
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
const torches = [
  [100, 760],
  [980, 760],
].map(([x, y], i) => flame(lWall.g, defs, x, y, 1.1, 2 + i));
throne(lKing.g, defs, L, 470, 1520, 1.25);
const yek = person(lKing.g, defs, L, { ...COSTUMES.yek, crown: "yek" }, { near: "sword" });
const c1 = person(lFront.g, defs, L, "lord", { lite: true }),
  c2 = person(lFront.g, defs, L, "priest", { lite: true });
const lr = lightRig(svg, defs, "#24121a");
const gr = grade(svg, defs, "#fff0e0", 0.7);
const layers = [lWall, lMid, lKing, lFront];
function render(t) {
  camApply(
    layers,
    camKeys(
      [
        [0, 520, 1100, 1.5],
        [3.5, 540, 1300, 0.95],
      ],
      t,
    ),
  );
  yek.set(
    mergeP(POSE.sit(), {
      seat: true,
      x: 480,
      y: 1520 - 1.25 * 176,
      s: 1.18,
      t,
      nArm: [34, 56],
      nPropA: 4,
      nWrist: 0,
      fArm: [30, 70],
      look: 0.4,
      lookUp: -0.1,
      blink: t > 1.2 && t < 1.32 ? 1 : 0,
      brow: -0.2,
    }),
  );
  const w = Math.sin(t * 3) * 3;
  c1.set(
    mergeP(POSE.stand(t), {
      x: 40,
      y: 1960,
      s: 1.3,
      t,
      lean: 14 + w,
      look: 0.6,
      nArm: [30, 60],
      mouth: Math.abs(Math.sin(t * 9)) * 0.4,
    }),
  );
  c2.set(
    mergeP(POSE.stand(t + 1), {
      x: 200,
      y: 1980,
      s: 1.3,
      dir: -1,
      t,
      lean: 10,
      look: 0.5,
      tilt: 4,
      nArm: [20, 70],
    }),
  );
  torches.forEach((f) => f.set(t));
  const f = 0.85 + fbm(t * 5, 3) * 0.2;
  lr.set(560, 820, 1300, f, ["#fff4e0", "#f0b888", "#7a4a4a", "#24121a"], 0.45, "#ff9a3a");
}
