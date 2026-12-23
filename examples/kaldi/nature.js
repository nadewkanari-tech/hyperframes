// Nature elements: mountain, pine, rock, sea waves, rain, wild geese
import { lerp, mulberry, hash, TAU } from "/core/lib.js";
import { PAL, smooth, poly, carve, wob, rgba, dense } from "./print.js";

// —— Mountain (original silhouette: two asymmetric slopes, a notch at the top) ——
export function mtnPts(cx, by, w, h) {
  const p = [];
  const L = 18;
  for (let i = 0; i <= L; i++) {
    const s = i / L;
    p.push([cx - w * 0.5 + w * 0.43 * s, by - h * Math.pow(s, 1.55) * 0.985]);
  }
  p.push([cx - w * 0.045, by - h * 1.0]);
  p.push([cx - w * 0.012, by - h * 0.955]);
  p.push([cx + w * 0.02, by - h * 0.968]);
  p.push([cx + w * 0.06, by - h * 0.992]);
  for (let i = 1; i <= L; i++) {
    const s = 1 - i / L;
    p.push([cx + w * 0.5 - w * 0.44 * s + (i === L ? 0 : 0), by - h * Math.pow(s, 1.8) * 0.99]);
  }
  return p;
}
// Snow line: above roughly frac of the height from the top; the lower edge is a slightly undulating line, with tapered snow fingers of uneven length hanging down the gullies
export function snowPts(cx, by, w, h, frac = 0.32, seed = 3) {
  const all = mtnPts(cx, by, w, h),
    yl = by - h * (1 - frac);
  const sl = Math.pow((by - yl) / (h * 0.985), 1 / 1.55),
    sr = Math.pow((by - yl) / (h * 0.99), 1 / 1.8);
  const xl = cx - w * 0.5 + w * 0.43 * sl,
    xr = cx + w * 0.5 - w * 0.44 * sr;
  const top = [[xl, yl]].concat(
    all.filter((q) => q[1] < yl - 1),
    [[xr, yl]],
  );
  const R = mulberry(seed),
    edge = [[xr, yl]],
    nf = 12,
    span = xr - xl;
  for (let f = nf - 1; f >= 0; f--) {
    const u = (f + 0.5 + (R() - 0.5) * 0.5) / nf,
      X = xl + span * u,
      mid = 1 - Math.pow(Math.abs(u - 0.5) * 2, 2.2);
    const r = R(),
      depth =
        h *
        (r < 0.3 ? 0.16 + R() * 0.08 : r < 0.7 ? 0.07 + R() * 0.05 : 0.03) *
        (0.35 + 0.65 * mid),
      fw = span * (0.012 + R() * 0.018);
    const lift = -h * (0.004 + R() * 0.02) * mid;
    edge.push(
      [X + fw * 2.4, yl + lift * 0.5],
      [X + fw, yl + depth * 0.35],
      [X + fw * 0.15, yl + depth],
      [X - fw * 0.5, yl + depth * 0.4],
      [X - fw * 2.2, yl + lift],
    );
  }
  edge.push([xl, yl]);
  for (let i = 1; i < edge.length; i++)
    if (edge[i][0] > edge[i - 1][0] - 2) edge[i][0] = edge[i - 1][0] - 2;
  return { top, edge: edge.filter((q) => q[0] >= xl - 1) };
}
function snowEdge(cx, by, w, h, frac, seed) {
  const { top, edge: e } = snowPts(cx, by, w, h, frac, seed),
    out = [e[0]];
  for (let i = 1; i < e.length - 1; i++) {
    const a = i === 1 ? e[0] : [(e[i - 1][0] + e[i][0]) / 2, (e[i - 1][1] + e[i][1]) / 2],
      c = e[i],
      b = [(e[i][0] + e[i + 1][0]) / 2, (e[i][1] + e[i + 1][1]) / 2];
    for (let k = 1; k <= 5; k++) {
      const t = k / 5,
        m = 1 - t;
      out.push([
        m * m * a[0] + 2 * m * t * c[0] + t * t * b[0],
        m * m * a[1] + 2 * m * t * c[1] + t * t * b[1],
      ]);
    }
  }
  out.push(e[e.length - 1]);
  return { top, edge: out };
}
export function snowPath(x, cx, by, w, h, frac, seed) {
  const { top, edge } = snowEdge(cx, by, w, h, frac, seed);
  x.moveTo(top[0][0], top[0][1]);
  top.concat(edge).forEach((q) => x.lineTo(q[0], q[1]));
  x.closePath();
}
export function mountain(x, cx, by, w, h, o = {}) {
  const pts = mtnPts(cx, by, w, h);
  if (o.body || o.grad) {
    x.save();
    x.beginPath();
    poly(x, pts);
    x.clip();
    if (o.grad) {
      const g = x.createLinearGradient(0, by - h, 0, by);
      o.grad.forEach(([s, c]) => g.addColorStop(s, c));
      x.fillStyle = g;
    } else x.fillStyle = o.body;
    x.fillRect(cx - w, by - h - 10, w * 2, h + 20);
    if (o.shade) {
      // shaded side of the right slope
      x.fillStyle = o.shade;
      x.beginPath();
      x.moveTo(cx + w * 0.02, by - h * 0.97);
      for (let i = 0; i <= 10; i++) {
        const s = i / 10;
        x.lineTo(
          cx + w * (0.02 + 0.16 * s) + Math.sin(s * 9) * w * 0.01,
          by - h * (0.97 - 0.97 * s),
        );
      }
      x.lineTo(cx + w, by);
      x.lineTo(cx + w, by - h);
      x.closePath();
      x.fill();
    }
    x.restore();
  }
  if (o.snow) {
    x.fillStyle = o.snow;
    x.beginPath();
    snowPath(x, cx, by, w, h, o.frac, o.seed);
    x.fill();
  }
  if (o.glow) {
    // faint red glow on the snow
    x.save();
    x.beginPath();
    snowPath(x, cx, by, w, h, o.frac, o.seed);
    x.clip();
    const g = x.createLinearGradient(cx - w * 0.1, 0, cx + w * 0.25, 0);
    g.addColorStop(0, rgba(o.glow, 0));
    g.addColorStop(1, rgba(o.glow, 0.75));
    x.fillStyle = g;
    x.fillRect(cx - w, by - h - 10, w * 2, h);
    x.restore();
  }
  if (o.lines) {
    const lw = o.lw || 2.6;
    x.fillStyle = o.lineCol || PAL.sumi;
    carve(x, wob(pts.slice(0, 20), lw * 0.5, 2), lw * 1.3, { taper: [0.35, 0.02], seed: 4 });
    carve(x, wob(pts.slice(19), lw * 0.5, 3), lw * 1.3, { taper: [0.02, 0.4], seed: 5 });
    if (o.snowLine) {
      const e = snowEdge(cx, by, w, h, o.frac, o.seed).edge;
      x.strokeStyle = o.snowLine;
      x.lineWidth = lw * 0.6;
      x.lineJoin = "round";
      x.beginPath();
      e.forEach((q, i) => (i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])));
      x.stroke();
    }
  }
  return pts;
}

// —— Pine: bent trunk + flat-topped needle "clouds" (fan-shaped needle tufts on the upper edge, flat lower edge) ——
function pinePad(x, cx, cy, r, o, R, lw) {
  const n = Math.max(3, Math.round(r / 16)),
    top = [],
    wdt = r * 1.35,
    ht = r * 0.42;
  for (let i = 0; i <= n; i++) {
    const u = i / n,
      X = cx - wdt + u * 2 * wdt;
    top.push([X, cy - ht * Math.pow(Math.sin(u * Math.PI), 0.7) * (0.8 + R() * 0.3)]);
  }
  const bot = [
    [cx + wdt, cy + ht * 0.12],
    [cx + wdt * 0.3, cy + ht * 0.22],
    [cx - wdt * 0.4, cy + ht * 0.18],
    [cx - wdt, cy + ht * 0.1],
  ];
  if (o.fills !== false) {
    x.fillStyle = o.needle || PAL.pine;
    x.beginPath();
    x.moveTo(top[0][0], top[0][1]);
    for (let i = 1; i <= n; i++) {
      const p0 = top[i - 1],
        p1 = top[i];
      x.quadraticCurveTo((p0[0] + p1[0]) / 2, Math.min(p0[1], p1[1]) - r * 0.16, p1[0], p1[1]);
    }
    bot.forEach((q) => x.lineTo(q[0], q[1]));
    x.closePath();
    x.fill();
  }
  if (o.lines !== false) {
    x.strokeStyle = PAL.sumi;
    x.lineCap = "round";
    for (let i = 1; i <= n; i++) {
      const p0 = top[i - 1],
        p1 = top[i],
        mx = (p0[0] + p1[0]) / 2,
        my = Math.min(p0[1], p1[1]) - r * 0.16,
        base = [mx, my + r * 0.34];
      x.lineWidth = lw * 0.5;
      for (let k = 0; k <= 8; k++) {
        const u = k / 8,
          ex = lerp(p0[0], p1[0], u),
          ey = lerp(p0[1], p1[1], u) - Math.sin(u * Math.PI) * r * 0.16;
        x.beginPath();
        x.moveTo(base[0], base[1]);
        x.lineTo(lerp(base[0], ex, 0.92), lerp(base[1], ey, 0.92));
        x.stroke();
      }
    }
    x.lineWidth = lw * 0.9;
    x.beginPath();
    x.moveTo(bot[3][0], bot[3][1]);
    bot
      .slice()
      .reverse()
      .forEach((q) => x.lineTo(q[0], q[1]));
    x.stroke();
  }
}
export function pine(x, bx, by, sc, o = {}) {
  const R = mulberry(o.seed || 7),
    lean = o.lean ?? -0.3,
    lw = o.lw || 2.4;
  const trunk = [];
  for (let i = 0; i <= 7; i++) {
    const s = i / 7;
    trunk.push([
      bx + Math.sin(s * 3.1 + (o.seed || 0)) * 26 * sc + lean * s * 170 * sc,
      by - s * 270 * sc,
    ]);
  }
  const th = (i) => (15 - i * 1.5) * sc;
  const tl = trunk.map(([a, b], i) => [a - th(i), b]),
    tr = trunk.map(([a, b], i) => [a + th(i), b]);
  if (o.fills !== false) {
    x.fillStyle = o.bark || PAL.woodD;
    x.beginPath();
    poly(x, tl.concat(tr.slice().reverse()));
    x.fill();
  }
  // branches
  const pads = [];
  trunk.forEach(([a, b], i) => {
    if (i < (o.minI || 2)) return;
    const side = (i + (o.seed || 0)) % 2 ? 1 : -1,
      len = (60 + R() * 70) * sc,
      ex = a + side * len,
      ey = b - (10 + R() * 25) * sc;
    if (o.fills !== false) {
      x.strokeStyle = o.bark || PAL.woodD;
      x.lineWidth = 7 * sc;
      x.lineCap = "round";
      x.beginPath();
      x.moveTo(a, b);
      x.quadraticCurveTo(a + side * len * 0.5, b + 8 * sc, ex, ey);
      x.stroke();
    }
    if (o.lines !== false) {
      x.strokeStyle = PAL.sumi;
      x.lineWidth = lw * 0.7;
      x.beginPath();
      x.moveTo(a, b - 3 * sc);
      x.quadraticCurveTo(a + side * len * 0.5, b + 5 * sc, ex, ey - 3 * sc);
      x.stroke();
    }
    pads.push([ex, ey, (34 + R() * 18) * sc]);
  });
  pads.push([trunk[7][0], trunk[7][1] - 6 * sc, 48 * sc]);
  if (o.extra) o.extra.forEach((c) => pads.push([bx + c[0] * sc, by + c[1] * sc, c[2] * sc]));
  pads.sort((p, q) => p[1] - q[1]).forEach(([cx, cy, r]) => pinePad(x, cx, cy, r, o, R, lw));
  if (o.lines !== false) {
    x.fillStyle = PAL.sumi;
    carve(x, tl, lw * 1.2, { taper: [0, 0.3], seed: 8 });
    carve(x, tr, lw * 1.2, { taper: [0, 0.3], seed: 9 });
    // bark scale pattern
    x.strokeStyle = PAL.sumi;
    x.lineWidth = lw * 0.45;
    for (let i = 0; i < 7; i++)
      for (let k = 0; k < 3; k++) {
        const a = trunk[i],
          b = trunk[i + 1],
          u = (k + 0.5) / 3,
          px = lerp(a[0], b[0], u) + (R() - 0.5) * th(i),
          py = lerp(a[1], b[1], u);
        x.beginPath();
        x.arc(px, py, 4 * sc, Math.PI * 0.1, Math.PI * 0.9);
        x.stroke();
      }
  }
}

// —— Rock (faceted planes + cun (皴, texture strokes)) ——
export function rock(x, pts, o = {}) {
  const lw = o.lw || 2.6;
  if (o.fill) {
    x.fillStyle = o.fill;
    x.beginPath();
    poly(x, pts);
    x.fill();
  }
  if (o.face) {
    x.save();
    x.beginPath();
    poly(x, pts);
    x.clip();
    x.fillStyle = o.face;
    o.facets.forEach((f) => {
      x.beginPath();
      poly(x, f);
      x.fill();
    });
    x.restore();
  }
  if (o.lines) {
    x.fillStyle = PAL.sumi;
    carve(x, wob(pts, 2, o.seed || 1), lw * 1.2, { closed: true, jit: 0.35, seed: o.seed || 1 });
    if (o.facets)
      o.facets.forEach((f, i) =>
        carve(x, f.slice(0, 3), lw * 0.8, { taper: [0.2, 0.6], seed: i + 3 }),
      );
  }
}

// —— Rain lines (two sets of angles, repositioned at 12fps) ——
export function rain(x, t, rect, o = {}) {
  const k = Math.floor(t * 12),
    R = mulberry(1000 + k),
    [x0, y0, x1, y1] = rect;
  const sets = o.sets || [
    [-1.34, 260, 2.1, PAL.sumi, 0.55],
    [-1.22, 140, 1.4, PAL.greyD, 0.45],
  ];
  x.save();
  x.lineCap = "butt";
  for (const [ang, n, lw, col, a] of sets) {
    x.strokeStyle = rgba(col, a);
    x.lineWidth = lw;
    x.beginPath();
    const dx = Math.cos(ang),
      dy = Math.sin(ang);
    for (let i = 0; i < n; i++) {
      const L = 70 + R() * 190,
        px = x0 + R() * (x1 - x0 + 200),
        py = y0 + R() * (y1 - y0 + L);
      x.moveTo(px, py);
      x.lineTo(px - dx * L, py - dy * L);
    }
    x.stroke();
  }
  x.restore();
}

// —— Wild geese (small V shapes) ——
export function goose(x, px, py, s, flap) {
  x.fillStyle = PAL.sumi;
  x.beginPath();
  const f = flap * 5 * s;
  x.moveTo(px - 9 * s, py - 2 * s - f);
  x.quadraticCurveTo(px - 3 * s, py - 1 * s, px, py + 1.2 * s);
  x.quadraticCurveTo(px + 3 * s, py - 1 * s, px + 9 * s, py - 2 * s - f);
  x.quadraticCurveTo(px + 3 * s, py + 0.6 * s, px, py + 2.6 * s);
  x.quadraticCurveTo(px - 3 * s, py + 0.6 * s, px - 9 * s, py - 2 * s - f);
  x.fill();
  x.beginPath();
  x.moveTo(px, py + 1);
  x.lineTo(px - 4.5 * s, py + 1.6 * s);
  x.lineWidth = 1.4 * s;
  x.strokeStyle = PAL.sumi;
  x.stroke();
}

// —— Wave claw: one hooked "finger" (white fill + Prussian blue outline), optionally with small sub-claws ——
export function claw(x, bx, by, ang, len, wid, curl, o = {}) {
  const n = 16,
    sp = [[bx, by]];
  let a = ang,
    px = bx,
    py = by;
  for (let i = 1; i <= n; i++) {
    const s = i / n;
    a = ang + curl * Math.pow(s, 2.6) * 3.4;
    px += (Math.cos(a) * len) / n;
    py += (Math.sin(a) * len) / n;
    sp.push([px, py]);
  }
  const Lp = [],
    Rp = [];
  for (let i = 0; i <= n; i++) {
    const s = i / n,
      q = sp[i],
      q2 = sp[Math.min(n, i + 1)],
      q1 = sp[Math.max(0, i - 1)];
    let dx = q2[0] - q1[0],
      dy = q2[1] - q1[1];
    const d = Math.hypot(dx, dy) || 1;
    dx /= d;
    dy /= d;
    const w = wid * 0.5 * (s < 0.22 ? 0.75 + s * 1.1 : Math.pow((1 - s) / 0.78, 0.85));
    Lp.push([q[0] - dy * w, q[1] + dx * w]);
    Rp.push([q[0] + dy * w, q[1] - dx * w]);
  }
  const outline = Lp.concat(Rp.reverse());
  x.fillStyle = o.fill || PAL.white;
  x.beginPath();
  poly(x, outline);
  x.fill();
  x.strokeStyle = o.ink || PAL.prusD;
  x.lineWidth = o.lw || 2.2;
  x.lineJoin = "round";
  x.beginPath();
  poly(x, outline);
  x.stroke();
  // forked claw tip: 2 more small hooks grow from the end
  if (o.sub && len > 40) {
    const tipI = Math.round(n * 0.62),
      q = sp[tipI],
      aT = ang + curl * Math.pow(0.62, 2.6) * 3.4;
    claw(x, q[0], q[1], aT - (curl > 0 ? 0.7 : -0.7), len * 0.3, wid * 0.42, curl * 1.5, {
      ...o,
      sub: 0,
    });
  }
  // small sub-claws (growing from the outer side)
  if (o.sub) {
    for (let k = 0; k < o.sub; k++) {
      const s = 0.35 + k * 0.22,
        i = Math.round(s * n),
        q = Rp[Rp.length - 1 - i] || Rp[0];
      const aa = ang + curl * Math.pow(s, 2.6) * 3.4 - (curl > 0 ? 1 : -1) * 0.95;
      claw(x, q[0], q[1], aa, len * 0.32 * (1 - s * 0.4), wid * 0.38, curl * 1.3, { ...o, sub: 0 });
    }
  }
  return sp[n];
}

// ————————————————————————— Highland motifs for the Kaldi prints —————————————————————————
// mode: 'fill' (colour blocks; pass the colour in o), 'key' (sumi lines) — the same geometry for every block, so the blocks register

// Coffee branch: opposite pairs of glossy pointed leaves, clusters of cherries hugging the branch at the nodes.
// part: 'wood' | 'leaf' | 'red' | 'key'. Returns the node points (for framing the camera).
export function coffee(x, pts, sc, part, seed = 1, o = {}) {
  const p = dense(pts, 10),
    n = p.length,
    R = mulberry(seed),
    nodes = [];
  let L = [0];
  for (let i = 1; i < n; i++)
    L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]));
  const tot = L[n - 1],
    at = (s) => {
      let i = 1;
      while (i < n - 1 && L[i] < s) i++;
      const u = (s - L[i - 1]) / (L[i] - L[i - 1] || 1);
      return [
        lerp(p[i - 1][0], p[i][0], u),
        lerp(p[i - 1][1], p[i][1], u),
        Math.atan2(p[i][1] - p[i - 1][1], p[i][0] - p[i - 1][0]),
      ];
    };
  if (part === "wood" || part === "key") {
    const w = 7 * sc;
    x.fillStyle = part === "key" ? PAL.sumi : PAL.woodD;
    if (part === "wood") carve(x, pts, w, { taper: [0, 0.9], seed, jit: 0.2 });
    else {
      const l = pts.map((q) => [q[0], q[1] - w * 0.45]),
        r = pts.map((q) => [q[0], q[1] + w * 0.45]);
      carve(x, l, 2 * Math.min(1.4, sc), { taper: [0, 0.5], seed });
      carve(x, r, 2 * Math.min(1.4, sc), { taper: [0, 0.5], seed: seed + 1 });
    }
  }
  const step = 74 * sc;
  for (let s = step * 0.6, k = 0; s < tot - step * 0.3; s += step * (0.85 + R() * 0.3), k++) {
    const [nx, ny, a] = at(s),
      size = (1 - (s / tot) * 0.45) * sc,
      rot = R() * 0.3;
    nodes.push([nx, ny]);
    for (const side of [-1, 1]) {
      const la = a + side * (1.0 + R() * 0.35) - 0.25 * side * rot,
        Ll = 86 * size * (0.8 + R() * 0.35),
        Wl = Ll * 0.36;
      const P = [],
        N = 14;
      for (let i = 0; i <= N; i++) {
        const u = i / N,
          wv = Wl * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.85)), 0.9) * 0.5;
        P.push([u * Ll, -wv + Math.sin(u * 19 + seed) * Wl * 0.025]);
      }
      for (let i = N; i >= 0; i--) {
        const u = i / N,
          wv = Wl * Math.pow(Math.sin(Math.PI * Math.pow(u, 0.85)), 0.9) * 0.5;
        P.push([u * Ll, wv + Math.sin(u * 17 + seed) * Wl * 0.025]);
      }
      P.push([Ll + 6 * size, side * 1.5 * size]); // drip tip
      x.save();
      x.translate(nx, ny);
      x.rotate(la);
      if (part === "leaf") {
        x.fillStyle = o.leaf || PAL.leaf;
        x.beginPath();
        poly(x, P);
        x.fill();
        x.fillStyle = o.leafL || PAL.leafL;
        x.beginPath();
        x.moveTo(0, 0);
        P.slice(0, N + 1).forEach((q) => x.lineTo(q[0], q[1] * 0.92));
        x.closePath();
        x.fill();
      } else if (part === "key") {
        x.fillStyle = PAL.sumi;
        carve(
          x,
          P.slice(0, N + 1).concat([[Ll + 6 * size, side * 1.5 * size]]),
          2.2 * Math.min(1.5, sc),
          { taper: [0.1, 0.3], seed: k + side, per: 2 },
        );
        carve(x, P.slice(N + 1), 2.2 * Math.min(1.5, sc), {
          taper: [0.3, 0.1],
          seed: k + 3,
          per: 2,
        });
        x.strokeStyle = PAL.sumi;
        x.lineWidth = 1.1 * Math.min(1.6, sc);
        x.beginPath();
        x.moveTo(2, 0);
        x.quadraticCurveTo(Ll * 0.5, side * 1.5, Ll, side * 1.2);
        x.stroke();
        x.lineWidth = 0.7 * Math.min(1.6, sc);
        for (let v = 1; v <= 4; v++) {
          const u = v / 5.2;
          x.beginPath();
          x.moveTo(u * Ll, 0);
          x.quadraticCurveTo(u * Ll + Wl * 0.25, -Wl * 0.22, u * Ll + Wl * 0.45, -Wl * 0.36);
          x.moveTo(u * Ll, 0);
          x.quadraticCurveTo(u * Ll + Wl * 0.25, Wl * 0.22, u * Ll + Wl * 0.45, Wl * 0.36);
          x.stroke();
        }
      }
      x.restore();
    }
    // cherries
    if (k > 0 && R() < (o.fruit ?? 0.9)) {
      const m = 3 + Math.floor(R() * 5);
      for (let j = 0; j < m; j++) {
        const ang = a + (j / m) * TAU + R() * 0.4,
          d = (6 + R() * 5) * sc,
          cx = nx + Math.cos(ang) * d,
          cy = ny + Math.sin(ang) * d * 0.8 + 3 * sc,
          r = (8.5 + R() * 2.5) * sc,
          rr = R();
        if (part === "red") {
          x.fillStyle = rr < 0.12 ? PAL.greenL : rr < 0.35 ? PAL.cherryD : PAL.beni;
          x.beginPath();
          x.ellipse(cx, cy, r, r * 0.88, ang, 0, TAU);
          x.fill();
        }
        if (part === "key") {
          x.strokeStyle = PAL.sumi;
          x.lineWidth = 1.5 * Math.min(1.5, sc);
          x.beginPath();
          x.ellipse(cx, cy, r, r * 0.88, ang, 0, TAU);
          x.stroke();
          x.lineWidth = 1 * Math.min(1.5, sc);
          const tx = cx + Math.cos(ang) * r * 0.55,
            ty = cy + Math.sin(ang) * r * 0.5;
          x.beginPath();
          x.arc(tx, ty, r * 0.16, 0, TAU);
          x.stroke();
        }
      }
    }
  }
  return nodes;
}
export function shrub(x, bx, by, sc, part, seed = 1, o = {}) {
  const R = mulberry(seed * 13 + 1),
    nodes = [],
    nb = o.branches || 7;
  for (let i = 0; i < nb; i++) {
    const a = -Math.PI / 2 + (i / (nb - 1) - 0.5) * (o.spread || 2.2) + (R() - 0.5) * 0.15,
      L = (250 + R() * 120) * sc;
    const pts = [
      [bx + (R() - 0.5) * 20 * sc, by],
      [bx + Math.cos(a) * L * 0.35, by + Math.sin(a) * L * 0.35 - 20 * sc],
      [bx + Math.cos(a) * L * 0.7 + (R() - 0.5) * 40 * sc, by + Math.sin(a) * L * 0.62 - 10 * sc],
      [bx + Math.cos(a) * L, by + Math.sin(a) * L * 0.55 + 30 * sc],
    ];
    nodes.push(...coffee(x, pts, sc * 0.82, part, seed * 10 + i, o));
  }
  return nodes;
}
// Flat-topped acacia: a forked trunk, wide flat canopy pads
export function acacia(x, bx, by, sc, part, seed = 1, o = {}) {
  const lw = o.lw || 2.4;
  const forks = [
    [-60, -175],
    [45, -190],
    [-5, -150],
  ];
  if (part === "fill") {
    x.strokeStyle = o.bark || PAL.woodD;
    x.lineCap = "round";
    x.lineWidth = 14 * sc;
    x.beginPath();
    x.moveTo(bx, by);
    x.lineTo(bx + 4 * sc, by - 80 * sc);
    x.stroke();
    x.lineWidth = 8 * sc;
    forks.forEach(([dx, dy]) => {
      x.beginPath();
      x.moveTo(bx + 4 * sc, by - 80 * sc);
      x.quadraticCurveTo(bx + dx * 0.4 * sc, by - 120 * sc, bx + dx * sc, by + dy * sc);
      x.stroke();
    });
  }
  const pads = [
    [0, -205, 170],
    [-80, -180, 95],
    [85, -196, 105],
    [10, -232, 110],
  ];
  pads.forEach(([dx, dy, w], i) => {
    const cx = bx + dx * sc,
      cy = by + dy * sc,
      ww = w * sc,
      hh = 22 * sc,
      top = [];
    for (let k = 0; k <= 10; k++) {
      const u = k / 10;
      top.push([
        cx - ww + u * 2 * ww,
        cy - hh * Math.pow(Math.sin(u * Math.PI), 0.5) * (0.7 + 0.3 * hash(seed * 31 + i * 7 + k)),
      ]);
    }
    const pts = top.concat([
      [cx + ww, cy + hh * 0.3],
      [cx - ww, cy + hh * 0.3],
    ]);
    if (part === "fill") {
      x.fillStyle = o.leaf || PAL.greenD;
      x.beginPath();
      smooth(x, pts, true);
      x.fill();
    } else {
      x.strokeStyle = PAL.sumi;
      x.lineWidth = lw;
      x.beginPath();
      smooth(x, pts, true);
      x.stroke();
      x.lineWidth = lw * 0.45;
      for (let k = 1; k < 10; k += 2) {
        x.beginPath();
        x.moveTo(top[k][0], top[k][1] + hh * 0.25);
        x.lineTo(top[k][0] + 6 * sc, top[k][1] + hh * 0.9);
        x.stroke();
      }
    }
  });
  if (part === "key") {
    x.fillStyle = PAL.sumi;
    carve(
      x,
      [
        [bx - 6 * sc, by],
        [bx - 2 * sc, by - 80 * sc],
      ],
      lw,
      { taper: [0, 0] },
    );
    carve(
      x,
      [
        [bx + 7 * sc, by],
        [bx + 10 * sc, by - 80 * sc],
      ],
      lw,
      { taper: [0, 0] },
    );
  }
}
// Amba: a flat-topped highland mountain with vertical cliff bands
export function ambaPts(cx, by, w, h, seed = 1) {
  const R = mulberry(seed);
  const p = [
    [cx - w / 2, by],
    [cx - w * 0.4, by - h * 0.22],
    [cx - w * 0.33, by - h * 0.5],
    [cx - w * 0.29, by - h * 0.9],
    [cx - w * 0.25, by - h],
  ];
  for (let k = 1; k < 6; k++)
    p.push([cx - w * 0.25 + (k * w * 0.5) / 6, by - h * (1 + (R() - 0.5) * 0.04)]);
  p.push(
    [cx + w * 0.25, by - h],
    [cx + w * 0.3, by - h * 0.86],
    [cx + w * 0.35, by - h * 0.45],
    [cx + w * 0.42, by - h * 0.2],
    [cx + w / 2, by],
  );
  return p;
}
export function amba(x, cx, by, w, h, part, seed = 1, o = {}) {
  const p = ambaPts(cx, by, w, h, seed);
  if (part === "fill") {
    x.fillStyle = o.col || PAL.prusL;
    x.beginPath();
    poly(x, p);
    x.fill();
  } else {
    x.strokeStyle = o.ink || PAL.sumi;
    x.lineWidth = o.lw || 2;
    x.lineJoin = "round";
    x.beginPath();
    x.moveTo(p[0][0], p[0][1]);
    p.forEach((q) => x.lineTo(q[0], q[1]));
    x.stroke();
    if (o.cliffs !== false) {
      const R = mulberry(seed + 5);
      x.lineWidth = (o.lw || 2) * 0.5;
      for (let k = 0; k < 12; k++) {
        const X = cx - w * 0.27 + R() * w * 0.54,
          y0 = by - h * (0.96 - R() * 0.05);
        x.beginPath();
        x.moveTo(X, y0);
        x.lineTo(X + (R() - 0.5) * 6, y0 + h * (0.18 + R() * 0.3));
        x.stroke();
      }
    }
  }
}
// Juniper (tid): a tall dark tree of stacked flat pads
export function juniper(x, bx, by, sc, part, seed = 1, o = {}) {
  const R = mulberry(seed * 5 + 2),
    H = 330 * sc,
    lw = o.lw || 2.2;
  if (part === "fill") {
    x.fillStyle = PAL.woodD;
    x.fillRect(bx - 5 * sc, by - H * 0.4, 10 * sc, H * 0.4);
  }
  for (let k = 0; k < 7; k++) {
    const u = k / 7,
      cy = by - H * (0.25 + u * 0.7),
      ww = (68 - u * 50) * sc * (0.85 + R() * 0.3),
      hh = 26 * sc,
      cx = bx + (R() - 0.5) * 18 * sc;
    const pts = [
      [cx - ww, cy + hh * 0.25],
      [cx - ww * 0.6, cy - hh * 0.5],
      [cx, cy - hh * 0.8],
      [cx + ww * 0.6, cy - hh * 0.5],
      [cx + ww, cy + hh * 0.25],
      [cx, cy + hh * 0.45],
    ];
    if (part === "fill") {
      x.fillStyle = o.leaf || PAL.pine;
      x.beginPath();
      smooth(x, pts, true);
      x.fill();
    } else {
      x.strokeStyle = PAL.sumi;
      x.lineWidth = lw;
      x.beginPath();
      smooth(x, pts, true);
      x.stroke();
    }
  }
}
// Round church: a drum wall with a door, a conical thatched roof, a cross on the finial
export function church(x, cx, by, r, part, o = {}) {
  const wh = r * 0.85,
    top = by - wh,
    apex = by - r * 2.25,
    lw = o.lw || 2.4;
  const roof = [
    [cx - r * 1.22, top + r * 0.06],
    [cx - r * 0.5, top - r * 0.55],
    [cx, apex],
    [cx + r * 0.5, top - r * 0.55],
    [cx + r * 1.22, top + r * 0.06],
    [cx, top + r * 0.2],
  ];
  if (part === "wall") {
    x.fillStyle = o.col || PAL.plaster;
    x.beginPath();
    x.moveTo(cx - r, top);
    x.lineTo(cx + r, top);
    x.lineTo(cx + r, by);
    x.quadraticCurveTo(cx, by + r * 0.14, cx - r, by);
    x.closePath();
    x.fill();
  }
  if (part === "door") {
    x.fillStyle = o.col || PAL.woodD;
    x.fillRect(cx - r * 0.18, by - wh * 0.72, r * 0.36, wh * 0.72 + r * 0.06);
  }
  if (part === "roof") {
    x.fillStyle = o.col || PAL.straw;
    x.beginPath();
    smooth(x, roof, true);
    x.fill();
  }
  if (part === "key") {
    x.strokeStyle = PAL.sumi;
    x.lineWidth = lw;
    x.lineJoin = "round";
    x.beginPath();
    x.moveTo(cx - r, top);
    x.lineTo(cx - r, by);
    x.quadraticCurveTo(cx, by + r * 0.14, cx + r, by);
    x.lineTo(cx + r, top);
    x.stroke();
    x.beginPath();
    smooth(x, roof, true);
    x.stroke();
    x.lineWidth = lw * 0.45;
    for (let k = -6; k <= 6; k++) {
      if (!k) continue;
      x.beginPath();
      x.moveTo(cx + k * r * 0.03, apex + r * 0.2);
      x.quadraticCurveTo(
        cx + k * r * 0.1,
        top - r * 0.3,
        cx + (k / 6) * r * 1.12,
        top + r * 0.08 - Math.abs(k) * 0.5,
      );
      x.stroke();
    }
    x.lineWidth = lw * 0.8;
    x.strokeRect(cx - r * 0.18, by - wh * 0.72, r * 0.36, wh * 0.72 + r * 0.06);
    // finial: pole, an egg-shaped ball, a cross with flared arms
    x.lineWidth = lw * 0.8;
    x.beginPath();
    x.moveTo(cx, apex);
    x.lineTo(cx, apex - r * 0.5);
    x.stroke();
    x.fillStyle = o.ball || PAL.white;
    x.beginPath();
    x.ellipse(cx, apex - r * 0.22, r * 0.06, r * 0.085, 0, 0, TAU);
    x.fill();
    x.stroke();
    const cy = apex - r * 0.58,
      a = r * 0.16;
    x.lineWidth = lw * 0.9;
    x.beginPath();
    x.moveTo(cx, cy - a);
    x.lineTo(cx, cy + a);
    x.moveTo(cx - a, cy);
    x.lineTo(cx + a, cy);
    x.stroke();
    [
      [0, -a],
      [0, a],
      [-a, 0],
      [a, 0],
    ].forEach(([dx, dy]) => {
      x.beginPath();
      x.arc(cx + dx, cy + dy, r * 0.035, 0, TAU);
      x.stroke();
    });
  }
}
// Jebena: a round-bellied clay coffee pot with a long neck and a spout
export function jebena(x, cx, by, s, tilt = 0, lw = 2) {
  x.save();
  x.translate(cx, by);
  x.rotate(tilt);
  x.scale(s / 100, s / 100);
  x.fillStyle = PAL.jebena;
  x.strokeStyle = PAL.sumi;
  x.lineWidth = (lw * 100) / s;
  x.beginPath();
  x.moveTo(-14, -60);
  x.lineTo(14, -60);
  x.lineTo(10, -48);
  x.quadraticCurveTo(46, -38, 40, -12);
  x.quadraticCurveTo(30, 6, 0, 6);
  x.quadraticCurveTo(-30, 6, -40, -12);
  x.quadraticCurveTo(-46, -38, -10, -48);
  x.closePath();
  x.fill();
  x.stroke();
  x.beginPath();
  x.moveTo(-34, -24);
  x.quadraticCurveTo(-60, -40, -66, -56);
  x.lineTo(-60, -58);
  x.quadraticCurveTo(-52, -42, -30, -32);
  x.closePath();
  x.fill();
  x.stroke(); // spout
  x.lineWidth = 6;
  x.beginPath();
  x.moveTo(12, -54);
  x.quadraticCurveTo(44, -60, 36, -26);
  x.stroke(); // handle
  x.strokeStyle = PAL.ochre;
  x.lineWidth = 2.4;
  x.beginPath();
  x.moveTo(-30, -26);
  x.quadraticCurveTo(0, -20, 30, -26);
  x.stroke();
  x.restore();
}
