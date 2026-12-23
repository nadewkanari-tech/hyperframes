// The cast, drawn in code and lit like sculpture.
// A figure is a jointed body (about eight heads tall) of shaped parts: limbs, a torso, a costume, a head. Each frame
// it is painted flat in three depth layers (far limbs, body, near limbs) on offscreen canvases. The layers' outlines
// are blurred into a height map: the body is "inflated", so every part gets a rounded surface, and the near arm
// stands proud of the coat. A WebGL pass then lights the flat colours with those surface normals: a point light (the
// lantern or candle, in front of the figure), a rim light from behind (moon or fog glow), ambient and fog. The lit
// figure is drawn onto the film with a contact shadow.
// Figure units: 1 = 1 px at scale 1; feet at y = 0, crown near y = -1000, facing +x.
(function () {
  const rad = (d) => (d * Math.PI) / 180;
  const dir = (a) => [Math.sin(rad(a)), Math.cos(rad(a))]; // 0 = straight down, + = forward
  const add = (p, v, k = 1) => [p[0] + v[0] * k, p[1] + v[1] * k];
  const rot = (v, a) => {
    const c = Math.cos(rad(a)),
      s = Math.sin(rad(a));
    return [v[0] * c - v[1] * s, v[0] * s + v[1] * c];
  };
  const mixc = (a, b, t) => a.map((v, i) => Math.round(v + (b[i] - v) * t));
  const css = (c, a = 1) => `rgba(${c[0]},${c[1]},${c[2]},${a})`;
  const hex = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const rng = (seed) => {
    let s = seed | 0 || 1;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  };

  // ---------------------------------------------------------------- poses
  const NEUTRAL = {
    lean: 0,
    neck: 0,
    head: 0,
    bob: 0,
    shN: 4,
    elN: 8,
    shF: -3,
    elF: 8,
    hipN: 2,
    knN: 3,
    hipF: -2,
    knF: 3,
    ankN: 0,
    ankF: 0,
  };
  function walk(ph, stride = 1) {
    const th = 2 * Math.PI * ph,
      s = Math.sin(th),
      c = Math.cos(th),
      s2 = -s,
      c2 = -c;
    return {
      hipN: 24 * s * stride,
      knN: 5 + 52 * Math.max(0, c) ** 1.4 * stride,
      ankN: -10 * Math.max(0, c) * stride,
      hipF: 24 * s2 * stride,
      knF: 5 + 52 * Math.max(0, c2) ** 1.4 * stride,
      ankF: -10 * Math.max(0, c2) * stride,
      shN: -14 * s * stride,
      elN: 16 + 10 * Math.max(0, s),
      shF: 14 * s * stride,
      elF: 16 + 10 * Math.max(0, -s),
      bob: -9 * Math.abs(c) * stride + 4,
      lean: 5 * stride,
    };
  }
  function skel(p) {
    p = Object.assign({}, NEUTRAL, p);
    const J = { p };
    J.hip = [0, -500 + p.bob];
    J.chest = add(J.hip, [Math.sin(rad(p.lean)), -Math.cos(rad(p.lean))], 318);
    const nk = p.lean + p.neck;
    J.neck = add(J.chest, [Math.sin(rad(nk)), -Math.cos(rad(nk))], 44);
    J.hd = nk + p.head;
    J.head = add(J.neck, [Math.sin(rad(J.hd)), -Math.cos(rad(J.hd))], 72);
    const sa = p.lean * 0.6;
    J.shN = add(J.chest, rot([6, 22], p.lean));
    J.shF = add(J.chest, rot([-14, 18], p.lean));
    J.elN = add(J.shN, dir(p.shN + sa), 182);
    J.wrN = add(J.elN, dir(p.shN + sa + p.elN), 168);
    J.elF = add(J.shF, dir(p.shF + sa), 182);
    J.wrF = add(J.elF, dir(p.shF + sa + p.elF), 168);
    J.hpN = add(J.hip, [10, 6]);
    J.hpF = add(J.hip, [-12, 4]);
    J.knN = add(J.hpN, dir(p.hipN), 245);
    J.anN = add(J.knN, dir(p.hipN - p.knN), 240);
    J.knF = add(J.hpF, dir(p.hipF), 245);
    J.anF = add(J.knF, dir(p.hipF - p.knF), 240);
    const hd = (w, e) => {
      const d = [w[0] - e[0], w[1] - e[1]],
        l = Math.hypot(...d);
      return add(w, [d[0] / l, d[1] / l], 48);
    };
    J.gripN = hd(J.wrN, J.elN);
    J.gripF = hd(J.wrF, J.elF);
    return J;
  }

  // ---------------------------------------------------------------- drawing helpers
  function smooth(g, pts) {
    const n = pts.length;
    g.beginPath();
    g.moveTo(...pts[0]);
    for (let i = 0; i < n; i++) {
      const p0 = pts[(i - 1 + n) % n],
        p1 = pts[i],
        p2 = pts[(i + 1) % n],
        p3 = pts[(i + 2) % n];
      g.bezierCurveTo(
        p1[0] + (p2[0] - p0[0]) / 6,
        p1[1] + (p2[1] - p0[1]) / 6,
        p2[0] - (p3[0] - p1[0]) / 6,
        p2[1] - (p3[1] - p1[1]) / 6,
        p2[0],
        p2[1],
      );
    }
    g.closePath();
  }
  const fill = (g, pts, col) => {
    g.fillStyle = typeof col === "string" ? col : css(col);
    smooth(g, pts);
    g.fill();
  };
  function part(g, a, b, shape, col, k = 1) {
    const dx = b[0] - a[0],
      dy = b[1] - a[1],
      l = Math.hypot(dx, dy) || 1,
      n = [dy / l, -dx / l];
    fill(
      g,
      shape.map(([x, y]) => [a[0] + n[0] * x * k + dx * y, a[1] + n[1] * x * k + dy * y]),
      col,
    );
  }
  const line = (g, pts, col, w) => {
    g.strokeStyle = col;
    g.lineWidth = w;
    g.lineCap = "round";
    g.lineJoin = "round";
    g.beginPath();
    g.moveTo(...pts[0]);
    for (let i = 1; i < pts.length; i++) g.lineTo(...pts[i]);
    g.stroke();
  };
  const curve = (g, a, c, b, col, w) => {
    g.strokeStyle = col;
    g.lineWidth = w;
    g.lineCap = "round";
    g.beginPath();
    g.moveTo(...a);
    g.quadraticCurveTo(...c, ...b);
    g.stroke();
  };
  const SH = {
    thigh: [
      [-38, 0],
      [-35, 0.3],
      [-26, 0.75],
      [-22, 1],
      [0, 1.07],
      [23, 1],
      [29, 0.6],
      [37, 0.2],
      [30, -0.06],
      [0, -0.1],
    ],
    shin: [
      [-22, 0],
      [-31, 0.24],
      [-28, 0.45],
      [-15, 0.85],
      [-11, 1],
      [11, 1],
      [13, 0.7],
      [20, 0.2],
      [18, 0],
      [0, -0.06],
    ],
    trouser: [
      [-26, 0],
      [-30, 0.4],
      [-22, 1.02],
      [20, 1.02],
      [24, 0.5],
      [22, 0],
      [0, -0.06],
    ],
    upper: [
      [-19, -0.04],
      [-23, 0.3],
      [-18, 0.8],
      [-15, 1.02],
      [15, 1.02],
      [20, 0.55],
      [21, 0.1],
      [10, -0.08],
    ],
    fore: [
      [-15, -0.02],
      [-17, 0.3],
      [-11, 0.92],
      [-10, 1.02],
      [10, 1.02],
      [15, 0.35],
      [14, -0.02],
    ],
    sleeveU: [
      [-27, -0.06],
      [-30, 0.4],
      [-26, 1.04],
      [25, 1.04],
      [28, 0.5],
      [25, 0],
      [10, -0.12],
    ],
    sleeveF: [
      [-25, -0.04],
      [-26, 0.45],
      [-23, 0.9],
      [-26, 0.96],
      [24, 0.96],
      [23, 0.4],
      [23, -0.04],
    ],
    hand: [
      [-11, 0],
      [-13, 0.45],
      [-9, 0.88],
      [-2, 1.04],
      [7, 0.96],
      [12, 0.62],
      [18, 0.46],
      [22, 0.32],
      [14, 0.2],
      [11, 0],
    ],
  };
  function shoe(g, an, col, ang) {
    g.save();
    g.translate(...an);
    g.rotate(rad(ang));
    fill(
      g,
      [
        [-20, -20],
        [-24, 2],
        [-19, 15],
        [30, 16],
        [66, 15],
        [74, 7],
        [63, -4],
        [30, -10],
        [8, -24],
      ],
      col,
    );
    g.restore();
  }

  // ---------------------------------------------------------------- heads
  function head(g, J, P, ex, hm) {
    const T = (c) => {
      c.save();
      c.translate(...J.head);
      c.rotate(rad(J.hd));
    };
    T(g);
    if (hm) T(hm);
    const sk = P.skin,
      dk = mixc(sk, [12, 6, 4], 0.5);
    part(
      g,
      [-4, 74],
      [4, 14],
      [
        [-30, 0],
        [-28, 1],
        [30, 1],
        [30, 0],
      ],
      sk,
    );
    fill(
      g,
      [
        [-62, -14],
        [-58, -60],
        [-24, -86],
        [20, -84],
        [48, -62],
        [58, -38],
        [58, -26],
        [64, -12],
        [68, 0],
        [78, 14],
        [72, 18],
        [64, 20],
        [65, 28],
        [60, 36],
        [62, 42],
        [57, 48],
        [55, 56],
        [48, 66],
        [30, 72],
        [6, 70],
        [-16, 56],
        [-34, 38],
        [-52, 20],
      ],
      sk,
    );
    const open = ex.eye ?? 1,
      lk = ex.look ?? 0;
    g.fillStyle = css(dk, 0.8);
    g.beginPath();
    g.ellipse(42, -16, 15, 11, 0.1, 0, 7);
    g.fill();
    g.fillStyle = "rgba(214,200,182,0.95)";
    g.beginPath();
    g.ellipse(46, -15, 8.5, Math.max(0.3, 4.2 * open), 0, 0, 7);
    g.fill();
    g.fillStyle = "rgb(18,10,8)";
    g.beginPath();
    g.ellipse(50 - lk * 4, -15, 4.4, Math.max(0.3, 4.2 * open), 0, 0, 7);
    g.fill();
    curve(g, [36, -20], [46, -25 + 4 * (1 - open)], [55, -18], css(mixc(dk, [0, 0, 0], 0.4)), 3.2);
    curve(
      g,
      [30, -33 + (ex.brow || 0)],
      [44, -40 + (ex.brow || 0) * 1.4],
      [58, -30],
      "rgba(22,14,10,0.95)",
      5.5,
    );
    g.fillStyle = css(mixc(sk, [0, 0, 0], 0.2));
    g.beginPath();
    g.ellipse(-16, 0, 12, 19, 0.15, 0, 7);
    g.fill();
    curve(g, [-20, -8], [-10, -2], [-16, 12], css(dk), 3);
    curve(g, [60, 14], [66, 22], [72, 18], css(dk), 3);
    const mo = ex.mouth || 0;
    g.fillStyle = "rgb(34,14,12)";
    g.beginPath();
    g.ellipse(55, 37 + mo * 4, 7, 1.6 + mo * 7, 0.15, 0, 7);
    g.fill();
    if (hm) {
      hm.fillStyle = "rgba(255,255,255,0.35)";
      hm.beginPath();
      hm.ellipse(48, -32, 16, 7, -0.2, 0, 7);
      hm.fill();
      hm.beginPath();
      hm.ellipse(36, 12, 18, 12, -0.3, 0, 7);
      hm.fill();
      hm.beginPath();
      hm.ellipse(64, 2, 10, 14, -0.5, 0, 7);
      hm.fill();
      hm.fillStyle = "rgba(0,0,0,0.35)";
      hm.beginPath();
      hm.ellipse(42, -15, 13, 9, 0, 0, 7);
      hm.fill();
      hm.beginPath();
      hm.ellipse(54, 46, 8, 4, 0, 0, 7);
      hm.fill();
    }
    if (P.hair) {
      g.fillStyle = P.hair;
      smooth(g, [
        [46, -60],
        [30, -88],
        [-6, -102],
        [-46, -90],
        [-70, -56],
        [-70, -14],
        [-56, 22],
        [-42, 26],
        [-36, -6],
        [-30, -24],
        [-8, -48],
        [26, -58],
      ]);
      g.fill();
      const r = rng(11);
      for (let i = 0; i < 80; i++) {
        const a = -0.15 - r() * 3.0,
          rr = 76 + r() * 14;
        g.beginPath();
        g.arc(Math.cos(a) * rr * 0.9 - 8, Math.sin(a) * rr - 10, 5 + r() * 6, 0, 7);
        g.fill();
      }
      if (hm) {
        hm.fillStyle = "rgba(255,255,255,0.12)";
        const r2 = rng(5);
        for (let i = 0; i < 90; i++) {
          const a = -0.2 - r2() * 2.9,
            rr = r2() * 80;
          hm.beginPath();
          hm.arc(Math.cos(a) * rr * 0.9 - 8, Math.sin(a) * rr - 10, 4 + r2() * 4, 0, 7);
          hm.fill();
        }
      }
    }
    if (P.beard) {
      fill(
        g,
        [
          [-28, 30],
          [0, 50],
          [34, 52],
          [58, 60],
          [54, 84],
          [32, 110],
          [4, 116],
          [-20, 92],
          [-34, 58],
        ],
        P.beard,
      );
      fill(
        g,
        [
          [34, 26],
          [54, 28],
          [68, 32],
          [60, 40],
          [40, 40],
        ],
        P.beard,
      );
    }
    if (P.glasses) {
      g.strokeStyle = "rgba(24,20,18,0.98)";
      g.lineWidth = 3.4;
      g.beginPath();
      g.ellipse(48, -15, 15, 16, 0.05, 0, 7);
      g.stroke();
      line(
        g,
        [
          [33, -16],
          [-12, -6],
        ],
        "rgba(24,20,18,0.98)",
        3.2,
      );
      line(
        g,
        [
          [62, -18],
          [69, -15],
        ],
        "rgba(24,20,18,0.98)",
        3.2,
      );
    }
    g.restore();
    if (hm) hm.restore();
  }
  function headFront(g, at, P, ex, hm, k = 1) {
    const T = (c) => {
      c.save();
      c.translate(...at);
      c.rotate(rad(ex.tilt || 0));
      c.scale(k, k);
    };
    T(g);
    if (hm) T(hm);
    const sk = P.skin,
      dk = mixc(sk, [0, 0, 0], 0.7),
      w = P.thin ? 46 : 56;
    part(
      g,
      [0, 90],
      [0, 30],
      [
        [-24, 0],
        [-22, 1],
        [22, 1],
        [24, 0],
      ],
      sk,
      P.thin ? 0.8 : 1,
    );
    fill(
      g,
      [
        [0, -88],
        [w * 0.8, -78],
        [w, -40],
        [w - 2, 4],
        [w - 8, 30],
        [w * 0.55, 62],
        [0, 78],
        [-w * 0.55, 62],
        [-w + 8, 30],
        [-w + 2, 4],
        [-w, -40],
        [-w * 0.8, -78],
      ],
      sk,
    );
    [-1, 1].forEach((s) => {
      g.fillStyle = css(dk, P.hollow ? 1 : 0.55);
      g.beginPath();
      g.ellipse(s * 21, -10, P.hollow ? 15 : 14, P.hollow ? 14 : 9, s * -0.15, 0, 7);
      g.fill();
      if (!P.hollow) {
        g.fillStyle = "rgba(205,196,182,0.9)";
        g.beginPath();
        g.ellipse(s * 21, -10, 8, 4, 0, 0, 7);
        g.fill();
        g.fillStyle = "#120a08";
        g.beginPath();
        g.arc(s * 21, -10, 4.2, 0, 7);
        g.fill();
      }
      if (P.thin) {
        g.fillStyle = css(dk, 0.45);
        g.beginPath();
        g.ellipse(s * 30, 24, 11, 22, s * 0.25, 0, 7);
        g.fill();
      }
      if (hm && !P.hollow) {
        hm.fillStyle = "rgba(0,0,0,0.5)";
        hm.beginPath();
        hm.ellipse(s * 21, -10, 14, 12, 0, 0, 7);
        hm.fill();
      }
      if (hm) {
        hm.fillStyle = "rgba(255,255,255,0.3)";
        hm.beginPath();
        hm.ellipse(s * 30, 8, 12, 8, 0, 0, 7);
        hm.fill();
      }
    });
    g.fillStyle = css(dk, 0.6);
    g.beginPath();
    g.moveTo(-5, 0);
    g.lineTo(0, 24);
    g.lineTo(8, 26);
    g.closePath();
    g.fill();
    if (hm) {
      hm.fillStyle = "rgba(255,255,255,0.35)";
      hm.beginPath();
      hm.ellipse(0, 10, 7, 20, 0, 0, 7);
      hm.fill();
    }
    g.fillStyle = css(dk, 0.95);
    g.beginPath();
    g.ellipse(0, 46, P.hollow ? 12 : 15, P.hollow ? 3 + (ex.mouth || 0) * 12 : 2, 0, 0, 7);
    g.fill();
    if (P.hair) {
      g.fillStyle = P.hair;
      g.beginPath();
      g.ellipse(0, -66, w + 8, 34, 0, Math.PI, 0);
      g.fill();
      const r = rng(3);
      for (let i = 0; i < 40; i++) {
        const a = Math.PI + r() * Math.PI;
        g.beginPath();
        g.arc(Math.cos(a) * (w + 4), -60 + Math.sin(a) * 34, 6 + r() * 4, 0, 7);
        g.fill();
      }
    }
    if (P.glasses) {
      [-1, 1].forEach((s) => {
        g.strokeStyle = "rgba(24,20,18,0.98)";
        g.lineWidth = 3.4;
        g.beginPath();
        g.ellipse(s * 21, -10, 16, 15, 0, 0, 7);
        g.stroke();
      });
      curve(g, [-6, -12], [0, -16], [6, -12], "rgba(24,20,18,0.98)", 3);
    }
    g.restore();
    if (hm) hm.restore();
  }

  // ---------------------------------------------------------------- body and costume (side view)
  function torso(g, J, col) {
    const a = J.p.lean,
      C = (v) => add(J.chest, rot(v, a)),
      H = (v) => add(J.hip, rot(v, a * 0.5));
    fill(
      g,
      [
        C([-20, -40]),
        C([-48, -14]),
        C([-62, 30]),
        C([-58, 120]),
        C([-48, 220]),
        H([-46, -60]),
        H([-56, 0]),
        H([-40, 40]),
        H([40, 40]),
        H([50, 0]),
        H([46, -90]),
        C([54, 200]),
        C([60, 100]),
        C([56, 30]),
        C([40, -12]),
        C([20, -40]),
      ],
      col,
    );
  }
  function coat(g, J, P, swing, hm) {
    const a = J.p.lean,
      C = (v) => add(J.chest, rot(v, a)),
      H = (v) => add(J.hip, rot(v, a * 0.5));
    const kx = Math.max(J.knN[0], J.knF[0]),
      kb = Math.min(J.knN[0], J.knF[0]),
      ky = (J.knN[1] + J.knF[1]) / 2;
    const hemF = [kx + 44 + swing, ky + 74],
      hemB = [kb - 58 + swing * 0.6, ky + 66];
    fill(
      g,
      [
        C([-36, -38]),
        C([-10, -74]),
        C([18, -62]),
        C([32, -32]),
        C([52, 0]),
        C([62, 70]),
        C([54, 200]),
        H([58, -40]),
        H([66, 30]),
        hemF,
        [(hemF[0] + hemB[0]) / 2 + swing * 0.3, ky + 86],
        hemB,
        H([-74, 40]),
        H([-60, -50]),
        C([-56, 200]),
        C([-66, 110]),
        C([-70, 30]),
        C([-62, -8]),
      ],
      P.coat,
    );
    const dk = css(mixc(P.coat, [0, 0, 0], 0.6), 0.9);
    curve(g, C([30, -30]), C([58, 80]), H([50, 30]), dk, 4);
    line(g, [H([50, 30]), hemF], dk, 4);
    line(g, [C([-60, 205]), C([58, 205])], css(mixc(P.coat, [0, 0, 0], 0.5)), 16);
    for (let i = 0; i < 3; i++) {
      const b = C([46, 30 + i * 70]);
      g.fillStyle = css(mixc(P.coat, [0, 0, 0], 0.7));
      g.beginPath();
      g.arc(b[0], b[1], 6, 0, 7);
      g.fill();
    }
    line(g, [H([-10, -20]), H([36, -24])], dk, 5);
    if (hm) {
      [
        [0.15, 14],
        [0.45, -10],
        [0.75, 22],
      ].forEach(([k, dx]) =>
        curve(
          hm,
          H([dx, 40]),
          [J.hip[0] + dx + swing * k, ky - 20],
          [kb + (kx - kb) * k + swing * k, ky + 78],
          "rgba(0,0,0,0.2)",
          16,
        ),
      );
      curve(hm, C([-50, 40]), C([-44, 120]), C([-50, 190]), "rgba(0,0,0,0.18)", 16);
      line(hm, [C([-60, 205]), C([58, 205])], "rgba(255,255,255,0.3)", 12);
    }
  }
  function scarf(g, J, P, sway, hm) {
    const n = J.neck;
    fill(
      g,
      [
        add(n, [-40, 0]),
        add(n, [-20, -14]),
        add(n, [20, -16]),
        add(n, [42, 0]),
        add(n, [40, 26]),
        add(n, [-30, 34]),
      ],
      P.scarf,
    );
    fill(
      g,
      [
        add(n, [18, 20]),
        add(n, [44, 22]),
        add(n, [52 + sway, 150]),
        add(n, [50 + sway, 176]),
        add(n, [26 + sway, 170]),
        add(n, [22, 60]),
      ],
      P.scarf,
    );
    for (let i = 0; i < 5; i++)
      line(
        g,
        [add(n, [26 + sway * 0.8, 170 + (i % 2) * 4]), add(n, [26 + sway * 0.8 + i * 5, 190])],
        css(P.scarf),
        3,
      );
    if (hm) {
      curve(hm, add(n, [-30, 10]), add(n, [0, 0]), add(n, [34, 10]), "rgba(0,0,0,0.4)", 6);
      curve(
        hm,
        add(n, [30, 40]),
        add(n, [40 + sway * 0.5, 100]),
        add(n, [44 + sway, 160]),
        "rgba(0,0,0,0.3)",
        6,
      );
    }
  }
  function shawl(g, J, P, sway, hm) {
    const c = J.chest,
      h = J.hip,
      hd = J.head,
      ky = (J.knN[1] + J.knF[1]) / 2;
    fill(
      g,
      [
        add(hd, [-70, -26]),
        add(hd, [-36, -98]),
        add(hd, [26, -96]),
        add(hd, [56, -56]),
        add(hd, [44, -34]),
        add(hd, [22, 8]),
        add(hd, [24, 60]),
        add(c, [64, 40]),
        add(c, [70, 160]),
        add(h, [66, -40]),
        add(h, [70, 40]),
        [h[0] + 64 + sway, ky + 40],
        [h[0] - 6, ky + 56],
        [h[0] - 80 + sway * 0.5, ky + 28],
        add(h, [-78, -60]),
        add(c, [-74, 40]),
        add(hd, [-76, 44]),
      ],
      P.shawl,
    );
    if (P.border)
      curve(
        g,
        [h[0] - 78 + sway * 0.5, ky + 22],
        [h[0] - 6, ky + 60],
        [h[0] + 62 + sway, ky + 34],
        P.border,
        12,
      );
    if (hm) {
      for (let i = 0; i < 6; i++)
        curve(
          hm,
          add(c, [-50 + i * 20, -10 + i * 4]),
          [c[0] - 40 + i * 22 + sway * 0.3, ky - 140],
          [h[0] - 66 + i * 26 + sway * 0.6, ky + 36],
          "rgba(0,0,0,0.2)",
          16,
        );
      curve(
        hm,
        add(hd, [44, -40]),
        add(hd, [30, 0]),
        add(hd, [24, 50]),
        "rgba(255,255,255,0.35)",
        10,
      );
    }
  }
  function rags(g, J, P, seed, hm) {
    const c = J.chest,
      h = J.hip,
      ky = (J.knN[1] + J.knF[1]) / 2 - 80,
      r = rng(seed);
    const hem = [];
    for (let i = 0; i <= 9; i++)
      hem.push([h[0] + 54 - i * 12, ky + (i % 2 ? 30 + r() * 60 : r() * 18)]);
    fill(
      g,
      [
        add(c, [-46, 6]),
        add(c, [-22, -14]),
        add(c, [24, -12]),
        add(c, [46, 10]),
        add(h, [48, -30]),
        ...hem,
        add(h, [-50, -30]),
      ],
      P.rags,
    );
    if (hm)
      for (let i = 0; i < 4; i++)
        curve(
          hm,
          add(c, [-30 + i * 18, 20]),
          add(h, [-26 + i * 18, -120]),
          [h[0] - 40 + i * 24, ky + 30],
          "rgba(0,0,0,0.4)",
          8,
        );
  }

  // ---------------------------------------------------------------- whole figures
  function paintSide(Lc, hm, P, J, o) {
    const sway = Math.sin((o.t || 0) * 1.7) * 6 + (o.swing || 0),
      tk = P.thin ? 0.62 : 1;
    const leg = (g, hp, kn, an, ang) => {
      if (P.trousers) {
        part(g, hp, kn, SH.trouser, P.legs, 1.05);
        part(g, kn, an, SH.trouser, P.legs, 0.82);
      } else {
        part(g, hp, kn, SH.thigh, P.legs, tk * 1.04);
        part(g, kn, an, SH.shin, P.legs, tk * 1.05);
      }
      shoe(g, an, P.shoes, ang);
    };
    const arm = (g, sh, el, wr) => {
      const col = P.sleeve ? P.coat : P.skin;
      if (P.sleeve) {
        part(g, sh, el, SH.sleeveU, col);
        part(g, el, wr, SH.sleeveF, col);
      } else {
        part(g, sh, el, SH.upper, col, tk);
        part(g, el, wr, SH.fore, col, tk);
      }
      const d = [wr[0] - el[0], wr[1] - el[1]],
        l = Math.hypot(...d);
      part(g, wr, add(wr, [d[0] / l, d[1] / l], 72), SH.hand, P.skin, tk);
    };
    const F = Lc.far,
      B = Lc.body,
      N = Lc.near;
    leg(F, J.hpF, J.knF, J.anF, J.p.ankF);
    if (!P.shawl || P.armOut) arm(F, J.shF, J.elF, J.wrF);

    leg(B, J.hpN, J.knN, J.anN, J.p.ankN);
    torso(B, J, P.coat || P.shawl || P.rags);
    if (P.coat) coat(B, J, P, sway * 0.6, hm);
    if (P.rags) rags(B, J, P, o.seed || 3, hm);
    head(B, J, P, o.ex || {}, hm);
    if (P.scarf) scarf(B, J, P, sway * 0.4, hm);
    if (P.shawl) shawl(B, J, P, sway, hm);
    if (!P.shawl || P.armOut) arm(N, J.shN, J.elN, J.wrN);
    if (P.staff) line(N, [add(J.gripN, [-4, -320]), [J.gripN[0] + 30, 4]], "rgb(70,52,36)", 13);
  }
  function paintFront(Lc, hm, P, o) {
    const t = o.t || 0,
      sw = Math.sin(t * 0.9 + (o.seed || 0)) * 3,
      w = P.thin ? 0.64 : 1,
      r = rng((o.seed || 1) * 31 + 7);
    const hd = [sw * 1.5, -905],
      ch = [sw, -800],
      hp = [sw * 0.4, -500],
      body = P.coat || P.rags || P.shawl;
    const F = Lc.far,
      B = Lc.body;
    [-1, 1].forEach((s) => {
      part(
        F,
        [hp[0] + s * 34 * w, hp[1] - 20],
        [s * 31 * w, -255],
        P.trousers ? SH.trouser : SH.thigh,
        P.legs,
        w * 0.95,
      );
      part(
        F,
        [s * 31 * w, -255],
        [s * 28 * w, -14],
        P.trousers ? SH.trouser : SH.shin,
        P.legs,
        w * (P.trousers ? 0.8 : 1),
      );
      fill(
        F,
        [
          [s * 12 * w, -28],
          [s * 44 * w, -28],
          [s * 52 * w, -4],
          [s * 46 * w, 4],
          [s * 8 * w, 4],
          [s * 6 * w, -12],
        ],
        P.thin ? P.legs : P.shoes,
      );
      const asym = P.thin ? (r() - 0.5) * 30 : 0,
        drop = P.thin ? 50 + r() * 30 : 0;
      const sh = [ch[0] + s * 90 * w, ch[1] + 22 + (P.thin ? 22 : 0)],
        el = [s * 102 * w + sw + asym * 0.4, -585 + drop * 0.4],
        wr = [s * 96 * w + sw + asym, -420 + drop];
      part(F, sh, el, P.sleeve ? SH.sleeveU : SH.upper, P.sleeve ? body : P.skin, w);
      part(F, el, wr, P.sleeve ? SH.sleeveF : SH.fore, P.sleeve ? body : P.skin, w);
      part(F, wr, [wr[0] + s * 4, wr[1] + 74], SH.hand, P.skin, w);
    });
    if (P.rags) {
      const hem = [];
      for (let i = 0; i <= 14; i++)
        hem.push([
          80 * w - i * 11.4 * w + (r() - 0.5) * 8,
          -360 + (i % 2 ? 60 + r() * 120 : r() * 40),
        ]);
      fill(
        B,
        [
          [ch[0] - 84 * w, ch[1] + 22],
          [ch[0] - 30 * w, ch[1] - 18],
          [ch[0] + 30 * w, ch[1] - 18],
          [ch[0] + 84 * w, ch[1] + 22],
          [78 * w, -560],
          ...hem,
          [-78 * w, -560],
        ],
        P.rags,
      );
      if (hm) {
        for (let i = 0; i < 5; i++)
          curve(
            hm,
            [-26 * w, -770 + i * 26],
            [0, -756 + i * 26],
            [26 * w, -770 + i * 26],
            "rgba(255,255,255,0.35)",
            6,
          );
        for (let i = 0; i < 4; i++)
          curve(
            hm,
            [-40 * w + i * 26 * w, -600],
            [-30 * w + i * 22 * w, -470],
            [-50 * w + i * 30 * w, -330],
            "rgba(0,0,0,0.4)",
            8,
          );
      }
    } else {
      fill(
        B,
        [
          [ch[0] - 96, ch[1] + 14],
          [ch[0] - 40, ch[1] - 26],
          [ch[0] + 40, ch[1] - 26],
          [ch[0] + 96, ch[1] + 14],
          [92, -520],
          [104, -240],
          [0, -226],
          [-104, -240],
          [-92, -520],
        ],
        body,
      );
      line(
        B,
        [
          [ch[0] + 4, ch[1] + 4],
          [6, -240],
        ],
        css(mixc(body, [0, 0, 0], 0.55)),
        5,
      );
      if (P.scarf) {
        fill(
          B,
          [
            [ch[0] - 54, ch[1] - 30],
            [ch[0] + 54, ch[1] - 30],
            [ch[0] + 50, ch[1] + 4],
            [ch[0] - 50, ch[1] + 4],
          ],
          P.scarf,
        );
        fill(
          B,
          [
            [ch[0] + 16, ch[1]],
            [ch[0] + 44, ch[1]],
            [ch[0] + 48, ch[1] + 170],
            [ch[0] + 20, ch[1] + 170],
          ],
          P.scarf,
        );
      }
      if (hm) {
        curve(hm, [ch[0] - 60, -700], [ch[0] - 50, -500], [-70, -260], "rgba(0,0,0,0.35)", 10);
        curve(hm, [ch[0] + 60, -700], [ch[0] + 50, -500], [70, -260], "rgba(0,0,0,0.35)", 10);
      }
    }
    headFront(
      B,
      hd,
      P,
      Object.assign({ tilt: P.thin ? (r() - 0.5) * 22 : 0 }, o.ex || {}),
      hm,
      P.thin ? 0.88 : 1,
    );
  }

  // ---------------------------------------------------------------- lighting
  const pool = {};
  function buf(k, w, h) {
    let c = pool[k];
    if (!c) c = pool[k] = document.createElement("canvas");
    if (c.width !== w || c.height !== h) {
      c.width = w;
      c.height = h;
    }
    const g = c.getContext("2d");
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = "source-over";
    g.globalAlpha = 1;
    g.filter = "none";
    g.clearRect(0, 0, w, h);
    return [c, g];
  }
  const LFS = `precision highp float;varying vec2 v;
uniform sampler2D uC,uH;uniform vec2 uTx,uSize;uniform vec3 uLp,uLc,uAmb,uRim,uFogC;uniform float uPow,uRimA,uFog,uBump;uniform vec2 uRimD;
float H(vec2 p){return texture2D(uH,p).r;}
void main(){vec4 c=texture2D(uC,v);if(c.a<.01){gl_FragColor=vec4(0.);return;}
 vec3 base=c.rgb/c.a;
 float hx=H(v+vec2(uTx.x,0.))-H(v-vec2(uTx.x,0.)),hy=H(v+vec2(0.,uTx.y))-H(v-vec2(0.,uTx.y));
 vec3 N=normalize(vec3(-hx*uBump,-hy*uBump,1.));
 vec2 px=vec2(v.x,1.-v.y)*uSize;vec3 P=vec3(px,H(v)*80.);
 vec3 Ld=uLp-P;float d=length(Ld);Ld/=d;Ld.y=-Ld.y;
 float df=max(dot(N,Ld),0.);float at=1./(1.+(d/uPow)*(d/uPow));
 vec3 Hh=normalize(Ld+vec3(0.,0.,1.));float sp=pow(max(dot(N,Hh),0.),24.)*.3;
 vec3 col=base*(uAmb+uLc*df*at*2.2)+uLc*sp*at;
 float rim=pow(clamp(1.-N.z,0.,1.),1.5)*max(dot(normalize(N.xy+1e-5),uRimD),0.);
 col+=uRim*rim*uRimA;
 col=mix(col,uFogC,uFog);
 gl_FragColor=vec4(col*c.a,c.a);}`;
  let LG = null;
  function lighter(w, h) {
    if (!LG) {
      const cv = document.createElement("canvas"),
        gl = cv.getContext("webgl", { premultipliedAlpha: true, preserveDrawingBuffer: true });
      const sh = (t, s) => {
        const o = gl.createShader(t);
        gl.shaderSource(o, s);
        gl.compileShader(o);
        if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) console.log(gl.getShaderInfoLog(o));
        return o;
      };
      const pr = gl.createProgram();
      gl.attachShader(
        pr,
        sh(
          gl.VERTEX_SHADER,
          "attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}",
        ),
      );
      gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, LFS));
      gl.linkProgram(pr);
      gl.useProgram(pr);
      const b = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, b);
      gl.bufferData(
        gl.ARRAY_BUFFER,
        new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]),
        gl.STATIC_DRAW,
      );
      const al = gl.getAttribLocation(pr, "a");
      gl.enableVertexAttribArray(al);
      gl.vertexAttribPointer(al, 2, gl.FLOAT, false, 0, 0);
      const U = {};
      [
        "uC",
        "uH",
        "uTx",
        "uSize",
        "uLp",
        "uLc",
        "uAmb",
        "uRim",
        "uFogC",
        "uPow",
        "uRimA",
        "uFog",
        "uBump",
        "uRimD",
      ].forEach((k) => (U[k] = gl.getUniformLocation(pr, k)));
      const tx = [gl.createTexture(), gl.createTexture()];
      tx.forEach((t) => {
        gl.bindTexture(gl.TEXTURE_2D, t);
        [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach((k) =>
          gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE),
        );
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      });
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true);
      gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true);
      LG = { cv, gl, U, tx };
    }
    if (LG.cv.width !== w || LG.cv.height !== h) {
      LG.cv.width = w;
      LG.cv.height = h;
    }
    return LG;
  }
  // draw figure P onto ctx with its feet at screen point `at`, scale s.
  // L: {x, y (screen px of the key light), z (px in front), col [0..1], power (px), amb [0..1], rim [0..1], rimDir [x,y] (screen, toward the rim light), rimA, fogCol}
  window.drawFigure = function (ctx, P, o, at, s, L) {
    const W = Math.ceil(780 * s) + 60,
      H = Math.ceil(1220 * s) + 60,
      ox = W / 2,
      oy = H - 30 - 40 * s;
    const lay = {},
      cv = {};
    ["far", "body", "near"].forEach((k) => {
      const [c, g] = buf("L" + k, W, H);
      g.translate(ox, oy);
      g.scale(s * (o.flip ? -1 : 1), s);
      lay[k] = g;
      cv[k] = c;
    });
    const [RC, rg] = buf("R", W, H);
    rg.translate(ox, oy);
    rg.scale(s * (o.flip ? -1 : 1), s);
    const J = o.view === "front" ? null : skel(o.pose || {});
    if (o.view === "front") paintFront(lay, rg, P, o);
    else paintSide(lay, rg, P, J, o);
    const [A, a] = buf("A", W, H);
    a.filter = "brightness(0.7)";
    a.drawImage(cv.far, 0, 0);
    a.filter = "none";
    a.drawImage(cv.body, 0, 0);
    a.drawImage(cv.near, 0, 0);
    const [Hc, h] = buf("H", W, H);
    h.fillStyle = "#000";
    h.fillRect(0, 0, W, H);
    const [M, m] = buf("M", W, H);
    const bl = (r, k) => {
      h.globalCompositeOperation = "lighter";
      h.globalAlpha = k;
      h.filter = `blur(${r}px)`;
      h.drawImage(M, 0, 0);
      h.filter = "none";
      h.globalAlpha = 1;
    };
    [
      ["far", 0],
      ["body", 0.1],
      ["near", 0.25],
    ].forEach(([k, lift]) => {
      m.globalCompositeOperation = "source-over";
      m.clearRect(0, 0, W, H);
      m.drawImage(cv[k], 0, 0);
      m.globalCompositeOperation = "source-in";
      m.fillStyle = "#fff";
      m.fillRect(0, 0, W, H);
      if (k !== "far") {
        h.globalCompositeOperation = "destination-out";
        h.drawImage(M, 0, 0);
        h.globalCompositeOperation = "destination-over";
        h.fillStyle = "#000";
        h.fillRect(0, 0, W, H);
      }
      bl(24 * s, 0.4);
      bl(9 * s, 0.3);
      bl(3 * s, 0.15);
      if (lift) {
        h.globalCompositeOperation = "lighter";
        h.globalAlpha = lift;
        h.drawImage(M, 0, 0);
        h.globalAlpha = 1;
      }
    });
    h.globalCompositeOperation = "source-over";
    h.filter = `blur(${2 * s}px)`;
    h.drawImage(RC, 0, 0);
    h.filter = "none";
    const G = lighter(W, H),
      gl = G.gl,
      U = G.U;
    gl.viewport(0, 0, W, H);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    [A, Hc].forEach((c, i) => {
      gl.activeTexture(gl.TEXTURE0 + i);
      gl.bindTexture(gl.TEXTURE_2D, G.tx[i]);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c);
    });
    gl.uniform1i(U.uC, 0);
    gl.uniform1i(U.uH, 1);
    gl.uniform2f(U.uTx, 1.5 / W, 1.5 / H);
    gl.uniform2f(U.uSize, W, H);
    gl.uniform3f(U.uLp, L.x - at[0] + ox, L.y - at[1] + oy, (L.z ?? 300) * s);
    gl.uniform3f(U.uLc, ...L.col);
    gl.uniform3f(U.uAmb, ...L.amb);
    gl.uniform3f(U.uRim, ...(L.rim || [0, 0, 0]));
    gl.uniform3f(U.uFogC, ...(L.fogCol || [0.45, 0.48, 0.52]));
    gl.uniform1f(U.uPow, L.power);
    gl.uniform1f(U.uRimA, L.rimA ?? 1);
    gl.uniform1f(U.uFog, o.fog || 0);
    gl.uniform1f(U.uBump, (L.bump ?? 9) / Math.max(0.5, s));
    const rd = L.rimDir || [0, -1],
      rl = Math.hypot(...rd);
    gl.uniform2f(U.uRimD, rd[0] / rl, -rd[1] / rl);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    ctx.save();
    if (o.shadow !== 0) {
      const sh = ctx.createRadialGradient(at[0], at[1], 0, at[0], at[1], 170 * s);
      sh.addColorStop(0, `rgba(0,0,0,${0.6 * (o.alpha ?? 1)})`);
      sh.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = sh;
      ctx.beginPath();
      ctx.ellipse(at[0], at[1], 180 * s, 32 * s, 0, 0, 7);
      ctx.fill();
    }
    ctx.globalAlpha = o.alpha ?? 1;
    if (o.blur) ctx.filter = `blur(${o.blur}px)`;
    ctx.drawImage(G.cv, at[0] - ox, at[1] - oy);
    ctx.restore();
    // screen-space joints, for props and lights
    const sp = (p) => [at[0] + p[0] * s * (o.flip ? -1 : 1), at[1] + p[1] * s];
    return J
      ? {
          grip: sp(J.gripN),
          gripF: sp(J.gripF),
          head: sp(J.head),
          eye: sp(add(J.head, rot([48, -15], J.hd))),
          J,
        }
      : { head: [at[0], at[1] - 905 * s] };
  };
  window.lanternAt = function (ctx, x, y, s, lit, t, sway = 1) {
    const a = Math.sin(t * 2.3) * 0.07 * sway;
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(a);
    ctx.scale(s, s);
    ctx.strokeStyle = "rgb(26,22,18)";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 18, 18, Math.PI, 0);
    ctx.stroke();
    ctx.fillStyle = "rgb(34,28,22)";
    ctx.fillRect(-19, 18, 38, 9);
    ctx.fillRect(-22, 84, 44, 12);
    const gr0 = ctx.createRadialGradient(0, 56, 2, 0, 56, 30);
    gr0.addColorStop(0, `rgba(255,240,180,${0.3 + 0.7 * lit})`);
    gr0.addColorStop(0.45, `rgba(255,170,70,${0.25 + 0.6 * lit})`);
    gr0.addColorStop(1, `rgba(90,60,40,${0.5 + 0.2 * lit})`);
    ctx.fillStyle = gr0;
    ctx.beginPath();
    ctx.ellipse(0, 56, 22, 30, 0, 0, 7);
    ctx.fill();
    ctx.strokeStyle = "rgba(26,22,18,0.95)";
    ctx.lineWidth = 2.5;
    [-13, 0, 13].forEach((xx) => {
      ctx.beginPath();
      ctx.moveTo(xx, 27);
      ctx.lineTo(xx * 1.25, 84);
      ctx.stroke();
    });
    ctx.restore();
    const fx = x - Math.sin(a) * 56 * s,
      fy = y + Math.cos(a) * 56 * s;
    if (lit > 0) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const gr = ctx.createRadialGradient(fx, fy, 0, fx, fy, 320 * s);
      gr.addColorStop(0, `rgba(255,196,120,${0.55 * lit})`);
      gr.addColorStop(0.25, `rgba(255,140,60,${0.2 * lit})`);
      gr.addColorStop(1, "rgba(0,0,0,0)");
      ctx.fillStyle = gr;
      ctx.fillRect(fx - 320 * s, fy - 320 * s, 640 * s, 640 * s);
      ctx.restore();
    }
    return [fx, fy];
  };
  window.CAST = {
    skel,
    walk,
    dawit: {
      skin: hex("#8a5a3e"),
      hair: "rgb(20,14,12)",
      coat: hex("#55575a"),
      sleeve: true,
      scarf: hex("#cdbf9f"),
      legs: hex("#2e2d30"),
      trousers: true,
      shoes: hex("#1e1916"),
      glasses: true,
    },
    gebre: {
      skin: hex("#7a4c36"),
      shawl: hex("#bdb6a6"),
      beard: "rgb(226,222,214)",
      legs: hex("#6a4632"),
      shoes: hex("#3a2c22"),
      staff: true,
      armOut: true,
      border: "rgba(130,44,32,0.9)",
    },
    boy: {
      skin: hex("#7a4c36"),
      shawl: hex("#cfc7b6"),
      legs: hex("#6a4632"),
      shoes: hex("#6a4632"),
      staff: true,
      armOut: true,
    },
    dead: {
      skin: hex("#6c6e72"),
      rags: hex("#4e4b45"),
      legs: hex("#5e6064"),
      shoes: hex("#4a4b4e"),
      thin: true,
      hollow: true,
    },
    deadDawit: {
      skin: hex("#8c8884"),
      coat: hex("#55575a"),
      sleeve: true,
      scarf: hex("#b8b2a2"),
      legs: hex("#3a3a3c"),
      trousers: true,
      shoes: hex("#2a2826"),
      glasses: true,
      hair: "rgb(30,26,26)",
    },
  };
})();
