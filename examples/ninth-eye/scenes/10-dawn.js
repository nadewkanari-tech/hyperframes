// @scene id=dawn start=100 dur=8 bg=#5d6a8a
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// Dawn over the highlands. Inside, the girl opens her eyes, well. Where Haile sat: his gabi, his pen, the cold candle.
const { L, C } = landscape(svg, defs, "dawn");
const pal = {
  wall: ["#a08a7a", "#5e4c4a"],
  roof: ["#9a8a72", "#56483e"],
  line: "#2a2028",
  ang: -20,
};
fence(L.mid, 560, 1460, 800, 58, 3, "#3a3440", [900, 1000]);
tukulExt(L.mid, defs, 960, 800, 0.9, false, pal);
eucalyptus(L.mid, defs, 300, 830, 560, 1, C);
eucalyptus(L.mid, defs, 420, 840, 640, 2, C);
eucalyptus(L.mid, defs, 1620, 830, 600, 3, C);
grass(L.near, -400, 2400, 870, 320, 4, C.grass, 50);
const fogs = [fogBand(L.fog, 880, 110, C.fog, 0.5, 7), fogBand(L.fog, 980, 120, C.fog, 0.4, 8)];
const ext = [
  { g: L.sky, p: 0.05 },
  { g: L.moon, p: 0.08 },
  { g: L.far, p: 0.25 },
  { g: L.hill, p: 0.45 },
  { g: L.mid, p: 0.8 },
  { g: L.near, p: 1 },
  { g: L.fog, p: 1 },
];
// inside at dawn: cool light from the door
const inside = grp(svg);
const I = interior(inside, defs);
const DP = PAL.dawn;
const am = amata(grp(I.back, { transform: "translate(1200,812) scale(0.95)" }), defs, {
  pal: DP,
  ang: -170,
  rim: true,
});
lowTable(I.back, defs, { pal: DP, ang: 180 }, 940, 900, 230);
const stub = candle(I.back, defs, 1000, 846, 18);
stub.set({ size: 0 });
// his gabi, empty, slumped where he sat; the reed pen beside it
const gD = "M560,904 C560,860 600,830 660,826 C720,822 790,840 820,870 C840,890 836,904 820,906 Z";
shape(I.back, gD, celR(defs, DP.gabi[0], DP.gabi[1], 180, 0.6), { w: 3 });
line(I.back, "M566,898 C640,896 740,898 822,900", DP.tibeb[0], 6);
line(I.back, "M570,890 C640,888 740,890 818,892", DP.tibeb[2], 2.4);
line(I.back, "M640,862 C680,850 720,850 760,866", DP.gabi[1], 3, { opacity: 0.6 });
shape(
  I.back,
  "M700,846 C690,826 700,812 716,814 C730,816 736,832 726,846 Z",
  celR(defs, DP.turban[0], DP.turban[1], 180, 0.6),
  { w: 2.4 },
); // the turban, unwound
line(I.back, "M840,906 L900,896", "#6b4524", 3.4);
const sun = el(
  "path",
  {
    d: "M250,470 L410,470 L980,1200 L-200,1200 Z",
    fill: "#f4dcc0",
    opacity: 0.18,
    filter: `url(#${FX}-blur8)`,
  },
  I.add,
);
const inl = ["back", "mid", "front", "dark", "add"].map((k) => ({ g: I[k], p: 1 }));
const cut = 3.6;
function render(t) {
  const isIn = t >= cut;
  inside.style.display = isIn ? "" : "none";
  if (!isIn) {
    camApply(ext, { x: 960, y: lerp(560, 640, t / cut), z: lerp(1.15, 1.45, smoother(t / cut)) });
    fogs[0].setAttribute("transform", `translate(${(t * 18).toFixed(1)},0)`);
    fogs[1].setAttribute("transform", `translate(${(-t * 12).toFixed(1)},0)`);
    return;
  }
  const u = t - cut;
  I.light(760, 600, 1900, 1, ["#fff4e6", "#d8d0d4", "#8a8494", "#2a2634"]);
  sun.setAttribute("opacity", 0.22);
  // her eyes open; then the camera drifts left to where he sat
  camApply(inl, {
    x: keys(
      [
        [0, 1250],
        [2.0, 1254],
        [4.4, 760],
      ],
      u,
    ),
    y: keys(
      [
        [0, 770],
        [2.0, 772],
        [4.4, 830],
      ],
      u,
    ),
    z: keys(
      [
        [0, 3.4],
        [2.0, 3.2],
        [4.4, 2.0],
      ],
      u,
    ),
  });
  am.set({
    breath: ((Math.sin(t * 2) + 1) / 2) * 0.5,
    eyes: sramp(u, 0.5, 1.4),
    worry: 0,
    sweat: 0,
    smile: sramp(u, 1.3, 2.0),
  });
}
