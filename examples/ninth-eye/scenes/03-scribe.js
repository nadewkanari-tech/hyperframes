// @scene id=scribe start=20 dur=12 bg=#120c14
/* eslint-disable no-unused-vars -- a scene body: scripts/build.py wraps it and the wrapper calls render(t) */
// Inside. Haile paints by one candle; the girl sleeps, fevered. The camera eases in on his work.
const H = hut(svg, defs);
const layers = ["back", "mid", "front", "dark", "add"].map((k) => ({ g: H.I[k], p: 1 }));
function render(t) {
  const u = t / DUR;
  camApply(layers, {
    x: lerp(960, 860, smoother(u)),
    y: lerp(600, 720, smoother(u)),
    z: lerp(1.05, 1.75, smoother(u)),
  });
  const wr = Math.sin(t * 5.2) * 8 + Math.sin(t * 1.3) * 6,
    up = Math.max(0, Math.sin(t * 0.9)) ** 8 * 18;
  const blink = t % 3.7 > 3.55 ? 1 : 0;
  H.h.set({
    hand: [168 + wr, -96 - Math.abs(Math.sin(t * 5.2)) * 4 - up],
    blink,
    look: 0.4,
    lookUp: -0.6,
    tilt: 4 + Math.sin(t * 0.7) * 1.5,
  });
  H.am.set({ breath: (Math.sin(t * 2.6) + 1) / 2, worry: 1 });
  H.cd.set({ t });
  const f = 0.9 + fbm(t * 5.5, 9) * 0.2;
  H.I.light(H.flameXY[0], H.flameXY[1], 1000 * f, 1);
}
