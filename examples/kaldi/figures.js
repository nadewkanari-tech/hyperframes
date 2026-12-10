// Figures: Kaldi the goatherd, his goats, the abbot and the monks. Flat key-lined shapes, ukiyo-e style.
// Local units: soles at (0,0), height about 100 units, facing left (−x). s = height in pixels. Poses step at 8 fps (the caller quantises t).
import { clamp, lerp, TAU } from "/core/lib.js";
import { PAL, smooth, poly } from "./print.js";

const INK = PAL.sumi;
export function shape(x, pts, fill, lw, closed = true, sm = true) {
  x.beginPath();
  if (sm) smooth(x, pts, closed);
  else poly(x, pts);
  if (fill) {
    x.fillStyle = fill;
    x.fill();
  }
  if (lw) {
    x.lineWidth = lw;
    x.strokeStyle = INK;
    x.stroke();
  }
}
export function limbPoly(pts, ws) {
  const L = [],
    R = [];
  for (let i = 0; i < pts.length; i++) {
    const a = pts[Math.max(0, i - 1)],
      b = pts[Math.min(pts.length - 1, i + 1)];
    let dx = b[0] - a[0],
      dy = b[1] - a[1];
    const d = Math.hypot(dx, dy) || 1;
    dx /= d;
    dy /= d;
    L.push([pts[i][0] - (dy * ws[i]) / 2, pts[i][1] + (dx * ws[i]) / 2]);
    R.push([pts[i][0] + (dy * ws[i]) / 2, pts[i][1] - (dx * ws[i]) / 2]);
  }
  return L.concat(R.reverse());
}
const add = (p, v, k = 1) => [p[0] + v[0] * k, p[1] + v[1] * k];
const lp = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
const dir = (a) => [-Math.sin(a), Math.cos(a)]; // a = 0 points down, + swings forward (toward −x)

// —— Poses: lean l; legs [thigh, knee bend]; arms [shoulder, elbow bend]; lift raises the whole body ——
export const POSE = {
  stand: { l: 0.02, hn: [0.06, 0.04], hf: [-0.08, 0.02], an: [0.35, 0.5], af: [-0.12, 0.2] },
  staff: {
    l: 0.02,
    hn: [0.06, 0.04],
    hf: [-0.08, 0.02],
    an: [0.55, 0.9],
    af: [-0.12, 0.2],
    staff: 1,
  },
  wonder: {
    l: -0.12,
    hn: [0.18, 0.05],
    hf: [-0.2, 0.05],
    an: [2.75, -0.25],
    af: [2.35, -0.15],
    eye: "wide",
  },
  eat: {
    l: -0.04,
    hn: [0.05, 0.03],
    hf: [-0.1, 0.03],
    an: [1.25, 2.15],
    af: [0.55, 0.6],
    head: -0.12,
    eye: "shut",
  },
  chew: {
    l: -0.02,
    hn: [0.05, 0.03],
    hf: [-0.1, 0.03],
    an: [0.6, 1.1],
    af: [0.55, 0.6],
    head: 0.06,
    eye: "wide",
  },
  crouch: { l: 0.32, hn: [0.9, 1.5], hf: [0.6, 1.4], an: [0.9, 0.6], af: [0.5, 0.4], eye: "wide" },
  jump: {
    l: -0.18,
    hn: [1.45, 2.3],
    hf: [0.85, 2.0],
    an: [2.95, -0.2],
    af: [2.55, 0.1],
    lift: 26,
    eye: "wide",
    fly: 1,
    grin: 1,
  },
  danceA: {
    l: -0.1,
    hn: [1.35, 1.7],
    hf: [-0.06, 0.05],
    an: [2.5, 0.7],
    af: [1.3, 1.2],
    eye: "wide",
    grin: 1,
    head: -0.1,
  },
  danceB: {
    l: 0.12,
    hn: [-0.1, 0.05],
    hf: [1.2, 1.6],
    an: [1.4, 1.3],
    af: [2.7, 0.4],
    eye: "wide",
    grin: 1,
    head: 0.08,
  },
  danceC: {
    l: 0,
    hn: [0.35, 0.6],
    hf: [-0.4, 0.5],
    an: [2.9, -0.1],
    af: [2.9, -0.1],
    lift: 9,
    eye: "wide",
    grin: 1,
    fly: 0.5,
  },
  kneel: { l: 0.1, hn: [1.45, 1.5], hf: [-0.05, 1.62], an: [0.95, 0.9], af: [0.6, 0.8], kneel: 1 },
  look: {
    l: -0.08,
    hn: [1.45, 1.5],
    hf: [-0.05, 1.62],
    an: [0.5, 0.4],
    af: [0.4, 0.3],
    head: -0.22,
    eye: "wide",
    kneel: 1,
  },
};
export function walkPose(ph, lean = 0.04) {
  const g = (p) => {
    const sw = Math.sin(p),
      up = Math.max(0, Math.cos(p));
    return [0.42 * sw, 0.06 + up * 0.8];
  };
  return {
    l: lean,
    hn: g(ph),
    hf: g(ph + Math.PI),
    an: [-0.3 * Math.sin(ph) + 0.1, 0.35],
    af: [0.3 * Math.sin(ph) + 0.1, 0.35],
    bob: -Math.abs(Math.sin(ph)) * 1.2,
  };
}
export function blend(a, b, t) {
  const o = { ...(t < 0.5 ? a : b) };
  for (const k of ["l", "head", "lift", "fly"]) o[k] = lerp(a[k] || 0, b[k] || 0, t);
  for (const k of ["hn", "hf", "an", "af"])
    o[k] = [lerp(a[k][0], b[k][0], t), lerp(a[k][1], b[k][1], t)];
  return o;
}

// Joints from a pose (hip at the origin, then dropped onto the ground)
function joints(P) {
  const hip = [0, 0],
    up = dir(Math.PI + P.l),
    neck = add(hip, up, 33);
  const leg = ([a, k]) => {
    const kn = add(hip, dir(a), 22);
    return [kn, add(kn, dir(a - k), 22)];
  };
  const [kN, aN] = leg(P.hn),
    [kF, aF] = leg(P.hf);
  const sh = add(neck, up, -3);
  const arm = ([b, e]) => {
    const el = add(sh, dir(b + P.l), 15);
    return [el, add(el, dir(b + P.l + e), 14)];
  };
  const [eN, hN] = arm(P.an),
    [eF, hF] = arm(P.af);
  let low = Math.max(aN[1] + 1.6, aF[1] + 1.6);
  if (P.kneel) low = Math.max(low, kN[1] + 3, kF[1] + 3);
  const dy = -low - (P.lift || 0) + (P.bob || 0),
    sh2 = (p) => [p[0], p[1] + dy];
  return {
    hip: sh2(hip),
    neck: sh2(neck),
    sh: sh2(sh),
    kN: sh2(kN),
    aN: sh2(aN),
    kF: sh2(kF),
    aF: sh2(aF),
    eN: sh2(eN),
    hN: sh2(hN),
    eF: sh2(eF),
    hF: sh2(hF),
    up,
    f: [up[1], -up[0]],
  };
}
function foot(x, a, k, fill, lw) {
  shape(
    x,
    [
      [a[0] + 1.6, a[1] - 2],
      [a[0] - 5.2, a[1] - 0.4],
      [a[0] - 5.6, a[1] + 1.2],
      [a[0] + 2.2, a[1] + 1.2],
    ],
    fill,
    lw * 0.7,
    true,
    false,
  );
}
function hand(x, p, fill, lw, r = 2.3) {
  x.fillStyle = fill;
  x.beginPath();
  x.arc(p[0], p[1], r, 0, TAU);
  x.fill();
  x.lineWidth = lw * 0.55;
  x.strokeStyle = INK;
  x.stroke();
}

// —— Kaldi: a young goatherd: short curly hair, a white cotton gabi with an indigo border, bare legs, a herding staff ——
export function kaldi(x, px, py, s, o = {}) {
  const u = s / 100,
    lw = clamp(s / 60, 1.1, 3.0) / u,
    P = o.pose || POSE.stand,
    J = joints(P);
  const SK = PAL.skinB,
    SKD = PAL.skinD,
    CL = PAL.cloth;
  x.save();
  x.translate(px, py);
  x.scale(u * (o.flip ? -1 : 1), u);
  x.lineJoin = "round";
  x.lineCap = "round";
  const { hip, neck, f, up } = J;
  // basket on the back (behind everything)
  if (o.basket) basket(x, add(lp(neck, hip, 0.45), f, -13), lw, o.basket);
  shape(x, limbPoly([J.eF, J.hF], [4.4, 3.3]), SKD, lw, true, false);
  hand(x, J.hF, SKD, lw);
  shape(x, limbPoly([J.sh, J.eF], [8, 6.2]), "#d9cdae", lw, true, false);
  shape(x, limbPoly([add(neck, up, -2), add(neck, up, 4)], [6, 5.4]), SK, lw * 0.7, true, false);
  shape(x, limbPoly([hip, J.kF, J.aF], [7, 5.4, 3.6]), SKD, lw, true, false);
  foot(x, J.aF, 0, SKD, lw);
  shape(x, limbPoly([hip, J.kN, J.aN], [7, 5.4, 3.6]), SK, lw, true, false);
  foot(x, J.aN, 0, SK, lw);
  // gabi: wrapped body cloth to above the knee; the hem follows the thighs, lifts when he jumps
  const fly = P.fly || 0;
  const hemF = add(add(lp(hip, J.kN, 0.72), f, 6), [0, -fly * 6]),
    hemB = add(add(lp(hip, J.kF, 0.72), f, -7), [fly * 4, -fly * 10]);
  const body = [
    add(neck, f, 4.5),
    add(add(neck, f, 7.5), up, -9),
    add(hip, f, 8),
    hemF,
    lp(hemF, hemB, 0.5),
    hemB,
    add(hip, f, -8.5),
    add(add(neck, f, -7.5), up, -8),
    add(neck, f, -4),
  ];
  shape(x, body, CL, lw);
  // indigo border (tibeb) along the hem + the end of the cloth thrown over the shoulder
  x.strokeStyle = PAL.ai;
  x.lineWidth = 2.6;
  x.beginPath();
  smooth(x, [add(hemF, up, 2.2), add(lp(hemF, hemB, 0.5), up, 2.6), add(hemB, up, 2.2)]);
  x.stroke();
  x.strokeStyle = PAL.ochre;
  x.lineWidth = 0.9;
  x.beginPath();
  smooth(x, [add(hemF, up, 4.4), add(lp(hemF, hemB, 0.5), up, 4.8), add(hemB, up, 4.4)]);
  x.stroke();
  const flap = [
    add(neck, f, 2),
    add(add(neck, f, -8), up, -2),
    add(add(lp(neck, hip, 0.55), f, -10), [fly * 5, -fly * 4]),
    add(lp(neck, hip, 0.5), f, -4),
  ];
  shape(x, flap, CL, lw * 0.8);
  x.strokeStyle = PAL.ai;
  x.lineWidth = 2.2;
  x.beginPath();
  smooth(x, [flap[2], flap[3]]);
  x.stroke();
  x.strokeStyle = INK;
  x.lineWidth = lw * 0.5;
  x.beginPath();
  smooth(x, [add(neck, f, 3), add(lp(neck, hip, 0.5), f, 2.5), add(hip, f, 4)]);
  x.stroke();
  // basket strap across the chest
  if (o.basket) {
    x.strokeStyle = PAL.woodD;
    x.lineWidth = 2.2;
    x.beginPath();
    x.moveTo(...add(neck, f, 5));
    x.lineTo(...add(add(hip, f, 4), up, 10));
    x.stroke();
  }
  head(x, neck, up, f, lw, P, "kaldi");
  shape(x, limbPoly([J.eN, J.hN], [4.6, 3.4]), SK, lw, true, false);
  hand(x, J.hN, SK, lw);
  shape(x, limbPoly([add(J.sh, up, 1.5), J.eN], [8.4, 6.4]), CL, lw, true, false);
  if (o.cherry) {
    x.fillStyle = PAL.beni;
    x.beginPath();
    x.arc(J.hN[0] - 1.5, J.hN[1] - 2.5, 2.3, 0, TAU);
    x.fill();
    x.lineWidth = lw * 0.45;
    x.strokeStyle = INK;
    x.stroke();
  }
  if (P.staff || o.staff) staffAt(x, J.hN, o.staffA ?? -0.12, lw);
  x.restore();
}
function staffAt(x, h, a, lw) {
  x.save();
  x.translate(h[0], h[1]);
  x.rotate(a);
  shape(
    x,
    [
      [-1.1, -30],
      [1.1, -30],
      [1.3, 48],
      [-1.3, 48],
    ],
    PAL.woodL,
    lw * 0.8,
    true,
    false,
  );
  x.lineWidth = lw * 0.8;
  x.strokeStyle = INK;
  x.beginPath();
  x.moveTo(0, -30);
  x.quadraticCurveTo(-1, -36, -5, -35);
  x.stroke();
  x.restore();
}
function basket(x, c, lw, full) {
  const [cx, cy] = c,
    w = 12,
    h = 17;
  if (full) {
    x.fillStyle = PAL.beni;
    for (let i = 0; i < 7; i++) {
      x.beginPath();
      x.arc(cx - 8 + i * 2.7, cy - h / 2 - 1.5 - (i % 2) * 1.6, 2.1, 0, TAU);
      x.fill();
      x.lineWidth = lw * 0.35;
      x.strokeStyle = INK;
      x.stroke();
    }
  }
  shape(
    x,
    [
      [cx - w, cy - h / 2],
      [cx + w, cy - h / 2],
      [cx + w * 0.75, cy + h / 2],
      [cx - w * 0.75, cy + h / 2],
    ],
    PAL.straw,
    lw,
    true,
    false,
  );
  x.strokeStyle = "#7a5a2a";
  x.lineWidth = lw * 0.35;
  for (let k = 1; k < 4; k++) {
    const y = cy - h / 2 + (k * h) / 4;
    x.beginPath();
    x.moveTo(cx - w + k * 0.6, y);
    x.lineTo(cx + w - k * 0.6, y);
    x.stroke();
  }
  for (let k = -3; k <= 3; k++) {
    x.beginPath();
    x.moveTo(cx + k * 3.2, cy - h / 2);
    x.lineTo(cx + k * 2.4, cy + h / 2);
    x.stroke();
  }
}
// Head in profile (facing −x): back of the skull, brow, nose, lips, chin. who: kaldi | abbot | monk
function head(x, neck, up, f, lw, P, who, o = {}) {
  x.save();
  x.translate(neck[0], neck[1]);
  x.rotate(Math.atan2(up[0], -up[1]) + (P.head || 0));
  const SK = PAL.skinB;
  // face profile
  const fc = [
    [4.6, -8],
    [5.6, -14],
    [3, -19.5],
    [-2.5, -21],
    [-6.6, -17.6],
    [-6.8, -14.5],
    [-8.6, -11.8],
    [-6.8, -10.6],
    [-7.2, -9],
    [-6.3, -7.8],
    [-6.6, -6.6],
    [-5, -4.6],
    [-1.5, -4],
    [3, -5],
  ];
  shape(x, fc, SK, lw * 0.75, true, true);
  if (who === "kaldi") {
    // tight curls: a dark cap with a scalloped edge
    const hair = [
      [-5.8, -16.8],
      [-4.8, -20.4],
      [-1, -22.6],
      [3.6, -21.8],
      [6.4, -18],
      [6.6, -12.6],
      [4.8, -9.4],
      [2.6, -11.6],
      [1.4, -14.6],
      [-2.6, -16],
      [-4.6, -15.4],
    ];
    shape(x, hair, INK, 0);
    x.fillStyle = INK;
    for (let i = 0; i < 9; i++) {
      const a = -2.6 + i * 0.42;
      x.beginPath();
      x.arc(0.4 + Math.cos(a) * 7.2, -15 + Math.sin(a) * 7.2, 1.7, 0, TAU);
      x.fill();
    }
  } else if (who === "abbot") {
    shape(
      x,
      [
        [-6.2, -16],
        [-5.2, -22],
        [0, -25.5],
        [5.4, -23.6],
        [7.6, -18],
        [6.4, -13.6],
        [-1, -14.8],
      ],
      PAL.cloth,
      lw * 0.7,
    ); // white headcloth
    x.strokeStyle = INK;
    x.lineWidth = lw * 0.35;
    x.beginPath();
    x.moveTo(-5, -19.5);
    x.quadraticCurveTo(1, -21.5, 7, -16.5);
    x.moveTo(-3.4, -22.4);
    x.quadraticCurveTo(2, -24, 5.6, -21);
    x.stroke();
    shape(
      x,
      [
        [-6.4, -9.8],
        [-6.8, -5.6],
        [-5, -1],
        [-1.5, 2.4],
        [1.6, -1],
        [1.8, -6],
        [-1.5, -7.6],
        [-4.4, -8.8],
      ],
      "#ddd6c6",
      lw * 0.6,
    ); // white beard
  } else {
    shape(
      x,
      [
        [-6.2, -16.5],
        [-4.8, -21.8],
        [0, -24.2],
        [5, -22.6],
        [6.8, -17.6],
        [-1, -16.4],
      ],
      o.cap || PAL.robe,
      lw * 0.7,
    ); // round cap (qob)
    shape(
      x,
      [
        [-6.4, -9.8],
        [-6.4, -6],
        [-4.8, -3.2],
        [-1.8, -2.6],
        [0.6, -5.6],
        [-2.5, -8.4],
      ],
      INK,
      0,
    ); // dark beard
  }
  x.strokeStyle = INK;
  x.fillStyle = INK;
  x.lineWidth = lw * 0.45;
  if (P.eye === "wide") {
    x.beginPath();
    x.arc(-3.6, -14.2, 1.25, 0, TAU);
    x.stroke();
    x.beginPath();
    x.arc(-4, -14.1, 0.55, 0, TAU);
    x.fill();
  } else if (P.eye === "shut") {
    x.beginPath();
    x.moveTo(-5, -14);
    x.quadraticCurveTo(-3.6, -13, -2.2, -14);
    x.stroke();
  } else {
    x.beginPath();
    x.moveTo(-5.2, -14.4);
    x.lineTo(-2.4, -14.6);
    x.stroke();
  }
  x.beginPath();
  x.moveTo(-5.4, -16.6);
  x.quadraticCurveTo(-3.8, -17.4, -2, -16.7);
  x.stroke(); // brow
  if (who === "kaldi") {
    if (P.grin) {
      x.beginPath();
      x.moveTo(-6.6, -8.4);
      x.quadraticCurveTo(-4.4, -6.6, -2.6, -8.4);
      x.stroke();
    } else {
      x.beginPath();
      x.moveTo(-6.4, -8);
      x.lineTo(-4.4, -8.2);
      x.stroke();
    }
  }
  x.beginPath();
  x.moveTo(2, -14);
  x.quadraticCurveTo(0.6, -12.4, 1.8, -10.8);
  x.stroke(); // ear
  x.restore();
}

// —— Abbot and monks: long robes to the ankle, a shawl, cap or headcloth; hand cross; candles; cups ——
export function cleric(x, px, py, s, o = {}) {
  const u = s / 100,
    lw = clamp(s / 60, 1.1, 3.0) / u,
    who = o.who || "monk";
  const P = o.pose || POSE.stand,
    sit = o.sit,
    J = joints(sit ? { ...P, hn: [1.5, 2.9], hf: [1.4, 2.9] } : P);
  const ROBE = o.robe || (who === "abbot" ? PAL.robe : PAL.cloth);
  x.save();
  x.translate(px, py);
  x.scale(u * (o.flip ? -1 : 1), u);
  x.lineJoin = "round";
  x.lineCap = "round";
  let { hip, neck, f, up } = J;
  if (sit) {
    const dy = -14 - hip[1];
    [hip, neck] = [
      [hip[0], hip[1] + dy],
      [neck[0], neck[1] + dy],
    ];
    for (const k of ["sh", "eN", "hN", "eF", "hF"]) J[k] = [J[k][0], J[k][1] + dy];
  }
  shape(x, limbPoly([J.sh, J.eF, J.hF], [9, 8.4, 7.4]), ROBE, lw, true, false);
  hand(x, J.hF, PAL.skinD, lw);
  if (o.candleF) candle(x, J.hF, lw, o.flame ?? 0);
  if (sit) {
    shape(
      x,
      [
        add(hip, f, -11),
        [hip[0] - f[0] * 13, 0],
        [hip[0] + f[0] * 25, 0],
        add(add(hip, f, 26), [0, -8]),
        add(add(hip, f, 9), [0, -9]),
      ],
      ROBE,
      lw,
    );
    x.strokeStyle = INK;
    x.lineWidth = lw * 0.45;
    x.beginPath();
    smooth(x, [
      add(add(hip, f, 2), [0, -3]),
      add(add(hip, f, 14), [0, -2]),
      [hip[0] + f[0] * 22, -1],
    ]);
    x.stroke();
    foot(x, [hip[0] + f[0] * 16, -0.5], 0, PAL.skinB, lw);
  } else {
    foot(x, [J.aF[0] - 1, -1.2], 0, PAL.skinD, lw);
    foot(x, [J.aN[0] - 2, -1.2], 0, PAL.skinB, lw);
    const hemF = [Math.min(J.aN[0], J.aF[0]) - 6, -3],
      hemB = [Math.max(J.aN[0], J.aF[0]) + 9, -3];
    shape(
      x,
      [
        add(neck, f, 5),
        add(add(neck, f, 8), up, -9),
        add(hip, f, 9),
        hemF,
        lp(hemF, hemB, 0.5).map((v, i) => (i ? v + 1.5 : v)),
        hemB,
        add(hip, f, -10),
        add(add(neck, f, -8), up, -8),
        add(neck, f, -4),
      ],
      ROBE,
      lw,
    );
    x.strokeStyle = INK;
    x.lineWidth = lw * 0.45;
    x.beginPath();
    smooth(x, [
      add(hip, f, 2),
      lp(add(hip, f, 2), hemF, 0.5).map((v, i) => (i ? v : v + 3)),
      [hemF[0] + 7, -3.5],
    ]);
    x.stroke();
  }
  // shawl (netela) over the shoulders, its end hanging down the front
  shape(
    x,
    [
      add(neck, f, 5.5),
      add(add(neck, f, -8.5), up, -1),
      add(add(lp(neck, hip, 0.6), f, -10), [0, 0]),
      add(add(lp(neck, hip, 0.75), f, 7), [0, 0]),
    ],
    o.shawl || PAL.cloth,
    lw * 0.8,
  );
  x.strokeStyle = who === "abbot" ? PAL.ai : PAL.ochre;
  x.lineWidth = 1.6;
  x.beginPath();
  smooth(x, [
    add(add(lp(neck, hip, 0.6), f, -9), up, 2),
    add(add(lp(neck, hip, 0.72), f, 6), up, 2),
  ]);
  x.stroke();
  head(x, neck, up, f, lw, P, who, o);
  shape(x, limbPoly([J.sh, J.eN, J.hN], [9.4, 8.8, 7.6]), ROBE, lw, true, false);
  hand(x, J.hN, PAL.skinB, lw);
  if (o.cross) handCross(x, J.hN, lw);
  if (o.cup) cup(x, J.hN, lw);
  if (o.candleN) candle(x, J.hN, lw, o.flame ?? 0);
  if (o.handful) {
    x.fillStyle = PAL.beni;
    [
      [-2.5, -2.5],
      [0.5, -3.4],
      [-1, -0.6],
    ].forEach(([a, b]) => {
      x.beginPath();
      x.arc(J.hN[0] + a, J.hN[1] + b, 1.9, 0, TAU);
      x.fill();
      x.lineWidth = lw * 0.35;
      x.strokeStyle = INK;
      x.stroke();
    });
  }
  if (o.mequamia) {
    const [hx, hy] = J.hF;
    shape(
      x,
      [
        [hx - 1, hy - 22],
        [hx + 1, hy - 22],
        [hx + 1.2, 0],
        [hx - 1.2, 0],
      ],
      PAL.woodD,
      lw * 0.7,
      true,
      false,
    );
    shape(
      x,
      [
        [hx - 7, hy - 25],
        [hx + 7, hy - 25],
        [hx + 7, hy - 21.5],
        [hx - 7, hy - 21.5],
      ],
      PAL.woodD,
      lw * 0.6,
      true,
      false,
    );
  }
  x.restore();
  return J;
}
function handCross(x, h, lw) {
  x.save();
  x.translate(h[0], h[1] - 2);
  x.fillStyle = PAL.ochreL;
  x.strokeStyle = INK;
  x.lineWidth = lw * 0.35;
  x.beginPath();
  x.rect(-0.7, -2, 1.4, 6);
  x.fill();
  x.stroke();
  x.translate(0, -7);
  x.beginPath();
  x.rect(-0.8, -4, 1.6, 8);
  x.rect(-4, -0.8, 8, 1.6);
  x.fill();
  x.stroke();
  [
    [0, -4.6],
    [0, 4.6],
    [-4.6, 0],
    [4.6, 0],
  ].forEach(([a, b]) => {
    x.beginPath();
    x.arc(a, b, 1.3, 0, TAU);
    x.fill();
    x.stroke();
  });
  x.restore();
}
function cup(x, h, lw) {
  shape(
    x,
    [
      [h[0] - 4, h[1] - 6],
      [h[0] + 2.6, h[1] - 6],
      [h[0] + 1.8, h[1] - 1],
      [h[0] - 3.2, h[1] - 1],
    ],
    PAL.cloth,
    lw * 0.5,
    true,
    false,
  );
  x.fillStyle = PAL.woodD;
  x.fillRect(h[0] - 3.6, h[1] - 6, 5.8, 1.1);
}
function candle(x, h, lw, fl) {
  shape(
    x,
    [
      [h[0] - 1, h[1] - 18],
      [h[0] + 1, h[1] - 18],
      [h[0] + 1, h[1] + 2],
      [h[0] - 1, h[1] + 2],
    ],
    PAL.ochreL,
    lw * 0.4,
    true,
    false,
  );
  const k = Math.sin(fl * 11) * 0.8;
  shape(
    x,
    [
      [h[0], h[1] - 25 + k],
      [h[0] + 1.8, h[1] - 20.5],
      [h[0], h[1] - 18.4],
      [h[0] - 1.8, h[1] - 20.5],
    ],
    PAL.ochre,
    lw * 0.35,
  );
}

// —— Goat (side view, facing −x): s = body length in px. Segment angles are absolute (0 = down, + = forward) ——
// p: body pitch about the hind hip (+ = front up); hd: head turn (+ = down toward the grass); lift: off the ground
const GP = {
  stand: {
    p: 0,
    hd: 0,
    fl: [
      [0.05, 0.02],
      [-0.06, -0.02],
    ],
    hl: [
      [-0.18, 0.06],
      [0.08, -0.04],
    ],
    lift: 0,
  },
  graze: {
    p: 0.04,
    hd: 1.55,
    fl: [
      [0.12, 0.04],
      [-0.04, 0],
    ],
    hl: [
      [-0.16, 0.06],
      [0.06, -0.04],
    ],
    lift: 0,
  },
  rear: {
    p: -0.85,
    hd: -0.35,
    fl: [
      [1.35, 0.35],
      [1.05, -0.05],
    ],
    hl: [
      [0.28, 0.02],
      [0.06, -0.1],
    ],
    lift: 0,
  },
  rear2: {
    p: -1.02,
    hd: -0.6,
    fl: [
      [1.7, 0.7],
      [1.3, 0.25],
    ],
    hl: [
      [0.32, 0.06],
      [0.1, -0.06],
    ],
    lift: 0,
  },
  leap: {
    p: -0.18,
    hd: -0.2,
    fl: [
      [1.05, 1.25],
      [0.85, 1.05],
    ],
    hl: [
      [-1.0, -1.25],
      [-0.8, -1.1],
    ],
    lift: 15,
  },
  hop: {
    p: -0.06,
    hd: 0.3,
    fl: [
      [0.7, -0.5],
      [0.5, -0.6],
    ],
    hl: [
      [0.6, -0.55],
      [0.35, -0.7],
    ],
    lift: 8,
  },
  butt: {
    p: 0.14,
    hd: 1.0,
    fl: [
      [0.55, 0.45],
      [0.35, 0.35],
    ],
    hl: [
      [-0.45, -0.25],
      [-0.55, -0.35],
    ],
    lift: 0,
  },
};
export const GOAT = GP;
export function goat(x, px, py, s, o = {}) {
  const u = s / 60,
    lw = clamp(s / 45, 1, 2.8) / u,
    P = typeof o.pose === "string" ? GP[o.pose] : o.pose || GP.stand;
  const coat = o.coat || PAL.earthD,
    coatF = o.coatF || "#5e4631",
    patch = o.patch;
  const piv = [17, -30],
    c = Math.cos(P.p),
    sn = Math.sin(P.p);
  const T = ([a, b]) => [
    piv[0] + (a - piv[0]) * c + (b - piv[1]) * sn,
    piv[1] - (a - piv[0]) * sn + (b - piv[1]) * c - P.lift,
  ];
  const hp = [-22, -37],
    hc = Math.cos(-P.hd),
    hs = Math.sin(-P.hd);
  const TH = ([a, b]) =>
    T([hp[0] + (a - hp[0]) * hc - (b - hp[1]) * hs, hp[1] + (a - hp[0]) * hs + (b - hp[1]) * hc]);
  const leg = (top, [a1, a2], L1 = 12, L2 = 13) => {
    const t = T(top),
      k = add(t, dir(a1), L1);
    return [t, k, add(k, dir(a2), L2)];
  };
  const fN = leg([-17, -27], P.fl[0]),
    fF = leg([-13, -28], P.fl[1]),
    hN = leg([16, -28], P.hl[0], 12, 14),
    hF = leg([20, -29], P.hl[1], 12, 14);
  const low = Math.max(fN[2][1], fF[2][1], hN[2][1], hF[2][1]),
    dy = P.lift ? -P.lift * 0 : -low - 1;
  x.save();
  x.translate(px, py);
  x.scale(u * (o.flip ? -1 : 1), u);
  x.translate(0, P.lift ? 0 : dy);
  x.lineJoin = "round";
  x.lineCap = "round";
  const legDraw = (L, col) => {
    shape(x, limbPoly(L, [4.6, 3.2, 2.4]), col, lw * 0.8, true, false);
    x.fillStyle = INK;
    x.beginPath();
    x.arc(L[2][0], L[2][1], 1.5, 0, TAU);
    x.fill();
  };
  legDraw(fF, coatF);
  legDraw(hF, coatF);
  shape(
    x,
    [
      [24, -40],
      [30, -47],
      [27, -38],
    ].map(T),
    coat,
    lw * 0.8,
  ); // tail
  const B = [
    [-22, -40],
    [-10, -42],
    [6, -41],
    [18, -42],
    [25, -38],
    [26, -31],
    [20, -25],
    [4, -23],
    [-12, -24],
    [-22, -27],
    [-26, -33],
  ].map(T);
  shape(x, B, coat, lw);
  if (patch) {
    x.save();
    x.beginPath();
    smooth(x, B, true);
    x.clip();
    shape(
      x,
      [
        [-6, -44],
        [10, -44],
        [13, -31],
        [2, -27],
        [-8, -32],
      ].map(T),
      patch,
      lw * 0.5,
    );
    x.restore();
  }
  shape(
    x,
    [
      [-17, -41],
      [-26, -56],
      [-33, -54],
      [-27, -29],
    ].map(TH),
    coat,
    lw,
  ); // neck
  shape(
    x,
    [
      [-27, -55],
      [-30, -62],
      [-21, -70],
      [-17, -69],
      [-24, -65],
      [-25, -58],
    ].map(TH),
    "#8b8a80",
    lw * 0.6,
    true,
    true,
  ); // horn sweeping back
  shape(
    x,
    [
      [-26, -60],
      [-31, -62],
      [-38, -58],
      [-45, -50],
      [-44, -47],
      [-39, -46.5],
      [-32, -50],
      [-27, -54],
    ].map(TH),
    coat,
    lw * 0.8,
  ); // head
  shape(
    x,
    [
      [-41, -47],
      [-40.5, -40],
      [-37, -47.5],
    ].map(TH),
    coatF,
    lw * 0.5,
    true,
    false,
  ); // beard
  shape(
    x,
    [
      [-29, -57],
      [-21, -55],
      [-27, -52.5],
    ].map(TH),
    coatF,
    lw * 0.5,
    true,
    true,
  ); // ear
  const e = TH([-35, -56]);
  x.fillStyle = INK;
  x.beginPath();
  x.arc(e[0], e[1], 0.95, 0, TAU);
  x.fill();
  legDraw(fN, coat);
  legDraw(hN, coat);
  x.restore();
}
// A goat's dance: a looping cycle of poses at 8 fps (each goat has its own phase)
export function goatDance(t, ph = 0) {
  const seq = [
    "rear",
    "rear2",
    "rear",
    "stand",
    "hop",
    "leap",
    "hop",
    "stand",
    "butt",
    "stand",
    "rear",
    "rear2",
  ];
  return seq[((Math.floor(t * 4 + ph * 12) % seq.length) + seq.length) % seq.length];
}
