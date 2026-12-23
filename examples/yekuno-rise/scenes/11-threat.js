// @scene id=threat start=47.8 dur=3.1 bg=#0a0608
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// Close on the Zagwe king in torchlight: his eyes turn, his brow comes down. He has heard about the young lord.
const L = LIGHTS.torch;
const [lW, lK] = stage(svg, [0.6, 1]);
const wl = tone("#3e2030", L);
el("rect", { x: -1400, y: -1400, width: 4000, height: 4400, fill: wl[1] }, lW.g);
texture(lW.g, "M-1400,-1400 H2600 V3000 H-1400 Z", "mottle", 0.7);
const hang = tone("#4e2060", L);
shape(lW.g, "M-100,0 H300 V1600 H-100 Z", celR(defs, hang[0], hang[1], L.ang, 0.6), { w: 3 });
line(lW.g, crossD(70, 18, 100, 700), tone("#d9a43a", L)[0], 7);
const torch = flame(lW.g, defs, 980, 620, 1.6, 3);
const king = person(lK.g, defs, L, "zag", {});
const lr = lightRig(svg, defs, "#2a1420");
const gr = grade(svg, defs, "#fff0e0", 0.8);
const layers = [lW, lK];
function render(t) {
  camApply(
    layers,
    camKeys(
      [
        [0, 540, 900, 1.0],
        [3.1, 560, 860, 1.12],
      ],
      t,
    ),
  );
  // he looks off to the side, then his eyes slide toward us and narrow
  const k = sramp(t, 0.8, 1.6);
  king.set(
    mergeP(POSE.stand(t, 0.3), {
      x: 450,
      y: 2280,
      s: 3.4,
      t,
      nArm: [6, 10],
      fArm: [-4, 10],
      look: lerp(-0.4, 0.8, k),
      brow: lerp(0, -1, sramp(t, 1.2, 2.2)),
      blink: t > 0.5 && t < 0.62 ? 1 : 0,
      mouth: 0,
      tilt: lerp(-3, 2, k),
    }),
  );
  torch.set(t);
  const fl = 0.8 + fbm(t * 6, 2) * 0.3;
  lr.set(640, 860, 1000, fl, ["#fff4e0", "#f0b080", "#7a4050", "#2a1420"], 0.45, "#ff8a30");
}
