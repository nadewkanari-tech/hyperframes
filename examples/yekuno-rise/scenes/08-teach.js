// @scene id=teach start=34 dur=4.9 bg=#120a08
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// Candlelight in the monastery: the abbot Iyasus Mo'a writes on a page while Yekuno listens; a perfect-freehand ornament grows across the page.
const L = LIGHTS.torch;
const [lW, lAct, lPage, lFx] = stage(svg, [0.8, 1, 1, 1.2]);
const wl = tone("#6a4a36", L);
el("rect", { x: -1400, y: -1400, width: 4000, height: 4400, fill: wl[1] }, lW.g);
texture(lW.g, "M-1400,-1400 H2600 V3000 H-1400 Z", "mottle", 0.7);
// a niche with a painted icon, and shelves of books
shape(lW.g, "M380,420 V820 H700 V420 Q540,280 380,420 Z", "#2a1612", { w: 4 });
const ic = grp(lW.g);
shape(ic, "M440,460 H640 V780 H440 Z", "#d9a43a", { w: 3 });
el(
  "circle",
  { cx: 540, cy: 560, r: 52, fill: "#f2d27a", stroke: "#b8322a", "stroke-width": 5 },
  ic,
);
shape(ic, "M500,780 V640 Q540,600 580,640 V780 Z", "#2c4f8a", { w: 2.4 });
el("circle", { cx: 540, cy: 570, r: 26, fill: "#7a4a30", stroke: INK, "stroke-width": 2.4 }, ic);
// the floor and a low table with the open book
shape(lAct.g, "M-1400,1560 H2600 V3200 H-1400 Z", tone("#4a3024", L)[1], { w: 3 });
const abbot = person(lAct.g, defs, L, "abbot", { near: "pen" });
const yek = person(lAct.g, defs, L, "yek", { sheath: true });
shape(
  lAct.g,
  "M340,1440 H740 V1470 H340 Z M380,1470 H410 V1600 H380 Z M670,1470 H700 V1600 H670 Z",
  tone("#6a3a22", L)[0],
  { w: 2.6 },
);
// the open book on the table, and the page in close-up later
const pg = grp(lPage.g);
shape(pg, "M360,1440 Q450,1400 540,1430 Q630,1400 720,1440 L720,1446 L360,1446 Z", "#efe2c2", {
  w: 2.4,
});
// the ornament: a harag band written with perfect-freehand along a sine path
const orn = el("path", { fill: "#7a1a12" }, pg);
const ornPts = Array.from({ length: 120 }, (_, i) => [
  380 + i * 1.4,
  1428 - Math.sin(i * 0.4) * 4 - 6,
]);
const c1 = candle(lPage.g, defs, 380, 1440, 0.9, 2),
  c2 = candle(lPage.g, defs, 700, 1440, 0.9, 4);
const motes = particles(lFx.g, 4, 30, [200, 700, 700, 800], {
  r: 2,
  col: "#ffd090",
  vy: -8,
  glow: true,
  flicker: true,
});
const lr = lightRig(svg, defs, "#4a2c24");
const gr = grade(svg, defs, "#fff0e0", 0.7);
const layers = [lW, lAct, lPage, lFx];
function render(t) {
  // two-shot, then a slow push to Yekuno's face as his name is said
  camApply(
    layers,
    camKeys(
      [
        [0, 540, 1250, 1.55],
        [2.4, 550, 1230, 1.65],
        [4.9, 730, 1230, 2.2],
      ],
      t,
    ),
  );
  const wr = Math.sin(t * 6) * 6;
  abbot.set(
    mergeP(POSE.sit(), {
      x: 330,
      y: 1560,
      s: 1.0,
      t,
      nArm: [70 + wr * 0.5, 60 + wr],
      fArm: [40, 60],
      lean: 10,
      look: 0.3,
      lookUp: -0.4,
      nPropA: -40,
    }),
  );
  yek.set(
    mergeP(POSE.sit(), {
      x: 760,
      y: 1560,
      s: 1.0,
      dir: -1,
      t,
      nArm: [30, 70],
      fArm: [26, 70],
      lean: 4,
      look: 0.3,
      lookUp: -0.2,
      blink: t > 3.1 && t < 3.22 ? 1 : 0,
      brow: 0.2,
    }),
  );
  const n = Math.floor(sramp(t, 0.2, 3.4) * ornPts.length);
  orn.setAttribute("d", n > 2 ? pfPath(ornPts.slice(0, n), { size: 3.2, thinning: 0.5 }) : "");
  c1.set(t);
  c2.set(t + 0.7);
  motes.set(t, 0.6);
  const fl = 0.85 + fbm(t * 5, 2) * 0.2;
  lr.set(540, 980, 1700, fl, ["#fff8ec", "#f8d0a0", "#a06a50", "#4a2c24"], 0.4, "#ffa040");
}
