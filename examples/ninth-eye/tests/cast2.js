/* eslint-disable no-unused-vars -- a test drawing for tools/still.cjs */
el("rect", { width: 1920, height: 1080, fill: "#3a2418" }, svg);
const L = { pal: PAL.candle, ang: -20, rim: true };
const a = amata(grp(svg, { transform: "translate(200,820) scale(1.5)" }), defs, L);
a.set({ breath: 0.5 });
const a2 = amata(grp(svg, { transform: "translate(200,520) scale(1.2)" }), defs, {
  pal: PAL.dawn,
  ang: -30,
  rim: true,
});
a2.set({ sit: 1, eyes: 1, smile: 1, worry: 0, sweat: 0 });
el("rect", { x: 1000, width: 920, height: 1080, fill: "#28324a" }, svg);
const c = creature(grp(svg, { transform: "translate(1450,1060) scale(1.05)" }), defs, {
  pal: PAL.moon,
  ang: -50,
  rim: true,
});
c.set({
  open: [1, 1, 1, 0.6, 1, 0.3, 1, 0, 1, 1, 1, 0.5, 1, 0, 1, 1, 0.7, 1],
  reach: 0.4,
  claw: 0.5,
  look: [0.4, 0.2],
});
