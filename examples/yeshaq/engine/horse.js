/* Horse: a jointed skeleton in profile, facing right. Origin on the ground under the girth; 150 units at the withers. */
(() => {
  const { keys, polar, limb, shape, stroke, cloth, dark, mix, css, lerp, RAD, TAU, hx, curve } = K;
  // one leg's cycle, 0 = the hoof lands. fore: forearm, knee flex, pastern. hind: thigh, gaskin, cannon, pastern (absolute angles; + is forward)
  const G = {
    gallop: {
      off: [0.0, 0.13, 0.42, 0.55],
      fore: {
        a: [
          [0, 34],
          [0.12, 2],
          [0.24, -34],
          [0.38, -30],
          [0.54, 14],
          [0.7, 50],
          [0.86, 52],
        ],
        k: [
          [0, 0],
          [0.12, 0],
          [0.24, 6],
          [0.38, 72],
          [0.54, 100],
          [0.7, 62],
          [0.86, 8],
        ],
        f: [
          [0, 22],
          [0.12, 48],
          [0.24, 6],
          [0.38, -45],
          [0.54, -55],
          [0.7, -25],
          [0.86, 8],
        ],
      },
      hind: {
        h: [
          [0, 56],
          [0.12, 30],
          [0.25, -8],
          [0.4, 0],
          [0.58, 44],
          [0.78, 66],
        ],
        g: [
          [0, -10],
          [0.12, -30],
          [0.25, -52],
          [0.4, -72],
          [0.58, -62],
          [0.78, -26],
        ],
        c: [
          [0, 24],
          [0.12, 2],
          [0.25, -34],
          [0.4, -48],
          [0.58, 6],
          [0.78, 38],
        ],
        f: [
          [0, 25],
          [0.12, 46],
          [0.25, -10],
          [0.4, -55],
          [0.58, -45],
          [0.78, 0],
        ],
      },
    },
    walk: {
      off: [0.0, 0.5, 0.25, 0.75],
      fore: {
        a: [
          [0, 22],
          [0.3, 0],
          [0.6, -20],
          [0.72, -10],
          [0.85, 20],
          [0.94, 27],
        ],
        k: [
          [0, 0],
          [0.3, 0],
          [0.6, 4],
          [0.72, 44],
          [0.85, 46],
          [0.94, 10],
        ],
        f: [
          [0, 28],
          [0.3, 40],
          [0.6, 14],
          [0.72, -28],
          [0.85, -20],
          [0.94, 14],
        ],
      },
      hind: {
        h: [
          [0, 40],
          [0.3, 26],
          [0.6, 8],
          [0.75, 24],
          [0.9, 42],
        ],
        g: [
          [0, -20],
          [0.3, -30],
          [0.6, -44],
          [0.75, -52],
          [0.9, -30],
        ],
        c: [
          [0, 16],
          [0.3, 3],
          [0.6, -20],
          [0.75, -14],
          [0.9, 16],
        ],
        f: [
          [0, 30],
          [0.3, 40],
          [0.6, 6],
          [0.75, -28],
          [0.9, 8],
        ],
      },
    },
  };
  const STAND = [
    [25, -28, 3, 36],
    [31, -31, 2, 36],
    [2, 0, 36],
    [-3, 0, 36],
  ];
  const REAR = [
    [52, -30, 8, 30],
    [36, -34, -4, 34],
    [70, 105, -40],
    [42, 118, -45],
  ];
  const legs = (gait, p) => {
    if (gait === "stand") return STAND;
    if (gait === "rear") return REAR;
    const q = G[gait],
      v = (o, k, u) => keys(o[k], u, true);
    return q.off.map((o, i) => {
      const u = p - o;
      return i < 2
        ? [v(q.hind, "h", u), v(q.hind, "g", u), v(q.hind, "c", u), v(q.hind, "f", u)]
        : [v(q.fore, "a", u), v(q.fore, "k", u), v(q.fore, "f", u)];
    });
  };
  const pose = (o) => {
    const { gait = "stand", p = 0, to, k = 0 } = o;
    let L = legs(gait, p);
    if (to && k > 0) {
      const M = legs(to, p);
      L = L.map((l, i) => l.map((v, j) => lerp(v, M[i][j], k)));
    }
    const w = (g) => (gait === g ? 1 - (to ? k : 0) : 0) + (to === g ? k : 0),
      ga = w("gallop"),
      wa = w("walk"),
      re = w("rear");
    const pitch =
      (ga * 5.5 * Math.sin(TAU * (p + 0.02)) + wa * 0.8 * Math.sin(TAU * p * 2) + re * 44) * -1; // degrees, negative lifts the front
    const neck =
      (o.neck ?? 0) +
      ga * (14 + 7 * Math.sin(TAU * (p - 0.12))) +
      wa * 3.5 * Math.sin(TAU * p * 2 + 1) -
      re * 6;
    return { L, pitch, neck, ga, wa, re, fly: ga * 15 * Math.max(0, Math.sin(TAU * (p - 0.7))) };
  };
  const rot = (P, c, d) => {
    const a = d * RAD,
      x = P[0] - c[0],
      y = P[1] - c[1];
    return [c[0] + x * Math.cos(a) - y * Math.sin(a), c[1] + x * Math.sin(a) + y * Math.cos(a)];
  };
  /* geometry first, so riders and dust can ask where things are */
  const solve = (o) => {
    const P = pose(o),
      piv = lerp(0, 1, P.re) ? [lerp(0, -50, P.re), lerp(-116, -112, P.re)] : [0, -116],
      R = (q) => rot(q, piv, P.pitch);
    const leg = (i) => {
      const l = P.L[i],
        far = i % 2,
        dx = far ? 5 : 0;
      if (i < 2) {
        const h = R([-56 + dx, -124]),
          pr = P.pitch * -0.35 * (1 - P.re),
          st = polar(h, l[0] + pr, 34),
          ho = polar(st, l[1] + pr, 43),
          fe = polar(ho, l[2] + pr, 35),
          pa = polar(fe, l[3], 12);
        return [h, st, ho, fe, pa, l[3]];
      }
      const e = R([44 + dx, -101]),
        kn = polar(e, l[0] - P.re * 0, 42),
        fe = polar(kn, l[0] - l[1], 31),
        pa = polar(fe, l[0] * 0.3 - l[1] * 0.7 + l[2], 13);
      return [e, kn, fe, pa, l[0] * 0.3 - l[1] * 0.7 + l[2]];
    };
    const Ls = [0, 1, 2, 3].map(leg),
      low = Math.max(...Ls.map((l) => l[l.length - 2][1])) + 8,
      dy = -low - P.fly;
    const sh = (q) => [q[0], q[1] + dy];
    const LL = Ls.map((l) => [...l.slice(0, -1).map(sh), l[l.length - 1]]),
      RR = (q) => sh(R(q));
    const withers = RR([30, -150]),
      na = (P.neck + P.pitch * 0.55) * RAD,
      up = [Math.sin(38 * RAD + na), -Math.cos(38 * RAD + na)],
      poll = [withers[0] + 8 + up[0] * 72, withers[1] + 10 + up[1] * 72];
    return {
      P,
      dy,
      R: RR,
      legs: LL,
      withers,
      poll,
      saddle: RR([-4, -146]),
      pitch: P.pitch,
      up,
      na,
      hooves: LL.map((l) => l[l.length - 2]),
    };
  };
  const drawLeg = (g, l, i, col, sock) => {
    const hind = i < 2,
      C = i % 2 ? dark(col, 0.5) : hx(col),
      D = dark(C, 0.36),
      n = l.length;
    const j = hind
      ? [
          [l[0], 24, l[1], 15],
          [l[1], 14, l[2], 7.6],
          [l[2], 7.4, l[3], 5.2],
          [l[3], 5.4, l[4], 4.8],
        ]
      : [
          [l[0], 14, l[1], 7.6],
          [l[1], 7.4, l[2], 4.9],
          [l[2], 5.4, l[3], 4.8],
        ];
    j.forEach(([a, ra, b, rb], q) => {
      const c = sock && q >= j.length - 2 ? mix(sock, "#120d1c", i % 2 ? 0.4 : 0) : C;
      limb(g, a, ra, b, rb, q === 0 && hind ? C : c);
      if (q)
        limb(
          g,
          [a[0] - ra * 0.3, a[1]],
          ra * 0.5,
          [b[0] - rb * 0.35, b[1]],
          rb * 0.5,
          dark(c, 0.3),
        );
    });
    const jn = hind ? l[2] : l[1];
    g.fillStyle = css(D);
    g.beginPath();
    g.arc(jn[0] - 2, jn[1] + 1, hind ? 4 : 3.6, 0, TAU);
    g.fill();
    const f = l[n - 2],
      an = l[n - 1] * RAD;
    g.save();
    g.translate(f[0], f[1]);
    g.rotate(-an + 0.6 * 1);
    g.fillStyle = css(i % 2 ? "#0d0a10" : "#1c1518");
    g.beginPath();
    g.moveTo(-5.4, -2);
    g.lineTo(4.6, -3);
    g.lineTo(8.6, 7.6);
    g.lineTo(-7, 7.6);
    g.closePath();
    g.fill();
    g.restore();
  };
  const draw = (g, o) => {
    const S = o.S || solve(o),
      {
        t = 0,
        col = "#5a3524",
        mane = "#1a1012",
        tack = "#b8862f",
        blanket = "#7c1f2a",
        sock,
        speed = 0,
      } = o,
      R = S.R,
      c = hx(col),
      D = dark(col, 0.36),
      Lt = mix(col, "#ffd9a8", 0.2);
    // tail
    const dock = R([-74, -141]);
    for (let i = 0; i < 5; i++)
      cloth(
        g,
        [dock[0] + 3 - i * 1.4, dock[1] - 5 + i * 2.4],
        [dock[0] - 1 - i * 0.6, dock[1] + 4 + i * 1.5],
        88 - Math.abs(i - 1) * 9,
        {
          t: t + i * 0.07,
          blow: 0.22 + speed * (1.7 - i * 0.22),
          amp: 7 + 7 * speed,
          freq: 4 + speed * 5,
          col: i % 2 ? mix(mane, "#5a3a2a", 0.25) : mane,
          flare: 1.25,
          taper: 1,
          folds: 1,
          seed: 2 + i * 0.5,
        },
      );
    drawLeg(g, S.legs[1], 1, col, sock);
    drawLeg(g, S.legs[3], 3, col, sock);
    // neck, behind the shoulder mass
    const pl = S.poll,
      u = S.up,
      nx = [-u[1], u[0]],
      wi = S.withers,
      ch = R([64, -118]);
    const crest = [(wi[0] + pl[0]) / 2 + u[1] * 9, (wi[1] + pl[1]) / 2 - u[0] * 9 - 2],
      thr = [pl[0] + nx[0] * 21 - u[0] * 13, pl[1] + nx[1] * 21 - u[1] * 13],
      th2 = [lerp(ch[0], thr[0], 0.55) - 5, lerp(ch[1], thr[1], 0.55) + 3];
    // body
    const body = [
      [34, -151],
      [8, -142],
      [-22, -143],
      [-50, -151],
      [-72, -141],
      [-83, -118],
      [-72, -92],
      [-44, -88],
      [-8, -81],
      [26, -85],
      [48, -92],
      [66, -106],
      [66, -124],
    ].map(R);
    const nk = [
      R([12, -145]),
      wi,
      crest,
      [pl[0] - u[0] * 1 - nx[0] * 2, pl[1] + 1],
      thr,
      th2,
      ch,
      R([50, -96]),
    ];
    shape(g, nk, c);
    shape(g, body, c);
    // belly shade, back light, muscle planes
    g.save();
    g.beginPath();
    curve(g, body, true, 1);
    curve(g, nk, true, 1);
    g.clip();
    shape(
      g,
      [
        [-90, -112],
        [-60, -104],
        [-20, -100],
        [20, -103],
        [44, -108],
        [80, -92],
        [40, -60],
        [-80, -60],
      ].map(R),
      D,
    );
    shape(
      g,
      [
        [-74, -146],
        [-48, -149],
        [-24, -140],
        [-34, -128],
        [-60, -126],
      ].map(R),
      Lt,
    );
    shape(
      g,
      [
        [14, -140],
        [32, -146],
        [48, -134],
        [52, -112],
        [40, -108],
        [28, -120],
      ].map(R),
      Lt,
    );
    stroke(
      g,
      [
        [30, -140],
        [24, -122],
        [34, -104],
      ].map(R),
      css(D),
      3.2,
    );
    stroke(
      g,
      [
        [-36, -132],
        [-34, -112],
        [-46, -98],
      ].map(R),
      css(D),
      3.4,
    );
    shape(
      g,
      [
        th2,
        thr,
        [thr[0] - nx[0] * 6, thr[1] - nx[1] * 6],
        [th2[0] - nx[0] * 11, th2[1] - nx[1] * 11],
        R([52, -124]),
        ch,
      ],
      D,
    );
    g.restore();
    drawLeg(g, S.legs[0], 0, col, sock);
    drawLeg(g, S.legs[2], 2, col, sock);
    // saddle cloth, girth, breast collar with pendants
    if (blanket) {
      const f = 2.2 * Math.sin(t * 9) * speed;
      shape(
        g,
        [
          [-30, -148, 1],
          [18, -148, 1],
          [17, -118 + f],
          [15, -104 + f, 1],
          [-28 - speed * 5, -103 - f, 1],
          [-31 - speed * 2, -122],
        ].map((q) => [...R(q), q[2]]),
        blanket,
      );
      stroke(
        g,
        [
          [14, -107 + f],
          [-6, -105],
          [-28 - speed * 5, -106 - f],
        ].map(R),
        css(tack),
        3,
      );
      stroke(
        g,
        [
          [8, -146],
          [9, -85],
        ].map(R),
        css(dark(tack, 0.5)),
        3,
      );
    }
    if (tack) {
      const cc = [R([22, -138]), R([50, -118]), R([66, -112])];
      stroke(g, cc, css(tack), 3.4);
      for (let i = 0; i < 5; i++) {
        const q = K.keys(
            [
              [0, 0],
              [1, 1],
            ],
            i / 4,
          ),
          a = lerp(cc[0][0], cc[2][0], q),
          b = lerp(cc[0][1], cc[2][1], q) + 5 * Math.sin(q * 3),
          sw = 2.5 * Math.sin(t * 8 + i) * (0.3 + speed);
        limb(g, [a, b], 1.2, [a - speed * 3 + sw, b + 8], 2.2, tack);
      }
    }
    // head
    const ha = (o.head ?? 0) + (S.na / RAD) * 0.75 - 4;
    g.save();
    g.translate(pl[0] + nx[0] * 3, pl[1] + nx[1] * 3);
    g.rotate(ha * RAD);
    const ear = (dx, C) =>
      shape(
        g,
        [
          [-6 + dx, 0, 1],
          [-5 + dx, -10],
          [1 + dx, -19, 1],
          [4 + dx, -8],
          [3 + dx, 0, 1],
        ],
        C,
      );
    ear(5, D);
    const hd = [
      [-6, -3],
      [6, -4],
      [20, 8],
      [33, 26],
      [43, 42],
      [44, 50],
      [38, 55],
      [31, 53],
      [25, 46],
      [14, 36],
      [2, 28],
      [-8, 16],
    ];
    shape(g, hd, c);
    g.save();
    g.beginPath();
    curve(g, hd, true, 1);
    g.clip();
    shape(
      g,
      [
        [-10, 14],
        [4, 18],
        [16, 30],
        [28, 44],
        [40, 60],
        [10, 60],
        [-14, 30],
      ],
      D,
    );
    shape(
      g,
      [
        [8, -4],
        [20, 6],
        [34, 26],
        [30, 28],
        [16, 12],
      ],
      Lt,
    );
    if (o.blaze)
      shape(
        g,
        [
          [12, -2],
          [24, 8],
          [44, 42],
          [40, 42],
          [20, 14],
        ],
        "#d9cbb8",
      );
    g.restore();
    ear(0, c);
    g.fillStyle = "#0c0709";
    g.beginPath();
    g.ellipse(14.5, 11.5, 3, 2.6, 0.7, 0, TAU);
    g.fill();
    g.fillStyle = "rgba(255,240,220,.9)";
    g.beginPath();
    g.arc(15.4, 10.5, 0.8, 0, TAU);
    g.fill();
    g.fillStyle = "#120a0c";
    g.beginPath();
    g.ellipse(40.5, 46, 2.1, 3, 0.5, 0, TAU);
    g.fill();
    stroke(
      g,
      [
        [41, 53],
        [33, 48],
      ],
      css("#120a0c"),
      1.2,
    );
    if (tack) {
      stroke(
        g,
        [
          [-3, 0],
          [4, 16],
          [20, 38],
          [33, 51],
        ],
        css(tack),
        2.2,
      );
      stroke(
        g,
        [
          [31, 24],
          [16, 36],
        ],
        css(tack),
        2.4,
      );
      limb(g, [6, -4], 2, [4, -12], 3.2, blanket || tack);
    }
    g.restore();
    // mane
    for (let i = 0; i < 9; i++) {
      const k = i / 8,
        x = lerp(wi[0] - 4, pl[0], k) + u[1] * 7 * Math.sin(k * Math.PI),
        y = lerp(wi[1] + 1, pl[1] - 1, k) - u[0] * 7 * Math.sin(k * Math.PI);
      cloth(g, [x + u[0] * 6, y + u[1] * 6], [x - u[0] * 5, y - u[1] * 5], 25, {
        t: t + i * 0.05,
        blow: 0.35 + speed * 1.6,
        amp: 7 + 7 * speed,
        freq: 5 + speed * 6,
        col: mane,
        n: 5,
        flare: 1,
        taper: 1,
        folds: 1,
        seed: i * 0.35,
      });
    }
    if (o.reins)
      stroke(
        g,
        [
          [pl[0] + nx[0] * 3 + 26, pl[1] + 44],
          [lerp(pl[0], o.reins[0], 0.5) + 10, lerp(pl[1], o.reins[1], 0.5) + 36],
          o.reins,
        ],
        css(dark(tack, 0.4)),
        1.8,
      );
    return S;
  };
  window.HORSE = { draw, solve, box: [-190, -275, 175, 14] };
})();
