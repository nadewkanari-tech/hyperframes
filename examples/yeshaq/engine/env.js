/* The world: skies, ridges, ground, sea, ships, towns, interiors, armies, weather, and the last pass over the frame. */
(() => {
  const {
    W,
    H,
    TAU,
    RAD,
    clamp,
    ss,
    rnd,
    noise,
    fbm,
    css,
    mix,
    dark,
    mk,
    memo,
    curve,
    shape,
    stroke,
    limb,
    cloth,
    glow,
    hx,
  } = K;
  const vgrad = (g, y0, y1, stops) => {
    const r = g.createLinearGradient(0, y0, 0, y1);
    stops.forEach(([k, c]) =>
      r.addColorStop(clamp(k), typeof c === "string" && c[0] !== "#" ? c : css(c)),
    );
    return r;
  };

  /* sky: stops from the top to the horizon y; sun {x, y, r, col}; clouds drift in two banks lit from the sun side */
  const cloudBank = (key, lit, sh, seed, n) =>
    memo("cl" + key, () => {
      const c = mk(1800, 560),
        g = c.getContext("2d");
      for (let j = 0; j < n; j++) {
        const cx = 160 + rnd(j, seed) * 1480,
          cy = 150 + rnd(j, seed + 1) * 280,
          wd = 130 + rnd(j, seed + 2) * 260,
          k = 34;
        for (let i = 0; i < k; i++) {
          const u = rnd(i, seed + j * 9 + 3) * 2 - 1,
            r = (1 - u * u) * (30 + 44 * rnd(i, seed + j * 9 + 4)) + 10,
            x = cx + u * wd,
            y = cy - r * 0.42 * rnd(i, j + 50),
            q = g.createRadialGradient(x, y, 0, x, y, r),
            m = mix(sh, lit, clamp(0.25 + rnd(i, j + 70) * 0.35 + (cy - y) / 40));
          q.addColorStop(0, css(m, 0.42));
          q.addColorStop(0.55, css(m, 0.2));
          q.addColorStop(1, css(m, 0));
          g.save();
          g.translate(0, y);
          g.scale(1, 0.55);
          g.translate(0, -y);
          g.fillStyle = q;
          g.fillRect(x - r, y - r, 2 * r, 2 * r);
          g.restore();
        }
      }
      return c;
    });
  const sky = (g, o) => {
    const hy = o.hy;
    g.fillStyle = vgrad(g, 0, hy, o.stops);
    g.fillRect(0, 0, W, H);
    if (o.stars)
      for (let i = 0; i < 170; i++) {
        const y = rnd(i, 81) * hy * 0.85,
          a =
            (0.3 + 0.7 * rnd(i, 82)) *
            (0.65 + 0.35 * Math.sin((o.t || 0) * (1 + 3 * rnd(i, 83)) + i)) *
            (1 - y / hy) *
            o.stars;
        g.fillStyle = `rgba(235,240,255,${a})`;
        const r = 0.8 + 1.6 * rnd(i, 84) ** 3;
        g.beginPath();
        g.arc(rnd(i, 80) * W, y, r, 0, TAU);
        g.fill();
      }
    if (o.sun) {
      const s = o.sun;
      glow(g, s.x, s.y, s.r * 9, s.col, 0.55 * (s.k ?? 1));
      g.fillStyle = css(s.core || mix(s.col, "#ffffff", 0.6));
      g.beginPath();
      g.arc(s.x, s.y, s.r, 0, TAU);
      g.fill();
      if (s.moon) {
        g.fillStyle = "rgba(120,130,160,.25)";
        for (const [a, b, c] of [
          [-0.3, -0.2, 0.22],
          [0.25, 0.3, 0.3],
          [0.1, -0.4, 0.14],
        ]) {
          g.beginPath();
          g.arc(s.x + a * s.r, s.y + b * s.r, c * s.r, 0, TAU);
          g.fill();
        }
      }
    }
    if (o.clouds)
      o.clouds.forEach((c, i) => {
        const im = cloudBank(
            css(c.lit) + css(c.sh) + i + (o.key || ""),
            c.lit,
            c.sh,
            11 + i * 40 + (o.key || "").charCodeAt(0) * 17,
            c.n || 8,
          ),
          s = c.s || 1.2,
          w = 1800 * s,
          x = -((((c.x || 0) + (o.t || 0) * (c.v ?? 8)) % w) + w) % w;
        g.save();
        g.globalAlpha = c.a ?? 0.9;
        g.drawImage(im, x, c.y, w, 560 * s);
        g.drawImage(im, x + w, c.y, w, 560 * s);
        g.restore();
      });
  };

  /* a mountain range at depth Z: h(X) in cm, lit planes on the light side, haze towards the foot */
  const prof = {
    peaks: (s) => (X) => Math.abs(fbm(X, s, 5)) * 1.5 + 0.12,
    amba: (s) => (X) => {
      const f = fbm(X * 0.8, s, 3);
      return (
        0.1 +
        0.55 * ss(-0.05, 0.05, f) +
        0.45 * ss(0.17, 0.23, f) +
        0.05 * noise(X * 9, s) +
        Math.max(0, f) * 0.25
      );
    },
    hills: (s) => (X) => 0.5 + 0.6 * fbm(X * 0.7, s, 3),
  };
  const ridge = (g, C, o) => {
    const { Z, h, L = 60000, col, foot, type = "peaks", seed = 1, lx = 1, y0 = 0, step = 9 } = o,
      f = prof[type](seed),
      s = C.s(Z),
      P = [];
    for (let x = -20; x <= W + 20; x += step) {
      const X = C.x + (x - W / 2 - C.sx) / s;
      P.push([x, C.p(X, y0 - f(X / L) * h, Z)[1]]);
    }
    const by = C.p(0, y0, Z)[1] + 4,
      ty = Math.min(...P.map((p) => p[1]));
    g.beginPath();
    g.moveTo(P[0][0], by);
    P.forEach((p) => g.lineTo(p[0], p[1]));
    g.lineTo(P[P.length - 1][0], by);
    g.closePath();
    g.fillStyle = vgrad(g, ty, by, [
      [0, col],
      [1, foot || col],
    ]);
    g.fill();
    if (o.planes !== 0) {
      g.save();
      g.clip();
      const D = dark(col, 0.45),
        Lt = mix(col, o.lit || "#ffd9a8", 0.35);
      for (let i = 1; i < P.length - 1; i++) {
        const sl = (P[i + 1][1] - P[i - 1][1]) * lx,
          dn = (by - P[i][1]) * (0.35 + 0.5 * rnd(i >> 2, seed));
        if (sl > 1.2) {
          g.fillStyle = css(D, clamp(sl / 26) * 0.75);
          g.beginPath();
          g.moveTo(P[i][0] - step, P[i][1] - 6);
          g.lineTo(P[i][0] + 1, P[i][1] - 6);
          g.lineTo(P[i][0] + 26 * lx, P[i][1] + dn);
          g.lineTo(P[i][0] - step + 26 * lx - 4, P[i][1] + dn);
          g.fill();
        } else if (sl < -1.2) {
          g.fillStyle = css(Lt, clamp(-sl / 26) * 0.5);
          g.beginPath();
          g.moveTo(P[i][0] - 1, P[i][1] - 4);
          g.lineTo(P[i][0] + step, P[i][1] - 4);
          g.lineTo(P[i][0] + step - 14 * lx, P[i][1] + dn * 0.55);
          g.lineTo(P[i][0] - 14 * lx, P[i][1] + dn * 0.5);
          g.fill();
        }
      }
      g.restore();
    }
  };
  /* ground plane: colour from the horizon to our feet, patches, stones and grass that stream past in true perspective */
  const ground = (g, C, o) => {
    const {
        near,
        far,
        t = 0,
        seed = 5,
        grass,
        stone,
        n = 150,
        span = 5200,
        zmax = 5200,
        y0 = 0,
        wind = 1,
        patch = 0.16,
        top,
      } = o,
      hz = top ?? C.p(0, y0, 60000)[1];
    g.fillStyle = vgrad(g, hz, H, [
      [0, far],
      [0.25, mix(far, near, 0.55)],
      [1, near],
    ]);
    g.fillRect(0, hz, W, H - hz);
    const wrapX = (r, Z) => {
      const sp = Math.max(span, (W + 300) / C.s(Z));
      return ((((r * sp - C.x) % sp) + sp) % sp) - sp / 2 + C.x;
    };
    const zn = C.z + 120,
      it = [];
    for (let i = 0; i < n * 1.4; i++) {
      const u = rnd(i, seed),
        Z = zn + (zmax - 120) * u * u,
        X = wrapX(rnd(i, seed + 1), Z),
        q = C.p(X, y0, Z);
      if (q[1] > H + 80) continue;
      const r = (90 + 200 * rnd(i, seed + 2)) * q[2];
      g.fillStyle = css(
        i % 2 ? dark(near, 0.6) : mix(near, "#ffe2b0", 0.4),
        patch * clamp(1 - (Z - C.z) / zmax + 0.2),
      );
      g.beginPath();
      g.ellipse(q[0], q[1], r, r * 0.13, 0, 0, TAU);
      g.fill();
    }
    for (let i = 0; i < n; i++) {
      const u = rnd(i, seed + 9),
        Z = zn + (zmax - 120) * u * u;
      it.push([Z, wrapX(rnd(i, seed + 10), Z), i]);
    }
    it.sort((a, b) => b[0] - a[0]);
    for (const [Z, X, i] of it) {
      const q = C.p(X, y0, Z),
        s = q[2];
      if (q[0] < -60 || q[0] > W + 60 || q[1] > H + 60) continue;
      const hz2 = clamp((Z - C.z) / zmax);
      if (i % 3 === 0 && stone) {
        const r = (4 + 13 * rnd(i, seed + 12) ** 2) * s,
          c = mix(stone, far, hz2 * 0.8);
        shape(
          g,
          [
            [q[0] - r * 1.3, q[1]],
            [q[0] - r, q[1] - r * 0.8],
            [q[0] + r * 0.2, q[1] - r * 1.1],
            [q[0] + r * 1.2, q[1] - r * 0.4],
            [q[0] + r * 1.4, q[1] + r * 0.1],
          ],
          dark(c, 0.35),
        );
        shape(
          g,
          [
            [q[0] - r * 0.7, q[1] - r * 0.7],
            [q[0] + r * 0.2, q[1] - r * 1.05],
            [q[0] + r * 1.05, q[1] - r * 0.45],
            [q[0] + r * 0.1, q[1] - r * 0.5],
          ],
          c,
        );
      } else if (grass) {
        const c = mix(i % 2 ? grass : mix(grass, "#ffe2a0", 0.3), far, hz2 * 0.8),
          hh = (9 + 17 * rnd(i, seed + 13)) * s,
          sw = (0.35 * Math.sin(t * 2.6 + X * 0.006 + i) + 0.35) * wind * hh;
        g.fillStyle = css(c);
        for (let b = -2; b <= 2; b++) {
          const bx = q[0] + b * 3.2 * s,
            k = 1 - Math.abs(b) * 0.16;
          g.beginPath();
          g.moveTo(bx - 1.5 * s, q[1]);
          g.quadraticCurveTo(
            bx + b * s,
            q[1] - hh * k * 0.6,
            bx + b * 3 * s - sw * k,
            q[1] - hh * k,
          );
          g.quadraticCurveTo(bx + 2 * s + b * s, q[1] - hh * k * 0.5, bx + 1.5 * s, q[1]);
          g.fill();
        }
      }
    }
  };

  /* sea: rows of travelling swell in perspective, sun glitter under gx */
  const sea = (g, o) => {
    const {
      hy,
      t,
      deep,
      light,
      gx = W / 2,
      glit = [255, 225, 170],
      gk = 1,
      bot = H,
      chop = 1,
      rows = 34,
      ox = 0,
    } = o;
    g.fillStyle = vgrad(g, hy, bot, [
      [0, light],
      [0.12, mix(light, deep, 0.5)],
      [1, deep],
    ]);
    g.fillRect(0, hy, W, bot - hy);
    for (let j = 0; j < rows; j++) {
      const u = (j + 0.5) / rows,
        d = Math.pow(u, 2.1),
        y = hy + 3 + d * (bot - hy),
        a = (1.2 + 26 * d) * chop,
        wl = 60 + 520 * d,
        c = mix(mix(light, deep, 0.35 + 0.65 * Math.sqrt(u)), j % 2 ? "#ffffff" : "#000010", 0.07);
      const Y = (x) =>
        y -
        a *
          (Math.sin(
            ((x + ox * (0.1 + d)) / wl) * TAU +
              t * (1.1 + 0.3 * rnd(j)) * (j % 2 ? 1 : 0.8) +
              j * 1.9,
          ) *
            0.5 +
            noise(((x + ox * (0.1 + d)) / wl) * 2.2 + t * 0.35, j) * 0.6);
      g.beginPath();
      g.moveTo(-10, bot + 5);
      const st = 12 + 14 * d;
      for (let x = -10; x <= W + st; x += st) g.lineTo(x, Y(x));
      g.lineTo(W + 20, bot + 5);
      g.closePath();
      g.fillStyle = css(c, 0.5);
      g.fill();
      if (j % 2 === 0) {
        g.strokeStyle = css(mix(light, "#ffffff", 0.35), 0.12 + 0.2 * d);
        g.lineWidth = 0.8 + 3 * d;
        for (let k = 0; k < 7; k++) {
          const x0 =
              ((((rnd(j, k) * W * 1.4 - ox * (0.1 + d) + t * 12) % (W * 1.4)) + W * 1.4) %
                (W * 1.4)) -
              200,
            ln = (30 + 200 * rnd(k, j)) * (0.3 + d),
            al = Math.sin(t * 1.4 + k * 2 + j);
          if (al < 0) continue;
          g.beginPath();
          for (let x = x0; x <= x0 + ln; x += 12) {
            if (x === x0) g.moveTo(x, Y(x));
            else g.lineTo(x, Y(x));
          }
          g.stroke();
        }
      }
    }
    if (gk) {
      g.save();
      g.globalCompositeOperation = "lighter";
      for (let i = 0; i < 190; i++) {
        const u = rnd(i, 31),
          d = Math.pow(u, 1.7),
          y = hy + 2 + d * (bot - hy) * 0.95,
          sp = 26 + 260 * d,
          x = gx + (rnd(i, 32) + rnd(i, 33) - 1) * sp * 1.5,
          tw = Math.max(0, Math.sin(t * (2 + 3 * rnd(i, 34)) + i * 2.4)) ** 2,
          w = (4 + 44 * d) * (0.4 + 0.8 * rnd(i, 35));
        g.fillStyle = css(glit, tw * 0.75 * gk * (1 - 0.55 * d));
        g.beginPath();
        g.ellipse(x, y, w, 0.9 + 3.4 * d, 0, 0, TAU);
        g.fill();
      }
      g.restore();
    }
  };

  // ---- ships. origin at the waterline amidships, 100 units about a mast's third; facing right
  const carrack = (g, t, i = 0, wind = 1) => {
    const wood = "#5a3823",
      D = dark(wood, 0.45),
      masts = [
        [-70, 210],
        [0, 290],
        [78, 220],
      ];
    masts.forEach(([x, h]) => limb(g, [x, -40], 4, [x, -h], 2.4, "#3a2416"));
    for (let k = 0; k < 6; k++)
      stroke(
        g,
        [
          [masts[k % 3][0], -masts[k % 3][1] + 14],
          [masts[k % 3][0] + (k < 3 ? -34 : 30), -52],
        ],
        "rgba(30,18,14,.6)",
        1,
      );
    const sail = (x, y0, w, h, cross) => {
      const b = (13 + 4 * Math.sin(t * 1.7 + x + i)) * wind,
        c = "#e6d8ba",
        P = [
          [x - w, y0, 1],
          [x, y0 - 3],
          [x + w, y0, 1],
          [x + w * 1.08 + b, y0 + h * 0.55],
          [x + w * 1.02, y0 + h, 1],
          [x + b * 0.7, y0 + h - 10],
          [x - w * 1.02, y0 + h, 1],
          [x - w * 0.92 + b, y0 + h * 0.5],
        ];
      shape(g, P, c);
      g.save();
      g.beginPath();
      curve(g, P, true, 1);
      g.clip();
      shape(
        g,
        [
          [x - w * 1.2, y0 - 5],
          [x - w * 0.35, y0 - 5],
          [x - w * 0.15 + b, y0 + h * 0.5],
          [x - w * 0.4, y0 + h + 5],
          [x - w * 1.3, y0 + h + 5],
        ],
        mix(c, "#6a5060", 0.42),
      );
      if (cross) {
        shape(
          g,
          [
            [x - 6 + b * 0.5, y0 + 8, 1],
            [x + 6 + b * 0.5, y0 + 8, 1],
            [x + 7 + b, y0 + h * 0.5],
            [x + 6 + b * 0.6, y0 + h - 14, 1],
            [x - 6 + b * 0.6, y0 + h - 14, 1],
            [x - 5 + b, y0 + h * 0.5],
          ],
          "#a3202c",
        );
        shape(
          g,
          [
            [x - w * 0.5 + b, y0 + h * 0.36, 1],
            [x + w * 0.6 + b, y0 + h * 0.36, 1],
            [x + w * 0.6 + b, y0 + h * 0.52, 1],
            [x - w * 0.5 + b, y0 + h * 0.52, 1],
          ],
          "#a3202c",
        );
      }
      g.restore();
      limb(g, [x - w - 5, y0], 2.4, [x + w + 5, y0], 2.4, "#3a2416");
    };
    sail(-70, -196, 32, 96);
    sail(78, -204, 34, 104);
    sail(0, -276, 30, 62);
    sail(0, -204, 46, 128, true);
    const hull = [
      [-132, -84, 1],
      [-96, -80, 1],
      [-92, -48, 1],
      [54, -44, 1],
      [64, -70, 1],
      [128, -78, 1],
      [118, -34],
      [92, 6],
      [40, 16],
      [-70, 16],
      [-114, -4],
      [-128, -44],
    ];
    shape(g, hull, wood);
    g.save();
    g.beginPath();
    curve(g, hull, true, 1);
    g.clip();
    shape(
      g,
      [
        [-140, -26],
        [0, -20],
        [130, -34],
        [130, 30],
        [-140, 30],
      ],
      D,
    );
    for (let k = 0; k < 4; k++)
      stroke(
        g,
        [
          [-134, -62 + k * 17],
          [0, -36 + k * 15],
          [130, -62 + k * 17],
        ],
        css(dark(wood, 0.6), 0.7),
        1.4,
      );
    g.fillStyle = "#160c0a";
    for (let k = 0; k < 6; k++) g.fillRect(-66 + k * 20, -31, 8, 7);
    g.restore();
    stroke(
      g,
      [
        [-134, -84],
        [-97, -80],
      ],
      "#c9962e",
      3,
    );
    stroke(
      g,
      [
        [64, -71],
        [130, -79],
      ],
      "#c9962e",
      3,
    );
    limb(g, [122, -72], 3, [176, -108], 1.6, "#3a2416");
    masts.forEach(([x, h], k) =>
      cloth(g, [x, -h], [x, -h + 13], 46, {
        t: t + k,
        blow: 3.4,
        amp: 10,
        freq: 6,
        col: k === 1 ? "#a3202c" : "#e6d8ba",
        taper: 1,
        flare: 1,
        folds: 1,
        n: 7,
      }),
    );
  };
  const galley = (g, t, i = 0) => {
    const wood = "#3f2a22";
    const m = [
      [-52, 190],
      [40, 215],
    ];
    m.forEach(([x, h]) => limb(g, [x, -20], 3.6, [x + 6, -h], 2.2, "#2a1a14"));
    m.forEach(([x, h], k) => {
      const b = 16 + 5 * Math.sin(t * 1.6 + k + i),
        a = [x - 62, -58],
        c = [x + 34, -h - 34],
        e = [x + 58, -50],
        P = [
          [...a, 1],
          [...c, 1],
          [x + 58 + b, -h * 0.55],
          [...e, 1],
          [x + b * 0.4, -46],
        ];
      const sc = k ? "#d8c7a4" : "#b9a684";
      shape(g, P, sc);
      g.save();
      g.beginPath();
      curve(g, P, true, 1);
      g.clip();
      for (let q = 0; q < 4; q++)
        shape(
          g,
          [
            [a[0] + q * 34, -30, 1],
            [a[0] + 12 + q * 34, -30, 1],
            [c[0] - 34 + q * 26, c[1], 1],
            [c[0] - 42 + q * 26, c[1], 1],
          ],
          "#8b1f2b",
        );
      g.restore();
      limb(g, [a[0] - 4, a[1] + 6], 2, [c[0] + 3, c[1] - 6], 1.6, "#2a1a14");
    });
    const hull = [
      [-168, -52, 1],
      [-150, -34],
      [-60, -24],
      [100, -24],
      [150, -34],
      [196, -40, 1],
      [152, -8],
      [90, 10],
      [-100, 10],
      [-150, -8],
    ];
    shape(g, hull, wood);
    stroke(
      g,
      [
        [-150, -32],
        [-60, -21],
        [100, -21],
        [152, -31],
      ],
      "#c9962e",
      2.6,
    );
    const st = Math.sin(t * 2.1 + i),
      up = Math.cos(t * 2.1 + i);
    for (let k = 0; k < 13; k++) {
      const x = -108 + k * 17;
      limb(g, [x, -16], 1.3, [x - 14 + st * 20, 15 - Math.max(0, up) * 13], 2, "#6b4a30");
    }
    cloth(g, [-160, -108], [-160, -84], 56, {
      t,
      blow: 3.4,
      amp: 9,
      freq: 5,
      col: "#a3202c",
      flare: 1,
      folds: 2,
    });
    limb(g, [-160, -40], 2, [-160, -112], 1.6, "#c9962e");
  };

  // ---- Debarwa and other built things (world cm, front face at depth Z)
  const house = (g, C, X, Z, w, h, col, seed = 0, lit = 0, y0 = 0, lx = 1) => {
    const a = C.p(X, y0, Z),
      b = C.p(X + w, y0 - h, Z),
      bk = C.p(X + (lx > 0 ? 0 : w), y0 - h, Z + w * 0.8),
      bw = b[0] - a[0],
      bh = a[1] - b[1],
      s = a[2];
    if (b[0] < -80 || a[0] > W + 80) return;
    const sd = lx > 0 ? a[0] : b[0],
      c = hx(col),
      D = dark(col, 0.42);
    g.fillStyle = css(D);
    g.beginPath();
    g.moveTo(sd, a[1]);
    g.lineTo(sd, b[1]);
    g.lineTo(bk[0], bk[1]);
    g.lineTo(bk[0], C.p(0, y0, Z + w * 0.8)[1]);
    g.fill();
    g.fillStyle = vgrad(g, b[1], a[1], [
      [0, mix(c, "#ffe2b0", 0.14)],
      [1, dark(c, 0.16)],
    ]);
    g.fillRect(a[0], b[1], bw, bh);
    for (let r = 0; r < Math.floor(h / 26); r++)
      for (let q = 0; q < Math.floor(w / 42) + 1; q++) {
        const k = rnd(q + r * 31, seed);
        if (k < 0.45) continue;
        g.fillStyle = css(k > 0.75 ? mix(c, "#ffffff", 0.16) : D, 0.32);
        g.fillRect(
          a[0] + (q * 42 + (r % 2) * 20) * s,
          b[1] + r * 26 * s + 3 * s,
          Math.min(36 * s, bw - (q * 42 + (r % 2) * 20) * s),
          19 * s,
        );
      }
    g.fillStyle = css(dark(col, 0.62));
    g.fillRect(a[0] - 7 * s, b[1] - 8 * s, bw + 14 * s, 11 * s);
    for (let q = 0; q < w / 34; q++)
      g.fillRect(a[0] + (6 + q * 34) * s, b[1] + 2 * s, 9 * s, 13 * s);
    const dr = lit ? "#ffb45a" : "#1a1014",
      dx = a[0] + bw * (0.3 + 0.3 * rnd(seed, 5));
    g.fillStyle = "#3a2416";
    g.fillRect(dx - 5 * s, a[1] - 158 * s, 78 * s, 158 * s);
    g.fillStyle = dr;
    g.fillRect(dx, a[1] - 152 * s, 68 * s, 152 * s);
    if (h > 230)
      for (let q = 0; q < 2; q++) {
        g.fillStyle = "#3a2416";
        const wx = a[0] + bw * (0.16 + 0.56 * q);
        g.fillRect(wx - 3 * s, b[1] + 38 * s, 42 * s, 48 * s);
        g.fillStyle = dr;
        g.fillRect(wx, b[1] + 41 * s, 36 * s, 42 * s);
      }
    if (lit) glow(g, dx + 34 * s, a[1] - 70 * s, 240 * s, [255, 150, 60], 0.4 * lit);
  };
  const tree = (g, x, y, s, col, t, seed = 0) => {
    const sw = 3 * Math.sin(t * 1.1 + seed),
      tr = "#3a261c";
    limb(g, [x, y], 9 * s, [x + 6 * s, y - 120 * s], 5 * s, tr);
    limb(g, [x + 4 * s, y - 90 * s], 5 * s, [x - 80 * s, y - 180 * s], 2 * s, tr);
    limb(g, [x + 6 * s, y - 110 * s], 5 * s, [x + 90 * s, y - 196 * s], 2 * s, tr);
    for (const [dx, dy, r, k] of [
      [-80, -186, 95, 0],
      [84, -204, 105, 0],
      [0, -226, 120, 0],
      [-70, -194, 80, 1],
      [80, -214, 84, 1],
      [4, -238, 96, 1],
    ]) {
      g.fillStyle = css(k ? mix(col, "#ffe2a0", 0.18) : dark(col, 0.4));
      g.beginPath();
      g.ellipse(x + (dx + sw * (1 + (seed % 2))) * s, y + dy * s, r * s, 24 * s, 0, 0, TAU);
      g.fill();
    }
  };
  const fire = (g, x, y, s, t, seed = 0, k = 1) => {
    if (k <= 0) return;
    glow(g, x, y - 16 * s, 210 * s * k, [255, 130, 50], (0.5 + 0.1 * Math.sin(t * 13 + seed)) * k);
    for (const [c, w, h, q] of [
      ["#e0451f", 15, 50, 0],
      ["#ff9a2e", 10, 36, 1],
      ["#ffe9a0", 5.5, 20, 2],
    ]) {
      const f = 1 + 0.22 * Math.sin(t * 11 + seed + q) + 0.14 * Math.sin(t * 19 + q * 2 + seed),
        l = 7 * Math.sin(t * 7 + seed + q);
      shape(
        g,
        [
          [x - w * s, y],
          [x - w * 0.8 * s, y - h * 0.4 * s * k],
          [x + l * s, y - h * f * s * k, 1],
          [x + w * 0.8 * s, y - h * 0.36 * s * k],
          [x + w * s, y],
          [x, y + 4 * s],
        ],
        c,
      );
    }
  };

  // a hall of stone and painted wood: columns in depth, a dais, light falling from high windows
  const hall = (g, C, t, o = {}) => {
    const { wall = "#4a2a2c", floor = "#3a2024", shaft = [255, 214, 150], sk = 0.3 } = o;
    g.fillStyle = vgrad(g, 0, 1300, [
      [0, dark(wall, 0.6)],
      [0.6, wall],
      [1, dark(wall, 0.25)],
    ]);
    g.fillRect(0, 0, W, H);
    const zB = 1500,
      b = C.p(0, 0, zB);
    g.fillStyle = vgrad(g, b[1], H, [
      [0, mix(floor, "#ffb070", 0.22)],
      [1, dark(floor, 0.5)],
    ]);
    g.fillRect(0, b[1], W, H - b[1]);
    for (let i = -7; i <= 7; i++) {
      const a = C.p(i * 130, 0, zB),
        c = C.p(i * 130, 0, C.z + 60);
      g.strokeStyle = "rgba(20,8,14,.35)";
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(a[0], a[1]);
      g.lineTo(c[0], c[1]);
      g.stroke();
    }
    for (let i = 0; i < 9; i++) {
      const y = C.p(0, 0, C.z + 200 + i * i * 28 + i * 70)[1];
      g.fillStyle = "rgba(20,8,14,.3)";
      g.fillRect(0, y, W, 2);
    }
    for (let i = -3; i <= 3; i++) {
      const p = C.p(i * 330 + 165, -330, zB),
        s = p[2];
      g.fillStyle = css(shaft, 0.95);
      g.beginPath();
      g.moveTo(p[0] - 34 * s, p[1]);
      g.lineTo(p[0] - 34 * s, p[1] - 130 * s);
      g.arc(p[0], p[1] - 130 * s, 34 * s, Math.PI, 0);
      g.lineTo(p[0] + 34 * s, p[1]);
      g.fill();
      g.fillStyle = css(dark(wall, 0.5));
      g.fillRect(p[0] - 3 * s, p[1] - 164 * s, 6 * s, 164 * s);
      g.fillRect(p[0] - 34 * s, p[1] - 90 * s, 68 * s, 6 * s);
      glow(g, p[0], p[1] - 80 * s, 260 * s, shaft, 0.25);
    }
    for (let i = -4; i <= 4; i++) {
      const p = C.p(i * 330, 0, zB - 60),
        s = p[2];
      for (let q = 0; q < 14; q++) {
        g.fillStyle = css(q % 2 ? "#8b1f2b" : "#b8862f", 0.55);
        g.fillRect(p[0] + (q * 24 - 165) * s, p[1] - 300 * s, 20 * s, 12 * s);
      }
    }
    for (const [X, Z] of [
      [-470, 900],
      [470, 900],
      [-430, 380],
      [430, 380],
    ]) {
      const p = C.p(X, 0, Z),
        s = p[2];
      g.fillStyle = (() => {
        const r = g.createLinearGradient(p[0] - 42 * s, 0, p[0] + 42 * s, 0);
        r.addColorStop(0, css(dark("#6b3a30", 0.6)));
        r.addColorStop(0.65, css("#7a4436"));
        r.addColorStop(0.85, css("#a8694a"));
        r.addColorStop(1, css("#6b3a30"));
        return r;
      })();
      g.fillRect(p[0] - 42 * s, 0, 84 * s, p[1]);
      g.fillStyle = css("#b8862f");
      g.fillRect(p[0] - 50 * s, p[1] - 30 * s, 100 * s, 14 * s);
      g.fillRect(p[0] - 47 * s, p[1] - 420 * s, 94 * s, 10 * s);
      g.fillStyle = css("#3a1a1c");
      g.fillRect(p[0] - 56 * s, p[1] - 17 * s, 112 * s, 20 * s);
    }
    return () => {
      g.save();
      g.globalCompositeOperation = "lighter";
      for (let i = -2; i <= 1; i++) {
        const p = C.p(i * 330 + 165, -420, zB),
          e = C.p(i * 330 + 480, 0, 500),
          a = sk * (0.8 + 0.2 * Math.sin(t * 0.6 + i));
        const r = g.createLinearGradient(p[0], p[1], e[0], e[1]);
        r.addColorStop(0, css(shaft, a * 0.6));
        r.addColorStop(1, css(shaft, 0));
        g.fillStyle = r;
        g.beginPath();
        g.moveTo(p[0] - 30, p[1] - 60);
        g.lineTo(p[0] + 30, p[1] - 60);
        g.lineTo(e[0] + 170, e[1]);
        g.lineTo(e[0] - 110, e[1]);
        g.fill();
      }
      g.restore();
      K.embers(g, t, {
        n: 46,
        y0: 1500,
        h: 1300,
        sp: 16,
        col: [255, 220, 170],
        sz: 2,
        drift: 24,
        seed: 91,
      });
    };
  };
  const throne = (g, C, X, Z) => {
    const p = C.p(X, 0, Z),
      s = p[2],
      q = (x, y) => [p[0] + x * s, p[1] + y * s];
    const box = (x, y, w, h, c) => {
      g.fillStyle = css(c);
      g.fillRect(p[0] + x * s, p[1] + y * s, w * s, h * s);
    };
    box(-190, -14, 380, 16, "#5b2530");
    box(-150, -30, 300, 17, "#7c2f38");
    box(-190, -14, 380, 3, "#d9a63a");
    box(-150, -30, 300, 3, "#d9a63a");
    box(-46, -230, 92, 200, "#6b1f2a");
    box(-54, -236, 8, 206, "#d9a63a");
    box(46, -236, 8, 206, "#d9a63a");
    shape(
      g,
      [[...q(-56, -232), 1], q(-30, -262), [...q(0, -296), 1], q(30, -262), [...q(56, -232), 1]],
      "#d9a63a",
    );
    shape(g, [q(-14, -236), q(0, -272), q(14, -236)], "#8b1f2b");
    box(-3, -330, 6, 38, "#d9a63a");
    box(-12, -318, 24, 6, "#d9a63a");
    box(-50, -92, 100, 14, "#a3202c");
    box(-50, -78, 100, 48, "#4a1820");
  };
  const umbrella = (g, h, an, t, col = "#a3202c") => {
    g.save();
    g.translate(...h);
    g.rotate(an * RAD + 0.03 * Math.sin(t * 2));
    limb(g, [0, 60], 1.8, [0, -150], 1.8, "#c9962e");
    const P = [
      [-74, -140, 1],
      [-52, -170],
      [0, -192],
      [52, -170],
      [74, -140, 1],
      [38, -146],
      [0, -142],
      [-38, -146],
    ];
    shape(g, P, col);
    shape(
      g,
      [
        [-74, -140, 1],
        [-52, -170],
        [0, -192],
        [-20, -168],
        [-32, -145],
      ],
      dark(col, 0.35),
    );
    for (let i = 0; i < 13; i++) {
      const x = -72 + i * 12;
      limb(
        g,
        [x, -141],
        1.6,
        [x + 2 * Math.sin(t * 5 + i), -126],
        2.6,
        i % 2 ? "#d9a63a" : "#f0e0b0",
      );
    }
    limb(g, [0, -190], 2.4, [0, -208], 2, "#d9a63a");
    g.restore();
  };

  // ---- armies from baked cycles: rows of world positions, painted far to near
  const army = (g, C, o) => {
    const {
      S,
      n,
      rows,
      x0,
      dx,
      z0,
      dz,
      vx = 0,
      t = 0,
      rate = 1.6,
      s = 1,
      flip,
      seed = 0,
      haze,
      jit = 0.5,
      y0 = 0,
      hide,
      bobs = 0,
      alpha = 1,
    } = o;
    for (let r = rows - 1; r >= 0; r--) {
      const Z = z0 + r * dz,
        sc = C.s(Z) * s;
      if (!C.seen(Z)) continue;
      for (let i = 0; i < n; i++) {
        if (hide && hide(i, r)) continue;
        const k = i + r * 97,
          X =
            x0 +
            (i + jit * (rnd(k, seed) - 0.5) + (r % 2) * 0.5) * dx +
            vx * t * (1 + (vx ? 0.06 * (rnd(k, seed + 1) - 0.5) : 0)),
          p = C.p(X, y0 + bobs * Math.sin(t * 3 + k), Z + (rnd(k, seed + 2) - 0.5) * dz * 0.7),
          sp = Array.isArray(S) ? S[Math.floor(rnd(k, seed + 3) * S.length)] : S;
        if (p[0] < -300 || p[0] > W + 300) continue;
        K.spr(
          g,
          sp,
          t * rate * (0.94 + 0.12 * rnd(k, seed + 4)) + rnd(k, seed + 5),
          p[0],
          p[1],
          sc * (0.94 + 0.12 * rnd(k, seed + 6)),
          flip,
          alpha,
        );
      }
      if (haze) {
        const y = C.p(0, 0, Z)[1],
          hh = (190 * sc) / s;
        const a = haze[1];
        g.fillStyle = vgrad(g, y - hh, y + hh * 0.35, [
          [0, css(haze[0], 0)],
          [0.7, css(haze[0], a)],
          [1, css(haze[0], 0)],
        ]);
        g.fillRect(0, y - hh, W, hh * 1.35);
      }
    }
  };

  const rain = (g, t, k = 1, sl = 0.16) => {
    g.save();
    g.lineCap = "round";
    for (let L = 0; L < 3; L++) {
      g.strokeStyle = `rgba(190,205,235,${(0.12 + 0.1 * L) * k})`;
      g.lineWidth = 1 + L * 0.8;
      const n = 90 - L * 20,
        v = 1900 + L * 900,
        ln = 40 + L * 34;
      g.beginPath();
      for (let i = 0; i < n; i++) {
        const y = ((rnd(i, L) * 2200 + t * v * (0.9 + 0.2 * rnd(i, L + 5))) % 2200) - 140,
          x = ((((rnd(i, L + 9) * 1500 - y * sl) % 1500) + 1500) % 1500) - 200;
        g.moveTo(x, y);
        g.lineTo(x - ln * sl, y + ln);
      }
      g.stroke();
    }
    g.restore();
  };
  const birds = (g, t, o) => {
    const { x, y, n = 7, s = 1, vx = 40, col = "#1a1420", seed = 0 } = o;
    g.strokeStyle = css(col);
    g.lineCap = "round";
    for (let i = 0; i < n; i++) {
      const X = x + vx * t + (rnd(i, seed) - 0.5) * 300 * s,
        Y = y + (rnd(i, seed + 1) - 0.5) * 130 * s + 8 * Math.sin(t + i),
        f = Math.sin(t * (6 + 2 * rnd(i, seed + 2)) + i * 2) * 9 * s,
        w = 15 * s * (0.7 + 0.5 * rnd(i, seed + 3));
      g.lineWidth = 2.6 * s;
      g.beginPath();
      g.moveTo(X - w, Y - f);
      g.quadraticCurveTo(X - w * 0.4, Y - 4 * s, X, Y);
      g.quadraticCurveTo(X + w * 0.4, Y - 4 * s, X + w, Y - f);
      g.stroke();
    }
  };

  /* last pass: bloom from the bright parts, split tone, vignette, moving grain */
  const grain = () =>
    memo("grain", () => {
      const c = mk(512, 512),
        g = c.getContext("2d"),
        d = g.createImageData(512, 512);
      for (let i = 0; i < 512 * 512; i++) {
        const v = 128 + (rnd(i, 1) + rnd(i, 2) - 1) * 110;
        d.data[i * 4] = d.data[i * 4 + 1] = d.data[i * 4 + 2] = v;
        d.data[i * 4 + 3] = 255;
      }
      g.putImageData(d, 0, 0);
      return c;
    });
  const post = (g, fr, o = {}) => {
    const { bloom = 0.55, vig = 0.5, gr = 0.045, tint } = o,
      w = 135,
      h = 240,
      a = memo("bl1", () => mk(w, h)),
      b = memo("bl2", () => mk(w / 3, h / 3)),
      q = a.getContext("2d"),
      z = b.getContext("2d");
    if (bloom) {
      q.globalCompositeOperation = "copy";
      q.drawImage(g.canvas, 0, 0, w, h);
      q.globalCompositeOperation = "multiply";
      q.drawImage(a, 0, 0);
      q.drawImage(a, 0, 0);
      z.globalCompositeOperation = "copy";
      z.drawImage(a, 0, 0, w / 3, h / 3);
      g.save();
      g.globalCompositeOperation = "screen";
      g.imageSmoothingQuality = "high";
      g.globalAlpha = bloom * 0.7;
      g.drawImage(a, 0, 0, W, H);
      g.globalAlpha = bloom;
      g.drawImage(b, 0, 0, W, H);
      g.restore();
    }
    if (tint) {
      g.save();
      g.globalCompositeOperation = "soft-light";
      g.fillStyle = css(tint[0], tint[1]);
      g.fillRect(0, 0, W, H);
      g.restore();
    }
    if (vig) {
      const r = g.createRadialGradient(W / 2, H * 0.46, H * 0.3, W / 2, H * 0.5, H * 0.68);
      r.addColorStop(0, "rgba(8,4,16,0)");
      r.addColorStop(1, `rgba(8,4,16,${vig})`);
      g.fillStyle = r;
      g.fillRect(0, 0, W, H);
    }
    if (gr) {
      g.save();
      g.globalCompositeOperation = "overlay";
      g.globalAlpha = gr * 2;
      const ox = Math.floor(rnd(fr, 3) * 512),
        oy = Math.floor(rnd(fr, 4) * 512);
      for (let y = -oy; y < H; y += 512)
        for (let x = -ox; x < W; x += 512) g.drawImage(grain(), x, y);
      g.restore();
    }
  };
  window.ENV = {
    vgrad,
    sky,
    ridge,
    ground,
    sea,
    carrack,
    galley,
    house,
    tree,
    fire,
    hall,
    throne,
    umbrella,
    army,
    rain,
    birds,
    post,
  };
})();
