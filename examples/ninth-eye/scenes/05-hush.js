// @scene id=hush start=47 dur=9 bg=#120c14
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// Near midnight the hyenas stop. Haile lifts his head and looks at the door. The eyes outside go out, one by one.
const H = hut(svg, defs);
const out = H.I.outside;
el(
  "rect",
  {
    x: 250,
    y: 420,
    width: 160,
    height: 420,
    fill: lin(
      defs,
      [
        [0, "#22325a"],
        [1, "#0c1222"],
      ],
      0,
      0,
      0,
      1,
    ),
  },
  out,
);
grass(out, 240, 420, 780, 40, 3, "#070b14", 40);
const top = grp(svg); // eyes sit above the light layers (the dark would swallow their glow)
const topClip = uid("c");
el(
  "path",
  { d: "M250,820 L250,470 Q330,420 410,470 L410,826 Z" },
  el("clipPath", { id: topClip }, defs),
);
const topIn = grp(top, { "clip-path": `url(#${topClip})` });
const EY = [
  [300, 700, 0.7, 2.6],
  [370, 730, 0.8, 3.3],
  [330, 760, 0.9, 4.1],
  [290, 650, 0.55, 4.8],
  [385, 680, 0.6, 5.4],
];
const ey = EY.map(([x, y, s]) => eyePair(topIn, x, y, s, "#c8ff6a"));
const red = eyePair(topIn, 332, 610, 0.9, "#ff5a2a");
const layers = ["back", "mid", "front", "dark", "add"]
  .map((k) => ({ g: H.I[k], p: 1 }))
  .concat([{ g: top, p: 1 }]);
function render(t) {
  camApply(layers, {
    x: keys(
      [
        [0, 760],
        [9, 560],
      ],
      t,
    ),
    y: keys(
      [
        [0, 640],
        [9, 640],
      ],
      t,
    ),
    z: keys(
      [
        [0, 1.45],
        [9, 1.7],
      ],
      t,
    ),
  });
  // he stops; his head comes up and turns to the door
  const stop = sramp(t, 0.6, 1.6),
    turn = sramp(t, 2.0, 3.4);
  const wr = Math.sin(t * 5.2) * 8 * (1 - stop);
  H.h.set({
    hand: [168 + wr, -96 - stop * 14],
    tilt: lerp(4, -6, stop),
    look: lerp(0.4, -1, turn),
    lookUp: lerp(-0.6, 0.2, turn),
    blink: t > 6.2 && t < 6.35 ? 1 : 0,
    pupil: lerp(3.3, 2.4, sramp(t, 7.5, 8.4)),
  });
  H.am.set({ breath: (Math.sin(t * 2.6) + 1) / 2, worry: 1 });
  H.cd.set({ t, lean: -sramp(t, 3, 8) * 12 });
  H.I.light(H.flameXY[0], H.flameXY[1], 1000 * (0.9 + fbm(t * 5.5, 9) * 0.2), 1);
  EY.forEach(([x, y, s, off], i) =>
    ey[i].setAttribute("opacity", (sramp(t, 0, 0.3) * (1 - sramp(t, off, off + 0.15))).toFixed(3)),
  );
  red.setAttribute("opacity", sramp(t, 8.0, 8.5).toFixed(3));
}
