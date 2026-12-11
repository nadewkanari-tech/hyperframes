// Paper motifs for The Guest, drawn on the metric canvas of paper.js (metres, y up).
// perfect-freehand (window.PF) gives every hand-cut edge its taper; Rough.js (window.rough) cuts hachure slits;
// flubber (window.flubber) morphs the one shape that is allowed to change: a shadow on the wall.
import * as THREE from "three";
import { mulberry, TAU, clamp } from "./lib.js";

export const PAPER = "#9a9a9a",
  BASE = new THREE.Color(PAPER).r;
export const tint = (m, hex, k = 1) => m.material.color.set(hex).multiplyScalar(k / BASE);
export const cut = (x, fn) => {
  x.save();
  x.globalCompositeOperation = "destination-out";
  x.fillStyle = "#000";
  x.strokeStyle = "#000";
  fn();
  x.restore();
};

// —— perfect-freehand in metres: points [[x, y, pressure]] → filled tapered stroke ——
const K = 10000; // PF works in its own units; 1 m = 10 000 units keeps its thresholds sane
export function pfPoly(pts, size, o = {}) {
  const s = PF.getStroke(
    pts.map((p) => [p[0] * K, p[1] * K, p[2] ?? 0.5]),
    {
      size: size * K,
      thinning: o.thinning ?? 0.7,
      smoothing: o.smoothing ?? 0.6,
      streamline: o.streamline ?? 0.3,
      simulatePressure: false,
      start: { taper: o.taperStart ?? size * K * 3, cap: true },
      end: { taper: o.taperEnd ?? size * K * 6, cap: true },
      last: true,
    },
  );
  return s.map(([a, b]) => [a / K, b / K]);
}
export function fillPoly(x, poly) {
  if (poly.length < 3) return;
  x.beginPath();
  x.moveTo(poly[0][0], poly[0][1]);
  for (const p of poly) x.lineTo(p[0], p[1]);
  x.closePath();
  x.fill();
}
export function stroke(x, pts, size, o) {
  fillPoly(x, pfPoly(pts, size, o));
}
// a curve sampled into pressured points: f(u) → [x, y], pressure p(u)
export function curve(f, n = 24, p = (u) => 0.5 + 0.5 * Math.sin(u * Math.PI)) {
  const a = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    a.push([...f(u), p(u)]);
  }
  return a;
}

// —— Rough.js in millimetres (its jitter is in drawing units) ——
const GEN = () => rough.generator();
export function roughCut(x, poly, o = {}) {
  // hachure slits through a polygon given in metres
  const g = GEN(),
    d = g.polygon(
      poly.map(([a, b]) => [a * 1000, b * 1000]),
      {
        seed: o.seed ?? 1,
        roughness: o.roughness ?? 1.2,
        bowing: o.bowing ?? 1,
        stroke: "none",
        fill: "#000",
        fillStyle: o.style ?? "hachure",
        hachureAngle: o.angle ?? -60,
        hachureGap: o.gap ?? 2.2,
        fillWeight: o.weight ?? 0.5,
      },
    );
  x.save();
  x.scale(0.001, 0.001);
  x.lineCap = "round";
  for (const p of g.toPaths(d)) {
    if (p.stroke === "none" && p.fill === "none") continue;
    x.lineWidth = p.strokeWidth || o.weight || 0.5;
    x.strokeStyle = "#000";
    x.stroke(new Path2D(p.d));
  }
  x.restore();
}

// —— landscape ——
export function ridge(x, o) {
  // a ridge line from a height function, filled to the bottom
  const { x0, x1, base, h, bottom = base - 0.4 } = o;
  x.beginPath();
  x.moveTo(x0, bottom);
  for (let u = x0; u <= x1 + 1e-6; u += 0.0008) x.lineTo(u, base + h(u));
  x.lineTo(x1, bottom);
  x.closePath();
  x.fill();
}
// a flat-topped amba with a small church on top: a round church with a cross
export function amba(x, cx, base, w, top, o = {}) {
  const sh = o.shoulder ?? 0.25;
  x.beginPath();
  x.moveTo(cx - w * 0.9, base - 0.2);
  x.lineTo(cx - w * 0.9, base);
  x.bezierCurveTo(
    cx - w * 0.7,
    base + top * 0.2,
    cx - w * (0.5 + sh * 0.2),
    base + top * 0.95,
    cx - w * 0.42,
    base + top,
  );
  for (let u = -0.42; u <= 0.42; u += 0.02)
    x.lineTo(cx + w * u, base + top + 0.0006 * Math.sin(u * 60));
  x.bezierCurveTo(
    cx + w * (0.5 + sh * 0.2),
    base + top * 0.95,
    cx + w * 0.7,
    base + top * 0.2,
    cx + w * 0.9,
    base,
  );
  x.lineTo(cx + w * 0.9, base - 0.2);
  x.closePath();
  x.fill();
  if (o.church) {
    const c = o.church,
      y = base + top;
    x.fillRect(c - 0.0035, y - 0.0002, 0.007, 0.0045); // drum
    x.beginPath();
    x.moveTo(c - 0.005, y + 0.0042);
    x.lineTo(c, y + 0.0085);
    x.lineTo(c + 0.005, y + 0.0042);
    x.closePath();
    x.fill(); // conical roof
    x.fillRect(c - 0.00025, y + 0.0085, 0.0005, 0.0035);
    x.fillRect(c - 0.0013, y + 0.0108, 0.0026, 0.0005); // cross
    x.beginPath();
    x.arc(c - 0.0013, y + 0.0108 + 0.00025, 0.00045, 0, TAU);
    x.arc(c + 0.0013, y + 0.0108 + 0.00025, 0.00045, 0, TAU);
    x.fill();
  }
}
// eucalyptus: a tall pale trunk, thin branches, drooping clumps of sickle leaves
export function eucalyptus(x, cx, base, h, seed = 1, o = {}) {
  const R = mulberry(seed),
    lean = (R() - 0.5) * 0.08 * h,
    w = o.w ?? h * 0.022;
  stroke(
    x,
    curve(
      (u) => [cx + lean * u * u, base + h * u],
      20,
      (u) => 1 - 0.75 * u,
    ),
    w,
    { thinning: 0.2, taperStart: 0, taperEnd: w * K * 4 },
  );
  const nb = o.branches ?? 6;
  for (let i = 0; i < nb; i++) {
    const at = 0.45 + 0.5 * (i / nb) + (R() - 0.5) * 0.05,
      side = i % 2 ? 1 : -1,
      bx = cx + lean * at * at,
      by = base + h * at;
    const len = h * (0.22 + R() * 0.16) * (1 - at * 0.5),
      ex = bx + side * len,
      ey = by + len * (0.35 + R() * 0.3);
    stroke(
      x,
      curve(
        (u) => [bx + (ex - bx) * u, by + (ey - by) * u + len * 0.15 * Math.sin(u * Math.PI)],
        12,
        (u) => 1 - 0.8 * u,
      ),
      w * 0.45,
      { thinning: 0.4, taperStart: 0 },
    );
    clump(x, ex, ey, len * 0.55, R);
  }
  clump(x, cx + lean, base + h, h * 0.16, R);
}
function clump(x, cx, cy, r, R) {
  for (let k = 0; k < 26; k++) {
    const a = -Math.PI / 2 + (R() - 0.5) * 2.6,
      l = r * (0.4 + R() * 0.6),
      sx = cx + (R() - 0.5) * r * 0.5,
      sy = cy + (R() - 0.3) * r * 0.4;
    const ex = sx + Math.cos(a) * l * 0.55,
      ey = sy + Math.sin(a) * l;
    stroke(
      x,
      curve(
        (u) => [sx + (ex - sx) * u + Math.sin(u * Math.PI) * r * 0.06, sy + (ey - sy) * u],
        8,
        (u) => Math.sin(u * Math.PI) * 0.9 + 0.1,
      ),
      r * 0.09,
      { thinning: 0.6 },
    );
  }
}
// tall grass: many tapered blades
export function grass(x, x0, x1, base, h, seed = 3, o = {}) {
  const R = mulberry(seed),
    n = Math.round((x1 - x0) / (o.gap ?? 0.0016));
  for (let i = 0; i < n; i++) {
    const bx = x0 + ((x1 - x0) * (i + R() * 0.8)) / n,
      bh = h * (0.45 + R() * 0.7),
      bend = (R() - 0.5) * bh * 0.55,
      w = (o.w ?? 0.0011) * (0.7 + R() * 0.6);
    stroke(
      x,
      curve(
        (u) => [bx + bend * u * u, base + bh * u],
        10,
        (u) => 1 - u * 0.9,
      ),
      w,
      { thinning: 0.5, taperStart: 0, taperEnd: w * K * 9 },
    );
  }
  x.fillRect(x0, base - 0.2, x1 - x0, 0.2005);
}
// a round thatched tukul: wall, conical roof with eaves, a finial; returns door rectangle for glow maps
export function tukul(x, cx, base, r, o = {}) {
  const wh = r * (o.wall ?? 0.95),
    rh = r * (o.roof ?? 1.25),
    eave = r * 1.18,
    seed = o.seed ?? 1;
  x.fillRect(cx - r, base, r * 2, wh);
  const roof = [
    [cx - eave, base + wh - r * 0.06],
    [cx - r * 0.2, base + wh + rh * 0.86],
    [cx, base + wh + rh],
    [cx + r * 0.2, base + wh + rh * 0.86],
    [cx + eave, base + wh - r * 0.06],
  ];
  x.beginPath();
  x.moveTo(...roof[0]);
  x.quadraticCurveTo(cx - r * 0.6, base + wh + rh * 0.5, ...roof[2]);
  x.quadraticCurveTo(cx + r * 0.6, base + wh + rh * 0.5, ...roof[4]);
  for (let u = 1; u >= -1; u -= 0.05)
    x.lineTo(cx + eave * u, base + wh - r * 0.06 - Math.abs(Math.sin(u * 23 + seed)) * r * 0.07); // ragged thatch fringe
  x.closePath();
  x.fill();
  x.fillRect(cx - r * 0.03, base + wh + rh - r * 0.02, r * 0.06, r * 0.2); // finial pole
  x.beginPath();
  x.arc(cx, base + wh + rh + r * 0.2, r * 0.07, 0, TAU);
  x.fill(); // clay pot on the finial
  cut(x, () =>
    roughCut(
      x,
      [
        [cx - r * 0.75, base + wh + r * 0.12],
        [cx, base + wh + rh * 0.85],
        [cx + r * 0.75, base + wh + r * 0.12],
      ],
      { seed, gap: o.gap ?? 1.2, weight: o.weight ?? 0.22, angle: -72, roughness: 0.9 },
    ),
  );
  const door = { x: cx + r * (o.doorX ?? -0.2) - r * 0.22, y: base, w: r * 0.44, h: wh * 0.78 };
  return door;
}

// —— figures: jointed silhouettes. Each part is drawn about its own joint (0, 0) ——
// netela / gabi border: a tibeb lace band cut as holes along a polyline
export function tibeb(x, pts, w, o = {}) {
  cut(x, () => {
    for (let i = 0; i < pts.length - 1; i++) {
      const [ax, ay] = pts[i],
        [bx, by] = pts[i + 1],
        L = Math.hypot(bx - ax, by - ay),
        nx = (by - ay) / L,
        ny = -(bx - ax) / L;
      const n = Math.max(1, Math.floor(L / (w * 1.25)));
      for (let k = 0; k < n; k++) {
        const u = (k + 0.5) / n,
          px = ax + (bx - ax) * u + nx * w * 0.1,
          py = ay + (by - ay) * u + ny * w * 0.1;
        x.beginPath();
        x.moveTo(px - w * 0.32, py);
        x.lineTo(px, py + w * 0.32);
        x.lineTo(px + w * 0.32, py);
        x.lineTo(px, py - w * 0.32);
        x.closePath();
        x.fill(); // diamond
        if (o.cross) {
          x.fillRect(px - w * 0.06, py - w * 0.5, w * 0.12, w * 0.12);
        }
      }
    }
  });
}

// —— the guest's shadow: three outlines in a 1000×1000 box (y down, ground at 1000), facing left ——
export const SH = {
  man: "M560 1000 L800 1000 C800 840 780 720 740 630 C725 560 690 470 640 410 C600 360 545 330 490 332 C440 336 410 365 398 405 C390 432 392 452 386 466 C378 480 364 492 366 502 C372 510 382 512 380 520 C376 530 384 536 386 544 C388 562 398 576 414 584 C424 610 436 640 428 672 C418 735 446 815 486 868 L410 885 C380 905 384 1000 430 1000 Z",
  hyena:
    "M560 1000 L800 1000 C800 840 780 720 745 630 C735 560 712 480 690 430 L705 395 L676 412 L688 370 L660 392 L662 350 C650 300 614 288 596 312 C584 330 590 352 594 368 C566 370 528 378 494 392 C440 410 378 428 326 448 C298 458 282 466 286 482 C290 496 304 500 326 501 C384 505 424 510 452 522 C470 552 482 588 470 630 C452 720 470 815 500 868 L410 885 C380 905 384 1000 430 1000 Z",
  open: "M560 1000 L800 1000 C800 840 780 720 745 630 C735 560 712 480 690 430 L705 395 L676 412 L688 370 L660 392 L662 350 C650 300 614 288 596 312 C584 330 590 352 594 368 C566 370 528 378 494 392 C440 410 378 428 326 448 C298 458 280 466 284 480 L300 486 L310 476 L322 490 L334 480 L346 494 L360 486 L372 498 L440 504 L352 552 L360 540 L346 548 L340 538 L330 556 C318 572 334 588 364 586 C404 584 440 572 470 606 C452 700 470 815 500 868 L410 885 C380 905 384 1000 430 1000 Z",
};
let _m1 = null,
  _m2 = null;
export function shadowPath(u, v) {
  // u: man → hyena, v: closed → open jaws
  if (!_m1) {
    _m1 = flubber.interpolate(SH.man, SH.hyena, { maxSegmentLength: 6 });
    _m2 = flubber.interpolate(SH.hyena, SH.open, { maxSegmentLength: 6 });
  }
  if (v > 0) return v >= 1 ? SH.open : _m2(clamp(v));
  return u <= 0 ? SH.man : u >= 1 ? SH.hyena : _m1(clamp(u));
}
// frontal hyena head (for the eyes in the grass), in metres about (0, 0) = between the eyes: a broad skull, round ears,
// a long muzzle down to the nose, a bristling mane and a mound of shoulders; the edge is cut fur (perfect-freehand tufts)
export function hyenaFront(x, s) {
  x.beginPath();
  x.moveTo(0, -1.05 * s);
  x.bezierCurveTo(-0.28 * s, -1.02 * s, -0.36 * s, -0.55 * s, -0.55 * s, -0.18 * s);
  x.bezierCurveTo(-0.72 * s, 0.1 * s, -0.9 * s, 0.3 * s, -0.98 * s, 0.52 * s);
  x.bezierCurveTo(-1.28 * s, 0.78 * s, -1.12 * s, 1.32 * s, -0.74 * s, 1.08 * s);
  x.bezierCurveTo(-0.5 * s, 0.86 * s, -0.28 * s, 0.8 * s, 0, 0.8 * s);
  x.bezierCurveTo(0.28 * s, 0.8 * s, 0.5 * s, 0.86 * s, 0.74 * s, 1.08 * s);
  x.bezierCurveTo(1.12 * s, 1.32 * s, 1.28 * s, 0.78 * s, 0.98 * s, 0.52 * s);
  x.bezierCurveTo(0.9 * s, 0.3 * s, 0.72 * s, 0.1 * s, 0.55 * s, -0.18 * s);
  x.bezierCurveTo(0.36 * s, -0.55 * s, 0.28 * s, -1.02 * s, 0, -1.05 * s);
  x.closePath();
  x.fill();
  x.beginPath();
  x.ellipse(0, -1.5 * s, 1.3 * s, 0.8 * s, 0, 0, TAU);
  x.fill(); // shoulders, sunk in the grass
  const R = mulberry(17);
  for (let i = 0; i < 46; i++) {
    // mane and cheek tufts
    const a = Math.PI * (0.08 + (0.84 * i) / 45),
      r0 = (i % 2 ? 1.2 : 1.1) * s,
      bx = Math.cos(a) * r0 * 1.15,
      by = -1.3 * s + Math.sin(a) * r0 * 0.9;
    const l = s * (0.35 + R() * 0.3),
      ex = bx + Math.cos(a) * l,
      ey = by + Math.sin(a) * l;
    stroke(
      x,
      [
        [bx, by, 0.9],
        [(bx + ex) / 2, (by + ey) / 2, 0.6],
        [ex, ey, 0.1],
      ],
      0.09 * s,
      { thinning: 0.7, taperStart: 0 },
    );
  }
  for (const sd of [-1, 1])
    for (let i = 0; i < 6; i++) {
      const bx = sd * (0.62 + i * 0.06) * s,
        by = (-0.25 + i * 0.14) * s,
        l = s * (0.25 + R() * 0.15);
      stroke(
        x,
        [
          [bx, by, 0.9],
          [bx + sd * l, by - l * 0.2, 0.1],
        ],
        0.07 * s,
        { thinning: 0.7, taperStart: 0 },
      );
    }
}
