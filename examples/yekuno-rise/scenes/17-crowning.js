// @scene id=crowning start=73.6 dur=4.4 bg=#1a0e0a
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// In a church, light falls from a high window. Yekuno kneels; a priest lowers the crown onto his head. Incense, chant.
const L = LIGHTS.church;
const [lW, lAct, lFx] = stage(svg, [0.7, 1, 1.15]);
const wl = tone("#7a5a46", L);
el("rect", { x: -1400, y: -1400, width: 4000, height: 4400, fill: wl[1] }, lW.g);
texture(lW.g, "M-1400,-1400 H2600 V3000 H-1400 Z", "mottle", 0.7);
// the window and the painted arch
shape(lW.g, "M640,200 V420 Q700,340 760,420 V200 Q700,120 640,200 Z", "#fff4d0", { w: 4 });
shape(lW.g, "M120,1700 V720 Q540,300 960,720 V1700", "none", { w: 0 });
line(lW.g, "M120,1700 V720 Q540,300 960,720 V1700", tone("#b8322a", L)[0], 26);
line(lW.g, "M120,1700 V720 Q540,300 960,720 V1700", tone("#d9a43a", L)[0], 8);
shape(lAct.g, "M-1400,1640 H2600 V3200 H-1400 Z", tone("#5a3a2a", L)[1], { w: 3 });
shape(lAct.g, "M200,1640 L880,1640 L1040,1800 L40,1800 Z", tone("#8a2a2a", L)[0], { w: 2.6 });
const yek = person(lAct.g, defs, L, { ...COSTUMES.yek, crown: "yek" }, { sheath: true });
const pr = person(lAct.g, defs, L, "priest", { near: "crown" });
const pr2 = person(lAct.g, defs, L, "priest", { near: "sistrum", lite: true });
const rays = godRays(lFx.g, defs, 700, 300, 112, 1900, 14, 6, "#fff2c8", 0.35);
const motes = particles(lFx.g, 2, 50, [300, 400, 600, 1300], {
  r: 2.2,
  col: "#fff0c0",
  vy: -6,
  glow: true,
});
const smoke = particles(lFx.g, 5, 14, [700, 900, 200, 700], {
  r: 24,
  col: "#d0c8c0",
  vy: -40,
  wob: 30,
});
smoke.g.setAttribute("filter", `url(#${FX}-blur8)`);
const lr = lightRig(svg, defs, "#3a2620");
const gr = grade(svg, defs, "#fff6e8", 0.6);
const layers = [lW, lAct, lFx];
function render(t) {
  camApply(
    layers,
    camKeys(
      [
        [0, 540, 1300, 1.05],
        [4.4, 520, 1150, 1.4],
      ],
      t,
    ),
  );
  const down = sramp(t, 0.6, 2.2);
  const placed = t > 2.2;
  yek.set(
    mergeP(POSE.kneel(), {
      x: 420,
      y: 1680,
      s: 1.15,
      t,
      noCrown: !placed,
      nArm: [30, 80],
      fArm: [24, 84],
      lean: 10 - down * 6,
      look: 0.1,
      lookUp: placed ? 0.3 : -0.3,
      blink: t > 2.2 && t < 2.6 ? 1 : 0,
      smile: placed ? 0.4 : 0,
    }),
  );
  const head = [420 + 1.15 * 40, 1680 - 1.15 * 300];
  pr.set(
    mergeP(POSE.stand(t), {
      x: 700,
      y: 1660,
      s: 1.15,
      dir: -1,
      t,
      nHandW: placed
        ? [head[0] + 60, head[1] + 60]
        : [head[0] + 20, lerp(head[1] - 150, head[1] - 40, down)],
      fArm: [40, 60],
      lean: 6,
      look: 0.2,
      lookUp: -0.2,
      nPropA: placed ? 0 : 90,
    }),
  );
  pr.nearProp.style.display = placed ? "none" : "";
  pr2.set(
    mergeP(POSE.stand(t + 1), {
      x: 900,
      y: 1700,
      s: 1.1,
      dir: -1,
      t,
      nArm: [100 + Math.sin(t * 14) * 6, 40],
      nPropA: -60,
      look: 0.2,
    }),
  );
  rays.set(t, 0.8 + down * 0.4);
  motes.set(t, 0.8);
  smoke.set(t, 0.3);
  lr.set(
    620,
    900,
    1400,
    0.9 + down * 0.15,
    ["#fffaf0", "#f8d8a0", "#8a6050", "#3a2620"],
    0.35,
    "#ffd090",
  );
}
