/* eslint-disable no-unused-vars -- inlined by build.py */
// ---------- camera: layers with parallax. c = {x, y, z} (centre of view in world px, zoom); p = 0 (fixed) .. 1 (full)
function camApply(layers, c) {
  layers.forEach(({ g, p }) => {
    const z = 1 + (c.z - 1) * p,
      x = 960 + (c.x - 960) * p,
      y = 540 + (c.y - 540) * p;
    g.setAttribute(
      "transform",
      `translate(960,540) scale(${z.toFixed(4)}) translate(${(-x).toFixed(2)},${(-y).toFixed(2)})`,
    );
  });
}

// ---------- props
function lowTable(parent, defs, L, x, y, w = 190) {
  const g = grp(parent, { transform: `translate(${x},${y})` });
  const P = L.pal;
  [
    [-w * 0.36, 0],
    [w * 0.36, 0],
    [-w * 0.1, 6],
    [w * 0.14, 6],
  ].forEach(([lx, dy]) =>
    shape(g, `M${lx - 6},-58 L${lx + 6},-58 L${lx + 5},${dy} L${lx - 5},${dy} Z`, P.wood[1], {
      w: 2.4,
    }),
  );
  const top = `M${-w / 2},-62 C${-w / 2},-76 ${w / 2},-76 ${w / 2},-62 L${w / 2},-54 C${w / 2},-42 ${-w / 2},-42 ${-w / 2},-54 Z`;
  shape(g, top, celR(defs, P.wood[0], P.wood[1], L.ang, 0.6), { w: 2.6 });
  line(
    g,
    `M${-w / 2 + 6},-62 C${-w / 2 + 6},-72 ${w / 2 - 6},-72 ${w / 2 - 6},-62`,
    P.wood[1],
    1.6,
    { opacity: 0.7 },
  );
  return g;
}
// candle: tall wax candle in a clay holder; flame flickers via set({t, lean, size})
function candle(parent, defs, x, y, h = 70) {
  const g = grp(parent, { transform: `translate(${x},${y})` });
  shape(g, "M-16,0 C-18,-10 18,-10 16,0 C14,6 -14,6 -16,0 Z", "#6b3a22", { w: 2 });
  shape(
    g,
    `M-6,-4 L-6,${-h} C-6,${-h - 3} 6,${-h - 3} 6,${-h} L6,-4 Z`,
    lin(
      defs,
      [
        [0, "#f6dca0"],
        [0.6, "#d9a85e"],
        [1, "#9c6a35"],
      ],
      0,
      0,
      1,
      0,
    ),
    { w: 2 },
  );
  line(g, `M-2,${-h + 2} C-3,${-h + 12} -1,${-h + 18} -2,${-h + 26}`, "#fff3d0", 2, {
    opacity: 0.6,
  }); // a drip
  const fg = grp(g, { transform: `translate(0,${-h - 2})` });
  const halo = el(
    "circle",
    { r: 90, fill: "#ffb347", opacity: 0.18, filter: `url(#${FX}-glow2)` },
    fg,
  );
  const glow = el(
    "ellipse",
    { rx: 14, ry: 26, cy: -18, fill: "#ffcf70", opacity: 0.7, filter: `url(#${FX}-glow)` },
    fg,
  );
  const outer = el("path", { fill: "#ff9a2e" }, fg);
  const inner = el("path", { fill: "#fff4c8" }, fg);
  el("line", { x1: 0, y1: 0, x2: 0, y2: -6, stroke: "#2a1208", "stroke-width": 1.6 }, fg);
  const api = {
    g,
    fg,
    halo,
    set(st) {
      const t = st.t || 0,
        s = st.size == null ? 1 : st.size,
        lean = (st.lean || 0) + (fbm(t * 3.1, 4) - 0.5) * 10;
      const fl = 0.85 + fbm(t * 6.3, 7) * 0.3;
      const hgt = 30 * s * fl,
        wd = 8 * s;
      const tipx = Math.sin((lean * Math.PI) / 180) * hgt;
      outer.setAttribute(
        "d",
        `M0,2 C${-wd * 1.3},0 ${-wd},${-hgt * 0.5} ${tipx},${-hgt} C${wd},${-hgt * 0.5} ${wd * 1.3},0 0,2 Z`,
      );
      inner.setAttribute(
        "d",
        `M0,0 C${-wd * 0.6},-1 ${-wd * 0.5},${-hgt * 0.35} ${tipx * 0.6},${-hgt * 0.62} C${wd * 0.5},${-hgt * 0.35} ${wd * 0.6},-1 0,0 Z`,
      );
      glow.setAttribute("opacity", (0.7 * s * fl).toFixed(3));
      halo.setAttribute("opacity", (0.2 * s * fl).toFixed(3));
      fg.style.display = s <= 0.01 ? "none" : "";
    },
  };
  api.set({});
  return api;
}

// ---------- interior of the tukul at night, seen from inside: back wall, roof rafters, doorway on the left
// returns { layers, light(set), door, wall, shadowLayer, front }
function interior(svg, defs, opts = {}) {
  const P = PAL.candle;
  const back = grp(svg),
    mid = grp(svg),
    front = grp(svg);
  // roof: the inside of the cone, rafters converging above
  el("rect", { x: -400, y: -300, width: 2720, height: 1700, fill: "#1a0f0b" }, back);
  const R = rng(17);
  for (let i = 0; i < 26; i++) {
    const x = -500 + i * 115 + R() * 30;
    line(back, `M960,-520 L${x},430`, i % 2 ? "#3a2416" : "#2e1c12", 12 + R() * 6);
  }
  for (let k = 0; k < 6; k++)
    line(back, `M-400,${-60 + k * 80} Q960,${-260 + k * 110} 2320,${-60 + k * 80}`, "#24150e", 6, {
      opacity: 0.8,
    });
  // wall: a curved band of mud plaster
  const wallD = "M-400,380 Q960,300 2320,380 L2320,860 Q960,820 -400,860 Z";
  el(
    "path",
    {
      d: wallD,
      fill: lin(
        defs,
        [
          [0, "#7a4c30"],
          [1, "#5a3420"],
        ],
        0,
        0,
        0,
        1,
      ),
    },
    back,
  );
  texture(back, wallD, "mottle", 0.55);
  texture(back, wallD, "tex", 0.35);
  line(back, "M-400,380 Q960,300 2320,380", "#2a1810", 10);
  // doorway: an opening onto moonlit night
  const door = grp(back);
  const doorD = "M250,820 L250,470 Q330,420 410,470 L410,826 Z";
  el(
    "path",
    {
      d: doorD,
      fill: lin(
        defs,
        [
          [0, "#1c2a48"],
          [1, "#0d1424"],
        ],
        0,
        0,
        0,
        1,
      ),
    },
    door,
  );
  const outside = grp(door); // things seen through the door (fog, eyes)
  const dcl = uid("c");
  el("path", { d: doorD }, el("clipPath", { id: dcl }, defs));
  outside.setAttribute("clip-path", `url(#${dcl})`);
  el("path", { d: doorD, fill: "none", stroke: "#2a1810", "stroke-width": 8 }, door);
  // moonlight spilling in on the floor
  // floor
  const floorD = "M-400,850 Q960,810 2320,850 L2320,1400 L-400,1400 Z";
  el(
    "path",
    {
      d: floorD,
      fill: lin(
        defs,
        [
          [0, "#4a2c1c"],
          [1, "#2a170e"],
        ],
        0,
        0,
        0,
        1,
      ),
    },
    back,
  );
  texture(back, floorD, "mottle", 0.5);
  const moonFloor = el(
    "path",
    {
      d: "M250,826 L410,830 L560,1080 L120,1080 Z",
      fill: "#8aa4d8",
      opacity: 0.12,
      filter: `url(#${FX}-blur8)`,
    },
    back,
  );
  // wall dressing: shelf, hanging gourds, mesob basket, clay pots
  shape(back, "M1300,520 L1560,516 L1560,530 L1300,534 Z", "#3e2616", { w: 2 });
  [
    [1330, 512, 18],
    [1380, 506, 26],
    [1440, 510, 20],
    [1500, 504, 30],
  ].forEach(([x, y, r]) =>
    shape(
      back,
      `M${x - r * 0.7},${y} C${x - r},${y - r} ${x - r * 0.4},${y - r * 1.8} ${x},${y - r * 1.8} C${x + r * 0.4},${y - r * 1.8} ${x + r},${y - r} ${x + r * 0.7},${y} Z`,
      celR(defs, "#a0582e", "#4e2614", 0, 0.6),
      { w: 2 },
    ),
  );
  line(back, "M1080,330 L1080,420", "#1a0f0b", 2);
  shape(
    back,
    "M1080,420 C1060,420 1052,452 1062,470 C1072,486 1088,486 1098,470 C1108,452 1100,420 1080,420 Z",
    celR(defs, "#b8873e", "#5a3a18", 0, 0.6),
    { w: 2 },
  );
  line(back, "M1140,330 L1140,400", "#1a0f0b", 2);
  shape(
    back,
    "M1140,400 C1128,400 1124,420 1130,432 C1136,442 1144,442 1150,432 C1156,420 1152,400 1140,400 Z",
    celR(defs, "#a87a36", "#4a3216", 0, 0.6),
    { w: 2 },
  );
  // mesob basket
  const mx = 1700,
    my = 840;
  shape(
    back,
    `M${mx - 60},${my} L${mx - 40},${my - 70} L${mx + 40},${my - 70} L${mx + 60},${my} Z`,
    celR(defs, "#c99a4a", "#6a4a20", 0, 0.6),
    { w: 2.4 },
  );
  shape(
    back,
    `M${mx - 46},${my - 70} C${mx - 40},${my - 150} ${mx + 40},${my - 150} ${mx + 46},${my - 70} Z`,
    celR(defs, "#d3a650", "#6a4a20", 0, 0.6),
    { w: 2.4 },
  );
  [
    [0, "#b8392b"],
    [1, "#2e7d55"],
    [2, "#b8392b"],
  ].forEach(([k, c]) =>
    line(
      back,
      `M${mx - 52 + k * 2},${my - 30 - k * 16} L${mx + 52 - k * 2},${my - 30 - k * 16}`,
      c,
      4,
    ),
  );
  // jebena (clay coffee pot) and a water jar
  shape(
    back,
    "M1840,846 C1800,846 1796,790 1826,776 L1826,750 L1838,750 L1838,776 C1870,790 1870,846 1840,846 Z",
    celR(defs, "#5a3424", "#24140c", 0, 0.6),
    { w: 2.2 },
  );
  // shadow layer on the wall (scenes draw cast shadows here), then the mid layer for people
  const shadowLayer = grp(back);
  // light: a multiply darkness with a warm hole around the candle, and a soft additive glow
  const dark = grp(svg, { style: "mix-blend-mode:multiply" });
  const gradId = uid("r");
  const rg = el(
    "radialGradient",
    { id: gradId, cx: 960, cy: 700, r: 900, gradientUnits: "userSpaceOnUse" },
    defs,
  );
  const st = [
    ["0", "#ffe2b0"],
    ["0.25", "#c78a5a"],
    ["0.6", "#4a3048"],
    ["1", "#120c1c"],
  ].map(([o, c]) => el("stop", { offset: o, "stop-color": c }, rg));
  const darkRect = el(
    "rect",
    { x: -2000, y: -2000, width: 6000, height: 5000, fill: `url(#${gradId})` },
    dark,
  );
  const add = grp(svg, { style: "mix-blend-mode:screen" });
  const gid2 = uid("r");
  const rg2 = el(
    "radialGradient",
    { id: gid2, cx: 960, cy: 700, r: 420, gradientUnits: "userSpaceOnUse" },
    defs,
  );
  el("stop", { offset: 0, "stop-color": "#ff9a3a", "stop-opacity": 0.35 }, rg2);
  el("stop", { offset: 1, "stop-color": "#ff9a3a", "stop-opacity": 0 }, rg2);
  const addRect = el(
    "rect",
    { x: -2000, y: -2000, width: 6000, height: 5000, fill: `url(#${gid2})` },
    add,
  );
  return {
    back,
    mid,
    front,
    door,
    outside,
    shadowLayer,
    dark,
    add,
    moonFloor,
    // light at (x,y) world coords (already camera-transformed by the caller), radius, intensity 0..1
    light(x, y, r, k, cols) {
      const C3 = cols || ["#ffe2b0", "#c78a5a", "#4a3048", "#120c1c"];
      rg.setAttribute("cx", x);
      rg.setAttribute("cy", y);
      rg.setAttribute("r", Math.max(40, r));
      rg2.setAttribute("cx", x);
      rg2.setAttribute("cy", y);
      rg2.setAttribute("r", Math.max(20, r * 0.5));
      st[0].setAttribute("stop-color", mixC(C3[3], C3[0], k));
      st[1].setAttribute("stop-color", mixC(C3[3], C3[1], k));
      st[2].setAttribute("stop-color", mixC(C3[3], C3[2], Math.min(1, k * 1.2)));
      st[3].setAttribute("stop-color", C3[3]);
      add.setAttribute("opacity", (cols ? 0 : k).toFixed(3));
    },
  };
}
function mixC(a, b, t) {
  const p = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
  const A = p(a),
    B = p(b);
  return (
    "#" +
    A.map((v, i) =>
      Math.round(lerp(v, B[i], clamp(t)))
        .toString(16)
        .padStart(2, "0"),
    ).join("")
  );
}

// ---------- the highlands at night (or dawn): sky, moon, stars, ambas, hills, eucalyptus, the tukul, fog
function eucalyptus(parent, defs, x, y, h, seed, col) {
  const R = rng(seed),
    g = grp(parent, { transform: `translate(${x},${y})` });
  const lean = (R() - 0.5) * 0.12;
  const top = [Math.sin(lean) * h, -h];
  shape(
    g,
    `M-${h * 0.025},0 C-${h * 0.02},${-h * 0.4} ${top[0] - h * 0.008},${-h * 0.7} ${top[0]},${top[1]} C${top[0] + h * 0.008},${-h * 0.7} ${h * 0.02},${-h * 0.4} ${h * 0.025},0 Z`,
    col.trunk,
    { w: 2, stroke: col.line },
  );
  // peeling bark streaks
  for (let i = 0; i < 4; i++)
    line(
      g,
      `M${(R() - 0.5) * h * 0.02},${-R() * h * 0.3} l${(R() - 0.5) * 4},${-h * 0.15}`,
      col.trunkDark,
      1.6,
      { opacity: 0.6 },
    );
  // branches from the upper trunk; at each tip a hanging fringe of narrow sickle leaves
  const fol = grp(g),
    litF = grp(g);
  for (let i = 0; i < 7; i++) {
    const t = 0.5 + (i / 7) * 0.5,
      sx = top[0] * t,
      sy = -h * t;
    const side = i % 2 ? 1 : -1,
      len = h * (0.12 + R() * 0.12) * (1.1 - t * 0.4);
    const ex = sx + side * len,
      ey = sy - len * (0.4 + R() * 0.5);
    line(
      g,
      `M${sx.toFixed(1)},${sy.toFixed(1)} Q${(sx + side * len * 0.5).toFixed(1)},${(sy - len * 0.1).toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}`,
      col.trunk,
      Math.max(2, h * 0.008),
    );
    const n = 70 + Math.floor(R() * 30);
    for (let k = 0; k < n; k++) {
      const ax = ex + (R() - 0.6) * len * 1.5,
        ay = ey + (R() - 0.3) * len * 0.7;
      const ll = h * (0.05 + R() * 0.05),
        sway = (R() - 0.5) * ll * 0.8;
      const pts = [
        [ax, ay],
        [ax + sway * 0.5, ay + ll * 0.5],
        [ax + sway, ay + ll],
      ];
      const lit = R() < 0.22;
      el(
        "path",
        {
          d: pfPath(pts, {
            size: Math.max(2.6, h * 0.013),
            thinning: 0.7,
            start: { taper: ll * 0.4 },
            end: { taper: ll * 0.6 },
          }),
          fill: lit ? col.leafLit || col.leaf : col.leaf,
        },
        lit ? litF : fol,
      );
    }
  }
  return g;
}
function tukulExt(parent, defs, x, y, s, light, pal) {
  const g = grp(parent, { transform: `translate(${x},${y}) scale(${s})` });
  // wall
  const wallD = "M-150,0 L-150,-150 Q0,-170 150,-150 L150,0 Q0,16 -150,0 Z";
  shape(g, wallD, celR(defs, pal.wall[0], pal.wall[1], pal.ang, 0.6), { w: 3, stroke: pal.line });
  texture(g, wallD, "mottle", 0.5);
  // door
  const door = shape(g, "M-30,4 L-30,-104 Q0,-118 30,-104 L30,6 Z", light ? "#ffb04a" : "#1a1410", {
    w: 3,
    stroke: pal.line,
  });
  // roof: a thatched cone with a finial
  const roofD = "M-196,-128 Q0,-160 196,-128 L14,-330 L-14,-330 Z";
  shape(g, roofD, celR(defs, pal.roof[0], pal.roof[1], pal.ang, 0.6), { w: 3, stroke: pal.line });
  for (let i = 0; i < 18; i++) {
    const bx = -190 + i * 22;
    line(g, `M${bx},${-130 - Math.abs(i - 8.5) * 0.6} L${bx * 0.16},-310`, pal.roof[1], 1.6, {
      opacity: 0.5,
    });
  }
  [
    [-180, -140],
    [-120, -180],
    [-70, -230],
  ].forEach(([a, b], k) =>
    line(g, `M${a},${b + 8} Q0,${b - 22} ${-a},${b + 8}`, pal.roof[1], 3, { opacity: 0.6 }),
  );
  line(g, "M0,-330 L0,-372", pal.line, 4);
  shape(g, "M-8,-372 C-8,-386 8,-386 8,-372 C8,-364 -8,-364 -8,-372 Z", pal.roof[1], {
    w: 2,
    stroke: pal.line,
  });
  let glow = null;
  if (light) {
    glow = el(
      "ellipse",
      {
        cx: 0,
        cy: -40,
        rx: 120,
        ry: 90,
        fill: "#ffa040",
        opacity: 0.45,
        filter: `url(#${FX}-glow2)`,
      },
      g,
    );
    el(
      "path",
      {
        d: "M-30,6 L30,6 L80,70 L-80,70 Z",
        fill: "#ffa040",
        opacity: 0.25,
        filter: `url(#${FX}-blur8)`,
      },
      g,
    );
  }
  return { g, door, glow };
}
function fence(parent, x0, x1, y, h, seed, col, gap) {
  const R = rng(seed);
  for (let x = x0; x < x1; x += 14 + R() * 8) {
    if (gap && x > gap[0] && x < gap[1]) continue;
    const hh = h * (0.7 + R() * 0.5),
      lx = (R() - 0.5) * 6;
    line(parent, `M${x},${y} L${x + lx},${y - hh}`, col, 4 + R() * 2);
  }
  line(
    parent,
    `M${x0},${y - h * 0.55} Q${(x0 + x1) / 2},${y - h * 0.62} ${x1},${y - h * 0.55}`,
    col,
    2.4,
    { opacity: 0.8 },
  );
}
function grass(parent, x0, x1, y, n, seed, col, hgt = 30) {
  const R = rng(seed),
    g = grp(parent);
  for (let i = 0; i < n; i++) {
    const x = lerp(x0, x1, R()),
      yy = y + R() * 20,
      h = hgt * (0.5 + R());
    el(
      "path",
      {
        d: pfPath(
          [
            [x, yy],
            [x + (R() - 0.5) * 12, yy - h * 0.6],
            [x + (R() - 0.5) * 24, yy - h],
          ],
          { size: 4, thinning: 0.9, end: { taper: h } },
        ),
        fill: col,
      },
      g,
    );
  }
  return g;
}
// a pair of eyes in the dark (hyenas)
function eyePair(parent, x, y, s, color) {
  const g = grp(parent, { transform: `translate(${x},${y}) scale(${s})` });
  [-9, 9].forEach((dx) => {
    el(
      "ellipse",
      { cx: dx, cy: 0, rx: 9, ry: 7, fill: color, opacity: 0.55, filter: `url(#${FX}-glow)` },
      g,
    );
    el("ellipse", { cx: dx, cy: 0, rx: 3.6, ry: 2.6, fill: "#f4ffd8" }, g);
  });
  return g;
}
// fog band: blurred wavy ribbon; drift with x offset
function fogBand(parent, y, h, color, op, seed) {
  const R = rng(seed);
  const pts = [];
  for (let i = 0; i <= 12; i++) pts.push([-800 + i * 300, y - h * (0.3 + R() * 0.7)]);
  const d = crD(pts) + ` L${-800 + 12 * 300},${y + h} L-800,${y + h} Z`;
  return el("path", { d, fill: color, opacity: op, filter: `url(#${FX}-fog)` }, parent);
}
function landscape(svg, defs, mode) {
  const night = mode !== "dawn";
  const C = night
    ? {
        sky: [
          [0, "#04060f"],
          [0.55, "#101a36"],
          [1, "#2c3a5e"],
        ],
        amba: ["#18223e", "#121a30", "#0d1426"],
        hill: "#0b111f",
        near: "#070b14",
        line: "#05070d",
        fog: "#6c7fae",
        trunk: "#2a3148",
        trunkDark: "#121626",
        leaf: "#0c1424",
        leafLit: "#2c3c5e",
        grass: "#0a1018",
      }
    : {
        sky: [
          [0, "#5d6a8a"],
          [0.5, "#c9a3a0"],
          [1, "#f3cf9e"],
        ],
        amba: ["#8a8aa2", "#6e7090", "#57597a"],
        hill: "#3e4060",
        near: "#2a2a40",
        line: "#1c1a2a",
        fog: "#e8d8d0",
        trunk: "#9a96a2",
        trunkDark: "#5a5666",
        leaf: "#3a4a4c",
        leafLit: "#7a8a7a",
        grass: "#2c3236",
      };
  const L = {};
  L.sky = grp(svg);
  el(
    "rect",
    { x: -1400, y: -900, width: 4800, height: 2900, fill: lin(defs, C.sky, 0, 0, 0, 1) },
    L.sky,
  );
  if (night) {
    const R = rng(5);
    for (let i = 0; i < 220; i++)
      el(
        "circle",
        {
          cx: -600 + R() * 3200,
          cy: -400 + R() * 900,
          r: R() < 0.1 ? 1.8 : 0.9,
          fill: "#dfe6ff",
          opacity: 0.3 + R() * 0.6,
        },
        L.sky,
      );
  }
  L.moon = grp(svg);
  if (night) {
    el(
      "circle",
      { cx: 1380, cy: 210, r: 210, fill: "#9fb4e8", opacity: 0.12, filter: `url(#${FX}-glow2)` },
      L.moon,
    );
    el(
      "circle",
      {
        cx: 1380,
        cy: 210,
        r: 74,
        fill: rad(
          defs,
          [
            [0, "#f6f2df"],
            [0.8, "#dcdcd0"],
            [1, "#b6bccc"],
          ],
          0.42,
          0.4,
          0.7,
        ),
      },
      L.moon,
    );
    [
      [1360, 190, 12],
      [1400, 236, 8],
      [1398, 186, 6],
    ].forEach(([x, y, r]) =>
      el("circle", { cx: x, cy: y, r, fill: "#b9bdc8", opacity: 0.5 }, L.moon),
    );
  } else {
    el(
      "circle",
      { cx: 1500, cy: 640, r: 300, fill: "#ffd9a0", opacity: 0.35, filter: `url(#${FX}-glow2)` },
      L.moon,
    );
  }
  // flat-topped ambas, three ranges
  L.far = grp(svg);
  [
    [0, 560, C.amba[0], 3],
    [1, 610, C.amba[1], 4],
  ].forEach(([k, y, col, seed]) => {
    const R = rng(seed + 10);
    let d = `M-1200,${y + 200} L-1200,${y}`;
    let x = -1200;
    while (x < 3200) {
      const w = 180 + R() * 380,
        hh = 60 + R() * 140,
        s = 30 + R() * 40;
      d += ` L${x + s},${y - hh} L${x + w - s},${y - hh - R() * 8} L${x + w},${y}`;
      x += w + R() * 120;
      d += ` L${x},${y + R() * 10}`;
    }
    d += ` L3200,${y + 200} Z`;
    el("path", { d, fill: col }, L.far);
    if (k === 1) fogBand(L.far, y + 30, 60, C.fog, night ? 0.18 : 0.4, 3);
  });
  L.hill = grp(svg);
  el(
    "path",
    {
      d: "M-1200,740 C-600,650 0,700 600,680 C1100,660 1500,690 2000,670 C2500,650 2900,700 3200,690 L3200,1500 L-1200,1500 Z",
      fill: C.hill,
    },
    L.hill,
  );
  fogBand(L.hill, 720, 70, C.fog, night ? 0.22 : 0.45, 4);
  L.mid = grp(svg);
  L.near = grp(svg);
  el(
    "path",
    {
      d: "M-1200,900 C-500,860 200,880 900,870 C1500,860 2300,890 3200,880 L3200,1600 L-1200,1600 Z",
      fill: C.near,
    },
    L.near,
  );
  L.fog = grp(svg);
  return { L, C, night };
}

// ---------- THE SCROLL, seen from above: angel panel | star of eight eyes (ninth in the centre) | prayer text
// world box x 210..1710, y 330..750. api: eye(i, p), ninth(p, open, look), angel(m), crawl(p), text(p)
const SCR = { x0: 210, x1: 1710, y0: 330, y1: 750, cx: 905, cy: 540 };
const EYE8 = (() => {
  const out = [];
  for (let k = 0; k < 8; k++) {
    const a = -Math.PI / 2 + (k * Math.PI) / 4;
    out.push([SCR.cx + Math.cos(a) * 168, SCR.cy + Math.sin(a) * 168, a]);
  }
  return out;
})();
const GEEZ_NUM = ["፩", "፪", "፫", "፬", "፭", "፮", "፯", "፰", "፱"];
function eyeShape(cx, cy, w, h, open = 1) {
  const hh = h * open;
  return `M${cx - w},${cy} C${cx - w * 0.5},${cy - hh * 1.25} ${cx + w * 0.5},${cy - hh * 1.25} ${cx + w},${cy} C${cx + w * 0.5},${cy + hh * 1.25} ${cx - w * 0.5},${cy + hh * 1.25} ${cx - w},${cy} Z`;
}
function scrollTop(parent, defs) {
  const g = grp(parent);
  const R = rng(31);
  // parchment with an uneven edge
  const top = [],
    bot = [];
  for (let i = 0; i <= 30; i++) {
    const x = lerp(SCR.x0, SCR.x1, i / 30);
    top.push([x, SCR.y0 + (R() - 0.5) * 6]);
    bot.push([x, SCR.y1 + (R() - 0.5) * 6]);
  }
  const parD =
    crD(top) + ` L${SCR.x1 + 4},${SCR.y1} ` + crD(bot.reverse()).replace(/^M/, "L") + " Z";
  el(
    "path",
    {
      d: parD,
      fill: "#000",
      opacity: 0.45,
      transform: "translate(10,16)",
      filter: `url(#${FX}-blur8)`,
    },
    g,
  );
  shape(
    g,
    parD,
    rad(
      defs,
      [
        [0, "#f1dfb8"],
        [0.7, "#dcc08c"],
        [1, "#b48d58"],
      ],
      0.5,
      0.5,
      0.75,
    ),
    { w: 2.5, stroke: "#5a3a1c" },
  );
  texture(g, parD, "mottle", 0.16);
  texture(g, parD, "tex", 0.22);
  const RED = "#a8261e",
    BLK = "#160c08",
    YEL = "#d8a23a",
    GRN = "#2f6b4a";
  // frame lines between panels
  [
    [560, RED],
    [1250, RED],
  ].forEach(([x, c]) => {
    line(g, `M${x},${SCR.y0 + 14} L${x},${SCR.y1 - 14}`, c, 4);
    line(g, `M${x + 10},${SCR.y0 + 14} L${x + 10},${SCR.y1 - 14}`, BLK, 2);
  });
  line(g, `M${SCR.x0 + 14},${SCR.y0 + 16} L${SCR.x1 - 14},${SCR.y0 + 16}`, RED, 3);
  line(g, `M${SCR.x0 + 14},${SCR.y1 - 16} L${SCR.x1 - 14},${SCR.y1 - 16}`, RED, 3);
  // ---- angel panel: frontal face, halo, crossed wings (the face can morph)
  const ang = grp(g);
  const AX = 385,
    AY = 520;
  el("circle", { cx: AX, cy: AY, r: 118, fill: YEL, stroke: BLK, "stroke-width": 3 }, ang);
  el("circle", { cx: AX, cy: AY, r: 104, fill: "none", stroke: RED, "stroke-width": 3 }, ang);
  [-1, 1].forEach((sd) => {
    // wings sweep out and down from behind the halo, in bands of red, green and gold
    shape(
      ang,
      `M${AX + sd * 60},${AY - 20} C${AX + sd * 130},${AY - 70} ${AX + sd * 175},${AY - 40} ${AX + sd * 172},${AY + 10} C${AX + sd * 150},${AY - 2} ${AX + sd * 110},${AY + 10} ${AX + sd * 70},${AY + 30} Z`,
      RED,
      { w: 2.6, stroke: BLK },
    );
    shape(
      ang,
      `M${AX + sd * 70},${AY + 30} C${AX + sd * 120},${AY + 10} ${AX + sd * 172},${AY + 20} ${AX + sd * 168},${AY + 90} C${AX + sd * 140},${AY + 70} ${AX + sd * 110},${AY + 80} ${AX + sd * 72},${AY + 90} Z`,
      GRN,
      { w: 2.6, stroke: BLK },
    );
    shape(
      ang,
      `M${AX + sd * 72},${AY + 90} C${AX + sd * 120},${AY + 90} ${AX + sd * 160},${AY + 120} ${AX + sd * 150},${AY + 180} C${AX + sd * 120},${AY + 150} ${AX + sd * 100},${AY + 140} ${AX + sd * 64},${AY + 140} Z`,
      YEL,
      { w: 2.6, stroke: BLK },
    );
    for (let k = 0; k < 4; k++)
      line(ang, `M${AX + sd * (96 + k * 18)},${AY - 30 + k * 4} l${sd * 14},${40}`, YEL, 2);
  });
  const faceA = `M${AX - 52},${AY - 10} C${AX - 54},${AY - 70} ${AX + 54},${AY - 70} ${AX + 52},${AY - 10} C${AX + 50},${AY + 40} ${AX + 26},${AY + 66} ${AX},${AY + 68} C${AX - 26},${AY + 66} ${AX - 50},${AY + 40} ${AX - 52},${AY - 10} Z`;
  // Haile's face as the angel would wear it: longer, a beard, the turban line
  const faceH = `M${AX - 50},${AY - 6} C${AX - 60},${AY - 78} ${AX + 60},${AY - 78} ${AX + 50},${AY - 6} C${AX + 56},${AY + 50} ${AX + 30},${AY + 96} ${AX},${AY + 100} C${AX - 30},${AY + 96} ${AX - 56},${AY + 50} ${AX - 50},${AY - 6} Z`;
  const faceInterp = FLUBBER.interpolate(faceA, faceH, { maxSegmentLength: 4 });
  const face = shape(ang, faceA, "#9a5a34", { w: 3, stroke: BLK });
  const hairA = el(
    "path",
    {
      d: `M${AX - 52},${AY - 14} C${AX - 50},${AY - 82} ${AX + 50},${AY - 82} ${AX + 52},${AY - 14} C${AX + 30},${AY - 50} ${AX - 30},${AY - 50} ${AX - 52},${AY - 14} Z`,
      fill: BLK,
    },
    ang,
  );
  const turban = el(
    "path",
    {
      d: `M${AX - 56},${AY - 22} C${AX - 60},${AY - 96} ${AX + 60},${AY - 96} ${AX + 56},${AY - 22} C${AX + 30},${AY - 46} ${AX - 30},${AY - 46} ${AX - 56},${AY - 22} Z`,
      fill: "#efe6d2",
      stroke: BLK,
      "stroke-width": 3,
      opacity: 0,
    },
    ang,
  );
  const beard = el(
    "path",
    {
      d: `M${AX - 46},${AY + 20} C${AX - 40},${AY + 80} ${AX - 20},${AY + 102} ${AX},${AY + 104} C${AX + 20},${AY + 102} ${AX + 40},${AY + 80} ${AX + 46},${AY + 20} C${AX + 30},${AY + 50} ${AX + 14},${AY + 46} ${AX},${AY + 46} C${AX - 14},${AY + 46} ${AX - 30},${AY + 50} ${AX - 46},${AY + 20} Z`,
      fill: "#e8e0d0",
      stroke: BLK,
      "stroke-width": 2.6,
      opacity: 0,
    },
    ang,
  );
  const aEyes = [-1, 1].map((sd) => {
    const eg = grp(ang);
    shape(eg, eyeShape(AX + sd * 22, AY - 6, 17, 9), "#f6ecd6", { w: 2.6, stroke: BLK });
    const p = el("circle", { cx: AX + sd * 22, cy: AY - 6, r: 7, fill: BLK }, eg);
    line(
      eg,
      `M${AX + sd * 6},${AY - 26} Q${AX + sd * 22},${AY - 34} ${AX + sd * 40},${AY - 24}`,
      BLK,
      3,
    );
    return p;
  });
  line(ang, `M${AX},${AY - 10} L${AX - 4},${AY + 20} L${AX + 4},${AY + 22}`, BLK, 2.4);
  const mouthA = line(ang, `M${AX - 9},${AY + 38} Q${AX},${AY + 42} ${AX + 9},${AY + 38}`, RED, 3);
  // ---- star panel: two squares (an eight-point star), eyes at the points, the empty centre
  const star = grp(g);
  const sq = (rot) => {
    const pts = [];
    for (let k = 0; k < 4; k++) {
      const a = rot + (k * Math.PI) / 2;
      pts.push(
        `${(SCR.cx + Math.cos(a) * 168).toFixed(1)},${(SCR.cy + Math.sin(a) * 168).toFixed(1)}`,
      );
    }
    return "M" + pts.join(" L") + " Z";
  };
  el("path", { d: sq(-Math.PI / 2), fill: "none", stroke: RED, "stroke-width": 4 }, star);
  el("path", { d: sq(-Math.PI / 4), fill: "none", stroke: RED, "stroke-width": 4 }, star);
  el(
    "circle",
    { cx: SCR.cx, cy: SCR.cy, r: 66, fill: "none", stroke: BLK, "stroke-width": 3 },
    star,
  );
  el(
    "circle",
    { cx: SCR.cx, cy: SCR.cy, r: 56, fill: "none", stroke: RED, "stroke-width": 2.4 },
    star,
  );
  // small crosses of dots in the corners of the panel
  [
    [620, 380],
    [1190, 380],
    [620, 700],
    [1190, 700],
  ].forEach(([x, y]) => {
    [
      [0, 0],
      [10, 0],
      [-10, 0],
      [0, 10],
      [0, -10],
    ].forEach(([a, b]) => el("circle", { cx: x + a, cy: y + b, r: 3, fill: RED }, star));
  });
  // the eight eyes: outline (painted progressively), white, pupil, numeral
  const eyes = EYE8.map(([x, y], i) => {
    const eg = grp(star);
    const pts = samplePath(eyeShape(x, y, 34, 17), 60, eg);
    const outline = el("path", { fill: BLK }, eg);
    const white = el("path", { d: eyeShape(x, y, 32, 16), fill: "#f8f0dc", opacity: 0 }, eg);
    const iris = el("circle", { cx: x, cy: y, r: 11, fill: BLK, opacity: 0 }, eg);
    const gl = el("circle", { cx: x + 3, cy: y - 3, r: 2.6, fill: "#f8f0dc", opacity: 0 }, eg);
    const brow = el("path", { fill: RED }, eg);
    const browPts = [
      [x - 34, y - 26],
      [x, y - 36],
      [x + 34, y - 26],
    ];
    const num = el(
      "text",
      {
        x: x + (i === 0 || i === 4 ? 52 : 0),
        y: y + (i === 0 || i === 4 ? 8 : y < SCR.cy ? -40 : 56),
        "font-family": "Noto Serif Ethiopic",
        "font-weight": 700,
        "font-size": 30,
        fill: RED,
        "text-anchor": "middle",
        opacity: 0,
      },
      eg,
    );
    num.textContent = GEEZ_NUM[i];
    eg.appendChild(white);
    eg.appendChild(iris);
    eg.appendChild(gl);
    eg.appendChild(outline);
    return { outline, white, iris, gl, brow, browPts, num, pts, x, y };
  });
  // the ninth eye in the centre: closed line → open eye (flubber), its own pupil that looks around
  const n9 = grp(star, { opacity: 0 });
  const n9glow = el(
    "ellipse",
    {
      cx: SCR.cx,
      cy: SCR.cy,
      rx: 70,
      ry: 40,
      fill: "#ff4a2a",
      opacity: 0,
      filter: `url(#${FX}-glow2)`,
    },
    n9,
  );
  const closedD = eyeShape(SCR.cx, SCR.cy, 40, 2),
    openD = eyeShape(SCR.cx, SCR.cy, 40, 22);
  const n9i = FLUBBER.interpolate(closedD, openD, { maxSegmentLength: 3 });
  const n9cl = uid("c");
  const n9clp = el("path", { d: closedD }, el("clipPath", { id: n9cl }, defs));
  const n9w = el("path", { d: closedD, fill: "#f3e2c2", stroke: BLK, "stroke-width": 4 }, n9);
  const n9in = grp(n9, { "clip-path": `url(#${n9cl})` });
  const n9iris = el("circle", { cx: SCR.cx, cy: SCR.cy, r: 15, fill: "#7a1208" }, n9in);
  const n9pup = el("ellipse", { cx: SCR.cx, cy: SCR.cy, rx: 4, ry: 12, fill: "#050202" }, n9in);
  const n9line = el("path", { d: closedD, fill: "none", stroke: BLK, "stroke-width": 4 }, n9);
  const n9num = el(
    "text",
    {
      x: SCR.cx,
      y: SCR.cy + 52,
      "font-family": "Noto Serif Ethiopic",
      "font-weight": 700,
      "font-size": 30,
      fill: RED,
      "text-anchor": "middle",
      opacity: 0,
    },
    n9,
  );
  n9num.textContent = GEEZ_NUM[8];
  // creeping ink: tendrils from the eight eyes toward the centre (they draw themselves)
  const crawl = grp(star);
  const tendrils = EYE8.map(([x, y], i) => {
    const Rr = rng(100 + i),
      pts = [];
    for (let k = 0; k <= 12; k++) {
      const u = k / 12,
        px = lerp(x, SCR.cx + (x - SCR.cx) * 0.38, u),
        py = lerp(y, SCR.cy + (y - SCR.cy) * 0.38, u);
      const nx = -(y - SCR.cy) / 168,
        ny = (x - SCR.cx) / 168;
      const w = Math.sin(u * Math.PI * 2 + i) * 10 * (1 - u) + (Rr() - 0.5) * 4;
      pts.push([px + nx * w, py + ny * w]);
    }
    return { p: el("path", { fill: BLK }, crawl), pts };
  });
  // ---- text panel
  const txt = grp(g);
  const LINES = [
    ["በስመ፡ አብ፡ ወወልድ፡", RED],
    ["ወመንፈስ፡ ቅዱስ፡", BLK],
    ["አሐዱ፡ አምላክ፡", RED],
    ["ጸሎት፡ በእንተ፡ ሕማም፡", BLK],
    ["ለአመተ፡ ማርያም፡", RED],
    ["ዐይን፡ ዘይሔሉ፡", BLK],
    ["እስከ፡ ጽባሕ።", RED],
  ];
  const tlines = LINES.map(([s, c], i) => {
    const t = el(
      "text",
      {
        x: 1290,
        y: 395 + i * 50,
        "font-family": "Noto Serif Ethiopic",
        "font-weight": 700,
        "font-size": 34,
        fill: c,
      },
      txt,
    );
    t.textContent = s;
    return t;
  });
  const api = {
    g,
    eyes,
    AX,
    AY,
    // paint eye i: p 0..1 (outline 0..0.55, brow .5..65, white .55..75, pupil .75..9, numeral .85..1)
    eye(i, p) {
      const e = eyes[i];
      const n = Math.max(2, Math.floor(e.pts.length * clamp(p / 0.55)));
      e.outline.setAttribute(
        "d",
        p > 0
          ? pfPath(e.pts.slice(0, n), {
              size: 5.5,
              thinning: 0.35,
              start: { taper: 6 },
              end: { taper: p < 0.55 ? 0 : 4 },
            })
          : "",
      );
      const bn = clamp((p - 0.5) / 0.15);
      e.brow.setAttribute(
        "d",
        bn > 0
          ? pfPath(
              e.browPts.map((q, k) => [
                lerp(e.browPts[0][0], q[0], bn),
                lerp(e.browPts[0][1], q[1], bn),
              ]),
              { size: 6, thinning: 0.6, end: { taper: 20 } },
            )
          : "",
      );
      e.white.setAttribute("opacity", clamp((p - 0.55) / 0.2));
      e.iris.setAttribute("opacity", clamp((p - 0.75) / 0.12));
      e.gl.setAttribute("opacity", clamp((p - 0.82) / 0.1));
      e.num.setAttribute("opacity", clamp((p - 0.85) / 0.15));
    },
    eyeLook(i, dx, dy) {
      const e = eyes[i];
      e.iris.setAttribute("cx", e.x + dx * 12);
      e.iris.setAttribute("cy", e.y + dy * 4);
      e.gl.setAttribute("cx", e.x + 3 + dx * 12);
      e.gl.setAttribute("cy", e.y - 3 + dy * 4);
    },
    crawl(p) {
      tendrils.forEach((tn, i) => {
        const q = clamp(p * 1.4 - i * 0.05);
        const n = Math.floor(tn.pts.length * q);
        tn.p.setAttribute(
          "d",
          n >= 2
            ? pfPath(tn.pts.slice(0, n), {
                size: 6,
                thinning: 0.7,
                start: { taper: 10 },
                end: { taper: 30 },
              })
            : "",
        );
      });
    },
    // ninth eye: vis (appears), open 0..1, look [x,y], glow
    ninth(vis, open, look = [0, 0], glow = 0, num = 0) {
      n9.setAttribute("opacity", clamp(vis));
      const d = n9i(clamp(open));
      n9w.setAttribute("d", d);
      n9line.setAttribute("d", d);
      n9clp.setAttribute("d", d);
      n9iris.setAttribute("cx", SCR.cx + look[0] * 20);
      n9iris.setAttribute("cy", SCR.cy + look[1] * 8);
      n9pup.setAttribute("cx", SCR.cx + look[0] * 20);
      n9pup.setAttribute("cy", SCR.cy + look[1] * 8);
      n9glow.setAttribute("opacity", glow);
      n9num.setAttribute("opacity", num);
    },
    // the angel's face becomes Haile's (m 0..1); look moves the angel's pupils
    angel(m, look = 0) {
      face.setAttribute("d", faceInterp(clamp(m)));
      hairA.setAttribute("opacity", 1 - clamp(m * 2));
      turban.setAttribute("opacity", clamp(m * 2 - 0.6));
      beard.setAttribute("opacity", clamp(m * 2 - 0.8));
      aEyes.forEach((p, k) => p.setAttribute("cx", AX + (k ? 22 : -22) + look * 7));
    },
    text(p) {
      tlines.forEach((t, i) => t.setAttribute("opacity", clamp(p * LINES.length - i)));
    },
  };
  api.angel(0);
  api.ninth(0, 0);
  api.crawl(0);
  api.text(1);
  for (let i = 0; i < 8; i++) api.eye(i, 0);
  return api;
}
// Haile's hand from above, holding the reed pen (tip at the origin)
function handTop(parent, defs) {
  const g = grp(parent);
  const sh = el(
    "path",
    {
      d: "M-10,40 C40,60 140,140 200,400 L420,400 C330,160 120,40 20,10 Z",
      fill: "#000",
      opacity: 0.35,
      filter: `url(#${FX}-blur8)`,
      transform: "translate(40,30)",
    },
    g,
  );
  const sleeve = shape(
    g,
    "M60,90 C120,120 190,230 240,420 L430,420 C380,230 260,100 150,40 Z",
    celR(defs, "#f0e0c0", "#9c8466", -120, 0.55),
    { w: 3 },
  );
  line(g, "M66,96 C126,126 196,236 246,426", "#c0392b", 5);
  line(g, "M76,90 C136,120 206,230 256,420", "#e0a83a", 2.5);
  shape(
    g,
    "M40,50 C30,20 60,0 90,10 C130,20 170,50 160,90 C150,120 90,120 60,100 C46,90 44,70 40,50 Z",
    celR(defs, "#9a5634", "#4b2416", -120, 0.55),
    { w: 3 },
  );
  shape(
    g,
    "M44,40 C30,30 10,22 4,14 C0,6 8,2 16,6 C28,14 46,22 58,30 Z",
    celR(defs, "#9a5634", "#4b2416", -120, 0.55),
    { w: 2.6 },
  );
  shape(
    g,
    "M58,22 C44,8 30,-4 26,-12 C24,-20 32,-22 38,-16 C48,-4 62,6 72,14 Z",
    celR(defs, "#9a5634", "#4b2416", -120, 0.55),
    { w: 2.6 },
  );
  line(g, "M0,0 L110,70", "#6b4524", 5);
  el("circle", { cx: 0, cy: 0, r: 3, fill: "#100604" }, g);
  return g;
}

// ---------- the whole hut at night: interior + Haile at his low table + candle + the girl asleep
// returns handles; camera layers are I.back, I.mid, I.front, I.dark, I.add (all p=1)
function hut(svg, defs, opts = {}) {
  const I = interior(svg, defs, opts);
  const L = { pal: opts.pal || PAL.candle, ang: 0, rim: opts.rim !== false };
  const am = amata(grp(I.back, { transform: "translate(1200,812) scale(0.95)" }), defs, {
    pal: opts.pal || PAL.candle,
    ang: -160,
    rim: true,
  });
  const hailG = grp(I.back, { transform: "translate(690,900) scale(1.25)" });
  const h = opts.noHaile ? null : haile(hailG, defs, L);
  const tbl = lowTable(I.back, defs, L, 940, 900, 230);
  el(
    "path",
    { d: "M860,842 L990,838 L996,850 L866,854 Z", fill: "#efdcb4", stroke: INK, "stroke-width": 2 },
    I.back,
  );
  [
    [880, "#a8261e"],
    [905, "#160c08"],
    [930, "#a8261e"],
    [955, "#160c08"],
  ].forEach(([x, c]) => line(I.back, `M${x},${843} l14,-0.5`, c, 2.4, { opacity: 0.8 }));
  const ink = shape(
    I.back,
    "M1020,850 C1012,850 1010,834 1016,828 L1024,828 C1030,834 1028,850 1020,850 Z",
    "#2a1a12",
    { w: 1.6 },
  ); // ink horn
  const cd = candle(I.back, defs, 1000, 846, 56);
  const flameXY = [1000, 846 - 56 - 18];
  return { I, L, am, h, hailG, cd, flameXY };
}
