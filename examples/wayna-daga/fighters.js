// Pixel fighters for "Damot Duel": each pose is a small skeleton (hip, shoulder, head, knees, feet, elbows, hands)
// drawn pixel by pixel into an atlas: limbs, clothes, head, weapon, shield, and smear frames for fast strikes.
// Sprites face right (+x); the Shewan is flipped in the world. Frames snap (pixel-art timing); positions glide.
import * as THREE from "three";
import { PX, ramp, hex, texOf, billboard, blob } from "./px.js";

export const SPX = 1 / 30, // sprite pixel → metres
  FW = 160,
  FH = 96,
  CX = 80, // sprite centre column
  G = 92; // ground row (feet)
const R = (cols) => ramp(cols, 0.22);
const C = {
  skin: R(["#1e0f09", "#3a2014", "#5a331e", "#7a4a2b", "#965f36"]),
  hair: R(["#070509", "#141016", "#231a21"]),
  white: R(["#6e6658", "#a69d8a", "#d4cbb6", "#efe7d2"]),
  red: R(["#3a0a0c", "#6a1416", "#981f1c", "#c2352a"]),
  ochre: R(["#3e2a12", "#6e4c22", "#9c7436", "#c49a52"]),
  hide: R(["#24160c", "#442a16", "#66421f", "#87602f"]),
  leopard: R(["#5a3812", "#946020", "#c9902e", "#e8bc5a"]),
  mane: R(["#3a220c", "#6e4418", "#a06a28", "#cf9a44", "#ecc472"]),
  wood: R(["#1e120a", "#3a2414", "#5e3c1f", "#7c5530"]),
  iron: R(["#1c1e24", "#3e424c", "#6e7480", "#a8aeb8", "#e4e8ee"]),
  gold: R(["#4a3208", "#8a6214", "#c99a2e", "#f2d06a"]),
  shieldB: R(["#24080a", "#4a1214", "#6e1e1c", "#8e2c24"]),
  tan: R(["#3a2612", "#6a4824", "#9a7038", "#c49a58", "#e0c088"]),
  black: R(["#0a0809", "#1a1618", "#2c2628", "#403a3a"]),
  grey: R(["#5a5650", "#8a857c", "#b8b2a6", "#e2ddd2"]),
  blue: R(["#0e1838", "#1c2e6a", "#2e4a9a"]),
  indigo: R(["#0c0e1e", "#1a1e3a", "#2a3058", "#3c4678"]),
  green: R(["#0a1e12", "#143a22", "#1f5a32", "#2e7a44"]),
  pskin: R(["#4a2a20", "#7a4a38", "#a8705a", "#c99278", "#e0b49a"]),
  hose: R(["#141218", "#24202a", "#38323e", "#4c4654"]),
  brown: R(["#1a0e08", "#2e1a10", "#4a2c18"]),
};
const INK = hex("#120a0c"),
  SMEAR = [255, 238, 205];
const D2R = Math.PI / 180;
const lerp2 = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];

// —— drawing helpers (coordinates: x relative to CX, y absolute) ——
function limb(P, a, b, w, col, v0, v1) {
  const ax = a[0] + CX,
    bx = b[0] + CX,
    n = Math.max(1, Math.ceil(Math.hypot(bx - ax, b[1] - a[1]) * 1.6));
  for (let i = 0; i <= n; i++) {
    const u = i / n,
      x = ax + (bx - ax) * u,
      y = a[1] + (b[1] - a[1]) * u,
      v = v0 + (v1 - v0) * u;
    for (let dy = 0; dy < w; dy++)
      for (let dx = 0; dx < w; dx++) {
        const X = Math.round(x - w / 2 + dx),
          Y = Math.round(y - w / 2 + dy);
        P.set(X, Y, col(v + (dy === 0 ? 0.12 : dy === w - 1 ? -0.12 : 0), X, Y));
      }
  }
}
const pt = (P, p, col) => P.set(Math.round(p[0] + CX), Math.round(p[1]), col);
function rectR(P, x, y, w, h, col) {
  P.rect(Math.round(x + CX), Math.round(y), w, h, col);
}
function ell(P, cx, cy, rx, ry, f) {
  cx += CX;
  for (let y = Math.floor(cy - ry); y <= cy + ry; y++)
    for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const dx = (x + 0.5 - cx) / rx,
        dy = (y + 0.5 - cy) / ry;
      if (dx * dx + dy * dy > 1) continue;
      const c = f(x, y, dx, dy);
      if (c) P.set(x, y, c);
    }
}
function poly(P, pts, f) {
  P.poly(
    pts.map(([x, y]) => [x + CX, y]),
    f,
  );
}

// —— weapons ——
function spear(P, E, hand, ang, lf = 40, lb = 22, broken = false) {
  const d = [Math.cos(ang * D2R), Math.sin(ang * D2R)],
    n = [-d[1], d[0]];
  const a = [hand[0] - d[0] * lb, hand[1] - d[1] * lb],
    b = [hand[0] + d[0] * lf, hand[1] + d[1] * lf];
  limb(P, a, b, 1, C.wood, 0.75, 0.6);
  limb(P, [a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], 1, C.wood, 0.3, 0.25);
  if (broken) {
    for (let i = 0; i < 3; i++)
      pt(
        P,
        [b[0] + d[0] * (i + 1) + n[0] * (i % 2 ? 1 : -1), b[1] + d[1] * (i + 1)],
        C.wood(0.8, 0, 0),
      );
    return b;
  }
  // leaf blade
  const tip = [b[0] + d[0] * 12, b[1] + d[1] * 12];
  const mid = (u, w) => [b[0] + d[0] * 12 * u + n[0] * w, b[1] + d[1] * 12 * u + n[1] * w];
  poly(P, [mid(0, -1), mid(0.4, -2.4), tip, mid(0.4, 2.4), mid(0, 1)], (x, y) => {
    const s = (x - CX - b[0]) * n[0] + (y - b[1]) * n[1];
    return C.iron(s < 0 ? 0.85 : 0.5, x, y);
  });
  for (let u = 0.2; u < 1; u += 0.1) {
    const p = mid(u, -0.5);
    pt(P, p, C.iron(0.98, 0, 0));
    E?.set(Math.round(p[0] + CX), Math.round(p[1]), [70, 50, 30]);
  }
  limb(P, [a[0] - d[0] * 3, a[1] - d[1] * 3], a, 1, C.iron, 0.6, 0.6); // butt spike
  return tip;
}
// The shotel: a sickle blade that curves forward — made to reach around a shield.
function shotel(P, E, hand, ang, broken = false) {
  const d = [Math.cos(ang * D2R), Math.sin(ang * D2R)],
    n = [-d[1], d[0]];
  limb(
    P,
    [hand[0] - d[0] * 4, hand[1] - d[1] * 4],
    [hand[0] + d[0] * 2, hand[1] + d[1] * 2],
    2,
    C.wood,
    0.5,
    0.6,
  );
  rectR(P, hand[0] + d[0] * 2 - 1, hand[1] + d[1] * 2 - 1, 3, 2, C.gold(0.8, 0, 0));
  const p0 = [hand[0] + d[0] * 11, hand[1] + d[1] * 11],
    r = 10.5,
    c = [p0[0] + n[0] * r, p0[1] + n[1] * r];
  limb(P, [hand[0] + d[0] * 3, hand[1] + d[1] * 3], p0, 2, C.iron, 0.75, 0.8);
  const tmax = broken ? 45 : 158;
  let tip = p0;
  for (let th = 0; th <= tmax; th += 3) {
    const a = th * D2R,
      p = [
        c[0] + r * (-n[0] * Math.cos(a) + d[0] * Math.sin(a)),
        c[1] + r * (-n[1] * Math.cos(a) + d[1] * Math.sin(a)),
      ];
    const w = th < 120 ? 2 : 1;
    limb(P, p, p, w, C.iron, 0.82 - th * 0.0015, 0.82);
    // the cutting edge (outer side) catches the firelight
    const o = [p[0] + (p[0] - c[0]) / r, p[1] + (p[1] - c[1]) / r];
    pt(P, o, C.iron(0.98, 0, 0));
    if (th % 9 === 0) E?.set(Math.round(o[0] + CX), Math.round(o[1]), [60, 46, 30]);
    tip = p;
  }
  if (broken)
    for (let i = 0; i < 3; i++) pt(P, [tip[0] + i * 0.4, tip[1] + (i % 2)], C.iron(0.95, 0, 0));
  return tip;
}
// a straight, single-edged sword with a cross guard
function sword(P, E, hand, ang, broken = false) {
  const d = [Math.cos(ang * D2R), Math.sin(ang * D2R)],
    n = [-d[1], d[0]];
  limb(
    P,
    [hand[0] - d[0] * 4, hand[1] - d[1] * 4],
    [hand[0] + d[0] * 2, hand[1] + d[1] * 2],
    2,
    C.wood,
    0.5,
    0.6,
  );
  limb(
    P,
    [hand[0] + d[0] * 2 - n[0] * 3, hand[1] + d[1] * 2 - n[1] * 3],
    [hand[0] + d[0] * 2 + n[0] * 3, hand[1] + d[1] * 2 + n[1] * 3],
    1,
    C.gold,
    0.8,
    0.8,
  );
  const L = broken ? 7 : 22,
    b = [hand[0] + d[0] * (3 + L), hand[1] + d[1] * (3 + L)];
  limb(P, [hand[0] + d[0] * 3, hand[1] + d[1] * 3], b, 2, C.iron, 0.72, 0.8);
  for (let u = 3; u < 3 + L; u += 1) {
    const p = [hand[0] + d[0] * u + n[0], hand[1] + d[1] * u + n[1]];
    pt(P, p, C.iron(0.98, 0, 0));
    if (u % 3 === 0) E?.set(Math.round(p[0] + CX), Math.round(p[1]), [60, 46, 30]);
  }
  return b;
}
function staff(P, E, hand, ang) {
  const d = [Math.cos(ang * D2R), Math.sin(ang * D2R)];
  const a = [hand[0] - d[0] * 6, hand[1] - d[1] * 6],
    b = [hand[0] + d[0] * 16, hand[1] + d[1] * 16];
  limb(P, a, b, 2, C.wood, 0.7, 0.55);
  ell(P, b[0] + d[0] * 1.5, b[1] + d[1] * 1.5, 2, 2, (x, y, dx, dy) =>
    C.wood(0.85 - dy * 0.3, x, y),
  );
  return b;
}
function gun(P, E, hand, ang, fire) {
  const d = [Math.cos(ang * D2R), Math.sin(ang * D2R)],
    n = [-d[1], d[0]];
  const st = [hand[0] - d[0] * 12 + n[0] * 1.5, hand[1] - d[1] * 12 + n[1] * 1.5],
    m = [hand[0] + d[0] * 6, hand[1] + d[1] * 6],
    b = [hand[0] + d[0] * 34, hand[1] + d[1] * 34];
  limb(P, st, m, 3, C.wood, 0.55, 0.6);
  limb(P, m, b, 1, C.iron, 0.8, 0.7);
  limb(P, [m[0] + n[0], m[1] + n[1]], [b[0] + n[0], b[1] + n[1]], 1, C.iron, 0.35, 0.3);
  if (fire)
    for (let i = 0; i < 40; i++) {
      const r = (i % 10) * 0.9,
        a = (i / 40) * Math.PI * 2 * 3.1,
        sp = [
          b[0] + d[0] * (2 + r * 1.4) + Math.cos(a) * r * 0.5,
          b[1] + d[1] * (2 + r * 1.4) + Math.sin(a) * r * 0.5,
        ],
        c = [255, Math.round(240 - r * 14), Math.round(170 - r * 16)];
      pt(P, sp, c);
      E?.set(Math.round(sp[0] + CX), Math.round(sp[1]), c);
    }
  return b;
}
function shield(P, k, c, mode) {
  const rx = mode === "up" ? 5.5 : mode === "side" ? 3.5 : 5,
    ry = mode === "up" ? 9.5 : mode === "side" ? 7 : 8.5;
  ell(P, c[0], c[1], rx, ry, (x, y, dx, dy) => {
    const rr = dx * dx + dy * dy;
    if (rr > 0.72) return k.shieldCol(0.25 - dy * 0.1, x, y);
    return k.shieldCol(0.62 - dx * 0.25 - dy * 0.2 + ((x * 3 + y * 5) % 7 === 0 ? -0.12 : 0), x, y);
  });
  // boss and studs
  ell(P, c[0] - 0.3, c[1] - 0.3, 1.6, 2, (x, y, dx, dy) =>
    k.boss(0.85 - dy * 0.3 - dx * 0.2, x, y),
  );
  for (let a = 0; a < 6.28; a += 1.05)
    pt(P, [c[0] + Math.cos(a) * rx * 0.62, c[1] + Math.sin(a) * ry * 0.62], k.boss(0.9, 0, 0));
}
function smearArc(P, E, s) {
  const [cx, cy] = s.c;
  for (let i = 0; i <= 60; i++) {
    const u = i / 60,
      a = (s.a0 + (s.a1 - s.a0) * u) * D2R,
      th = Math.max(1, Math.round((s.w ?? 4) * Math.pow(u, 0.8)));
    for (let k = 0; k < th; k++) {
      const r = s.r - k,
        x = Math.round(cx + CX + Math.cos(a) * r),
        y = Math.round(cy + Math.sin(a) * r),
        f = 0.55 + 0.45 * u - k * 0.08;
      P.set(
        x,
        y,
        SMEAR.map((v) => Math.round(v * f)),
      );
      E?.set(
        x,
        y,
        SMEAR.map((v) => Math.round(v * f * 0.8)),
      );
    }
  }
}
function smearLines(P, E, lines) {
  for (const [x0, x1, y] of lines)
    for (let x = x0; x <= x1; x++) {
      const f = 0.35 + 0.65 * ((x - x0) / Math.max(1, x1 - x0));
      if ((x + y) % 5 === 0 && f < 0.6) continue;
      const c = SMEAR.map((v) => Math.round(v * f));
      P.set(x + CX, y, c);
      E?.set(
        x + CX,
        y,
        c.map((v) => v * 0.6),
      );
    }
}

// —— a fighter in one pose ——
function fighter(P, E, p, k) {
  const b = p.bob || 0,
    up = (q) => [q[0], q[1] + b];
  const h = up(p.h),
    s = up(p.s),
    hd = up(p.hd),
    e1 = up(p.e1),
    w1 = up(p.w1),
    e2 = up(p.e2),
    w2 = up(p.w2);
  const meta = {};
  const SKN = k.skin || C.skin,
    LEG = k.legs || SKN;
  if (p.lines) smearLines(P, E, p.lines);
  const hasShield = k.shield && !p.noShield;
  if (k.cloak) {
    const back = p.cloakFly ?? 0;
    poly(
      P,
      [
        [s[0] - 4, s[1] - 1],
        [s[0] + 2, s[1]],
        [h[0] - 1, h[1] + 12],
        [h[0] - 9 - back, h[1] + 9 - back * 0.5],
      ],
      (x, y) => {
        const u = (y - s[1]) / 26;
        if (k.cloakBorder && u > 0.82) return k.cloakBorder(0.7, x, y);
        return k.cloak(0.55 - u * 0.2 + ((x + y) % 6 === 0 ? -0.1 : 0), x, y);
      },
    );
  }
  // far leg, far arm
  const leg = (kn, ft, v) => {
    limb(P, h, kn, 4, LEG, v + 0.05, v);
    limb(P, kn, ft, 3, LEG, v, v - 0.1);
    rectR(P, ft[0] - 1, ft[1] - 1, 5, 2, C.hide(v * 0.8, 0, 0));
  };
  const armCol = k.sleeve || SKN;
  leg(p.k2, p.f2, 0.32);
  if (hasShield && p.sh === "side") shield(P, k, [w2[0] - 1, w2[1]], "side");
  limb(P, s, e2, 3, armCol, 0.3, 0.28);
  limb(P, e2, w2, 2, SKN, 0.3, 0.3);
  // torso
  const sL = [s[0] - 4, s[1]],
    sR = [s[0] + 4, s[1] + 1],
    hR = [h[0] + 4, h[1] - 1],
    hL = [h[0] - 4, h[1] - 1];
  poly(P, [sL, sR, hR, hL], (x, y) => {
    const u = (y - s[1]) / Math.max(1, h[1] - s[1]);
    return k.torso(0.62 - u * 0.12 + (x - CX - s[0]) * 0.03, x, y);
  });
  if (k.pelt)
    poly(
      P,
      [
        [s[0] - 4, s[1] - 1],
        [s[0] + 1, s[1] - 1],
        [h[0] + 4, h[1] - 5],
        [h[0] + 1, h[1] - 2],
      ],
      (x, y) => {
        const cx = Math.floor(x / 3),
          cy = Math.floor((y + (cx % 2) * 1.5) / 3),
          hh = ((cx * 73856093) ^ (cy * 19349663)) >>> 0;
        return hh % 5 < 2 && (x + y) % 3
          ? hex("#22120a")
          : C.leopard(0.75 - (y - s[1]) * 0.01, x, y);
      },
    );
  if (k.beads)
    for (let x = -2; x <= 3; x++)
      pt(P, [s[0] + x, s[1] + 1 + (x === 0 || x === 1 ? 1 : 0)], C.white(0.95, 0, 0));
  if (k.sash) rectR(P, h[0] - 4, h[1] - 4, 9, 2, k.sash(0.6, 0, 0));
  // kilt / tunic skirt between the thighs
  {
    const L = k.skirtLen ?? 0.6,
      a = lerp2(h, p.k1, L),
      c = lerp2(h, p.k2, L),
      F = a[0] >= c[0] ? [a[0] + 2, a[1]] : [c[0] + 2, c[1]],
      B = a[0] >= c[0] ? [c[0] - 2, c[1]] : [a[0] - 2, a[1]];
    poly(P, [[h[0] - 5, h[1] - 3], [h[0] + 5, h[1] - 3], F, B], (x, y) => {
      const u = (y - h[1] + 3) / Math.max(1, Math.max(F[1], B[1]) - h[1] + 3);
      if (k.border && u > 0.78) return k.border(0.65, x, y);
      return k.skirt(0.62 - u * 0.15 + ((x + y) % 5 === 0 ? -0.12 : 0), x, y);
    });
  }
  leg(p.k1, p.f1, 0.62);
  if (hasShield && p.sh !== "side")
    shield(P, k, p.sh === "up" ? [w2[0] + 1, w2[1] - 1] : [w2[0] + 1, w2[1]], p.sh || "chest");
  // head
  const [hx, hy] = hd;
  if (k.head === "afro" || k.head === "feather" || k.head === "feather2")
    ell(P, hx - 1.5, hy - 2, 5.6, 5.2, (x, y, dx, dy) => C.hair(0.6 - dy * 0.3 - dx * 0.2, x, y));
  if (k.head === "feather" || k.head === "feather2") {
    const F =
      k.head === "feather2"
        ? [
            [-1, 0],
            [-4, 1],
          ]
        : [[-2, 0]];
    for (const [ox, lean] of F)
      for (let i = 0; i < 12; i++) {
        const x = hx + ox - (i * (2 + lean)) / 10,
          y = hy - 6 - i;
        pt(P, [x, y], i > 9 ? C.black(0.6, 0, 0) : C.white(0.95 - i * 0.02, 0, 0));
        pt(P, [x - 1, y], i > 9 ? C.black(0.4, 0, 0) : C.white(0.7, 0, 0));
      }
  }
  if (k.head === "wrap")
    ell(P, hx - 0.5, hy - 2.5, 5.4, 4.6, (x, y, dx, dy) =>
      (k.wrapCol || C.white)(0.85 - dy * 0.25 - dx * 0.15 + ((x + y) % 4 === 0 ? -0.12 : 0), x, y),
    );
  if (k.head === "turban") {
    // the tail of the turban cloth hangs behind the neck
    for (let i = 0; i < 6; i++)
      rectR(
        P,
        hx - 5 - (i > 3 ? 1 : 0),
        hy - 1 + i,
        2,
        1,
        (k.wrapCol || C.white)(0.55 - i * 0.04, 0, 0),
      );
    ell(P, hx - 0.5, hy - 3.4, 6, 5, (x, y, dx, dy) =>
      (k.wrapCol || C.white)(
        0.88 - dy * 0.3 - dx * 0.12 + ((x - y + 99) % 3 === 0 ? -0.16 : 0),
        x,
        y,
      ),
    );
  }
  if (k.head === "helmet" || k.head === "bork")
    ell(P, hx - 2, hy - 1, 4.2, 4.4, (x, y, dx, dy) =>
      (k.hairCol || C.brown)(0.6 - dy * 0.2, x, y),
    );
  if (k.head === "bork") {
    // the janissary's tall felt cap, its flap falling down the back
    poly(
      P,
      [
        [hx - 4, hy - 3],
        [hx + 4, hy - 3],
        [hx - 1, hy - 15],
        [hx - 6, hy - 14],
      ],
      (x, y) => C.white(0.86 - (x - CX - hx) * 0.03 + ((x + y) % 5 === 0 ? -0.1 : 0), x, y),
    );
    poly(
      P,
      [
        [hx - 6, hy - 14],
        [hx - 4, hy - 13],
        [hx - 7, hy + 2],
        [hx - 9, hy + 1],
      ],
      (x, y) => C.white(0.58, x, y),
    );
  }
  if (k.head === "mane")
    ell(P, hx - 3, hy - 1, 6.2, 7, (x, y, dx, dy) => {
      const r = Math.hypot(dx, dy),
        spike = ((x * 7 + y * 13) % 5) / 5;
      if (r > 0.82 && spike > 0.55) return null;
      return C.mane(0.75 - dy * 0.25 - r * 0.35 + spike * 0.2, x, y);
    });
  ell(P, hx + 1, hy, 4, 4.6, (x, y, dx, dy) =>
    SKN(0.64 - dx * 0.1 - dy * 0.3 + (dx > 0.6 ? -0.18 : 0), x, y),
  );
  if (k.head === "afro" || k.head === "feather" || k.head === "feather2") {
    for (let x = -3; x <= 4; x++) pt(P, [hx + x, hy - 4], C.hair(0.5, 0, 0));
    if (k.band !== null)
      for (let x = -4; x <= 4; x++) pt(P, [hx + x, hy - 3], (k.band || C.red)(0.75, 0, 0)); // headband
  }
  if (k.head === "wrap")
    for (let x = -3; x <= 4; x++) pt(P, [hx + x, hy - 4], (k.wrapCol || C.white)(0.92, 0, 0));
  if (k.head === "turban") {
    for (let x = -4; x <= 5; x++) pt(P, [hx + x, hy - 4], (k.wrapCol || C.white)(0.95, 0, 0));
    if (k.turbanBand)
      for (let x = -4; x <= 5; x++)
        pt(P, [hx + x, hy - 5], k.turbanBand(0.8 + (x % 2) * 0.1, 0, 0));
  }
  if (k.head === "bork") {
    for (let x = -4; x <= 4; x++) pt(P, [hx + x, hy - 3], C.gold(0.75, 0, 0));
    for (let x = 0; x <= 4; x++) pt(P, [hx + x, hy + 2], C.hair(0.4, 0, 0)); // moustache
  }
  if (k.head === "helmet") {
    // the morion: a steel dome with a raised comb and a brim curling up at both ends
    ell(P, hx + 0.5, hy - 3.5, 5, 4, (x, y, dx, dy) =>
      dy > 0.35 ? null : C.iron(0.75 - dy * 0.3 - dx * 0.25, x, y),
    );
    for (let x = -7; x <= 8; x++)
      pt(
        P,
        [hx + x, hy - 2 - (Math.abs(x - 0.5) > 6 ? 1 : 0)],
        C.iron(0.6 + (x > 0 ? 0.2 : 0), 0, 0),
      );
    for (let x = -2; x <= 3; x++) pt(P, [hx + x, hy - 8], C.iron(0.9, 0, 0));
    for (let x = -1; x <= 2; x++) pt(P, [hx + x, hy - 9], C.iron(0.8, 0, 0));
    if (k.plume)
      for (let i = 0; i < 7; i++) {
        pt(
          P,
          [hx - 1 - i, hy - 9 - (i < 3 ? i * 0.6 : 2 - (i - 3) * 0.3)],
          k.plume(0.8 - i * 0.05, 0, 0),
        );
        pt(P, [hx - 1 - i, hy - 8 - (i < 3 ? i * 0.6 : 2 - (i - 3) * 0.3)], k.plume(0.55, 0, 0));
      }
  }
  if (k.head === "mane") {
    for (let x = -3; x <= 3; x++) pt(P, [hx + x, hy - 4], C.mane(0.85, 0, 0));
    for (let y = -3; y <= 4; y++) pt(P, [hx - 3, hy + y], C.mane(0.5, 0, 0));
  }
  if (k.beard)
    poly(
      P,
      [
        [hx - 1, hy + 2],
        [hx + 4, hy + 2],
        [hx + 3, hy + 5],
        [hx, hy + 5],
      ],
      (x, y) => (k.beardCol || C.hair)(0.5, x, y),
    );
  const ey = hy - 1;
  if (p.face === 2) {
    pt(P, [hx + 3, ey], SKN(0.12, 0, 0));
    pt(P, [hx + 2, ey], SKN(0.12, 0, 0));
  } else {
    pt(P, [hx + 3, ey], INK);
    pt(P, [hx + 3, ey - 1], C.hair(0.2, 0, 0));
    pt(P, [hx + 4, ey - 1], C.hair(0.2, 0, 0));
  }
  pt(P, [hx + 5, hy], SKN(0.8, 0, 0));
  if (p.face === 1) rectR(P, hx + 2, hy + 2, 2, 2, INK);
  if (p.face === 2) rectR(P, hx + 2, hy + 3, 2, 1, INK);
  // smear, weapon, near arm, hand
  if (p.sm) smearArc(P, E, p.sm);
  limb(P, s, e1, 3, armCol, 0.62, 0.6);
  if (p.noWeapon) meta.tip = w1;
  else if (k.weapon === "spear")
    meta.tip = spear(P, E, w1, p.wa ?? 0, p.lf ?? 40, p.lb ?? 22, p.broken);
  else if (k.weapon === "staff") meta.tip = staff(P, E, w1, p.wa ?? -80);
  else if (k.weapon === "gun") meta.tip = gun(P, E, w1, p.wa ?? 0, p.fire);
  else if (k.weapon === "sword") meta.tip = sword(P, E, w1, p.wa ?? -60, p.broken);
  else meta.tip = shotel(P, E, w1, p.wa ?? -60, p.broken);
  limb(P, e1, w1, 2, SKN, 0.62, 0.66);
  rectR(P, w1[0] - 1, w1[1] - 1, 3, 3, SKN(0.7, 0, 0));
  meta.hand = w1;
  meta.off = w2;
  return meta;
}

// —— Costumes (all stylized) ——
export const KIT = {
  // Oromo warrior: hair crowned with a white feather, tan hide wrap with a black-and-red border; spear, tan hide shield
  oromo: {
    torso: C.skin,
    skirt: C.tan,
    border: C.black,
    beads: true,
    head: "feather",
    band: null,
    weapon: "spear",
    shield: true,
    shieldCol: C.tan,
    boss: C.black,
    skirtLen: 0.66,
  },
  // Abba Duula, the war leader: two feathers, black cloak edged red, a white wrap; spear, tall dark shield with a gold boss
  duula: {
    torso: C.skin,
    skirt: C.white,
    border: C.red,
    beads: true,
    head: "feather2",
    band: C.red,
    cloak: C.black,
    cloakBorder: C.red,
    weapon: "spear",
    shield: true,
    shieldCol: C.hide,
    boss: C.gold,
    skirtLen: 0.66,
  },
  // Abyssinian soldier: white tunic and sleeves with a red border; spear or shotel, red studded shield
  aby: {
    torso: C.white,
    skirt: C.white,
    border: C.red,
    sash: C.red,
    sleeve: C.white,
    head: "afro",
    band: null,
    weapon: "spear",
    shield: true,
    shieldCol: C.shieldB,
    boss: C.iron,
    skirtLen: 0.82,
  },
  abyS: {
    torso: C.white,
    skirt: C.white,
    border: C.blue,
    sash: C.blue,
    sleeve: C.white,
    head: "afro",
    band: null,
    weapon: "shotel",
    shield: true,
    shieldCol: C.shieldB,
    boss: C.iron,
    skirtLen: 0.82,
  },
  // the Abyssinian commander: lion-mane headdress, red cloak edged gold; shotel, red shield with a gold boss
  cmdr: {
    torso: C.white,
    skirt: C.white,
    border: C.gold,
    sash: C.red,
    sleeve: C.white,
    head: "mane",
    cloak: C.red,
    cloakBorder: C.gold,
    weapon: "shotel",
    shield: true,
    shieldCol: C.shieldB,
    boss: C.gold,
    skirtLen: 0.82,
  },
  // musketeer (firearms reached the empire in the 1540s)
  gunner: {
    torso: C.white,
    skirt: C.white,
    border: C.red,
    sleeve: C.white,
    head: "afro",
    band: null,
    weapon: "gun",
    shield: false,
    skirtLen: 0.82,
  },
  // Abba Gadaa and the elders: white robes, white head-wrap, grey beard; the bokkuu sceptre
  elder: {
    torso: C.white,
    skirt: C.white,
    border: C.red,
    sleeve: C.white,
    head: "wrap",
    beard: true,
    beardCol: C.grey,
    weapon: "staff",
    shield: false,
    skirtLen: 0.95,
  },
  // a monk: ochre robe and head-wrap, a staff
  monk: {
    torso: C.ochre,
    skirt: C.ochre,
    border: C.gold,
    sleeve: C.ochre,
    head: "wrap",
    wrapCol: C.ochre,
    beard: true,
    beardCol: C.black,
    weapon: "staff",
    shield: false,
    skirtLen: 0.95,
  },
  elderB: {
    torso: C.white,
    skirt: C.white,
    border: C.black,
    sleeve: C.white,
    head: "wrap",
    beard: true,
    beardCol: C.grey,
    cloak: C.tan,
    weapon: "staff",
    shield: false,
    skirtLen: 0.95,
  },
  // —— Wayna Daga ——
  // Adal soldier: indigo tunic edged white, white turban; spear or sword, tan hide shield
  adal: {
    torso: C.indigo,
    skirt: C.indigo,
    border: C.white,
    sleeve: C.indigo,
    head: "turban",
    weapon: "spear",
    shield: true,
    shieldCol: C.tan,
    boss: C.iron,
    skirtLen: 0.8,
  },
  adalS: {
    torso: C.indigo,
    skirt: C.white,
    border: C.indigo,
    sash: C.white,
    sleeve: C.indigo,
    head: "turban",
    beard: true,
    weapon: "sword",
    shield: true,
    shieldCol: C.tan,
    boss: C.iron,
    skirtLen: 0.8,
  },
  // Imam Ahmad: white robe, white turban banded gold, a green cloak edged gold; sword, hide shield with a gold boss
  ahmad: {
    torso: C.white,
    skirt: C.white,
    border: C.gold,
    sash: C.green,
    sleeve: C.white,
    head: "turban",
    turbanBand: C.gold,
    beard: true,
    cloak: C.green,
    cloakBorder: C.gold,
    weapon: "sword",
    shield: true,
    shieldCol: C.hide,
    boss: C.gold,
    skirtLen: 0.85,
  },
  // Ottoman musketeer: blue coat, red sash, the tall white janissary cap
  turk: {
    torso: C.blue,
    skirt: C.blue,
    border: C.gold,
    sash: C.red,
    sleeve: C.blue,
    head: "bork",
    hairCol: C.hair,
    weapon: "gun",
    shield: false,
    skirtLen: 0.85,
  },
  // Portuguese musketeer: steel breastplate, ochre doublet sleeves, dark hose, morion helmet; matchlock
  portu: {
    torso: C.iron,
    skirt: C.red,
    border: C.black,
    sleeve: C.ochre,
    legs: C.hose,
    skin: C.pskin,
    head: "helmet",
    beard: true,
    beardCol: C.brown,
    weapon: "gun",
    shield: false,
    skirtLen: 0.36,
  },
  // Portuguese swordsman with a round steel buckler (rodela)
  portuS: {
    torso: C.iron,
    skirt: C.red,
    border: C.black,
    sleeve: C.red,
    legs: C.hose,
    skin: C.pskin,
    head: "helmet",
    beard: true,
    beardCol: C.brown,
    weapon: "sword",
    shield: true,
    shieldCol: C.iron,
    boss: C.gold,
    skirtLen: 0.36,
  },
  // Cristóvão da Gama: plumed morion, red cloak edged gold
  gama: {
    torso: C.iron,
    skirt: C.red,
    border: C.gold,
    sleeve: C.red,
    legs: C.hose,
    skin: C.pskin,
    head: "helmet",
    plume: C.red,
    beard: true,
    beardCol: C.brown,
    cloak: C.red,
    cloakBorder: C.gold,
    weapon: "sword",
    shield: false,
    skirtLen: 0.36,
  },
  // Emperor Gelawdewos: lion-mane headdress, gold-edged red cloak; spear, red shield with a gold boss
  gelaw: {
    torso: C.white,
    skirt: C.white,
    border: C.gold,
    sash: C.gold,
    sleeve: C.white,
    head: "mane",
    cloak: C.red,
    cloakBorder: C.gold,
    weapon: "spear",
    shield: true,
    shieldCol: C.shieldB,
    boss: C.gold,
    skirtLen: 0.82,
  },
  // an imperial warrior (the duel): black cloak edged red, red headband; spear, red shield
  champ: {
    torso: C.white,
    skirt: C.white,
    border: C.red,
    sash: C.red,
    sleeve: C.white,
    head: "afro",
    band: C.red,
    cloak: C.black,
    cloakBorder: C.red,
    weapon: "spear",
    shield: true,
    shieldCol: C.shieldB,
    boss: C.gold,
    skirtLen: 0.82,
  },
};

// —— Poses (x relative to the sprite centre, y in pixels, ground = 92) ——
const STAND = { h: [0, 70], s: [1, 53], hd: [2, 45] };
const LEGS = {
  guard: { k1: [6, 80], f1: [10, 92], k2: [-6, 81], f2: [-10, 92] },
  wide: { k1: [7, 81], f1: [12, 92], k2: [-7, 82], f2: [-12, 92] },
  r0: { k1: [7, 77], f1: [11, 86], k2: [-4, 80], f2: [-9, 90] },
  r1: { k1: [3, 80], f1: [2, 92], k2: [-2, 79], f2: [-7, 85] },
  r2: { k1: [-4, 80], f1: [-9, 90], k2: [7, 77], f2: [11, 86] },
  r3: { k1: [-2, 79], f1: [-7, 85], k2: [3, 80], f2: [2, 92] },
  lunge: { k1: [14, 81], f1: [17, 92], k2: [-4, 83], f2: [-13, 92] },
  tuck: { k1: [8, 68], f1: [6, 78], k2: [-4, 72], f2: [-8, 80] },
};
const P = (o) => ({ ...STAND, ...LEGS.guard, face: 0, ...o });
const RUN = (arms) =>
  Object.fromEntries(
    ["r0", "r1", "r2", "r3"].map((r, i) => [
      r,
      P({ h: [0, 69 + (i % 2)], s: [5, 53 + (i % 2)], hd: [8, 46 + (i % 2)], ...LEGS[r], ...arms }),
    ]),
  );
const COMMON = (W) => ({
  hit: P({
    h: [-3, 70],
    s: [-8, 55],
    hd: [-10, 48],
    face: 2,
    k1: [4, 80],
    f1: [8, 92],
    k2: [-6, 81],
    f2: [-8, 92],
    e1: [-2, 58],
    w1: [4, 52],
    e2: [-12, 58],
    w2: [-16, 62],
    sh: "side",
    wa: W.hitA,
  }),
  leap: P({
    h: [0, 64],
    s: [3, 48],
    hd: [5, 41],
    ...LEGS.tuck,
    e1: [6, 54],
    w1: [10, 52],
    e2: [5, 51],
    w2: [8, 50],
    wa: W.guardA,
  }),
  duck: P({
    h: [-5, 78],
    s: [-2, 64],
    hd: [1, 58],
    k1: [4, 84],
    f1: [9, 92],
    k2: [-12, 84],
    f2: [-14, 92],
    e1: [2, 70],
    w1: [6, 70],
    e2: [2, 66],
    w2: [5, 64],
    wa: W.duckA,
    sh: "up",
  }),
  block: P({
    h: [-2, 74],
    s: [0, 58],
    hd: [1, 51],
    k1: [5, 82],
    f1: [9, 92],
    k2: [-8, 82],
    f2: [-11, 92],
    e1: [-3, 64],
    w1: [0, 67],
    e2: [6, 58],
    w2: [9, 53],
    sh: "up",
    wa: W.blockA,
  }),
});
const EXTRA = {
  spear: {
    raise: P({
      h: [0, 70],
      s: [1, 53],
      hd: [3, 44],
      face: 1,
      k1: [4, 81],
      f1: [7, 92],
      k2: [-4, 81],
      f2: [-7, 92],
      e1: [6, 46],
      w1: [8, 38],
      e2: [6, 58],
      w2: [9, 58],
      wa: -95,
      lf: 30,
      lb: 30,
    }),
    stand: P({
      h: [0, 70],
      s: [1, 53],
      hd: [2, 45],
      k1: [3, 81],
      f1: [4, 92],
      k2: [-3, 81],
      f2: [-4, 92],
      e1: [5, 61],
      w1: [8, 59],
      e2: [5, 60],
      w2: [9, 59],
      wa: -90,
      lf: 30,
      lb: 32,
    }),
    stand2: P({
      h: [0, 70],
      s: [1, 53],
      hd: [2, 45],
      k1: [3, 81],
      f1: [4, 92],
      k2: [-3, 81],
      f2: [-4, 92],
      e1: [5, 61],
      w1: [8, 59],
      e2: [5, 60],
      w2: [9, 59],
      wa: -90,
      lf: 30,
      lb: 32,
      bob: 1,
    }),
    brokenGuard: P({
      h: [-1, 72],
      s: [1, 56],
      hd: [3, 48],
      face: 1,
      e1: [5, 62],
      w1: [9, 60],
      e2: [5, 60],
      w2: [9, 59],
      wa: -20,
      lf: 12,
      lb: 14,
      broken: true,
    }),
    brokenGuard2: P({
      h: [-1, 72],
      s: [1, 56],
      hd: [3, 48],
      face: 1,
      e1: [5, 62],
      w1: [9, 60],
      e2: [5, 60],
      w2: [9, 59],
      wa: -20,
      lf: 12,
      lb: 14,
      broken: true,
      bob: 1,
    }),
    fall: P({
      h: [-4, 86],
      s: [-14, 84],
      hd: [-21, 85],
      face: 2,
      k1: [6, 84],
      f1: [12, 92],
      k2: [4, 88],
      f2: [12, 91],
      e1: [-10, 80],
      w1: [-4, 78],
      e2: [-14, 90],
      w2: [-8, 91],
      sh: "side",
      wa: 10,
    }),
  },
  shotel: {
    stand: P({
      h: [0, 70],
      s: [1, 53],
      hd: [2, 45],
      k1: [3, 81],
      f1: [4, 92],
      k2: [-3, 81],
      f2: [-4, 92],
      e1: [5, 62],
      w1: [7, 66],
      e2: [5, 60],
      w2: [9, 59],
      wa: 75,
    }),
    stand2: P({
      h: [0, 70],
      s: [1, 53],
      hd: [2, 45],
      k1: [3, 81],
      f1: [4, 92],
      k2: [-3, 81],
      f2: [-4, 92],
      e1: [5, 62],
      w1: [7, 66],
      e2: [5, 60],
      w2: [9, 59],
      wa: 75,
      bob: 1,
    }),
    emptyGuard: P({
      h: [0, 72],
      s: [1, 56],
      hd: [3, 48],
      face: 1,
      e1: [6, 61],
      w1: [9, 57],
      e2: [5, 60],
      w2: [9, 60],
      noWeapon: true,
    }),
    emptyGuard2: P({
      h: [0, 72],
      s: [1, 56],
      hd: [3, 48],
      face: 1,
      e1: [6, 61],
      w1: [9, 57],
      e2: [5, 60],
      w2: [9, 60],
      noWeapon: true,
      bob: 1,
    }),
    raiseUp: P({
      h: [0, 70],
      s: [1, 53],
      hd: [3, 44],
      face: 1,
      k1: [4, 81],
      f1: [7, 92],
      k2: [-4, 81],
      f2: [-7, 92],
      e1: [6, 46],
      w1: [8, 38],
      e2: [6, 58],
      w2: [9, 58],
      wa: -70,
    }),
    fall: P({
      h: [-4, 86],
      s: [-14, 84],
      hd: [-21, 85],
      face: 2,
      k1: [6, 84],
      f1: [12, 92],
      k2: [4, 88],
      f2: [12, 91],
      e1: [-10, 80],
      w1: [-4, 78],
      e2: [-14, 90],
      w2: [-8, 91],
      sh: "side",
      wa: 10,
    }),
  },
  staff: {
    stand: P({
      h: [0, 70],
      s: [1, 53],
      hd: [2, 45],
      k1: [3, 81],
      f1: [4, 92],
      k2: [-3, 81],
      f2: [-4, 92],
      e1: [5, 61],
      w1: [8, 62],
      e2: [-2, 61],
      w2: [-3, 69],
      wa: -60,
    }),
    stand2: P({
      h: [0, 70],
      s: [1, 53],
      hd: [2, 45],
      k1: [3, 81],
      f1: [4, 92],
      k2: [-3, 81],
      f2: [-4, 92],
      e1: [5, 61],
      w1: [8, 62],
      e2: [-2, 61],
      w2: [-3, 69],
      wa: -60,
      bob: 1,
    }),
    raise: P({
      h: [0, 70],
      s: [1, 53],
      hd: [3, 44],
      face: 1,
      k1: [3, 81],
      f1: [4, 92],
      k2: [-3, 81],
      f2: [-4, 92],
      e1: [5, 46],
      w1: [7, 38],
      e2: [-2, 61],
      w2: [-3, 69],
      wa: -85,
    }),
    bless: P({
      h: [0, 70],
      s: [2, 53],
      hd: [4, 45],
      k1: [3, 81],
      f1: [4, 92],
      k2: [-3, 81],
      f2: [-4, 92],
      e1: [8, 55],
      w1: [14, 54],
      e2: [-2, 61],
      w2: [-3, 69],
      wa: -30,
    }),
    sit: P({
      h: [0, 80],
      s: [1, 63],
      hd: [2, 55],
      k1: [9, 80],
      f1: [11, 92],
      k2: [7, 82],
      f2: [9, 92],
      e1: [6, 70],
      w1: [10, 72],
      e2: [-1, 72],
      w2: [3, 76],
      wa: -70,
    }),
  },
  gun: {
    stand: P({
      h: [0, 70],
      s: [1, 53],
      hd: [2, 45],
      k1: [3, 81],
      f1: [4, 92],
      k2: [-3, 81],
      f2: [-4, 92],
      e1: [5, 60],
      w1: [6, 52],
      e2: [-2, 61],
      w2: [-3, 69],
      wa: -100,
    }),
    aim: P({
      h: [-1, 72],
      s: [1, 55],
      hd: [4, 48],
      ...LEGS.wide,
      e1: [3, 60],
      w1: [8, 56],
      e2: [8, 58],
      w2: [16, 56],
      wa: -4,
    }),
    fire: P({
      h: [-2, 72],
      s: [-1, 55],
      hd: [2, 48],
      face: 1,
      ...LEGS.wide,
      e1: [1, 60],
      w1: [6, 56],
      e2: [6, 58],
      w2: [14, 56],
      wa: -8,
      fire: true,
    }),
    guard: P({
      h: [0, 70],
      s: [1, 53],
      hd: [2, 45],
      k1: [3, 81],
      f1: [4, 92],
      k2: [-3, 81],
      f2: [-4, 92],
      e1: [5, 60],
      w1: [6, 52],
      e2: [-2, 61],
      w2: [-3, 69],
      wa: -100,
    }),
    // marching / running with the gun at the port
    ...RUN({ e1: [6, 60], w1: [9, 55], e2: [7, 58], w2: [11, 53], wa: -55 }),
    kaim: P({
      h: [-2, 80],
      s: [1, 63],
      hd: [4, 56],
      k1: [7, 80],
      f1: [10, 92],
      k2: [-4, 91],
      f2: [-12, 92],
      e1: [3, 68],
      w1: [8, 64],
      e2: [8, 66],
      w2: [16, 64],
      wa: -6,
    }),
    kfire: P({
      h: [-3, 80],
      s: [-1, 63],
      hd: [2, 56],
      face: 1,
      k1: [7, 80],
      f1: [10, 92],
      k2: [-4, 91],
      f2: [-12, 92],
      e1: [1, 68],
      w1: [6, 64],
      e2: [6, 66],
      w2: [14, 64],
      wa: -10,
      fire: true,
    }),
    hit: P({
      h: [-3, 70],
      s: [-8, 55],
      hd: [-10, 48],
      face: 2,
      k1: [4, 80],
      f1: [8, 92],
      k2: [-6, 81],
      f2: [-8, 92],
      e1: [-2, 58],
      w1: [4, 52],
      e2: [-12, 58],
      w2: [-16, 62],
      wa: -120,
    }),
    fall: P({
      h: [-4, 86],
      s: [-14, 84],
      hd: [-21, 85],
      face: 2,
      k1: [6, 84],
      f1: [12, 92],
      k2: [4, 88],
      f2: [12, 91],
      e1: [-10, 80],
      w1: [-4, 78],
      e2: [-14, 90],
      w2: [-8, 91],
      wa: 10,
    }),
  },
};
export const POSES = {
  spear: {
    guard: P({
      h: [-1, 72],
      s: [2, 56],
      hd: [4, 48],
      e1: [5, 63],
      w1: [10, 64],
      e2: [5, 60],
      w2: [9, 58],
      wa: -8,
    }),
    guard2: P({
      h: [-1, 72],
      s: [2, 56],
      hd: [4, 48],
      e1: [5, 63],
      w1: [10, 64],
      e2: [5, 60],
      w2: [9, 58],
      wa: -8,
      bob: 1,
    }),
    ...RUN({ e1: [7, 61], w1: [12, 62], e2: [7, 58], w2: [10, 57], wa: -4 }),
    windup: P({
      h: [-2, 72],
      s: [-3, 56],
      hd: [-1, 48],
      face: 1,
      ...LEGS.wide,
      e1: [-6, 60],
      w1: [-2, 64],
      e2: [6, 57],
      w2: [10, 56],
      wa: -4,
    }),
    thrust: P({
      h: [4, 74],
      s: [10, 58],
      hd: [13, 51],
      face: 1,
      ...LEGS.lunge,
      e1: [15, 60],
      w1: [22, 60],
      e2: [4, 62],
      w2: [1, 66],
      sh: "side",
      wa: 0,
      lf: 44,
      lines: [
        [-34, 2, 59],
        [-28, 6, 61],
        [-40, -4, 57],
      ],
    }),
    stumble: P({
      h: [-2, 71],
      s: [-5, 55],
      hd: [-4, 48],
      face: 2,
      k1: [5, 80],
      f1: [8, 92],
      k2: [-7, 82],
      f2: [-12, 92],
      e1: [1, 62],
      w1: [5, 64],
      e2: [-8, 60],
      w2: [-12, 58],
      wa: -15,
      noShield: true,
    }),
    sweep: P({
      h: [0, 80],
      s: [4, 66],
      hd: [7, 59],
      face: 1,
      k1: [10, 84],
      f1: [16, 92],
      k2: [-8, 88],
      f2: [-18, 92],
      e1: [9, 70],
      w1: [14, 74],
      e2: [-4, 70],
      w2: [-9, 74],
      sh: "side",
      wa: 8,
      lf: 42,
      lines: [
        [-52, 6, 85],
        [-44, 12, 87],
        [-58, -6, 83],
        [-36, 16, 89],
      ],
    }),
    overhead: P({
      h: [0, 66],
      s: [1, 49],
      hd: [3, 42],
      face: 1,
      ...LEGS.tuck,
      e1: [3, 40],
      w1: [6, 33],
      e2: [-5, 52],
      w2: [-9, 56],
      sh: "side",
      wa: 25,
    }),
    strike: P({
      h: [5, 77],
      s: [11, 61],
      hd: [14, 54],
      face: 1,
      k1: [14, 82],
      f1: [18, 92],
      k2: [-4, 88],
      f2: [-13, 92],
      e1: [15, 65],
      w1: [20, 69],
      e2: [0, 64],
      w2: [-5, 68],
      sh: "side",
      wa: 35,
      sm: { c: [10, 60], r: 36, a0: -70, a1: 40, w: 4 },
    }),
    strikeH: P({
      h: [5, 77],
      s: [11, 61],
      hd: [14, 54],
      k1: [14, 82],
      f1: [18, 92],
      k2: [-4, 88],
      f2: [-13, 92],
      e1: [15, 65],
      w1: [20, 69],
      e2: [0, 64],
      w2: [-5, 68],
      sh: "side",
      wa: 35,
    }),
    victory: P({
      h: [0, 70],
      s: [0, 53],
      hd: [1, 45],
      k1: [3, 81],
      f1: [4, 92],
      k2: [-3, 81],
      f2: [-4, 92],
      e1: [5, 61],
      w1: [8, 59],
      e2: [-3, 62],
      w2: [-4, 70],
      wa: -90,
      lf: 30,
      lb: 32,
    }),
    ...COMMON({ hitA: -60, guardA: -10, duckA: -5, blockA: -20 }),
  },
  shotel: {
    guard: P({
      h: [0, 72],
      s: [1, 56],
      hd: [3, 48],
      e1: [6, 61],
      w1: [8, 55],
      e2: [5, 60],
      w2: [9, 61],
      wa: -62,
    }),
    guard2: P({
      h: [0, 72],
      s: [1, 56],
      hd: [3, 48],
      e1: [6, 61],
      w1: [8, 55],
      e2: [5, 60],
      w2: [9, 61],
      wa: -62,
      bob: 1,
    }),
    ...RUN({ e1: [6, 58], w1: [8, 52], e2: [7, 58], w2: [10, 58], wa: -72 }),
    raise: P({
      h: [-1, 71],
      s: [-3, 55],
      hd: [-1, 47],
      face: 1,
      ...LEGS.wide,
      e1: [-4, 45],
      w1: [-6, 38],
      e2: [6, 58],
      w2: [10, 58],
      wa: -150,
    }),
    slash: P({
      h: [3, 74],
      s: [8, 58],
      hd: [11, 51],
      face: 1,
      ...LEGS.lunge,
      e1: [12, 64],
      w1: [15, 70],
      e2: [2, 62],
      w2: [-2, 64],
      sh: "side",
      wa: 70,
      sm: { c: [6, 58], r: 34, a0: -120, a1: 55, w: 5 },
    }),
    slashLow: P({
      h: [2, 77],
      s: [7, 62],
      hd: [10, 55],
      face: 1,
      ...LEGS.lunge,
      e1: [12, 69],
      w1: [18, 72],
      e2: [2, 66],
      w2: [-2, 68],
      sh: "side",
      wa: 10,
      sm: { c: [4, 64], r: 30, a0: -50, a1: 35, w: 4 },
    }),
    hook: P({
      h: [3, 72],
      s: [9, 57],
      hd: [12, 50],
      ...LEGS.lunge,
      e1: [15, 58],
      w1: [23, 57],
      e2: [3, 61],
      w2: [0, 64],
      sh: "side",
      wa: -30,
    }),
    yank: P({
      h: [-3, 72],
      s: [-6, 56],
      hd: [-4, 48],
      face: 1,
      ...LEGS.wide,
      e1: [-4, 61],
      w1: [-2, 61],
      e2: [4, 60],
      w2: [7, 60],
      wa: -12,
    }),
    low: P({
      h: [-1, 78],
      s: [3, 63],
      hd: [6, 56],
      face: 1,
      k1: [8, 84],
      f1: [13, 92],
      k2: [-8, 86],
      f2: [-15, 92],
      e1: [-4, 70],
      w1: [-9, 75],
      e2: [6, 66],
      w2: [9, 64],
      wa: 150,
    }),
    upper: P({
      h: [3, 75],
      s: [8, 59],
      hd: [11, 52],
      face: 1,
      ...LEGS.lunge,
      e1: [13, 52],
      w1: [17, 45],
      e2: [0, 64],
      w2: [-4, 68],
      sh: "side",
      wa: -40,
      sm: { c: [6, 62], r: 30, a0: 70, a1: -60, w: 4 },
    }),
    upperH: P({
      h: [3, 75],
      s: [8, 59],
      hd: [11, 52],
      ...LEGS.lunge,
      e1: [13, 52],
      w1: [17, 45],
      e2: [0, 64],
      w2: [-4, 68],
      sh: "side",
      wa: -40,
    }),
    upperB: P({
      h: [3, 75],
      s: [8, 59],
      hd: [11, 52],
      face: 2,
      ...LEGS.lunge,
      e1: [13, 54],
      w1: [17, 48],
      e2: [0, 64],
      w2: [-4, 68],
      sh: "side",
      wa: -40,
      broken: true,
    }),
    kneel: P({
      h: [-1, 80],
      s: [2, 65],
      hd: [5, 60],
      face: 2,
      k1: [7, 82],
      f1: [10, 92],
      k2: [-3, 91],
      f2: [-11, 92],
      e1: [5, 73],
      w1: [8, 81],
      e2: [0, 72],
      w2: [-2, 80],
      sh: "side",
      wa: 80,
      broken: true,
    }),
    ...COMMON({ hitA: -100, guardA: -60, duckA: -40, blockA: -80 }),
  },
};

for (const w of Object.keys(EXTRA)) POSES[w] = { ...(POSES[w] || {}), ...EXTRA[w] };
// after the final cross: Duula's spear is snapped, the commander's shotel is gone
for (const n of ["strike", "strikeH"])
  POSES.spear[n + "B"] = { ...POSES.spear[n], broken: true, sm: null, lines: null };
for (const n of ["upper", "upperH"])
  POSES.shotel[n + "E"] = { ...POSES.shotel[n], noWeapon: true, sm: null, lines: null };
// the sword uses the shotel's moves; after the musket ball the imam's sword is gone
POSES.sword = { ...POSES.shotel };
for (const n of ["kneel", "fall", "hit", "stand", "stand2"])
  POSES.sword[n + "E"] = { ...POSES.shotel[n], noWeapon: true, broken: false };

// —— Atlases (one per costume; each fighter instance gets its own texture offsets) ——
function atlas(table, k) {
  const names = Object.keys(table),
    n = names.length;
  const Pa = new PX(FW * n, FH),
    Ea = new PX(FW * n, FH),
    meta = {};
  names.forEach((name, i) => {
    const p1 = new PX(FW, FH),
      e1 = new PX(FW, FH);
    meta[name] = fighter(p1, e1, table[name], k);
    p1.outline(0.3, [18, 10, 12]);
    for (let y = 0; y < FH; y++)
      for (let x = 0; x < FW; x++) {
        const c = p1.get(x, y);
        if (c) Pa.set(i * FW + x, y, c);
        const e = e1.get(x, y);
        if (e) Ea.set(i * FW + x, y, e);
      }
  });
  const tex = texOf(Pa.done()),
    em = texOf(Ea.done());
  for (const t of [tex, em]) t.repeat.set(1 / n, 1);
  return { tex, em, names, n, meta, canvas: Pa.c };
}
const _atl = {};
function getAtlas(kind, noShield) {
  const key = kind + (noShield ? ":ns" : "");
  return (_atl[key] ||= atlas(POSES[KIT[kind].weapon], {
    ...KIT[kind],
    shield: !noShield && KIT[kind].shield,
  }));
}
export const poseMeta = (kind) => getAtlas(kind).meta;
export function makeFighter(kind, o = {}) {
  const A = getAtlas(kind, o.noShield);
  const tex = A.tex.clone(),
    em = A.em.clone();
  tex.needsUpdate = em.needsUpdate = true;
  const mesh = billboard(tex, FW * SPX, FH * SPX, { em, emCol: "#ffffff", emI: 1.6 });
  const root = new THREE.Group();
  root.add(mesh);
  const sh = blob(0.5, 0.55);
  sh.position.y = 0.015;
  root.add(sh);
  return {
    kind,
    root,
    mesh,
    shadow: sh,
    names: A.names,
    canvas: A.canvas,
    has: (name) => A.names.includes(name),
    set(name, x, z, air, flip, cam) {
      const i = A.names.indexOf(name);
      if (i < 0) throw new Error(kind + " pose " + name);
      tex.offset.x = em.offset.x = i / A.n;
      root.position.set(x, 0, z);
      mesh.position.y = air - (FH - G - 1) * SPX;
      mesh.scale.x = flip ? -1 : 1;
      root.rotation.y = Math.atan2(cam.position.x - x, cam.position.z - z);
      sh.scale.setScalar(Math.max(0.35, 1 - air * 0.5));
      sh.material.opacity = 0.55 * Math.max(0.3, 1 - air * 0.6);
    },
  };
}
// sprite pixel → world (ignores the billboard's yaw; fine for effects that sit on the fight line)
export function spriteToWorld(px, py, x, air, flip, z = 0) {
  return new THREE.Vector3(x + px * SPX * (flip ? -1 : 1), (G + 1 - py) * SPX + air, z);
}

// —— loose props for the duel: the spear's broken head, the flung shotel ——
export function spearHeadTex() {
  const Pp = new PX(40, 8);
  for (let x = 2; x < 26; x++) Pp.set(x, 4, C.wood(0.6, 0, 0));
  for (let x = 26; x < 38; x++) {
    const w = x < 31 ? (x - 26) * 0.5 : (38 - x) * 0.35;
    for (let y = -w; y <= w; y++) Pp.set(x, 4 + y, C.iron(y < 0 ? 0.9 : 0.55, 0, 0));
  }
  Pp.outline(0.3, [18, 10, 12]);
  return texOf(Pp.done());
}
export function shotelTex() {
  const Pp = new PX(36, 40);
  shotel({ set: (x, y, c) => Pp.set(x - CX + 14, y - 36, c), rect: () => {} }, null, [0, 70], -70);
  Pp.outline(0.3, [18, 10, 12]);
  return texOf(Pp.done());
}
export function shieldTex(kind = "duula") {
  const Pp = new PX(24, 24),
    k = KIT[kind];
  Pp.ellipse(12, 12, 9, 9, (x, y, dx, dy) => {
    const rr = dx * dx + dy * dy;
    if (rr > 0.75) return k.shieldCol(0.25 - dy * 0.1, x, y);
    return k.shieldCol(0.62 - dx * 0.25 - dy * 0.2 + ((x * 3 + y * 5) % 7 === 0 ? -0.12 : 0), x, y);
  });
  Pp.ellipse(11.7, 11.7, 2.6, 2.6, (x, y, dx, dy) => (k.boss || C.gold)(0.85 - dy * 0.3, x, y));
  Pp.outline(0.3, [18, 10, 12]);
  return texOf(Pp.done());
}
export function swordTex() {
  const Pp = new PX(40, 12);
  sword({ set: (x, y, c) => Pp.set(x - CX + 6, y - 64, c), rect: () => {} }, null, [0, 70], 0);
  Pp.outline(0.3, [18, 10, 12]);
  return texOf(Pp.done());
}
