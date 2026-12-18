// @scene id=sanctuary start=68.7 dur=4.9 bg=#1a1a3a
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// Dusk. The Zagwe king runs up the steps into a church; his crown falls and rolls down the steps. The doors close.
// Green-sashed soldiers reach the steps. The crown comes to rest; the light goes.
const L = LIGHTS.dusk;
const [lSky, lFar, lCh, lAct, lFront] = stage(svg, [0.05, 0.3, 1, 1, 1.2]);
sky(lSky.g, defs, "dusk", { y0: -400, y1: 1100 });
hillBand(lFar.g, defs, 5, -1500, 2600, 1080, 90, "#3a2a4a", L, 0.3, "#c87a5a");
const ch = grp(lCh.g);
// the steps
const stc = tone("#8a7262", L);
for (let i = 0; i < 6; i++)
  shape(
    ch,
    `M${200 - i * 40},${1300 + i * 50} H${880 + i * 40} V${1350 + i * 50} H${200 - i * 40} Z`,
    i % 2 ? stc[0] : mixHex(stc[0], stc[1], 0.4),
    { w: 2.6 },
  );
roundChurch(ch, defs, L, 540, 1300, 2.4);
// the doors: two leaves that swing shut over the dark doorway
const doorL = shape(ch, "", tone("#5a3020", L)[0], { w: 3 }),
  doorR = shape(ch, "", tone("#5a3020", L)[1], { w: 3 });
el("rect", { x: -1500, y: 1600, width: 5000, height: 2000, fill: tone("#5a4a3a", L)[1] }, lCh.g);
const king = person(lAct.g, defs, L, "zag", {});
const crown = grp(lAct.g);
crownDraw(crown, defs, L, "dome", 0, 0, 1.6);
const sold = [0, 1, 2].map((i) =>
  person(lFront.g, defs, L, "solG", { near: i === 1 ? "sword" : "spear", lite: i > 0 }),
);
const lr = lightRig(svg, defs, "#2a2040");
const layers = [lSky, lFar, lCh, lAct, lFront];
function render(t) {
  camApply(
    layers,
    camKeys(
      [
        [0, 540, 1280, 1.0],
        [2.6, 540, 1240, 1.05],
        [4.9, 520, 1420, 1.3],
      ],
      t,
    ),
  );
  // the king: running up to the door, gone inside by 1.9 s
  const u = clamp(t / 1.9);
  const kx = lerp(-80, 540, smooth(u)),
    ky = kx < 200 ? 1600 : lerp(1600, 1300, clamp((kx - 200) / 300));
  king.set(
    mergeP(POSE.run(t * 1.7, 0.9), {
      x: kx,
      y: ky,
      s: 0.9,
      t,
      noCrown: t > 1.15,
      mouth: 0.6,
      brow: 0.6,
      wind: 0.8,
      lookUp: 0.2,
    }),
  );
  king.root.setAttribute("opacity", (1 - sramp(t, 1.75, 1.95)).toFixed(3));
  // the crown: falls at 1.15 s from his head, bounces down the steps toward us
  if (t < 1.15) crown.setAttribute("opacity", 0);
  else {
    const v = t - 1.15;
    const cx = 420 - v * 80,
      bounce = Math.abs(Math.sin(v * 7)) * 50 * Math.exp(-v * 1.2),
      cy = lerp(1290, 1640, clamp(v / 1.7)) - bounce;
    crown.setAttribute("opacity", 1);
    crown.setAttribute(
      "transform",
      `translate(${cx.toFixed(1)},${cy.toFixed(1)}) rotate(${(-v * 260 * Math.exp(-v * 0.4)).toFixed(1)})`,
    );
  }
  // the doors shut at 2.0–2.5 s (each leaf narrows from open to closed)
  const kd = sramp(t, 2.0, 2.5),
    dw = 62 * 2.4 * 0.5;
  const w = dw * kd;
  doorL.setAttribute("d", `M${540 - dw},1300 V${1300 - 168} H${540 - dw + w} V1300 Z`);
  doorR.setAttribute("d", `M${540 + dw},1300 V${1300 - 168} H${540 + dw - w} V1300 Z`);
  sold.forEach((p, i) => {
    const sx = lerp(-300 - i * 160, 260 + i * 150, sramp(t, 2.3, 4.4));
    const run = t < 4.4 && t > 2.3;
    p.set(
      mergeP(run ? POSE.run(t * 1.6 + i * 0.3) : POSE.stand(t), {
        x: sx,
        y: 1760 + i * 30,
        s: 1.25,
        t,
        nArm: [70, 30],
        nPropA: -10,
        lookUp: 0.4,
        mouth: 0.3,
      }),
    );
  });
  lr.set(
    540,
    1100,
    1300,
    1 - sramp(t, 3.8, 4.9) * 0.7,
    ["#fff0d8", "#e8a070", "#5a3a5a", "#2a2040"],
    0.3,
    "#ff8a40",
  );
}
