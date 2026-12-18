/* eslint-disable no-unused-vars -- a test drawing for tools/still.cjs */
el("rect", { width: 1920, height: 1080, fill: "#3b2418" }, svg);
const S = scrollTop(svg, defs);
for (let i = 0; i < 8; i++) S.eye(i, i < 6 ? 1 : i == 6 ? 0.6 : 0.3);
S.ninth(1, 0.8, [0.3, 0.2], 0.5, 1);
S.crawl(0.6);
S.angel(T);
const h = handTop(svg, defs);
h.setAttribute("transform", `translate(${EYE8[6][0] + 30},${EYE8[6][1]})`);
