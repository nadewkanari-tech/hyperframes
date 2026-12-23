/* The film: each scene is a pure function of its local time t. Distances are in centimetres. Gait constants keep feet planted:
   a man's walk covers 130 a cycle, a run 270; a horse's walk 115, a gallop 440. */
(() => {
  const {
      W,
      H,
      TAU,
      clamp,
      lerp,
      ss,
      io,
      rnd,
      noise,
      css,
      mix,
      dark,
      makeCam,
      fig,
      bake,
      spr,
      glow,
      smoke,
      trail,
      embers,
      shape,
      limb,
      stroke,
      cloth,
      seq,
    } = K,
    E = ENV,
    M = MAN,
    C = MAN.CAST;
  const WALK = 130,
    RUN = 270,
    HW = 115,
    HG = 440;
  const Lt = {
    // light presets
    gold: {
      amb: [90, 40, 60],
      ambK: 0.12,
      dir: [0.65, -0.75],
      rim: [255, 208, 140],
      rimK: 0.95,
      shade: [40, 14, 50],
      shadeK: 0.42,
    },
    back: {
      amb: [60, 26, 60],
      ambK: 0.36,
      dir: [0.4, -0.9],
      rim: [255, 196, 120],
      rimK: 1,
      shade: [24, 10, 40],
      shadeK: 0.6,
      rimW: 2.8,
    },
    fire: {
      amb: [60, 14, 24],
      ambK: 0.34,
      dir: [-0.6, -0.5],
      rim: [255, 140, 60],
      rimK: 1,
      shade: [16, 4, 20],
      shadeK: 0.62,
    },
    day: {
      amb: [120, 90, 60],
      ambK: 0.08,
      dir: [0.5, -0.85],
      rim: [255, 240, 205],
      rimK: 0.85,
      shade: [50, 28, 50],
      shadeK: 0.36,
    },
    night: {
      amb: [20, 32, 76],
      ambK: 0.46,
      dir: [-0.5, -0.85],
      rim: [150, 185, 255],
      rimK: 0.75,
      shade: [6, 8, 30],
      shadeK: 0.55,
      shadow: 0.2,
    },
    hall: {
      amb: [80, 30, 40],
      ambK: 0.2,
      dir: [-0.5, -0.8],
      rim: [255, 210, 150],
      rimK: 0.95,
      shade: [26, 8, 26],
      shadeK: 0.5,
      shadow: 0.3,
    },
    lamp: {
      amb: [70, 28, 20],
      ambK: 0.22,
      dir: [0.2, -0.8],
      rim: [255, 180, 90],
      rimK: 1,
      shade: [20, 6, 16],
      shadeK: 0.6,
      shadow: 0.25,
    },
    pale: {
      amb: [130, 120, 125],
      ambK: 0.26,
      dir: [0.4, -0.9],
      rim: [255, 246, 230],
      rimK: 0.7,
      shade: [50, 44, 62],
      shadeK: 0.42,
    },
  };
  const L = (k, o) => Object.assign({}, Lt[k], o);
  const man = (g, c, X, Z, o, l, x = {}) => {
    const p = c.p(X, x.Y || 0, Z);
    if (!c.seen(Z)) return p;
    fig(
      g,
      Object.assign({ x: p[0], y: p[1], s: p[2] * (x.k || 1), box: x.box || M.box, light: l }, x),
      (q) => M.draw(q, o),
    );
    return p;
  };
  const ride = (g, c, X, Z, o, l, x = {}) => {
    const p = c.p(X, x.Y || 0, Z);
    if (!c.seen(Z)) return p;
    fig(g, Object.assign({ x: p[0], y: p[1], s: p[2], box: M.rbox, light: l }, x), (q) =>
      M.rider(q, o),
    );
    return p;
  };
  const horse = (t, gait, p, sp, k) =>
    Object.assign(
      { t, gait, p, speed: sp },
      {
        y: { col: "#e4dbcd", mane: "#857a70", blanket: "#1f4e79" },
        bay: { col: "#6b3e28", mane: "#1a1012", blanket: "#7c1f2a" },
        blk: { col: "#33262a", mane: "#140d10", blanket: "#8b6a24", blaze: 1 },
        chest: { col: "#8a4a28", mane: "#4a2414", blanket: "#2f6b46", blaze: 1 },
        grey: { col: "#8d8a90", mane: "#3a363c", blanket: "#7c1f2a" },
      }[k],
    );
  // cycles for the crowds, baked in each scene's light
  const S = {
    march: (who, l, key, prop) =>
      [0, 1, 2].map((v) =>
        bake(`m${who}${v}${key}`, 16, M.box, 330, L(l), (q, p) =>
          M.draw(q, { ...C[who](p * 1.3, 0.2, v), gait: "walk", p, ...prop }),
        ),
      ),
    run: (who, l, key, prop) =>
      [0, 1, 2].map((v) =>
        bake(`r${who}${v}${key}`, 14, M.box, 330, L(l), (q, p) =>
          M.draw(q, { ...C[who](p * 1.3, 0.6, v), gait: "run", p, ...prop }),
        ),
      ),
    pose: (who, l, key, f) =>
      [0, 1, 2].map((v) =>
        bake(`p${who}${v}${key}`, 12, M.box, 330, L(l), (q, p) =>
          M.draw(q, { ...C[who]((p * TAU) / 5, 0.2, v), ...f(p, v) }),
        ),
      ),
    cav: (who, l, key, prop) =>
      [
        ["bay", 0],
        ["blk", 1],
        ["chest", 2],
      ].map(([h, v]) =>
        bake(`c${who}${v}${key}`, 14, M.rbox, 390, L(l), (q, p) =>
          M.rider(q, {
            h: horse(p * 1.2, "gallop", p, 1, h),
            m: { ...C[who](p * 1.2, 0.5, v), ...prop },
          }),
        ),
      ),
  };
  const spearUp = {
    armF: [18, 84],
    prop: { F: (g, h) => M.spear(g, h, 4, 215), B: (g, h) => M.shield(g, h) },
    armB: [24, 74],
  };
  const spearOut = {
    armF: [-20, 100],
    prop: { F: (g, h) => M.spear(g, h, 82, 200), B: (g, h) => M.shield(g, h) },
    armB: [44, 66],
  };
  const lance = {
    armF: [22, 72],
    prop: { F: (g, h) => M.spear(g, h, 74, 230), B: (g, h) => M.shield(g, h, 22) },
    armB: [44, 60],
  };
  const scim = { armF: [120, 26], prop: { F: (g, h) => M.sword(g, h, 40) } };
  const gunSh = { armF: [16, 104], prop: { F: (g, h) => M.musket(g, h, -28) } };
  const aim = {
    armF: [66, 38],
    armB: [82, 6],
    lean: 5,
    legF: [16, 10, 0],
    legB: [-18, 4, 0],
    prop: { F: (g, h) => M.musket(g, h, 91) },
  };
  const dustRow = (g, c, t, X0, X1, Z, col, v, a = 0.4, seed = 0, n = 5) => {
    for (let i = 0; i < n; i++)
      trail(g, t, {
        rate: 7,
        life: 1.5,
        col,
        a,
        r0: 14,
        r1: 80,
        vx: 0,
        vy: -26,
        seed: seed + i * 13,
        pos: (tb, j) => {
          const p = c.p(lerp(X0, X1, (i + rnd(j, i)) / n) + v * tb, -6, Z + 40 * rnd(j, 5));
          return p;
        },
      });
  };
  // a face in close-up: head and shoulders
  const face = (g, x, y, s, o, l, cloak = "#1f4e79", trim = "#d9a63a", tunic = "#e8dcc4", flip) =>
    fig(
      g,
      {
        x,
        y,
        s,
        flip,
        box: [-190, -190, 170, 230],
        light: Object.assign({ rimW: 1.1 }, l, { shadow: 0 }),
        rot: o.rot || 0,
      },
      (q) => {
        const b = 1.6 * Math.sin((o.t || 0) * 1.7);
        q.save();
        q.translate(0, b);
        cloth(q, [-60, 34], [-20, 26], 260, {
          t: o.t,
          blow: o.wind ?? 0.25,
          amp: 5,
          freq: 2.4,
          col: cloak,
          flare: 1.8,
          folds: 5,
        });
        shape(
          q,
          [
            [-34, -14],
            [-36, 22],
            [-80, 40],
            [-110, 74],
            [-120, 220],
            [96, 220],
            [78, 78],
            [50, 44],
            [14, 28],
            [10, -6],
          ],
          o.skin,
        );
        shape(
          q,
          [
            [-34, -14],
            [-36, 24],
            [-60, 40],
            [-10, 60],
            [2, 20],
            [4, -6],
          ],
          dark(o.skin, 0.45),
        );
        shape(
          q,
          [
            [-52, 34],
            [-110, 70],
            [-124, 220],
            [100, 220],
            [80, 82],
            [44, 46],
            [28, 40],
            [6, 66],
            [-20, 60],
          ],
          tunic,
        );
        shape(
          q,
          [
            [-52, 34],
            [-110, 70],
            [-124, 220],
            [-30, 220],
            [-16, 110],
            [-28, 62],
          ],
          dark(tunic, 0.35),
        );
        shape(
          q,
          [
            [-46, 16],
            [-70, 32],
            [-124, 72],
            [-140, 220],
            [-44, 220],
            [-34, 120],
            [4, 84],
            [40, 72],
            [54, 50],
            [38, 44],
            [6, 62],
            [-24, 48],
          ],
          cloak,
        );
        shape(
          q,
          [
            [-60, 34],
            [-120, 78],
            [-140, 220],
            [-96, 220],
            [-84, 120],
            [-40, 74],
          ],
          dark(cloak, 0.4),
        );
        stroke(
          q,
          [
            [-44, 18],
            [-24, 46],
            [6, 62],
            [40, 46],
            [52, 52],
          ],
          css(trim),
          7,
        );
        q.fillStyle = css("#e6c15a");
        q.beginPath();
        q.arc(42, 56, 7.5, 0, TAU);
        q.fill();
        q.fillStyle = "#a3202c";
        q.beginPath();
        q.arc(42, 56, 3.6, 0, TAU);
        q.fill();
        q.restore();
        q.save();
        q.translate(0, b * 0.6);
        M.head(q, Object.assign({ det: 1 }, o));
        if (o.cut) {
          stroke(
            q,
            [
              [14, -72],
              [21, -64],
            ],
            "#7a1418",
            2.4,
          );
        }
        q.restore();
      },
    );
  const yh = (t, age, x) =>
    Object.assign({}, C.yeshaq(t, 0.25, age).head, { skin: "#6e432a", t }, x);

  // ---- 1 & 18: the escarpment above the Red Sea
  const cliff = (g, t, c, o) => {
    const { stops, sun, clouds, deep, light, rock, top, glit } = o,
      hy = c.p(0, 0, 1e7)[1];
    E.sky(g, { hy, t, stops, sun, clouds, key: o.key });
    E.ridge(g, c, {
      Z: 200000,
      h: 9000,
      y0: 14000 * 0,
      col: mix(o.haze, "#000020", 0.12),
      foot: o.haze,
      type: "peaks",
      seed: 6,
      L: 60000,
      planes: 0,
    });
    E.sea(g, { hy, t, deep, light, gx: sun.x, glit, ox: c.x * 0.4, chop: 0.75 });
    if (o.birds) E.birds(g, t, o.birds);
    return () => {
      const e = (X, Y, Z) => {
        const p = c.p(X, Y, Z);
        return [p[0], p[1]];
      };
      const P = [e(-2600, 0, 60), e(120, 0, 60), e(210, 6, 20), e(236, 30, -20)],
        F = [e(-2600, 0, -200), e(130, 0, -200), e(214, 14, -170), e(236, 30, -20)];
      const face = [
        e(236, 28, -20),
        e(262, 160, -60),
        e(214, 330, -90),
        e(240, 620, -110),
        e(180, 1500, -120),
        e(-2600, 1500, -200),
        e(-2600, 0, -200),
        e(130, 0, -200),
        e(214, 14, -170),
      ];
      g.fillStyle = E.vgrad(g, e(0, 0, -200)[1], H, [
        [0, rock],
        [1, dark(rock, 0.55)],
      ]);
      g.beginPath();
      face.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
      g.closePath();
      g.fill();
      g.save();
      g.clip();
      for (let i = 0; i < 46; i++) {
        const X = 220 - rnd(i, 7) ** 1.4 * 1500,
          Y = 10 + rnd(i, 8) * 700,
          w = 30 + 90 * rnd(i, 9),
          h = 60 + 170 * rnd(i, 10);
        shape(
          g,
          [
            [...e(X, Y, -190), 1],
            [...e(X + w, Y + h * 0.1, -190), 1],
            [...e(X + w * 0.7, Y + h, -190), 1],
            [...e(X - w * 0.2, Y + h * 0.8, -190), 1],
          ],
          css(i % 3 ? dark(rock, 0.4) : mix(rock, "#ffd0a0", 0.24), 0.5),
        );
      }
      g.restore();
      g.fillStyle = css(top);
      g.beginPath();
      P.forEach((p, i) => (i ? g.lineTo(...p) : g.moveTo(...p)));
      [...F].reverse().forEach((p) => g.lineTo(...p));
      g.closePath();
      g.fill();
      for (let i = 0; i < 70; i++) {
        const X = 190 - rnd(i, 21) * 1500,
          Z = -195 + 250 * rnd(i, 22),
          p = c.p(X, 2, Z),
          h = (8 + 16 * rnd(i, 23)) * p[2];
        g.fillStyle = css(i % 2 ? o.grass : mix(o.grass, "#ffe2a0", 0.35));
        for (let b = -1; b < 2; b++) {
          const sw = (0.5 + 0.3 * Math.sin(t * 3 + X * 0.01)) * h;
          g.beginPath();
          g.moveTo(p[0] + b * 3 * p[2] - 2, p[1]);
          g.quadraticCurveTo(
            p[0] + b * 3 * p[2],
            p[1] - h * 0.6,
            p[0] + b * 4 * p[2] - sw,
            p[1] - h,
          );
          g.lineTo(p[0] + b * 3 * p[2] + 2, p[1]);
          g.fill();
        }
      }
    };
  };
  const s1 = (g, t) => {
    const k = io(clamp(t / 9.2)),
      X = lerp(-560, 40, ss(0, 5.6, t) * 0.5 + clamp(t / 5.6) * 0.5),
      st = ss(4.9, 5.6, t);
    const c = makeCam({
      x: lerp(-420, 120, k),
      y: lerp(-190, -420, k),
      z: lerp(-560, -1500, k),
      f: 1500,
      hy: lerp(980, 830, k),
    });
    const near = cliff(g, t, c, {
      key: "a",
      stops: [
        [0, "#20264f"],
        [0.4, "#7d4468"],
        [0.75, "#ee8a55"],
        [1, "#ffd693"],
      ],
      sun: { x: 800 - 60 * k, y: lerp(900, 770, k) - 40, r: 58, col: [255, 160, 80] },
      clouds: [
        { y: 60, lit: "#ff9f74", sh: "#4a3060", s: 1.2, v: 10 },
        { y: 330, lit: "#ffd49a", sh: "#a04e6e", s: 0.9, v: 16 },
      ],
      deep: "#2a2350",
      light: "#e8895e",
      glit: [255, 205, 130],
      haze: "#c4676a",
      rock: "#5b3430",
      top: "#7c4a36",
      grass: "#a06a32",
      birds: { x: 500, y: 620, vx: 26, n: 9 },
    });
    near();
    ride(
      g,
      c,
      X,
      -70,
      {
        h: {
          ...horse(t, "walk", X / HW, 0.12, "y"),
          to: "stand",
          k: st,
          neck: 6 * Math.sin(t * 1.1) * st - 3,
          head: 7 * Math.sin(t * 1.7 + 1) * st,
        },
        m: { ...C.yeshaq(t, 0.9 + 0.3 * noise(t * 0.8, 3)), nod: 0 },
      },
      L("back"),
    );
    return { tint: [[255, 150, 110], 0.18], vig: 0.55 };
  };
  const s18 = (g, t) => {
    const k = io(clamp(t / 10));
    const c = makeCam({
      x: lerp(-60, 260, k),
      y: lerp(-260, -520, k),
      z: lerp(-900, -1700, k),
      f: 1500,
      hy: lerp(900, 800, k),
    });
    const near = cliff(g, t, c, {
      key: "z",
      stops: [
        [0, "#4b6c8f"],
        [0.5, "#b9b7b4"],
        [0.85, "#ffdcae"],
        [1, "#fff0cf"],
      ],
      sun: { x: 700, y: 730 - 30 * k, r: 50, col: [255, 214, 150] },
      clouds: [
        { y: 80, lit: "#fff1da", sh: "#8092a8", s: 1.2, v: 9 },
        { y: 360, lit: "#fff4dc", sh: "#c9b1a4", s: 0.8, v: 14 },
      ],
      deep: "#255267",
      light: "#d9c8a4",
      glit: [255, 240, 200],
      haze: "#c9b6a8",
      rock: "#5a4038",
      top: "#8a654c",
      grass: "#a8843e",
      birds: { x: 200, y: 560, vx: 34, n: 11, col: "#3a3f52" },
    });
    // the cloak goes out over the water
    near();
    const S0 = c.p(20, 0, -60);
    fig(
      g,
      { x: S0[0], y: S0[1], s: S0[2], box: HORSE.box, light: L("gold", { shadeK: 0.35 }) },
      (q) =>
        HORSE.draw(q, {
          ...horse(t, "stand", 0, 0.16, "y"),
          neck: seq(t, [0, 34], [2.6, 34], [4.4, -4]) + 3 * Math.sin(t),
          head: seq(t, [0, 24], [2.6, 24], [4.4, -4]) + 4 * Math.sin(t * 1.4),
        }),
    );
    const u = t * 0.13,
      q0 = c.p(50 + 330 * u, -270 - 300 * u - 70 * Math.sin(t * 0.9), 60 + 900 * u);
    fig(
      g,
      {
        x: q0[0],
        y: q0[1],
        s: q0[2],
        box: [-190, -110, 110, 130],
        light: L("gold", { shadow: 0 }),
        rot: 0.25 * Math.sin(t * 0.8),
      },
      (q) =>
        cloth(q, [20, -30], [34, 34], 130, {
          t,
          blow: 3.2,
          amp: 17,
          freq: 3.4,
          col: "#1f4e79",
          trim: "#d9a63a",
          flare: 1.5,
          folds: 5,
          n: 12,
        }),
    );
    return { tint: [[255, 214, 160], 0.14], vig: 0.45 };
  };

  // ---- 2: Debarwa, his town
  const town = (g, c, t, o = {}) => {
    for (let r = 2; r >= 0; r--)
      for (let i = 0; i < 9; i++)
        E.house(
          g,
          c,
          -1900 + i * 470 + (r % 2) * 210,
          420 + r * 560,
          270 + 90 * rnd(i, r + 3),
          210 + 130 * rnd(i, r + 1),
          mix(o.wall || "#b0805e", o.haze || "#e2a578", r * 0.22),
          i + r * 11,
          o.lit ? (rnd(i, r + 40) > 0.4 ? o.lit : 0) : 0,
          0,
        );
  };
  const s2 = (g, t) => {
    const v = 128,
      X = -260 + v * t,
      c = makeCam({ x: X * 0.82 + 60, y: -205, z: -640, f: 1450, hy: 960 });
    E.sky(g, {
      hy: 960,
      t,
      key: "b",
      stops: [
        [0, "#2f6a94"],
        [0.55, "#94bcbf"],
        [1, "#ffe6b8"],
      ],
      sun: { x: 240, y: 700, r: 44, col: [255, 226, 160] },
      clouds: [
        { y: 150, lit: "#fff6e2", sh: "#86a5b4", s: 1.1, v: 10 },
        { y: 420, lit: "#fff0cf", sh: "#b8b3a8", s: 0.8, v: 16 },
      ],
    });
    E.ridge(g, c, {
      Z: 60000,
      h: 9800,
      col: "#7f8ea0",
      foot: "#e2cfae",
      type: "amba",
      seed: 4,
      L: 21000,
      lx: -1,
    });
    E.ridge(g, c, {
      Z: 20000,
      h: 2500,
      col: "#7c7458",
      foot: "#c2a878",
      type: "hills",
      seed: 9,
      L: 7000,
      lx: -1,
    });
    E.ground(g, c, {
      near: "#8f5e3e",
      far: "#d8ab78",
      grass: "#a99a48",
      stone: "#b48a68",
      t,
      n: 190,
    });
    town(g, c, t);
    E.tree(g, ...((p) => [p[0], p[1], p[2] * 1.5])(c.p(420, 0, 300)), "#5f7238", t, 1);
    const l = L("day", { dir: [-0.6, -0.8], shx: 0.9 });
    for (const [x, z, w] of [
      [-130, 190, 0],
      [210, 210, 1],
      [560, 180, 2],
      [330, 230, 0],
    ]) {
      const near = ss(330, 110, Math.abs(x - X));
      man(
        g,
        c,
        x,
        z,
        {
          ...C.bahri(t, 0.15, w),
          lean: 34 * near,
          headLean: -14 * near,
          armF: [lerp(3, 26, near), lerp(12, 70, near)],
        },
        l,
        { flip: x > X },
      );
    }
    [
      [-330, 40, 1],
      [-225, 95, 2],
      [-460, 80, 0],
    ].forEach(([dx, z, w], i) =>
      man(
        g,
        c,
        X + dx,
        z,
        { ...C.bahri(t + i, 0.25, w), gait: "walk", p: (X + dx) / WALK, ...spearUp },
        l,
      ),
    );
    man(g, c, X, 0, { ...C.yeshaq(t, 0.42), gait: "walk", p: X / WALK }, l);
    trail(g, t, {
      rate: 6,
      life: 1.3,
      col: "#d8b088",
      a: 0.22,
      r0: 6,
      r1: 44,
      vy: -12,
      pos: (tb) => c.p(-260 + v * tb - 20, -4, 0),
    });
    return { tint: [[255, 220, 160], 0.14], vig: 0.4 };
  };

  // ---- 3: the empire burning; Gragn
  const night3 = (g, t, c, hy) => {
    E.sky(g, {
      hy,
      t,
      key: "c",
      stops: [
        [0, "#120a1c"],
        [0.5, "#4a1424"],
        [0.85, "#c0401f"],
        [1, "#ff9440"],
      ],
      clouds: [
        { y: 120, lit: "#8a2a24", sh: "#1c0c1c", s: 1.4, v: 26, n: 11 },
        { y: 430, lit: "#d8562a", sh: "#3a1220", s: 1, v: 40 },
      ],
    });
    E.ridge(g, c, {
      Z: 40000,
      h: 5200,
      col: "#4a1822",
      foot: "#b23c20",
      type: "amba",
      seed: 14,
      L: 13000,
      planes: 0,
    });
  };
  const s3a = (g, t) => {
    const c = makeCam({
      x: t * 560,
      y: -230,
      z: -760,
      f: 1500,
      hy: 960,
      sx: 5 * noise(t * 9, 1),
      sy: 6 * noise(t * 11, 2),
    });
    night3(g, t, c, 960);
    E.ground(g, c, {
      near: "#24101a",
      far: "#7a2a1c",
      grass: "#5a2018",
      stone: "#4a2024",
      t,
      n: 150,
      wind: 2,
    });
    for (let i = 0; i < 9; i++) {
      const X = -400 + i * 640,
        Z = 1900;
      E.house(g, c, X, Z, 420, 300 + 90 * rnd(i, 2), "#3a1a20", i, 0.8);
      const p = c.p(X + 200, -300, Z);
      E.fire(g, p[0], p[1], p[2] * 5, t, i * 3);
      for (let j = 0; j < 3; j++)
        trail(g, t, {
          rate: 3,
          life: 3,
          col: "#5a2424",
          a: 0.5,
          r0: 40,
          r1: 230,
          vx: 60,
          vy: -130,
          seed: i * 7 + j,
          pos: () => c.p(X + 200, -420, Z),
        });
    }
    const cv = S.cav("adal", "fire", "n", scim);
    E.army(g, c, {
      S: cv,
      n: 16,
      rows: 3,
      x0: -700,
      dx: 330,
      z0: 260,
      dz: 330,
      vx: 900,
      t,
      rate: 900 / HG,
      haze: [[150, 50, 30], 0.34],
    });
    dustRow(g, c, t, -500, 1600, 200, "#a0492c", 900, 0.4, 1, 6);
    [
      [-60, -60, "chest"],
      [430, 60, "blk"],
    ].forEach(([x, z, h], i) => {
      const X = x + 830 * t;
      ride(
        g,
        c,
        X,
        z,
        {
          h: horse(t + i, "gallop", X / HG + i * 0.4, 1, h),
          m: {
            ...C.adal(t, 0.6, i),
            ...(i
              ? lance
              : {
                  armF: [120 + 20 * Math.sin(t * 5), 30],
                  prop: { F: (q, a) => M.sword(q, a, 40 + 24 * Math.sin(t * 5)) },
                }),
          },
        },
        L("fire"),
      );
    });
    dustRow(g, c, t, -260, 560, -80, "#b8572f", 830, 0.5, 9, 4);
    embers(g, t, { n: 70, sp: 260, drift: 220 });
    return { tint: [[255, 90, 40], 0.16], vig: 0.6, bloom: 0.7 };
  };
  const s3b = (g, t) => {
    const k = ss(0, 3.8, t),
      c = makeCam({ x: 10, y: -210, z: lerp(-620, -480, k), f: 1500, hy: 1040 });
    night3(g, t + 5, c, 1040);
    for (let i = 0; i < 5; i++) {
      const p = c.p(-2600 + i * 1300, 0, 5200);
      E.fire(g, p[0], p[1], p[2] * 14, t, i * 5);
    }
    for (let i = 0; i < 6; i++)
      trail(g, t + 9, {
        rate: 2,
        life: 5,
        col: "#4a1c20",
        a: 0.5,
        r0: 60,
        r1: 300,
        vx: 40,
        vy: -120,
        seed: i * 9,
        pos: () => c.p(-2600 + i * 1040, -300, 5200),
      });
    E.ground(g, c, { near: "#1c0c16", far: "#7a2a1c", grass: "#4a1a18", stone: "#3a1a20", t });
    E.army(g, c, {
      S: S.pose("adal", "fire", "st", (p) => ({
        armF: [18, 84],
        breath: Math.sin(p * TAU),
        prop: { F: (q, h) => M.spear(q, h, 3 + 1.5 * Math.sin(p * TAU), 230) },
      })),
      n: 14,
      rows: 3,
      x0: -720,
      dx: 112,
      z0: 260,
      dz: 150,
      t,
      rate: 0.35,
      haze: [[120, 40, 28], 0.3],
    });
    man(
      g,
      c,
      -190,
      90,
      {
        ...C.adal(t, 0.3, 0),
        armF: [30, 80],
        prop: { F: (q, h) => M.flag(q, h, 2, "#1f4a33", t, 1.1, "crescent", 300) },
      },
      L("fire"),
      { box: [-260, -420, 170, 14] },
    );
    const re = seq(t, [0.5, 0], [1.1, 1], [1.7, 1], [2.4, 0]);
    ride(
      g,
      c,
      20,
      0,
      {
        h: { ...horse(t, "stand", 0, 0.2, "blk"), to: "rear", k: re, head: 5 * Math.sin(t * 2) },
        m: {
          ...C.gragn(t, 0.5),
          armF: [lerp(40, 150, ss(0.6, 1.2, t)), lerp(60, 12, ss(0.6, 1.2, t))],
          prop: { F: (q, h) => M.sword(q, h, lerp(30, 12, ss(0.6, 1.2, t))) },
        },
      },
      L("fire"),
    );
    embers(g, t + 3, { n: 60, sp: 170, drift: 90 });
    return { tint: [[255, 90, 40], 0.16], vig: 0.62, bloom: 0.7 };
  };

  // ---- 4: the Portuguese fleet
  const shipAt = (g, f, t, x, y, s, i, l, flip) => {
    const b = Math.sin(t * 1.1 + i * 2) * 5 * s,
      r = 0.022 * Math.sin(t * 0.9 + i);
    fig(g, { x, y: y + b, s, rot: r, flip, box: [-230, -345, 240, 24], light: l }, (q) =>
      f(q, t, i),
    );
    for (let k = 0; k < 9; k++) {
      const u = (t * 0.5 + k / 9) % 1;
      g.fillStyle = `rgba(255,250,235,${0.4 * (1 - u)})`;
      g.beginPath();
      g.ellipse(
        x + (flip ? -1 : 1) * (120 - 260 * u) * s,
        y + (8 + 9 * u) * s + 3 * Math.sin(k + t * 3),
        (16 + 30 * u) * s,
        (2.6 + 2 * u) * s,
        0,
        0,
        TAU,
      );
      g.fill();
    }
  };
  const s4 = (g, t) => {
    const hy = 850 + 7 * Math.sin(t * 0.9);
    E.sky(g, {
      hy,
      t,
      key: "d",
      stops: [
        [0, "#1d3a5e"],
        [0.6, "#6f9aa8"],
        [1, "#ffdfa4"],
      ],
      sun: { x: 300, y: hy - 74, r: 52, col: [255, 200, 130] },
      clouds: [
        { y: 90, lit: "#ffe9c8", sh: "#4a6a88", s: 1.2, v: 14 },
        { y: 420, lit: "#fff0cf", sh: "#8aa0a4", s: 0.8, v: 22 },
      ],
    });
    E.sea(g, { hy, t, deep: "#123a52", light: "#8fbbb0", gx: 300, chop: 1.25, ox: t * 60 });
    const l = {
      shadow: 0,
      amb: [40, 60, 90],
      ambK: 0.14,
      dir: [-0.75, -0.5],
      rim: [255, 224, 165],
      rimK: 1,
      shade: [14, 20, 50],
      shadeK: 0.45,
    };
    shipAt(g, E.carrack, t, 200 + 12 * t, 900, 0.62, 3, l);
    shipAt(g, E.carrack, t, 890 + 9 * t, 905, 0.54, 4, l);
    shipAt(g, E.carrack, t, 760 + 22 * t, 1010, 1.15, 1, l);
    shipAt(g, E.carrack, t, 190 + 62 * t, 1235 + 6 * t, 2.35, 0, l);
    E.birds(g, t, { x: 560, y: 560, vx: -30, n: 8, col: "#fff6e6", s: 1.2 });
    // near swell in front of the hull
    for (let j = 0; j < 4; j++) {
      g.beginPath();
      g.moveTo(-10, H);
      for (let x = -10; x <= W + 30; x += 24)
        g.lineTo(
          x,
          1330 +
            j * 130 +
            26 * Math.sin((x + t * 60) / (240 + j * 60) + t * (1.4 - j * 0.1) + j * 2) +
            14 * noise(x / 160 + t * 0.5, j),
        );
      g.lineTo(W + 30, H);
      g.fillStyle = css(mix("#1b5066", "#0b2a40", j / 3), 0.92);
      g.fill();
    }
    return { tint: [[255, 220, 170], 0.12], vig: 0.45 };
  };

  // ---- 5: the bargain with da Gama
  const s5 = (g, t) => {
    const k = io(clamp(t / 6.4)),
      c = makeCam({
        x: lerp(-40, 0, k),
        y: lerp(-260, -165, k),
        z: lerp(-880, -470, k),
        f: 1500,
        hy: lerp(900, 1000, k),
      }),
      hy = c.p(0, 0, 1e7)[1];
    E.sky(g, {
      hy,
      t,
      key: "e",
      stops: [
        [0, "#38577c"],
        [0.5, "#c08a80"],
        [0.85, "#ffc27a"],
        [1, "#ffe6b0"],
      ],
      sun: { x: 560, y: hy - 90, r: 60, col: [255, 196, 110] },
      clouds: [
        { y: 120, lit: "#ffd9ac", sh: "#7a6a86", s: 1.2, v: 10 },
        { y: 400, lit: "#ffe2b0", sh: "#c98a78", s: 0.8, v: 15 },
      ],
    });
    E.ridge(g, c, {
      Z: 70000,
      h: 9000,
      col: "#a37a80",
      foot: "#f0b98a",
      type: "amba",
      seed: 22,
      L: 20000,
    });
    E.ridge(g, c, {
      Z: 22000,
      h: 2300,
      col: "#7a5a50",
      foot: "#c99068",
      type: "peaks",
      seed: 5,
      L: 8000,
    });
    E.ground(g, c, {
      near: "#6f4a34",
      far: "#d49a68",
      grass: "#b08a3e",
      stone: "#9a7258",
      t,
      n: 190,
    });
    const v = 104,
      po = S.march("portuguese", "gold", "g", gunSh),
      ba = S.march("bahri", "gold", "g", spearUp);
    E.army(g, c, {
      S: po,
      n: 26,
      rows: 2,
      x0: -2900,
      dx: 130,
      z0: 560,
      dz: 130,
      vx: v,
      t,
      rate: v / WALK,
      jit: 0.25,
      haze: [[230, 160, 110], 0.28],
    });
    E.army(g, c, {
      S: ba,
      n: 26,
      rows: 2,
      x0: -2700,
      dx: 130,
      z0: 300,
      dz: 130,
      vx: v,
      t,
      rate: v / WALK,
      jit: 0.25,
      haze: [[230, 160, 110], 0.2],
    });
    man(
      g,
      c,
      -260,
      120,
      {
        ...C.bahri(t, 0.3, 0),
        armF: [30, 80],
        prop: { F: (q, h) => M.flag(q, h, 2, "#1f4e79", t, 1, "cross", 280) },
      },
      L("back"),
      { box: [-260, -420, 170, 14] },
    );
    man(
      g,
      c,
      270,
      120,
      {
        ...C.portuguese(t, 0.3, 1),
        armF: [30, 80],
        prop: { F: (q, h) => M.flag(q, h, 2, "#e6dcc6", -t + 40, 1, null, 280) },
      },
      L("back"),
      { flip: 1, box: [-260, -420, 170, 14] },
    );
    const w = ss(0, 2.2, t),
      d = lerp(150, 45, w),
      pw = (150 - d) / WALK,
      st = 1 - ss(1.7, 2.3, t),
      cl = ss(2.0, 2.9, t),
      sh = cl * 3 * Math.sin(Math.max(0, t - 2.9) * 7) * Math.exp(-Math.max(0, t - 2.9));
    const A = (o) => ({
      ...o,
      gait: st > 0.02 ? "walk" : "stand",
      p: pw * 1.0,
      ...(st > 0.02 ? {} : { legF: [9, 4, 0], legB: [-10, 3, 0] }),
      armF: [lerp(4, 58, cl) + sh, lerp(14, 26, cl)],
      armB: [-6, 16],
      nod: 5 * ss(3.4, 4.0, t) * (1 - ss(4.2, 4.8, t)),
    });
    man(g, c, -d, 0, A(C.yeshaq(t, 0.45)), L("gold"));
    man(
      g,
      c,
      d,
      0,
      {
        ...A({
          ...C.portuguese(t, 0.3, 0),
          cloak: "#7a2b32",
          cloakTrim: "#d9a63a",
          cloakLen: 84,
          skin: "#c99572",
        }),
      },
      L("gold", { dir: [0.65, -0.75] }),
      { flip: 1 },
    );
    K.embers(g, t, { n: 30, sp: 40, sz: 2.2, col: [255, 226, 170] });
    return { tint: [[255, 190, 120], 0.16], vig: 0.48 };
  };

  // ---- 6: Wayna Daga
  const plain = (g, t, c, key, o = {}) => {
    const hy = c.p(0, 0, 1e7)[1];
    E.sky(g, {
      hy,
      t,
      key,
      stops: o.stops || [
        [0, "#27507c"],
        [0.5, "#86a9b4"],
        [0.9, "#ffe2a8"],
        [1, "#fff0c8"],
      ],
      sun: { x: 760, y: hy - 230, r: 46, col: o.sun || [255, 224, 150] },
      clouds: [
        { y: 100, lit: o.cl || "#fff0d6", sh: o.cs || "#7890a4", s: 1.2, v: 16 },
        { y: 430, lit: "#ffeccc", sh: "#c0a898", s: 0.8, v: 26 },
      ],
    });
    E.ridge(g, c, {
      Z: 60000,
      h: 9000,
      col: o.r1 || "#8d8b98",
      foot: o.f1 || "#edcf9e",
      type: "amba",
      seed: o.seed || 31,
      L: 19000,
    });
    E.ridge(g, c, {
      Z: 18000,
      h: 1700,
      col: o.r2 || "#857052",
      foot: o.f2 || "#d8b070",
      type: "hills",
      seed: 8,
      L: 6000,
    });
    E.ground(g, c, {
      near: o.near || "#80603a",
      far: o.far || "#e0b56e",
      grass: o.grass || "#c0a040",
      stone: o.stone || "#a88860",
      t,
      n: 210,
      wind: 1.6,
    });
  };
  const s6a = (g, t) => {
    const v = 900,
      X = v * t,
      c = makeCam({
        x: X + seq(t, [0, 190], [4.2, -40]),
        y: -190 + 12 * noise(t * 2, 4),
        z: seq(t, [0, -640], [4.2, -520]),
        f: 1500,
        hy: 1010,
        sx: 6 * noise(t * 10, 1),
        sy: 8 * noise(t * 12, 2),
        roll: 0,
      });
    plain(g, t, c, "f");
    const cv = S.cav("bahri", "day", "w", lance),
      im = S.cav("imperial", "day", "w", lance),
      H0 = [[230, 180, 120], 0.3];
    E.army(g, c, {
      S: im,
      n: 30,
      rows: 3,
      x0: -1500,
      dx: 300,
      z0: 620,
      dz: 330,
      vx: 900,
      t,
      rate: v / HG,
      haze: H0,
    });
    E.army(g, c, {
      S: cv,
      n: 26,
      rows: 2,
      x0: -1300,
      dx: 330,
      z0: 260,
      dz: 190,
      vx: 900,
      t,
      rate: v / HG,
      haze: [[230, 180, 120], 0.2],
    });
    dustRow(g, c, t, -900, 700, 200, "#d8b07a", v, 0.4, 3, 7);
    ride(
      g,
      c,
      X + 215 + 20 * Math.sin(t),
      130,
      {
        h: horse(t, "gallop", X / HG + 0.35, 1, "grey"),
        m: {
          ...C.emperor(t, 0.6),
          skirt: 0.62,
          armF: [60, 50],
          prop: { F: (q, h) => M.spear(q, h, 62, 220) },
        },
      },
      L("day"),
    );
    const fl = X - 330;
    ride(
      g,
      c,
      fl,
      90,
      {
        h: horse(t, "gallop", fl / HG + 0.6, 1, "bay"),
        m: {
          ...C.bahri(t, 0.6, 1),
          armF: [40, 80],
          prop: { F: (q, h) => M.flag(q, h, -8, "#1f4e79", t, 1.6, "cross", 260) },
        },
      },
      L("day"),
      { box: [-330, -470, 230, 16] },
    );
    const sw = 20 * Math.sin(t * 3.2);
    ride(
      g,
      c,
      X,
      0,
      {
        h: horse(t, "gallop", X / HG, 1, "y"),
        m: {
          ...C.yeshaq(t, 0.7),
          armF: [128 + sw, 18],
          armB: [44, 40],
          prop: { F: (q, h) => M.sword(q, h, 52 + sw) },
        },
        reinsB: 1,
      },
      L("day"),
    );
    dustRow(g, c, t, -140, 60, -30, "#e6c08a", v, 0.55, 40, 3);
    const X2 = -900 + 1500 * t - 1500 * 1.1;
    ride(
      g,
      c,
      X2,
      -330,
      { h: horse(t, "gallop", X2 / HG, 1, "blk"), m: { ...C.imperial(t, 0.6, 1), ...lance } },
      L("back", { ambK: 0.6 }),
    );
    return { tint: [[255, 214, 140], 0.14], vig: 0.45 };
  };
  const s6b = (g, t0) => {
    const hit = 0.75,
      t = t0 < hit ? t0 : hit + (t0 - hit) * 0.55,
      v = 620,
      c = makeCam({
        x: -v * t * 0.93 + 40,
        y: -190,
        z: seq(t0, [0, -640], [3.3, -500]),
        f: 1500,
        hy: 1010,
        sx: 7 * noise(t0 * 10, 1),
        sy: 7 * noise(t0 * 11, 2) + (t0 > hit && t0 < hit + 0.3 ? 10 * Math.sin(t0 * 80) : 0),
      });
    plain(g, t, c, "f", { seed: 37 });
    E.army(g, c, {
      S: S.cav("adal", "day", "w2", scim),
      n: 22,
      rows: 3,
      x0: -3200,
      dx: 330,
      z0: 320,
      dz: 300,
      vx: -v,
      t,
      rate: v / HG,
      flip: 1,
      haze: [[230, 180, 120], 0.3],
    });
    dustRow(g, c, t, -900, 900, 220, "#d8b07a", -v, 0.42, 3, 7);
    const Xh = -v * t,
      u = Math.max(0, t - hit),
      l = L("day", { dir: [0.5, -0.85] });
    ride(
      g,
      c,
      Xh + 300,
      110,
      {
        h: horse(t, "gallop", -Xh / HG + 0.5, 0.9, "bay"),
        m: {
          ...C.adal(t, 0.6, 0),
          armF: [40, 80],
          prop: {
            F: (q, h) =>
              M.flag(q, h, -6 - 95 * ss(0.5, 1.3, u), "#1f4a33", t, 1.6, "crescent", 270),
          },
        },
      },
      l,
      { flip: 1, box: [-340, -480, 330, 60] },
    );
    if (u <= 0)
      ride(
        g,
        c,
        Xh,
        0,
        {
          h: horse(t, "gallop", -Xh / HG, 0.9, "blk"),
          m: { ...C.gragn(t, 0.6), armF: [120, 24], prop: { F: (q, h) => M.sword(q, h, 40) } },
        },
        l,
        { flip: 1 },
      );
    else {
      const p = c.p(Xh - 160 * u, 0, 0);
      fig(g, { x: p[0], y: p[1], s: p[2], box: HORSE.box, light: l, flip: 1 }, (q) =>
        HORSE.draw(q, horse(t, "gallop", -(Xh - 160 * u) / HG, 1, "blk")),
      );
      const f = clamp(u / 0.8),
        X = Xh + 260 * u * (1 - 0.35 * f) + (u > 0.8 ? v * (u - 0.8) * 0.9 : 0),
        Y = -150 - 90 * f + 250 * f * f,
        q = c.p(X, Math.min(-22, Y), 0);
      fig(
        g,
        {
          x: q[0],
          y: q[1],
          s: q[2],
          flip: 1,
          gy: c.p(0, 0, 0)[1],
          box: [-200, -200, 200, 200],
          light: L("day", { shadow: 0 }),
          rot: -1.75 * io(f),
        },
        (z) => {
          z.translate(0, 10);
          M.draw(z, {
            ...C.gragn(t, 0.8),
            hipY: 0,
            legF: [lerp(62, 30, f), lerp(74, 30, f), 10],
            legB: [lerp(58, 4, f), 40, 10],
            armF: [lerp(120, 170, f), 20],
            armB: [lerp(30, 140, f), 30],
            headLean: -20,
          });
        },
      );
      if (u > 0.62)
        for (let i = 0; i < 16; i++) {
          const a = u - 0.62,
            z = c.p(
              X + (rnd(i, 4) - 0.5) * 320 * Math.sqrt(a),
              -20 - 70 * rnd(i, 5) * Math.sqrt(a),
              -10,
            );
          smoke(
            g,
            "#e0b880",
            z[0],
            z[1],
            (30 + 150 * Math.sqrt(a)) * (0.6 + rnd(i, 6)),
            0.55 * Math.exp(-a * 0.8),
            i,
          );
        }
    }
    const mz = [
      [-60, 640],
      [-20, 700],
      [30, 610],
      [-40, 760],
    ];
    mz.forEach(([dx, y], i) => {
      const a = t0 - 0.42 - i * 0.09;
      if (a > 0) {
        if (a < 0.12) glow(g, dx + 70, y + 330, 420, [255, 210, 130], 0.9 * (1 - a / 0.12));
        for (let j = 0; j < 5; j++)
          smoke(
            g,
            "#e8dcc8",
            dx + 90 + j * 60 * Math.sqrt(a) + 40 * a,
            y + 330 - 40 * a,
            60 + 130 * Math.sqrt(a) + j * 8,
            0.5 * Math.exp(-a * 1.1),
            i * 7 + j,
          );
      }
    });
    return { tint: [[255, 200, 130], 0.14], vig: 0.5 };
  };

  // ---- 7: the Ottomans land, then climb
  const s7a = (g, t) => {
    const hy = 790;
    E.sky(g, {
      hy,
      t,
      key: "g",
      stops: [
        [0, "#0e1a34"],
        [0.5, "#2f4660"],
        [0.85, "#a35a4a"],
        [1, "#f0a064"],
      ],
      sun: { x: 780, y: hy - 30, r: 60, col: [255, 120, 60] },
      clouds: [
        { y: 60, lit: "#7a5a68", sh: "#121c34", s: 1.5, v: 22, n: 12 },
        { y: 360, lit: "#d8785a", sh: "#2a3450", s: 1, v: 34, n: 10 },
      ],
    });
    E.sea(g, {
      hy,
      t,
      deep: "#0c2036",
      light: "#a86a54",
      gx: 780,
      glit: [255, 160, 90],
      chop: 1.2,
      ox: t * 40,
    });
    const l = {
      shadow: 0,
      amb: [16, 26, 56],
      ambK: 0.4,
      dir: [0.7, -0.5],
      rim: [255, 160, 90],
      rimK: 1,
      shade: [6, 10, 30],
      shadeK: 0.55,
    };
    for (let i = 0; i < 7; i++)
      shipAt(g, E.galley, t, 60 + i * 165 + 14 * t, 822 + 10 * (i % 2), 0.4, i, l);
    for (let i = 0; i < 3; i++)
      shipAt(g, E.galley, t, 60 + i * 420 + 26 * t, 930 + 26 * (i % 2), 0.95, i + 8, l);
    shipAt(g, E.galley, t, -170 + 170 * t, 1230, 2.5, 20, l);
    for (let j = 0; j < 4; j++) {
      g.beginPath();
      g.moveTo(-10, H);
      for (let x = -10; x <= W + 30; x += 24)
        g.lineTo(
          x,
          1300 +
            j * 130 +
            24 * Math.sin((x + t * 90) / (230 + j * 60) + t * 1.4 + j * 2) +
            13 * noise(x / 160 + t * 0.5, j),
        );
      g.lineTo(W + 30, H);
      g.fillStyle = css(mix("#14344c", "#081626", j / 3), 0.92);
      g.fill();
    }
    return { tint: [[255, 110, 70], 0.12], vig: 0.6 };
  };
  const slope = (g, a, f) => {
    g.save();
    g.translate(W / 2, 1150);
    g.rotate(a);
    g.translate(-W / 2, -1150);
    f();
    g.restore();
  };
  const hill = (g, c, t, near, far, grass) => {
    const y = c.p(0, 0, 900)[1];
    g.fillStyle = E.vgrad(g, y, H + 400, [
      [0, far],
      [0.3, mix(far, near, 0.6)],
      [1, near],
    ]);
    g.fillRect(-500, y, W + 1000, H + 700);
    for (let i = 0; i < 200; i++) {
      const Z = 880 - 1200 * rnd(i, 3),
        sp = 3200,
        X = ((((rnd(i, 4) * sp - c.x) % sp) + sp) % sp) - sp / 2 + c.x,
        p = c.p(X, 0, Z);
      if (!c.seen(Z)) continue;
      const h = (10 + 20 * rnd(i, 5)) * p[2];
      if (i % 3) {
        g.fillStyle = css(i % 2 ? grass : mix(grass, "#ffe0a0", 0.25));
        for (let b = -1; b < 2; b++) {
          g.beginPath();
          g.moveTo(p[0] + b * 4 * p[2] - 2, p[1]);
          g.quadraticCurveTo(
            p[0] + b * 5 * p[2],
            p[1] - h * 0.6,
            p[0] + b * 7 * p[2] - h * (0.3 + 0.2 * Math.sin(t * 3 + i)),
            p[1] - h,
          );
          g.lineTo(p[0] + b * 4 * p[2] + 3, p[1]);
          g.fill();
        }
      } else
        shape(
          g,
          [
            [p[0] - h * 1.4, p[1]],
            [p[0] - h, p[1] - h * 0.8],
            [p[0] + h * 0.4, p[1] - h],
            [p[0] + h * 1.5, p[1]],
          ],
          i % 2 ? dark(near, 0.3) : mix(near, "#ffd0a0", 0.2),
        );
    }
  };
  const s7b = (g, t) => {
    const v = 104,
      c = makeCam({ x: v * t * 0.55, y: -230, z: -700, f: 1450, hy: 860 }),
      d = makeCam({ x: t * 60, y: -200, z: -600, f: 1450, hy: 1120 });
    E.sky(g, {
      hy: 1120,
      t,
      key: "h",
      stops: [
        [0, "#182440"],
        [0.55, "#6b5068"],
        [0.9, "#e08a5c"],
        [1, "#ffbf80"],
      ],
      clouds: [
        { y: 80, lit: "#a87078", sh: "#1f2844", s: 1.4, v: 18, n: 11 },
        { y: 380, lit: "#f0a070", sh: "#5a4660", s: 1, v: 30 },
      ],
    });
    E.ridge(g, d, {
      Z: 60000,
      h: 11000,
      col: "#6a4a64",
      foot: "#d88a64",
      type: "amba",
      seed: 4,
      L: 21000,
    });
    slope(g, -0.21, () => {
      hill(g, c, t, "#4a2c26", "#a8664a", "#8a5c30");
      for (let i = 0; i < 5; i++)
        E.house(g, c, 520 + i * 330, 760, 270, 230 + 90 * rnd(i, 1), "#8a5a4a", i + 3, 0.9);
      const jn = S.march("janissary", "back", "j", gunSh);
      E.army(g, c, {
        S: jn,
        n: 34,
        rows: 4,
        x0: -3300,
        dx: 118,
        z0: 130,
        dz: 130,
        vx: v,
        t,
        rate: v / WALK,
        jit: 0.2,
        haze: [[210, 120, 84], 0.2],
      });
      [
        [-240, 1],
        [40, 0],
        [300, 1],
      ].forEach(([x], i) => {
        const X = x + v * t;
        man(
          g,
          c,
          X,
          20,
          {
            ...C.janissary(t, 0.3, i),
            gait: "walk",
            p: X / WALK,
            armF: [30, 80],
            prop: {
              F: (z, h) =>
                M.flag(z, h, 6, i === 1 ? "#2a5a48" : "#a3202c", t + i, 1.2, "crescent", 290),
            },
          },
          L("back"),
          { box: [-280, -430, 170, 14] },
        );
      });
      dustRow(g, c, t, -500, 500, 40, "#c98560", v, 0.22, 3, 5);
    });
    return { tint: [[255, 120, 80], 0.13], vig: 0.55 };
  };
  // ---- 8: he throws them back to the coast
  const s8 = (g, t) => {
    const v = 860,
      X = v * t,
      c = makeCam({
        x: X + 130 - 50 * t,
        y: -230,
        z: -760,
        f: 1450,
        hy: 900,
        sx: 6 * noise(t * 10, 1),
        sy: 8 * noise(t * 12, 2),
      }),
      hy = 960;
    E.sky(g, {
      hy,
      t,
      key: "i",
      stops: [
        [0, "#3a6f96"],
        [0.6, "#a7cdc9"],
        [1, "#fff0c4"],
      ],
      sun: { x: 830, y: 560, r: 48, col: [255, 236, 170] },
      clouds: [{ y: 120, lit: "#fffaf0", sh: "#8fb0bc", s: 1.2, v: 20 }],
    });
    E.sea(g, { hy, t, deep: "#1d5a72", light: "#c4dccb", gx: 830, bot: 1300 });
    for (let i = 0; i < 5; i++)
      shipAt(g, E.galley, t, 480 + i * 130, 985 + 8 * (i % 2), 0.3, i, {
        shadow: 0,
        amb: [90, 120, 130],
        ambK: 0.35,
        shadeK: 0.3,
      });
    slope(g, 0.2, () => {
      hill(g, c, t, "#7c5434", "#d0a268", "#b09a44");
      const rn = S.run("janissary", "day", "f", { armF: [70, 70], armB: [40, 90] });
      E.army(g, c, {
        S: rn,
        n: 12,
        rows: 3,
        x0: 210,
        dx: 150,
        z0: 60,
        dz: 170,
        vx: 800,
        t,
        rate: 2.9,
        haze: [[226, 184, 130], 0.2],
      });
      E.army(g, c, {
        S: S.cav("bahri", "day", "w", lance),
        n: 14,
        rows: 3,
        x0: -4300,
        dx: 310,
        z0: 130,
        dz: 190,
        vx: v,
        t,
        rate: v / HG,
        haze: [[226, 184, 130], 0.2],
      });
      dustRow(g, c, t, -1200, 700, 100, "#dcb888", v, 0.42, 3, 8);
      const tu = X + 330 + 60 * Math.sin(t);
      man(
        g,
        c,
        tu,
        30,
        {
          ...C.janissary(t, 0.7, 1),
          gait: "run",
          p: tu / RUN,
          armF: [100 + 20 * Math.sin(t * 9), 60],
          armB: [70, 70],
          headLean: -10,
        },
        L("day"),
      );
      ride(
        g,
        c,
        X,
        0,
        {
          h: horse(t, "gallop", X / HG, 1, "y"),
          m: {
            ...C.yeshaq(t, 0.7),
            armF: [seq(t, [0.6, 130], [1.2, 74], [2, 128], [2.8, 128], [3.3, 70]), 20],
            armB: [44, 40],
            prop: { F: (q, h, an) => M.sword(q, h, 40 + (130 - an) * 0.8) },
          },
          reinsB: 1,
        },
        L("day"),
      );
      dustRow(g, c, t, -160, 60, -30, "#ead0a0", v, 0.55, 40, 3);
    });
    return { tint: [[255, 236, 190], 0.12], vig: 0.42 };
  };

  // ---- 9: Menas crowned; Yeshaq does not kneel; the lost fight
  const court = (g, t, who, X, o = {}) => {
    const c = makeCam({ x: o.x ?? 0, y: o.y ?? -190, z: o.z ?? -520, f: 1300, hy: 1000 }),
      top = E.hall(g, c, t, o.hall);
    E.throne(g, c, 150, 520);
    const p = c.p(150, -66, 500);
    fig(
      g,
      {
        x: p[0],
        y: p[1],
        s: p[2] * (o.boy ? 0.88 : 1),
        flip: 1,
        box: M.box,
        light: L("hall", { shadow: 0 }),
        noShadow: 1,
      },
      (q) =>
        M.draw(q, {
          ...who,
          gait: "sit",
          armF: [30 + 3 * Math.sin(t), 62],
          breath: Math.sin(t * 1.6),
          nod: o.nod || 0,
        }),
    );
    return [c, top];
  };
  const s9a = (g, t) => {
    const [c, top] = court(g, t, C.emperor(t, 0.1), 0, {
      x: lerp(-90, 0, ss(0, 3, t)),
      y: -165,
      z: lerp(-470, -330, ss(0, 3, t)),
    });
    const kn = (d) => ss(0.5 + d, 1.3 + d, t),
      pose = (k) => ({
        legF: [lerp(5, 84, k), lerp(3, 96, k), 0],
        legB: [lerp(-6, 2, k), lerp(2, 92, k), 62 * k],
        lean: 22 * k,
        headLean: 6 - 24 * k,
        armF: [lerp(3, 40, k), lerp(12, 50, k)],
      });
    for (const [x, z, w, d, f] of [
      [-330, 520, 0, 0.1, 0],
      [-240, 420, 1, 0.25, 0],
      [-420, 380, 1, 0.3, 0],
      [420, 460, 0, 0.2, 1],
      [510, 360, 1, 0.35, 1],
      [-300, 270, 0, 0.4, 0],
      [380, 260, 1, 0.45, 1],
    ])
      man(
        g,
        c,
        x,
        z,
        { ...C.imperial(t, 0.05, w), short: 0, skirt: 0.86, ...pose(kn(d)) },
        L("hall"),
        { flip: f },
      );
    man(
      g,
      c,
      -92,
      60,
      { ...C.yeshaq(t, 0.12), breath: Math.sin(t * 1.6), armF: [6, 20], nod: -2 * ss(1.4, 2.2, t) },
      L("hall"),
    );
    top();
    return { tint: [[255, 180, 110], 0.14], vig: 0.6 };
  };
  const s9b = (g, t) => {
    g.fillStyle = E.vgrad(g, 0, H, [
      [0, "#2a1218"],
      [0.6, "#5a2a26"],
      [1, "#1c0c14"],
    ]);
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 5; i++)
      glow(
        g,
        160 + i * 220 - 14 * t,
        520 + 60 * rnd(i, 2),
        170 + 60 * rnd(i, 3),
        [255, 170, 90],
        0.24 + 0.05 * Math.sin(t * 9 + i),
      );
    face(
      g,
      325 + 8 * t,
      1230,
      8.2 + 0.25 * t,
      yh(t, 0, {
        brow: 0.75 * ss(0.3, 1.1, t),
        blink: Math.max(0, 1 - Math.abs(t - 0.45) / 0.09),
        gaze: lerp(0, 0.7, ss(0.3, 0.8, t)),
      }),
      L("hall", { dir: [0.75, -0.5] }),
    );
    K.embers(g, t, { n: 24, sp: 26, sz: 2.4, col: [255, 200, 140] });
    return { tint: [[255, 150, 90], 0.14], vig: 0.6 };
  };
  const s9c = (g, t) => {
    const X = 40 + 78 * t,
      c = makeCam({ x: 60 + 34 * t, y: -210, z: -660, f: 1500, hy: 980 }),
      fl =
        Math.max(0, 1 - Math.abs(t - 0.35) / 0.1) + 0.6 * Math.max(0, 1 - Math.abs(t - 0.6) / 0.12);
    E.sky(g, {
      hy: 980,
      t,
      key: "k",
      stops: [
        [0, "#0a1020"],
        [0.6, "#24344e"],
        [1, "#5a6a80"],
      ],
      clouds: [
        { y: 0, lit: "#4a5a74", sh: "#0c1424", s: 1.6, v: 40, n: 13 },
        { y: 360, lit: "#5a6c86", sh: "#18243a", s: 1.2, v: 60, n: 12 },
      ],
    });
    if (fl > 0) {
      g.fillStyle = `rgba(200,215,255,${0.4 * fl})`;
      g.fillRect(0, 0, W, 980);
    }
    E.ridge(g, c, {
      Z: 30000,
      h: 4200,
      col: "#26344c",
      foot: "#4a5a72",
      type: "amba",
      seed: 12,
      L: 9000,
    });
    E.ground(g, c, {
      near: "#1c1c26",
      far: "#46566c",
      grass: "#3a4a44",
      stone: "#3c4658",
      t,
      n: 170,
    });
    const l = L("night");
    for (let i = 0; i < 16; i++) {
      const x = -700 + i * 120 + 60 * rnd(i, 1),
        z = 40 + 700 * rnd(i, 2),
        p = c.p(x, 0, z),
        s = p[2];
      g.save();
      g.translate(p[0], p[1]);
      g.scale(s, s);
      if (i % 5 === 2) M.flag(g, [0, -60], -22 + 30 * rnd(i, 4), "#26405e", t + i, 0.35, null, 190);
      else M.spear(g, [0, -50], -34 + 68 * rnd(i, 3), 130 + 40 * rnd(i, 5), "#2c2a30", 0.4);
      g.restore();
      if (i % 4 === 0) {
        g.save();
        g.translate(p[0] + 30, p[1]);
        g.scale(s, s * 0.4);
        M.shield(g, [0, 0], 26, "#2c2830", 1);
        g.restore();
      }
    }
    ride(
      g,
      c,
      X,
      0,
      {
        h: { ...horse(t, "walk", X / HW, 0.1, "y"), neck: 20, head: 14 },
        m: { ...C.yeshaq(t, 0.5), lean: 20, headLean: -16, nod: 16, armF: [24, 40] },
      },
      l,
    );
    E.rain(g, t, 1, 0.2);
    return { vig: 0.6, tint: [[70, 100, 170], 0.16] };
  };

  // ---- 10: the bargain in the tent
  const tent = (g, t, sw) => {
    g.fillStyle = "#2a100f";
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 15; i++) {
      const a = i / 15 - 0.5,
        b = (i + 1) / 15 - 0.5,
        w = 6 * Math.sin(t * 0.8 + i);
      g.fillStyle = css(i % 2 ? "#7a2226" : "#a8784a");
      g.beginPath();
      g.moveTo(W / 2 + a * 200, -260);
      g.lineTo(W / 2 + b * 200, -260);
      g.lineTo(W / 2 + b * 2300 + w, 1180);
      g.lineTo(W / 2 + a * 2300 + w, 1180);
      g.fill();
    }
    g.fillStyle = E.vgrad(g, 0, 1180, [
      [0, "rgba(20,6,10,.9)"],
      [0.45, "rgba(30,8,10,.45)"],
      [1, "rgba(30,8,10,.72)"],
    ]);
    g.fillRect(0, 0, W, 1180);
    g.fillStyle = E.vgrad(g, 1150, H, [
      [0, "#5b2320"],
      [1, "#1a080c"],
    ]);
    g.fillRect(0, 1150, W, H);
    for (let i = 0; i < 7; i++) {
      g.strokeStyle = `rgba(217,166,58,${0.34 - i * 0.03})`;
      g.lineWidth = 3 + i;
      g.beginPath();
      g.ellipse(W / 2, 1420 + i * 34, 260 + i * 96, 60 + i * 34, 0, 0, TAU);
      g.stroke();
    }
    const lx = W / 2 + sw * 60,
      ly = 560;
    g.strokeStyle = "#1a0c0c";
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(W / 2, -10);
    g.lineTo(lx, ly - 60);
    g.stroke();
    return [lx, ly];
  };
  const lampion = (g, x, y, s, t) => {
    const f = 1 + 0.05 * Math.sin(t * 13) + 0.04 * Math.sin(t * 21);
    glow(g, x, y, 760 * s * f, [255, 160, 70], 0.75);
    shape(
      g,
      [
        [x - 34 * s, y - 40 * s, 1],
        [x + 34 * s, y - 40 * s, 1],
        [x + 46 * s, y],
        [x + 30 * s, y + 46 * s, 1],
        [x - 30 * s, y + 46 * s, 1],
        [x - 46 * s, y],
      ],
      "#ffcf7a",
    );
    shape(
      g,
      [
        [x - 16 * s, y - 34 * s],
        [x + 16 * s, y - 34 * s],
        [x + 18 * s, y + 38 * s],
        [x - 18 * s, y + 38 * s],
      ],
      "#fff0c0",
    );
    for (const k of [-1, -0.4, 0.4, 1])
      stroke(
        g,
        [
          [x + k * 32 * s, y - 40 * s],
          [x + k * 45 * s, y],
          [x + k * 29 * s, y + 46 * s],
        ],
        "#3a2010",
        3.4 * s,
      );
    shape(
      g,
      [
        [x - 40 * s, y - 38 * s, 1],
        [x, y - 82 * s, 1],
        [x + 40 * s, y - 38 * s, 1],
      ],
      "#8a5a24",
    );
    shape(
      g,
      [
        [x - 34 * s, y + 44 * s, 1],
        [x + 34 * s, y + 44 * s, 1],
        [x, y + 66 * s, 1],
      ],
      "#8a5a24",
    );
  };
  const key = (g, x, y, s, r) => {
    g.save();
    g.translate(x, y);
    g.rotate(r);
    g.scale(s, s);
    g.strokeStyle = "#2a1c12";
    g.lineWidth = 11;
    g.beginPath();
    g.arc(-52, 0, 19, 0, TAU);
    g.stroke();
    limb(g, [-33, 0], 6, [54, 0], 6, "#2a1c12");
    shape(
      g,
      [
        [34, 2, 1],
        [34, 27, 1],
        [41, 27, 1],
        [41, 16, 1],
        [46, 16, 1],
        [46, 29, 1],
        [55, 29, 1],
        [55, 2, 1],
      ],
      "#2a1c12",
    );
    g.strokeStyle = "#d8b070";
    g.lineWidth = 3.4;
    g.beginPath();
    g.arc(-52, 0, 21, 3.4, 5.6);
    g.stroke();
    stroke(
      g,
      [
        [-30, -3],
        [50, -3],
      ],
      "#d8b070",
      3,
    );
    g.restore();
  };
  const s10a = (g, t) => {
    const sw = Math.sin(t * 1.3) * 0.5,
      [lx, ly] = tent(g, t, sw),
      c = makeCam({ x: 0, y: -170, z: lerp(-620, -500, ss(0, 3.4, t)), f: 1500, hy: 1010 }),
      l = L("lamp", { dir: [sw * 0.3, -0.9], shx: -sw * 1.2 });
    for (const [x, f] of [
      [-300, 0],
      [310, 1],
    ])
      man(g, c, x, 170, { ...C.janissary(t, 0.05, f), ...gunSh }, L("lamp", { ambK: 0.45 }), {
        flip: f,
      });
    const w = ss(0, 1.5, t),
      X = lerp(-330, -98, w),
      st = t < 1.5;
    const gv = ss(1.9, 2.7, t);
    man(
      g,
      c,
      112,
      10,
      {
        ...C.pasha(t, 0.08),
        breath: Math.sin(t * 1.5),
        armF: [lerp(16, 40, gv), lerp(76, 48, gv)],
        nod: 6 * gv,
      },
      L("lamp", { dir: [0.3 + sw * 0.3, -0.85] }),
      { flip: 1 },
    );
    man(
      g,
      c,
      X,
      0,
      {
        ...C.yeshaq(t, 0.12 + 0.3 * (1 - w)),
        gait: st ? "walk" : "stand",
        p: X / WALK,
        armF: [lerp(6, 52, gv), lerp(20, 34, gv)],
        prop: { F: (q, h) => key(q, h[0] + 7, h[1] + 9, 0.17, 1.3) },
      },
      l,
    );
    lampion(g, lx, ly, 0.9, t);
    return { tint: [[255, 140, 70], 0.16], vig: 0.62, bloom: 0.65 };
  };
  const fist = (g, x, y, s, r, skin, slv, trim, open) =>
    fig(
      g,
      {
        x,
        y,
        s,
        rot: r,
        box: [-330, -90, 110, 110],
        light: L("lamp", { shadow: 0, rimW: 1, dir: [0.1, -1] }),
      },
      (q) => {
        limb(q, [-330, -18], 62, [-86, -4], 46, dark(slv, 0.4));
        limb(q, [-330, -34], 40, [-86, -16], 32, slv);
        shape(
          q,
          [
            [-98, -52, 1],
            [-72, -46, 1],
            [-66, 40, 1],
            [-94, 46, 1],
          ],
          trim,
        );
        limb(q, [-76, -2], 27, [-34, 0], 29, skin);
        shape(
          q,
          [
            [-46, -31],
            [-8, -36],
            [20, -26],
            [24, 6],
            [10, 28],
            [-30, 32],
            [-50, 20],
          ],
          skin,
        );
        shape(
          q,
          [
            [-44, 4],
            [-8, 14],
            [20, 4],
            [14, 28],
            [-30, 33],
          ],
          dark(skin, 0.4),
        );
        for (let i = 0; i < 4; i++) {
          const y0 = -24 + i * 14.5,
            k = open * (0.8 + 0.1 * i);
          limb(
            q,
            [14, y0],
            9.2,
            [lerp(34, 46, k), y0 + 4],
            8.6,
            i % 2 ? skin : mix(skin, "#ffc890", 0.08),
          );
          limb(
            q,
            [lerp(34, 46, k), y0 + 4],
            8.4,
            [lerp(20, 72, k), y0 + lerp(13, 8, k)],
            7.2,
            dark(skin, 0.16),
          );
          q.fillStyle = css(mix(skin, "#ffd8b8", 0.4));
          q.beginPath();
          q.ellipse(lerp(17, 75, k), y0 + lerp(13, 8, k), 4.4, 3.4, 0, 0, TAU);
          q.fill();
        }
        limb(q, [-22, -28], 11, [16, -42 + 8 * open], 9, skin);
        limb(q, [16, -42 + 8 * open], 9, [36, -30 - 6 * open], 7.6, mix(skin, "#ffc890", 0.12));
      },
    );
  const s10b = (g, t) => {
    g.fillStyle = E.vgrad(g, 0, 900, [
      [0, "#1c0a0c"],
      [1, "#4a1c18"],
    ]);
    g.fillRect(0, 0, W, H);
    g.fillStyle = E.vgrad(g, 720, H, [
      [0, "#8a4c28"],
      [0.3, "#6b371f"],
      [1, "#22100e"],
    ]);
    g.fillRect(0, 720, W, H);
    for (let i = 0; i < 26; i++) {
      const y = 726 + 9 * i + i * i * 1.55;
      stroke(
        g,
        [
          [-10, y + 5 * Math.sin(i)],
          [300, y + 6 * noise(i, 4)],
          [700, y - 5 * noise(i, 6)],
          [1090, y + 6 * Math.sin(i * 2)],
        ],
        "rgba(30,12,10,.3)",
        2 + i * 0.12,
      );
    }
    glow(g, 540, 660, 900, [255, 160, 70], 0.5 + 0.03 * Math.sin(t * 13));
    const m = io(clamp((t - 0.95) / 0.8)),
      mx = lerp(1700, 700, m);
    g.fillStyle = "rgba(14,4,8,.4)";
    g.fillRect(mx - 620, 1120, 960, 40);
    fig(
      g,
      {
        x: mx,
        y: 1085,
        s: 7.4,
        flip: 1,
        box: [-80, -40, 130, 40],
        light: L("lamp", { shadow: 0, rimW: 0.7, dir: [0, -1] }),
      },
      (q) => M.musket(q, [0, 0], 90),
    );
    const d = ss(0, 0.55, t),
      op = ss(0.6, 0.9, t),
      aw = io(clamp((t - 1.0) / 0.7)),
      hx0 = lerp(120, 390, d) - 420 * aw,
      hy0 = lerp(560, 780, d) - 120 * aw;
    const kx = lerp(120, 390, d) + 90,
      ky = lerp(560, 780, d) + lerp(20, 104, ss(0.62, 0.78, t));
    g.fillStyle = "rgba(14,4,8,.4)";
    g.beginPath();
    g.ellipse(kx + 8, 906, 150 * d, 20, 0, 0, TAU);
    g.fill();
    key(g, kx, ky, 2.3, lerp(0.5, 0.06, ss(0.55, 0.78, t)));
    fist(g, hx0, hy0, 2.3, 0.12, "#6e432a", "#e8dcc4", "#c9962e", op);
    const p2 = io(clamp((t - 0.95) / 0.8));
    fist(g, 0, 0, 0.001, 0, "#b98360", "#5b1f2a", "#d9a63a", 0);
    fig(
      g,
      {
        x: lerp(1900, 1010, p2) + 260 * ss(2.0, 2.7, t),
        y: 1050,
        s: 2.2,
        flip: 1,
        box: [-330, -90, 110, 110],
        light: L("lamp", { shadow: 0, rimW: 1, dir: [0.1, -1] }),
      },
      (q) => {
        limb(q, [-330, -18], 62, [-86, -4], 46, dark("#5b1f2a", 0.4));
        limb(q, [-330, -34], 40, [-86, -16], 32, "#5b1f2a");
        shape(
          q,
          [
            [-98, -52, 1],
            [-72, -46, 1],
            [-66, 40, 1],
            [-94, 46, 1],
          ],
          "#d9a63a",
        );
        shape(
          q,
          [
            [-74, -28],
            [-20, -34],
            [18, -24],
            [22, 8],
            [-10, 26],
            [-70, 26],
          ],
          "#b98360",
        );
        for (let i = 0; i < 4; i++) {
          limb(q, [12, -20 + i * 13], 9, [58, -14 + i * 13], 7.4, i % 2 ? "#b98360" : "#c08a66");
        }
        limb(q, [-20, -26], 10, [30, -44], 8, "#c08a66");
      },
    );
    return { tint: [[255, 140, 70], 0.16], vig: 0.62, bloom: 0.6 };
  };

  // ---- 11: Enderta, the guns
  const smk = (g, t, x, y, k, seed) => {
    for (let j = 0; j < 4; j++)
      smoke(
        g,
        "#d8cfc4",
        x + (40 + 46 * j) * Math.sqrt(t) * k + 20 * t,
        y - (20 + 16 * j) * t * k,
        (18 + 74 * Math.sqrt(t) + 6 * j) * k,
        0.55 * Math.exp(-t * 0.75) * ss(0, 0.05, t),
        seed + j,
      );
  };
  const s11a = (g, t) => {
    const c = makeCam({
      x: lerp(-90, 10, ss(0, 4.2, t)),
      y: -225,
      z: -640,
      f: 1450,
      hy: 1000,
      sx: 0,
      sy: 0,
    });
    for (let r = 0; r < 3; r++) {
      const a = t - 0.6 - r * 1.25;
      if (a > 0 && a < 0.4) {
        c.sx = 12 * Math.sin(a * 70) * (1 - a / 0.4);
        c.sy = 9 * Math.cos(a * 61) * (1 - a / 0.4);
      }
    }
    plain(g, t, c, "l", {
      seed: 44,
      stops: [
        [0, "#4a5a70"],
        [0.6, "#b0a69a"],
        [1, "#ffe0ac"],
      ],
      near: "#6b5038",
      far: "#cfa878",
      grass: "#a89048",
      r1: "#8f8690",
      r2: "#7c6a54",
      cl: "#e8dccb",
      cs: "#6e7c8c",
    });
    // the emperor's men come on, then recoil as the volleys land
    const br = t < 2.7,
      xt = br ? -300 * t : -810 + 420 * (t - 2.7);
    E.army(g, c, {
      S: S.run("imperial", "day", "ch", br ? spearOut : spearOut),
      n: 14,
      rows: 7,
      x0: 760 + xt,
      dx: 125,
      z0: 40,
      dz: 190,
      t,
      rate: 1.7,
      flip: br,
      seed: 4,
      haze: [[220, 190, 150], 0.24],
      hide: (i, r) =>
        i < 5 && t > 0.9 + 1.45 * Math.floor(rnd(i, r) * 3) + 0.1 && rnd(i + 40, r) < 0.55,
    });
    // the firing line runs away from us, two ranks deep; a ripple of fire travels down it three times
    const am = S.pose("janissary", "day", "aim", (p) => ({ ...aim, breath: Math.sin(p * TAU) })),
      N = 13;
    for (let r = N - 1; r >= 0; r--)
      for (let q = 1; q >= 0; q--) {
        const X = -215 - q * 105 + 10 * (rnd(r, q) - 0.5),
          Z = -90 + r * 105 + q * 40,
          p = c.p(X, 0, Z),
          sc = p[2];
        let rc = 0,
          F = [];
        for (let v = 0; v < 3; v++) {
          const f = t - 0.55 - v * 1.45 - r * 0.045 - q * 0.62;
          if (f > 0) {
            F.push([f, v]);
            rc += 8 * Math.exp(-f * 7) * Math.min(1, f * 20);
          }
        }
        spr(g, am[(r + q) % 3], t * 0.2 + r * 0.3, p[0] - rc * sc, p[1], sc, 0);
        const mx = p[0] + (118 - rc) * sc,
          my = p[1] - 141 * sc;
        for (const [f, v] of F) {
          if (f < 0.11) {
            glow(g, mx, my, 360 * sc, [255, 205, 120], 0.42 * (1 - f / 0.11));
            shape(
              g,
              [
                [mx - 8, my - 7 * sc, 1],
                [mx + 40 * sc, my - 13 * sc],
                [mx + 88 * sc, my, 1],
                [mx + 40 * sc, my + 13 * sc],
                [mx - 8, my + 7 * sc, 1],
              ],
              "#fff4c8",
            );
          }
          if (f < 3) smk(g, f, mx, my, sc * 0.72, r + v * 17 + q * 40);
        }
      }
    return { tint: [[255, 200, 140], 0.12], vig: 0.5 };
  };
  const s11b = (g, t) => {
    const v = 820,
      X = -v * t,
      c = makeCam({
        x: X + 60 + seq(t, [0, 0], [4.4, 90]),
        y: -200,
        z: -640,
        f: 1450,
        hy: 1000,
        sx: 5 * noise(t * 10, 1),
        sy: 6 * noise(t * 11, 2),
      });
    plain(g, t, c, "l", {
      seed: 48,
      stops: [
        [0, "#3c4a60"],
        [0.6, "#a08a80"],
        [1, "#f0b888"],
      ],
      near: "#5a4032",
      far: "#b88a64",
      grass: "#94783c",
      r1: "#7a6e7a",
      r2: "#6a5648",
      cl: "#d0bfae",
      cs: "#5c6878",
    });
    const rn = S.run("imperial", "day", "fl", { armF: [60, 80], armB: [30, 90] });
    E.army(g, c, {
      S: rn,
      n: 40,
      rows: 4,
      x0: -3900,
      dx: 125,
      z0: 220,
      dz: 200,
      vx: -640,
      t,
      rate: 2.6,
      flip: 1,
      haze: [[210, 160, 120], 0.26],
    });
    dustRow(g, c, t, -900, 900, 160, "#c89c74", -v, 0.42, 3, 7); // umbrella tumbles away
    const u = t - 1.0;
    ride(
      g,
      c,
      X,
      0,
      {
        h: horse(t, "gallop", -X / HG, 1, "grey"),
        m: {
          ...C.emperor(t, 0.7, { gaze: -0.6, brow: -0.4 }),
          skirt: 0.62,
          lean: 10,
          armF: [40, 50],
        },
      },
      L("day"),
      { flip: 1 },
    );
    const bx = X + 190;
    ride(
      g,
      c,
      bx,
      80,
      {
        h: horse(t, "gallop", -bx / HG + 0.4, 1, "bay"),
        m: {
          ...C.imperial(t, 0.6, 1),
          armF: [40, 80],
          ...(u < 0 ? { prop: { F: (q, h) => E.umbrella(q, h, 6, t) } } : {}),
        },
      },
      L("day"),
      { flip: 1, box: [-240, -480, 230, 16] },
    );
    if (u > 0) {
      const a = Math.min(u, 1.0),
        gx = -v * 1.0 + 175 - 260 * a,
        Y = -190 - 120 * a + 290 * a * a,
        p = c.p(gx, Math.min(-40, Y), 40);
      fig(
        g,
        {
          x: p[0],
          y: p[1],
          s: p[2],
          rot: 2.3 * io(a),
          noShadow: 1,
          box: [-220, -230, 220, 220],
          light: L("day"),
        },
        (q) => E.umbrella(q, [0, 60], 0, t),
      );
    }
    embers(g, t, { n: 26, sp: 120, drift: -120, col: [255, 200, 140] });
    dustRow(g, c, t, -60, 200, -40, "#d8b088", -v, 0.5, 60, 3);
    return { tint: [[255, 160, 110], 0.14], vig: 0.55 };
  };

  // ---- 12: the boy emperor and the oath
  const s12a = (g, t) => {
    const [c, top] = court(g, t, C.boy(t, 0.08, { gaze: 0.2 }), 0, {
      boy: 1,
      x: lerp(40, 10, ss(0, 5, t)),
      y: -165,
      z: lerp(-250, -350, ss(0, 5, t)),
      hall: { wall: "#3a3448", floor: "#33303e", shaft: [255, 232, 190] },
      nod: 5 * ss(3.4, 4.2, t),
    });
    for (const [x, z, w, f] of [
      [-360, 520, 0, 0],
      [-270, 560, 1, 0],
      [440, 470, 0, 1],
      [520, 390, 1, 1],
    ])
      man(
        g,
        c,
        x,
        z,
        {
          ...C.imperial(t, 0.05, w),
          short: 0,
          skirt: 0.86,
          ...spearUp,
          breath: Math.sin(t * 1.5 + x),
        },
        L("hall"),
        { flip: f },
      );
    const k = ss(1.8, 3.1, t),
      w = ss(0, 1.7, t),
      X = lerp(-270, -90, w);
    man(
      g,
      c,
      X,
      130,
      {
        ...C.yeshaq(t, 0.14, 0),
        cloakLen: lerp(112, 74, k),
        gait: t < 1.65 ? "walk" : "stand",
        p: X / WALK,
        ...(t < 1.65
          ? {}
          : {
              legF: [lerp(5, 84, k), lerp(3, 96, k), 0],
              legB: [lerp(-6, 2, k), lerp(2, 92, k), 62 * k],
              armF: [lerp(3, 58, k), lerp(12, 74, k)],
              armB: [lerp(-4, 10, k), 30],
            }),
        lean: 12 * k,
        headLean: 6 - 26 * k,
        nod: 14 * k,
        head: { ...C.yeshaq(t, 0.1).head, grey: 0.28, beard: 0.9 },
      },
      L("hall"),
    );
    top();
    return { tint: [[210, 180, 200], 0.12], vig: 0.58 };
  };
  const s12b = (g, t) => {
    g.fillStyle = E.vgrad(g, 0, H, [
      [0, "#1c1826"],
      [0.6, "#4a4054"],
      [1, "#16121e"],
    ]);
    g.fillRect(0, 0, W, H);
    for (let i = 0; i < 4; i++) glow(g, 200 + i * 240, 470, 210, [255, 224, 170], 0.22);
    const up = io(clamp((t - 0.7) / 1.1)),
      hot = ss(1.6, 2.4, t);
    if (hot) {
      g.fillStyle = `rgba(150,30,20,${0.35 * hot})`;
      g.fillRect(0, 0, W, H);
    }
    face(
      g,
      lerp(500, 470, up),
      lerp(1230, 1130, up),
      5.1,
      yh(t, 0, {
        grey: 0.28,
        beard: 0.9,
        rot: lerp(0.42, 0.0, up),
        blink: lerp(0.62, 0, ss(0.9, 1.5, t)),
        brow: 0.95 * ss(1.4, 2.1, t),
        gaze: 0.6 * ss(1.2, 1.7, t),
      }),
      L("hall", { dir: [0.75, -0.5], rim: mix([255, 224, 180], [255, 120, 60], hot) }),
    );
    embers(g, t, { n: 50 * hot, sp: 200 });
    return { tint: [[220, 150, 130], 0.14], vig: 0.62 };
  };

  // ---- 13: the first battle of 1578
  const s13 = (g, t) => {
    const v = 760,
      slow = t < 3.6 ? t : 3.6 + (t - 3.6) * 0.25,
      X = v * Math.min(slow, 3.6),
      c = makeCam({
        x: X + (t < 3.6 ? 70 : 20),
        y: -200,
        z: t < 3.6 ? seq(t, [0, -700], [3.4, -600]) : seq(t, [3.6, -470], [6.2, -390]),
        f: 1450,
        hy: 1000,
        sx: 6 * noise(t * 10, 1),
        sy: 7 * noise(t * 12, 2),
      });
    plain(g, t, c, "m", {
      seed: 52,
      stops: [
        [0, "#3a4a72"],
        [0.55, "#b07a78"],
        [1, "#ffc88a"],
      ],
      near: "#5f3f2e",
      far: "#d09464",
      grass: "#a88440",
      r1: "#8a6a7c",
      f1: "#e8a880",
      r2: "#6e5048",
      f2: "#c08a62",
      cl: "#ffd0a4",
      cs: "#6a5a7c",
      sun: [255, 180, 100],
    });
    const go = t < 3.6;
    const P = go ? t : 3.6;
    E.army(g, c, {
      S: S.run("imperial", "gold", "f2", { armF: [60, 80], armB: [30, 90] }),
      n: 12,
      rows: 3,
      x0: 330,
      dx: 150,
      z0: 130,
      dz: 230,
      vx: 700,
      t: P + Math.max(0, t - 3.6) * 0.8,
      rate: 2.6,
      haze: [[224, 160, 110], 0.24],
    });
    if (go) {
      E.army(g, c, {
        S: S.cav("bahri", "gold", "w3", lance),
        n: 12,
        rows: 2,
        x0: -2700,
        dx: 340,
        z0: 260,
        dz: 280,
        vx: v,
        t,
        rate: v / HG,
        haze: [[224, 160, 110], 0.24],
      });
      E.army(g, c, {
        S: S.run("bahri", "gold", "ch", spearOut),
        n: 22,
        rows: 2,
        x0: -3000,
        dx: 140,
        z0: 150,
        dz: 190,
        vx: v,
        t,
        rate: 2.8,
      });
      dustRow(g, c, t, -900, 700, 130, "#d8a070", v, 0.42, 3, 8);
    } else {
      const ch = S.pose("bahri", "gold", "win", (p) => ({
        armF: [150 + 16 * Math.sin(p * TAU), 14],
        legF: [10, 4, 0],
        legB: [-12, 4, 0],
        headLean: -4,
        prop: { F: (q, h) => M.spear(q, h, 8 * Math.sin(p * TAU), 210) },
      }));
      E.army(g, c, {
        S: ch,
        n: 16,
        rows: 4,
        x0: X - 760,
        dx: 112,
        z0: 110,
        dz: 150,
        t,
        rate: 1.5,
        haze: [[224, 160, 110], 0.18],
        bobs: 5,
      });
    }
    const re = go ? 0 : seq(t, [3.6, 0.7], [4.0, 1], [4.8, 1], [5.6, 0]);
    const h = horse(t, go ? "gallop" : "stand", go ? X / HG : 0, go ? 1 : 0.3, "y");
    ride(
      g,
      c,
      X,
      0,
      {
        h: { ...h, to: "rear", k: re },
        m: {
          ...C.yeshaq(t, 0.6, 1),
          armF: [
            go ? seq(t, [0.5, 130], [0.9, 62], [1.5, 135], [2.3, 135], [2.7, 60], [3.4, 140]) : 158,
            14,
          ],
          armB: [44, 40],
          prop: { F: (q, a, an) => M.sword(q, a, go ? 30 + (140 - an) * 0.8 : 6) },
        },
        reinsB: 1,
      },
      L("gold"),
    );
    dustRow(
      g,
      c,
      Math.min(t, 3.7),
      -160,
      60,
      -30,
      "#e8b888",
      v,
      go ? 0.5 : 0.5 * Math.max(0, 1 - (t - 3.7)),
      40,
      3,
    );
    return { tint: [[255, 170, 110], 0.15], vig: 0.48 };
  };

  // ---- 14: fire by fire they go home
  const s14 = (g, t) => {
    const c = makeCam({ x: 14 * t, y: lerp(-560, -430, ss(0, 7, t)), z: -900, f: 1500, hy: 720 }),
      D = 7.2;
    E.sky(g, {
      hy: 720,
      t,
      key: "n",
      stars: 1,
      stops: [
        [0, "#060a1c"],
        [0.6, "#14224a"],
        [1, "#33507c"],
      ],
      sun: { x: 840, y: 330, r: 50, col: [150, 180, 255], core: "#e8eefc", moon: 1, k: 0.6 },
      clouds: [{ y: 330, lit: "#4a6494", sh: "#101c3c", s: 1.1, v: 8, a: 0.55 }],
    });
    E.ridge(g, c, {
      Z: 60000,
      h: 8200,
      col: "#0f1a38",
      foot: "#2b4470",
      type: "amba",
      seed: 19,
      L: 19000,
      lit: "#9ab8f0",
    });
    E.ridge(g, c, {
      Z: 16000,
      h: 1500,
      col: "#14203e",
      foot: "#22355c",
      type: "hills",
      seed: 3,
      L: 6000,
      lit: "#9ab8f0",
    });
    E.ground(g, c, {
      near: "#0c1226",
      far: "#22355c",
      grass: "#1c2c44",
      stone: "#26365a",
      t,
      n: 130,
    });
    const it = [];
    for (let i = 0; i < 96; i++) {
      const u = rnd(i, 61),
        Z = 150 + 7000 * u * u,
        sp = 700 + Z * 0.85,
        X = (rnd(i, 62) * 2 - 1) * sp * 0.75;
      it.push([Z, X, i]);
    }
    it.sort((a, b) => b[0] - a[0]);
    const wk = S.march("bahri", "night", "nt", spearUp),
      st = S.pose("bahri", "fire", "cf", (p) => ({
        gait: "sit",
        hipY: -26,
        breath: Math.sin(p * TAU),
        legF: [100, 128, 0],
        legB: [92, 120, 0],
      }));
    for (const [Z, X, i] of it) {
      const p = c.p(X, 0, Z),
        s = p[2],
        off = 0.7 + rnd(i, 63) * (D - 1.9),
        k = 1 - ss(off, off + 0.5, t);
      if (p[0] < -200 || p[0] > W + 200) continue;
      const lv = t - off + 0.4;
      if (lv < 0) {
        spr(g, st[i % 3], t * 0.3 + i, p[0] - 74 * s, p[1] + 3, s, 0);
        spr(g, st[(i + 1) % 3], t * 0.3 + i * 2, p[0] + 74 * s, p[1] + 3, s, 1);
      } else
        for (let j = 0; j < 2; j++) {
          const x = X + (j ? 74 : -74) - 104 * lv,
            q = c.p(x, 0, Z + 20);
          spr(
            g,
            wk[(i + j) % 3],
            (104 * lv) / WALK + j * 0.4,
            q[0],
            q[1],
            s,
            1,
            clamp(1.15 - lv * 0.2) * ss(0, 0.35, lv),
          );
        }
      E.fire(g, p[0], p[1], s * 1.15, t, i, k);
      if (k < 1 && t - off < 3)
        for (let j = 0; j < 3; j++) {
          const a = t - off - j * 0.25;
          if (a > 0)
            smoke(
              g,
              "#5a6a8a",
              p[0] + 10 * a * s,
              p[1] - (20 + 70 * a) * s,
              (14 + 30 * a) * s,
              0.3 * Math.exp(-a),
              i + j,
            );
        }
    }
    const y = L("night", { dir: [0.6, -0.8], rim: [170, 196, 255] });
    face(
      g,
      270,
      1400,
      3.5,
      yh(t, 1, {
        blink: Math.max(
          0,
          1 - Math.abs(t - 2.6) / 0.1,
          1 - Math.abs(t - 5.4) / 0.14,
          0.45 * ss(5.6, 6.6, t),
        ),
        rot: 0.2 * ss(5.0, 6.8, t),
        brow: -0.5,
        gaze: 0.3,
      }),
      y,
    );
    return { vig: 0.55, tint: [[80, 110, 200], 0.14], bloom: 0.75 };
  };

  // ---- 15: the line breaks; alone
  const s15a = (g, t) => {
    const X = 40 - 40 * t,
      c = makeCam({
        x: 0 - 30 * t,
        y: -200,
        z: -640,
        f: 1450,
        hy: 990,
        sx: 5 * noise(t * 9, 1),
        sy: 6 * noise(t * 10, 2),
      });
    plain(g, t, c, "o", {
      seed: 57,
      stops: [
        [0, "#6a7280"],
        [0.6, "#a8a4a4"],
        [1, "#d8ccbc"],
      ],
      near: "#564a44",
      far: "#b0a294",
      grass: "#8a8060",
      stone: "#8c8480",
      r1: "#9a98a0",
      f1: "#ccc2b6",
      r2: "#7e766e",
      f2: "#b0a498",
      cl: "#d0ccc8",
      cs: "#7a8088",
      sun: [230, 224, 210],
    });
    const l = L("pale");
    E.army(g, c, {
      S: S.run("bahri", "pale", "rt", { armF: [60, 80], armB: [30, 90] }),
      n: 26,
      rows: 4,
      x0: -900,
      dx: 150,
      z0: 180,
      dz: 210,
      vx: -640,
      t,
      rate: 2.5,
      flip: 1,
      haze: [[200, 190, 178], 0.34],
    });
    E.army(g, c, {
      S: S.run("imperial", "pale", "pc", spearOut),
      n: 18,
      rows: 3,
      x0: 620,
      dx: 130,
      z0: 300,
      dz: 210,
      vx: -520,
      t,
      rate: 2.2,
      flip: 1,
      haze: [[200, 190, 178], 0.4],
    });
    trail(g, t + 4, {
      rate: 9,
      life: 3,
      col: "#cfc4b6",
      a: 0.36,
      r0: 60,
      r1: 260,
      vx: -70,
      vy: -16,
      pos: (tb, i) => [lerp(0, 1200, rnd(i, 2)), 1060 + 160 * rnd(i, 3)],
    });
    const hit = ss(1.1, 1.35, t),
      rk = Math.max(0, 1 - Math.abs(t - 0.8) / 0.7);
    ride(
      g,
      c,
      X,
      0,
      {
        h: {
          ...horse(t, "stand", 0, 0.25, "y"),
          to: "rear",
          k: 0.55 * rk * rk,
          head: 6 * Math.sin(t * 5),
          neck: 5 * Math.sin(t * 3),
        },
        m: {
          ...C.yeshaq(t, 0.6, 1),
          lean: -16 * hit * (1 - ss(1.5, 2.3, t)) + 22 * ss(1.6, 2.4, t),
          armF: [lerp(130, 34, hit), lerp(20, 80, hit)],
          headLean: 6 - 20 * hit,
          prop: { F: (q, h) => hit < 0.4 && M.sword(q, h, 50) },
        },
      },
      l,
    );
    const a = clamp((t - 0.55) / 0.55),
      ap = c.p(lerp(900, X + 8, a), lerp(-420, -212, a) - 60 * Math.sin(a * Math.PI), -4),
      sc = ap[2];
    if (a > 0) {
      const lean = t > 1.1 ? 4 * ss(1.6, 2.4, t) : 0;
      if (t < 1.14) {
        g.save();
        g.translate(ap[0] + lean * sc, ap[1]);
        g.rotate(lerp(-0.1, 0.28, a) * -1);
        limb(g, [0, 0], 1.6 * sc, [70 * sc, 0], 1.6 * sc, "#3a2a22");
        shape(
          g,
          [
            [62 * sc, -7 * sc],
            [84 * sc, -9 * sc],
            [76 * sc, 0],
            [84 * sc, 9 * sc],
            [62 * sc, 7 * sc],
          ],
          "#d8ccb8",
        );
        g.restore();
      }
    }
    return { tint: [[170, 165, 170], 0.18], vig: 0.52 };
  };
  const s15b = (g, t) => {
    const X = -230 + 74 * t,
      c = makeCam({
        x: -20 + 22 * t,
        y: -250,
        z: lerp(-1150, -960, ss(0, 4, t)),
        f: 1500,
        hy: 930,
      });
    E.sky(g, {
      hy: 930,
      t,
      key: "p",
      stops: [
        [0, "#5c6a86"],
        [0.5, "#b49a98"],
        [0.85, "#f0b88a"],
        [1, "#ffdcae"],
      ],
      sun: { x: 860, y: 830, r: 56, col: [255, 190, 120] },
      clouds: [
        { y: 80, lit: "#e8c4ac", sh: "#6a7088", s: 1.3, v: 10 },
        { y: 400, lit: "#ffd2a4", sh: "#a8868a", s: 0.9, v: 16 },
      ],
    });
    E.ridge(g, c, {
      Z: 70000,
      h: 8600,
      col: "#9a7e88",
      foot: "#ecb890",
      type: "amba",
      seed: 25,
      L: 21000,
    });
    E.ridge(g, c, {
      Z: 20000,
      h: 2000,
      col: "#7c5f5c",
      foot: "#c8967a",
      type: "peaks",
      seed: 15,
      L: 7000,
    });
    E.ground(g, c, {
      near: "#54392f",
      far: "#c08e6c",
      grass: "#9a7844",
      stone: "#84665a",
      t,
      n: 200,
    });
    const sl = ss(3.4, 4.6, t);
    ride(
      g,
      c,
      X,
      0,
      {
        h: { ...horse(t, "walk", X / HW, 0.1, "y"), to: "stand", k: sl * 0, neck: 14, head: 10 },
        m: {
          ...C.yeshaq(t, 0.4, 1),
          lean: 20 + 2 * Math.sin(t * 2),
          headLean: -12,
          nod: 14,
          armF: [30, 92],
          armB: [36, 50],
        },
        reinsB: 1,
      },
      L("back", { shx: -2.2, shy: 0.16 }),
    );
    E.birds(g, t, { x: 300, y: 480, vx: 20, n: 5, s: 1.4, col: "#2a2434" });
    return { tint: [[255, 180, 130], 0.14], vig: 0.52 };
  };
  // ---- 16: he turns
  const s16a = (g, t) => {
    g.fillStyle = E.vgrad(g, 0, H, [
      [0, "#8a7e90"],
      [0.55, "#f0b890"],
      [0.7, "#ffdcb0"],
      [1, "#7a5548"],
    ]);
    g.fillRect(0, 0, W, H);
    glow(g, 900, 900, 900, [255, 190, 110], 0.6);
    face(
      g,
      480 - 6 * t,
      1130,
      5.2 + 0.1 * t,
      yh(t, 1, {
        cut: 1,
        wind: 0.7,
        gaze: seq(t, [0.5, 0.2], [0.9, -1.5], [2, -1.5]),
        brow: seq(t, [0.9, -0.3], [1.5, 0.9]),
        blink: Math.max(0, 1 - Math.abs(t - 0.5) / 0.13),
        rot: seq(t, [0, 0.18], [1.0, 0.0]),
        mouth: 0.35 * Math.max(0, Math.sin(t * 2.6)),
      }),
      L("back", { ambK: 0.14, dir: [0.8, -0.4] }),
      "#1f4e79",
    );
    embers(g, t, { n: 34, sp: 60, col: [255, 226, 180], sz: 3 });
    return { tint: [[255, 170, 120], 0.14], vig: 0.5 };
  };
  const s16b = (g, t) => {
    const c = makeCam({ x: 10, y: -220, z: lerp(-700, -620, ss(0, 2, t)), f: 1500, hy: 960 });
    E.sky(g, {
      hy: 960,
      t: t + 4,
      key: "p",
      stops: [
        [0, "#5c6a86"],
        [0.5, "#b49a98"],
        [0.85, "#f0b88a"],
        [1, "#ffdcae"],
      ],
      sun: { x: 540, y: 860, r: 70, col: [255, 190, 120] },
      clouds: [{ y: 80, lit: "#e8c4ac", sh: "#6a7088", s: 1.3, v: 10 }],
    });
    E.ridge(g, c, {
      Z: 70000,
      h: 7000,
      col: "#9a7e88",
      foot: "#ecb890",
      type: "amba",
      seed: 25,
      L: 21000,
    });
    E.ground(g, c, {
      near: "#54392f",
      far: "#c08e6c",
      grass: "#9a7844",
      stone: "#84665a",
      t,
      n: 200,
    });
    const re = seq(t, [0.05, 0], [0.55, 1], [1.05, 1], [1.5, 0]),
      th = io(clamp((t - 0.5) / 0.5)) * Math.PI,
      co = Math.cos(th),
      w = Math.max(0.2, Math.abs(co)),
      p = c.p(0, 0, 0);
    g.save();
    g.translate(p[0], 0);
    g.scale(w, 1);
    g.translate(-p[0], 0);
    ride(
      g,
      c,
      0,
      0,
      {
        h: { ...horse(t, "stand", 0, 0.5, "y"), to: "rear", k: re },
        m: {
          ...C.yeshaq(t, 0.9, 1),
          lean: 4,
          armF: [lerp(30, 150, ss(0.9, 1.4, t)), lerp(80, 14, ss(0.9, 1.4, t))],
          armB: [44, 40],
          prop: { F: (q, h) => t > 0.95 && M.sword(q, h, 10) },
        },
        reinsB: 1,
      },
      L("back", { dir: [0.05, -1] }),
      { flip: co < 0 },
    );
    g.restore();
    for (let i = 0; i < 22; i++) {
      const a = t - 0.45 - rnd(i, 1) * 0.6;
      if (a > 0) {
        const z = c.p(
          (rnd(i, 2) - 0.5) * (200 + 420 * Math.sqrt(a)),
          -10 - 60 * rnd(i, 3) * a,
          20 - 60 * rnd(i, 4),
        );
        smoke(
          g,
          "#e8b890",
          z[0],
          z[1],
          40 + 150 * Math.sqrt(a) * rnd(i, 5),
          0.5 * Math.exp(-a * 1.1),
          i,
        );
      }
    }
    return { tint: [[255, 170, 120], 0.14], vig: 0.52 };
  };

  // ---- 17: the last ride. (screen left now: back the way he came)
  const s17a = (g, t) => {
    const ts = t * 0.5,
      v = 900,
      X = -v * ts,
      c = makeCam({
        x: X - 60 + 30 * t,
        y: -170,
        z: lerp(-560, -430, ss(0, 3, t)),
        f: 1500,
        hy: 1030,
        sx: 4 * noise(t * 5, 1),
        sy: 5 * noise(t * 6, 2),
      });
    E.sky(g, {
      hy: 1030,
      t: ts,
      key: "q",
      stops: [
        [0, "#74738c"],
        [0.5, "#d0a894"],
        [0.85, "#ffce98"],
        [1, "#fff0cc"],
      ],
      sun: { x: 250, y: 850, r: 88, col: [255, 214, 140] },
      clouds: [{ y: 120, lit: "#ffe2bc", sh: "#94849a", s: 1.3, v: -20 }],
    });
    E.ridge(g, c, {
      Z: 50000,
      h: 6000,
      col: "#b08a88",
      foot: "#ffd8a4",
      type: "amba",
      seed: 25,
      L: 16000,
    });
    E.ground(g, c, {
      near: "#6b4636",
      far: "#f0c08a",
      grass: "#c09450",
      stone: "#9a7460",
      t: ts,
      n: 220,
      wind: 1.5,
    });
    dustRow(g, c, ts, -100, 400, 60, "#f0c89a", -v, 0.4, 8, 5);
    ride(
      g,
      c,
      X,
      0,
      {
        h: horse(ts, "gallop", -X / HG, 1, "y"),
        m: {
          ...C.yeshaq(ts * 1.4, 0.8, 1),
          lean: 8,
          armF: [138 + 6 * Math.sin(t * 3), 12],
          armB: [44, 40],
          prop: { F: (q, h) => M.sword(q, h, 58) },
        },
        reinsB: 1,
      },
      L("back", { dir: [0.75, -0.65], ambK: 0.2, rim: [255, 226, 170] }),
      { flip: 1 },
    );
    dustRow(g, c, ts, -60, 200, -40, "#ffdcae", -v, 0.55, 40, 4);
    return { tint: [[255, 200, 140], 0.16], vig: 0.46, bloom: 0.7 };
  };
  const s17b = (g, t) => {
    const k = clamp(t / 2.6),
      c = makeCam({
        x: lerp(-100, -330, k),
        y: lerp(-620, -470, k),
        z: lerp(-1550, -1350, k),
        f: 1500,
        hy: 760,
      });
    E.sky(g, {
      hy: 760,
      t,
      key: "q",
      stops: [
        [0, "#74738c"],
        [0.5, "#d0a894"],
        [0.85, "#ffce98"],
        [1, "#fff0cc"],
      ],
      sun: { x: 250, y: 640, r: 70, col: [255, 214, 140] },
      clouds: [{ y: 60, lit: "#ffe2bc", sh: "#94849a", s: 1.2, v: -14 }],
    });
    E.ridge(g, c, {
      Z: 50000,
      h: 7000,
      col: "#b08a88",
      foot: "#ffd8a4",
      type: "amba",
      seed: 25,
      L: 16000,
    });
    E.ground(g, c, {
      near: "#6b4636",
      far: "#f0c08a",
      grass: "#c09450",
      stone: "#9a7460",
      t,
      n: 200,
      zmax: 9000,
    });
    const X = 400 - 235 * t,
      Rw = S.pose("imperial", "back", "wall", (p) => ({
        ...spearOut,
        armF: [30, 66],
        breath: Math.sin(p * TAU),
        legF: [18, 14, 0],
        legB: [-20, 6, 0],
        lean: 8,
      }));
    E.army(g, c, {
      S: Rw,
      n: 62,
      rows: 18,
      x0: -5700,
      dx: 86,
      z0: -640,
      dz: 150,
      t,
      rate: 0.5,
      jit: 0.3,
      haze: [[250, 200, 150], 0.08],
    });
    ride(
      g,
      c,
      X,
      -300,
      {
        h: horse(t, "gallop", -X / HG, 1, "y"),
        m: {
          ...C.yeshaq(t, 0.8, 1),
          armF: [138, 12],
          armB: [44, 40],
          prop: { F: (q, h) => M.sword(q, h, 58) },
        },
        reinsB: 1,
      },
      L("back"),
      { flip: 1 },
    );
    trail(g, t, {
      rate: 16,
      life: 2.2,
      col: "#f4d0a0",
      a: 0.42,
      r0: 14,
      r1: 80,
      vy: -26,
      pos: (tb) => c.p(400 - 235 * tb + 60, -6, -300),
    });
    const wh = ss(1.9, 2.75, t);
    if (wh) {
      g.fillStyle = `rgba(255,246,228,${wh})`;
      g.fillRect(0, 0, W, H);
    }
    return { tint: [[255, 200, 140], 0.16], vig: 0.4 * (1 - wh), bloom: 0.7 };
  };

  /* the cut: [start, scene, crossfade-in seconds] */
  const CUT = [
    [0, s1, 0],
    [9.2, s2, 0.7],
    [15.1, s3a, 0.35],
    [19.3, s3b, 0],
    [22.8, s4, 0.7],
    [28.1, s5, 0.6],
    [34.8, s6a, 0],
    [38.9, s6b, 0],
    [42.3, s7a, 0.7],
    [46.9, s7b, 0.4],
    [51.4, s8, 0],
    [55.4, s9a, 0.6],
    [58.5, s9b, 0],
    [60.0, s9c, 0],
    [62.0, s10a, 0.4],
    [65.4, s10b, 0],
    [68.0, s11a, 0],
    [72.2, s11b, 0],
    [77.4, s12a, 0.7],
    [82.2, s12b, 0],
    [85.4, s13, 0],
    [91.6, s14, 0.8],
    [99.1, s15a, 0.4],
    [101.9, s15b, 0.5],
    [105.8, s16a, 0],
    [107.9, s16b, 0],
    [109.9, s17a, 0],
    [113.0, s17b, 0],
    [115.8, s18, 0],
  ];
  const END = 127.5;
  let tmp;
  const film = (g, T) => {
    const fr = Math.round(T * 24);
    let i = 0;
    while (i < CUT.length - 1 && CUT[i + 1][0] <= T) i++;
    const [t0, f, xf] = CUT[i];
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalAlpha = 1;
    g.globalCompositeOperation = "source-over";
    let o;
    if (xf && T < t0 + xf && i) {
      const pv = CUT[i - 1];
      pv[1](g, T - pv[0]);
      tmp = tmp || K.mk(W, H);
      const q = tmp.getContext("2d");
      o = f(q, T - t0);
      g.save();
      g.globalAlpha = ss(0, 1, (T - t0) / xf);
      g.drawImage(tmp, 0, 0);
      g.restore();
    } else o = f(g, T - t0);
    E.post(g, fr, o);
    if (i === CUT.length - 1) {
      const a = 1 - ss(0, 1.6, T - t0);
      if (a > 0) {
        g.fillStyle = `rgba(255,246,228,${a})`;
        g.fillRect(0, 0, W, H);
      }
    }
    const bl = Math.max(1 - ss(0, 0.8, T), ss(END - 1.6, END - 0.2, T));
    if (bl > 0) {
      g.fillStyle = `rgba(6,4,10,${bl})`;
      g.fillRect(0, 0, W, H);
    }
  };
  window.FILM = { film, CUT, END };
})();
