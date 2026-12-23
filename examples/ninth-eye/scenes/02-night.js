// @scene id=night start=7 dur=13 bg=#04060f
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// The highlands at night. The camera drifts in over the grass toward the one lit hut. Hyena eyes in the dark.
const { L, C } = landscape(svg, defs, "night");
const pal = {
  wall: ["#3a3e58", "#1c1e30"],
  roof: ["#4a4a5e", "#22222e"],
  line: "#06070c",
  ang: -60,
};
eucalyptus(L.hill, defs, 1720, 720, 300, 11, C);
eucalyptus(L.hill, defs, 1790, 724, 260, 12, C);
eucalyptus(L.hill, defs, 160, 726, 280, 13, C);
fence(L.mid, 560, 1460, 800, 58, 3, "#0a0e18", [900, 1000]);
const tk = tukulExt(L.mid, defs, 960, 800, 0.9, true, pal);
eucalyptus(L.mid, defs, 300, 830, 560, 1, C);
eucalyptus(L.mid, defs, 420, 840, 640, 2, C);
eucalyptus(L.mid, defs, 1620, 830, 600, 3, C);
// a footpath through the grass to the door
el(
  "path",
  {
    d: "M930,812 C900,860 820,920 760,1200 L1060,1200 C1020,960 990,860 990,812 Z",
    fill: "#141b2c",
    opacity: 0.85,
  },
  L.near,
);
grass(L.near, -400, 2400, 870, 420, 4, C.grass, 50);
const hy = grp(L.near);
const HYENAS = [
  [420, 905, 1.0, 1.2, 8.5],
  [1380, 920, 1.2, 2.4, 11],
  [1580, 885, 0.8, 4.0, 12.6],
  [250, 935, 1.3, 5.2, 12.6],
  [700, 950, 1.1, 6.6, 12.6],
];
const hyE = HYENAS.map(([x, y, s]) => eyePair(hy, x, y, s, "#c8ff6a"));
// foreground grass, very near, dark
const fg = grp(svg);
grass(fg, -200, 2200, 1080, 160, 9, "#03050a", 150);
const fogs = [fogBand(L.fog, 900, 100, C.fog, 0.22, 7), fogBand(L.fog, 1000, 120, C.fog, 0.16, 8)];
const layers = [
  { g: L.sky, p: 0.05 },
  { g: L.moon, p: 0.08 },
  { g: L.far, p: 0.25 },
  { g: L.hill, p: 0.45 },
  { g: L.mid, p: 0.8 },
  { g: L.near, p: 1 },
  { g: L.fog, p: 1 },
  { g: fg, p: 1.35 },
];
function render(t) {
  const u = t / DUR;
  camApply(layers, {
    x: lerp(960, 965, u),
    y: lerp(470, 690, smooth(u)),
    z: lerp(1.0, 1.75, smoother(u)),
  });
  fogs[0].setAttribute("transform", `translate(${(t * 22).toFixed(1)},0)`);
  fogs[1].setAttribute("transform", `translate(${(-t * 16).toFixed(1)},0)`);
  HYENAS.forEach(([x, y, s, on, off], i) => {
    const blink = vnoise(t * 1.3, 20 + i) > 0.86 ? 0 : 1;
    hyE[i].setAttribute(
      "opacity",
      (sramp(t, on, on + 0.4) * (1 - sramp(t, off, off + 0.25)) * blink).toFixed(3),
    );
  });
  if (tk.glow) tk.glow.setAttribute("opacity", (0.4 + fbm(t * 4, 3) * 0.15).toFixed(3));
}
