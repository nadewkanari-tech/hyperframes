// @scene id=lalibela start=18.2 dur=4.6 bg=#1a0e0a
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// A painted wall in candlelight: King Lalibela holds his church. The rock block in his hands becomes the cross church (flubber),
// and the old name Roha is struck through (rough.js) as the new name is written in.
const L = LIGHTS.torch;
const [lW, lP, lFx] = stage(svg, [1, 1, 1.1]);
const wall = tone("#c8a070", L);
el("rect", { x: -1400, y: -1400, width: 4000, height: 4400, fill: wall[0] }, lW.g);
texture(lW.g, "M-1400,-1400 H2600 V3000 H-1400 Z", "mottle", 0.7);
texture(lW.g, "M-1400,-1400 H2600 V3000 H-1400 Z", "tex", 0.5);
// the painted panel: a red border, a yellow ground
const pan = grp(lP.g);
shape(pan, "M140,300 H940 V1560 H140 Z", "#b8322a", { w: 4 });
shape(pan, "M170,330 H910 V1530 H170 Z", "#e2b85a", { w: 3 });
texture(pan, "M170,330 H910 V1530 H170 Z", "mottle", 0.6);
// a painted halo and the king, flat manuscript light
el(
  "circle",
  { cx: 552, cy: 700, r: 116, fill: "#f2d27a", stroke: "#b8322a", "stroke-width": 8 },
  pan,
);
const lal = person(
  pan,
  defs,
  FLAT,
  {
    ...COSTUMES.zag,
    tunic: "#2c4f8a",
    cloak: "#b8322a",
    cloakEdge: "#f2d27a",
    beard: "black",
    beardC: "#1e1612",
    hairC: "#1e1612",
    age: 0.4,
    crosses: false,
  },
  {},
);
lal.set(
  mergeP(POSE.stand(0, 0), { x: 520, y: 1400, s: 1.55, nArm: [60, 60], fArm: [50, 70], look: 0.1 }),
);
// the church in his hands: a raw block that becomes the cross church
const blockD =
  "M640,1000 L720,1000 L760,1000 L760,1050 L760,1090 L760,1140 L720,1140 L640,1140 L600,1140 L600,1090 L600,1050 L600,1000 Z";
const crossCh =
  "M640,960 L720,960 L720,1020 L770,1020 L770,1080 L720,1080 L720,1140 L640,1140 L640,1080 L590,1080 L590,1020 L640,1020 Z";
const morph = FLUBBER.interpolate(blockD, crossCh, { maxSegmentLength: 6 });
const ch = shape(pan, blockD, "#c48a66", { w: 4 });
const chT = texture(pan, blockD, "mottle", 0.5);
// the names, written on the panel
const lab = grp(pan);
const roha = textLine(lab, defs, "ROHA", 540, 470, 96, {
  weight: 700,
  fill: "#2a1410",
  ls: 8,
  w: 360,
});
const lali = textLine(lab, defs, "LALIBELA", 540, 470, 96, {
  weight: 700,
  fill: "#7a1a12",
  ls: 8,
  w: 560,
});
const geez = textLine(lab, defs, "ላሊበላ", 540, 1500, 64, {
  font: '"Noto Serif Ethiopic", serif',
  weight: 700,
  fill: "#7a1a12",
  w: 300,
});
const rc = ROUGH.svg(svg);
const strike = rc.line(350, 440, 730, 452, {
  stroke: "#7a1a12",
  strokeWidth: 9,
  roughness: 2.2,
  seed: 7,
  bowing: 2,
});
lab.appendChild(strike);
const sp = [...strike.querySelectorAll("path")];
sp.forEach((p) => {
  const n = p.getTotalLength();
  p.setAttribute("stroke-dasharray", n);
  p.dataset.n = n;
});
const lr = lightRig(svg, defs, "#2a1410");
const [lC] = stage(svg, [1.1]);
const c1 = candle(lC.g, defs, 90, 1640, 1.6, 3),
  c2 = candle(lC.g, defs, 990, 1660, 1.6, 5);
const gr = grade(svg, defs, "#fff2e0", 0.75);
const layers = [lW, lP, lFx, lC];
function render(t) {
  camApply(
    layers,
    camKeys(
      [
        [0, 540, 900, 1.0],
        [4.6, 560, 820, 1.14],
      ],
      t,
    ),
  );
  roha.reveal(1);
  const ks = sramp(t, 1.0, 1.6);
  sp.forEach((p) => p.setAttribute("stroke-dashoffset", (+p.dataset.n * (1 - ks)).toFixed(1)));
  roha.g.setAttribute("opacity", (1 - sramp(t, 1.8, 2.3)).toFixed(3));
  strike.setAttribute("opacity", (1 - sramp(t, 1.8, 2.3)).toFixed(3));
  lali.reveal(sramp(t, 2.2, 3.2));
  geez.reveal(sramp(t, 2.8, 3.6));
  const km = sramp(t, 0.6, 2.4);
  const d = morph(km);
  ch.setAttribute("d", d);
  chT.setAttribute("d", d);
  c1.set(t);
  c2.set(t + 1.3);
  const fl = 0.85 + fbm(t * 5, 3) * 0.2;
  lr.set(540, 1300, 1300, fl, ["#fff4dc", "#e8b070", "#6a3a30", "#2a1410"], 0.35, "#ffa040");
}
