// @scene id=council start=56 dur=4 bg=#141c44
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// Dawn in a camp of white tents. Yekuno kneels and draws the plan in the dirt with his sword; a lord of Amhara (red cloak)
// and a man of Shewa (indigo, white turban) lean in. The line in the dirt is drawn with perfect-freehand.
const L = LIGHTS.dawn;
const [lSky, lSun, lFar, lCamp, lAct, lFront] = stage(svg, [0.05, 0.08, 0.3, 0.6, 1, 1.3]);
sky(lSky.g, defs, "dawn", { y0: 0, y1: 1160 });
sunDisc(lSun.g, defs, 820, 1110, 60, "#fff6d8", "#ffb070");
ambas(lFar.g, defs, 44, -1200, 2400, 1150, 260, "#5a4a80", "#e0a090", 0.25, L);
fogBand(lFar.g, 1160, 120, "#f0b8a0", 0.5);
// tents and spears
const tent = (x, y, s) => {
  const g = grp(lCamp.g, { transform: `translate(${x},${y}) scale(${s})` });
  const c = tone("#ece4d2", L);
  shape(g, "M-120,0 L0,-200 L120,0 Z", celR(defs, c[0], c[1], L.ang, 0.55), { w: 3 });
  shape(g, "M-20,0 L0,-120 L20,0 Z", "#2a1a14", { w: 2.4 });
  line(g, "M0,-200 L0,-240", "#4a2e1c", 5);
  return g;
};
el("rect", { x: -1500, y: 1250, width: 5000, height: 2000, fill: tone("#8a6a4a", L)[1] }, lCamp.g);
[-300, 60, 760, 1120, 1450].forEach((x, i) => tent(x, 1300 + (i % 2) * 20, 0.9 + (i % 3) * 0.1));
let sp = "";
for (let i = 0; i < 14; i++) sp += `M${200 + i * 34},1310 L${210 + i * 34},1080 `;
line(lCamp.g, sp, "#3a2414", 4);
// the ground where the plan is drawn
const gc = tone("#a07a52", L);
const gD = "M-1500,1500 C0,1480 1000,1490 2600,1500 V3200 H-1500 Z";
shape(
  lAct.g,
  gD,
  lin(
    defs,
    [
      [0, gc[0]],
      [0.35, gc[1]],
      [1, mixHex(gc[1], "#000", 0.4)],
    ],
    0,
    0,
    0,
    1,
  ),
  { w: 3 },
);
texture(lAct.g, gD, "mottle", 0.5);
const plan = el("path", { fill: "#3a2012", opacity: 0.85 }, lAct.g);
const planPts = samplePath(
  "M380,1600 C440,1580 520,1590 560,1620 C600,1650 660,1640 700,1600 M560,1620 L600,1700 M520,1560 L560,1620",
  160,
  svg,
);
const lord = person(lAct.g, defs, L, "lord", { sheath: true });
const shew = person(lAct.g, defs, L, "shewa", { far: "spear" });
const yek = person(lAct.g, defs, L, "yek", { near: "sword" });
const smoke = particles(lCamp.g, 3, 16, [1000, 700, 200, 600], {
  r: 30,
  col: "#c8b0b0",
  vy: -40,
  wob: 30,
});
smoke.g.setAttribute("filter", `url(#${FX}-blur8)`);
const gr = grade(svg, defs, "#fff2e6", 0.55);
const layers = [lSky, lSun, lFar, lCamp, lAct, lFront];
function render(t) {
  camApply(
    layers,
    camKeys(
      [
        [0, 560, 1320, 1.12],
        [4, 560, 1360, 1.3],
      ],
      t,
    ),
  );
  const k = sramp(t, 0.4, 3.4),
    n = Math.floor(k * planPts.length);
  plan.setAttribute("d", n > 2 ? pfPath(planPts.slice(0, n), { size: 7, thinning: 0.3 }) : "");
  const tip = planPts[Math.max(0, n - 1)];
  yek.set(
    mergeP(POSE.kneel(), {
      x: 340,
      y: 1660,
      s: 1.0,
      t,
      nHandW: [tip[0] - 40, tip[1] - 120],
      nWrist: 1,
      nPropA: 70,
      fArm: [30, 40],
      lean: 22,
      look: 0.4,
      lookUp: -0.6,
      wind: 0.3,
    }),
  );
  lord.set(
    mergeP(POSE.stand(t), {
      x: 820,
      y: 1640,
      s: 1.0,
      dir: -1,
      t,
      lean: 10,
      look: 0.4,
      lookUp: -0.5,
      nArm: [20, 60],
      fArm: [10, 30],
      wind: 0.3,
    }),
  );
  shew.set(
    mergeP(POSE.stand(t + 1), {
      x: 650,
      y: 1560,
      s: 0.92,
      dir: -1,
      t,
      lean: 6,
      look: 0.3,
      lookUp: -0.4,
      fArm: [30, 20],
      fPropA: -95,
      lite: true,
    }),
  );
  smoke.set(t, 0.4);
}
