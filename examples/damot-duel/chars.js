// Pixel characters for "King of Damot": drawn pixel by pixel (3/4 side view, facing right), one frame per pose,
// packed into an atlas; the billboards take the scene lighting. Sprites step; everything else glides.
import * as THREE from "three";
import { PX, ramp, hex, texOf, billboard, blob } from "./px.js";

export const SPX = 1 / 30; // sprite pixel → metres
const DZ = 0.22;
const R = (cols) => ramp(cols, DZ);
const C = {
  skin: R(["#24120b", "#3e2214", "#5c351f", "#7d4c2c", "#9a6438"]),
  hair: R(["#08060a", "#151017", "#241b22"]),
  beard: R(["#0a0709", "#1a1316", "#2b2124"]),
  white: R(["#7d7466", "#b3aa98", "#dcd3bf", "#f3ecda"]),
  leopard: R(["#5a3812", "#946020", "#c9902e", "#e8bc5a"]),
  red: R(["#3a0a0c", "#6a1416", "#981f1c", "#c2352a"]),
  gold: R(["#4a3208", "#8a6214", "#c99a2e", "#f2d06a"]),
  ochre: R(["#3e2a12", "#6e4c22", "#9c7436", "#c49a52"]),
  monk: R(["#3a2c14", "#6a5226", "#98783c", "#c2a05a"]),
  hide: R(["#2a1a0e", "#4a3018", "#6c4a26"]),
  wood: R(["#1e120a", "#3a2414", "#5a3a1e"]),
  iron: R(["#22242a", "#4a4e58", "#8a909c"]),
  flame: R(["#b3260e", "#ff7a1e", "#ffc04a", "#fff2b0"]),
  green: R(["#0e2a18", "#1e4a2a", "#2e6e3c"]),
  blue: R(["#0e1838", "#1c2e6a", "#2e4a9a"]),
  rope: R(["#3a2c18", "#6a5432", "#9a8050"]),
};
const INK = hex("#120a0c");

// —— A person (p = pose, k = costume) ——
// pose: step 0..3 | null, kneel, sit, bob, arm: low|spear|torch|point|staff|cross|bound|carry|pray|up|reach, blink, look (head up -1..1), mouth
// costume: body (ramp), border (ramp, tibeb hem), cloak ('leopard' | ramp | null), head ('afro'|'crown'|'turban'|'hood'|'scarf'), beard, tall (px)
export const FW = 40,
  FH = 60;
function person(P, E, p, k) {
  const tall = k.tall || 0,
    kn = p.kneel ? 14 : 0,
    sit = p.sit ? 7 : 0,
    by = (p.bob || 0) + kn + sit;
  const top = 21 - tall + by,
    hip = 41 - tall * 0.3 + kn + sit,
    feet = 58;
  const hx = 19,
    hy = 12 - tall + by + (p.look > 0 ? -0 : 0);
  // —— legs ——
  const leg = (x0, y0, x1, y1, sh) => {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0)) | 0;
    for (let i = 0; i <= n; i++) {
      const x = Math.round(x0 + ((x1 - x0) * i) / n),
        y = Math.round(y0 + ((y1 - y0) * i) / n);
      P.rect(x, y, 3, 1, C.skin(sh - (i / n) * 0.15, x, y));
    }
    P.rect(Math.round(x1) - 1, Math.round(y1), 5, 1, C.hide(0.45, 0, 0));
  };
  if (p.sit) {
    leg(15, hip + 1, 24, hip + 2, 0.5);
    leg(24, hip + 2, 24, feet, 0.45);
    leg(18, hip + 1, 27, hip + 3, 0.7);
    leg(27, hip + 3, 28, feet, 0.65);
  } else if (p.kneel) {
    P.rect(11, feet - 2, 14, 3, C.skin(0.4, 0, 0));
    P.rect(22, feet - 6, 4, 6, C.skin(0.6, 0, 0));
  } else {
    const st = p.step ?? -1;
    const L =
      st < 0
        ? [
            [15, 0],
            [21, 0],
          ]
        : [
            [
              [11, 0],
              [25, -1],
            ],
            [
              [15, -1],
              [20, 0],
            ],
            [
              [25, -1],
              [11, 0],
            ],
            [
              [20, 0],
              [15, -1],
            ],
          ][st];
    L.forEach(([lx, ly], i) => leg(lx + 2, hip, lx, feet + ly, i ? 0.7 : 0.45));
  }
  // —— body: robe / shamma (trapezoid with a tibeb border) ——
  const bot = p.kneel
      ? feet - 2
      : p.sit
        ? hip + 4
        : Math.min(feet - 6, hip + 10 + (k.long ? 6 : 0)),
    hem = p.hem || 0;
  const shL = 13,
    shR = 26,
    hmL = p.kneel ? 9 : p.sit ? 12 : 11 - hem,
    hmR = p.kneel ? 29 : p.sit ? 30 : 28 + hem;
  P.poly(
    [
      [shL, top],
      [shR, top],
      [hmR, bot],
      [hmL, bot],
    ],
    (x, y) => {
      const u = (y - top) / Math.max(1, bot - top),
        l = hmL * u + shL * (1 - u),
        r = hmR * u + shR * (1 - u),
        s = (x - l) / Math.max(1, r - l);
      if (k.border && y >= bot - 3 && y < bot - 1)
        return k.border(0.75 - (y === bot - 2 ? 0.25 : 0), x, y);
      let v = 0.7 - s * 0.42 + (1 - u) * 0.1;
      if ((x + (y >> 2)) % 6 === 0 && u > 0.2) v -= 0.14;
      return k.body(v, x, y);
    },
  );
  if (k.sash) P.rect(14, Math.round(top + (hip - top) * 0.62), 13, 2, k.sash(0.6, 0, 0));
  // cloak over the shoulders and back
  if (k.cloak) {
    const cb = Math.round(top + (bot - top) * (k.cloakLen ?? 0.75));
    P.poly(
      [
        [10, top - 1],
        [22, top - 1],
        [19, cb],
        [7, cb + 1],
      ],
      (x, y) => {
        if (k.cloak === "leopard") {
          const cx = Math.floor(x / 3),
            cy = Math.floor((y + (cx % 2) * 1.5) / 3),
            hh = ((cx * 73856093) ^ (cy * 19349663)) >>> 0,
            ox = x - cx * 3,
            oy = y - cy * 3;
          const sp = hh % 5 < 3 && (ox + oy + hh) % 3 !== 0;
          return sp
            ? hex(hh % 7 < 2 ? "#5a3010" : "#22120a")
            : C.leopard(0.8 - (x - 7) * 0.025 - (y - top) * 0.006, x, y);
        }
        return k.cloak(0.6 - (x - 7) * 0.03, x, y);
      },
    );
    if (k.cloak === "leopard")
      for (let x = 10; x < 22; x++) P.set(x, top - 1, C.leopard(0.95, x, 0));
  }
  if (k.collar) {
    P.rect(15, top, 10, 2, C.gold(0.8, 0, 0));
    P.rect(16, top + 2, 8, 1, C.gold(0.5, 0, 0));
  }
  // —— head ——
  const fx = hx + 2,
    fy = hy + 1 - (p.look || 0) * 0.6;
  if (k.head === "afro")
    P.ellipse(hx - 1, hy - 2, 7.5, 7, (x, y, dx, dy) => C.hair(0.6 - dy * 0.3 - dx * 0.2, x, y));
  if (k.head === "turban")
    P.ellipse(hx, hy - 3, 6.8, 5, (x, y, dx, dy) =>
      C.white(0.75 - dy * 0.25 + ((x + y) % 4 === 0 ? -0.15 : 0), x, y),
    );
  if (k.head === "hood")
    P.ellipse(hx - 1, hy - 1, 7.2, 7.4, (x, y, dx, dy) =>
      C.monk(0.68 - dx * 0.2 - dy * 0.25, x, y),
    );
  if (k.head === "scarf") {
    P.ellipse(hx - 1, hy - 1, 7.4, 7.6, (x, y, dx, dy) => C.white(0.8 - dx * 0.2 - dy * 0.2, x, y));
    P.poly(
      [
        [hx - 8, hy],
        [hx - 2, hy + 3],
        [hx - 4, top + 10],
        [hx - 10, top + 8],
      ],
      (x, y) => C.white(0.55, x, y),
    );
  }
  if (k.head === "crown")
    P.ellipse(hx - 1.5, hy - 1, 7, 6.5, (x, y, dx, dy) => C.hair(0.55 - dy * 0.3, x, y));
  P.ellipse(fx, fy, 4.8, 5.2, (x, y, dx, dy) =>
    C.skin(0.62 - dx * 0.12 - dy * 0.32 + (dx > 0.55 ? -0.2 : 0), x, y),
  );
  if (k.head === "afro")
    for (let x = Math.floor(fx - 4); x <= fx + 3; x++)
      P.set(x, Math.floor(fy - 5), C.hair(0.5, x, 0));
  if (k.head === "turban") {
    for (let x = Math.floor(fx - 5); x <= fx + 3; x++) {
      P.set(x, Math.floor(fy - 5), C.white(0.85, x, 0));
      P.set(x, Math.floor(fy - 4), C.white(0.6, x, 1));
    }
  }
  if (k.head === "hood") {
    for (let y = Math.floor(fy - 5); y < fy + 4; y++)
      P.set(Math.floor(fx - 4), y, C.monk(0.35, 0, y));
    for (let x = Math.floor(fx - 4); x <= fx + 3; x++)
      P.set(x, Math.floor(fy - 5), C.monk(0.8, x, 0));
  }
  if (k.head === "scarf") {
    for (let y = Math.floor(fy - 5); y < fy + 5; y++)
      P.set(Math.floor(fx - 4), y, C.white(0.45, 0, y));
    for (let x = Math.floor(fx - 4); x <= fx + 3; x++)
      P.set(x, Math.floor(fy - 5), C.white(0.95, x, 0));
    P.set(Math.floor(fx - 3), Math.floor(fy - 4), C.red(0.7, 0, 0));
  }
  if (k.head === "crown") {
    for (let x = Math.floor(fx - 5); x <= fx + 3; x++) {
      P.set(x, Math.floor(fy - 5), C.gold(0.9, x, 0));
      P.set(x, Math.floor(fy - 4), C.gold(0.55, x, 1));
    }
    const cx = Math.round(fx - 1),
      cy = Math.floor(fy - 8); // the sun disc
    P.ellipse(cx + 0.5, cy + 0.5, 2.6, 2.6, (x, y) => C.gold(0.95, x, y));
    E?.set(cx, cy, C.gold(0.9, 0, 0));
    for (const [dx, dy] of [
      [0, -3],
      [-3, 0],
      [3, 0],
      [-2, -2],
      [2, -2],
    ])
      P.set(cx + dx, cy + dy, C.gold(0.8, 0, 0));
  }
  if (k.beard) {
    P.poly(
      [
        [fx - 3, fy + 1],
        [fx + 4, fy + 1],
        [fx + 4, fy + 4],
        [fx + 1, fy + 7],
        [fx - 3, fy + 5],
      ],
      (x, y) => C.beard(0.6 - (y - fy) * 0.05, x, y),
    );
    P.rect(Math.round(fx + 1), Math.round(fy + 3), 3, 1, C.skin(0.35, 0, 0));
  }
  // eyes, brow, nose
  const ey = Math.round(fy - 0.5);
  if (p.blink || p.closed) {
    P.set(Math.round(fx + 2), ey, C.skin(0.15, 0, 0));
    P.set(Math.round(fx - 1), ey, C.skin(0.15, 0, 0));
  } else {
    P.set(Math.round(fx + 2), ey, INK);
    P.set(Math.round(fx - 1), ey, INK);
    P.set(Math.round(fx + 2), ey - 1, hex("#e8dccb"));
  }
  P.rect(Math.round(fx), ey - 2, 4, 1, C.hair(p.angry ? 0.1 : 0.4, 0, 0));
  if (p.angry) P.set(Math.round(fx + 3), ey - 1, C.hair(0.1, 0, 0));
  P.set(Math.round(fx + 4), ey + 1, C.skin(0.85, 0, 0));
  if (p.mouth) P.rect(Math.round(fx + 1), Math.round(fy + 3), 2, p.mouth, INK);
  // —— arms and props ——
  const arm = p.arm || "low",
    ac = k.arms || C.skin;
  const sl = (pts) =>
    pts.forEach(([x, y]) => {
      P.set(x, y, ac(0.6, x, y));
      P.set(x, y + 1, ac(0.35, x, y));
    });
  const hand = (x, y) => P.rect(x, y, 2, 2, C.skin(0.65, 0, 0));
  const torch = (x, y, lit = 1) => {
    P.line(x, y + 7, x + 1, y, C.wood(0.6, 0, 0));
    P.line(x + 1, y + 7, x + 2, y, C.wood(0.3, 0, 0));
    P.rect(x - 1, y - 1, 4, 2, C.rope(0.6, 0, 0));
    if (lit > 0)
      for (let j = 0; j < 7; j++)
        for (let i = -2; i <= 3; i++) {
          const w = 2.6 * (1 - j / 7);
          if (Math.abs(i - 0.5) <= w) {
            const c = C.flame(0.98 - j * 0.1 - Math.abs(i - 0.5) * 0.12, x + i, y - 2 - j);
            P.set(x + i, y - 2 - j, c);
            E?.set(x + i, y - 2 - j, c);
          }
        }
  };
  const spear = (x, yTop, yBot) => {
    P.line(x, yTop + 4, x, yBot, C.wood(0.55, 0, 0));
    P.poly(
      [
        [x - 1.5, yTop + 4],
        [x + 2.5, yTop + 4],
        [x + 0.5, yTop - 2],
      ],
      (xx, yy) => C.iron(0.8, xx, yy),
    );
  };
  if (arm === "low") {
    sl([
      [25, top + 2],
      [26, top + 4],
      [26, top + 6],
      [26, top + 8],
      [26, top + 10],
    ]);
    hand(25, top + 12);
  }
  if (arm === "spear") {
    sl([
      [25, top + 2],
      [26, top + 4],
      [27, top + 6],
      [27, top + 8],
    ]);
    spear(29, top - 14, feet - 1);
    hand(27, top + 9);
  }
  if (arm === "torch") {
    sl([
      [25, top + 2],
      [27, top + 1],
      [28, top - 1],
      [29, top - 3],
    ]);
    hand(29, top - 5);
    torch(29, top - 11, p.lit ?? 1);
  }
  if (arm === "point") {
    sl([
      [25, top + 2],
      [27, top + 2],
      [29, top + 2],
      [31, top + 2],
      [33, top + 1],
    ]);
    hand(34, top);
  }
  if (arm === "staff") {
    sl([
      [25, top + 2],
      [26, top + 4],
      [27, top + 6],
      [28, top + 7],
    ]);
    P.line(30, top - 10, 30, feet - 1, C.wood(0.55, 0, 0));
    hand(29, top + 8);
    P.rect(29, top - 13, 3, 1, C.gold(0.85, 0, 0));
    P.rect(30, top - 15, 1, 5, C.gold(0.95, 0, 0));
  }
  if (arm === "cross") {
    sl([
      [25, top + 1],
      [26, top - 1],
      [27, top - 3],
      [27, top - 5],
      [28, top - 7],
    ]);
    hand(28, top - 9);
    const cx = 29,
      cy = top - 16;
    for (let i = -3; i <= 3; i++) {
      P.set(cx, cy + i, C.gold(0.9, 0, 0));
      P.set(cx + i, cy - 1, C.gold(0.9, 0, 0));
      E?.set(cx, cy + i, C.gold(0.95, 0, 0));
      E?.set(cx + i, cy - 1, C.gold(0.95, 0, 0));
    }
    for (const [dx, dy] of [
      [0, -4],
      [-4, -1],
      [4, -1],
      [0, 4],
    ]) {
      P.set(cx + dx, cy + dy, C.gold(0.95, 0, 0));
      E?.set(cx + dx, cy + dy, C.gold(0.95, 0, 0));
    }
  }
  if (arm === "bound") {
    sl([
      [25, top + 2],
      [25, top + 5],
      [24, top + 8],
      [23, top + 10],
    ]);
    hand(22, top + 11);
    P.rect(21, top + 11, 4, 1, C.rope(0.7, 0, 0));
    P.line(23, top + 12, 30, top + 18, C.rope(0.5, 0, 0));
  }
  if (arm === "carry") {
    sl([
      [25, top + 3],
      [27, top + 5],
      [29, top + 6],
    ]);
    hand(30, top + 6);
    P.rect(26, top + 1, 10, 5, C.red(0.6, 0, 0));
    P.rect(26, top + 1, 10, 1, C.gold(0.9, 0, 0));
    P.rect(26, top + 5, 10, 1, C.gold(0.6, 0, 0));
    P.rect(30, top + 2, 2, 3, C.gold(0.95, 0, 0));
  }
  if (arm === "pray") {
    sl([
      [25, top + 3],
      [26, top + 5],
      [27, top + 6],
    ]);
    P.rect(27, top + 4, 2, 3, C.skin(0.65, 0, 0));
  }
  if (arm === "up") {
    sl([
      [25, top + 1],
      [26, top - 1],
      [27, top - 3],
      [28, top - 5],
    ]);
    hand(28, top - 7);
  }
  if (arm === "reach") {
    sl([
      [25, top + 2],
      [27, top + 3],
      [29, top + 4],
      [31, top + 5],
    ]);
    hand(32, top + 5);
  }
  if (arm === "rest") {
    sl([
      [25, top + 3],
      [27, top + 6],
      [29, top + 8],
    ]);
    hand(30, top + 9);
  }
  if (!p.kneel && !["bound", "carry"].includes(arm)) P.set(12, top + 10, C.skin(0.3, 0, 0));
}

// —— Costumes ——
export const COSTUME = {
  king: {
    body: C.red,
    border: C.gold,
    cloak: "leopard",
    cloakLen: 0.9,
    head: "crown",
    beard: true,
    tall: 3,
    collar: true,
    long: true,
  },
  raider: { body: C.white, border: C.red, sash: C.red, head: "afro", beard: false },
  raider2: { body: C.ochre, border: C.hide, sash: C.hide, head: "afro", beard: true },
  guard: { body: C.white, border: C.red, cloak: C.red, cloakLen: 0.45, head: "afro", beard: true },
  woman: { body: C.white, border: C.green, head: "scarf", long: true },
  monk: {
    body: C.monk,
    border: C.ochre,
    cloak: C.monk,
    cloakLen: 0.8,
    head: "hood",
    beard: true,
    long: true,
    arms: C.monk,
  },
  priest: { body: C.white, border: C.blue, head: "turban", beard: true, long: true },
};

// —— The archangel: a larger sprite with wings, halo and a raised sword ——
export const AW = 72,
  AH = 80;
function angel(P, E, p) {
  const up = p.wing === 1,
    cx = 36,
    top = 30;
  // wings: layered feathers fanning from the shoulder
  const W = up
    ? [
        [-58, 26],
        [-40, 24],
        [-22, 22],
        [-8, 20],
      ]
    : [
        [-30, 20],
        [-14, 18],
        [0, 16],
        [12, 14],
      ];
  for (const side of [0, 1]) {
    const sx = side ? cx + 4 : cx - 4,
      flip = side ? 1 : -1;
    W.forEach(([ang, len], i) => {
      const a = (ang * Math.PI) / 180,
        ex = sx + Math.cos(a) * len * flip,
        ey = top + 2 + Math.sin(a) * len * (up ? 1 : -1) * -1;
      for (let s = 0; s <= 1; s += 0.04) {
        const x = sx + (ex - sx) * s,
          y = top + 2 + (ey - top - 2) * s,
          w = 3.2 * (1 - s * 0.6);
        for (let d = -w; d <= w; d++)
          P.set(
            x,
            y + d,
            (side ? C.white : C.gold)(
              0.9 - i * 0.1 - s * 0.15 + (d > 0 ? -0.2 : 0),
              Math.round(x),
              Math.round(y + d),
            ),
          );
      }
    });
  }
  // halo
  for (let a = 0; a < 6.283; a += 0.05) {
    const x = cx + Math.cos(a) * 8.5,
      y = top - 12 + Math.sin(a) * 8.5;
    P.set(x, y, C.gold(0.95, 0, 0));
    E.set(x, y, C.gold(0.95, 0, 0));
  }
  P.ellipse(cx, top - 12, 7.6, 7.6, (x, y) => {
    const c = C.gold(0.55, x, y);
    E.set(x, y, [120, 90, 30]);
    return c;
  });
  // head
  P.ellipse(cx - 1, top - 14, 5.5, 5, (x, y, dx, dy) => C.hair(0.6 - dy * 0.3, x, y));
  P.ellipse(cx + 1, top - 12, 4.4, 4.8, (x, y, dx, dy) => C.skin(0.68 - dx * 0.1 - dy * 0.3, x, y));
  P.set(cx + 3, top - 13, INK);
  P.set(cx, top - 13, INK);
  // robe + red mantle
  P.poly(
    [
      [cx - 6, top - 6],
      [cx + 7, top - 6],
      [cx + 11, top + 36],
      [cx - 10, top + 36],
    ],
    (x, y) => C.white(0.85 - (x - cx + 10) * 0.012 + ((x + y) % 7 === 0 ? -0.15 : 0), x, y),
  );
  P.poly(
    [
      [cx - 7, top - 6],
      [cx + 1, top - 6],
      [cx - 3, top + 26],
      [cx - 12, top + 30],
    ],
    (x, y) => C.red(0.65 - (y - top) * 0.006, x, y),
  );
  P.rect(cx - 6, top - 6, 13, 2, C.gold(0.85, 0, 0));
  P.rect(cx - 9, top + 34, 20, 2, C.gold(0.7, 0, 0));
  // raised sword (glowing)
  P.rect(cx + 7, top - 4, 2, 2, C.skin(0.65, 0, 0));
  for (let i = 0; i < 26; i++) {
    const x = cx + 8 + Math.round(i * 0.25),
      y = top - 6 - i;
    P.set(x, y, C.white(0.98, 0, 0));
    E.set(x, y, [255, 235, 190]);
    P.set(x + 1, y, C.white(0.7, 0, 0));
  }
  P.rect(cx + 5, top - 6, 7, 1, C.gold(0.9, 0, 0));
}

// —— Small banner-bearer for the map (emperor's host) ——
export const BW = 14,
  BH = 22;
function bearer(P, E, p) {
  P.rect(5, 9, 4, 8, C.white(0.7, 0, 0));
  P.rect(5, 15, 4, 1, C.red(0.6, 0, 0));
  P.ellipse(7, 6, 2.2, 2.4, (x, y) => C.skin(0.5, x, y));
  P.rect(5 + (p.step ? 1 : 0), 17, 1, 4, C.skin(0.4, 0, 0));
  P.rect(8 - (p.step ? 1 : 0), 17, 1, 4, C.skin(0.4, 0, 0));
  P.line(10, 1, 10, 20, C.wood(0.6, 0, 0));
  P.rect(11, 1, 3, 3, C.red(0.8, 0, 0));
  P.rect(11, 4, 3, 2, C.gold(0.8, 0, 0));
  P.rect(11, 6, 3, 2, C.green(0.8, 0, 0));
}

// —— Atlases ——
function atlas(table, draw, fw, fh, k) {
  const names = Object.keys(table),
    n = names.length;
  const P = new PX(fw * n, fh),
    E = new PX(fw * n, fh);
  names.forEach((name, i) => {
    const p1 = new PX(fw, fh),
      e1 = new PX(fw, fh);
    draw(p1, e1, table[name], k);
    p1.outline(0.3, [18, 10, 12]);
    for (let y = 0; y < fh; y++)
      for (let x = 0; x < fw; x++) {
        const c = p1.get(x, y);
        if (c) P.set(i * fw + x, y, c);
        const e = e1.get(x, y);
        if (e) E.set(i * fw + x, y, e);
      }
  });
  const tex = texOf(P.done()),
    em = texOf(E.done());
  for (const t of [tex, em]) t.repeat.set(1 / n, 1);
  return { tex, em, names, n, canvas: P.c };
}
const WALK = (o) => ({
  w0: { step: 0, ...o, hem: 1 },
  w1: { step: 1, ...o, bob: -1 },
  w2: { step: 2, ...o, hem: -1 },
  w3: { step: 3, ...o, bob: -1 },
});
const RUN = (o) => ({
  r0: { step: 0, ...o, hem: 2 },
  r1: { step: 1, ...o, bob: -2 },
  r2: { step: 2, ...o, hem: -1 },
  r3: { step: 3, ...o, bob: -2 },
});
export const POSES = {
  king: {
    sit: { sit: 1, arm: "rest" },
    sit1: { sit: 1, arm: "rest", bob: 1 },
    sitBlink: { sit: 1, arm: "rest", blink: 1 },
    sitTalk: { sit: 1, arm: "point", angry: 1, mouth: 1 },
    sitAngry: { sit: 1, arm: "rest", angry: 1 },
    stand: { arm: "low" },
    standUp: { arm: "low", look: 1 },
    kneel: { kneel: 1, arm: "pray", closed: 1 },
    kneelUp: { kneel: 1, arm: "pray", look: 1 },
  },
  raider: {
    idle: { arm: "torch" },
    idle1: { arm: "torch", bob: 1 },
    ...RUN({ arm: "torch" }),
    spear: { arm: "spear" },
    spear1: { arm: "spear", bob: 1 },
    ...WALK({ arm: "spear" }),
    fear: { arm: "up", look: 1, mouth: 2 },
  },
  woman: {
    idle: { arm: "low" },
    idle1: { arm: "low", bob: 1 },
    kneel: { kneel: 1, arm: "bound", look: -1 },
    kneelUp: { kneel: 1, arm: "bound", look: 1 },
    freed: { kneel: 1, arm: "up", look: 1 },
    stand: { arm: "pray", look: 1 },
    blink: { arm: "low", blink: 1 },
  },
  monk: {
    idle: { arm: "staff" },
    idle1: { arm: "staff", bob: 1 },
    blink: { arm: "staff", blink: 1 },
    ...WALK({ arm: "staff" }),
    talk: { arm: "staff", mouth: 1 },
    cross: { arm: "cross", look: 1 },
    cross1: { arm: "cross", look: 1, bob: 1 },
  },
  priest: {
    idle: { arm: "pray" },
    idle1: { arm: "pray", bob: 1 },
    sad: { arm: "pray", look: -1 },
    ...WALK({ arm: "carry" }),
    carry: { arm: "carry" },
    p0: { step: 0, arm: "pray", hem: 1 },
    p1: { step: 1, arm: "pray", bob: -1 },
    p2: { step: 2, arm: "pray", hem: -1 },
    p3: { step: 3, arm: "pray", bob: -1 },
  },
  guard: {
    idle: { arm: "spear" },
    idle1: { arm: "spear", bob: 1 },
    blink: { arm: "spear", blink: 1 },
    kneel: { kneel: 1, arm: "pray", closed: 1 },
  },
};
const _cache = {};
export function makeChar(kind, costume = kind) {
  const key = kind + ":" + costume;
  const A = _cache[key] || (_cache[key] = atlas(POSES[kind], person, FW, FH, COSTUME[costume]));
  const tex = A.tex.clone(),
    em = A.em.clone();
  tex.needsUpdate = em.needsUpdate = true;
  const mesh = billboard(tex, FW * SPX, FH * SPX, { em, emCol: "#ffffff", emI: 1.5 });
  const root = new THREE.Group();
  root.add(mesh);
  root.userData.char = kind;
  const sh = blob(0.45, 0.5);
  sh.position.y = 0.015;
  root.add(sh);
  return {
    root,
    mesh,
    names: A.names,
    frame(name) {
      const i = A.names.indexOf(name);
      if (i < 0) throw new Error(kind + " frame " + name);
      tex.offset.x = em.offset.x = i / A.n;
    },
    face(cam, flip = false) {
      root.rotation.y = Math.atan2(
        cam.position.x - root.position.x,
        cam.position.z - root.position.z,
      );
      mesh.scale.x = flip ? -1 : 1;
    },
    // a point on the sprite (pixel coords in the frame) → world
    at(px, py, flip = false) {
      const v = new THREE.Vector3((px - FW / 2) * SPX * (flip ? -1 : 1), (FH - py) * SPX, 0.08);
      v.applyAxisAngle(new THREE.Vector3(0, 1, 0), root.rotation.y);
      return v.add(root.position);
    },
  };
}
export function makeAngel() {
  const A = atlas({ up: { wing: 1 }, down: { wing: 0 } }, angel, AW, AH);
  const mesh = billboard(A.tex, AW * SPX * 1.15, AH * SPX * 1.15, {
    em: A.em,
    emCol: "#ffffff",
    emI: 1.2,
    shadow: true,
  });
  const root = new THREE.Group();
  root.add(mesh);
  return {
    root,
    mesh,
    frame(n) {
      A.tex.offset.x = A.em.offset.x = A.names.indexOf(n) / A.n;
    },
    face(cam) {
      root.rotation.y = Math.atan2(
        cam.position.x - root.position.x,
        cam.position.z - root.position.z,
      );
    },
  };
}
export function bearerTex() {
  return atlas({ a: { step: 0 }, b: { step: 1 } }, bearer, BW, BH);
}
