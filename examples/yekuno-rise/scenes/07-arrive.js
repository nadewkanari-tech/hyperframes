// @scene id=arrive start=29.8 dur=4.2 bg=#2c3c74
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// On the island: the young Yekuno Amlak climbs the path to the church between eucalyptus trunks; the abbot waits at the door. His name is written in.
const L = LIGHTS.gold;
const [lSky, lFar, lMid, lAct, lFront] = stage(svg, [0.1, 0.35, 0.7, 1, 1.5]);
sky(lSky.g, defs, "gold", { y0: -200, y1: 1160 });
hillBand(
  lFar.g,
  defs,
  8,
  -1500,
  2600,
  1150,
  70,
  "#5a5070",
  { ...L, key: [0.8, 0.72, 0.8] },
  0.3,
  "#e8a888",
);
el(
  "rect",
  {
    x: -2000,
    y: 1160,
    width: 6000,
    height: 2000,
    fill: lin(
      defs,
      [
        [0, "#e8b080"],
        [0.06, "#8a6a8a"],
        [0.3, "#3a3a62"],
      ],
      0,
      0,
      0,
      1,
    ),
  },
  lFar.g,
);
const Rw = rng(3);
let sh = "";
for (let i = 0; i < 50; i++)
  sh += `M${-1500 + Rw() * 4000},${1170 + Rw() * 400} h${20 + Rw() * 60} `;
line(lFar.g, sh, "#ffe2b0", 2.4, { opacity: 0.4 });
const R = rng(5);
for (let i = 0; i < 8; i++)
  eucalyptus(
    lMid.g,
    defs,
    -500 + i * 280 + R() * 80,
    1500,
    700 + R() * 200,
    { ...L, key: L.key.map((v) => v * 0.8) },
    50 + i,
  );
// the ground: a path rising to the right
const g0 = tone("#8a7a4a", L);
const gD =
  "M-1500,1720 C-400,1700 600,1660 1400,1560 C1800,1510 2400,1500 3000,1500 V3200 H-1500 Z";
shape(
  lAct.g,
  gD,
  lin(
    defs,
    [
      [0, g0[0]],
      [0.3, g0[1]],
      [1, mixHex(g0[1], "#000", 0.4)],
    ],
    0,
    0,
    0,
    1,
  ),
  { w: 3 },
);
texture(lAct.g, gD, "mottle", 0.5);
grassTufts(lAct.g, 3, -1500, 3000, 1720, 140, "#4a4a22", 22, 2.2);
roundChurch(lAct.g, defs, L, 1760, 1530, 1.25);
const abbot = person(lAct.g, defs, L, "abbot", { far: "cross" });
const yek = person(lAct.g, defs, L, "yek", { sheath: true });
const tag = grp(svg);
const nm = textLine(tag, defs, "Yekuno Amlak", 540, 380, 84, {
  weight: 700,
  fill: "#fff2d0",
  stroke: "#2a1410",
  sw: 4,
  w: 560,
});
const nm2 = textLine(tag, defs, "ይኩኖ አምላክ", 540, 470, 62, {
  font: '"Noto Serif Ethiopic", serif',
  weight: 700,
  fill: "#f6d27a",
  stroke: "#2a1410",
  sw: 4,
  w: 400,
});
// near trunks sliding past
const trunks = [].map((x, i) => {
  const g = grp(lFront.g);
  const tr = tone("#8a7a66", {
    ...L,
    key: L.key.map((v) => v * 0.45),
    amb: L.amb.map((v) => v * 0.6),
  });
  shape(
    g,
    `M${x - 40},-600 C${x - 34},400 ${x - 50},1600 ${x - 60},2600 L${x + 60},2600 C${x + 46},1600 ${x + 34},400 ${x + 40},-600 Z`,
    celR(defs, tr[0], tr[1], L.ang, 0.6),
    { w: 3.4 },
  );
  return g;
});
const gr = grade(svg, defs, "#fff0e0", 0.6);
const layers = [lSky, lFar, lMid, lAct, lFront];
const yAt = (x) => (x < 1400 ? 1700 - ((x + 400) / 1800) * 130 : 1560 - ((x - 1400) / 600) * 50);
function render(t) {
  const x = 520 + t * 175;
  camApply(
    layers,
    camKeys(
      [
        [0, 760, 1300, 1.12],
        [4.2, 1320, 1220, 1.16],
      ],
      t,
    ),
  );
  yek.set(
    mergeP(POSE.walk(t * 0.95, 1), {
      x,
      y: yAt(x),
      s: 0.95,
      t,
      wind: 0.35,
      look: 0.1,
      lookUp: 0.1,
    }),
  );
  abbot.set(
    mergeP(POSE.stand(t), {
      x: 1560,
      y: 1545,
      s: 0.95,
      dir: -1,
      t,
      fArm: [40, 60],
      fPropA: -90,
      smile: 0.5,
    }),
  );
  nm.reveal(sramp(t, 1.9, 2.8));
  nm2.reveal(sramp(t, 2.3, 3.1));
  tag.setAttribute("opacity", (1 - sramp(t, 3.7, 4.2)).toFixed(3));
}
