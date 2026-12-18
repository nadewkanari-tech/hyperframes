/* oxlint-disable */
// Classic browser scripts loaded in order by index.html: they share globals across files, so lint rules for modules do not apply.
"use strict";
// Figures painted the way Ethiopian church manuscripts paint people: frontal bodies, large almond eyes, striped hems,
// flat pigment with an inner rim, firm ink, white-lead dots. One function draws everyone; each person is a fixed
// costume (CAST) so the clothes never change between shots. Units: a standing figure is ~300 tall, feet at (0,0).

function paint(g, path, fill, rim, rimW = 6, lw = 2.4) {
  g.fillStyle = fill;
  g.fill(path);
  if (rim) rimShade(g, path, rim, rimW);
  maskErase(g, path);
  if (lw) ink(g, path, lw);
}

const SKIN = ["#7a4a2b", "#4f2c16", "#a36a43"];
const LINEN = ["#efe6d0", "#c4b48f", "#fffaf0"];
const PURP = ["#5d2e7c", "#3a1653", "#9473b4"];
const GREEN = [VERD, VERD_D, VERD_L];
const INDIGO = ["#2c3a78", "#1a2452", "#5d6db0"];

const CAST = {
  yek: {
    skin: SKIN,
    beard: "short",
    hair: "natural",
    robe: LINEN,
    hem: VERM,
    cloak: GREEN,
    cloakGold: true,
    sword: true,
  },
  yekC: {
    skin: SKIN,
    beard: "short",
    hair: "crown",
    robe: LINEN,
    hem: VERM,
    cloak: GREEN,
    cloakGold: true,
    sword: true,
  },
  zag: {
    skin: ["#83522f", "#55301a", "#ad7349"],
    beard: "grey",
    hair: "dome",
    robe: PURP,
    crosses: true,
    cloak: null,
  },
  abbot: {
    skin: ["#6c3f22", "#462512", "#97603b"],
    beard: "white",
    hair: "cap",
    robe: [OCHRE, OCHRE_D, OCHRE_L],
    cloak: null,
  },
  priest: { skin: SKIN, beard: "short", hair: "turban", robe: LINEN, hem: ULTRA, cloak: null },
  mason: {
    skin: ["#6f4124", "#47260f", "#99613a"],
    beard: null,
    hair: "natural",
    robe: LINEN,
    short: true,
  },
  solG: { skin: SKIN, beard: "short", hair: "natural", robe: LINEN, sash: GREEN, short: true },
  solP: {
    skin: ["#83522f", "#55301a", "#ad7349"],
    beard: "short",
    hair: "natural",
    robe: LINEN,
    sash: PURP,
    short: true,
  },
  shewa: {
    skin: ["#6c3f22", "#462512", "#97603b"],
    beard: "short",
    hair: "wturban",
    robe: INDIGO,
    cloak: null,
  },
  solomon: {
    skin: SKIN,
    beard: "long",
    hair: "crown",
    robe: [VERM, VERM_D, VERM_L],
    cloak: [ULTRA, ULTRA_D, LAPIS_L],
    cloakGold: true,
  },
  sheba: {
    skin: ["#86532f", "#58321a", "#b0774c"],
    beard: null,
    hair: "crownveil",
    robe: [ULTRA, ULTRA_D, LAPIS_L],
    cloak: [VERM, VERM_D, VERM_L],
    cloakGold: true,
  },
  aksum: {
    skin: SKIN,
    beard: "short",
    hair: "crown",
    robe: [AZUR, AZUR_D, AZUR_L],
    cloak: [VERM, VERM_D, VERM_L],
    cloakGold: true,
  },
};

// ---------------------------------------------------------------- arms: angles in radians from hanging straight down, + = away from the body
function armPts(side, a1, a2, sh) {
  const sx = side * 30,
    sy = -222 + sh,
    L1 = 58,
    L2 = 54;
  const ex = sx + side * Math.sin(a1) * L1,
    ey = sy + Math.cos(a1) * L1;
  const b = a1 + a2,
    hx = ex + side * Math.sin(b) * L2,
    hy = ey + Math.cos(b) * L2;
  return { s: [sx, sy], e: [ex, ey], h: [hx, hy], ang: Math.atan2(hy - ey, hx - ex) };
}

// ---------------------------------------------------------------- the face, frontal (Ethiopian manuscript type): oval, big almond eyes
function face(g, F, cx, cy, o) {
  const sk = F.skin,
    look = o.look ?? 0,
    blink = o.blink ?? 0;
  const head = P2((q) => q.ellipse(cx, cy, 25, 31, 0, 0, TAU));
  // hair behind / beard
  if (F.hair === "natural" || F.hair === "crown" || F.hair === "dome") {
    const hp = P2((q) => q.ellipse(cx, cy - 7, 30, 33, 0, 0, TAU));
    paint(g, hp, "#1a110b", "#000", 3, 2.2);
  }
  if (F.hair === "crownveil") {
    const v = P2((q) => {
      q.moveTo(cx - 30, cy - 20);
      q.bezierCurveTo(cx - 44, cy + 10, cx - 46, cy + 50, cx - 40, cy + 62);
      q.lineTo(cx + 40, cy + 62);
      q.bezierCurveTo(cx + 46, cy + 50, cx + 44, cy + 10, cx + 30, cy - 20);
      q.closePath();
    });
    paint(g, v, "#1a110b", "#000", 3, 2.2);
    g.strokeStyle = "rgba(255,252,240,.35)";
    g.lineWidth = 1.4;
    for (const sd of [-1, 1])
      for (let k = 0; k < 4; k++) {
        g.beginPath();
        g.moveTo(cx + sd * (30 + k * 3), cy - 6 + k * 16);
        g.lineTo(cx + sd * (36 + k * 2), cy + 2 + k * 16);
        g.stroke();
      }
  }
  const neck = P2((q) => q.rect(cx - 10, cy + 20, 20, 22));
  paint(g, neck, sk[1], null, 0, 0);
  paint(g, head, sk[0], sk[1], 5, 2.4);
  if (F.beard) {
    const col = F.beard === "grey" ? "#bdb6ab" : F.beard === "white" ? "#f1ece2" : "#1d120c",
      len = F.beard === "long" ? 34 : F.beard === "short" ? 12 : 22;
    const bd = P2((q) => {
      q.moveTo(cx - 24, cy - 2);
      q.bezierCurveTo(cx - 24, cy + 20 + len * 0.4, cx - 12, cy + 30 + len, cx, cy + 32 + len);
      q.bezierCurveTo(cx + 12, cy + 30 + len, cx + 24, cy + 20 + len * 0.4, cx + 24, cy - 2);
      q.bezierCurveTo(cx + 18, cy + 16, cx + 10, cy + 12, cx, cy + 14);
      q.bezierCurveTo(cx - 10, cy + 12, cx - 18, cy + 16, cx - 24, cy - 2);
      q.closePath();
    });
    paint(g, bd, col, F.beard === "short" || F.beard === "long" ? "#000" : "#8f887d", 3, 2);
    if (F.beard !== "short" && F.beard !== "long") {
      g.strokeStyle = "rgba(120,110,100,.6)";
      g.lineWidth = 1.2;
      for (let k = -2; k <= 2; k++) {
        g.beginPath();
        g.moveTo(cx + k * 6, cy + 16);
        g.quadraticCurveTo(cx + k * 7, cy + 26 + len * 0.5, cx + k * 4, cy + 28 + len);
        g.stroke();
      }
    }
  }
  // brows joined to the long nose, almond eyes with pupils to one side
  g.strokeStyle = INK;
  g.lineWidth = 2.1;
  g.lineCap = "round";
  g.beginPath();
  g.moveTo(cx - 19, cy - 13);
  g.quadraticCurveTo(cx - 10, cy - 19, cx - 2, cy - 12);
  g.lineTo(cx - 2, cy + 6);
  g.quadraticCurveTo(cx + 1, cy + 9, cx + 5, cy + 6);
  g.stroke();
  g.beginPath();
  g.moveTo(cx + 19, cy - 13);
  g.quadraticCurveTo(cx + 10, cy - 19, cx + 3, cy - 13);
  g.stroke();
  for (const sd of [-1, 1]) {
    const ex = cx + sd * 10.5,
      ey = cy - 5,
      hw = 8.5,
      hh = 5.2 * (1 - blink * 0.9);
    const eye = P2((q) => {
      q.moveTo(ex - hw, ey);
      q.quadraticCurveTo(ex, ey - hh * 1.5, ex + hw, ey);
      q.quadraticCurveTo(ex, ey + hh * 1.3, ex - hw, ey);
      q.closePath();
    });
    g.fillStyle = WHITE;
    g.fill(eye);
    maskErase(g, eye);
    if (blink < 0.7) {
      g.save();
      g.clip(eye);
      g.fillStyle = "#120a05";
      g.beginPath();
      g.arc(ex + look * 3.6, ey + 0.3, 4.1, 0, TAU);
      g.fill();
      g.restore();
    }
    g.strokeStyle = INK;
    g.lineWidth = 1.9;
    g.stroke(eye);
  }
  g.strokeStyle = F.beard ? "#b8664c" : "#5a2a18";
  g.lineWidth = 2.4;
  g.beginPath();
  g.moveTo(cx - 5, cy + 16 + (o.mouth || 0));
  g.quadraticCurveTo(cx, cy + 18 + (o.mouth || 0) * 2, cx + 5, cy + 16 + (o.mouth || 0));
  g.stroke();
  hiLine(
    g,
    [
      [cx - 18, cy - 20],
      [cx - 22, cy - 4],
    ],
    1.5,
    0.45,
  );
  // head-dress
  if (F.hair === "natural") {
    const hp = P2((q) => {
      q.moveTo(cx - 26, cy - 10);
      q.bezierCurveTo(cx - 30, cy - 44, cx + 30, cy - 44, cx + 26, cy - 10);
      q.bezierCurveTo(cx + 18, cy - 24, cx - 18, cy - 24, cx - 26, cy - 10);
      q.closePath();
    });
    paint(g, hp, "#1a110b", null, 0, 2);
    g.fillStyle = "rgba(255,252,240,.35)";
    for (let k = 0; k < 9; k++) {
      g.beginPath();
      g.arc(cx - 18 + k * 4.5, cy - 30 - Math.sin((k / 8) * Math.PI) * 6, 1.1, 0, TAU);
      g.fill();
    }
  }
  if (F.hair === "crown" || F.hair === "crownveil") crownOf(g, cx, cy - 26, o.crownK ?? 1);
  if (F.hair === "dome") domeCrown(g, cx, cy - 22);
  if (F.hair === "cap") {
    const c = P2((q) => {
      q.moveTo(cx - 28, cy - 12);
      q.bezierCurveTo(cx - 30, cy - 52, cx + 30, cy - 52, cx + 28, cy - 12);
      q.closePath();
    });
    paint(g, c, OCHRE, OCHRE_D, 5, 2.2);
    hiLine(
      g,
      [
        [cx - 18, cy - 32],
        [cx, cy - 40],
      ],
      1.6,
      0.6,
    );
  }
  if (F.hair === "turban" || F.hair === "wturban") {
    const c = P2((q) => {
      q.moveTo(cx - 29, cy - 10);
      q.bezierCurveTo(cx - 36, cy - 58, cx + 36, cy - 58, cx + 29, cy - 10);
      q.bezierCurveTo(cx + 14, cy - 18, cx - 14, cy - 18, cx - 29, cy - 10);
      q.closePath();
    });
    paint(g, c, WHITE, "#d0c6ae", 5, 2.2);
    g.strokeStyle = "#b9ad92";
    g.lineWidth = 1.4;
    for (const k of [0, 1, 2]) {
      g.beginPath();
      g.moveTo(cx - 26, cy - 18 - k * 9);
      g.quadraticCurveTo(cx, cy - 30 - k * 9, cx + 26, cy - 18 - k * 9);
      g.stroke();
    }
  }
}
function crownOf(g, cx, cy, k = 1) {
  // a gold Ethiopian crown: a band with a raised centre and a small cross
  if (k <= 0) return;
  g.save();
  g.globalAlpha = clamp(k * 1.5);
  const c = P2((q) => {
    q.moveTo(cx - 26, cy + 8);
    q.lineTo(cx - 28, cy - 14);
    q.lineTo(cx - 16, cy - 8);
    q.lineTo(cx - 9, cy - 24);
    q.lineTo(cx, cy - 16);
    q.lineTo(cx + 9, cy - 24);
    q.lineTo(cx + 16, cy - 8);
    q.lineTo(cx + 28, cy - 14);
    q.lineTo(cx + 26, cy + 8);
    q.closePath();
  });
  leaf(g, c, [cx - 30, cy - 30, 60, 40], { lw: 2, rimW: 3 });
  const cr = P2((q) => {
    q.rect(cx - 2.4, cy - 40, 4.8, 18);
    q.rect(cx - 7, cy - 35, 14, 4.6);
  });
  leaf(g, cr, [cx - 8, cy - 41, 16, 20], { lw: 1.6, rimW: 1.5 });
  g.fillStyle = VERM;
  for (const dx of [-14, 0, 14]) {
    g.beginPath();
    g.arc(cx + dx, cy + 1, 3, 0, TAU);
    g.fill();
  }
  pearls(g, cx, cy + 210, 214, 9, 1.4, 0.9, -Math.PI / 2 - 0.12, -Math.PI / 2 + 0.12);
  gpush(cx, cy - 8, 40, 1);
  g.restore();
}
function domeCrown(g, cx, cy) {
  // the Zagwe king's tall domed crown
  const c = P2((q) => {
    q.moveTo(cx - 27, cy + 8);
    q.bezierCurveTo(cx - 34, cy - 30, cx - 18, cy - 62, cx, cy - 64);
    q.bezierCurveTo(cx + 18, cy - 62, cx + 34, cy - 30, cx + 27, cy + 8);
    q.closePath();
  });
  leaf(g, c, [cx - 34, cy - 66, 68, 76], { lw: 2.2, rimW: 4 });
  g.save();
  g.clip(c);
  g.strokeStyle = "rgba(100,54,6,.55)";
  g.lineWidth = 1.6;
  for (const y of [-6, -24, -42]) {
    g.beginPath();
    g.moveTo(cx - 40, cy + y);
    g.quadraticCurveTo(cx, cy + y - 6, cx + 40, cy + y);
    g.stroke();
  }
  g.restore();
  g.fillStyle = VERM;
  for (const [dx, dy] of [
    [-12, -14],
    [12, -14],
    [0, -34],
  ]) {
    g.beginPath();
    g.arc(cx + dx, cy + dy, 3.6, 0, TAU);
    g.fill();
  }
  const cr = P2((q) => {
    q.rect(cx - 2.5, cy - 84, 5, 22);
    q.rect(cx - 8, cy - 78, 16, 5);
  });
  leaf(g, cr, [cx - 9, cy - 85, 18, 24], { lw: 1.6, rimW: 1.5 });
  gpush(cx, cy - 30, 50, 1);
}

// ---------------------------------------------------------------- props
function handCross(g, x, y, gold, s = 1) {
  const p = P2((q) => {
    const k = 13 * s;
    q.rect(x - 2.5 * s, y - 3 * k, 5 * s, 3 * k);
    q.arc(x, y - 3 * k - 9 * s, 9 * s, 0, TAU);
    for (const a of [0, Math.PI / 2, Math.PI, -Math.PI / 2])
      (q.moveTo(x + Math.cos(a) * 16 * s + 4 * s, y - 3 * k - 9 * s + Math.sin(a) * 16 * s),
        q.arc(x + Math.cos(a) * 16 * s, y - 3 * k - 9 * s + Math.sin(a) * 16 * s, 4 * s, 0, TAU));
  });
  if (gold) {
    leaf(g, p, [x - 22 * s, y - 80 * s, 44 * s, 82 * s], { lw: 1.8, rimW: 2 });
    gpush(x, y - 48 * s, 30 * s, 1);
  } else paint(g, p, WOOD, WOOD_D, 3, 1.8);
}
function sword(g, x, y, ang, len = 120, gold = true) {
  // a curved shotel-like blade from the hand
  g.save();
  g.translate(x, y);
  g.rotate(ang);
  const b = P2((q) => {
    q.moveTo(0, -3);
    q.bezierCurveTo(len * 0.4, -6, len * 0.8, -len * 0.12, len, -len * 0.32);
    q.bezierCurveTo(len * 0.78, -len * 0.06, len * 0.4, 4, 0, 4);
    q.closePath();
  });
  paint(g, b, "#d9dde4", "#8d939e", 3, 2);
  hiLine(
    g,
    [
      [10, -1],
      [len * 0.5, -4],
      [len * 0.9, -len * 0.25],
    ],
    1.4,
    0.9,
  );
  const hilt = P2((q) => q.rect(-22, -5, 22, 10));
  if (gold)
    leafCord(
      g,
      polyPath([
        [-22, 0],
        [0, 0],
      ]),
      9,
      { ink: 2 },
    );
  else paint(g, hilt, WOOD, WOOD_D, 2, 1.8);
  g.restore();
}
function spear(g, x, y, ang, len = 230) {
  g.save();
  g.translate(x, y);
  g.rotate(ang);
  const sh = polyPath([
    [-len * 0.35, 0],
    [len * 0.65, 0],
  ]);
  g.lineCap = "round";
  g.strokeStyle = INK;
  g.lineWidth = 8;
  g.stroke(sh);
  g.strokeStyle = WOOD;
  g.lineWidth = 4.5;
  g.stroke(sh);
  const tip = P2((q) => {
    q.moveTo(len * 0.65 - 4, -6);
    q.lineTo(len * 0.65 + 34, 0);
    q.lineTo(len * 0.65 - 4, 6);
    q.closePath();
  });
  paint(g, tip, "#d9dde4", "#8d939e", 2, 1.8);
  g.restore();
}
function shield(g, x, y, r, col) {
  // round hide shield with a boss
  const s = P2((q) => q.arc(x, y, r, 0, TAU));
  paint(g, s, "#8a5a32", "#5e3a1c", 6, 2.4);
  const ring = P2((q) => q.arc(x, y, r * 0.72, 0, TAU));
  g.strokeStyle = col || VERM;
  g.lineWidth = 5;
  g.stroke(ring);
  ink(g, ring, 1.2);
  const boss = P2((q) => q.arc(x, y, r * 0.22, 0, TAU));
  paint(g, boss, "#a7744a", "#6d4523", 3, 2);
  pearls(g, x, y, r * 0.86, 14, 1.6, 0.8);
}
function sistrum(g, x, y) {
  const p = P2((q) => {
    q.moveTo(x - 9, y - 6);
    q.bezierCurveTo(x - 12, y - 40, x + 12, y - 40, x + 9, y - 6);
  });
  g.lineWidth = 3;
  g.strokeStyle = INK;
  g.stroke(p);
  leafCord(g, p, 3.5, { ink: 1.5 });
  g.strokeStyle = INK;
  g.lineWidth = 1.5;
  for (const k of [0, 1, 2]) {
    g.beginPath();
    g.moveTo(x - 10, y - 14 - k * 7);
    g.lineTo(x + 10, y - 14 - k * 7);
    g.stroke();
  }
  paint(
    g,
    P2((q) => q.rect(x - 2, y - 6, 4, 22)),
    WOOD,
    null,
    0,
    1.4,
  );
}

// ---------------------------------------------------------------- the figure
// P: {x, y, s, dir, sh (shoulder drop: seat/kneel), seat 0..1, kneel 0..1, step -1..1 (walk phase), run 0..1,
//     arms: [[a1,a2] left, [a1,a2] right], look -1..1, blink, lay (layers 0..1: gold, colour, ink), props:{right:'sword'|..., left:...}}
function figure(g, F, P) {
  const s = P.s ?? 1,
    dir = P.dir ?? 1,
    lay = P.lay ?? 1,
    la = clamp(lay * 3),
    lb = clamp(lay * 3 - 1),
    lc = clamp(lay * 3 - 2);
  if (lay <= 0) return;
  const seat = P.seat || 0,
    kneel = P.kneel || 0,
    drop = seat * 78 + kneel * 104,
    step = P.step || 0,
    run = P.run || 0;
  const [A0, A1] = P.arms || [
    [0.12, 0.1],
    [0.12, 0.1],
  ];
  g.save();
  g.translate(P.x, P.y);
  g.scale(dir * s, s);
  if (P.lean) g.rotate(P.lean);
  const sh = drop,
    L = armPts(-1, A0[0], A0[1], sh),
    R = armPts(1, A1[0], A1[1], sh);
  const short = F.short,
    hemY = short ? -86 + (kneel ? 40 : 0) : -6,
    hw = short ? 40 : 52 + seat * 22 + kneel * 26;
  // underdrawing layer (lay < 1/3): only a faint brown sketch of the outline (used for the unknown parents)
  if (P.sketch) {
    g.setLineDash([6, 7]);
    g.strokeStyle = "rgba(92,58,30,.75)";
    g.lineWidth = 2.2;
    g.beginPath();
    g.ellipse(0, -262 + sh, 26, 32, 0, 0, TAU);
    g.stroke();
    g.beginPath();
    g.moveTo(-32, -222 + sh);
    g.bezierCurveTo(-42, -150 + sh, -50, -60, -54, -6);
    g.lineTo(54, -6);
    g.bezierCurveTo(50, -60, 42, -150 + sh, 32, -222 + sh);
    g.closePath();
    g.stroke();
    g.setLineDash([]);
    g.restore();
    return;
  }
  if (lb > 0) {
    g.save();
    g.globalAlpha = lb;
    // feet / legs
    const fx = [-14 + step * 10, 14 - step * 10];
    if (short) {
      for (const sd of [0, 1]) {
        const ph = sd ? -step : step,
          kx = (sd ? 12 : -12) + ph * 18 * (1 + run),
          lift = Math.max(0, -ph) * 22 * run;
        const leg = tubePath(
          [
            [sd ? 11 : -11, hemY + 10],
            [kx, -46 - lift * 0.5],
            [kx + ph * 6, -4 - lift],
          ],
          [20, 17, 14],
        );
        paint(g, leg, F.skin[0], F.skin[1], 3, 2.2);
        const ft = P2((q) => q.ellipse(kx + ph * 6 + 8 * dir, -2 - lift, 13, 5, 0, 0, TAU));
        paint(g, ft, F.skin[1], null, 0, 1.6);
      }
    } else if (!kneel)
      for (const k of [0, 1]) {
        const ft = P2((q) => q.ellipse(fx[k], 0, 14, 6, 0, 0, TAU));
        paint(g, ft, F.skin[1], null, 0, 1.8);
      }
    // cloak behind (back part)
    if (F.cloak) {
      const ck = P2((q) => {
        q.moveTo(-34, -226 + sh);
        q.bezierCurveTo(-62, -170 + sh, -72, -80, -70 - step * 6, hemY - 4 + (kneel ? 0 : 0));
        q.lineTo(70 + step * 6, hemY - 4);
        q.bezierCurveTo(72, -80, 62, -170 + sh, 34, -226 + sh);
        q.closePath();
      });
      paint(g, ck, F.cloak[1], "#00000033", 3, 2.2);
    }
    // robe
    const robe = P2((q) => {
      q.moveTo(-30, -228 + sh);
      q.bezierCurveTo(-38, -170 + sh, -44 - seat * 10, -90, -hw - step * 6, hemY);
      q.bezierCurveTo(-hw * 0.4, hemY + 6, hw * 0.4, hemY + 6, hw + step * 6, hemY);
      q.bezierCurveTo(44 + seat * 10, -90, 38, -170 + sh, 30, -228 + sh);
      q.closePath();
    });
    paint(g, robe, F.robe[0], F.robe[1], 9, 0);
    g.save();
    g.clip(robe);
    if (F.hem) {
      g.fillStyle = F.hem;
      g.fillRect(-90, hemY - 18, 180, 9);
      g.fillRect(-4, -226 + sh, 8, 40);
    }
    if (F.crosses) {
      for (let yy = -200 + sh; yy < hemY - 10; yy += 34)
        for (let xx = -60 + (((yy / 34) | 0) % 2) * 17; xx < 60; xx += 34) {
          const c = P2((q) => {
            q.rect(xx - 1.6, yy - 7, 3.2, 14);
            q.rect(xx - 7, yy - 1.6, 14, 3.2);
          });
          g.fillStyle = "#d9a94a";
          g.fill(c);
        }
    }
    if (F.robe[0] === LINEN[0]) {
      g.strokeStyle = "rgba(160,140,100,.5)";
      g.lineWidth = 1.6;
      for (const k of [-2, -1, 1, 2]) {
        g.beginPath();
        g.moveTo(k * 9, -190 + sh);
        g.quadraticCurveTo(k * 14, -100, k * 22, hemY);
        g.stroke();
      }
    }
    g.restore();
    ink(g, robe, 2.4);
    if (F.sash) {
      const sa = P2((q) => {
        q.moveTo(-30, -222 + sh);
        q.lineTo(-18, -222 + sh);
        q.lineTo(38, -128 + sh * 0.5);
        q.lineTo(36, -112 + sh * 0.5);
        q.closePath();
      });
      paint(g, sa, F.sash[0], F.sash[1], 3, 2);
      const belt = P2((q) => q.rect(-40, -136 + sh * 0.4, 80, 13));
      paint(g, belt, F.sash[0], F.sash[1], 3, 2);
    }
    // cloak front panel over the left shoulder, gold border
    if (F.cloak) {
      const fr = P2((q) => {
        q.moveTo(-34, -228 + sh);
        q.bezierCurveTo(-8, -214 + sh, 8, -196 + sh, 12, -176 + sh);
        q.bezierCurveTo(-6, -140 + sh * 0.6, -30, -90, -50 - step * 5, hemY - 2);
        q.bezierCurveTo(-60, -90, -56, -170 + sh, -34, -228 + sh);
        q.closePath();
      });
      paint(g, fr, F.cloak[0], F.cloak[1], 7, 2.4);
      if (F.cloakGold)
        leafCord(
          g,
          P2((q) => {
            q.moveTo(-34, -226 + sh);
            q.bezierCurveTo(-8, -212 + sh, 8, -196 + sh, 12, -176 + sh);
            q.bezierCurveTo(-6, -140 + sh * 0.6, -30, -90, -50 - step * 5, hemY - 2);
          }),
          5.5,
          { ink: 2 },
        );
      hiLine(
        g,
        [
          [-40, -200 + sh],
          [-46, -150 + sh * 0.6],
          [-50, -60],
        ],
        1.8,
        0.55,
      );
      pearlLine(
        g,
        [
          [-30, -170 + sh],
          [-40, -110],
          [-46, -40],
        ],
        14,
        1.8,
        0.7,
      );
    }
    if (F.sword && !P.noSheath) {
      const sc = P2((q) => {
        q.moveTo(26, -132 + sh * 0.4);
        q.bezierCurveTo(44, -100, 52, -70, 46, -40);
        q.lineTo(38, -42);
        q.bezierCurveTo(42, -70, 36, -100, 20, -128 + sh * 0.4);
        q.closePath();
      });
      paint(g, sc, "#5a2e18", "#341a0c", 2, 2);
    }
    // arms (sleeves) and hands
    for (const [A, side, prop] of [
      [L, -1, P.left],
      [R, 1, P.right],
    ]) {
      const arm = tubePath([A.s, A.e, A.h], [24, 20, 17]);
      const col = side < 0 && F.cloak ? F.cloak : F.robe;
      paint(g, arm, col[0], col[1], 4, 2.2);
      const hd = P2((q) => q.arc(A.h[0], A.h[1], 8.5, 0, TAU));
      paint(g, hd, F.skin[0], F.skin[1], 2, 1.8);
      if (prop === "sword") sword(g, A.h[0], A.h[1], A.ang + (P.swordA ?? -1.2), 118);
      if (prop === "spear") spear(g, A.h[0], A.h[1], P.spearA ?? -1.45);
      if (prop === "gcross") handCross(g, A.h[0], A.h[1] + 4, true);
      if (prop === "wcross") handCross(g, A.h[0], A.h[1] + 4, false, 0.9);
      if (prop === "sistrum") sistrum(g, A.h[0], A.h[1]);
      if (prop === "chisel") {
        const c = polyPath([A.h, [A.h[0] + 16 * side, A.h[1] + 22]]);
        g.strokeStyle = INK;
        g.lineWidth = 6;
        g.stroke(c);
        g.strokeStyle = "#9aa0aa";
        g.lineWidth = 3.5;
        g.stroke(c);
      }
      if (prop === "mallet") {
        g.save();
        g.translate(A.h[0], A.h[1]);
        g.rotate(A.ang + 1.2);
        const hd = polyPath([
          [0, 0],
          [0, -34],
        ]);
        g.strokeStyle = INK;
        g.lineWidth = 7;
        g.stroke(hd);
        g.strokeStyle = WOOD;
        g.lineWidth = 4;
        g.stroke(hd);
        paint(
          g,
          P2((q) => q.rect(-14, -50, 28, 18)),
          WOOD,
          WOOD_D,
          3,
          1.8,
        );
        g.restore();
      }
      if (prop === "torch") {
        const c = polyPath([
          [A.h[0], A.h[1] + 14],
          [A.h[0], A.h[1] - 40],
        ]);
        g.strokeStyle = INK;
        g.lineWidth = 8;
        g.stroke(c);
        g.strokeStyle = WOOD;
        g.lineWidth = 5;
        g.stroke(c);
        const f = P2((q) => {
          q.moveTo(A.h[0] - 11, A.h[1] - 38);
          q.bezierCurveTo(A.h[0] - 14, A.h[1] - 62, A.h[0] + 2, A.h[1] - 70, A.h[0], A.h[1] - 84);
          q.bezierCurveTo(
            A.h[0] + 14,
            A.h[1] - 62,
            A.h[0] + 14,
            A.h[1] - 50,
            A.h[0] + 11,
            A.h[1] - 38,
          );
          q.closePath();
        });
        paint(g, f, VERM, null, 0, 1.6);
        g.fillStyle = OCHRE_L;
        g.beginPath();
        g.ellipse(A.h[0], A.h[1] - 50, 5, 10, 0, 0, TAU);
        g.fill();
      }
    }
    if (P.shield) shield(g, L.h[0] - 4, L.h[1] - 10, 36, F.sash ? F.sash[0] : VERM);
    g.restore();
  }
  // the head (colour + ink together: it is small)
  if (lb > 0) {
    g.save();
    g.globalAlpha = lb;
    g.save();
    g.translate(0, -232 + sh);
    g.scale(1.18, 1.18);
    g.translate(0, 232 - sh);
    face(g, F, 0, -262 + sh + (P.nod || 0), {
      look: (P.look ?? 0) * dir,
      blink: P.blink,
      crownK: P.crownK,
      mouth: P.mouth,
    });
    g.restore();
    g.restore();
  }
  if (lc > 0 && !F.short) {
    g.save();
    g.globalAlpha = lc;
    triad(g, 18, -170 + sh, 2, 0.85);
    triad(g, -10, -70, 2, 0.7);
    g.restore();
  }
  if (la > 0 && P.halo) {
    /* halos are drawn behind by the caller */
  }
  g.restore();
  return { L, R };
}

// ---------------------------------------------------------------- a horse in profile (rider frontal on it, as the manuscripts do)
function horse(g, x, y, s, dir, ph, col = ["#e9e1d0", "#b8ab90", "#fffaf0"], cloth = VERM) {
  g.save();
  g.translate(x, y);
  g.scale(dir * s, s);
  const legs = [
    [-58, 0.0],
    [-40, 0.5],
    [44, 0.25],
    [62, 0.75],
  ];
  const legP = (lx, p, front) => {
    const a = Math.sin((ph + p) * TAU) * 0.55,
      kx = lx + Math.sin(a) * 30,
      ky = -62 + Math.abs(Math.cos(a)) * 0,
      bend = front
        ? -0.6 * Math.max(0, Math.sin((ph + p) * TAU))
        : 0.5 * Math.max(0, -Math.sin((ph + p) * TAU));
    return tubePath(
      [
        [lx, -100],
        [kx, -52],
        [kx + Math.sin(a + bend) * 44, -52 + Math.cos(a + bend) * 44 - 2],
      ],
      [22, 13, 10],
    );
  };
  for (const [lx, p] of legs.slice(0, 2))
    paint(g, legP(lx + 4, p + 0.5, lx > 0), col[1], null, 0, 2.2);
  for (const [lx, p] of legs.slice(2)) paint(g, legP(lx + 4, p + 0.5, true), col[1], null, 0, 2.2);
  const body = P2((q) => {
    q.moveTo(-84, -118);
    q.bezierCurveTo(-92, -160, -40, -166, 10, -162);
    q.bezierCurveTo(40, -160, 60, -178, 78, -200);
    q.bezierCurveTo(90, -214, 104, -224, 118, -222);
    q.bezierCurveTo(134, -214, 150, -186, 158, -166);
    q.bezierCurveTo(162, -156, 150, -150, 142, -156);
    q.bezierCurveTo(130, -168, 118, -176, 104, -178);
    q.bezierCurveTo(96, -158, 90, -136, 78, -112);
    q.bezierCurveTo(40, -92, -40, -92, -84, -118);
    q.closePath();
  });
  const ear = P2((q) => {
    q.moveTo(108, -222);
    q.lineTo(112, -244);
    q.lineTo(120, -222);
    q.closePath();
  });
  paint(g, ear, col[0], col[1], 2, 2);
  paint(g, body, col[0], col[1], 8, 2.4);
  const mane = P2((q) => {
    q.moveTo(112, -224);
    q.bezierCurveTo(94, -220, 76, -200, 60, -168);
    q.lineTo(72, -166);
    q.bezierCurveTo(86, -194, 100, -210, 116, -216);
    q.closePath();
  });
  paint(g, mane, "#2a1a10", null, 0, 1.6);
  const tail = P2((q) => {
    q.moveTo(-84, -134);
    q.bezierCurveTo(-110, -130 + Math.sin(ph * TAU) * 6, -116, -96, -112, -62);
    q.lineTo(-100, -64);
    q.bezierCurveTo(-102, -96, -96, -116, -80, -120);
    q.closePath();
  });
  paint(g, tail, "#2a1a10", null, 0, 1.6);
  for (const [lx, p] of legs.slice(0, 2)) paint(g, legP(lx, p, lx > 0), col[0], col[1], 3, 2.2);
  for (const [lx, p] of legs.slice(2)) paint(g, legP(lx, p, true), col[0], col[1], 3, 2.2);
  const saddle = P2((q) => {
    q.moveTo(-40, -150);
    q.bezierCurveTo(-30, -120, 30, -120, 40, -152);
    q.lineTo(36, -110);
    q.bezierCurveTo(0, -100, -30, -100, -40, -112);
    q.closePath();
  });
  paint(g, saddle, cloth, VERM_D, 4, 2);
  pearlLine(
    g,
    [
      [-36, -112],
      [0, -104],
      [34, -112],
    ],
    9,
    1.8,
    0.85,
  );
  g.fillStyle = INK;
  g.beginPath();
  g.arc(128, -204, 3.4, 0, TAU);
  g.fill();
  g.strokeStyle = INK;
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(150, -160);
  g.lineTo(60, -150);
  g.stroke();
  hiLine(
    g,
    [
      [-70, -146],
      [-20, -156],
      [30, -152],
    ],
    1.8,
    0.6,
  );
  g.restore();
}
