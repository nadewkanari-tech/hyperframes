// Six prints: cached colour blocks (layers) + per-frame live elements (paint)
// Block group g: 0 = key line, 1 = blues (sky), 2 = greens / earth, 3 = reds / figures
import { clamp, lerp, seg, ss, mulberry, hash, vnoise, TAU } from "/core/lib.js";
import { W, PAL, smooth, poly, carve, wob, bokashi, kasumi, rgba } from "./print.js";
import { coffee, shrub, acacia, amba, juniper, church, jebena, goose } from "./nature.js";
import { kaldi, goat, cleric, POSE, walkPose, blend, goatDance, shape } from "./figures.js";
import { T, q8, q12 } from "./story.js";

const S = PAL.sumi;
const band = (x, pts, y1, col) => {
  x.fillStyle = col;
  x.beginPath();
  smooth(x, pts);
  x.lineTo(W + 40, y1);
  x.lineTo(-40, y1);
  x.closePath();
  x.fill();
};
const ridge = (y, amp, f, seed, x0 = -40, x1 = W + 40) => {
  const p = [];
  for (let X = x0; X <= x1; X += 40)
    p.push([X, y - (vnoise(X * f + seed) - 0.3) * amp - Math.sin(X * f * 2.3 + seed) * amp * 0.2]);
  return p;
};
const keyLine = (x, pts, w, seed) => {
  x.fillStyle = S;
  carve(x, wob(pts, 1.5, seed), w, { taper: [0, 0], seed, jit: 0.4, per: 3 });
};
function tufts(x, R, n, x0, x1, y0, y1, col, sc = 1) {
  x.strokeStyle = col;
  x.lineCap = "round";
  for (let i = 0; i < n; i++) {
    const X = lerp(x0, x1, R()),
      Y = lerp(y0, y1, R()),
      s = sc * (0.6 + ((Y - y0) / (y1 - y0 + 1)) * 0.8);
    x.lineWidth = 1.6 * s;
    x.beginPath();
    for (const d of [-5, 0, 5]) {
      x.moveTo(X + d * s * 0.5, Y);
      x.quadraticCurveTo(X + d * s, Y - 8 * s, X + d * s * 1.6, Y - 13 * s);
    }
    x.stroke();
  }
}

// ————————————————————————— 1 · Kaldi's Pasture (morning) —————————————————————————
const V1B = [
  {
    p: [
      [1895, 880],
      [1740, 720],
      [1580, 590],
      [1405, 500],
    ],
    sc: 1.5,
    seed: 3,
  },
  {
    p: [
      [1895, 560],
      [1770, 430],
      [1620, 300],
      [1490, 236],
    ],
    sc: 1.25,
    seed: 5,
  },
  {
    p: [
      [1895, 1010],
      [1760, 940],
      [1610, 880],
    ],
    sc: 1.35,
    seed: 7,
  },
  {
    p: [
      [1895, 300],
      [1810, 196],
      [1720, 120],
    ],
    sc: 1.05,
    seed: 9,
  },
];
export const CROP1 = [1510, 640]; // the cherry cluster the film opens on
const GOATS1 = [
  [330, 772, 78, 0, "w"],
  [520, 806, 92, 1, "b"],
  [700, 760, 70, 0, "o"],
  [870, 790, 86, 1, "w"],
  [430, 742, 62, 1, "b"],
];
const coat = (k) =>
  k === "w"
    ? { coat: PAL.cloth, coatF: "#d6c9a8", patch: null }
    : k === "b"
      ? { coat: "#4a3a2c", coatF: "#33281e", patch: PAL.cloth }
      : { coat: PAL.earth, coatF: PAL.earthD, patch: null };
export const V1 = {
  id: "v1",
  layers: {
    sky: {
      g: 1,
      grain: 0.1,
      draw(x) {
        bokashi(x, 0, 38, W, 360, PAL.prus, 0.92, 0, { rough: 26, seed: 2 });
        bokashi(x, 0, 260, W, 520, PAL.sky, 0, 0.5, { rough: 18, seed: 6 });
        amba(x, 520, 520, 560, 96, "fill", 2, { col: PAL.prusL });
        amba(x, 1060, 512, 380, 62, "fill", 4, { col: PAL.sky });
        amba(x, 160, 522, 300, 54, "fill", 6, { col: PAL.sky });
      },
    },
    greens: {
      g: 2,
      grain: 0.04,
      draw(x) {
        band(x, ridge(540, 40, 0.004, 1), 1100, PAL.greenL);
        band(x, ridge(615, 50, 0.003, 3), 1100, PAL.green);
        band(x, ridge(705, 30, 0.002, 5), 1100, "#a7b66c");
        band(x, ridge(980, 20, 0.004, 8), 1100, PAL.green);
        acacia(x, 760, 632, 0.75, "fill", 1);
        acacia(x, 1250, 604, 0.5, "fill", 2);
        acacia(x, 140, 640, 0.6, "fill", 3);
        // earth path down the slope
        x.fillStyle = PAL.ochreL;
        x.beginPath();
        smooth(
          x,
          [
            [1080, 706],
            [1040, 760],
            [1150, 830],
            [1250, 940],
            [1220, 1050],
            [1330, 1050],
            [1350, 940],
            [1240, 826],
            [1120, 756],
            [1110, 706],
          ],
          true,
        );
        x.fill();
        tufts(x, mulberry(4), 160, 60, 1400, 720, 1000, PAL.greenD, 1.2);
        for (const b of V1B) {
          coffee(x, b.p, b.sc, "wood", b.seed);
          coffee(x, b.p, b.sc, "leaf", b.seed);
        }
        // mist bands (paper left unprinted)
        kasumi(x, 640, 566, 900, 26, PAL.paper, 0.95);
        kasumi(x, 1180, 640, 700, 22, PAL.paper, 0.9);
        kasumi(x, 250, 650, 420, 18, PAL.paper, 0.9);
      },
    },
    reds: {
      g: 3,
      draw(x) {
        for (const b of V1B) coffee(x, b.p, b.sc, "red", b.seed);
      },
    },
    key: {
      g: 0,
      speck: 0.12,
      draw(x) {
        amba(x, 520, 520, 560, 96, "key", 2, { ink: PAL.greyD, lw: 1.6 });
        amba(x, 1060, 512, 380, 62, "key", 4, { ink: PAL.grey, lw: 1.3, cliffs: false });
        keyLine(x, ridge(615, 50, 0.003, 3), 2.2, 3);
        keyLine(x, ridge(705, 30, 0.002, 5), 2.8, 5);
        acacia(x, 760, 632, 0.75, "key", 1, { lw: 2 });
        acacia(x, 1250, 604, 0.5, "key", 2, { lw: 1.6 });
        acacia(x, 140, 640, 0.6, "key", 3, { lw: 1.8 });
        x.strokeStyle = S;
        x.lineWidth = 2;
        x.beginPath();
        smooth(x, [
          [1080, 706],
          [1040, 760],
          [1150, 830],
          [1250, 940],
          [1220, 1050],
        ]);
        x.stroke();
        x.beginPath();
        smooth(x, [
          [1110, 706],
          [1120, 756],
          [1240, 826],
          [1350, 940],
          [1330, 1050],
        ]);
        x.stroke();
        for (const b of V1B) coffee(x, b.p, b.sc, "key", b.seed);
      },
    },
  },
  paint(x, t, R) {
    R.L("sky");
    R.L("greens");
    R.L("reds");
    R.L("key");
    const tq = q8(t);
    R.D(3, (x) => {
      GOATS1.forEach(([gx, gy, s, fl, k], i) =>
        goat(x, gx, gy, s, {
          ...coat(k),
          flip: !!fl,
          pose: Math.floor(tq / 1.6 + i * 0.7) % 3 === 2 ? "stand" : "graze",
        }),
      );
      kaldi(x, 1170, 812, 150, { pose: POSE.staff, staffA: -0.18 });
    });
    // two birds over the far hills
    if (t > 3)
      R.D(0, (x) => {
        for (let i = 0; i < 2; i++)
          goose(x, 900 + i * 40 - tq * 18, 300 + i * 14, 1.1, Math.sin(tq * 9 + i) > 0 ? 1 : -0.4);
      });
  },
};

// ————————————————————————— 2 · The Dancing Goats (evening) —————————————————————————
const GOATS2 = [
  [440, 818, 118, 1, "w", 0],
  [590, 850, 104, 0, "b", 0.3],
  [1040, 828, 122, 0, "o", 0.55],
  [1210, 806, 96, 1, "w", 0.15],
  [920, 862, 100, 1, "b", 0.8],
  [250, 796, 92, 0, "o", 0.45],
];
export const V2 = {
  id: "v2",
  layers: {
    sky: {
      g: 1,
      grain: 0.12,
      draw(x) {
        bokashi(x, 0, 38, W, 470, PAL.prusD, 0.96, 0, { rough: 28, seed: 12 });
        amba(x, 380, 610, 640, 120, "fill", 11, { col: PAL.prusL });
        amba(x, 1300, 606, 520, 90, "fill", 12, { col: PAL.prusL });
        amba(x, 1780, 612, 300, 60, "fill", 13, { col: PAL.sky });
      },
    },
    glow: {
      g: 2,
      draw(x) {
        bokashi(x, 0, 330, W, 600, PAL.ochreL, 0, 0.75, { rough: 20, seed: 14 });
      },
    },
    greens: {
      g: 2,
      grain: 0.05,
      draw(x) {
        band(x, ridge(640, 26, 0.003, 21), 1100, PAL.greenD);
        band(x, ridge(700, 16, 0.002, 22), 1100, PAL.green);
        band(x, ridge(930, 14, 0.003, 23), 1100, PAL.greenD);
        acacia(x, 150, 700, 1.05, "fill", 4);
        acacia(x, 1760, 690, 1.15, "fill", 5);
        acacia(x, 1490, 672, 0.55, "fill", 6);
        tufts(x, mulberry(9), 140, 60, 1860, 720, 920, PAL.greenD, 1.3);
        shrub(x, 760, 800, 0.95, "wood", 2, { branches: 6 });
        shrub(x, 760, 800, 0.95, "leaf", 2, { branches: 6 });
        kasumi(x, 900, 640, 1300, 22, PAL.paper, 0.9);
      },
    },
    reds: {
      g: 3,
      draw(x) {
        shrub(x, 760, 800, 0.95, "red", 2, { branches: 6 });
      },
    },
    key: {
      g: 0,
      speck: 0.12,
      draw(x) {
        amba(x, 380, 610, 640, 120, "key", 11, { ink: PAL.prusD, lw: 1.8 });
        amba(x, 1300, 606, 520, 90, "key", 12, { ink: PAL.prusD, lw: 1.6 });
        keyLine(x, ridge(700, 16, 0.002, 22), 2.6, 22);
        acacia(x, 150, 700, 1.05, "key", 4);
        acacia(x, 1760, 690, 1.15, "key", 5);
        acacia(x, 1490, 672, 0.55, "key", 6, { lw: 1.6 });
        shrub(x, 760, 800, 0.95, "key", 2, { branches: 6 });
      },
    },
  },
  paint(x, t, R) {
    R.L("sky");
    R.L("glow");
    R.L("greens");
    R.L("reds");
    R.L("key");
    const tq = q8(t),
      go = t >= T.danceGo,
      wonder = t > 12.2;
    R.D(3, (x) => {
      GOATS2.forEach(([gx, gy, s, fl, k, ph], i) => {
        const pose = go ? goatDance(tq + 0.5 * i, ph) : i % 2 ? "graze" : "stand";
        const hop = go && (pose === "leap" || pose === "hop") ? Math.sin(tq * 6 + i) * 4 : 0;
        goat(x, gx + (go ? Math.sin(tq * 1.3 + i) * 14 : 0), gy + hop, s, {
          ...coat(k),
          flip: !!(fl ^ (go && Math.floor(tq * 0.7 + i) % 3 === 0)),
          pose,
        });
      });
      if (wonder) {
        x.save();
        x.translate(1430, 846);
        x.rotate(-0.06);
        shape(
          x,
          [
            [-70, -2],
            [60, -2],
            [60, 2],
            [-70, 2],
          ],
          PAL.woodL,
          1.6,
          true,
          false,
        );
        x.restore();
      }
      kaldi(x, 1530, 838, 172, {
        pose: wonder
          ? Math.floor(tq * 2) % 2
            ? POSE.wonder
            : blend(POSE.wonder, POSE.stand, 0.25)
          : POSE.staff,
      });
    });
  },
};

// ————————————————————————— 3 · Kaldi Dances (close, framed by the shrub) —————————————————————————
const V3F = [
  {
    p: [
      [-20, 250],
      [180, 320],
      [380, 450],
      [520, 560],
    ],
    sc: 2.6,
    seed: 31,
  },
  {
    p: [
      [1940, 150],
      [1740, 220],
      [1560, 320],
      [1430, 430],
    ],
    sc: 2.4,
    seed: 33,
  },
  {
    p: [
      [620, 0],
      [820, 50],
      [1040, 80],
      [1200, 70],
    ],
    sc: 1.9,
    seed: 35,
  },
  {
    p: [
      [1940, 760],
      [1780, 720],
      [1640, 700],
    ],
    sc: 2.1,
    seed: 37,
  },
];
export const V3 = {
  id: "v3",
  layers: {
    sky: {
      g: 1,
      grain: 0.12,
      draw(x) {
        bokashi(x, 0, 38, W, 560, PAL.prusD, 0.96, 0, { rough: 28, seed: 32 });
        amba(x, 1100, 742, 900, 170, "fill", 14, { col: PAL.prusL });
        amba(x, 300, 748, 600, 110, "fill", 15, { col: PAL.sky });
      },
    },
    ground: {
      g: 2,
      grain: 0.05,
      draw(x) {
        bokashi(x, 0, 420, W, 760, PAL.ochreL, 0, 0.8, { rough: 22, seed: 34 });
        band(x, ridge(770, 20, 0.002, 31), 1100, PAL.green);
        band(x, ridge(960, 14, 0.003, 32), 1100, PAL.greenD);
        tufts(x, mulberry(13), 60, 60, 1860, 800, 950, PAL.greenD, 2);
      },
    },
    keyB: {
      g: 0,
      speck: 0.12,
      draw(x) {
        amba(x, 1100, 742, 900, 170, "key", 14, { ink: PAL.prusD, lw: 2 });
        keyLine(x, ridge(770, 20, 0.002, 31), 3, 31);
      },
    },
    fg: {
      g: 2,
      grain: 0.03,
      draw(x) {
        for (const b of V3F) {
          coffee(x, b.p, b.sc, "wood", b.seed);
          coffee(x, b.p, b.sc, "leaf", b.seed);
        }
      },
    },
    fgR: {
      g: 3,
      draw(x) {
        for (const b of V3F) coffee(x, b.p, b.sc, "red", b.seed);
      },
    },
    fgK: {
      g: 0,
      speck: 0.12,
      draw(x) {
        for (const b of V3F) coffee(x, b.p, b.sc, "key", b.seed);
      },
    },
  },
  paint(x, t, R) {
    R.L("sky");
    R.L("ground");
    R.L("keyB");
    const tq = q8(t);
    let pose = POSE.stand,
      cherry = false;
    if (t < T.eat[0]) {
      pose = { ...POSE.chew, an: [1.6, 0.7] };
      cherry = true;
    } else if (t < T.eat[0] + 0.9) {
      pose = POSE.eat;
      cherry = true;
    } else if (t < T.eat[1]) pose = POSE.chew;
    else if (t < T.startle[0] + 0.5)
      pose = blend(POSE.chew, POSE.crouch, ss(seg(tq, T.startle[0], T.startle[0] + 0.5)));
    else if (t < T.jump[0]) pose = POSE.crouch;
    else if (t < T.jump[1]) pose = POSE.jump;
    else {
      const k = Math.floor(tq * 4) % 4;
      pose = [POSE.danceA, POSE.danceC, POSE.danceB, POSE.danceC][k];
    }
    R.D(3, (x) => {
      goat(x, 1330, 790, 200, { coat: PAL.cloth, coatF: "#d6c9a8", pose: goatDance(tq, 0.2) });
      goat(x, 380, 720 - (t > T.startle[0] ? Math.abs(Math.sin(tq * 5)) * 14 : 0), 150, {
        coat: "#4a3a2c",
        coatF: "#33281e",
        patch: PAL.cloth,
        flip: true,
        pose: t > T.startle[0] ? goatDance(tq, 0.6) : "graze",
      });
      kaldi(x, 900, 884, 560, { pose, cherry });
    });
    R.L("fg");
    R.L("fgR");
    R.L("fgK");
  },
};

// ————————————————————————— 4 · The Mountain Monastery (a tall hanging print) —————————————————————————
const H4 = 2000;
const PATH4 = [
  [300, 1975],
  [1120, 1790],
  [560, 1610],
  [1150, 1440],
  [890, 1190],
  [1260, 950],
  [990, 720],
  [1085, 585],
];
const plateau = [
  [700, 600],
  [760, 566],
  [900, 560],
  [1100, 556],
  [1350, 562],
  [1600, 554],
  [1876, 558],
];
const cliffL = [
  [760, 566],
  [742, 700],
  [770, 860],
  [730, 1020],
  [760, 1200],
  [700, 1350],
  [620, 1460],
];
const pathAt = (seg_, u) => {
  const a = PATH4[seg_],
    b = PATH4[seg_ + 1];
  return [lerp(a[0], b[0], u), lerp(a[1], b[1], u), Math.sign(b[0] - a[0])];
};
export const V4 = {
  id: "v4",
  h: H4,
  layers: {
    sky: {
      g: 1,
      grain: 0.12,
      draw(x) {
        bokashi(x, 0, 38, W, 760, PAL.prus, 0.94, 0, { rough: 28, seed: 41 });
        amba(x, 360, 700, 700, 150, "fill", 41, { col: PAL.prusL });
        amba(x, 300, 1010, 560, 110, "fill", 42, { col: PAL.sky });
        bokashi(x, 0, 640, W, 1500, PAL.sky, 0.15, 0.55, { rough: 30, seed: 47 });
        amba(x, 420, 1290, 520, 90, "fill", 43, { col: PAL.skyL });
        band(x, ridge(1130, 40, 0.004, 48, -40, 900), 1500, PAL.greenL);
        band(x, ridge(1380, 40, 0.003, 49, -40, 900), 1500, "#a7b66c");
      },
    },
    rock: {
      g: 2,
      grain: 0.1,
      draw(x) {
        // cliff mass + talus slope
        x.fillStyle = "#b9ad8e";
        x.beginPath();
        smooth(
          x,
          [...plateau, [1900, 600], [1900, 1520], ...cliffL.slice().reverse()].slice(0),
          false,
        );
        x.lineTo(...cliffL[0]);
        x.closePath();
        x.fill();
        x.fillStyle = PAL.grey;
        const R = mulberry(44);
        for (let i = 0; i < 16; i++) {
          const X = 820 + R() * 1040,
            Y = 620 + R() * 820,
            w = 40 + R() * 90,
            h = 120 + R() * 200;
          x.beginPath();
          poly(x, [
            [X, Y],
            [X + w * 0.3, Y + h],
            [X + w, Y + h * 0.9],
            [X + w * 0.7, Y + h * 0.1],
          ]);
          x.fill();
        }
        band(
          x,
          [
            [-40, 1500],
            [300, 1440],
            [640, 1450],
            [900, 1430],
            [1300, 1390],
            [1900, 1400],
          ],
          2100,
          PAL.green,
        );
        x.fillStyle = PAL.green;
        x.beginPath();
        smooth(x, [[700, 600], ...plateau, [1900, 556], [1900, 600]], true);
        x.fill();
        juniper(x, 1060, 590, 0.75, "fill", 1);
        juniper(x, 1600, 586, 0.9, "fill", 2);
        juniper(x, 1760, 590, 0.7, "fill", 3);
        juniper(x, 870, 574, 0.55, "fill", 4);
        church(x, 1350, 596, 120, "wall");
        church(x, 1350, 596, 120, "door");
        church(x, 1350, 596, 120, "roof");
        // path (earth)
        x.strokeStyle = PAL.ochreL;
        x.lineWidth = 30;
        x.lineJoin = "round";
        x.lineCap = "round";
        x.beginPath();
        PATH4.forEach((p, i) => (i ? x.lineTo(...p) : x.moveTo(...p)));
        x.stroke();
        tufts(x, mulberry(45), 120, 60, 1860, 1470, 1940, PAL.greenD, 1.3);
        kasumi(x, 420, 960, 900, 28, PAL.paper, 0.95);
        kasumi(x, 640, 1240, 1100, 30, PAL.paper, 0.95);
        kasumi(x, 260, 1560, 560, 24, PAL.paper, 0.9);
        kasumi(x, 1500, 1180, 600, 22, PAL.paper, 0.85);
      },
    },
    key: {
      g: 0,
      speck: 0.12,
      draw(x) {
        amba(x, 360, 700, 700, 150, "key", 41, { ink: PAL.prusD, lw: 1.8 });
        x.fillStyle = S;
        carve(x, wob(cliffL, 2, 4), 3.2, { taper: [0, 0.4], seed: 4 });
        carve(x, wob([[700, 600], ...plateau], 1.5, 5), 2.6, { taper: [0.1, 0], seed: 5 });
        const R = mulberry(46);
        x.strokeStyle = S;
        x.lineWidth = 1.4;
        for (let i = 0; i < 46; i++) {
          const X = 800 + R() * 1060,
            Y = 610 + R() * 840,
            L = 50 + R() * 140;
          x.beginPath();
          x.moveTo(X, Y);
          x.quadraticCurveTo(X + (R() - 0.5) * 20, Y + L * 0.5, X + (R() - 0.5) * 14, Y + L);
          x.stroke();
        }
        keyLine(
          x,
          [
            [-40, 1500],
            [300, 1440],
            [640, 1450],
            [900, 1430],
            [1300, 1390],
            [1900, 1400],
          ],
          2.6,
          7,
        );
        x.lineWidth = 2;
        for (const s of [-15, 15]) {
          x.beginPath();
          PATH4.forEach((p, i) => (i ? x.lineTo(p[0], p[1] + s) : x.moveTo(p[0], p[1] + s)));
          x.stroke();
        }
        juniper(x, 1060, 590, 0.75, "key", 1);
        juniper(x, 1600, 586, 0.9, "key", 2);
        juniper(x, 1760, 590, 0.7, "key", 3);
        juniper(x, 870, 574, 0.55, "key", 4, { lw: 1.6 });
        church(x, 1350, 596, 120, "key");
        // low stone wall around the church, a gate where the path arrives
        x.lineWidth = 2;
        for (const [a, b] of [
          [930, 1060],
          [1110, 1870],
        ]) {
          x.strokeRect(a, 566, b - a, 26);
          for (let X = a + 20; X < b; X += 34) {
            x.beginPath();
            x.moveTo(X, 566);
            x.lineTo(X, 592);
            x.stroke();
          }
        }
      },
    },
  },
  paint(x, t, R) {
    R.L("sky");
    R.L("rock");
    R.L("key");
    const tq = q8(t),
      u = seg(t, T.climb[0], T.climb[1]);
    // the same Kaldi three times on the path (continuous narrative, as on a handscroll)
    R.D(3, (x) => {
      x.fillStyle = PAL.greyD;
      x.fillRect(1030, 470, 10, 46);
      x.fillStyle = PAL.greyL;
      x.fillRect(1018, 470, 34, 6); // bell stone under a juniper branch
      x.fillStyle = PAL.greyL;
      x.beginPath();
      poly(x, [
        [1010, 476],
        [1060, 476],
        [1058, 528],
        [1012, 528],
      ]);
      x.fill();
      x.strokeStyle = S;
      x.lineWidth = 2;
      x.stroke();
      cleric(x, 975, 592, 108, {
        who: "monk",
        flip: true,
        pose:
          t > T.bell - 0.25 && t < T.bell + 0.5 ? { ...POSE.stand, an: [2.0, 0.3] } : POSE.stand,
      });
      [
        [0, 0.25 + u * 0.5],
        [3, 0.2 + u * 0.55],
        [5, 0.15 + u * 0.7],
      ].forEach(([sg, uu], i) => {
        const [px, py, d] = pathAt(sg, uu);
        kaldi(x, px, py + 14, 112, {
          pose: walkPose(tq * 7.5 + i * 2, 0.22),
          flip: d > 0,
          basket: 1,
        });
      });
      if (t > T.bell && t < T.bell + 0.9) {
        const k = seg(t, T.bell, T.bell + 0.9);
        x.strokeStyle = rgba(S, 1 - k);
        x.lineWidth = 2;
        for (let r = 0; r < 3; r++) {
          x.beginPath();
          x.arc(1035, 502, 36 + r * 16 + k * 30, -0.9, 0.9);
          x.stroke();
          x.beginPath();
          x.arc(1035, 502, 36 + r * 16 + k * 30, Math.PI - 0.9, Math.PI + 0.9);
          x.stroke();
        }
      }
      for (let i = 0; i < 3; i++) {
        const a = tq * 0.5 + i * 2.1;
        goose(
          x,
          1500 + Math.cos(a) * 160,
          360 + Math.sin(a) * 40,
          1.4,
          Math.sin(tq * 7 + i) > 0 ? 1 : -0.3,
        );
      }
    });
  },
};

// ————————————————————————— 5 · The Fire (courtyard at dusk) & 6 · Night Prayer (same key block, reprinted) —————————————————————————
const HX = 1000,
  HY = 800; // hearth
const CH5 = [470, 700, 190];
const JUN5 = [
  [180, 560, 1.15, 1],
  [340, 556, 0.95, 2],
  [1620, 560, 1.3, 3],
  [1780, 556, 1.05, 4],
  [1450, 562, 0.8, 5],
];
function courtKey(x) {
  for (const [a, b, s, k] of JUN5) juniper(x, a, b, s, "key", k);
  keyLine(
    x,
    [
      [-40, 470],
      [W + 40, 470],
    ],
    2.8,
    51,
  );
  keyLine(
    x,
    [
      [-40, 596],
      [W + 40, 596],
    ],
    3.2,
    52,
  );
  x.strokeStyle = S;
  x.lineWidth = 1.5;
  const R = mulberry(53);
  for (let row = 0; row < 4; row++) {
    const y = 470 + row * 31.5;
    x.beginPath();
    x.moveTo(0, y);
    x.lineTo(W, y);
    x.stroke();
    for (let X = (row % 2) * 40 + R() * 20; X < W; X += 70 + R() * 30) {
      x.beginPath();
      x.moveTo(X, y);
      x.lineTo(X + (R() - 0.5) * 6, y + 31.5);
      x.stroke();
    }
  }
  church(x, ...CH5, "key", { lw: 3 });
  const stones = [
    [HX - 70, HY + 6],
    [HX + 70, HY + 6],
    [HX, HY + 26],
  ];
  stones.forEach(([a, b], i) => {
    x.fillStyle = S;
    carve(
      x,
      wob(
        [
          [a - 34, b],
          [a - 26, b - 26],
          [a + 6, b - 34],
          [a + 32, b - 18],
          [a + 34, b + 4],
          [a, b + 10],
        ],
        2,
        i,
      ),
      3,
      { closed: true, seed: i },
    );
  });
  x.strokeStyle = S;
  x.lineWidth = 1.6;
  const R2 = mulberry(54);
  for (let i = 0; i < 26; i++) {
    const X = 80 + R2() * 1760,
      Y = 640 + R2() * 260;
    x.beginPath();
    x.moveTo(X, Y);
    x.lineTo(X + 18 + R2() * 30, Y);
    x.stroke();
  }
}
function courtFills(x, c) {
  for (const [a, b, s, k] of JUN5) juniper(x, a, b, s, "fill", k, { leaf: c.jun });
  x.fillStyle = c.wall;
  x.fillRect(0, 470, W, 126);
  x.fillStyle = c.ground;
  x.fillRect(0, 596, W, 500);
  church(x, ...CH5, "wall", { col: c.church });
  church(x, ...CH5, "door");
  church(x, ...CH5, "roof", { col: c.roof });
  x.fillStyle = c.stone;
  [
    [HX - 70, HY + 6],
    [HX + 70, HY + 6],
    [HX, HY + 26],
  ].forEach(([a, b]) => {
    x.beginPath();
    smooth(
      x,
      [
        [a - 34, b],
        [a - 26, b - 26],
        [a + 6, b - 34],
        [a + 32, b - 18],
        [a + 34, b + 4],
        [a, b + 10],
      ],
      true,
    );
    x.fill();
  });
}
function fire(x, tf, f, beans) {
  const k = Math.floor(tf * 12),
    R = mulberry(500 + k);
  if (beans) {
    for (let i = 0; i < 16; i++) {
      const a = hash(i * 3.1) * TAU,
        d = hash(i * 7.7) * 40;
      x.fillStyle = beans > 0.5 ? PAL.woodD : PAL.cherryD;
      x.beginPath();
      x.ellipse(HX + Math.cos(a) * d, HY - 6 + Math.sin(a) * d * 0.3, 6, 4.4, a, 0, TAU);
      x.fill();
      x.strokeStyle = S;
      x.lineWidth = 1.2;
      x.stroke();
    }
  }
  if (f <= 0) return;
  for (const [col, sc, n] of [
    [PAL.beni, 1, 6],
    [PAL.ochre, 0.72, 5],
    [PAL.ochreL, 0.42, 3],
  ])
    for (let i = 0; i < n; i++) {
      const cx = HX + (i - (n - 1) / 2) * 22 * sc + (R() - 0.5) * 10,
        h = f * (70 + R() * 90) * sc,
        w = 26 * sc * (0.7 + R() * 0.5),
        lean = (R() - 0.5) * 26;
      x.fillStyle = col;
      x.beginPath();
      x.moveTo(cx - w, HY - 4);
      x.quadraticCurveTo(cx - w * 0.9, HY - h * 0.55, cx + lean, HY - h);
      x.quadraticCurveTo(cx + w * 0.9, HY - h * 0.5, cx + w, HY - 4);
      x.closePath();
      x.fill();
      if (col === PAL.beni) {
        x.strokeStyle = S;
        x.lineWidth = 1.6;
        x.stroke();
      }
    }
}
// Aroma: a twisting column out of the fire, then long mist bands (suyari-gasumi) that rise out of the print and drift over the mount
function smokeBand(x, cx, cy, L, h, seed) {
  const top = [],
    bot = [],
    n = 18;
  for (let i = 0; i <= n; i++) {
    const u = i / n,
      X = cx - L / 2 + u * L,
      e = Math.pow(Math.sin(Math.PI * u), 0.45);
    top.push([X, cy - (h / 2) * e - Math.abs(Math.sin(u * 5.5 + seed)) * h * 0.32 * e]);
    bot.push([X, cy + (h / 2) * e + Math.sin(u * 4 + seed * 2) * h * 0.06 * e]);
  }
  const out = top.concat(bot.reverse());
  x.fillStyle = "#f3ead4";
  x.beginPath();
  smooth(x, out, true);
  x.fill();
  x.save();
  x.clip();
  x.fillStyle = rgba(PAL.earth, 0.3);
  x.fillRect(cx - L / 2, cy + h * 0.1, L, h);
  x.restore();
  x.strokeStyle = S;
  x.lineWidth = 2.2;
  x.beginPath();
  smooth(x, out, true);
  x.stroke();
  x.lineWidth = 1.2;
  x.beginPath();
  x.moveTo(cx - L * 0.32, cy + h * 0.08);
  x.quadraticCurveTo(cx, cy - h * 0.05, cx + L * 0.3, cy + h * 0.1);
  x.stroke();
}
function smoke(x, t) {
  const k = t - T.smoke;
  if (k <= 0) return;
  const yTop = lerp(HY - 70, 300, Math.min(1, k / 1.1));
  for (let r = 0; r < 2; r++) {
    const L = [],
      Rr = [];
    for (let y = HY - 70; y >= yTop; y -= 16) {
      const u = (HY - 70 - y) / 430,
        cxx = HX + Math.sin(y * 0.02 + t * 2.4 + r * 3.1) * 22 * (0.4 + u),
        w = 9 + u * 16;
      L.push([cxx - w, y]);
      Rr.push([cxx + w, y]);
    }
    if (L.length < 2) continue;
    const out = L.concat(Rr.reverse());
    x.fillStyle = "#f3ead4";
    x.beginPath();
    smooth(x, out, true);
    x.fill();
    x.strokeStyle = S;
    x.lineWidth = 2;
    x.stroke();
  }
  for (let j = 0; j < 6; j++) {
    const age = k - (0.9 + j * 0.5);
    if (age <= 0) continue;
    const L = 240 + ss(Math.min(1, age / 2.4)) * (520 + j * 260),
      cy = 330 - j * 108 - age * 8,
      cx = HX - L * 0.3 - age * 46 * (j % 2 ? 1.2 : 0.8);
    smokeBand(x, cx, cy, L, 54 + j * 7, j);
  }
}
export const V5 = {
  id: "v5",
  layers: {
    sky: {
      g: 1,
      grain: 0.12,
      draw(x) {
        bokashi(x, 0, 38, W, 470, PAL.prus, 0.96, 0.15, { rough: 28, seed: 55 });
      },
    },
    glow: {
      g: 2,
      draw(x) {
        bokashi(x, 0, 250, W, 470, PAL.ochreL, 0, 0.7, { rough: 20, seed: 56 });
      },
    },
    court: {
      g: 2,
      grain: 0.06,
      draw(x) {
        courtFills(x, {
          jun: PAL.pine,
          wall: PAL.greyL,
          ground: "#ddc896",
          church: PAL.plaster,
          roof: PAL.straw,
          stone: PAL.grey,
        });
      },
    },
    key: { g: 0, speck: 0.12, draw: courtKey },
  },
  paint(x, t, R) {
    R.L("sky");
    R.L("glow");
    R.L("court");
    R.L("key");
    const inMa = t >= T.ma[0] && t < T.ma[1],
      tf = inMa ? T.ma[0] : q12(t);
    const f =
      t < T.sparks[0]
        ? 1
        : t < T.ma[0]
          ? 1.35
          : inMa
            ? 0.32
            : lerp(0.5, 0.85, ss(seg(t, T.crackle, T.crackle + 1)));
    R.D(3, (x) => {
      fire(x, tf, f, t > T.fly[1] ? (t > T.crackle + 1.5 ? 1 : 0.3) : 0);
      // sparks after the throw
      if ((t > T.sparks[0] && t < T.ma[0]) || (t > T.crackle && t < T.crackle + 2.5)) {
        const R2 = mulberry(Math.floor(tf * 12));
        x.fillStyle = PAL.ochre;
        for (let i = 0; i < 18; i++) {
          const a = -Math.PI / 2 + (R2() - 0.5) * 1.6,
            d = 40 + R2() * 170;
          x.beginPath();
          x.arc(HX + Math.cos(a) * d * 0.7, HY - 40 + Math.sin(a) * d, 2 + R2() * 2.5, 0, TAU);
          x.fill();
        }
      }
      // the abbot: holds the cherries, raises his arm, throws
      let ap = { ...POSE.stand, an: [1.1, 1.0], af: [0.25, 0.6], head: 0.12 },
        hold = t < T.throw[0] + 0.15;
      if (t >= T.lift[0] && t < T.throw[0]) ap = { ...ap, an: [2.6, 0.5], l: -0.08, head: 0 };
      else if (t >= T.throw[0] && t < T.ma[1]) ap = { ...ap, an: [1.35, 0.05], l: 0.14, head: 0.1 };
      else if (t >= T.sniff)
        ap = { ...POSE.stand, an: [0.3, 0.4], af: [0.2, 0.5], head: -0.28, eye: "wide" };
      const AJ = cleric(x, 770, 848, 300, {
        who: "abbot",
        flip: true,
        pose: ap,
        handful: hold,
        cross: !hold,
      });
      cleric(x, 470, 712, 165, {
        who: "monk",
        flip: true,
        pose: t >= T.sniff ? { ...POSE.stand, head: -0.25, eye: "wide" } : POSE.stand,
        mequamia: true,
      });
      kaldi(x, 1260, 848, 285, {
        pose:
          t >= T.sniff
            ? POSE.look
            : t < T.throw[0]
              ? POSE.kneel
              : { ...POSE.kneel, an: [0.4, 0.3], head: 0.15 },
      });
      shape(
        x,
        [
          [1124, 820],
          [1186, 820],
          [1178, 850],
          [1132, 850],
        ],
        PAL.straw,
        2.2,
        true,
        false,
      ); // his basket on the ground
      if (t < T.throw[0]) {
        x.fillStyle = PAL.beni;
        for (let i = 0; i < 6; i++) {
          x.beginPath();
          x.arc(1134 + i * 8.6, 816 - (i % 2) * 4, 5, 0, TAU);
          x.fill();
          x.strokeStyle = S;
          x.lineWidth = 1.2;
          x.stroke();
        }
      }
      // the cherries fly into the fire
      if (t >= T.fly[0] && t < T.fly[1]) {
        const u = seg(q12(t), T.fly[0], T.fly[1]),
          hx = 770 + (300 / 100) * -AJ.hN[0],
          hy = 848 + (300 / 100) * AJ.hN[1];
        for (let i = 0; i < 6; i++) {
          const ui = clamp(u * 1.15 - i * 0.03),
            px = lerp(hx, HX - 20 + i * 8, ui),
            py = lerp(hy, HY - 20, ui) - Math.sin(ui * Math.PI) * 90;
          x.fillStyle = PAL.beni;
          x.beginPath();
          x.arc(px, py, 5.5, 0, TAU);
          x.fill();
          x.strokeStyle = S;
          x.lineWidth = 1.2;
          x.stroke();
        }
      }
    });
    if (t >= T.smoke) R.free((x) => smoke(x, q8(t)));
  },
};
// Night: the same key block, new colour blocks; the moon is unprinted paper
export const V6 = {
  id: "v6",
  layers: {
    sky: {
      g: 1,
      grain: 0.14,
      draw(x) {
        bokashi(x, 0, 38, W, 600, PAL.night, 1, 0.82, { rough: 26, seed: 61 });
        x.save();
        x.globalCompositeOperation = "destination-out";
        x.beginPath();
        x.arc(1460, 190, 58, 0, TAU);
        x.fill();
        x.restore();
      },
    },
    court: {
      g: 2,
      grain: 0.1,
      draw(x) {
        courtFills(x, {
          jun: "#1f2b26",
          wall: "#4b5568",
          ground: "#3d3a45",
          church: "#7d8595",
          roof: "#6f5f3e",
          stone: "#2a2a30",
        });
      },
    },
    key: { g: 0, speck: 0.12, draw: courtKey },
  },
  paint(x, t, R) {
    R.L("sky");
    R.L("court");
    R.L("key");
    const tq = q8(t),
      tf = q12(t);
    R.D(3, (x) => {
      // embers and candle glows
      const glow = (cx, cy, r, a) => {
        const g = x.createRadialGradient(cx, cy, 0, cx, cy, r);
        g.addColorStop(0, rgba(PAL.ochreL, a));
        g.addColorStop(1, rgba(PAL.ochreL, 0));
        x.fillStyle = g;
        x.beginPath();
        x.arc(cx, cy, r, 0, TAU);
        x.fill();
      };
      glow(HX, HY - 10, 260, 0.35);
      glow(500, 560, 160, 0.3);
      fire(x, tf, 0.3, 1);
      const pour = seg(t, T.pour[0], T.pour[0] + 0.4) - seg(t, T.pour[1] - 0.3, T.pour[1]);
      // tray with cups
      shape(
        x,
        [
          [880, 826],
          [1040, 826],
          [1030, 840],
          [890, 840],
        ],
        PAL.woodD,
        2,
        true,
        false,
      );
      for (let i = 0; i < 4; i++) {
        const cx = 900 + i * 36;
        shape(
          x,
          [
            [cx - 9, 810],
            [cx + 9, 810],
            [cx + 7, 826],
            [cx - 7, 826],
          ],
          PAL.cloth,
          1.8,
          true,
          false,
        );
        if (tq % 1 < 0.5 || i % 2) {
          x.strokeStyle = rgba(PAL.paper, 0.8);
          x.lineWidth = 2;
          x.beginPath();
          x.moveTo(cx, 804);
          x.quadraticCurveTo(cx + 6 * Math.sin(tq * 3 + i), 784, cx - 2, 762 - (i % 2) * 8);
          x.stroke();
        }
      }
      cleric(x, 1150, 812, 255, {
        who: "monk",
        pose: {
          ...POSE.stand,
          l: 0.2,
          an: [1.2 + pour * 0.4, 0.9],
          af: [0.4, 0.6],
          head: 0.2,
          eye: "wide",
        },
        cap: PAL.ochre,
      });
      jebena(x, 1092 - pour * 20, 720 + pour * 8, 70, -pour * 0.9);
      if (pour > 0.6) {
        x.strokeStyle = PAL.woodD;
        x.lineWidth = 3;
        x.beginPath();
        x.moveTo(1052, 704);
        x.quadraticCurveTo(1010, 730, 1008, 806);
        x.stroke();
      }
      cleric(x, 740, 860, 250, {
        who: "abbot",
        flip: true,
        sit: true,
        pose: { ...POSE.stand, an: [1.3, 1.4], af: [0.6, 0.8], eye: "wide" },
        cup: true,
      });
      cleric(x, 1330, 862, 240, {
        who: "monk",
        sit: true,
        pose: {
          ...POSE.stand,
          an: [1.2, 1.5],
          af: [0.7, 0.9],
          eye: "wide",
          head: Math.floor(tq) % 3 === 0 ? -0.1 : 0,
        },
        cup: true,
        cap: PAL.cloth,
      });
      cleric(x, 520, 712, 190, {
        who: "monk",
        flip: true,
        pose: { ...POSE.stand, af: [1.1, 0.9], eye: "wide" },
        candleF: true,
        flame: tq,
        mequamia: false,
      });
    });
  },
};
export const VIEWS = [V1, V2, V3, V4, V5, V6];
// The last cherry: drawn outside the blocks so it survives the wash back to paper
export const LAST = [1560, 846];
export function lastCherry(x, sc = 1) {
  coffee(
    x,
    [
      [LAST[0] + 70, LAST[1] + 6],
      [LAST[0], LAST[1]],
      [LAST[0] - 60, LAST[1] - 14],
    ],
    sc,
    "wood",
    71,
    { fruit: 0 },
  );
  coffee(
    x,
    [
      [LAST[0] + 70, LAST[1] + 6],
      [LAST[0], LAST[1]],
      [LAST[0] - 60, LAST[1] - 14],
    ],
    sc,
    "leaf",
    71,
    { fruit: 0 },
  );
  x.fillStyle = PAL.beni;
  x.beginPath();
  x.ellipse(LAST[0] - 4, LAST[1] + 12, 13, 11.5, 0.3, 0, TAU);
  x.fill();
  coffee(
    x,
    [
      [LAST[0] + 70, LAST[1] + 6],
      [LAST[0], LAST[1]],
      [LAST[0] - 60, LAST[1] - 14],
    ],
    sc,
    "key",
    71,
    { fruit: 0 },
  );
  x.strokeStyle = S;
  x.lineWidth = 2;
  x.beginPath();
  x.ellipse(LAST[0] - 4, LAST[1] + 12, 13, 11.5, 0.3, 0, TAU);
  x.stroke();
  x.lineWidth = 1.4;
  x.beginPath();
  x.arc(LAST[0] - 12, LAST[1] + 16, 2.2, 0, TAU);
  x.stroke();
}
