// @scene id=shadow start=82 dur=11 bg=#120c14
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// The candle at his knee throws his shadow huge across the wall. Behind his shadow, a second shadow stands up,
// taller, and reaches over him. He does not turn. The candle bends away from it, and dies.
const I = interior(svg, defs);
const L = { pal: PAL.candle, ang: 0, rim: true };
const SHP = {
  skin: ["#000", "#000"],
  rim: "#000",
  gabi: ["#000", "#000"],
  turban: ["#000", "#000"],
  beard: ["#000", "#000"],
  hair: ["#000", "#000"],
  eyeW: "#000",
  iris: "#000",
  blanket: ["#000", "#000"],
  tibeb: ["#000", "#000", "#000"],
  wood: ["#000", "#000"],
  mat: ["#000", "#000"],
};
const sh = grp(I.shadowLayer, { filter: `url(#${FX}-blur3)` });
// clip the shadows to the wall and roof (they climb the thatch)
const wc = uid("c");
el(
  "path",
  { d: "M-400,-600 L2320,-600 L2320,860 Q960,820 -400,860 Z" },
  el("clipPath", { id: wc }, defs),
);
sh.setAttribute("clip-path", `url(#${wc})`);
const thingSh = grp(sh, { opacity: 0.88 });
const cs = creature(
  thingSh,
  defs,
  { pal: PAL.moon, ang: 0, rim: false },
  { dark: "#000", mid: "#000", seed: 4 },
);
const hsG = grp(sh, { opacity: 0.82, transform: "translate(640,860) scale(1.6)" });
const hs = haile(hsG, defs, { pal: SHP, ang: 0, rim: false });
// Haile himself, lower right, facing the candle
const hg = grp(I.back, { transform: "translate(1060,1010) scale(1.45)" });
const h = haile(hg, defs, L);
const cd = candle(I.back, defs, 1430, 1010, 60);
// eyes that open on the wall in the dark, where the second shadow's head is
const topL = grp(svg);
const wallEyes = grp(topL, { transform: "translate(470,225) scale(0.8)" });
const WE = [
  [0, 0, 26],
  [-46, -30, 16],
  [50, -26, 16],
  [-34, 36, 18],
  [40, 40, 18],
  [0, -64, 13],
  [-74, 8, 12],
  [76, 6, 12],
  [0, 74, 14],
];
const we = WE.map(([x, y, r]) => {
  const g = grp(wallEyes, { transform: `translate(${x},${y})` });
  el(
    "ellipse",
    { rx: r * 2.4, ry: r * 1.4, fill: "#ff9a2e", opacity: 0.5, filter: `url(#${FX}-glow)` },
    g,
  );
  el("ellipse", { rx: r, ry: r * 0.6, fill: "#ffd27a" }, g);
  el("ellipse", { rx: r * 0.22, ry: r * 0.5, fill: "#100400" }, g);
  return g;
});
const layers = ["back", "mid", "front", "dark", "add"]
  .map((k) => ({ g: I[k], p: 1 }))
  .concat([{ g: topL, p: 1 }]);
function render(t) {
  camApply(layers, {
    x: keys(
      [
        [0, 960],
        [11, 900],
      ],
      t,
    ),
    y: keys(
      [
        [0, 600],
        [11, 560],
      ],
      t,
    ),
    z: keys(
      [
        [0, 1.0],
        [11, 1.1],
      ],
      t,
    ),
  });
  const bend = sramp(t, 6.5, 9.6);
  cd.set({ t, lean: -8 - bend * 45, size: 1 - sramp(t, 9.4, 10.1) * 0.99 });
  const k = (0.95 + fbm(t * 6, 8) * 0.15) * (1 - sramp(t, 9.5, 10.15));
  I.light(1430, 930, 1500 * (0.95 + fbm(t * 5, 2) * 0.1), k);
  // he is frozen; his eye widens; he does not turn
  const st = {
    hand: [150, -110],
    tilt: -4,
    look: keys(
      [
        [0, 0.3],
        [4, -0.9],
      ],
      t,
    ),
    lookUp: 0.3,
    pupil: lerp(3.3, 1.8, sramp(t, 3, 6)),
    blink: 0,
  };
  h.set(st);
  hs.set(st);
  // the second shadow rises from below, taller than his, and reaches over his shoulders
  const rise = sramp(t, 1.2, 6.2);
  thingSh.setAttribute(
    "transform",
    `translate(470,${lerp(1700, 870, rise).toFixed(1)}) scale(0.75)`,
  );
  const reach = sramp(t, 6.0, 9.0);
  cs.set({
    open: 0,
    reach: reach * 0.8,
    handX: reach * 150,
    claw: 0.3 + sramp(t, 7.5, 9.5) * 0.6,
    headTilt: 10 * sramp(t, 5, 8),
    glow: 0,
  });
  we.forEach((g, i) =>
    g.setAttribute("opacity", sramp(t, 10.25 + i * 0.06, 10.4 + i * 0.06).toFixed(3)),
  );
}
