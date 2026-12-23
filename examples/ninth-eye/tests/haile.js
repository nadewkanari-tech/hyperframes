/* eslint-disable no-unused-vars -- a test drawing for tools/still.cjs */
el("rect", { width: 1920, height: 1080, fill: "#2a1810" }, svg);
const L = { pal: PAL.candle, ang: 0, rim: true };
const g = grp(svg, { transform: "translate(700,900) scale(2.4)" });
const h = haile(g, defs, L);
h.set({ hand: [150, -112], blink: 0.2, look: 0.3 });
const L2 = { pal: PAL.moon, ang: -60, rim: true };
const g2 = grp(svg, { transform: "translate(1450,900) scale(1.4)" });
const h2 = haile(g2, defs, L2);
h2.set({ hand: [140, -118], blink: 0.6, tilt: -6, lean: 4 });
