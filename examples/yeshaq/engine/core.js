/* Core: maths, keyframes, seeded noise, colour, the 3D camera, lit figure pass, cloth, sprites, particles. Every value is a pure function of time. */
(() => {
  const W = 1080,
    H = 1920,
    TAU = Math.PI * 2,
    RAD = Math.PI / 180;
  const clamp = (x, a = 0, b = 1) => (x < a ? a : x > b ? b : x);
  const lerp = (a, b, k) => a + (b - a) * k;
  const ss = (a, b, x) => {
    const k = clamp((x - a) / (b - a));
    return k * k * (3 - 2 * k);
  };
  const io = (k) => (k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2);
  const hash = (n) => {
    let x = Math.imul((n | 0) ^ 0x9e3779b9, 0x85ebca6b);
    x ^= x >>> 13;
    x = Math.imul(x, 0xc2b2ae35);
    x ^= x >>> 16;
    return (x >>> 0) / 4294967296;
  };
  const rnd = (a, b = 0) => hash(a * 7919 + b * 104729 + 17);
  const noise = (x, seed = 0) => {
    const i = Math.floor(x),
      f = x - i,
      u = f * f * (3 - 2 * f);
    return lerp(rnd(i, seed), rnd(i + 1, seed), u) * 2 - 1;
  };
  const fbm = (x, seed = 0, o = 4) => {
    let s = 0,
      a = 0.5;
    for (let i = 0; i < o; i++) {
      s += a * noise(x * (1 << i), seed + i * 31);
      a *= 0.5;
    }
    return s;
  };
  // cyclic or clamped keyframes with smooth tangents: [[t, v], ...]
  const keys = (ks, t, cyc) => {
    const n = ks.length;
    if (cyc) t = ((t % 1) + 1) % 1;
    else {
      if (t <= ks[0][0]) return ks[0][1];
      if (t >= ks[n - 1][0]) return ks[n - 1][1];
    }
    let i = 0;
    while (i < n - 1 && ks[i + 1][0] <= t) i++;
    const at = (j) =>
      cyc
        ? [ks[((j % n) + n) % n][0] + Math.floor(j / n), ks[((j % n) + n) % n][1]]
        : ks[clamp(j, 0, n - 1)];
    const a = at(i),
      b = at(i + 1),
      p = at(i - 1),
      q = at(i + 2),
      h = b[0] - a[0] || 1,
      u = (t - a[0]) / h;
    const m0 = ((b[1] - p[1]) / (b[0] - p[0] || 1)) * h,
      m1 = ((q[1] - a[1]) / (q[0] - a[0] || 1)) * h,
      u2 = u * u,
      u3 = u2 * u;
    return (
      (2 * u3 - 3 * u2 + 1) * a[1] +
      (u3 - 2 * u2 + u) * m0 +
      (-2 * u3 + 3 * u2) * b[1] +
      (u3 - u2) * m1
    );
  };
  // eased moves between holds: seq(t, [t0, v0], [t1, v1], ...)
  const seq = (t, ...ks) => {
    if (t <= ks[0][0]) return ks[0][1];
    for (let i = 1; i < ks.length; i++)
      if (t < ks[i][0])
        return lerp(ks[i - 1][1], ks[i][1], io((t - ks[i - 1][0]) / (ks[i][0] - ks[i - 1][0])));
    return ks[ks.length - 1][1];
  };
  const hx = (h) => (Array.isArray(h) ? h : [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16)));
  const css = (c, a = 1) => {
    c = hx(c);
    return `rgba(${c[0] | 0},${c[1] | 0},${c[2] | 0},${a})`;
  };
  const mix = (a, b, k) => {
    a = hx(a);
    b = hx(b);
    return [0, 1, 2].map((i) => lerp(a[i], b[i], k));
  };
  const dark = (c, k = 0.42) => mix(c, "#120d1c", k);
  const mk = (w, h) => {
    const c = document.createElement("canvas");
    c.width = Math.max(1, Math.ceil(w));
    c.height = Math.max(1, Math.ceil(h));
    return c;
  };
  const cache = {};
  const memo = (k, f) => cache[k] || (cache[k] = f());

  // ---- drawing helpers
  const curve = (g, P, close, ten = 0.5) => {
    // Catmull-Rom; a point [x, y, 1] is a corner
    const n = P.length,
      at = (i) => (close ? P[((i % n) + n) % n] : P[clamp(i, 0, n - 1)]);
    g.moveTo(P[0][0], P[0][1]);
    for (let i = 0; i < (close ? n : n - 1); i++) {
      const a = at(i - 1),
        b = at(i),
        c = at(i + 1),
        d = at(i + 2),
        k = (ten / 3) * 1;
      const c1 = b[2] ? [b[0], b[1]] : [b[0] + (c[0] - a[0]) * k, b[1] + (c[1] - a[1]) * k],
        c2 = c[2] ? [c[0], c[1]] : [c[0] - (d[0] - b[0]) * k, c[1] - (d[1] - b[1]) * k];
      g.bezierCurveTo(c1[0], c1[1], c2[0], c2[1], c[0], c[1]);
    }
    if (close) g.closePath();
  };
  const shape = (g, P, col, close = true, ten = 1) => {
    g.beginPath();
    curve(g, P, close, ten);
    g.fillStyle = Array.isArray(col) ? css(col) : col;
    g.fill();
  };
  const stroke = (g, P, col, w, ten = 1) => {
    g.beginPath();
    curve(g, P, false, ten);
    g.strokeStyle = Array.isArray(col) ? css(col) : col;
    g.lineWidth = w;
    g.lineCap = "round";
    g.lineJoin = "round";
    g.stroke();
  };
  const limb = (g, a, ra, b, rb, col) => {
    // tapered capsule
    const an = Math.atan2(b[1] - a[1], b[0] - a[0]);
    g.beginPath();
    g.arc(a[0], a[1], ra, an + Math.PI / 2, an - Math.PI / 2);
    g.arc(b[0], b[1], rb, an - Math.PI / 2, an + Math.PI / 2);
    g.closePath();
    g.fillStyle = Array.isArray(col) ? css(col) : col;
    g.fill();
  };
  const limb2 = (g, a, ra, b, rb, col, sh = 0.4, lx = 0.35, ly = -0.2) => {
    // two tones: shadow, then a lit core pushed to the light
    limb(g, a, ra, b, rb, dark(col, sh));
    limb(
      g,
      [a[0] + ra * lx, a[1] + ra * ly],
      ra * 0.68,
      [b[0] + rb * lx, b[1] + rb * ly],
      rb * 0.68,
      hx(col),
    );
  };
  const polar = (p, ang, len) => [
    p[0] + Math.sin(ang * RAD) * len,
    p[1] + Math.cos(ang * RAD) * len,
  ]; // 0 = down, + = forward

  // ---- camera: world units are centimetres, y up is negative, z away from us
  const makeCam = (o) => {
    const c = Object.assign(
      { x: 0, y: -160, z: -600, f: 1500, hy: 1000, roll: 0, sx: 0, sy: 0 },
      o,
    );
    c.s = (Z) => c.f / Math.max(1, Z - c.z);
    c.p = (X, Y, Z) => {
      const s = c.s(Z);
      return [W / 2 + (X - c.x) * s + c.sx, c.hy + (Y - c.y) * s + c.sy, s];
    };
    c.seen = (Z) => Z - c.z > 30;
    return c;
  };

  // ---- lit figure pass: draw flat into a buffer, then ambient, shade, rim, shadow, haze
  let A, B, ga, gb;
  const bufs = () => {
    if (!A) {
      A = mk(W, H);
      B = mk(W, H);
      ga = A.getContext("2d");
      gb = B.getContext("2d");
    }
  };
  const LIGHT = {
    amb: [30, 24, 60],
    ambK: 0.3,
    dir: [0.7, -0.7],
    rim: [255, 190, 120],
    rimK: 0.9,
    rimW: 2.4,
    shade: [10, 6, 30],
    shadeK: 0.5,
    fog: [120, 100, 110],
    fogK: 0,
    shadow: 0.35,
    shx: -0.9,
    shy: 0.22,
  };
  /* fig(ctx, {x, y, s, flip, box:[x0,y0,x1,y1], rot, light, alpha}, draw) */
  const fig = (ctx, o, draw) => {
    bufs();
    const L = Object.assign({}, LIGHT, o.light),
      s = o.s,
      f = o.flip ? -1 : 1,
      b = o.box || [-120, -230, 120, 12];
    const xs = [o.x + f * b[0] * s, o.x + f * b[2] * s],
      pad = 6;
    let x0 = Math.floor(Math.min(...xs) - pad),
      x1 = Math.ceil(Math.max(...xs) + pad),
      y0 = Math.floor(o.y + b[1] * s - pad),
      y1 = Math.ceil(o.y + b[3] * s + pad);
    x0 = clamp(x0, 0, W);
    x1 = clamp(x1, 0, W);
    y0 = clamp(y0, 0, H);
    y1 = clamp(y1, 0, H);
    const w = x1 - x0,
      h = y1 - y0;
    if (w < 2 || h < 2) return;
    ga.setTransform(1, 0, 0, 1, 0, 0);
    ga.globalCompositeOperation = "source-over";
    ga.globalAlpha = 1;
    ga.clearRect(0, 0, w, h);
    ga.setTransform(f * s, 0, 0, s, o.x - x0, o.y - y0);
    if (o.rot) ga.rotate(o.rot);
    draw(ga);
    ga.setTransform(1, 0, 0, 1, 0, 0);
    ga.globalAlpha = 1;
    ga.globalCompositeOperation = "source-atop";
    if (L.ambK > 0) {
      ga.fillStyle = css(L.amb, L.ambK);
      ga.fillRect(0, 0, w, h);
    }
    const cx = o.x - x0,
      cy = o.y + ((b[1] + b[3]) / 2) * s - y0,
      r = Math.max(b[2] - b[0], b[3] - b[1]) * s * 0.5;
    const gr = ga.createLinearGradient(
      cx + L.dir[0] * r,
      cy + L.dir[1] * r,
      cx - L.dir[0] * r,
      cy - L.dir[1] * r,
    );
    gr.addColorStop(0, css(L.rim, 0.16 * L.rimK));
    gr.addColorStop(0.35, css(L.shade, 0));
    gr.addColorStop(1, css(L.shade, L.shadeK));
    ga.fillStyle = gr;
    ga.fillRect(0, 0, w, h);
    if (L.rimK > 0) {
      const rw = clamp(L.rimW * s * 1.0, 1.1, 14);
      gb.setTransform(1, 0, 0, 1, 0, 0);
      gb.globalCompositeOperation = "source-over";
      gb.globalAlpha = 1;
      gb.clearRect(0, 0, w, h);
      gb.drawImage(A, 0, 0, w, h, 0, 0, w, h);
      gb.globalCompositeOperation = "destination-out";
      gb.drawImage(A, 0, 0, w, h, -L.dir[0] * rw, -L.dir[1] * rw, w, h);
      gb.globalCompositeOperation = "source-in";
      gb.fillStyle = css(L.rim, L.rimK);
      gb.fillRect(0, 0, w, h);
      ga.globalCompositeOperation = "source-atop";
      ga.drawImage(B, 0, 0, w, h, 0, 0, w, h);
    }
    if (L.fogK > 0) {
      ga.fillStyle = css(L.fog, L.fogK);
      ga.fillRect(0, 0, w, h);
    }
    ga.globalCompositeOperation = "source-over";
    if (L.shadow > 0 && !o.noShadow) {
      gb.setTransform(1, 0, 0, 1, 0, 0);
      gb.globalCompositeOperation = "source-over";
      gb.globalAlpha = 1;
      gb.clearRect(0, 0, w, h);
      gb.drawImage(A, 0, 0, w, h, 0, 0, w, h);
      gb.globalCompositeOperation = "source-in";
      gb.fillStyle = css(L.shade);
      gb.fillRect(0, 0, w, h);
      ctx.save();
      ctx.globalAlpha = L.shadow * (o.alpha ?? 1);
      const gy = o.gy ?? o.y;
      ctx.transform(1, 0, -L.shx, -L.shy, o.x, gy);
      ctx.drawImage(B, 0, 0, w, h, x0 - o.x, y0 - o.y, w, h);
      ctx.restore();
    }
    ctx.save();
    ctx.globalAlpha = o.alpha ?? 1;
    ctx.drawImage(A, 0, 0, w, h, x0, y0, w, h);
    ctx.restore();
  };
  // a cycle of n phases baked once at height px, light and all: sprites for armies
  const bake = (key, n, box, px, light, draw) =>
    memo("spr:" + key, () => {
      const s = px / (box[3] - box[1]),
        w = Math.ceil((box[2] - box[0]) * s) + 4,
        h = px + 4,
        c = mk(w * n, h),
        g = c.getContext("2d");
      for (let i = 0; i < n; i++) {
        const t = mk(W, H > h ? h : H);
        const tg = t.getContext("2d");
        fig(
          tg,
          {
            x: 2 - box[0] * s,
            y: 2 - box[1] * s,
            s,
            box,
            light: Object.assign({}, light, { shadow: 0, fogK: 0 }),
          },
          (q) => draw(q, i / n),
        );
        g.drawImage(t, 0, 0, w, h, i * w, 0, w, h);
      }
      return { c, w, h, n, s, ox: 2 - box[0] * s, oy: 2 - box[1] * s };
    });
  const spr = (ctx, S, ph, x, y, s, flip, alpha = 1) => {
    const i = Math.floor((((ph % 1) + 1) % 1) * S.n),
      k = s / S.s;
    if (x < -S.w * k || x > W + S.w * k) return;
    ctx.save();
    ctx.globalAlpha *= alpha;
    ctx.translate(x, y);
    ctx.scale(flip ? -k : k, k);
    ctx.drawImage(S.c, i * S.w, 0, S.w, S.h, -S.ox, -S.oy, S.w, S.h);
    ctx.restore();
  };

  /* cloth: a strip hung from edge a-b. speed blows it back (-x), gravity pulls it down, a travelling wave gives folds. */
  const cloth = (g, a, b, len, o) => {
    const {
      t = 0,
      blow = 0.3,
      amp = 9,
      freq = 5,
      col,
      trim,
      n = 9,
      flare = 1.6,
      seed = 0,
      lag = 0,
      folds = 3,
    } = o;
    const side = (p, ph, k) => {
      const out = [p];
      let q = p,
        l = (len * k) / n;
      for (let i = 1; i <= n; i++) {
        const u = i / n,
          gust = 0.85 + 0.25 * noise(t * 1.3 + seed, 5);
        const ang =
          -Math.atan2(blow * gust * (0.55 + 0.75 * u), 1 - Math.min(0.55, blow * 0.12)) / RAD +
          lag * u +
          amp * (0.35 + u) * Math.sin(t * freq - u * 4.4 + ph + seed) +
          amp * 0.4 * Math.sin(t * freq * 1.7 - u * 7 + ph * 2);
        q = polar(q, ang, l);
        out.push(q);
      }
      return out;
    };
    const E1 = side(a, 0, 1),
      E2 = side(b, 0.9, flare > 1 ? 1.04 : 1),
      w0 = Math.hypot(b[0] - a[0], b[1] - a[1]),
      wid = (i) =>
        (flare - 1) * len * 0.16 * (i / n) - (o.taper ? w0 * 0.5 * Math.pow(i / n, 2) : 0);
    const L1 = E1.map((p, i) => {
      const q = E2[i],
        d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      return [p[0] - ((q[0] - p[0]) / d) * wid(i), p[1] - ((q[1] - p[1]) / d) * wid(i)];
    });
    const L2 = E2.map((q, i) => {
      const p = E1[i],
        d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      return [q[0] + ((q[0] - p[0]) / d) * wid(i), q[1] + ((q[1] - p[1]) / d) * wid(i)];
    });
    const strip = (k0, k1, c) => {
      const P1 = L1.map((p, i) => [lerp(p[0], L2[i][0], k0), lerp(p[1], L2[i][1], k0)]),
        P2 = L1.map((p, i) => [lerp(p[0], L2[i][0], k1), lerp(p[1], L2[i][1], k1)]);
      g.beginPath();
      curve(g, P1, false, 1);
      for (let i = P2.length - 1; i >= 0; i--) g.lineTo(P2[i][0], P2[i][1]);
      g.closePath();
      g.fillStyle = css(c);
      g.fill();
    };
    strip(0, 1, col);
    for (let i = 0; i < folds; i++) {
      const c = (i + 0.35) / folds + 0.1 * Math.sin(t * freq * 0.6 + i * 2 + seed);
      strip(clamp(c), clamp(c + 0.42 / folds), dark(col, 0.34));
    }
    for (let i = 0; i < folds; i++) {
      const c = (i + 0.02) / folds + 0.08 * Math.sin(t * freq * 0.6 + i * 2 + seed);
      strip(clamp(c), clamp(c + 0.12 / folds), mix(col, "#ffffff", 0.14));
    }
    if (trim) {
      const m = n - 1,
        h = (P, i) => P[i],
        T = [h(L1, m), h(L1, n), h(L2, n), h(L2, m)].map((p) => p),
        k = 0.45,
        A1 = [lerp(T[0][0], T[1][0], k), lerp(T[0][1], T[1][1], k)],
        A2 = [lerp(T[3][0], T[2][0], k), lerp(T[3][1], T[2][1], k)];
      g.beginPath();
      g.moveTo(...A1);
      g.lineTo(...T[1].slice(0, 2));
      g.lineTo(...T[2].slice(0, 2));
      g.lineTo(...A2);
      g.closePath();
      g.fillStyle = css(trim);
      g.fill();
    }
    return { a: L1, b: L2 };
  };

  // ---- soft puffs and lights
  const puff = () =>
    memo("puff", () => {
      const c = mk(128, 128),
        g = c.getContext("2d"),
        r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
      r.addColorStop(0, "rgba(255,255,255,.85)");
      r.addColorStop(0.45, "rgba(255,255,255,.38)");
      r.addColorStop(1, "rgba(255,255,255,0)");
      g.fillStyle = r;
      g.fillRect(0, 0, 128, 128);
      return c;
    });
  const smokeS = (col) =>
    memo("smk" + css(col), () => {
      // billow with a lit top
      const n = 4,
        c = mk(256 * n, 256),
        g = c.getContext("2d");
      for (let v = 0; v < n; v++)
        for (let i = 0; i < 26; i++) {
          const a = rnd(i, v) * TAU,
            r = Math.sqrt(rnd(i, v + 9)) * 62,
            x = v * 256 + 128 + Math.cos(a) * r,
            y = 128 + Math.sin(a) * r * 0.85,
            q = 26 + 34 * rnd(i, v + 20),
            k = clamp(0.5 - (y - 128) / 150);
          const m = mix(dark(col, 0.5), mix(col, "#ffffff", 0.25), k),
            rg = g.createRadialGradient(x, y, 0, x, y, q);
          rg.addColorStop(0, css(m, 0.5));
          rg.addColorStop(0.6, css(m, 0.22));
          rg.addColorStop(1, css(m, 0));
          g.fillStyle = rg;
          g.fillRect(x - q, y - q, 2 * q, 2 * q);
        }
      return c;
    });
  const smoke = (ctx, col, x, y, r, a, seed = 0, rot = 0) => {
    if (a <= 0.004 || r < 1) return;
    const S = smokeS(col),
      v = Math.floor(rnd(seed, 77) * 4);
    ctx.save();
    ctx.globalAlpha = clamp(a);
    ctx.translate(x, y);
    ctx.rotate(rot + rnd(seed) * 6);
    ctx.drawImage(S, v * 256, 0, 256, 256, -r, -r, 2 * r, 2 * r);
    ctx.restore();
  };
  const glow = (ctx, x, y, r, col, a = 1) => {
    if (a <= 0) return;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, css(col, a));
    g.addColorStop(0.25, css(col, a * 0.45));
    g.addColorStop(0.6, css(col, a * 0.12));
    g.addColorStop(1, css(col, 0));
    ctx.fillStyle = g;
    ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
    ctx.restore();
  };
  // a stream of puffs: each born at its own time from pos(tb), drifting and growing
  const trail = (ctx, t, o) => {
    const {
      rate = 10,
      life = 1.4,
      pos,
      col,
      r0 = 10,
      r1 = 60,
      a = 0.4,
      vx = 0,
      vy = -20,
      seed = 0,
      t0 = -99,
      t1 = 999,
    } = o;
    const i1 = Math.floor(t * rate);
    for (let i = i1 - Math.ceil(life * rate); i <= i1; i++) {
      const tb = (i + rnd(i, seed)) / rate,
        age = t - tb;
      if (age < 0 || age > life || tb < t0 || tb > t1) continue;
      const p = pos(tb, i);
      if (!p) continue;
      const u = age / life,
        s = p[2] ?? 1;
      smoke(
        ctx,
        col,
        p[0] + (vx + 30 * (rnd(i, seed + 1) - 0.5)) * age * s,
        p[1] + (vy + 14 * (rnd(i, seed + 2) - 0.5)) * age * s,
        lerp(r0, r1, Math.sqrt(u)) * s * (0.7 + 0.6 * rnd(i, seed + 3)),
        a * Math.sin(Math.PI * Math.min(1, u * 1.15 + 0.12)),
        i + seed,
        age * 0.4,
      );
    }
  };
  const embers = (ctx, t, o) => {
    const {
      n = 40,
      x0 = 0,
      x1 = W,
      y0 = H,
      h = 1200,
      sp = 120,
      col = [255, 160, 70],
      seed = 3,
      sz = 3,
      drift = 60,
    } = o;
    ctx.save();
    ctx.globalCompositeOperation = "lighter";
    for (let i = 0; i < n; i++) {
      const v = sp * (0.5 + rnd(i, seed)),
        L = h / v,
        u = (t / L + rnd(i, seed + 1)) % 1,
        x = lerp(x0, x1, rnd(i, seed + 2)) + drift * u * 2 + 26 * Math.sin(t * 2.2 + i * 1.7),
        y = y0 - u * h,
        a = Math.sin(Math.PI * u) * (0.5 + 0.5 * Math.sin(t * 9 + i * 3)),
        r = sz * (0.5 + rnd(i, seed + 4));
      ctx.fillStyle = css(col, clamp(a));
      ctx.beginPath();
      ctx.arc(x, y, r, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
  };
  window.K = {
    W,
    H,
    TAU,
    RAD,
    clamp,
    lerp,
    ss,
    io,
    rnd,
    noise,
    fbm,
    keys,
    seq,
    hx,
    css,
    mix,
    dark,
    mk,
    memo,
    curve,
    shape,
    stroke,
    limb,
    limb2,
    polar,
    makeCam,
    fig,
    bake,
    spr,
    cloth,
    puff,
    smoke,
    glow,
    trail,
    embers,
    LIGHT,
  };
})();
