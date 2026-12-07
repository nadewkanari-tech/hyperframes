/* eslint-disable no-unused-vars -- a library inlined into each scene by build.py; its functions are used there, not here */
// ---- the camera (from Four Bad Years): one monotone spline per axis, so every move is continuous and never overshoots
// monotone spline through keys [[t, v], ...]: one continuous curve that never overshoots a key
function spl(t, p) {
  const n = p.length;
  if (t <= p[0][0]) return p[0][1];
  if (t >= p[n - 1][0]) return p[n - 1][1];
  let i = 1;
  while (t > p[i][0]) i++;
  const [t0, v0] = p[i - 1],
    [t1, v1] = p[i];
  const sl = (j) => (p[j + 1][1] - p[j][1]) / (p[j + 1][0] - p[j][0]);
  const m = (j) => {
    if (j <= 0 || j >= n - 1) return 0;
    const a = sl(j - 1),
      b = sl(j);
    if (a * b <= 0) return 0;
    return Math.sign(a) * Math.min(Math.abs(a + b) / 2, 3 * Math.min(Math.abs(a), Math.abs(b)));
  };
  const h = t1 - t0,
    u = (t - t0) / h,
    u2 = u * u,
    u3 = u2 * u;
  return (
    (2 * u3 - 3 * u2 + 1) * v0 +
    (u3 - 2 * u2 + u) * h * m(i - 1) +
    (-2 * u3 + 3 * u2) * v1 +
    (u3 - u2) * h * m(i)
  );
}
// the camera: frame world point (px, py) at the frame centre, at scale s, tilted rot degrees
function camSet(world, px, py, s, rot = 0) {
  world.setAttribute(
    "transform",
    `translate(540,960) rotate(${rot.toFixed(3)}) scale(${s.toFixed(4)}) translate(${(-px).toFixed(2)},${(-py).toFixed(2)})`,
  );
}
// a camera path: keys for x, y, scale (and optional roll) on one spline each
function camPath(world, P) {
  return (t) => camSet(world, spl(t, P.x), spl(t, P.y), spl(t, P.s), P.r ? spl(t, P.r) : 0);
}
const place = (r, x, y, s = 1, flip = false, rot = 0) =>
  r.P.setAttribute(
    "transform",
    `translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${rot.toFixed(2)}) scale(${flip ? -s : s},${s})`,
  );
// a blink that comes round every few seconds, offset per character
const blinkAt = (t, ph = 0) => {
  const u = (((t + ph) % 3.9) + 3.9) % 3.9;
  return u < 0.18 ? 1 - Math.abs(u / 0.09 - 1) : 0;
};
