/* eslint-disable no-unused-vars -- a library inlined into each scene by build.py; its functions are used there, not here */
// The Ninth Eye: shared drawing kit. scripts/build.py inlines it into every composition.
// Style: a cel-shaded storybook cartoon. Clean shapes with a warm dark outline, two-tone
// (hard-edged) shading from the scene's key light, a rim of light on the lit edge, and
// painted gradients behind. Everything is deterministic (seeded noise, no clocks).
const NS = "http://www.w3.org/2000/svg";
const INK = "#1b0f0c";
function el(tag, attrs, parent) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
function grp(parent, attrs) {
  return el("g", attrs || {}, parent);
}
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) | 0;
    let t = Math.imul(s ^ (s >>> 15), 1 | s);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// smooth 1D value noise, for flicker and drift
function vnoise(x, seed) {
  const h = (i) => {
    let v = Math.imul((i + seed * 7919) | 0, 374761393) ^ 0x5bd1e995;
    v = Math.imul(v ^ (v >>> 13), 1274126177);
    return ((v ^ (v >>> 16)) >>> 0) / 4294967296;
  };
  const i = Math.floor(x),
    f = x - i,
    u = f * f * (3 - 2 * f);
  return h(i) * (1 - u) + h(i + 1) * u;
}
function fbm(x, seed) {
  return vnoise(x, seed) * 0.6 + vnoise(x * 2.3, seed + 1) * 0.3 + vnoise(x * 5.1, seed + 2) * 0.1;
}
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
const smooth = (t) => {
  t = clamp(t);
  return t * t * (3 - 2 * t);
};
const smoother = (t) => {
  t = clamp(t);
  return t * t * t * (t * (t * 6 - 15) + 10);
};
const ramp = (t, a, b) => clamp((t - a) / (b - a));
const sramp = (t, a, b) => smoother(ramp(t, a, b));
// keyframed value with smooth easing between keys: keys = [[t, v], ...]; v may be a number or array
function keys(k, t) {
  if (t <= k[0][0]) return k[0][1];
  for (let i = 1; i < k.length; i++) {
    if (t <= k[i][0]) {
      const [t0, a] = k[i - 1],
        [t1, b] = k[i];
      const u = smoother((t - t0) / (t1 - t0));
      return Array.isArray(a) ? a.map((v, j) => lerp(v, b[j], u)) : lerp(a, b, u);
    }
  }
  return k[k.length - 1][1];
}

// ---------- paint: gradients and filters (ids are scene-local via FX)
let __uid = 0;
function uid(p) {
  return `${FX}-${p}${__uid++}`;
}
function defsOf(svg) {
  return svg.querySelector("defs") || el("defs", {}, svg);
}
function lin(defs, stops, x1, y1, x2, y2, user) {
  const id = uid("l");
  const g = el("linearGradient", { id, x1, y1, x2, y2 }, defs);
  if (user) g.setAttribute("gradientUnits", "userSpaceOnUse");
  stops.forEach(([o, c, a]) =>
    el("stop", { offset: o, "stop-color": c, "stop-opacity": a == null ? 1 : a }, g),
  );
  return `url(#${id})`;
}
function rad(defs, stops, cx, cy, r, user, fx, fy) {
  const id = uid("r");
  const g = el("radialGradient", { id, cx, cy, r }, defs);
  if (fx != null) {
    g.setAttribute("fx", fx);
    g.setAttribute("fy", fy);
  }
  if (user) g.setAttribute("gradientUnits", "userSpaceOnUse");
  stops.forEach(([o, c, a]) =>
    el("stop", { offset: o, "stop-color": c, "stop-opacity": a == null ? 1 : a }, g),
  );
  return `url(#${id})`;
}
// two-tone cel paint: lit colour toward the light, a hard edge, shadow colour away from it.
// ang: direction the light comes FROM, in degrees (0 = from the right, 90 = from below, -90 = from above)
function cel(defs, lit, shade, ang = 0, split = 0.5, soft = 0.03) {
  const a = (ang * Math.PI) / 180,
    dx = Math.cos(a) * 0.5,
    dy = Math.sin(a) * 0.5;
  return lin(
    defs,
    [
      [0, shade],
      [split - soft, shade],
      [split + soft, lit],
      [1, lit],
    ],
    0.5 - dx,
    0.5 - dy,
    0.5 + dx,
    0.5 + dy,
  );
}
// curved terminator: a radial gradient whose lit centre sits toward the light
function celR(defs, lit, shade, ang = 0, split = 0.62, soft = 0.04, reach = 0.42) {
  const a = (ang * Math.PI) / 180;
  return rad(
    defs,
    [
      [0, lit],
      [split - soft, lit],
      [split + soft, shade],
      [1, shade],
    ],
    0.5 + Math.cos(a) * reach,
    0.5 + Math.sin(a) * reach,
    0.85,
  );
}
function stdDefs(svg) {
  const d = defsOf(svg);
  d.innerHTML += `
  <filter id="${FX}-glow" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="6"/></filter>
  <filter id="${FX}-glow2" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="18"/></filter>
  <filter id="${FX}-blur3" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="3"/></filter>
  <filter id="${FX}-blur8" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="8"/></filter>
  <filter id="${FX}-fog" x="-30%" y="-60%" width="160%" height="220%"><feGaussianBlur stdDeviation="34"/></filter>
  <filter id="${FX}-rough" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" seed="3" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G"/></filter>
  <filter id="${FX}-tex" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.9 0.6" numOctaves="3" seed="11" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0.1  0 0 0 0 0.06  0 0 0 0 0.04  0 0 0 -1.6 1.1"/><feComposite in2="SourceGraphic" operator="in"/></filter>
  <filter id="${FX}-mottle" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.012" numOctaves="4" seed="5" result="n"/><feColorMatrix in="n" type="matrix" values="0 0 0 0 0.05  0 0 0 0 0.03  0 0 0 0 0.02  0 0 0 -2.2 1.25"/><feComposite in2="SourceGraphic" operator="in"/></filter>`;
  return d;
}
// a textured overlay inside a shape: draws the shape again with a noise filter (multiplied darkening)
function texture(parent, d, kind = "tex", opacity = 0.5, transform) {
  const a = { d, fill: "#000", filter: `url(#${FX}-${kind})`, opacity };
  if (transform) a.transform = transform;
  return el("path", a, parent);
}
// outlined, cel-shaded shape
function shape(parent, d, fill, opts = {}) {
  return el(
    "path",
    {
      d,
      fill,
      stroke: opts.stroke || INK,
      "stroke-width": opts.w == null ? 3.2 : opts.w,
      "stroke-linejoin": "round",
      "stroke-linecap": "round",
      ...(opts.attrs || {}),
    },
    parent,
  );
}
function line(parent, d, color, w, opts = {}) {
  return el(
    "path",
    {
      d,
      fill: "none",
      stroke: color,
      "stroke-width": w,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
      ...opts,
    },
    parent,
  );
}
// perfect-freehand stroke → closed path d
function pfPath(points, o) {
  const s = PF.getStroke(points, {
    size: 8,
    thinning: 0.6,
    smoothing: 0.6,
    streamline: 0.4,
    simulatePressure: false,
    ...o,
  });
  if (!s.length) return "";
  let d = `M${s[0][0].toFixed(1)},${s[0][1].toFixed(1)}`;
  for (let i = 1; i < s.length; i++) {
    const [x0, y0] = s[i - 1],
      [x1, y1] = s[i];
    d += ` Q${x0.toFixed(1)},${y0.toFixed(1)} ${((x0 + x1) / 2).toFixed(1)},${((y0 + y1) / 2).toFixed(1)}`;
  }
  return d + " Z";
}
// sample a cubic/quadratic chain given as an SVG path string into points (needs a live path element)
function samplePath(d, n, host) {
  const p = el("path", { d }, host);
  const L = p.getTotalLength(),
    pts = [];
  for (let i = 0; i <= n; i++) {
    const q = p.getPointAtLength((L * i) / n);
    pts.push([q.x, q.y]);
  }
  p.remove();
  return pts;
}
// two-bone IK: returns the elbow for shoulder s, hand h, bone lengths a and b; bend = +1 / -1
function ik(s, h, a, b, bend) {
  const dx = h[0] - s[0],
    dy = h[1] - s[1];
  let d = Math.hypot(dx, dy);
  d = Math.min(d, a + b - 0.01);
  const ca = clamp((a * a + d * d - b * b) / (2 * a * d), -1, 1);
  const ang = Math.atan2(dy, dx) + bend * Math.acos(ca);
  return [s[0] + Math.cos(ang) * a, s[1] + Math.sin(ang) * a];
}
// a limb from points, as a tapered filled path
function limbD(pts, w0, w1) {
  // build an outline by offsetting a polyline with interpolated width
  const L = [],
    R = [];
  const n = pts.length;
  for (let i = 0; i < n; i++) {
    const p = pts[i],
      q = pts[Math.min(n - 1, i + 1)],
      o = pts[Math.max(0, i - 1)];
    let tx = q[0] - o[0],
      ty = q[1] - o[1];
    const tl = Math.hypot(tx, ty) || 1;
    tx /= tl;
    ty /= tl;
    const w = lerp(w0, w1, i / (n - 1)) / 2;
    L.push([p[0] - ty * w, p[1] + tx * w]);
    R.push([p[0] + ty * w, p[1] - tx * w]);
  }
  const all = L.concat(R.reverse());
  let d = `M${all[0][0].toFixed(1)},${all[0][1].toFixed(1)}`;
  for (let i = 1; i < all.length; i++) d += ` L${all[i][0].toFixed(1)},${all[i][1].toFixed(1)}`;
  return d + " Z";
}
// smooth polyline through points (Catmull-Rom → cubic)
function crD(pts, closed) {
  const P = closed
    ? [pts[pts.length - 1], ...pts, pts[0], pts[1]]
    : [pts[0], ...pts, pts[pts.length - 1]];
  let d = `M${P[1][0].toFixed(1)},${P[1][1].toFixed(1)}`;
  for (let i = 1; i < P.length - 2; i++) {
    const p0 = P[i - 1],
      p1 = P[i],
      p2 = P[i + 1],
      p3 = P[i + 2];
    const c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += ` C${c1[0].toFixed(1)},${c1[1].toFixed(1)} ${c2[0].toFixed(1)},${c2[1].toFixed(1)} ${p2[0].toFixed(1)},${p2[1].toFixed(1)}`;
  }
  return closed ? d + " Z" : d;
}
