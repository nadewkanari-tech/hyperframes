/* oxlint-disable */
// Classic browser scripts loaded in order by index.html: they share globals across files, so lint rules for modules do not apply.
"use strict";
// Yekuno Amlak: one timeline (120 s, 30 fps). Light reaches only gold, per leaf square (glintPass, from the style's demo).
const DUR = 120;
let FR,
  FRg,
  MC,
  MCg,
  OCCd = null;
function resetCtx(g) {
  if (g.reset) g.reset();
  g.__gp = g.__sp = g.__paint = g.__gf = g.__gff = null;
}
// ---------------------------------------------------------------- light
function lightAt(lights, x, y) {
  let v = 0;
  for (const L of lights) {
    if (L.type === "r") {
      const d = Math.hypot(x - L.x, y - L.y) / L.r;
      if (d < 1) v += L.a * Math.pow(1 - d, 1.4);
    } else if (L.type === "b") {
      const d = ((x - L.x) * L.nx + (y - L.y) * L.ny) / L.w;
      v += L.a * Math.exp(-d * d);
    } else if (L.type === "o") {
      const d = (Math.hypot(x - L.x, y - L.y) - L.rad) / L.w;
      v += L.a * Math.exp(-d * d);
    }
  }
  return v;
}
// per pixel: where the mask says gold, find the leaf square (world grid, or a screen grid for leaf drawn in screen space),
// its tilt, and add light: squares facing the light flash, the others stay darker. The leaf's own texture is brightened
// (multiplied), so a lit square still shows its mottle and seams instead of turning into flat yellow.
const SCR_LS = 0.6; // screen leaf: 1 px = 1 unit
function glintPass(M, lights, amb) {
  if (!lights.length && amb <= 0) {
    if (GWD) GWD.fill(0);
    return;
  }
  const md = MCg.getImageData(0, 0, W, H).data,
    img = ctx.getImageData(0, 0, W, H),
    fd = img.data;
  if (!GW) {
    GW = cnv(W / 4, H / 4);
    GWg = GW.getContext("2d");
    GWD = new Float32Array(((W / 4) * H) / 4);
    GWI = GWg.createImageData(W / 4, H / 4);
  }
  GWD.fill(0);
  const QW = W / 4;
  const inv = M.inverse(),
    ia = inv.a,
    ib = inv.b,
    ic = inv.c,
    id = inv.d,
    ie = inv.e,
    iff = inv.f;
  const Ls = lights.map((L) => ({ ...L, r2: L.r ? L.r * L.r : 0 }));
  let ci = 1e9,
    cj = 1e9,
    nx = 1,
    ny = 0,
    th = 0,
    fam = 0,
    tone = 0,
    ox = 0;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const p = (y * W + x) * 4,
        A = md[p + 3];
      if (A < 6) continue;
      const wx = ia * x + ic * y + ie,
        wy = ib * x + id * y + iff,
        scr = md[p + 1] < 128;
      const fx = scr ? x / SCR_LS : wx,
        fy = scr ? y / SCR_LS : wy;
      const j = Math.floor(fy / LS),
        ro = rowOff(j),
        i = Math.floor((fx + ro) / LS),
        gk = scr ? 0.6 : 1;
      if (i !== ci || j !== cj) {
        ci = i;
        cj = j;
        ox = ro;
        th = leafTilt(i, j);
        nx = Math.cos(th);
        ny = Math.sin(th);
        const fa = 0.5 + 0.5 * Math.cos(th - 0.9);
        fam = fa * fa * fa * fa;
        tone = leafTone(i, j);
      }
      // the leaf is not flat: each square is a little cupped along its tilt
      const lu = (fx + ox) / LS - i - 0.5,
        lv = fy / LS - j - 0.5,
        cup = 1 + 0.55 * (lu * nx + lv * ny);
      let R = amb * (0.55 + 0.55 * fam);
      for (let k = 0; k < Ls.length; k++) {
        const L = Ls[k];
        if (L.type === "r") {
          const dx = wx - L.x,
            dy = wy - L.y,
            d2 = dx * dx + dy * dy;
          if (d2 >= L.r2) continue;
          const d = Math.sqrt(d2),
            v = L.a * Math.pow(1 - d / L.r, 1.4);
          let f = 0.5 + (0.5 * (dx * nx + dy * ny)) / (d + 1e-3);
          f *= f;
          R += v * (0.5 + 0.75 * f);
        } else if (L.type === "b") {
          const dd = ((wx - L.x) * L.nx + (wy - L.y) * L.ny) / L.w;
          if (dd > 3 || dd < -3) continue;
          const v = L.a * Math.exp(-dd * dd);
          let f = 0.5 + 0.5 * Math.cos(dd * 1.9 + th);
          f *= f;
          R += v * (0.45 + 0.8 * f);
        } else {
          const dx = wx - L.x,
            dy = wy - L.y,
            dd = (Math.sqrt(dx * dx + dy * dy) - L.rad) / L.w;
          if (dd > 3 || dd < -3) continue;
          const v = L.a * Math.exp(-dd * dd);
          let f = 0.5 + 0.5 * Math.cos(dd * 2.2 + th);
          f *= f;
          R += v * (0.5 + 0.8 * f);
        }
      }
      if (R < 0.004) continue;
      const k = (A / 255) * Math.min(R * cup * gk, 2.2) * (0.9 + 0.2 * tone);
      if (k > 0.6) GWD[(y >> 2) * QW + (x >> 2)] += k - 0.6;
      const f = 0.82 * (1 - Math.exp(-1.15 * k)),
        r0 = fd[p],
        g0 = fd[p + 1],
        b0 = fd[p + 2];
      fd[p] = Math.min(255, r0 * (1 + 0.5 * k) + (250 - r0) * f);
      fd[p + 1] = Math.min(232, g0 * (1 + 0.45 * k) + (204 - g0) * f);
      fd[p + 2] = Math.min(150, b0 * (1 + 0.2 * k) + (96 - b0) * f);
    }
  }
  ctx.putImageData(img, 0, 0);
}
let GW, GWg, GWD, GWI;
function glowPass(gain) {
  // a soft halo around the brightest gold (the eye's bloom), from the quarter-size light record
  if (!GWD) return;
  const n = GWD.length,
    d = GWI.data;
  for (let i = 0; i < n; i++) {
    const v = Math.min(1, (GWD[i] / 16) * gain);
    d[i * 4] = 255;
    d[i * 4 + 1] = 196;
    d[i * 4 + 2] = 110;
    d[i * 4 + 3] = 255 * v * v;
  }
  GWg.putImageData(GWI, 0, 0);
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = "lighter";
  ctx.filter = "blur(10px)";
  ctx.globalAlpha = 0.55;
  ctx.drawImage(GW, 0, 0, W, H);
  ctx.filter = "blur(36px)";
  ctx.globalAlpha = 0.55;
  ctx.drawImage(GW, 0, 0, W, H);
  ctx.restore();
}
function hidden(M, x, y) {
  if (!OCCd) return false;
  const q = new DOMPoint(x, y).matrixTransform(M),
    X = Math.round(q.x),
    Y = Math.round(q.y);
  if (X < 0 || Y < 0 || X >= W || Y >= H) return false;
  return OCCd[(Y * W + X) * 4 + 3] > 100;
}
function flashes(M, lights) {
  // four-point flashes where the light is strongest on a piece of gold
  ctx.setTransform(M);
  ctx.globalCompositeOperation = "lighter";
  const z = Math.hypot(M.a, M.b);
  for (const p of GP) {
    const v = lightAt(lights, p.x, p.y) * p.k;
    if (v < 0.55 || hidden(M, p.x, p.y)) continue;
    const a = clamp((v - 0.55) * 1.4),
      r = Math.min(p.r * (0.4 + 0.45 * a), 70 / z);
    const rg = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, r * 0.5);
    rg.addColorStop(0, `rgba(255,246,215,${0.4 * a})`);
    rg.addColorStop(1, "rgba(255,232,160,0)");
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.arc(p.x, p.y, r * 0.5, 0, TAU);
    ctx.fill();
    ctx.fillStyle = `rgba(255,250,232,${0.8 * a})`;
    for (const an of [0, Math.PI / 2, Math.PI / 4, -Math.PI / 4]) {
      const rr = an % (Math.PI / 2) ? r * 0.45 : r;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(an + 0.2);
      ctx.beginPath();
      ctx.moveTo(-rr, 0);
      ctx.quadraticCurveTo(0, -rr * 0.06, rr, 0);
      ctx.quadraticCurveTo(0, rr * 0.06, -rr, 0);
      ctx.fill();
      ctx.restore();
    }
  }
  ctx.globalCompositeOperation = "source-over";
}

// ---------------------------------------------------------------- subtitles: a vellum speech scroll across the foot of the picture

// ---------------------------------------------------------------- subtitles: a vellum banderole fixed at the lower centre (two lines)
const SUBS = window.SUBS;
function subAt(t) {
  let cur = null,
    idx = -1;
  SUBS.forEach((s, i) => {
    if (t >= s[0] - 0.25 && t < s[1] + 0.35) {
      cur = s;
      idx = i;
    }
  });
  if (!cur) return null;
  const prev = SUBS[idx - 1],
    next = SUBS[idx + 1];
  const joinedIn = prev && cur[0] - prev[1] < 0.9,
    joinedOut = next && next[0] - cur[1] < 0.9;
  const open =
    (joinedIn ? 1 : eo(seg(t, cur[0] - 0.25, cur[0] + 0.1))) *
    (joinedOut ? 1 : 1 - ss(seg(t, cur[1] + 0.05, cur[1] + 0.35)));
  return { s: cur, open, prev: joinedIn ? prev : null };
}
const BCX = 510,
  BCY = 1452,
  BHW = 372,
  BH = 128,
  SUBF = "italic 40px FellI";
function drawBanderole(g, t) {
  const A = subAt(t);
  if (!A || A.open <= 0) return;
  const s = A.s,
    open = A.open,
    cx = BCX,
    cy = BCY,
    hw = BHW * open,
    h = BH;
  g.setTransform(1, 0, 0, 1, 0, 0);
  for (const sd of [-1, 1]) {
    const ex = cx + sd * hw;
    const tail = P2((q) => {
      q.moveTo(ex - sd * 6, cy - h / 2 + 22);
      q.lineTo(ex + sd * 44, cy - h / 2 + 34);
      q.lineTo(ex + sd * 26, cy + 4);
      q.lineTo(ex + sd * 50, cy + h / 2 + 22);
      q.lineTo(ex - sd * 6, cy + h / 2 - 6);
      q.closePath();
    });
    g.fillStyle = "#d8c69c";
    g.fill(tail);
    rimShade(g, tail, "#a8926a", 8);
    g.strokeStyle = INK;
    g.lineWidth = 3;
    g.lineJoin = "round";
    g.stroke(tail);
    const fold = P2((q) => {
      q.moveTo(ex - sd * 3, cy + h / 2 - 6);
      q.lineTo(ex - sd * 3, cy + h / 2 + 14);
      q.lineTo(ex + sd * 24, cy + h / 2 + 2);
      q.closePath();
    });
    g.fillStyle = "#8a7552";
    g.fill(fold);
    g.lineWidth = 2;
    g.stroke(fold);
  }
  const band = P2((q) => {
    q.moveTo(cx - hw, cy - h / 2);
    q.bezierCurveTo(
      cx - hw * 0.4,
      cy - h / 2 - 10,
      cx + hw * 0.4,
      cy - h / 2 + 9,
      cx + hw,
      cy - h / 2,
    );
    q.lineTo(cx + hw, cy + h / 2);
    q.bezierCurveTo(
      cx + hw * 0.4,
      cy + h / 2 + 9,
      cx - hw * 0.4,
      cy + h / 2 - 10,
      cx - hw,
      cy + h / 2,
    );
    q.closePath();
  });
  g.fillStyle = VELL;
  g.fill(band);
  g.save();
  g.clip(band);
  g.globalAlpha = 0.5;
  g.fillStyle = g.__sp || (g.__sp = g.createPattern(SPKC, "repeat"));
  g.fillRect(cx - hw, cy - h, hw * 2, h * 2);
  g.restore();
  rimShade(g, band, "#c9b386", 9);
  g.strokeStyle = INK;
  g.lineWidth = 3;
  g.stroke(band);
  g.strokeStyle = "rgba(255,252,238,.75)";
  g.lineWidth = 2;
  g.beginPath();
  g.moveTo(cx - hw + 12, cy - h / 2 + 7);
  g.lineTo(cx + hw - 12, cy - h / 2 + 6);
  g.stroke();
  const write = (S, wipe, alpha) => {
    g.save();
    g.globalAlpha = alpha * clamp((open - 0.2) / 0.3);
    g.clip(band);
    g.beginPath();
    g.rect(cx - hw, 0, hw * 2 * wipe, H);
    g.clip();
    g.textAlign = "center";
    g.textBaseline = "alphabetic";
    g.font = SUBF;
    g.fillStyle = "#4a2c16";
    if (S[3]) {
      g.fillText(S[2], cx, cy - 8);
      g.fillText(S[3], cx, cy + 38);
    } else g.fillText(S[2], cx, cy + 14);
    g.restore();
  };
  if (A.prev && t < s[0]) write(A.prev, 1, 1 - ss(seg(t, s[0] - 0.25, s[0] - 0.02)));
  if (t >= s[0]) {
    write(s, eo(seg(t, s[0], s[0] + 0.55)), 1);
    TX.push({
      id: "sub" + s[0],
      text: s[2] + " " + s[3],
      x0: cx - BHW,
      y0: cy - h / 2,
      x1: cx + BHW,
      y1: cy + h / 2,
    });
  }
}

// ---------------------------------------------------------------- transitions drawn over the cut (screen space)
const WIPES = [[22.3, 23.3, cloudWipe]];

function render(tf) {
  if (Q.get("sheet")) return sheet();
  const t = clamp(tf, 0, DUR - 1e-4);
  TX = [];
  GP = [];
  const S = shotAt(t);
  resetCtx(FRg);
  MCg.setTransform(1, 0, 0, 1, 0, 0);
  MCg.clearRect(0, 0, W, H);
  MK = { g: MCg, pre: new DOMMatrix(), col: "#fff" };
  const M = camMatrix(S.c);
  setZoom(S.c.z);
  FRg.setTransform(M);
  FRg.fillStyle = "#141f66";
  FRg.save();
  FRg.setTransform(1, 0, 0, 1, 0, 0);
  FRg.fillRect(0, 0, W, H);
  FRg.restore();
  DIM = S.dim ?? 0.15;
  S.draw(FRg);
  OCCd = null;
  FRg.setTransform(1, 0, 0, 1, 0, 0);
  FRg.save();
  FRg.globalCompositeOperation = "multiply";
  FRg.globalAlpha = 0.14;
  FRg.fillStyle = FRg.createPattern(GRAINC, "repeat");
  FRg.fillRect(0, 0, W, H);
  FRg.restore();
  MK = null;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.globalCompositeOperation = "source-over";
  ctx.drawImage(FR, 0, 0);
  if (S.night > 0) {
    ctx.globalCompositeOperation = "multiply";
    ctx.globalAlpha = S.night;
    ctx.fillStyle = "rgb(150,158,206)";
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = "source-over";
  }
  const lights = S.lights ? S.lights() : [];
  glintPass(M, lights, S.amb || 0);
  glowPass(0.5);
  flashes(M, lights);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  for (const [a, b, fn] of WIPES)
    if (t > a && t < b) {
      setZoom(1);
      fn(ctx, seg(t, a, b));
    }
  const v = ctx.createRadialGradient(W * 0.5, H * 0.45, H * 0.36, W / 2, H / 2, H * 0.75);
  v.addColorStop(0, "rgba(0,0,0,0)");
  v.addColorStop(1, `rgba(${S.night > 0.2 ? "10,12,40,.4" : "40,20,5,.24"})`);
  ctx.fillStyle = v;
  ctx.fillRect(0, 0, W, H);
  // fade in from black at the start, out at the end
  const fade = Math.max(1 - seg(t, 0, 0.35), seg(t, DUR - 0.9, DUR));
  if (fade > 0) {
    ctx.fillStyle = `rgba(6,8,24,${fade})`;
    ctx.fillRect(0, 0, W, H);
  }
  drawBanderole(ctx, t);
}

// ---------------------------------------------------------------- model sheet (?sheet=1)
function sheet() {
  resetCtx(FRg);
  MK = null;
  FRg.setTransform(1, 0, 0, 1, 0, 0);
  setZoom(1);
  DIM = 0.15;
  goldRect(FRg, 0, 0, W, H, { line: false, rim: false });
  const g = FRg;
  const row = (y, items) =>
    items.forEach(([F, x, P]) => figure(g, CAST[F], { x, y, s: 0.78, ...P }));
  row(470, [
    ["yek", 130, {}],
    [
      "yekC",
      320,
      {
        arms: [
          [0.2, 0.1],
          [2.7, 0.1],
        ],
        right: "sword",
        swordA: -0.2,
      },
    ],
    [
      "zag",
      520,
      {
        right: "gcross",
        arms: [
          [0.2, 0.2],
          [0.45, -1.6],
        ],
      },
    ],
    [
      "abbot",
      720,
      {
        left: "wcross",
        arms: [
          [0.4, -1.2],
          [0.2, 0.2],
        ],
      },
    ],
    [
      "priest",
      920,
      {
        right: "sistrum",
        arms: [
          [0.2, 0.2],
          [0.9, -1.6],
        ],
      },
    ],
  ]);
  row(960, [
    [
      "solG",
      130,
      {
        right: "spear",
        shield: true,
        arms: [
          [0.25, 0.2],
          [0.5, -1.2],
        ],
      },
    ],
    [
      "solP",
      330,
      {
        right: "spear",
        shield: true,
        dir: -1,
        arms: [
          [0.25, 0.2],
          [0.5, -1.2],
        ],
      },
    ],
    ["shewa", 530, {}],
    [
      "mason",
      730,
      {
        kneel: 1,
        left: "mallet",
        right: "chisel",
        arms: [
          [2.4, -0.9],
          [1.0, -0.6],
        ],
      },
    ],
    [
      "solomon",
      930,
      {
        right: "gcross",
        arms: [
          [0.2, 0.2],
          [0.8, -1.5],
        ],
      },
    ],
  ]);
  row(1440, [
    ["sheba", 130, {}],
    ["aksum", 330, {}],
    [
      "yek",
      540,
      {
        seat: 1,
        dir: -1,
        arms: [
          [0.2, 0.2],
          [1.2, -0.8],
        ],
      },
    ],
    ["yek", 760, { kneel: 1 }],
    ["yek", 950, { sketch: true }],
  ]);
  horse(g, 300, 1860, 0.8, 1, 0.2, ["#5b3a25", "#3a2416", "#8a6040"], INDIGO[0]);
  figure(g, CAST.shewa, { x: 304, y: 1860 - ((112 * 0.8) / 0.8) * 0.8 - 22, s: 0.62, seat: 1 });
  figure(g, CAST.yek, {
    x: 700,
    y: 1900,
    s: 0.78,
    step: 0.8,
    run: 1,
    arms: [
      [0.6, -0.4],
      [0.2, -0.4],
    ],
    lean: 0.08,
  });
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.drawImage(FR, 0, 0);
}

// ---------------------------------------------------------------- sound cues (window.EV)
function buildEvents() {
  const ev = [],
    E = (t, type, o = {}) => ev.push({ t: +t.toFixed(3), type, ...o });
  window.VO.forEach((t, i) => E(t, "vo", { i }));
  [4.2, 13.0, 29.6, 38.8, 47.6, 55.6, 64.2, 73.4, 81.2, 92.2, 102.8, 114.6].forEach((t) =>
    E(t, "cut"),
  );
  E(22.3, "wipe");
  E(1.0, "title");
  E(5.0, "crossglint");
  for (let t = 13.0; t < 17.4; t += 1 / 1.6)
    [0, 0.33, 0.66].forEach((k) => E(t + (((1 - k) / 1.6) % (1 / 1.6)), "chisel", { k }));
  E(48.6, "rope");
  E(53.6, "drop");
  E(55.0, "runaway");
  for (let i = 0; i < 7; i++) E(55.6 + i * 0.35, "march", { i });
  for (let i = 0; i < 4; i++) E(56.4 + i * 0.5, "hooves", { i });
  E(60.6, "swordup");
  E(64.2, "charge");
  E(CLASH, "clash");
  E(DOORT, "door");
  E(74.4, "crownlift");
  E(TOUCH, "touch");
  E(77.6, "rise");
  E(81.6, "vine");
  E(94.4, "rake");
  E(99.5, "crack");
  E(99.9, "flakes");
  E(116.2, "plaquerake");
  E(114.6, "plaque");
  return ev.sort((a, b) => a.t - b.t);
}

(async () => {
  await Promise.all(
    ["104px Uncial", "40px Fell", "italic 40px FellI", "700 96px Geez"].map((f) =>
      document.fonts.load(f, f.includes("Geez") ? "ይኩኖ አምላክ" : "a"),
    ),
  );
  GOLDC = makeGold();
  GOLDF = makeGoldFine(512, 3, 1);
  GOLDFF = makeGoldFine(1024, 9, 1.6);
  SPKC = makeSpk();
  GRAINC = makeGrain();
  PAINTC = makePaint();
  FR = cnv(W, H);
  FRg = FR.getContext("2d");
  MC = cnv(W, H);
  MCg = MC.getContext("2d", { willReadFrequently: true });
  window.DUR = DUR;
  window.render = render;
  window.EV = buildEvents();
  window.TEXTS = (t) => {
    render(t);
    return TX.map((o) => ({ ...o }));
  };
  if (Q.get("sheet")) sheet();
  else render(Q.get("t") ? +Q.get("t") : 30);
  window.READY = true;
})();
