// @scene id=fog start=68 dur=14 bg=#0a1020
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// Out through the door, into the fog among the eucalyptus. Something tall stands there. Its eyes open, one by one.
// We blink; it is nearer.
const { L, C } = landscape(svg, defs, "night");
const grove = grp(L.mid);
const back2 = grp(L.hill);
[
  [200, 760, 420, 21],
  [520, 770, 460, 22],
  [1480, 765, 440, 23],
  [1760, 760, 400, 24],
  [900, 750, 360, 25],
].forEach(([x, y, h, s]) =>
  eucalyptus(back2, defs, x, y, h, s, {
    ...C,
    trunk: "#232a40",
    leaf: "#141c30",
    leafLit: "#26324e",
  }),
);
fogBand(L.hill, 760, 120, C.fog, 0.35, 5);
const cr = grp(L.mid);
const thing = creature(
  cr,
  defs,
  { pal: PAL.moon, ang: -60, rim: true, rimColor: "#8fa8e0" },
  { seed: 4 },
);
const midFog = fogBand(L.mid, 900, 120, C.fog, 0.3, 6);
[
  [80, 900, 760, 31],
  [380, 910, 820, 32],
  [1620, 905, 800, 33],
  [1880, 900, 700, 34],
].forEach(([x, y, h, s]) => eucalyptus(grove, defs, x, y, h, s, C));
grass(L.near, -400, 2400, 940, 300, 8, C.grass, 50);
const fogs = [fogBand(L.fog, 960, 140, C.fog, 0.32, 7), fogBand(L.fog, 1060, 160, C.fog, 0.25, 9)];
// the doorway we look through: dark mud wall with an arched opening
const frame = grp(svg);
el(
  "path",
  {
    d: "M-200,-200 L2120,-200 L2120,1280 L-200,1280 Z M330,1280 L330,260 Q960,40 1590,260 L1590,1280 Z",
    fill: "#0b0706",
    "fill-rule": "evenodd",
  },
  frame,
);
el(
  "path",
  {
    d: "M330,1280 L330,260 Q960,40 1590,260 L1590,1280",
    fill: "none",
    stroke: "#3a2214",
    "stroke-width": 10,
  },
  frame,
);
el(
  "path",
  {
    d: "M330,1280 L330,260 Q960,40 1590,260 L1590,1280",
    fill: "none",
    stroke: "#ffa040",
    "stroke-width": 26,
    opacity: 0.12,
    filter: `url(#${FX}-blur8)`,
  },
  frame,
);
const black = el("rect", { x: 0, y: 0, width: 1920, height: 1080, fill: "#000", opacity: 0 }, svg);
const N = 18,
  order = [0, 3, 4, 1, 2, 5, 8, 6, 7, 10, 9, 11, 12, 13, 14, 15, 16, 17];
const layers = [
  { g: L.sky, p: 0.05 },
  { g: L.moon, p: 0.08 },
  { g: L.far, p: 0.25 },
  { g: L.hill, p: 0.5 },
  { g: L.mid, p: 0.8 },
  { g: L.near, p: 1 },
  { g: L.fog, p: 1 },
  { g: frame, p: 1.4 },
];
function render(t) {
  const u = t / DUR;
  camApply(layers, { x: lerp(960, 1010, u), y: lerp(600, 640, u), z: lerp(1.0, 1.3, smoother(u)) });
  fogs[0].setAttribute("transform", `translate(${(t * 26).toFixed(1)},0)`);
  fogs[1].setAttribute("transform", `translate(${(-t * 18).toFixed(1)},0)`);
  midFog.setAttribute("transform", `translate(${(t * 12).toFixed(1)},0)`);
  // the blink: dark from 10.6 to 11.0; after it, the thing stands much nearer
  const near = t >= 10.8;
  const x = near ? 1000 : 1150,
    y = near ? 1010 : 905,
    s = near ? 0.78 : 0.4;
  cr.setAttribute("transform", `translate(${x},${y}) scale(${s})`);
  black.setAttribute("opacity", (sramp(t, 10.45, 10.65) * (1 - sramp(t, 10.85, 11.1))).toFixed(3));
  const open = new Array(N).fill(0);
  order.forEach((k, j) => {
    open[k] = sramp(t, 2.0 + j * 0.36, 2.3 + j * 0.36);
  });
  thing.set({
    open: near ? 1 : open,
    look: near ? [0, 0.2] : [-0.2, 0.1],
    sway: Math.sin(t * 0.8) * 1.2,
    headTilt: near
      ? 8
      : keys(
          [
            [6, 0],
            [9, -10],
          ],
          t,
        ),
    reach: near ? sramp(t, 11.5, 13.5) * 0.5 : 0,
    claw: 0.4,
    glow: 0.9,
  });
}
