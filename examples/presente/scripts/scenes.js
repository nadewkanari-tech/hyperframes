// What the cast does in each shot. A scene gets k = {t: film time, lt: time since the shot began, u: 0..1 through the
// shot, P(u, v, d): plate coordinates and depth -> screen px, at(name, dx, dy, h): an anchor placed in Blender, moved
// dx metres right and dy metres up -> {p: screen px, s: figure scale for someone h metres tall, ppm: px per metre},
// zoom, alpha, flick: lantern flicker} and draws onto the cast canvas, between the plate and its foreground.
(function () {
  const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
  const ss = (a, b, x) => {
    const t = clamp((x - a) / (b - a));
    return t * t * (3 - 2 * t);
  };
  const lerp = (a, b, u) => a + (b - a) * u;
  const mixp = (a, b, u) => [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
  const breath = (t, a = 1) => Math.sin(t * 1.6) * 1.5 * a;
  // light presets (colours 0..1); x, y are screen px of the light, z its distance in front of the figure
  const LANTERN = (x, y, s, f = 1) => ({
    x,
    y,
    z: 90,
    col: [1.0 * f, 0.62 * f, 0.32 * f],
    power: 320 * s,
    amb: [0.05, 0.06, 0.1],
    rim: [0.3, 0.38, 0.55],
    rimDir: [-1, -0.6],
    rimA: 0.8,
  });
  const MOON = (x, y, amb = 0.05) => ({
    x,
    y,
    z: -300,
    col: [0.3, 0.34, 0.42],
    power: 400,
    amb: [amb * 0.9, amb, amb * 1.3],
    rim: [0.7, 0.78, 0.92],
    rimDir: [0, -1],
    rimA: 1.25,
  });
  const DUSK = {
    x: 1400,
    y: -600,
    z: 600,
    col: [0.42, 0.44, 0.5],
    power: 4000,
    amb: [0.12, 0.12, 0.14],
    rim: [0.45, 0.47, 0.52],
    rimDir: [1, -1],
    rimA: 0.9,
  };
  const DAWN = {
    x: 540,
    y: -400,
    z: 800,
    col: [0.62, 0.64, 0.7],
    power: 4000,
    amb: [0.16, 0.16, 0.18],
    rim: [0.5, 0.52, 0.58],
    rimDir: [0, -1],
    rimA: 0.8,
  };
  const DESKLAMP = (p, s, f) => ({
    x: p[0],
    y: p[1],
    z: 160,
    col: [1.0 * f, 0.64 * f, 0.34 * f],
    power: 900 * s,
    amb: [0.045, 0.05, 0.08],
    rim: [0.3, 0.3, 0.38],
    rimDir: [1, -0.4],
    rimA: 0.5,
  });

  // Dawit with his lantern held out (shN/elN) in his near hand
  function dawit(ctx, k, at, s, pose, o = {}) {
    const J = CAST.skel(pose),
      fl = o.flip ? -1 : 1;
    const g = [at[0] + J.gripN[0] * s * fl, at[1] + J.gripN[1] * s];
    const f = k.flick * (o.lit ?? 1);
    const r = drawFigure(
      ctx,
      CAST.dawit,
      {
        pose,
        t: k.t,
        ex: o.ex,
        fog: o.fog,
        flip: o.flip,
        alpha: k.alpha,
        blur: o.blur,
        shadow: o.shadow,
      },
      at,
      s,
      o.light || LANTERN(g[0], g[1] + 46 * s, s, f),
    );
    if (o.lantern !== false) lanternAt(ctx, g[0], g[1] - 12 * s, s, (o.lit ?? 1) * k.alpha, k.t);
    return r;
  }
  // the dead: one per anchor d<row>_<i> placed in Blender, the far ones first; o.ex(i, A) gives each one's face
  function crowd(ctx, k, o = {}) {
    const men = k.names
      .filter((n) => n[0] === "d" && n[1] !== "a")
      .map((n) => ({ n, a: k.raw[n] }))
      .filter(
        (m) =>
          m.a[0] > -0.06 && m.a[0] < 1.06 && m.a[1] > 0 && m.a[1] < 1.3 && m.a[2] < (o.near ?? 700),
      )
      .sort((x, y) => x.a[2] - y.a[2]);
    const far = men.length ? men[0].a[2] : 1,
      near = men.length ? men[men.length - 1].a[2] : 1;
    men.forEach((m, i) => {
      const seed = parseInt(m.n.slice(1).replace("_", ""), 10) * 7 + 3;
      const A = k.at(m.n, 0, 0, 1.7 * (0.95 + 0.1 * Math.abs(Math.sin(seed * 3.3))));
      const q = near > far ? (m.a[2] - far) / (near - far) : 1; // 0 far .. 1 near
      drawFigure(
        ctx,
        CAST.dead,
        {
          view: "front",
          t: k.t + seed,
          seed,
          fog: lerp(o.fogFar ?? 0.6, o.fogNear ?? 0.2, q),
          alpha: k.alpha,
          blur: lerp(o.blurFar ?? 1.4, 0, q),
          shadow: 0,
          ex: o.ex && o.ex(i, m),
        },
        A.p,
        A.s,
        (o.light || ((p) => MOON(p[0] + 80, p[1] - 1400)))(A.p),
      );
    });
  }
  const chorusMouth = (t, cues) => {
    let m = 0;
    for (const c of cues)
      m = Math.max(m, t > c && t < c + 1.0 ? Math.sin(((t - c) / 1.0) * Math.PI) : 0);
    return m;
  };

  window.SCENES = {
    // the herdboy at dusk, looking up at the ridge
    w03_field(ctx, k) {
      const A = k.at("boy", 0, 0, 1.35);
      drawFigure(
        ctx,
        CAST.boy,
        {
          pose: {
            lean: -4,
            neck: -8,
            head: -24 + Math.sin(k.lt * 0.7) * 2,
            shN: 18,
            elN: 30,
            bob: breath(k.t),
          },
          t: k.t,
          alpha: k.alpha,
          fog: 0.12,
        },
        A.p,
        A.s,
        DUSK,
      );
    },
    // Dawit outside the governor's door at night, the lantern lit; he looks down at the flame, then up the mountain
    v04_dawit(ctx, k) {
      const look = ss(2.4, 4.2, k.lt),
        A = k.at("dawit");
      dawit(
        ctx,
        k,
        A.p,
        A.s,
        {
          lean: 4 + breath(k.t) * 0.3,
          neck: 6 - look * 8,
          head: 8 - look * 26,
          shN: 34,
          elN: 96 + breath(k.t + 1) * 2,
          shF: -6,
          elF: 18,
          hipN: 4,
          knN: 4,
          hipF: -6,
          knF: 6,
        },
        { ex: { eye: k.lt > 1.6 && k.lt < 1.75 ? 0.1 : 1, brow: 2 + look * 3, look: -look } },
      );
    },
    // the climb: a small figure and his light on the switchbacks
    w05_path(ctx, k) {
      const a = k.at("p1"),
        b = k.at("p2"),
        w = k.u;
      const p = mixp(a.p, b.p, w),
        s = lerp(a.s, b.s, w);
      const pose = Object.assign(CAST.walk(k.lt * 0.85, 0.8), { shN: 8, elN: 6, lean: 12 });
      dawit(ctx, k, p, s, pose, { flip: b.p[0] < a.p[0], fog: 0.15 });
    },
    // the gate: Gebre under the arch; Dawit walks in from the left and stops
    w06_gate(ctx, k) {
      const G = k.at("gebre", 0, 0, 1.68),
        L = k.at("lamp");
      drawFigure(
        ctx,
        CAST.gebre,
        {
          pose: {
            lean: 10,
            neck: 10,
            head: 2 + Math.sin(k.lt * 0.8) * 2,
            shN: 26,
            elN: 30,
            bob: breath(k.t),
          },
          t: k.t,
          alpha: k.alpha,
        },
        G.p,
        G.s,
        {
          x: L.p[0],
          y: L.p[1],
          z: 260,
          col: [0.95 * k.flick, 0.66 * k.flick, 0.4 * k.flick],
          power: 700 * G.s,
          amb: [0.06, 0.065, 0.09],
          rim: [0.3, 0.36, 0.5],
          rimDir: [1, -1],
          rimA: 0.7,
        },
      );
      const walkOn = ss(0, 3.0, k.lt),
        D = k.at("dawit", lerp(2.4, 0, walkOn), 0);
      const pose =
        walkOn < 1
          ? Object.assign(CAST.walk(k.lt * 0.9, 1 - walkOn * 0.8), { shN: 10, elN: 8 })
          : { lean: 4, shN: 10, elN: 8, head: 4, bob: breath(k.t) };
      dawit(ctx, k, D.p, D.s, pose, { flip: true });
    },
    // Gebre's warning, closer: the old man speaks; Dawit's lantern is off to the right
    w06_gate_b(ctx, k) {
      const G = k.at("gebre", 0, 0, 1.68);
      const talk =
        k.t > 41.9 && k.t < 48.6 ? Math.max(0, Math.sin(k.t * 11) * Math.sin(k.t * 3.1)) : 0;
      drawFigure(
        ctx,
        CAST.gebre,
        {
          pose: {
            lean: 10,
            neck: 12,
            head: -2 + Math.sin(k.lt * 1.3) * 3,
            shN: 26,
            elN: 30,
            bob: breath(k.t),
          },
          t: k.t,
          alpha: k.alpha,
          ex: { mouth: talk * 0.6, brow: 4 },
        },
        G.p,
        G.s,
        {
          x: 1000,
          y: G.p[1] - 500 * G.s,
          z: 300,
          col: [1.0 * k.flick, 0.64 * k.flick, 0.34 * k.flick],
          power: 900 * G.s,
          amb: [0.06, 0.065, 0.09],
          rim: [0.3, 0.36, 0.5],
          rimDir: [1, -1],
          rimA: 0.7,
        },
      );
    },
    // into the office: he comes in from the right and stops by the desk, the lantern raised
    i07_office(ctx, k) {
      const w = ss(0, 4.4, k.lt),
        A = k.at("dawit", lerp(1.6, 0, w), 0);
      const pose =
        w < 1
          ? Object.assign(CAST.walk(k.lt * 0.8, 0.9 - w * 0.5), { shN: 30, elN: 90 })
          : { lean: 4, shN: 30, elN: 90, head: 10 + Math.sin(k.lt * 0.5) * 6 };
      dawit(ctx, k, A.p, A.s, pose, { flip: true });
    },
    // reading aloud at the desk, the ledger in his hands, the lantern beside him
    i09_reading(ctx, k, close) {
      const A = k.at("dawit"),
        s = A.s,
        at = [A.p[0], A.p[1] + 186 * s];
      const read =
        (k.t > 64.6 && k.t < 66.8) || (k.t > 71.8 && k.t < 73.4)
          ? Math.max(0, Math.sin(k.t * 12)) * 0.5
          : 0;
      const turn = close ? ss(74.0, 74.5, k.t) : 0;
      const pose = {
        lean: 10,
        neck: 14 - turn * 26,
        head: 14 - turn * 20,
        shN: 62,
        elN: 52,
        shF: 54,
        elF: 60,
        hipN: 82,
        knN: 92,
        hipF: 78,
        knF: 90,
        bob: breath(k.t, 0.5),
      };
      const lamp = k.at("dawit", -1.05, 1.0).p;
      const r = drawFigure(
        ctx,
        CAST.dawit,
        {
          pose,
          t: k.t,
          flip: true,
          alpha: k.alpha,
          shadow: 0,
          ex: {
            mouth: read,
            eye: turn > 0.5 ? 1.25 : 0.85,
            brow: 6 * turn,
            look: turn > 0.5 ? 1 : 0.6,
          },
        },
        at,
        s,
        DESKLAMP(lamp, s, k.flick),
      );
      // the open ledger held up in both hands
      const g = r.grip;
      ctx.save();
      ctx.globalAlpha = k.alpha;
      ctx.translate(g[0] - 10 * s, g[1] - 14 * s);
      ctx.rotate(0.35);
      ctx.fillStyle = "#3a2418";
      ctx.fillRect(-120 * s, -6 * s, 240 * s, 12 * s);
      ctx.fillStyle = `rgb(${Math.round(190 * k.flick)},${Math.round(168 * k.flick)},${Math.round(128 * k.flick)})`;
      ctx.beginPath();
      ctx.moveTo(-116 * s, -4 * s);
      ctx.quadraticCurveTo(-60 * s, -36 * s, -4 * s, -8 * s);
      ctx.quadraticCurveTo(54 * s, -36 * s, 110 * s, -4 * s);
      ctx.lineTo(110 * s, 0);
      ctx.lineTo(-116 * s, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    },
    // the dead appear in the yard beyond the glass
    i11_window(ctx, k) {
      const a = ss(76.0, 78.4, k.t);
      if (a <= 0) return;
      crowd(ctx, Object.assign({}, k, { alpha: k.alpha * a }), {
        fogFar: 0.62,
        fogNear: 0.42,
        blurFar: 1.6,
      });
    },
    // rows of thin men, waiting, facing the block
    w12_yard(ctx, k) {
      crowd(ctx, k);
    },
    // they answer: the front row close, mouths open on "Presente"
    w12_yard_b(ctx, k) {
      const m = chorusMouth(k.t, [86.7, 87.9]);
      crowd(ctx, k, { ex: () => ({ mouth: m }) });
    },
    // pressed to the wall; the shadows of hands come for him
    i13_terror(ctx, k) {
      const A = k.at("wall"),
        s = A.s,
        at = A.p,
        candle = [at[0] + 160 * s, at[1] - 380 * s];
      ctx.save();
      ctx.globalAlpha = k.alpha * 0.85;
      ctx.filter = "blur(6px)";
      ctx.fillStyle = "rgb(6,4,4)";
      for (let i = 0; i < 9; i++) {
        const side = i % 2 ? 1 : -1,
          reach = ss(i * 0.35, i * 0.35 + 2.4, k.lt),
          y = 380 + i * 110 + Math.sin(i * 2.7) * 40;
        const x =
          side < 0 ? lerp(-120, 300 + (i % 3) * 30, reach) : lerp(1200, 780 - (i % 3) * 30, reach);
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(
          side < 0
            ? -0.2 + Math.sin(k.t * 2 + i) * 0.05
            : Math.PI + 0.2 + Math.sin(k.t * 2 + i) * 0.05,
        );
        ctx.scale(1.4, 1.4);
        ctx.beginPath();
        ctx.ellipse(0, 0, 60, 34, 0, 0, 7);
        ctx.fill();
        ctx.fillRect(-260, -20, 260, 40);
        for (let f = 0; f < 4; f++) {
          ctx.save();
          ctx.translate(40, -24 + f * 16);
          ctx.rotate(-0.25 + f * 0.17 + Math.sin(k.t * 3 + i + f) * 0.08);
          ctx.fillRect(0, -5, 90 - Math.abs(f - 1.5) * 12, 10);
          ctx.restore();
        }
        ctx.save();
        ctx.translate(10, 28);
        ctx.rotate(0.9);
        ctx.fillRect(0, -6, 52, 12);
        ctx.restore();
        ctx.restore();
      }
      ctx.restore();
      drawFigure(
        ctx,
        CAST.dawit,
        { view: "front", t: k.t, alpha: k.alpha, shadow: 0, ex: {} },
        at,
        s,
        DESKLAMP(candle, s * 0.8, k.flick),
      );
    },
    // dawn: Gebre climbs the last of the path to the gate
    w14_dawn(ctx, k) {
      const a = k.at("g0", 0, 0, 1.68),
        b = k.at("g1", 0, 0, 1.68),
        w = lerp(0.4, 1, ss(0, 1, k.u));
      drawFigure(
        ctx,
        CAST.gebre,
        {
          pose: Object.assign(CAST.walk(k.lt * 0.6, 0.7), { lean: 14, neck: 8, shN: 24, elN: 30 }),
          t: k.t,
          flip: b.p[0] < a.p[0],
          alpha: k.alpha,
          fog: 0.3,
        },
        mixp(a.p, b.p, w),
        lerp(a.s, b.s, w),
        DAWN,
      );
    },
    // the roll is still called: the rows in the yard, and Dawit among them, in front
    w17_final(ctx, k) {
      crowd(ctx, k, { fogFar: 0.5, fogNear: 0.25, blurFar: 1.0 });
      const A = k.at("dawit", 0, 0, 1.75);
      drawFigure(
        ctx,
        CAST.deadDawit,
        { view: "front", t: k.t, alpha: k.alpha, fog: 0.1, shadow: 0 },
        A.p,
        A.s,
        Object.assign(MOON(A.p[0] + 60, A.p[1] - 1400, 0.09)),
      );
      // the lenses catch what light there is
      const e = [A.p[0], A.p[1] - 915 * A.s],
        s = A.s;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      ctx.globalAlpha = k.alpha * (0.5 + 0.5 * ss(113, 116, k.t));
      [-1, 1].forEach((d) => {
        const gr = ctx.createRadialGradient(
          e[0] + d * 21 * s - 5 * s,
          e[1] - 16 * s,
          0,
          e[0] + d * 21 * s,
          e[1] - 10 * s,
          14 * s,
        );
        gr.addColorStop(0, "rgba(220,230,255,0.9)");
        gr.addColorStop(1, "rgba(0,0,0,0)");
        ctx.fillStyle = gr;
        ctx.fillRect(e[0] + d * 21 * s - 20 * s, e[1] - 30 * s, 40 * s, 40 * s);
      });
      ctx.restore();
    },
  };
  window.SCENES.i09_reading_b = (ctx, k) => window.SCENES.i09_reading(ctx, k, true);
})();
