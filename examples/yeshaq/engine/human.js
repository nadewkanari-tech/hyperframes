/* People in profile, facing right, origin on the ground between the feet, 178 units tall. Joint angles: 0 = hanging down, + = forward. */
(() => {
  const {
    keys,
    polar,
    limb,
    limb2,
    shape,
    stroke,
    cloth,
    dark,
    mix,
    css,
    lerp,
    RAD,
    TAU,
    clamp,
    hx,
    curve,
  } = K;
  const CY = {
    // hip thigh, knee flex, foot (0 = flat)
    walk: {
      th: [
        [0, 27],
        [0.12, 22],
        [0.3, 4],
        [0.5, -18],
        [0.62, -12],
        [0.76, 18],
        [0.9, 31],
      ],
      kn: [
        [0, 3],
        [0.12, 14],
        [0.3, 5],
        [0.5, 8],
        [0.62, 44],
        [0.76, 58],
        [0.9, 16],
      ],
      ft: [
        [0, -20],
        [0.1, 0],
        [0.4, 0],
        [0.55, 32],
        [0.68, 36],
        [0.85, -8],
      ],
    },
    run: {
      th: [
        [0, 34],
        [0.14, 12],
        [0.32, -26],
        [0.46, -22],
        [0.64, 30],
        [0.82, 58],
      ],
      kn: [
        [0, 14],
        [0.14, 34],
        [0.32, 14],
        [0.46, 78],
        [0.64, 108],
        [0.82, 62],
      ],
      ft: [
        [0, -8],
        [0.14, 0],
        [0.32, 40],
        [0.46, 60],
        [0.64, 30],
        [0.82, -6],
      ],
    },
  };
  const solve = (o) => {
    const { gait = "stand", p = 0 } = o;
    let lF,
      lB,
      lean = 0,
      bob = 0,
      aF,
      aB;
    if (CY[gait]) {
      const c = CY[gait],
        v = (q) => [keys(c.th, q, true), keys(c.kn, q, true), keys(c.ft, q, true)];
      lF = v(p);
      lB = v(p + 0.5);
      const sw = Math.sin(TAU * (p + 0.22));
      if (gait === "walk") {
        lean = 3;
        aF = [-20 * sw + 2, 16 - 8 * sw];
        aB = [20 * sw + 2, 16 + 8 * sw];
      } else {
        lean = 15;
        aF = [-46 * sw + 4, 88 - 12 * sw];
        aB = [46 * sw + 4, 88 + 12 * sw];
        bob = 7 * Math.max(0, -Math.cos(TAU * 2 * (p - 0.12)));
      }
    } else if (gait === "ride") {
      lF = [62, 74, -6];
      lB = [58, 70, -6];
      aF = [30, 62];
      aB = [34, 58];
      lean = 4;
    } else if (gait === "kneel") {
      lF = [84, 96, 0];
      lB = [2, 92, 62];
      aF = [34, 60];
      aB = [20, 70];
      lean = 10;
    } else if (gait === "sit") {
      lF = [86, 88, 0];
      lB = [80, 84, 0];
      aF = [30, 66];
      aB = [28, 60];
    } else {
      lF = [5, 3, 0];
      lB = [-6, 2, 0];
      aF = [3, 12];
      aB = [-4, 12];
    }
    if (o.legF) lF = o.legF;
    if (o.legB) lB = o.legB;
    if (o.armF) aF = o.armF;
    if (o.armB) aB = o.armB;
    lean += o.lean || 0;
    const leg = (l, dx) => {
      const h = [dx, 0],
        k = polar(h, l[0], 45),
        a = polar(k, l[0] - l[1], 41);
      return { h, k, a, ft: l[2] };
    };
    let F = leg(lF, 1),
      B = leg(lB, -1);
    const sole = (l) =>
      Math.max(
        l.a[1] + 6,
        l.a[1] + 6 + Math.sin(l.ft * RAD) * 14,
        l.a[1] + 6 - Math.sin(l.ft * RAD) * 6,
      );
    const hy = o.hipY !== undefined ? o.hipY : -Math.max(sole(F), sole(B)) - bob,
      sh = (q) => [q[0], q[1] + hy];
    for (const l of [F, B]) {
      l.h = sh(l.h);
      l.k = sh(l.k);
      l.a = sh(l.a);
    }
    const br = (o.breath ?? 0) * 0.8,
      chest = polar([0, hy], 180 - lean * 0.8, 28),
      neck = polar(chest, 180 - lean * 1.15, 25 + br);
    const shF = [neck[0] - 1 + (o.twist || 0), neck[1] + 7],
      shB = [neck[0] + 3 - (o.twist || 0), neck[1] + 7];
    const arm = (s, a) => {
      const w = lean * 0.4,
        e = polar(s, a[0] + w, 30),
        h = polar(e, a[0] + a[1] + w, 27);
      return { s, e, h, an: a[0] + a[1] + w };
    };
    const hd = polar(neck, 180 - lean * 0.9 - (o.headLean ?? 6), 9);
    return {
      hip: [0, hy],
      chest,
      neck,
      head: hd,
      F,
      B,
      aF: arm(shF, aF),
      aB: arm(shB, aB),
      lean,
      gait,
    };
  };

  // ---- the head: 100 units chin to crown, origin at the top of the neck; readable at 25 px and at 1500 px
  const head = (g, o) => {
    const {
        skin = "#6b4028",
        hair = "#17100f",
        beard = 0,
        grey = 0,
        brow = 0,
        blink = 0,
        gaze = 0,
        mouth = 0,
        t = 0,
        det = 0,
        age = 0,
      } = o,
      S = hx(skin),
      D = dark(skin, 0.4),
      L = mix(skin, "#ffc890", 0.24),
      HR = mix(hair, "#b9b3ad", grey),
      HD = mix(HR, "#000000", 0.35);
    const jaw = mouth * 5;
    const face = [
      [-26, 14, 1],
      [-30, -20],
      [-40, -58],
      [-18, -92],
      [12, -98],
      [33, -84],
      [38.5, -67],
      [40, -60],
      [37, -53],
      [41, -45],
      [47.5, -36.5],
      [46.5, -31.5],
      [39.5, -29.5],
      [43.5, -24.5],
      [42.5, -20.5],
      [38, -19.2 + jaw * 0.2],
      [42.5, -16 + jaw * 0.8],
      [40.5, -10.5 + jaw],
      [36.5, -7.5 + jaw],
      [38.5, -1 + jaw],
      [32, 6 + jaw],
      [16, 6 + jaw * 0.7],
      [4, 4],
      [6, 16, 1],
    ];
    if (o.hairBack) o.hairBack(g);
    shape(g, face, S);
    g.save();
    g.beginPath();
    curve(g, face, true, 1);
    g.clip();
    shape(
      g,
      [
        [-60, -100],
        [-14, -96],
        [-6, -60],
        [2, -30],
        [18, -8],
        [34, 2],
        [40, 20],
        [-60, 30],
      ],
      D,
    ); // side plane
    shape(
      g,
      [
        [16, -46],
        [30, -44],
        [27, -32],
        [16, -18],
        [6, -30],
      ],
      mix(S, L, 0.8),
    ); // cheek
    shape(
      g,
      [
        [14, -90],
        [30, -84],
        [36, -68],
        [26, -66],
        [16, -74],
      ],
      L,
    ); // forehead
    shape(
      g,
      [
        [35, -54],
        [40, -46],
        [46, -38],
        [40, -38],
        [34, -48],
      ],
      L,
    ); // nose bridge
    shape(
      g,
      [
        [12, -57],
        [22, -61],
        [36, -59],
        [35, -52],
        [24, -47],
        [13, -49],
      ],
      mix(S, D, 0.75),
    ); // eye socket
    if (det || age) {
      stroke(
        g,
        [
          [33, -34],
          [29, -26],
          [30, -17],
        ],
        css(D, 0.8),
        1.4,
      );
      if (age) {
        stroke(
          g,
          [
            [18, -80],
            [28, -79],
            [34, -76],
          ],
          css(D, 0.7),
          1.1,
        );
        stroke(
          g,
          [
            [17, -73],
            [27, -73],
            [35, -70],
          ],
          css(D, 0.7),
          1.1,
        );
        stroke(
          g,
          [
            [9, -54],
            [4, -57],
          ],
          css(D, 0.8),
          1,
        );
        stroke(
          g,
          [
            [9, -51],
            [4, -50],
          ],
          css(D, 0.8),
          1,
        );
        stroke(
          g,
          [
            [15, -44],
            [22, -42],
            [28, -44],
          ],
          css(D, 0.7),
          1.1,
        );
      }
    }
    g.restore();
    // mouth and nostril
    stroke(
      g,
      [
        [31, -20.5 + mouth],
        [36, -19.4],
        [41.5, -20.2],
      ],
      css("#2a120e"),
      1.6 + mouth * 2.4,
    );
    shape(
      g,
      [
        [34, -16.5 + jaw * 0.6],
        [38, -16.5 + jaw * 0.8],
        [42, -15.6 + jaw * 0.8],
        [40, -11.5 + jaw],
        [35, -12.5 + jaw],
      ],
      mix(S, "#8c3b32", 0.35),
    );
    shape(
      g,
      [
        [34, -21.5],
        [38, -25],
        [43, -24],
        [42, -21],
      ],
      mix(D, "#6c2a26", 0.3),
    );
    g.fillStyle = css(mix(D, "#000000", 0.45));
    g.beginPath();
    g.ellipse(40.5, -32.4, 2.7, 1.5, -0.25, 0, TAU);
    g.fill();
    // eye
    const op = clamp(1 - blink),
      ey = -53.5,
      eh = 4.7 * op;
    if (op > 0.12) {
      g.save();
      g.beginPath();
      g.moveTo(19, ey + 0.8);
      g.quadraticCurveTo(25, ey - eh * 1.35, 34.6, ey - eh * 0.45);
      g.quadraticCurveTo(35.8, ey + eh * 0.2, 33.6, ey + eh * 0.62);
      g.quadraticCurveTo(25, ey + eh * 0.95, 19, ey + 0.8);
      g.closePath();
      g.clip();
      g.fillStyle = "#e9ddcc";
      g.fillRect(15, -66, 26, 24);
      g.fillStyle = "rgba(40,16,20,.35)";
      g.fillRect(15, -66, 26, 10 - 2 * op);
      g.fillStyle = "#2c1509";
      g.beginPath();
      g.ellipse(30.4 + gaze * 2.6, ey - 0.3, 3.3, 4.2, 0, 0, TAU);
      g.fill();
      g.fillStyle = "#080405";
      g.beginPath();
      g.ellipse(31 + gaze * 2.6, ey - 0.3, 1.6, 2.2, 0, 0, TAU);
      g.fill();
      g.fillStyle = "rgba(255,244,225,.95)";
      g.beginPath();
      g.arc(31.8 + gaze * 2.4, ey - 1.8, 0.95, 0, TAU);
      g.fill();
      g.restore();
    }
    stroke(
      g,
      [
        [17.5, ey + 1.2],
        [24, ey - eh * 1.0 + 0.2],
        [35, ey - eh * 0.5],
      ],
      css("#0f0808"),
      1.9,
    );
    if (det) {
      stroke(
        g,
        [
          [18, ey - 4],
          [25, ey - 6.6],
          [34, ey - 5],
        ],
        css(D),
        1.2,
      );
      stroke(
        g,
        [
          [21, ey + 2.6],
          [27, ey + eh * 0.95 + 0.6],
          [33.5, ey + eh * 0.7],
        ],
        css(mix(D, "#000", 0.2).map ? D : D),
        0.9,
      );
    }
    const by = -63.5;
    shape(
      g,
      [
        [14, by + 2 - brow * 1.5],
        [22, by - 3.2 - brow],
        [33, by - 1.2 + brow * 3],
        [39.5, by + 2.8 + brow * 4],
        [38.5, by + 5 + brow * 4],
        [30, by + 2 + brow * 3],
        [22, by + 0.2 - brow],
        [15, by + 4 - brow],
      ],
      HD,
    );
    // beard along the jaw, chin and lip
    if (beard) {
      const b = beard,
        bd = [
          [-9, -46, 1],
          [-3, -44],
          [2, -28],
          [14, -15],
          [27, -13 + jaw * 0.6],
          [31, -8 + jaw],
          [36, -8 + jaw],
          [41, -3 + jaw + 2 * b],
          [39 + 1 * b, 6 + jaw + 9 * b],
          [29, 10 + jaw + 13 * b],
          [15, 9 + jaw + 7 * b],
          [1, 2 + 2 * b],
          [-9, -16],
        ];
      shape(g, bd, HR);
      g.save();
      g.beginPath();
      curve(g, bd, true, 1);
      g.clip();
      shape(
        g,
        [
          [-14, -40],
          [-4, -36],
          [4, -10],
          [18, 2],
          [30, 8],
          [24, 30],
          [-20, 20],
        ],
        HD,
      );
      if (det)
        for (let i = 0; i < 46; i++) {
          const x = -8 + K.rnd(i, 3) * 48,
            y = -30 + K.rnd(i, 4) * 44;
          stroke(
            g,
            [
              [x, y],
              [x + 1.5, y + 3],
              [x + 0.5, y + 6],
            ],
            css(i % 3 ? mix(HR, "#ffffff", 0.14) : HD, 0.8),
            0.9,
          );
        }
      g.restore();
      stroke(
        g,
        [
          [29, -21.5],
          [33, -27],
          [38.5, -28.4],
          [42.5, -26.6],
        ],
        css(HR),
        3.1,
      );
      stroke(
        g,
        [
          [29, -21.5],
          [29, -14],
          [31, -8 + jaw],
        ],
        css(HR),
        2.6,
      );
    }
    // ear
    if (!o.noEar) {
      shape(
        g,
        [
          [-9, -58],
          [-2, -61],
          [2, -54],
          [-1, -44],
          [-5, -37],
          [-9, -42],
        ],
        mix(S, D, 0.35),
      );
      stroke(
        g,
        [
          [-6, -55],
          [-2, -56],
          [-2, -49],
          [-5, -45],
        ],
        css(D),
        1.5,
      );
    }
    if (o.hairFn) o.hairFn(g, HR, HD);
    else if (o.hat !== "none") hairs.crop(g, HR, HD, det);
    if (o.hatFn) o.hatFn(g, t);
  };
  const hairs = {
    crop: (g, H, D, det) => {
      const p = [
        [34, -82],
        [36, -92],
        [22, -105],
        [0, -108],
        [-24, -104],
        [-44, -86],
        [-50, -62],
        [-44, -38],
        [-32, -28],
        [-22, -34],
        [-14, -44],
        [-12, -62],
        [-2, -70],
        [10, -76],
        [22, -84],
      ];
      shape(g, p, H);
      g.save();
      g.beginPath();
      curve(g, p, true, 1);
      g.clip();
      shape(
        g,
        [
          [-60, -70],
          [-34, -66],
          [-22, -40],
          [-14, -20],
          [-60, -10],
        ],
        D,
      );
      for (let i = 0; i < (det ? 150 : 26); i++) {
        const x = -52 + K.rnd(i, 1) * 90,
          y = -108 + K.rnd(i, 2) * 80;
        g.fillStyle = css(i % 2 ? mix(H, "#ffffff", 0.12) : D, 0.7);
        g.beginPath();
        g.arc(x, y, det ? 1.6 : 3, 0, TAU);
        g.fill();
      }
      g.restore();
    },
    // long braids swept back from the brow, an old highland warrior's hair
    braids: (t, sp) => (g, H, D) => {
      for (let i = 0; i < 5; i++)
        cloth(g, [-30 - i * 2.4, -44 + i * 2], [-22 - i * 2.4, -38 + i * 2], 40, {
          t: t + i * 0.09,
          blow: 0.12 + sp,
          amp: 5 + 6 * sp,
          freq: 3 + 4 * sp,
          col: i % 2 ? D : H,
          n: 6,
          flare: 1,
          taper: 1,
          folds: 2,
          seed: i,
        });
      const p = [
        [36, -82],
        [34, -93],
        [18, -105],
        [-6, -108],
        [-30, -100],
        [-46, -80],
        [-47, -54],
        [-38, -34],
        [-24, -30],
        [-14, -42],
        [-12, -60],
        [0, -68],
        [16, -76],
      ];
      shape(g, p, H);
      g.save();
      g.beginPath();
      curve(g, p, true, 1);
      g.clip();
      for (let i = 0; i < 8; i++)
        stroke(
          g,
          [
            [34 - i * 5, -78 - i * 1.2 + i * i * 0.5],
            [6 - i * 6, -92 + i * 6],
            [-40, -78 + i * 9],
          ],
          css(D),
          2.4,
        );
      g.restore();
    },
  };
  const hats = {
    band: (c, gem) => (g) => {
      shape(
        g,
        [
          [37, -83, 1],
          [37.5, -74, 1],
          [12, -71],
          [-18, -66],
          [-47, -58, 1],
          [-49, -67, 1],
          [-20, -76],
          [12, -81],
        ],
        c,
      );
      if (gem) {
        g.fillStyle = css(gem);
        for (const [x, y] of [
          [29, -78],
          [8, -76],
          [-14, -71.5],
          [-34, -66.5],
        ]) {
          g.beginPath();
          g.arc(x, y, 2.4, 0, TAU);
          g.fill();
        }
      }
    },
    turban: (c) => (g) => {
      shape(
        g,
        [
          [40, -72],
          [44, -88],
          [28, -108],
          [0, -118],
          [-32, -110],
          [-54, -86],
          [-50, -62],
          [-30, -58],
          [0, -66],
          [24, -72],
        ],
        c,
      );
      for (let i = 0; i < 4; i++)
        stroke(
          g,
          [
            [42 - i * 3, -78 - i * 8],
            [6 - i * 4, -78 - i * 10],
            [-50 + i * 6, -66 - i * 12],
          ],
          css(dark(c, 0.35)),
          2.6,
        );
    },
    morion: () => (g) => {
      shape(
        g,
        [
          [56, -84, 1],
          [34, -74],
          [0, -70],
          [-34, -66],
          [-62, -78, 1],
          [-40, -84],
          [-30, -108],
          [0, -120],
          [26, -110],
          [36, -88],
        ],
        "#8d97a3",
      );
      shape(
        g,
        [
          [30, -108],
          [0, -134],
          [-34, -108],
          [0, -120],
        ],
        "#6d7682",
      );
      stroke(
        g,
        [
          [34, -86],
          [0, -82],
          [-34, -80],
        ],
        "#c9a24a",
        3,
      );
    },
    bork: () => (g) => {
      shape(
        g,
        [
          [37, -78, 1],
          [34, -140],
          [22, -156],
          [-6, -156],
          [-30, -140],
          [-62, -104],
          [-66, -40, 1],
          [-48, -38, 1],
          [-42, -70, 1],
        ],
        "#e8e0d0",
      );
      shape(
        g,
        [
          [37, -78, 1],
          [36, -92, 1],
          [-40, -82, 1],
          [-42, -68, 1],
        ],
        "#b8862f",
      );
      stroke(
        g,
        [
          [-30, -138],
          [-46, -96],
          [-52, -44],
        ],
        css("#a79d8c"),
        3,
      );
    },
    crown: () => (g) => {
      shape(
        g,
        [
          [37, -74, 1],
          [40, -104, 1],
          [30, -100],
          [22, -128, 1],
          [8, -106],
          [0, -146, 1],
          [-8, -106],
          [-24, -126, 1],
          [-32, -98],
          [-46, -100, 1],
          [-46, -62, 1],
          [0, -72],
        ],
        "#d9a63a",
      );
      shape(
        g,
        [
          [37, -74, 1],
          [38, -82, 1],
          [0, -80],
          [-46, -71, 1],
          [-46, -62, 1],
          [0, -71],
        ],
        "#8b1f2b",
      );
      g.fillStyle = "#f6e2a4";
      for (const [x, y] of [
        [22, -130],
        [0, -148],
        [-24, -128],
      ]) {
        g.beginPath();
        g.arc(x, y, 4, 0, TAU);
        g.fill();
      }
      limb(g, [0, -148], 1.6, [0, -168], 1.6, "#d9a63a");
      limb(g, [-7, -160], 1.6, [7, -160], 1.6, "#d9a63a");
    },
    pasha: () => (g) => {
      shape(
        g,
        [
          [42, -76],
          [50, -96],
          [36, -122],
          [4, -134],
          [-32, -126],
          [-58, -98],
          [-54, -66],
          [-30, -60],
          [4, -68],
        ],
        "#ece6da",
      );
      for (let i = 0; i < 5; i++)
        stroke(
          g,
          [
            [46 - i * 3, -80 - i * 9],
            [6 - i * 3, -84 - i * 9],
            [-54 + i * 6, -68 - i * 12],
          ],
          css("#b5aa98"),
          2.4,
        );
      shape(
        g,
        [
          [12, -126],
          [6, -152],
          [-12, -152],
          [-18, -128],
        ],
        "#8b1f2b",
      );
      g.fillStyle = "#3aa07a";
      g.beginPath();
      g.arc(40, -98, 4.5, 0, TAU);
      g.fill();
    },
  };

  // ---- props in the hand; h = hand point
  const spear = (g, h, an, len = 210, col = "#6b4a2c", back = 0.45) => {
    const u = [Math.sin(an * RAD), -Math.cos(an * RAD)],
      a = [h[0] - u[0] * len * back, h[1] - u[1] * len * back],
      b = [h[0] + u[0] * len * (1 - back), h[1] + u[1] * len * (1 - back)];
    limb(g, a, 1.4, b, 1.4, col);
    g.save();
    g.translate(...b);
    g.rotate(an * RAD);
    shape(
      g,
      [
        [-1.5, 4, 1],
        [-4.2, -8],
        [0, -28, 1],
        [4.2, -8],
        [1.5, 4, 1],
      ],
      "#d3d8de",
    );
    shape(
      g,
      [
        [0, 3, 1],
        [4, -8],
        [0, -28, 1],
      ],
      "#87909c",
    );
    g.restore();
    return b;
  };
  const sword = (g, h, an) => {
    g.save();
    g.translate(...h);
    g.rotate(an * RAD);
    limb(g, [0, 5], 1.9, [0, -4], 1.9, "#3a2416");
    limb(g, [-5, -4], 1.4, [5, -4], 1.4, "#c9a24a");
    shape(
      g,
      [
        [-1.8, -4, 1],
        [-1, -36],
        [6, -64],
        [20, -86, 1],
        [11, -62],
        [4, -36],
        [2.4, -4, 1],
      ],
      "#dfe5ea",
    );
    shape(
      g,
      [
        [0.8, -4, 1],
        [2, -36],
        [9, -62],
        [20, -86, 1],
        [11, -62],
        [4, -36],
        [2.4, -4, 1],
      ],
      "#8b95a2",
    );
    g.restore();
  };
  const shield = (g, h, r = 24, col = "#4a2a1c", sq = 0.62) => {
    g.save();
    g.translate(...h);
    g.scale(sq, 1);
    g.fillStyle = css(dark(col, 0.4));
    g.beginPath();
    g.arc(-4, 0, r, 0, TAU);
    g.fill();
    g.fillStyle = css(col);
    g.beginPath();
    g.arc(0, 0, r, 0, TAU);
    g.fill();
    g.strokeStyle = "#b8862f";
    g.lineWidth = 1.8;
    for (const k of [0.92, 0.62]) {
      g.beginPath();
      g.arc(0, 0, r * k, 0, TAU);
      g.stroke();
    }
    g.fillStyle = "#c9a24a";
    g.beginPath();
    g.arc(0, 0, r * 0.24, 0, TAU);
    g.fill();
    for (let i = 0; i < 8; i++) {
      g.beginPath();
      g.arc(Math.cos((i * TAU) / 8) * r * 0.77, Math.sin((i * TAU) / 8) * r * 0.77, 1.7, 0, TAU);
      g.fill();
    }
    g.restore();
  };
  const musket = (g, h, an) => {
    g.save();
    g.translate(...h);
    g.rotate((an - 90) * RAD);
    shape(
      g,
      [
        [-40, 3, 1],
        [-40, 13, 1],
        [-18, 6],
        [16, 4, 1],
        [66, 2.5, 1],
        [66, -1, 1],
        [-14, -2.5, 1],
      ],
      "#5b3a22",
    );
    limb(g, [-12, -2.4], 1.9, [84, -2.4], 1.5, "#525a66");
    limb(g, [-10, -4], 1.3, [-15, -10], 1, "#525a66");
    g.restore();
    const a = (an - 90) * RAD;
    return [h[0] + Math.cos(a) * 86, h[1] + Math.sin(a) * 86];
  };
  const flag = (g, h, an, col, t, blow = 1.2, em, len = 230) => {
    const b = spear(g, h, an, len, "#5a4028", 0.35),
      u = [Math.sin(an * RAD), -Math.cos(an * RAD)],
      q = (k) => [b[0] - u[0] * k, b[1] - u[1] * k];
    const E = cloth(g, q(6), q(54), 92, {
      t,
      blow: blow * 3.2,
      amp: 9,
      freq: 6,
      col,
      flare: 1.02,
      folds: 2,
      n: 10,
    });
    if (em) {
      const m = [4, 5].map((i) => [(E.a[i][0] + E.b[i][0]) / 2, (E.a[i][1] + E.b[i][1]) / 2]),
        c = [(m[0][0] + m[1][0]) / 2, (m[0][1] + m[1][1]) / 2];
      if (em === "cross") {
        limb(g, [c[0], c[1] - 14], 2.6, [c[0], c[1] + 14], 2.6, "#e6c15a");
        limb(g, [c[0] - 11, c[1]], 2.6, [c[0] + 11, c[1]], 2.6, "#e6c15a");
      } else {
        g.fillStyle = "#f0e6d2";
        g.beginPath();
        g.arc(c[0], c[1], 13, 0.6, TAU - 0.6);
        g.arc(c[0] + 6, c[1], 10, TAU - 0.95, 0.95, true);
        g.fill();
      }
    }
  };

  const hand = (g, h, an, skin, r = 4.2) => {
    const e = polar(h, an, 6);
    limb2(g, h, r * 0.9, e, r, skin);
  };
  /* o: rig pose + costume. costume: skin, tunic, trim, sash, skirt (hem as a fraction of the leg), cloak, cloakTrim, legs, sleeve, armor, head:{}, prop:{F,B} */
  const draw = (g, o) => {
    const P = o.S || solve(o),
      {
        t = 0,
        skin = "#6b4028",
        tunic = "#e4d8c0",
        trim,
        sash,
        skirt = 0.62,
        cloak,
        legs,
        wind = 0.25,
        shoes = "#2b1a12",
      } = o,
      C = hx(tunic),
      D = dark(tunic, 0.32),
      { hip, chest, neck, F, B } = P;
    const legd = (l, far) => {
      const c = far ? dark(legs || skin, 0.42) : legs || skin;
      limb2(g, l.h, 9.5, l.k, 6.4, c);
      limb2(g, l.k, 6.4, l.a, 3.8, c);
      const ft = l.ft * RAD,
        d = [Math.cos(ft), Math.sin(ft)],
        n = [Math.sin(ft), -Math.cos(ft)],
        a = l.a,
        q = (x, y) => [a[0] + d[0] * x + n[0] * -y, a[1] + d[1] * x + n[1] * -y];
      shape(
        g,
        [
          [...q(-5.5, 0), 0],
          [...q(-6, 6), 1],
          [...q(16, 6), 1],
          [...q(15, 2.4), 0],
          [...q(4, -3), 0],
        ],
        far ? dark(shoes, 0.5) : shoes,
      );
    };
    const armd = (a, far) => {
      const sl = o.sleeve ?? tunic,
        c = far ? dark(sl, 0.42) : sl,
        sk = far ? dark(skin, 0.42) : skin;
      if (o.short) {
        limb2(g, a.s, 7.6, a.e, 5.2, sk);
        limb2(
          g,
          a.s,
          8.6,
          polar(a.s, Math.atan2(a.e[0] - a.s[0], a.e[1] - a.s[1]) / RAD, 15),
          8,
          c,
        );
        limb2(g, a.e, 5.2, a.h, 3.6, sk);
      } else {
        limb2(g, a.s, 8.4, a.e, 6.6, c);
        limb2(g, a.e, 6.6, a.h, 5, c);
        if (trim) limb(g, polar(a.h, a.an, -2), 5.2, a.h, 5, far ? dark(trim, 0.4) : trim);
      }
      hand(g, a.h, a.an, sk);
    };
    const prop = (f, a) => f && f(g, a.h, a.an, t, P);
    const cl =
      cloak &&
      ((b) =>
        cloth(
          g,
          [neck[0] - 9, neck[1] + 1],
          [neck[0] + 4 + (b || 0), neck[1] + 6],
          o.cloakLen ?? 112,
          {
            t,
            blow: wind,
            amp: 5 + 10 * Math.min(1, wind),
            freq: 2.6 + 4 * Math.min(1, wind),
            col: cloak,
            trim: o.cloakTrim,
            flare: o.flare ?? 2.1,
            folds: 4,
            seed: o.seed || 0,
          },
        ));
    if (o.prop && o.prop.B && o.behindB) prop(o.prop.B, P.aB);
    armd(P.aB, true);
    if (o.prop && o.prop.B && !o.behindB) prop(o.prop.B, P.aB);
    if (cl) cl();
    legd(B, true);
    legd(F, false);
    // skirt of the tunic, wrapped round both legs
    if (skirt > 0) {
      const at = (l) =>
          skirt <= 0.5
            ? [lerp(l.h[0], l.k[0], skirt * 2), lerp(l.h[1], l.k[1], skirt * 2)]
            : [lerp(l.k[0], l.a[0], skirt * 2 - 1), lerp(l.k[1], l.a[1], skirt * 2 - 1)],
        a = at(F),
        b = at(B),
        fr = a[0] > b[0] ? a : b,
        bk = a[0] > b[0] ? b : a,
        kx = Math.max(F.k[0], B.k[0], hip[0]),
        kn = Math.min(F.k[0], B.k[0]),
        wv = 2.5 * Math.sin(t * 5) * (0.4 + wind),
        bw = wind * 14,
        ky = (F.k[1] + B.k[1]) / 2;
      const hemF = [Math.max(fr[0] + 9, hip[0] + 11) - bw * 0.3, fr[1] + 2 + wv],
        hemB = [Math.min(bk[0] - 10, hip[0] - 13) - bw, bk[1] + 1 - wv],
        mid = [(hemF[0] + hemB[0]) / 2, Math.max(hemF[1], hemB[1]) + 3];
      const pts = [
        [hip[0] + 10, hip[1] - 14],
        [Math.max(kx + 8, hip[0] + 11), lerp(hip[1], ky, 0.9)],
        [...hemF, 1],
        mid,
        [...hemB, 1],
        [Math.min(kn - 8, hip[0] - 12) - bw * 0.5, lerp(hip[1], ky, 0.85)],
        [hip[0] - 11, hip[1] - 14],
      ];
      if (o.ride || P.gait === "ride" || P.gait === "sit") {
        pts[2] = [F.k[0] + 5, F.k[1] + 14, 1];
        pts[3] = [F.k[0] - 14, F.k[1] + 13];
        pts[4] = [hip[0] - 16 - bw, hip[1] + 14, 1];
        pts[5] = [hip[0] - 15, hip[1] + 2];
        pts[1] = [F.k[0] + 7, F.k[1] - 4];
      }
      shape(g, pts, C);
      g.save();
      g.beginPath();
      curve(g, pts, true, 1);
      g.clip();
      const hm = pts[2],
        hb = pts[4];
      for (let i = 0; i < 4; i++) {
        const k = i / 4 + 0.08 + 0.03 * Math.sin(t * 5 + i);
        shape(
          g,
          [
            [hip[0] - 6 + i * 3, hip[1] - 10, 1],
            [lerp(hb[0], hm[0], k) - 2, lerp(hb[1], hm[1], k) + 6, 1],
            [lerp(hb[0], hm[0], k + 0.11), lerp(hb[1], hm[1], k + 0.11) + 6, 1],
          ],
          D,
        );
      }
      if (trim && pts[3]) {
        g.beginPath();
        g.moveTo(hb[0] - 9, hb[1]);
        g.quadraticCurveTo(pts[3][0], pts[3][1] + 4, hm[0] + 9, hm[1]);
        g.strokeStyle = css(trim);
        g.lineWidth = 9;
        g.stroke();
      }
      g.restore();
    }
    // torso
    const w = o.build || 1,
      tr = [
        [hip[0] - 11 * w, hip[1] + 2],
        [chest[0] - 13.5 * w, chest[1] + 4],
        [neck[0] - 12 * w, neck[1] + 9],
        [neck[0] - 5, neck[1]],
        [neck[0] + 5, neck[1]],
        [neck[0] + 11 * w, neck[1] + 10],
        [chest[0] + 13 * w, chest[1] + 2],
        [hip[0] + 10 * w, hip[1] + 2],
      ],
      tc = o.armor || C;
    limb2(g, [neck[0] - 1, neck[1] + 4], 7, [P.head[0], P.head[1] - 2], 6, skin);
    shape(g, tr, tc);
    g.save();
    g.beginPath();
    curve(g, tr, true, 1);
    g.clip();
    shape(
      g,
      [
        [-30 + hip[0], hip[1] + 10],
        [chest[0] - 24, chest[1]],
        [neck[0] - 20, neck[1]],
        [neck[0] - 5, neck[1] + 8],
        [chest[0] - 4, chest[1] + 6],
        [hip[0] - 1, hip[1] + 6],
      ],
      dark(tc, 0.3),
    );
    if (o.armor)
      shape(
        g,
        [
          [neck[0] + 2, neck[1] + 8],
          [neck[0] + 8, neck[1] + 12],
          [chest[0] + 8, chest[1]],
          [chest[0] + 3, chest[1]],
        ],
        mix(tc, "#ffffff", 0.4),
      );
    if (o.drape) {
      shape(
        g,
        [
          [neck[0] - 12, neck[1] - 2],
          [neck[0] + 2, neck[1] - 2],
          [hip[0] + 16, hip[1] - 14],
          [hip[0] + 16, hip[1] + 4],
          [hip[0] + 2, hip[1] - 4],
        ],
        o.drape,
      );
      stroke(
        g,
        [
          [neck[0] - 6, neck[1] + 2],
          [hip[0] + 14, hip[1] - 6],
        ],
        css(dark(o.drape, 0.35)),
        2,
      );
    }
    g.restore();
    if (sash)
      shape(
        g,
        [
          [hip[0] - 12 * w, hip[1] - 12, 1],
          [hip[0] + 11 * w, hip[1] - 12, 1],
          [hip[0] + 11 * w, hip[1] - 3, 1],
          [hip[0] - 12 * w, hip[1] - 3, 1],
        ],
        sash,
      );
    if (cloak && o.collar !== false)
      shape(
        g,
        [
          [neck[0] - 13, neck[1] + 8],
          [neck[0] - 8, neck[1] - 4],
          [neck[0] + 4, neck[1] - 3],
          [neck[0] + 11, neck[1] + 6],
          [neck[0] + 9, neck[1] + 13],
          [neck[0] - 4, neck[1] + 14],
        ],
        o.cloakTrim || cloak,
      );
    g.save();
    g.translate(P.head[0] + 1, P.head[1] - 1);
    g.rotate((P.lean * 0.35 + (o.nod || 0)) * RAD);
    g.scale(0.245, 0.245);
    head(g, Object.assign({ skin, t }, o.head));
    g.restore();
    if (o.prop && o.prop.F && o.behindF) prop(o.prop.F, P.aF);
    armd(P.aF, false);
    if (o.prop && o.prop.F && !o.behindF) {
      prop(o.prop.F, P.aF);
      hand(g, P.aF.h, P.aF.an, skin);
    }
    return P;
  };

  // ---- the wardrobe
  const yh = (t, wind, age) => ({
    hair: "#17100f",
    beard: age ? 1.5 : 0.6,
    grey: age ? 0.62 : 0,
    age: age ? 1 : 0,
    hairFn: hairs.braids(t, wind * 0.8),
    hatFn: hats.band("#d9a63a", "#a3202c"),
  });
  const CAST = {
    yeshaq: (t, wind = 0.25, age = 0, h = {}) => ({
      t,
      wind,
      skin: "#6e432a",
      tunic: "#e8dcc4",
      trim: "#c9962e",
      sash: "#a3202c",
      skirt: 0.7,
      cloak: "#1f4e79",
      cloakTrim: "#d9a63a",
      legs: "#dccfb6",
      build: 1.08,
      head: Object.assign(yh(t, wind, age), h),
    }),
    bahri: (t, wind = 0.25, v = 0) => ({
      t,
      wind,
      skin: ["#6b4028", "#5a3422", "#7a4c30"][v % 3],
      tunic: ["#ddd0b8", "#d3c3a4", "#e4dac6"][v % 3],
      sash: "#1f4e79",
      drape: "#2a628f",
      skirt: 0.55,
      short: 1,
      head: { beard: v % 2 ? 0.4 : 0, hatFn: v % 3 ? null : hats.band("#2a628f") },
    }),
    imperial: (t, wind = 0.25, v = 0) => ({
      t,
      wind,
      skin: ["#6b4028", "#5a3422"][v % 2],
      tunic: ["#e2d6be", "#d8c8a8"][v % 2],
      sash: "#a3202c",
      drape: "#a3303a",
      skirt: 0.55,
      short: 1,
      head: { beard: v % 2 ? 0.5 : 0, hatFn: hats.band("#a3202c") },
    }),
    adal: (t, wind = 0.25, v = 0) => ({
      t,
      wind,
      skin: ["#6b4028", "#7a4c30"][v % 2],
      tunic: ["#b98a3e", "#8a6a34"][v % 2],
      sash: "#2f6b46",
      skirt: 0.6,
      cloak: v % 2 ? null : "#2f6b46",
      cloakLen: 70,
      head: { beard: 0.7, hat: "none", noEar: 1, hatFn: hats.turban("#e6dcc6") },
    }),
    gragn: (t, wind = 0.25) => ({
      t,
      wind,
      skin: "#6b4028",
      tunic: "#7c2a22",
      trim: "#d9a63a",
      sash: "#d9a63a",
      skirt: 0.62,
      cloak: "#1f3d2b",
      cloakTrim: "#d9a63a",
      armor: "#6d7682",
      head: { beard: 1, hat: "none", noEar: 1, hatFn: hats.turban("#f0e8d6") },
    }),
    portuguese: (t, wind = 0.25, v = 0) => ({
      t,
      wind,
      skin: ["#c99572", "#b98360"][v % 2],
      tunic: ["#7a2b32", "#3b4658"][v % 2],
      sash: "#3a2416",
      skirt: 0.32,
      legs: "#4a3a34",
      armor: "#8d97a3",
      head: { hair: "#3a2518", beard: 0.8, hatFn: hats.morion() },
    }),
    janissary: (t, wind = 0.25, v = 0) => ({
      t,
      wind,
      skin: ["#b98360", "#a87452"][v % 2],
      tunic: ["#a3202c", "#25506b"][v % 2],
      trim: "#d9a63a",
      sash: "#e0c27a",
      skirt: 0.6,
      legs: "#d8ccb6",
      head: { hair: "#241612", beard: 0.35, hat: "none", noEar: 1, hatFn: hats.bork() },
    }),
    pasha: (t, wind = 0.1, h = {}) => ({
      t,
      wind,
      skin: "#b98360",
      tunic: "#5b1f2a",
      trim: "#d9a63a",
      sash: "#d9a63a",
      skirt: 0.92,
      cloak: "#2a5a48",
      cloakTrim: "#d9a63a",
      legs: "#d8ccb6",
      build: 1.12,
      head: Object.assign(
        { hair: "#2a1a14", beard: 1.3, hat: "none", noEar: 1, hatFn: hats.pasha() },
        h,
      ),
    }),
    emperor: (t, wind = 0.1, h = {}) => ({
      t,
      wind,
      skin: "#7a4c30",
      tunic: "#8b1f2b",
      trim: "#d9a63a",
      sash: "#d9a63a",
      skirt: 0.92,
      cloak: "#4a1f52",
      cloakTrim: "#d9a63a",
      legs: "#e0d4bc",
      head: Object.assign({ beard: 0.9, hatFn: hats.crown() }, h),
    }),
    boy: (t, wind = 0.1, h = {}) => ({
      t,
      wind,
      skin: "#7a4c30",
      tunic: "#f0e6d0",
      trim: "#c9962e",
      sash: "#c9962e",
      skirt: 0.92,
      cloak: "#8b1f2b",
      cloakTrim: "#d9a63a",
      legs: "#e0d4bc",
      build: 0.86,
      head: Object.assign({ beard: 0, hatFn: hats.crown() }, h),
    }),
  };
  /* a rider: horse o.h, man o.m ; both share the saddle */
  const rider = (g, o) => {
    const S = HORSE.solve(o.h),
      pi = S.pitch,
      sp = o.h.speed || 0;
    HORSE.draw(g, Object.assign({}, o.h, { S, reins: null }));
    const lean = (o.m.lean || 0) + pi * 0.35 + 14 * S.P.ga + S.P.re * 26,
      bnc = S.P.ga * 3 * Math.sin(TAU * (o.h.p || 0) + 1);
    g.save();
    g.translate(S.saddle[0], S.saddle[1] - 7 - bnc);
    const m = Object.assign({ gait: "ride", hipY: 0 }, o.m, {
      lean,
      wind: Math.max(o.m.wind || 0, sp * 1.3),
    });
    const R = draw(g, m);
    g.restore();
    if (o.reins !== false) {
      const w = [R.aF.h[0] + S.saddle[0], R.aF.h[1] + S.saddle[1] - 7 - bnc],
        u = S.up,
        nx = [-u[1], u[0]],
        pl = S.poll,
        bit = [pl[0] + nx[0] * 26, pl[1] + 43 + S.na * 8];
      if (!o.reinsB)
        stroke(
          g,
          [bit, [lerp(bit[0], w[0], 0.5), lerp(bit[1], w[1], 0.5) + 12], w],
          css("#3a2416"),
          1.7,
        );
      else {
        const q = [R.aB.h[0] + S.saddle[0], R.aB.h[1] + S.saddle[1] - 7 - bnc];
        stroke(
          g,
          [bit, [lerp(bit[0], q[0], 0.5), lerp(bit[1], q[1], 0.5) + 12], q],
          css("#3a2416"),
          1.7,
        );
      }
    }
    return { S, R };
  };
  window.MAN = {
    draw,
    solve,
    head,
    hairs,
    hats,
    spear,
    sword,
    shield,
    musket,
    flag,
    CAST,
    rider,
    box: [-150, -330, 170, 14],
    rbox: [-230, -390, 230, 16],
  };
})();
