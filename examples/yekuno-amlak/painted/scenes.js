/* oxlint-disable */
// Classic browser scripts loaded in order by index.html: they share globals across files, so lint rules for modules do not apply.
"use strict";
// The painted world of Yekuno Amlak: grounds, rock, water, buildings, and the 14 shots.
// Every shot returns { c: camera {x,y,z,r}, draw(g) in world units, lights[], amb, night, over(g) screen overlay }.

let PAINTC;
function makePaint() {
  // ground ultramarine as paint: granular, deep, matte
  const s = 512,
    c = cnv(s, s),
    g = c.getContext("2d");
  g.drawImage(GRAINC, 0, 0);
  const im = g.getImageData(0, 0, s, s),
    d = im.data,
    A = [20, 30, 98],
    B = [58, 82, 176];
  for (let i = 0; i < d.length; i += 4) {
    const v = d[i] / 255,
      u = clamp(v * 1.15 - 0.1);
    d[i] = lerp(A[0], B[0], u);
    d[i + 1] = lerp(A[1], B[1], u);
    d[i + 2] = lerp(A[2], B[2], u);
  }
  g.putImageData(im, 0, 0);
  return c;
}
const ROCK = ["#b0543a", "#7a2f1e", "#e3906c"],
  STONE = ["#c9b79a", "#8f7c62", "#efe4cf"],
  WATER = ["#3d7fa6", "#285a7c", "#9cc7dd"];
const LIL = [LILAC, LILAC_D, LILAC_L],
  AZ = [AZUR, AZUR_D, AZUR_L],
  VE = [VERDI, VERDI_D, "#9fd8c0"],
  RO = ["#d4877c", "#94503f", "#f4c4b6"];

function sky(g, x0, y0, w, h, deep = 0) {
  if (!g.__paint) {
    g.__paint = g.createPattern(PAINTC, "repeat");
    g.__paint.setTransform(new DOMMatrix().scale(1.1));
  }
  g.fillStyle = g.__paint;
  g.fillRect(x0, y0, w, h);
  const gr = g.createLinearGradient(0, y0, 0, y0 + h);
  gr.addColorStop(0, `rgba(8,10,48,${0.35 + 0.3 * deep})`);
  gr.addColorStop(1, `rgba(20,30,100,${0.05 + 0.2 * deep})`);
  g.fillStyle = gr;
  g.fillRect(x0, y0, w, h);
}
function stars(g, R, x0, y0, w, h, n, rmin = 9, rmax = 20) {
  for (let i = 0; i < n; i++) {
    const x = x0 + R() * w,
      y = y0 + R() * h,
      r = lerp(rmin, rmax, R() * R()),
      rot = R();
    const p = P2((q) => star8(q, x, y, r, 0.42, rot, 8));
    g.save();
    g.translate(2, 3);
    g.fillStyle = "rgba(6,10,40,.5)";
    g.fill(p);
    g.restore();
    leaf(g, p, [x - r, y - r, 2 * r, 2 * r], { lw: 1.6, rimW: 2 });
    gpush(x, y, r * 3, 0.9);
  }
  for (let i = 0; i < n * 2; i++) triad(g, x0 + R() * w, y0 + R() * h, 1.8, 0.45, R() * TAU);
}
function goldRect(g, x, y, w, h, o = {}) {
  const p = P2((q) => q.rect(x, y, w, h));
  leaf(g, p, [x, y, w, h], o);
  return p;
}
function goldText(g, text, x, y, font, o = {}) {
  // text filled with leaf, also written into the glint mask
  g.font = font;
  g.textAlign = o.align || "center";
  g.textBaseline = "alphabetic";
  if (o.shadow !== false) {
    g.fillStyle = "rgba(40,14,4,.55)";
    g.fillText(text, x + 3, y + 4);
  }
  g.fillStyle = goldPat(g);
  g.fillText(text, x, y);
  g.fillStyle = `rgba(60,32,6,${0.18 + 0.4 * DIM})`;
  g.fillText(text, x, y);
  g.lineWidth = o.lw || 1.6;
  g.strokeStyle = INK;
  g.strokeText(text, x, y);
  if (MK) {
    MK.g.setTransform(MK.pre.multiply(g.getTransform()));
    MK.g.font = font;
    MK.g.textAlign = o.align || "center";
    MK.g.textBaseline = "alphabetic";
    MK.g.fillStyle = MK.col || "#fff";
    MK.g.fillText(text, x, y);
  }
}
function inkText(g, text, x, y, font, col = "#4a2c16", align = "center") {
  g.font = font;
  g.textAlign = align;
  g.textBaseline = "alphabetic";
  g.fillStyle = col;
  g.fillText(text, x, y);
}
function interlace(g, x0, y, w, h, cols = [VERM, OCHRE, VERD]) {
  // a braided Ethiopian band
  const band = P2((q) => q.rect(x0, y, w, h));
  paint(g, band, "#2a1a10", null, 0, 2.4);
  const n = Math.round(w / h),
    cw = w / n;
  for (let k = 0; k < 2; k++) {
    const pts = [];
    for (let i = 0; i <= n * 8; i++) {
      const u = i / (n * 8),
        x = x0 + u * w;
      pts.push([x, y + h / 2 + Math.sin(u * n * Math.PI + k * Math.PI) * h * 0.3]);
    }
    g.strokeStyle = INK;
    g.lineWidth = h * 0.24 + 3;
    g.stroke(polyPath(pts));
    g.strokeStyle = cols[k];
    g.lineWidth = h * 0.24;
    g.stroke(polyPath(pts));
  }
  for (let i = 0; i < n; i++) {
    g.fillStyle = cols[2];
    g.beginPath();
    g.arc(x0 + (i + 0.5) * cw, y + h / 2, h * 0.12, 0, TAU);
    g.fill();
    ink(
      g,
      P2((q) => q.arc(x0 + (i + 0.5) * cw, y + h / 2, h * 0.12, 0, TAU)),
      1.4,
    );
  }
  pearlLine(
    g,
    [
      [x0, y + 5],
      [x0 + w, y + 5],
    ],
    14,
    1.6,
    0.7,
  );
  pearlLine(
    g,
    [
      [x0, y + h - 5],
      [x0 + w, y + h - 5],
    ],
    14,
    1.6,
    0.7,
  );
}
function stripes(g, x, y, w, h, cols, n) {
  for (let i = 0; i < n; i++) {
    g.fillStyle = cols[i % cols.length];
    g.fillRect(x, y + (i * h) / n, w, h / n + 0.5);
  }
}
function rock(g, pts, col = ROCK, o = {}) {
  const p = polyPath(pts, true);
  paint(g, p, col[0], col[1], o.rim || 14, 2.6);
  const R = mulberry(o.seed || 7);
  g.save();
  g.clip(p);
  g.strokeStyle = rgba(col[1], 0.5);
  g.lineWidth = 2.4;
  const xs = pts.map((q) => q[0]),
    ys = pts.map((q) => q[1]),
    x0 = Math.min(...xs),
    x1 = Math.max(...xs),
    y0 = Math.min(...ys),
    y1 = Math.max(...ys);
  for (let i = 0; i < (o.n || 14); i++) {
    const x = lerp(x0, x1, R()),
      y = lerp(y0, y1, R()),
      l = 40 + R() * 90;
    g.beginPath();
    g.moveTo(x - l / 2, y + 6);
    g.quadraticCurveTo(x, y - 8, x + l / 2, y + 4);
    g.stroke();
  }
  for (let i = 0; i < (o.n || 14) / 2; i++)
    triad(g, lerp(x0, x1, R()), lerp(y0, y1, R()), 2.4, 0.7, R() * TAU);
  g.restore();
}
function spire(g, bx, by, w, h, lean, col, seed, pale) {
  const R = mulberry(seed),
    pts = spirePts(bx, by, w, h, lean, R),
    p = polyPath(pts, true);
  g.fillStyle = col[0];
  g.fill(p);
  g.save();
  g.clip(p);
  const tip = pts.reduce((a, q) => (q[1] < a[1] ? q : a), pts[0]);
  g.fillStyle = rgba(col[1], pale ? 0.3 : 0.5);
  g.beginPath();
  g.moveTo(tip[0] + w * 0.02, tip[1] - 5);
  g.lineTo(bx + w * 0.6, by + 5);
  g.lineTo(bx + w * 0.1, by + 5);
  g.closePath();
  g.fill();
  g.strokeStyle = col[1];
  g.lineWidth = Math.max(4, w * 0.03);
  g.stroke(p);
  g.restore();
  ink(g, p, pale ? 2 : 2.6, pale ? "#4a3a40" : INK);
  g.strokeStyle = "rgba(255,252,238,.85)";
  g.lineWidth = 2.2 * LWH;
  for (let k = 1; k < pts.length - 1; k++) {
    const a = pts[k],
      b = pts[k + 1];
    if (Math.abs(a[1] - b[1]) < 0.5 && Math.abs(a[0] - b[0]) > 2) {
      g.beginPath();
      g.moveTo(a[0], a[1] + 4);
      g.lineTo(b[0], b[1] + 4);
      g.stroke();
    }
  }
  g.strokeStyle = rgba(col[2], 0.9);
  g.lineWidth = 4 * LWH;
  g.beginPath();
  g.moveTo(tip[0] - w * 0.04, tip[1] + h * 0.05);
  g.lineTo(lerp(tip[0], bx - w * 0.3, 0.45), lerp(tip[1], by, 0.45));
  g.stroke();
  if (!pale) triad(g, bx - w * 0.15, by - h * 0.35, 3, 0.8, 1);
  maskErase(g, p);
}
function clump(g, cx, by, h, w, cols, seed, pale) {
  // one tall spire with smaller ones leaning off it
  const R = mulberry(seed),
    items = [{ bx: cx, h, w, lean: (R() - 0.5) * 0.06, c: 0, dy: 0 }];
  for (let k = 1; k <= 4; k++) {
    const sd = k % 2 ? -1 : 1,
      rank = Math.ceil(k / 2);
    items.push({
      bx: cx + sd * w * (0.42 + 0.3 * R()) * rank,
      h: (h * (0.3 + 0.3 * R())) / Math.pow(rank, 0.35),
      w: w * (0.62 + 0.25 * R()),
      lean: sd * (0.05 + 0.09 * R()),
      c: k,
      dy: 15 + R() * 40 * rank,
    });
  }
  items
    .sort((a, b) => b.h - a.h)
    .forEach((it, i) =>
      spire(
        g,
        it.bx,
        by + it.dy,
        it.w,
        it.h,
        it.lean,
        cols[it.c % cols.length],
        seed * 13 + i,
        pale,
      ),
    );
}
function cloud(g, x, y, w, s, seed) {
  const R = mulberry(seed),
    bumps = Array.from({ length: 9 }, () => 0.6 + R() * 0.8),
    n = 14,
    pts = [];
  for (let k = 0; k <= n; k++) {
    const u = k / n;
    pts.push([x - w / 2 + u * w, y - Math.sin(u * Math.PI) * 18 * s]);
  }
  const th = 70 * s,
    top = [],
    bot = [],
    C = catmull(pts, 4);
  for (let i = 0; i < C.length; i++) {
    const u = i / (C.length - 1),
      env = Math.sin(u * Math.PI),
      b = bumps[Math.floor(u * 8.999)],
      sc = Math.abs(Math.sin(u * Math.PI * 9)) * 22 * s * b;
    top.push([C[i][0], C[i][1] - th * env * 0.7 - sc * env]);
    bot.push([C[i][0], C[i][1] + th * env * 0.3]);
  }
  const p = polyPath(top.concat(bot.reverse()), true);
  g.fillStyle = "#eef0f8";
  g.fill(p);
  rimShade(g, p, "rgba(110,140,210,.65)", 16);
  ink(g, p, 2.4);
  maskErase(g, p);
  g.strokeStyle = "rgba(80,110,190,.65)";
  g.lineWidth = 2.6;
  for (let k = 1; k < 5; k++) {
    const i = Math.floor((k / 5) * (C.length - 1));
    g.beginPath();
    g.arc(C[i][0], C[i][1] - th * 0.12, th * 0.26, Math.PI * 0.1, Math.PI * 1.3);
    g.stroke();
  }
  pearlLine(
    g,
    bot
      .slice(Math.floor(bot.length * 0.2), Math.floor(bot.length * 0.8))
      .map((q) => [q[0], q[1] - 9]),
    18 * s,
    2.2,
    0.7,
  );
}
function water(g, x0, y0, w, h, t, seed = 3) {
  const p = P2((q) => q.rect(x0, y0, w, h));
  paint(g, p, WATER[0], WATER[1], 10, 2.4);
  const R = mulberry(seed);
  g.save();
  g.clip(p);
  g.strokeStyle = "rgba(255,252,238,.7)";
  g.lineWidth = 2 * LWH;
  g.lineCap = "round";
  for (let i = 0; i < (w * h) / 9000; i++) {
    const x = x0 + R() * w + Math.sin(t * 0.8 + i) * 6,
      y = y0 + R() * h,
      l = 18 + R() * 26;
    g.beginPath();
    g.moveTo(x - l / 2, y);
    g.quadraticCurveTo(x - l / 4, y - 6, x, y);
    g.quadraticCurveTo(x + l / 4, y + 6, x + l / 2, y);
    g.stroke();
  }
  g.restore();
}
function tree(g, x, y, s, seed) {
  const tr = P2((q) => {
    q.moveTo(x - 7 * s, y);
    q.lineTo(x - 4 * s, y - 90 * s);
    q.lineTo(x + 4 * s, y - 90 * s);
    q.lineTo(x + 7 * s, y);
    q.closePath();
  });
  paint(g, tr, WOOD, WOOD_D, 3, 2);
  const R = mulberry(seed),
    cr = P2((q) => {
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * TAU,
          r = (44 + R() * 12) * s;
        q.moveTo(x + Math.cos(a) * 34 * s + r, y - 120 * s + Math.sin(a) * 26 * s);
        q.arc(x + Math.cos(a) * 34 * s, y - 120 * s + Math.sin(a) * 26 * s, r, 0, TAU);
      }
      q.arc(x, y - 120 * s, 60 * s, 0, TAU);
    });
  paint(g, cr, VERD, VERD_D, 10 * s, 2.4);
  for (let k = 0; k < 10; k++)
    triad(g, x + (R() - 0.5) * 100 * s, y - 120 * s + (R() - 0.5) * 70 * s, 2.4, 0.8, R() * TAU);
}
function lamp(g, x, y, t, k = 1) {
  // a hanging oil lamp: chain, bowl, small flame
  g.strokeStyle = INK;
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(x, y - 160);
  g.lineTo(x, y - 14);
  g.stroke();
  const b = P2((q) => {
    q.moveTo(x - 20, y - 14);
    q.quadraticCurveTo(x, y + 14, x + 20, y - 14);
    q.closePath();
  });
  leaf(g, b, [x - 20, y - 16, 40, 30], { lw: 1.6, rimW: 2 });
  const f = Math.floor(t * 10) % 3,
    h = [16, 19, 14][f];
  const fl = P2((q) => {
    q.moveTo(x - 6, y - 14);
    q.quadraticCurveTo(x - 6, y - 14 - h * 0.6, x + [0, 1.5, -1][f], y - 14 - h);
    q.quadraticCurveTo(x + 6, y - 14 - h * 0.6, x + 6, y - 14);
    q.closePath();
  });
  g.fillStyle = VERM;
  g.fill(fl);
  g.fillStyle = OCHRE_L;
  g.beginPath();
  g.ellipse(x, y - 19, 2.6, 5, 0, 0, TAU);
  g.fill();
  maskErase(g, fl);
  return { type: "r", x, y: y - 22, r: 520, a: 0.85 * k * (0.92 + 0.08 * Math.sin(t * 13 + x)) };
}
function arch(g, x, y, w, h, o = {}) {
  // a horseshoe arch with a gold ground inside
  const p = P2((q) => {
    q.moveTo(x - w / 2, y);
    q.lineTo(x - w / 2, y - h + w / 2);
    q.arc(x, y - h + w / 2, w / 2, Math.PI, 0);
    q.lineTo(x + w / 2, y);
    q.closePath();
  });
  leaf(g, p, [x - w / 2, y - h, w, h], { lw: 2.6, rimW: 8 });
  const fr = P2((q) => {
    q.moveTo(x - w / 2 - 26, y);
    q.lineTo(x - w / 2 - 26, y - h + w / 2);
    q.arc(x, y - h + w / 2, w / 2 + 26, Math.PI, 0);
    q.lineTo(x + w / 2 + 26, y);
    q.lineTo(x + w / 2, y);
    q.lineTo(x + w / 2, y - h + w / 2);
    q.arc(x, y - h + w / 2, w / 2, 0, Math.PI, true);
    q.lineTo(x - w / 2, y);
    q.closePath();
  });
  paint(g, fr, o.col || VERM, o.colD || VERM_D, 6, 2.4);
  pearls(g, x, y - h + w / 2, w / 2 + 13, 34, 2.2, 0.9, Math.PI, TAU);
  g.save();
  g.clip(p);
  g.fillStyle = "rgba(92,48,4,.55)"; // punched rosettes in the gold
  for (let yy = y - h + 40; yy < y; yy += 70)
    for (let xx = x - w / 2 + 35 + (((yy / 70) | 0) % 2) * 35; xx < x + w / 2; xx += 70)
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * TAU;
        g.beginPath();
        g.arc(xx + Math.cos(a) * 9, yy + Math.sin(a) * 9, 1.6, 0, TAU);
        g.fill();
      }
  g.restore();
  gpush(x, y - h * 0.6, 110, 0.8);
  return p;
}
function vframe(g, x, y, w, h, bw = 26, col = VERM) {
  // a vermilion frame with pearls and gold corner squares
  const p = P2((q) => {
    q.rect(x - bw, y - bw, w + 2 * bw, h + 2 * bw);
    q.rect(x, y, w, h);
  });
  g.save();
  g.fillStyle = col;
  g.fill(p, "evenodd");
  g.restore();
  ink(
    g,
    P2((q) => q.rect(x - bw, y - bw, w + 2 * bw, h + 2 * bw)),
    2.4,
  );
  ink(
    g,
    P2((q) => q.rect(x, y, w, h)),
    2.4,
  );
  maskErase(
    g,
    P2((q) => {
      q.rect(x - bw, y - bw, w + 2 * bw, bw);
      q.rect(x - bw, y + h, w + 2 * bw, bw);
      q.rect(x - bw, y, bw, h);
      q.rect(x + w, y, bw, h);
    }),
  );
  pearlLine(
    g,
    [
      [x - bw / 2, y - bw / 2],
      [x + w + bw / 2, y - bw / 2],
    ],
    16,
    2,
    0.85,
  );
  pearlLine(
    g,
    [
      [x - bw / 2, y + h + bw / 2],
      [x + w + bw / 2, y + h + bw / 2],
    ],
    16,
    2,
    0.85,
  );
  pearlLine(
    g,
    [
      [x - bw / 2, y - bw / 2],
      [x - bw / 2, y + h + bw / 2],
    ],
    16,
    2,
    0.85,
  );
  pearlLine(
    g,
    [
      [x + w + bw / 2, y - bw / 2],
      [x + w + bw / 2, y + h + bw / 2],
    ],
    16,
    2,
    0.85,
  );
  for (const [cx, cy] of [
    [x - bw / 2, y - bw / 2],
    [x + w + bw / 2, y - bw / 2],
    [x - bw / 2, y + h + bw / 2],
    [x + w + bw / 2, y + h + bw / 2],
  ])
    goldRect(g, cx - bw * 0.7, cy - bw * 0.7, bw * 1.4, bw * 1.4, { lw: 2 });
}
function roundel(g, x, y, r, inner, o = {}) {
  // a round frame: vermilion ring, pearls, gold ground inside (or blank vellum)
  const ring = P2((q) => {
    q.arc(x, y, r + 18, 0, TAU);
    q.arc(x, y, r, 0, TAU, true);
  });
  paint(g, ring, o.ring || VERM, o.ringD || VERM_D, 4, 2.4);
  pearls(g, x, y, r + 9, Math.round(r / 5), 2.2, 0.9);
  const d = P2((q) => q.arc(x, y, r, 0, TAU));
  if (o.blank) {
    paint(g, d, VELL, "#c9b386", 8, 2.2);
  } else leaf(g, d, [x - r, y - r, 2 * r, 2 * r], { lw: 2.2, rimW: 6 });
  if (inner) {
    g.save();
    g.clip(d);
    inner();
    g.restore();
  }
  ink(g, d, 2.2);
}
function scrollLabel(g, text, x, y, w, k = 1, size = 30) {
  // a small vellum scroll with a name, pen-wiped by k
  const h = size * 1.6,
    band = P2((q) => {
      q.moveTo(x - w / 2, y - h / 2);
      q.bezierCurveTo(x - w * 0.2, y - h / 2 - 6, x + w * 0.2, y - h / 2 + 6, x + w / 2, y - h / 2);
      q.lineTo(x + w / 2, y + h / 2);
      q.bezierCurveTo(x + w * 0.2, y + h / 2 + 6, x - w * 0.2, y + h / 2 - 6, x - w / 2, y + h / 2);
      q.closePath();
    });
  for (const sd of [-1, 1]) {
    const ex = x + (sd * w) / 2,
      tl = P2((q) => {
        q.moveTo(ex, y - h / 2 + 6);
        q.lineTo(ex + sd * 30, y - h / 2 + 12);
        q.lineTo(ex + sd * 18, y);
        q.lineTo(ex + sd * 32, y + h / 2 + 8);
        q.lineTo(ex, y + h / 2 - 2);
        q.closePath();
      });
    paint(g, tl, "#d8c69c", "#a8926a", 5, 2);
  }
  paint(g, band, VELL, "#c9b386", 6, 2.2);
  if (k > 0) {
    g.save();
    g.clip(band);
    g.beginPath();
    g.rect(x - w / 2, y - h, w * k, h * 2);
    g.clip();
    inkText(g, text, x, y + size * 0.34, `${size}px Fell`);
    g.restore();
    reg("lbl-" + text, text, g, x - w / 2, y - h / 2, x + w / 2, y + h / 2);
  }
}

// ================================================================= SHOTS
// helper: camera by keyframes [t, x, y, logz]
function camT(keys) {
  const f = track(keys.map((k) => [k[0], [k[1], k[2], Math.log(k[3])]]));
  return (t) => {
    const [x, y, lz] = f(t);
    return { x, y, z: Math.exp(lz), r: 0 };
  };
}
const YK = CAST.yek,
  YKC = CAST.yekC;

// ---- 1. Title: his face on a gold ground, painted in layers (0–4.2)
function shotTitle(t) {
  const c = { x: 540, y: 960, z: 1 + 0.05 * ss(seg(t, 0, 4.2)), r: 0 };
  return {
    c,
    amb: 0.12,
    lights: () => [
      { type: "b", x: lerp(-300, 1400, seg(t, 1.6, 3.9)), y: 0, nx: 0.8, ny: 0.6, w: 200, a: 0.85 },
    ],
    draw(g) {
      goldRect(g, -200, -200, 1480, 2320, { lw: 0, rimW: 0, line: false, dim: 0.55 });
      const lay = ss(seg(t, 0.25, 2.4));
      figure(g, YK, {
        x: 540,
        y: 1370,
        s: 2.45,
        lay,
        arms: [
          [0.1, 0.1],
          [0.1, 0.1],
        ],
        look: 0,
        blink: t > 3.0 && t < 3.12 ? 1 : 0,
      });
      // title plaque
      const k = ss(seg(t, 0.8, 1.8)),
        p = P2((q) => q.rect(140, 90, 800, 300));
      if (k > 0) {
        g.save();
        g.globalAlpha = k;
        paint(g, p, VERM, VERM_D, 10, 2.6);
        g.restore();
        vframe(g, 140, 90, 800, 300, 18, ULTRA);
        g.save();
        g.beginPath();
        g.rect(140, 90, 800 * ss(seg(t, 1.2, 2.4)), 300);
        g.clip();
        goldText(g, "ይኩኖ አምላክ", 540, 210, "700 92px Geez");
        goldText(g, "YEKUNO AMLAK", 540, 340, "80px Uncial");
        g.restore();
        reg("title", "ይኩኖ አምላክ YEKUNO AMLAK", g, 140, 90, 940, 390);
      }
    },
  };
}

// ---- 2. Roha: a church cut down into the living rock (4.2–13.0)
const camRoha = camT([
  [4.2, 540, 830, 2.7],
  [6.8, 540, 980, 1.0],
  [10.5, 540, 1030, 0.98],
  [13.0, 540, 1120, 1.12],
]);
function shotRoha(t) {
  const c = camRoha(t);
  return {
    c,
    amb: 0.1,
    lights: () => [
      {
        type: "r",
        x: 540,
        y: 820,
        r: 380,
        a: 1.1 * ss(seg(t, 4.4, 5.4)) * (1 - 0.6 * ss(seg(t, 7, 9))),
      },
      { type: "b", x: lerp(-200, 1400, seg(t, 8.5, 12.5)), y: 900, nx: 1, ny: 0.2, w: 200, a: 0.8 },
    ],
    draw(g) {
      sky(g, -600, -400, 2300, 1180);
      stars(g, mulberry(4), -500, -350, 2100, 700, 14);
      cloud(g, 180, 330, 360, 0.9, 2);
      cloud(g, 900, 520, 420, 1.0, 5);
      // the rock plateau, with the pit cut into it
      rock(
        g,
        [
          [-700, 760],
          [1780, 760],
          [1780, 2600],
          [-700, 2600],
        ],
        ROCK,
        { n: 40, seed: 3 },
      );
      const pit = P2((q) => q.rect(170, 760, 740, 1000));
      paint(g, pit, "#7d3524", "#5a2416", 18, 2.6);
      // steps down the left wall
      for (let i = 0; i < 9; i++) {
        const st = P2((q) => q.rect(60 + i * 12, 780 + i * 100, 110 - i * 12, 24));
        paint(g, st, ROCK[2], ROCK[0], 4, 2);
      }
      // the church: carved block, three storeys of windows, cross on the roof
      const ch = P2((q) => {
        q.rect(290, 870, 500, 830);
      });
      paint(g, ch, ROCK[0], ROCK[1], 16, 2.6);
      g.strokeStyle = ROCK[1];
      g.lineWidth = 6;
      for (const y of [1080, 1330, 1560]) {
        g.beginPath();
        g.moveTo(290, y);
        g.lineTo(790, y);
        g.stroke();
      }
      const win = (x, y, w, h) => {
        const p = P2((q) => {
          q.moveTo(x - w / 2, y + h);
          q.lineTo(x - w / 2, y + w / 2);
          q.arc(x, y + w / 2, w / 2, Math.PI, 0);
          q.lineTo(x + w / 2, y + h);
          q.closePath();
        });
        paint(g, p, "#2a120a", null, 0, 2.2);
        g.strokeStyle = ROCK[2];
        g.lineWidth = 4;
        g.beginPath();
        g.moveTo(x, y + 4);
        g.lineTo(x, y + h);
        g.moveTo(x - w / 2, y + h * 0.5);
        g.lineTo(x + w / 2, y + h * 0.5);
        g.stroke();
      };
      for (const x of [370, 540, 710]) {
        win(x, 930, 56, 110);
        win(x, 1170, 60, 120);
      }
      const door = P2((q) => {
        q.moveTo(490, 1700);
        q.lineTo(490, 1610);
        q.arc(540, 1610, 50, Math.PI, 0);
        q.lineTo(590, 1700);
        q.closePath();
      });
      paint(g, door, "#2a120a", null, 0, 2.4);
      hiLine(
        g,
        [
          [300, 880],
          [300, 1690],
        ],
        2.4,
        0.5,
      );
      triad(g, 330, 1400, 3, 0.8);
      triad(g, 750, 1000, 3, 0.8);
      // the relief cross on the roof (gold): three nested crosses as at the rock churches
      for (const [s, d] of [
        [1, 0.15],
        [0.66, 0.2],
        [0.33, 0.25],
      ]) {
        const cr = P2((q) => {
          q.rect(540 - 30 * s, 800 - 170 * s * 0.5, 60 * s, 170 * s);
          q.rect(540 - 85 * s, 800 - 30 * s, 170 * s, 60 * s);
        });
        leaf(g, cr, [540 - 90 * s, 800 - 90 * s, 180 * s, 180 * s], { lw: 2.2, rimW: 3, dim: d });
      }
      gpush(540, 800, 120, 1.2);
      // the trench floor and priests walking with sistrums
      const fl = P2((q) => q.rect(170, 1700, 740, 60));
      paint(g, fl, ROCK[2], ROCK[0], 6, 2.2);
      for (let i = 0; i < 4; i++) {
        const x = ((140 + i * 200 + (t - 4.2) * 34) % 860) + 110,
          ph = (t * 1.6 + i * 0.25) % 1;
        figure(g, CAST.priest, {
          x,
          y: 1745,
          s: 0.5,
          step: Math.sin(ph * TAU) * 0.6,
          arms: [
            [0.3, 0.2],
            [0.9, -1.6],
          ],
          right: "sistrum",
          look: 0.6,
        });
      }
      tree(g, 1000, 770, 1.1, 8);
      tree(g, 70, 770, 0.8, 9);
    },
  };
}

// ---- 3. Masons above, the Zagwe king below (13.0–22.6)
const camKing = camT([
  [13.0, 540, 880, 0.95],
  [15.6, 540, 920, 0.98],
  [17.6, 540, 2330, 1.0],
  [20.0, 540, 2400, 1.25],
  [22.6, 540, 2440, 1.5],
]);
function shotKing(t) {
  const c = camKing(t),
    lamps = [];
  return {
    c,
    amb: 0.1,
    lights: () =>
      lamps.concat([
        {
          type: "b",
          x: 540,
          y: lerp(1500, 2900, seg(t, 17.2, 21.5)),
          nx: 0.2,
          ny: 1,
          w: 260,
          a: 0.6 * ss(seg(t, 17.2, 18)),
        },
      ]),
    draw(g) {
      // upper register: masons carving a church out of a red rock face
      sky(g, -600, -400, 2300, 900);
      cloud(g, 820, 160, 360, 0.8, 11);
      rock(
        g,
        [
          [-600, 330],
          [1700, 330],
          [1700, 1300],
          [-600, 1300],
        ],
        ROCK,
        { n: 30, seed: 12 },
      );
      const half = P2((q) => {
        q.rect(330, 520, 420, 640);
      });
      paint(g, half, "#8f3d28", ROCK[1], 12, 2.4);
      g.save();
      g.setLineDash([10, 8]);
      g.strokeStyle = ROCK[2];
      g.lineWidth = 3;
      g.strokeRect(380, 580, 320, 520);
      g.restore();
      for (const x of [430, 540, 650]) {
        const w = P2((q) => {
          q.moveTo(x - 24, 760);
          q.lineTo(x - 24, 700);
          q.arc(x, 700, 24, Math.PI, 0);
          q.lineTo(x + 24, 760);
          q.closePath();
        });
        paint(g, w, "#2a120a", null, 0, 2);
      }
      for (const [x, k] of [
        [250, 0],
        [540, 0.33],
        [840, 0.66],
      ]) {
        const hit = Math.pow(Math.abs(Math.sin((t * 1.6 + k) * Math.PI)), 3);
        figure(g, CAST.mason, {
          x,
          y: 1240,
          s: 0.82,
          kneel: 1,
          arms: [
            [2.4 - hit * 0.9, -0.9],
            [1.0, -0.6],
          ],
          left: "mallet",
          right: "chisel",
          look: 0.4,
        });
        const hp = Math.floor(t * 1.6 + k) !== Math.floor(t * 1.6 + k - 1 / 30);
        if (hp) for (let j = 0; j < 4; j++) triad(g, x + 40 + j * 9, 1080 - j * 12, 2.2, 0.9, j);
      }
      interlace(g, -600, 1300, 2300, 90);
      // lower register: the hall, a gold-ground arch, lamps, the king enthroned
      const wall = P2((q) => q.rect(-600, 1390, 2300, 1500));
      paint(g, wall, "#e9dcc0", "#c8b48a", 12, 2.2);
      stripes(g, -600, 2600, 2300, 290, [VERM, "#e9dcc0", VERD, "#e9dcc0"], 8);
      arch(g, 540, 2600, 640, 1060);
      lamps.push(lamp(g, 200, 1820, t), lamp(g, 880, 1820, t));
      const th = P2((q) => {
        q.rect(380, 2280, 320, 330);
      });
      paint(g, th, WOOD, WOOD_D, 8, 2.4);
      pearlLine(
        g,
        [
          [390, 2300],
          [690, 2300],
        ],
        14,
        2,
        0.8,
      );
      const cu = P2((q) => q.rect(400, 2330, 280, 50));
      paint(g, cu, VERM, VERM_D, 4, 2);
      figure(g, CAST.zag, {
        x: 540,
        y: 2600,
        s: 1.25,
        seat: 1,
        arms: [
          [0.25, 0.5],
          [0.45, -1.6],
        ],
        right: "gcross",
        look: Math.sin(t * 0.7) * 0.4,
        blink: t % 3.3 < 0.1 ? 1 : 0,
      });
    },
  };
}

// ---- 4. Lake Hayq at dawn (22.6–29.6)
const camLake = camT([
  [22.6, 540, 700, 0.9],
  [26.0, 540, 980, 0.92],
  [29.6, 560, 1180, 1.3],
]);
function shotLake(t) {
  const c = camLake(t),
    sun = { x: 760, y: 430, r: 120 };
  return {
    c,
    amb: 0.1,
    lights: () => [
      { type: "r", x: sun.x, y: sun.y, r: 700, a: 0.9 },
      { type: "b", x: sun.x, y: 900, nx: 1, ny: 0, w: 120 + 60 * Math.sin(t), a: 0.5 },
    ],
    draw(g) {
      sky(g, -600, -500, 2300, 1400);
      stars(g, mulberry(21), -500, -400, 2100, 500, 10);
      const sd = P2((q) => q.arc(sun.x, sun.y, sun.r, 0, TAU));
      leaf(g, sd, [sun.x - sun.r, sun.y - sun.r, 2 * sun.r, 2 * sun.r], { lw: 2.4, rimW: 6 });
      pearls(g, sun.x, sun.y, sun.r + 14, 36, 2.6, 0.9);
      gpush(sun.x, sun.y, 200, 1.1);
      clump(g, -80, 900, 520, 240, [LIL, AZ, VE], 3, true);
      clump(g, 1160, 900, 560, 260, [AZ, LIL, RO], 4, true);
      clump(g, 220, 960, 380, 200, [VE, RO, LIL], 5);
      clump(g, 930, 960, 420, 210, [RO, VE, AZ], 6);
      water(g, -600, 900, 2300, 1000, t, 4);
      // island with the round church and monastery houses
      const isl = P2((q) => {
        q.moveTo(300, 1300);
        q.bezierCurveTo(330, 1180, 760, 1170, 800, 1300);
        q.closePath();
      });
      paint(g, isl, VERD, VERD_D, 10, 2.4);
      for (const [x, w] of [
        [380, 90],
        [690, 80],
      ]) {
        const hs = P2((q) => q.rect(x - w / 2, 1180, w, 80));
        paint(g, hs, STONE[0], STONE[1], 5, 2);
        const rf = P2((q) => {
          q.moveTo(x - w / 2 - 10, 1185);
          q.lineTo(x, 1130);
          q.lineTo(x + w / 2 + 10, 1185);
          q.closePath();
        });
        paint(g, rf, OCHRE_D, "#6b4318", 4, 2);
      }
      const rw = P2((q) => q.rect(470, 1110, 140, 150));
      paint(g, rw, STONE[0], STONE[1], 6, 2.2);
      const rr = P2((q) => {
        q.moveTo(450, 1115);
        q.lineTo(540, 1010);
        q.lineTo(630, 1115);
        q.closePath();
      });
      paint(g, rr, OCHRE_D, "#6b4318", 5, 2.2);
      g.strokeStyle = "#5a3a14";
      g.lineWidth = 2;
      for (let k = 1; k < 5; k++) {
        g.beginPath();
        g.moveTo(450 + k * 18, 1115 - k * 2);
        g.lineTo(540, 1010);
        g.stroke();
      }
      const cr = P2((q) => {
        q.rect(536, 950, 8, 60);
        q.rect(522, 966, 36, 8);
      });
      leaf(g, cr, [520, 948, 40, 64], { lw: 1.6, rimW: 2 });
      gpush(540, 975, 50, 1.1);
      tree(g, 340, 1260, 0.7, 31);
      tree(g, 760, 1262, 0.6, 32);
      // a reed boat (tankwa) gliding with a monk
      const bx = lerp(-80, 1000, seg(t, 22.6, 29.6)),
        by = 1560 + Math.sin(t * 1.4) * 4;
      figure(g, CAST.abbot, {
        x: bx,
        y: by - 4,
        s: 0.42,
        seat: 0.6,
        arms: [
          [0.7, -1.0],
          [1.0, -0.8],
        ],
        look: 0.8,
      });
      const boat = P2((q) => {
        q.moveTo(bx - 90, by - 22);
        q.quadraticCurveTo(bx, by + 18, bx + 90, by - 30);
        q.lineTo(bx + 70, by - 10);
        q.quadraticCurveTo(bx, by + 4, bx - 70, by - 8);
        q.closePath();
      });
      paint(g, boat, OCHRE, OCHRE_D, 4, 2);
      g.strokeStyle = OCHRE_D;
      g.lineWidth = 1.6;
      for (let k = -3; k <= 3; k++) {
        g.beginPath();
        g.moveTo(bx + k * 20, by - 18);
        g.lineTo(bx + k * 20 + 2, by - 2);
        g.stroke();
      }
    },
  };
}
function cloudWipe(g, u) {
  // a bank of scalloped cloud rising up the frame, covering the cut at its middle
  if (u <= 0 || u >= 1) return;
  const y = lerp(2600, -900, u);
  const p = P2((q) => q.rect(-100, y - 500, 1300, 1100));
  g.fillStyle = "#eef0f8";
  g.fill(p);
  for (let k = 0; k < 5; k++) cloud(g, 120 + k * 230, y - 520 + (k % 2) * 40, 420, 1.6, 50 + k);
  for (let k = 0; k < 5; k++) {
    g.save();
    g.translate(0, 0);
    const cx = 60 + k * 250,
      cy = y + 600;
    const p2 = P2((q) => q.arc(cx, cy, 170, 0, Math.PI));
    g.fillStyle = "#eef0f8";
    g.fill(p2);
    g.restore();
  }
  g.strokeStyle = "rgba(80,110,190,.5)";
  g.lineWidth = 3;
  for (let k = 0; k < 12; k++) {
    g.beginPath();
    g.arc(50 + k * 100, y + 100 + (k % 3) * 120, 46, Math.PI * 0.1, Math.PI * 1.3);
    g.stroke();
  }
}

// ---- 5. The abbot teaches him (29.6–38.8)
const camTeach = camT([
  [29.6, 540, 1180, 0.95],
  [33.5, 560, 1220, 1.1],
  [38.8, 660, 1210, 1.32],
]);
function shotTeach(t) {
  const c = camTeach(t),
    lamps = [],
    up = ss(seg(t, 35.0, 35.8));
  return {
    c,
    amb: 0.12,
    lights: () =>
      lamps.concat([
        {
          type: "b",
          x: lerp(-100, 1200, seg(t, 29.6, 38.8)),
          y: 900,
          nx: 0.9,
          ny: 0.45,
          w: 170,
          a: 0.85,
        },
      ]),
    draw(g) {
      const wall = P2((q) => q.rect(-500, 0, 2100, 2000));
      paint(g, wall, "#e9dcc0", "#c8b48a", 12, 0);
      stripes(g, -500, 1430, 2100, 600, [VERM, "#e9dcc0", VERD, "#e9dcc0", OCHRE], 10);
      arch(g, 540, 1430, 780, 1100, { col: VERD, colD: VERD_D });
      lamps.push(lamp(g, 540, 560, t, 0.7));
      // the lectern and the open book
      const lec = P2((q) => {
        q.moveTo(510, 1430);
        q.lineTo(520, 1200);
        q.lineTo(560, 1200);
        q.lineTo(570, 1430);
        q.closePath();
      });
      paint(g, lec, WOOD, WOOD_D, 4, 2.2);
      const bk = P2((q) => {
        q.moveTo(430, 1215);
        q.lineTo(540, 1195);
        q.lineTo(650, 1215);
        q.lineTo(640, 1140);
        q.lineTo(540, 1120);
        q.lineTo(440, 1140);
        q.closePath();
      });
      paint(g, bk, VELL, "#c9b386", 5, 2.2);
      g.strokeStyle = INK;
      g.lineWidth = 1.8;
      g.beginPath();
      g.moveTo(540, 1120);
      g.lineTo(540, 1195);
      g.stroke();
      for (let k = 0; k < 5; k++) {
        g.strokeStyle = k % 2 ? "#2a1a10" : VERM;
        g.lineWidth = 2.6;
        g.beginPath();
        g.moveTo(455, 1150 + k * 11);
        g.lineTo(525, 1140 + k * 11);
        g.moveTo(555, 1140 + k * 11);
        g.lineTo(625, 1150 + k * 11);
        g.stroke();
      }
      const gest = Math.sin(t * 2.1) * 0.15;
      figure(g, CAST.abbot, {
        x: 290,
        y: 1440,
        s: 1.25,
        seat: 1,
        arms: [
          [0.2, 0.3],
          [1.25 + gest, -0.9],
        ],
        left: "wcross",
        look: 0.9,
        nod: Math.sin(t * 2.1) * 2,
      });
      figure(g, YK, {
        x: 800,
        y: 1440,
        s: 1.22,
        seat: 1,
        dir: -1,
        arms: [
          [0.2, 0.2],
          [1.2 - up * 0.6, -0.8 + up * 0.4],
        ],
        look: lerp(0.95, 0.1, up),
        nod: -6 * up,
        blink: t % 4.1 < 0.1 ? 1 : 0,
      });
    },
  };
}

// ---- 6. His parents: two roundels that were never painted (38.8–47.6)
const camParents = camT([
  [38.8, 540, 1150, 1.35],
  [41.2, 540, 1080, 1.15],
  [47.6, 540, 1000, 0.98],
]);
function shotParents(t) {
  const c = camParents(t);
  return {
    c,
    amb: 0.12,
    lights: () => [
      {
        type: "b",
        x: lerp(-400, 1500, seg(t, 42.0, 46.0)),
        y: 600,
        nx: 0.9,
        ny: 0.4,
        w: 220,
        a: 1.0,
      },
    ],
    draw(g) {
      sky(g, -500, -300, 2100, 2600, 0.2);
      stars(g, mulberry(61), -400, -200, 1900, 2300, 26, 8, 16);
      vframe(g, 60, 120, 960, 1640, 22);
      for (const [x, who] of [
        [300, "father"],
        [780, "mother"],
      ]) {
        roundel(
          g,
          x,
          470,
          165,
          () => {
            figure(g, CAST.yek, { x, y: 470 + 300, s: 1.25, sketch: true });
          },
          { blank: true },
        );
        scrollLabel(g, "", x, 690, 240, 0, 26);
      }
      // a dashed line of descent from the roundels down to him, never inked
      g.save();
      g.setLineDash([8, 10]);
      g.strokeStyle = "rgba(239,226,196,.7)";
      g.lineWidth = 3;
      g.beginPath();
      g.moveTo(300, 720);
      g.quadraticCurveTo(300, 820, 540, 860);
      g.moveTo(780, 720);
      g.quadraticCurveTo(780, 820, 540, 860);
      g.lineTo(540, 880);
      g.stroke();
      g.restore();
      const gr = P2((q) => q.rect(60, 1330, 960, 430));
      paint(g, gr, VERD, VERD_D, 10, 0);
      figure(g, YK, {
        x: 540,
        y: 1400,
        s: 1.75,
        arms: [
          [0.12, 0.1],
          [0.4, -0.5],
        ],
        look: Math.sin(t * 0.5) * 0.3,
        blink: t % 3.7 < 0.1 ? 1 : 0,
      });
    },
  };
}

// ---- 7. Mount Malot at night: the escape down the cliff (47.6–55.6)
const yClimb = (t) => lerp(560, 3020, eio(seg(t, 48.6, 53.6)));
function shotMalot(t) {
  const yc = yClimb(t),
    run = seg(t, 53.8, 55.6),
    c = { x: 600 - 80 * ss(run), y: clamp(yc - 120, 760, 2800), z: 1.05, r: 0 };
  const torch = { type: "r", x: 320, y: 300, r: 640, a: 0.9 * (0.9 + 0.1 * Math.sin(t * 15)) };
  return {
    c,
    amb: 0.06,
    night: 0.38,
    lights: () => [torch, { type: "r", x: 900, y: 160, r: 400, a: 0.6 }],
    draw(g) {
      sky(g, -600, -600, 2300, 4400, 1);
      stars(g, mulberry(71), -500, -500, 2100, 3800, 44, 8, 18);
      const moon = P2((q) => {
        q.arc(900, 160, 70, 0, TAU);
        q.arc(930, 140, 62, 0, TAU, true);
      });
      leaf(g, moon, [830, 90, 140, 140], { lw: 2, rimW: 4 });
      gpush(880, 170, 90, 1);
      // the mountain: a tall flat-topped rock
      const pts = [
        [-500, 3300],
        [-200, 2400],
        [-60, 1500],
        [20, 800],
        [80, 420],
        [700, 420],
        [760, 900],
        [800, 1600],
        [880, 2500],
        [1000, 3300],
      ];
      rock(g, pts, ["#8d6a7a", "#5c4152", "#c9a8b8"], { n: 60, seed: 77 });
      const grd = P2((q) => q.rect(-600, 3240, 2300, 600));
      paint(g, grd, VERD, VERD_D, 10, 2.4);
      // the cell and its guard
      const cell = P2((q) => q.rect(220, 250, 220, 175));
      paint(g, cell, STONE[0], STONE[1], 6, 2.2);
      const dr = P2((q) => q.rect(300, 330, 60, 95));
      paint(g, dr, "#1a0f08", null, 0, 2);
      g.strokeStyle = INK;
      g.lineWidth = 3;
      for (let k = 0; k < 4; k++) {
        g.beginPath();
        g.moveTo(306 + k * 16, 332);
        g.lineTo(306 + k * 16, 424);
        g.stroke();
      }
      figure(g, CAST.solP, {
        x: 520,
        y: 425,
        s: 0.62,
        arms: [
          [0.2, 0.1],
          [0.5, -1.5],
        ],
        right: "torch",
        look: -0.6,
        blink: 1,
      });
      // the rope from the cliff edge down the face, and him on it
      const rx = 735;
      g.strokeStyle = INK;
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(690, 420);
      g.lineTo(rx, 440);
      g.lineTo(rx + 8, Math.min(3150, yc + 180));
      g.stroke();
      g.strokeStyle = OCHRE;
      g.lineWidth = 4;
      g.stroke();
      if (t < 53.8) {
        const sw = Math.sin(t * 3) * 0.05;
        figure(g, YK, {
          x: rx + 6,
          y: yc + 250,
          s: 0.78,
          arms: [
            [2.85, 0.05 + sw],
            [2.75, 0.1 - sw],
          ],
          look: -0.3,
          lean: sw * 0.5,
          noSheath: false,
        });
      } else
        figure(g, YK, {
          x: lerp(rx + 6, 200, eo(run)),
          y: 3260,
          s: 0.78,
          dir: -1,
          step: Math.sin(t * 9),
          arms: [
            [0.6 + Math.sin(t * 9) * 0.4, -0.4],
            [0.6 - Math.sin(t * 9) * 0.4, -0.4],
          ],
          look: 0.9,
          lean: 0.08,
        });
    },
  };
}

// ---- 8. The allies gather (55.6–64.2)
const camAllies = camT([
  [55.6, 560, 1200, 0.82],
  [59.5, 1620, 1180, 0.86],
  [61.6, 1150, 1120, 0.95],
  [64.2, 1110, 1000, 1.15],
]);
function banner(g, x, y, col, t, k = 1) {
  if (k <= 0) return;
  g.save();
  g.globalAlpha = clamp(k * 2);
  g.strokeStyle = INK;
  g.lineWidth = 7;
  g.beginPath();
  g.moveTo(x, y);
  g.lineTo(x, y - 330 * popS(k, 1.2));
  g.stroke();
  g.strokeStyle = WOOD;
  g.lineWidth = 4;
  g.stroke();
  const fy = y - 330 * popS(k, 1.2),
    w = Math.sin(t * 3 + x * 0.01) * 8,
    fl = P2((q) => {
      q.moveTo(x, fy + 10);
      q.bezierCurveTo(x + 50, fy + 6 + w, x + 90, fy + 22 - w, x + 130, fy + 30 + w);
      q.lineTo(x + 100, fy + 60);
      q.lineTo(x + 128, fy + 92 + w);
      q.bezierCurveTo(x + 80, fy + 84 - w, x + 40, fy + 92, x, fy + 90);
      q.closePath();
    });
  paint(g, fl, col[0], col[1], 6, 2.2);
  hiLine(
    g,
    [
      [x + 10, fy + 20],
      [x + 90, fy + 30],
    ],
    1.6,
    0.6,
  );
  const fin = P2((q) => {
    q.moveTo(x, fy - 26);
    q.lineTo(x + 10, fy - 6);
    q.lineTo(x, fy + 6);
    q.lineTo(x - 10, fy - 6);
    q.closePath();
  });
  leaf(g, fin, [x - 11, fy - 27, 22, 34], { lw: 1.6, rimW: 1.5 });
  gpush(x, fy - 10, 30, 1);
  g.restore();
}
function shotAllies(t) {
  const c = camAllies(t),
    raise = ss(seg(t, 60.6, 61.4));
  return {
    c,
    amb: 0.1,
    lights: () => [
      { type: "r", x: 1100, y: 260, r: 900, a: 0.9 },
      {
        type: "b",
        x: lerp(-200, 2400, seg(t, 61.0, 64.2)),
        y: 800,
        nx: 1,
        ny: 0.3,
        w: 260,
        a: 0.9 * raise,
      },
    ],
    draw(g) {
      sky(g, -800, -600, 3800, 1500, 0.1);
      stars(g, mulberry(81), -700, -500, 3600, 700, 18);
      const sun = P2((q) => q.arc(1100, 260, 110, 0, TAU));
      leaf(g, sun, [990, 150, 220, 220], { lw: 2.4, rimW: 6 });
      pearls(g, 1100, 260, 124, 32, 2.4, 0.9);
      gpush(1100, 260, 180, 1.1);
      clump(g, -100, 880, 420, 220, [LIL, AZ], 81, true);
      clump(g, 700, 880, 340, 190, [AZ, RO], 82, true);
      clump(g, 1600, 880, 420, 230, [RO, LIL], 83, true);
      clump(g, 2400, 880, 380, 210, [LIL, VE], 84, true);
      const pl = P2((q) => q.rect(-800, 860, 3800, 1600));
      paint(g, pl, VERD_L, VERD, 14, 2.4);
      const R = mulberry(88);
      for (let i = 0; i < 70; i++)
        triad(g, -700 + R() * 3600, 900 + R() * 1400, 2.4, 0.7, R() * TAU);
      const hill = P2((q) => {
        q.moveTo(850, 1320);
        q.quadraticCurveTo(1110, 1180, 1370, 1320);
        q.closePath();
      });
      paint(g, hill, VERD, VERD_D, 8, 2.4);
      // Amhara and Shewa men march in from the left with green banners
      for (let i = 0; i < 7; i++) {
        const row = i % 2,
          x0 = 120 + i * 105 - row * 40,
          arr = seg(t, 55.6 + i * 0.35, 58.6 + i * 0.35),
          x = lerp(x0 - 700, x0, eo(arr)),
          y = 1440 + row * 110,
          ph = (t * 2.2 + i * 0.3) % 1,
          walking = arr < 1;
        if (i % 3 === 0)
          banner(g, x + 30, y - 160, GREEN, t, seg(t, 56.2 + i * 0.35, 57.4 + i * 0.35));
        figure(g, CAST.solG, {
          x,
          y,
          s: 0.95,
          step: walking ? Math.sin(ph * TAU) : 0,
          arms: [
            [0.25, 0.2],
            [0.5, -1.2],
          ],
          right: "spear",
          spearA: -1.5,
          shield: true,
          look: 0.7,
        });
      }
      // the Shewan sultanate's riders come in from the right
      for (let i = 0; i < 4; i++) {
        const x0 = 1600 + i * 170,
          y = 1440 + (i % 2) * 90,
          arr = seg(t, 56.4 + i * 0.5, 59.8 + i * 0.5),
          x = lerp(x0 + 900, x0, eo(arr)),
          ph = arr < 1 ? t * 2.4 + i * 0.2 : 0.1,
          bob = arr < 1 ? Math.abs(Math.sin(ph * Math.PI * 2)) * 6 : 0;
        horse(g, x, y, 0.95, -1, ph % 1, ["#5b3a25", "#3a2416", "#8a6040"], INDIGO[0]);
        figure(g, CAST.shewa, {
          x: x + 4,
          y: y - 133 - bob,
          s: 0.74,
          seat: 1,
          arms: [
            [0.35, 0.3],
            [0.6, -1.4],
          ],
          right: "spear",
          spearA: -1.45,
          look: -0.7,
        });
      }
      // Yekuno Amlak on the rise, sword raised
      figure(g, YK, {
        x: 1110,
        y: 1290,
        s: 1.15,
        arms: [
          [0.25, 0.15],
          [lerp(0.6, 2.75, raise), lerp(-1.0, 0.1, raise)],
        ],
        right: "sword",
        swordA: lerp(-1.4, -0.2, raise),
        look: lerp(0.6, 0, raise),
        blink: t % 3.1 < 0.1 ? 1 : 0,
      });
      banner(g, 1010, 1290, GREEN, t, seg(t, 60.9, 61.8));
    },
  };
}

// ---- 9. Ansata, 1270 (64.2–73.4)
const CLASH = 66.6,
  DOORT = 72.3;
const camBattle = camT([
  [64.2, 1150, 700, 0.7],
  [65.4, 1150, 1180, 0.88],
  [66.6, 1180, 1220, 1.0],
  [67.8, 1300, 1200, 0.92],
  [69.6, 1850, 1160, 0.95],
  [71.4, 2160, 1140, 1.15],
  [73.4, 2210, 1130, 1.32],
]);
function shotBattle(t) {
  const c0 = camBattle(t),
    sk = Math.exp(-Math.max(0, t - CLASH) * 6) * (t >= CLASH ? 14 : 0),
    c = { ...c0, x: c0.x + Math.sin(t * 90) * sk, y: c0.y + Math.cos(t * 77) * sk };
  const meet = eo(seg(t, 64.6, CLASH)),
    push = ss(seg(t, CLASH, 69.0));
  return {
    c,
    amb: 0.1,
    lights: () => [
      { type: "r", x: 2250, y: 520, r: 700, a: 0.8 },
      {
        type: "o",
        x: 1180,
        y: 1250,
        rad: lerp(0, 900, seg(t, CLASH, CLASH + 1.2)),
        w: 90,
        a: 1.2 * (1 - seg(t, CLASH, CLASH + 1.2)),
      },
    ],
    draw(g) {
      sky(g, -800, -800, 4200, 1700, 0.2);
      stars(g, mulberry(91), -700, -700, 4000, 900, 22);
      clump(g, 200, 900, 380, 200, [LIL, RO], 91, true);
      clump(g, 1300, 900, 330, 190, [AZ, LIL], 92, true);
      clump(g, 2500, 900, 400, 220, [RO, AZ], 93, true);
      const pl = P2((q) => q.rect(-800, 880, 4200, 1600));
      paint(g, pl, "#c9a26a", "#9a7444", 14, 2.4);
      const R = mulberry(98);
      for (let i = 0; i < 60; i++)
        triad(g, -700 + R() * 4000, 920 + R() * 1300, 2.2, 0.6, R() * TAU);
      // the church the king runs to
      const ch = P2((q) => q.rect(2000, 820, 460, 500));
      paint(g, ch, STONE[0], STONE[1], 10, 2.4);
      const rf = P2((q) => {
        q.moveTo(1960, 826);
        q.lineTo(2230, 640);
        q.lineTo(2500, 826);
        q.closePath();
      });
      paint(g, rf, "#8a5a32", "#5e3a1c", 8, 2.4);
      const cr = P2((q) => {
        q.rect(2225, 540, 10, 104);
        q.rect(2204, 566, 52, 10);
      });
      leaf(g, cr, [2202, 538, 56, 108], { lw: 1.8, rimW: 2 });
      gpush(2230, 590, 60, 1);
      for (const x of [2070, 2390]) {
        const w = P2((q) => {
          q.moveTo(x - 22, 1000);
          q.lineTo(x - 22, 930);
          q.arc(x, 930, 22, Math.PI, 0);
          q.lineTo(x + 22, 1000);
          q.closePath();
        });
        paint(g, w, "#140a05", null, 0, 2);
      }
      const shut = ss(seg(t, DOORT - 0.5, DOORT));
      const hole = P2((q) => {
        q.moveTo(2165, 1320);
        q.lineTo(2165, 1050);
        q.arc(2230, 1050, 65, Math.PI, 0);
        q.lineTo(2295, 1320);
        q.closePath();
      });
      paint(g, hole, "#140a05", null, 0, 2.4);
      if (shut > 0) {
        g.save();
        g.clip(hole);
        const door = P2((q) => q.rect(2165, 980, 130 * shut, 340));
        paint(g, door, WOOD, WOOD_D, 4, 2.2);
        g.restore();
        ink(g, hole, 2.4);
      }
      // the two lines: green (left) and purple (right), meeting at x≈1180
      for (let i = 0; i < 6; i++) {
        const row = i % 2,
          ph = (t * 3 + i * 0.37) % 1,
          xa = lerp(300 + i * 70, 960 + i * 34 - row * 70, meet) + push * 120,
          y = 1400 + row * 120,
          thr = t > CLASH ? Math.max(0, Math.sin((t - CLASH) * 7 + i)) : 0;
        figure(g, CAST.solG, {
          x: xa,
          y,
          s: 0.82,
          step: Math.sin(ph * TAU),
          run: t < CLASH ? 1 : 0.4,
          lean: 0.08,
          arms: [
            [0.3, 0.2],
            [1.35 + thr * 0.25, -0.5],
          ],
          right: "spear",
          spearA: -0.15 + thr * 0.1,
          shield: true,
          look: 1,
        });
      }
      for (let i = 0; i < 6; i++) {
        const row = i % 2,
          ph = (t * 3 + i * 0.41) % 1,
          xb = lerp(2000 - i * 70, 1400 - i * 34 + row * 70, meet) + push * 260,
          y = 1400 + row * 120,
          thr = t > CLASH ? Math.max(0, Math.sin((t - CLASH) * 7 + i + 1.4)) : 0;
        figure(g, CAST.solP, {
          x: xb,
          y,
          s: 0.82,
          dir: -1,
          step: Math.sin(ph * TAU),
          run: t < CLASH ? 1 : 0.4,
          lean: 0.08,
          arms: [
            [0.3, 0.2],
            [1.35 + thr * 0.25, -0.5],
          ],
          right: "spear",
          spearA: -0.15 + thr * 0.1,
          shield: true,
          look: 1,
        });
      }
      if (t >= CLASH && t < CLASH + 0.5) {
        const k = 1 - seg(t, CLASH, CLASH + 0.5);
        for (let j = 0; j < 10; j++) {
          const a = (j / 10) * TAU;
          g.strokeStyle = `rgba(255,252,238,${k})`;
          g.lineWidth = 4;
          g.beginPath();
          g.moveTo(1180 + Math.cos(a) * 60, 1200 + Math.sin(a) * 60);
          g.lineTo(
            1180 + Math.cos(a) * (60 + 120 * (1 - k)),
            1200 + Math.sin(a) * (60 + 120 * (1 - k)),
          );
          g.stroke();
        }
      }
      // a Shewan rider on Yekuno's side
      {
        const hx = lerp(-300, 900, eo(seg(t, 64.2, 66.4))) + push * 200,
          ph = t * 2.6;
        horse(g, hx, 1320, 0.82, 1, ph % 1, ["#5b3a25", "#3a2416", "#8a6040"], INDIGO[0]);
        figure(g, CAST.shewa, {
          x: hx + 4,
          y: 1205,
          s: 0.62,
          seat: 1,
          arms: [
            [0.35, 0.3],
            [1.3, -0.4],
          ],
          right: "spear",
          spearA: -0.1,
          look: 1,
        });
      }
      // the Zagwe king runs for the church; Yekuno Amlak follows, sword drawn
      const kr = seg(t, 67.2, 70.2);
      if (t < 70.25)
        figure(g, CAST.zag, {
          x: lerp(1700, 2230, eio(kr)),
          y: 1318,
          lay: 1 - seg(t, 70.0, 70.25) * 0,
          s: 0.8,
          dir: 1,
          step: kr > 0 && kr < 1 ? Math.sin(t * 9) : 0,
          arms: [
            [0.5, -0.3],
            [0.8, -0.9],
          ],
          right: "gcross",
          look: kr > 0 ? -1 : -0.4,
          lean: 0.06,
        });
      const yr = seg(t, 68.6, 71.6);
      if (t < 71.75)
        figure(g, YK, {
          x: lerp(1350, 2230, eio(yr)),
          y: 1318,
          s: 0.9,
          step: yr > 0 && yr < 1 ? Math.sin(t * 8) : 0,
          arms: [
            [0.3, 0.2],
            [1.1, -0.6],
          ],
          right: "sword",
          swordA: -1.1,
          look: 1,
          lean: 0.05,
        });
    },
  };
}

// ---- 10. The crowning: the touch (73.4–81.2)
const TOUCH = 76.0;
function shotCrown(t) {
  const c = {
      x: 540,
      y: 900 - 30 * ss(seg(t, 73.4, 81.2)),
      z: 1.0 + 0.12 * ss(seg(t, 73.4, 81.2)),
      r: 0,
    },
    lamps = [];
  const down = eio(seg(t, 74.2, TOUCH)),
    let_ = ss(seg(t, TOUCH + 0.2, TOUCH + 1.2)),
    rise = eio(seg(t, 77.6, 79.2)),
    base = 1300,
    s = 1.75;
  const crownY = base + s * (-298 + 104 * (1 - rise));
  return {
    c,
    amb: 0.08,
    dim: 0.4,
    lights: () =>
      lamps.concat([
        {
          type: "o",
          x: 540,
          y: crownY,
          rad: lerp(0, 1400, seg(t, TOUCH, TOUCH + 2.4)),
          w: 100,
          a: 0.95 * (1 - 0.8 * seg(t, TOUCH, TOUCH + 2.4)),
        },
        {
          type: "o",
          x: 540,
          y: crownY,
          rad: lerp(0, 1400, seg(t, TOUCH + 0.35, TOUCH + 2.9)),
          w: 60,
          a: 0.75 * (1 - 0.8 * seg(t, TOUCH + 0.35, TOUCH + 2.9)),
        },
        {
          type: "r",
          x: 540,
          y: crownY,
          r: 240,
          a: 0.85 * seg(t, TOUCH - 0.1, TOUCH + 0.1) * (1 - 0.6 * seg(t, TOUCH + 0.5, TOUCH + 3)),
        },
      ]),
    draw(g) {
      const wall = P2((q) => q.rect(-500, -300, 2100, 2600));
      paint(g, wall, "#e9dcc0", "#c8b48a", 12, 0);
      stripes(g, -500, base, 2100, 900, [VERM, "#e9dcc0", ULTRA, "#e9dcc0", VERD], 12);
      arch(g, 540, base, 780, 1180);
      lamps.push(lamp(g, 120, 520, t, 0.7), lamp(g, 960, 520, t, 0.7));
      for (const [x, d] of [
        [115, 1],
        [965, -1],
      ])
        figure(g, CAST.priest, {
          x,
          y: base + 10,
          s: 1.3,
          dir: d,
          arms: [
            [0.3, 0.2],
            [0.9 + Math.sin(t * 6 + x) * 0.15, -1.5],
          ],
          right: "sistrum",
          look: d * 0.8,
        });
      // the priest who crowns him: his right hand carries the crown down onto the head, then lets go
      const px = 370,
        pshx = px + 30 * 1.6,
        pshy = base - 222 * 1.6,
        tgt = [lerp(536, 540, down), lerp(crownY - 190, crownY + 6, down)];
      const aim = Math.atan2(tgt[0] - pshx, tgt[1] - pshy),
        a1 = lerp(aim, 0.35, let_),
        a2 = lerp(0, -0.6, let_);
      const pr = figure(g, CAST.priest, {
        x: px,
        y: base + 10,
        s: 1.6,
        arms: [
          [0.25, 0.2],
          [a1, a2],
        ],
        look: 0.9,
      });
      figure(g, t < TOUCH ? YK : YKC, {
        x: 540,
        y: base,
        s,
        kneel: 1 - rise,
        arms: [
          [0.25 + 0.2 * (1 - rise), 0.2],
          [0.25 + 0.2 * (1 - rise), 0.2],
        ],
        look: lerp(-0.3, 0, rise),
        nod: 6 * (1 - rise),
        crownK: 1,
      });
      if (t < TOUCH) {
        const hx = px + pr.R.h[0] * 1.6,
          hy = base + 10 + pr.R.h[1] * 1.6;
        g.save();
        g.translate(hx + 2, hy + 18);
        g.scale(s * 1.18, s * 1.18);
        crownOf(g, 0, 0, 1);
        g.restore();
      }
    },
  };
}

// ---- 11 & 12. The family tree, and the light that tests it (81.2–102.8)
const TREE = { top: 150, ak: 1500, gap0: 1990, gap1: 3060, yek: 3470 };
const VINE = (() => {
  const p = [
    [540, 3282],
    [540 + Math.sin(3150 / 260) * 60, 3150],
  ];
  for (let y = 3050; y >= 860; y -= 70) p.push([540 + Math.sin(y / 260) * 60, y]);
  return p;
})(); // bottom → top
const VINEL = arclen(VINE);
let FLAKES = null;
function buildFlakes() {
  const R = mulberry(404);
  FLAKES = [];
  for (let y = TREE.gap0; y < TREE.gap1; y += 26)
    for (let k = 0; k < 2; k++)
      FLAKES.push({
        y: y + R() * 20,
        dx: (R() - 0.5) * 30,
        t0: 99.5 + R() * 1.6,
        vx: (R() - 0.5) * 140,
        rot: R() * TAU,
        vr: (R() - 0.5) * 6,
        s: 10 + R() * 12,
      });
}
function vineX(y) {
  return 540 + Math.sin(y / 260) * 60;
}
function drawTree(g, t, grow, flake) {
  const labs = [],
    L = (...a) => labs.push(a),
    flush = () => {
      for (const a of labs) scrollLabel(g, ...a);
    };
  sky(g, -500, -300, 2100, 5000, 0.3);
  stars(g, mulberry(111), -400, -200, 1900, 4800, 48, 8, 16);
  vframe(g, 50, 60, 980, 3720, 20);
  // Solomon and the Queen of Sheba under a gold arch
  const sa = P2((q) => q.rect(150, 160, 780, 640));
  leaf(g, sa, [150, 160, 780, 640], { lw: 2.4, rimW: 8 });
  vframe(g, 150, 160, 780, 640, 18, VERM);
  figure(g, CAST.solomon, {
    x: 390,
    y: 780,
    s: 1.6,
    arms: [
      [0.2, 0.2],
      [0.8, -1.5],
    ],
    right: "gcross",
    look: 0.6,
  });
  figure(g, CAST.sheba, {
    x: 690,
    y: 780,
    s: 1.55,
    arms: [
      [0.8, -1.4],
      [0.2, 0.2],
    ],
    look: -0.6,
  });
  L("Solomon and the Queen of Sheba", 540, 880, 640, 1, 30);
  // Menelik I, and the kings of Aksum among the stelae
  roundel(g, 540, 1180, 130, () =>
    figure(g, CAST.aksum, {
      x: 540,
      y: 1180 + 250,
      s: 0.95,
      arms: [
        [0.2, 0.2],
        [0.2, 0.2],
      ],
    }),
  );
  L("Menelik I", 540, 1350, 260, 1, 28);
  for (const [x, h] of [
    [170, 360],
    [910, 300],
  ]) {
    const st = P2((q) => {
      q.moveTo(x - 40, TREE.ak + 420);
      q.lineTo(x - 34, TREE.ak + 420 - h);
      q.arc(x, TREE.ak + 420 - h, 34, Math.PI, 0);
      q.lineTo(x + 40, TREE.ak + 420);
      q.closePath();
    });
    paint(g, st, ASH, ASH_D, 6, 2.2);
    for (let k = 1; k < 6; k++) {
      g.strokeStyle = ASH_D;
      g.lineWidth = 2;
      g.strokeRect(x - 20, TREE.ak + 420 - (k * h) / 6 - 20, 40, 26);
    }
  }
  for (const x of [330, 540, 750])
    roundel(g, x, TREE.ak + 120, 95, () =>
      figure(g, CAST.aksum, {
        x,
        y: TREE.ak + 120 + 200,
        s: 0.72,
        arms: [
          [0.2, 0.2],
          [0.2, 0.2],
        ],
        look: (x - 540) / 300,
      }),
    );
  L("The kings of Aksum", 540, TREE.ak + 300, 420, 1, 28);
  // Yekuno Amlak at the root of it, crowned
  roundel(g, 540, TREE.yek, 190, () =>
    figure(g, YKC, {
      x: 540,
      y: TREE.yek + 320,
      s: 1.15,
      arms: [
        [0.2, 0.2],
        [0.2, 0.2],
      ],
      look: 0,
    }),
  );
  L("Yekuno Amlak, crowned 1270", 540, TREE.yek + 250, 520, 1, 30);
  // the vine, grown from him upward: real leaf where it touches the old kings, flat yellow paint across the gap
  const s1 = VINEL[VINEL.length - 1] * grow;
  if (s1 <= 0) {
    flush();
    return;
  }
  const pts = [];
  for (let i = 0; i < VINE.length && VINEL[i] <= s1; i++) pts.push(VINE[i]);
  const tip = alongPath(VINE, VINEL, s1);
  pts.push([tip.x, tip.y]);
  const segs = [[], [], []];
  pts.forEach((p) => {
    const k = p[1] > TREE.gap1 ? 0 : p[1] > TREE.gap0 ? 1 : 2;
    segs[k].push(p);
  });
  if (segs[1].length && segs[0].length) segs[1].unshift(segs[0][segs[0].length - 1]);
  if (segs[2].length && segs[1].length) segs[2].unshift(segs[1][segs[1].length - 1]);
  const real = (sp) => {
    if (sp.length < 2) return;
    leafCord(g, polyPath(sp), 16, { ink: 3 });
    for (let i = 2; i < sp.length; i += 3) {
      const [x, y] = sp[i],
        sd = i % 2 ? 1 : -1,
        lf = P2((q) => {
          q.moveTo(x, y);
          q.quadraticCurveTo(x + sd * 30, y - 34, x + sd * 58, y - 22);
          q.quadraticCurveTo(x + sd * 34, y - 2, x, y);
        });
      leaf(g, lf, [x - 60, y - 40, 120, 44], { lw: 1.6, rimW: 2 });
      gpush(x + sd * 30, y - 18, 40, 0.9);
    }
  };
  real(segs[0]);
  real(segs[2]);
  if (segs[1].length > 1) {
    // the painted stretch: flat colour, no squares, no seams
    const sp = segs[1],
      fake = "#a88440";
    if (flake < 1) {
      g.save();
      g.lineCap = "round";
      g.strokeStyle = INK;
      g.lineWidth = 19;
      g.stroke(polyPath(sp));
      g.strokeStyle = fake;
      g.lineWidth = 16;
      g.stroke(polyPath(sp));
      g.restore();
      for (let i = 2; i < sp.length; i += 3) {
        const [x, y] = sp[i],
          sd = i % 2 ? 1 : -1,
          lf = P2((q) => {
            q.moveTo(x, y);
            q.quadraticCurveTo(x + sd * 30, y - 34, x + sd * 58, y - 22);
            q.quadraticCurveTo(x + sd * 34, y - 2, x, y);
          });
        g.fillStyle = fake;
        g.fill(lf);
        ink(g, lf, 1.6);
        maskErase(g, lf);
      }
      maskStroke(g, polyPath(sp), 0);
    }
    if (flake > 0) {
      // the paint cracks and falls away: underneath, only a dashed line on bare vellum
      g.save();
      g.setLineDash([10, 12]);
      g.strokeStyle = "rgba(239,226,196,.85)";
      g.lineWidth = 4;
      g.stroke(polyPath(sp));
      g.restore();
      for (const f of FLAKES) {
        const u = t - f.t0;
        if (u < -0.6) {
          continue;
        }
        const x = vineX(f.y) + f.dx + (u > 0 ? f.vx * u : 0),
          y = f.y + (u > 0 ? 900 * u * u : 0),
          a = u > 0 ? 1 - clamp(u / 1.1) : 1;
        if (a <= 0) continue;
        g.save();
        g.translate(x, y);
        g.rotate(f.rot + (u > 0 ? f.vr * u : 0));
        g.globalAlpha = a;
        const p = P2((q) => {
          q.moveTo(-f.s / 2, -f.s / 3);
          q.lineTo(f.s / 2, -f.s / 2);
          q.lineTo(f.s / 3, f.s / 2);
          q.lineTo(-f.s / 2, f.s / 3);
          q.closePath();
        });
        g.fillStyle = "#a88440";
        g.fill(p);
        ink(g, p, 1.4);
        g.restore();
      }
      if (t < 101.5) {
        g.strokeStyle = `rgba(42,26,16,${0.8 * (1 - seg(t, 99.6, 100.6))})`;
        g.lineWidth = 2;
        const R = mulberry(9);
        g.beginPath();
        for (let y = TREE.gap0; y < TREE.gap1; y += 40) {
          const x = vineX(y);
          g.moveTo(x - 8, y);
          g.lineTo(x + 6 * (R() - 0.5) * 3, y + 20);
          g.lineTo(x + 8, y + 36);
        }
        g.stroke();
      }
    }
  }
  if (grow < 1) {
    g.fillStyle = "rgba(255,248,210,.9)";
    g.beginPath();
    g.arc(tip.x, tip.y, 7, 0, TAU);
    g.fill();
  }
  flush();
}
const camTree = camT([
  [81.2, 540, 3560, 1.15],
  [82.6, 540, 3480, 1.1],
  [86.6, 540, 1780, 1.05],
  [89.4, 540, 560, 1.05],
  [92.2, 540, 560, 1.0],
]);
const camTest = camT([
  [92.2, 540, 600, 1.0],
  [94.4, 540, 1930, 0.5],
  [102.8, 540, 1960, 0.49],
]);
function shotTree(t) {
  const c = camTree(t),
    grow = clamp(seg(t, 81.6, 89.4));
  return {
    c,
    amb: 0.1,
    lights: () => [
      { type: "r", x: VINE[0][0], y: lerp(3282, 860, grow), r: 300, a: 0.9 },
      {
        type: "b",
        x: 540,
        y: lerp(100, 900, seg(t, 89.2, 92.2)),
        nx: 0.3,
        ny: 1,
        w: 160,
        a: 0.8 * seg(t, 88.8, 89.6),
      },
    ],
    draw(g) {
      drawTree(g, t, grow, 0);
    },
  };
}
const BANDY = (t) => lerp(-200, 4100, seg(t, 94.4, 99.2));
function shotTest(t) {
  const c = camTest(t),
    fl = seg(t, 99.4, 101.6);
  return {
    c,
    amb: 0.06,
    lights: () => [{ type: "b", x: 540, y: BANDY(t), nx: 0.15, ny: 1, w: 300, a: 1.35 }],
    draw(g) {
      if (!FLAKES) buildFlakes();
      drawTree(g, t, 1, fl);
    },
  };
}

// ---- 13. Alone at Lake Hayq (102.8–114.6)
const camEnd = camT([
  [102.8, 420, 1240, 1.5],
  [108.0, 470, 1170, 1.15],
  [114.6, 540, 1080, 0.92],
]);
function shotEnd(t) {
  const c = camEnd(t);
  return {
    c,
    amb: 0.06,
    night: 0.3,
    lights: () => [
      { type: "r", x: 820, y: 330, r: 520, a: 0.8 },
      {
        type: "b",
        x: lerp(-500, 1700, seg(t, 108.5, 113.5)),
        y: 600,
        nx: 0.95,
        ny: 0.3,
        w: 240,
        a: 0.9,
      },
    ],
    draw(g) {
      sky(g, -800, -600, 2700, 1900, 0.8);
      stars(g, mulberry(131), -700, -500, 2500, 1500, 40, 8, 18);
      const moon = P2((q) => {
        q.arc(820, 330, 80, 0, TAU);
        q.arc(852, 306, 70, 0, TAU, true);
      });
      leaf(g, moon, [740, 250, 160, 160], { lw: 2, rimW: 4 });
      gpush(800, 340, 100, 1);
      for (const x of [230, 600])
        roundel(
          g,
          x,
          560,
          110,
          () => figure(g, CAST.yek, { x, y: 560 + 180 * 0.6, s: 0.6, sketch: true }),
          { blank: true, ring: "#6c5d92", ringD: "#463a68" },
        );
      clump(g, -150, 1100, 420, 220, [LIL, AZ], 131, true);
      clump(g, 1200, 1100, 460, 240, [AZ, LIL], 132, true);
      clump(g, 950, 1130, 300, 170, [RO, VE], 133);
      water(g, -800, 1100, 2700, 400, t, 9);
      const isl = P2((q) => {
        q.moveTo(700, 1300);
        q.bezierCurveTo(730, 1240, 1000, 1236, 1030, 1300);
        q.closePath();
      });
      paint(g, isl, VERD, VERD_D, 8, 2.2);
      const rw = P2((q) => q.rect(820, 1220, 70, 70));
      paint(g, rw, STONE[0], STONE[1], 4, 2);
      const rr = P2((q) => {
        q.moveTo(808, 1224);
        q.lineTo(855, 1170);
        q.lineTo(902, 1224);
        q.closePath();
      });
      paint(g, rr, OCHRE_D, "#6b4318", 4, 2);
      const sh = P2((q) => q.rect(-800, 1460, 2700, 900));
      paint(g, sh, VERD, VERD_D, 12, 2.4);
      figure(g, YKC, {
        x: 360,
        y: 1500,
        s: 1.15,
        arms: [
          [0.18, 0.1],
          [0.3, -0.2],
        ],
        look: lerp(0, 0.8, ss(seg(t, 105, 107))) - 0.8 * ss(seg(t, 110, 111.5)),
        blink: t % 3.9 < 0.1 ? 1 : 0,
      });
    },
  };
}

// ---- 14. The plaque (114.6–120)
function shotPlaque(t) {
  const c = { x: 540, y: 960, z: 1, r: 0 },
    k = seg(t, 114.6, 116.2);
  return {
    c,
    amb: 0.1,
    lights: () => [
      {
        type: "b",
        x: lerp(-300, 1500, seg(t, 116.2, 119.0)),
        y: 500,
        nx: 0.85,
        ny: 0.5,
        w: 220,
        a: 1.2,
      },
    ],
    draw(g) {
      sky(g, -100, -100, 1300, 2200, 0.4);
      stars(g, mulberry(141), 0, 0, 1080, 1920, 24, 8, 16);
      vframe(g, 110, 300, 860, 1180, 24);
      const p = P2((q) => q.rect(110, 300, 860, 1180));
      paint(g, p, VELL, "#c9b386", 14, 0);
      g.save();
      g.globalAlpha = 0.45;
      g.fillStyle = g.__sp || (g.__sp = g.createPattern(SPKC, "repeat"));
      g.fillRect(110, 300, 860, 1180);
      g.restore();
      g.save();
      g.beginPath();
      g.rect(110, 300, 860 * ss(k), 1180);
      g.clip();
      goldText(g, "ይኩኖ አምላክ", 540, 460, "700 84px Geez");
      goldText(g, "YEKUNO AMLAK", 540, 580, "88px Uncial");
      inkText(g, "King of Ethiopia, 1270 – 1285", 540, 680, "42px Fell");
      inkText(g, "His line ruled until 1974.", 540, 750, "42px Fell");
      inkText(g, "His descent from Aksum and Solomon", 540, 860, "italic 40px FellI", VERM_D);
      inkText(g, "was a later claim. His true origins", 540, 912, "italic 40px FellI", VERM_D);
      inkText(g, "are unknown.", 540, 964, "italic 40px FellI", VERM_D);
      inkText(g, "Sources", 540, 1080, "34px Fell");
      inkText(g, "Taddesse Tamrat, Church and State in Ethiopia (1972)", 540, 1136, "27px Fell");
      inkText(g, "G. W. B. Huntingford, The Glorious Victories (1965)", 540, 1180, "27px Fell");
      inkText(g, "H. G. Marcus, A History of Ethiopia (1994)", 540, 1224, "27px Fell");
      inkText(g, "Narration: Kokoro TTS · Painted in code", 540, 1380, "24px Fell", "#7a5a3a");
      g.restore();
      reg("pl-title", "ይኩኖ አምላክ YEKUNO AMLAK", g, 110, 380, 970, 600);
      reg(
        "pl-reign",
        "King of Ethiopia, 1270 – 1285 His line ruled until 1974.",
        g,
        110,
        640,
        970,
        770,
      );
      reg(
        "pl-claim",
        "His descent from Aksum and Solomon was a later claim. His true origins are unknown.",
        g,
        110,
        820,
        970,
        980,
      );
      TX.push({ id: "pl-src", text: "Sources …", x0: 0, y0: 0, x1: 0, y1: 0, pass: true });
    },
  };
}

const SHOTS = [
  [0, shotTitle],
  [4.2, shotRoha],
  [13.0, shotKing],
  [22.8, shotLake],
  [29.6, shotTeach],
  [38.8, shotParents],
  [47.6, shotMalot],
  [55.6, shotAllies],
  [64.2, shotBattle],
  [73.4, shotCrown],
  [81.2, shotTree],
  [92.2, shotTest],
  [102.8, shotEnd],
  [114.6, shotPlaque],
];
function shotAt(t) {
  let f = SHOTS[0][1];
  for (const [t0, fn] of SHOTS) if (t >= t0) f = fn;
  return f(t);
}
