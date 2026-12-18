/* eslint-disable no-unused-vars -- a test drawing for tools/still.cjs */
const { L, C } = landscape(svg, defs, "night");
const pal = {
  wall: ["#3a3e58", "#1c1e30"],
  roof: ["#4a4a5e", "#22222e"],
  line: "#06070c",
  ang: -60,
};
fence(L.mid, 520, 1500, 800, 60, 3, "#0a0e18", [900, 980]);
const tk = tukulExt(L.mid, defs, 960, 800, 0.9, true, pal);
eucalyptus(L.mid, defs, 300, 830, 560, 1, C);
eucalyptus(L.mid, defs, 420, 840, 640, 2, C);
eucalyptus(L.mid, defs, 1620, 830, 600, 3, C);
grass(L.near, -200, 2200, 880, 260, 4, C.grass, 46);
eyePair(L.near, 520, 900, 1, "#c8ff6a");
eyePair(L.near, 1360, 920, 1.2, "#c8ff6a");
fogBand(L.fog, 960, 90, C.fog, 0.25, 7);
