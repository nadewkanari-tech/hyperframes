/* eslint-disable no-unused-vars -- a test drawing for tools/still.cjs */
const I = interior(svg, defs);
const L = { pal: PAL.candle, ang: 0, rim: true };
const am = amata(grp(I.back, { transform: "translate(1180,800) scale(0.95)" }), defs, {
  pal: PAL.candle,
  ang: -150,
  rim: true,
});
am.set({ breath: 0.4 });
const h = haile(grp(I.back, { transform: "translate(640,900) scale(1.25)" }), defs, L);
h.set({ hand: [186, -118] });
lowTable(I.back, defs, L, 960, 900, 230);
const c = candle(I.back, defs, 1010, 842, 60);
c.set({ t: T });
const sc = el(
  "path",
  { d: "M860,840 L980,836 L986,846 L864,850 Z", fill: "#f1e2c0", stroke: INK, "stroke-width": 2 },
  I.back,
);
I.light(1010, 760, 1000, 1);
