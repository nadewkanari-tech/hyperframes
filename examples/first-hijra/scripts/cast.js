/* eslint-disable no-unused-vars -- a library inlined into each scene by build.py; its functions are used there, not here */
// ---- the cast: one look per character, used in every scene.
// The Companions and the Meccan envoys are drawn without facial features (faceless: true).
const CAST = {
  jafar: {
    kind: "man",
    robe: true,
    cloth: "#efe6d2",
    turban: "#f4efe4",
    tail: true,
    faceless: true,
    skin: "#9a6a48",
    tibeb: false,
    sash: "#7a5a3a",
  },
  husband: {
    kind: "man",
    robe: true,
    cloth: "#8a6a4a",
    turban: "#d8c8a8",
    faceless: true,
    skin: "#8a5a3e",
    tibeb: false,
    sash: "#4a3424",
  },
  wife: {
    kind: "woman",
    cloth: "#4a5a7a",
    scarf: "#2f3a5a",
    faceless: true,
    skin: "#9a6a48",
    tibeb: false,
  },
  child: { kind: "girl", dress: "#c87a4a", faceless: true, skin: "#9a6a48" },
  widow: {
    kind: "woman",
    cloth: "#7a4a4a",
    scarf: "#5a2a2a",
    faceless: true,
    skin: "#8a5a3e",
    tibeb: false,
  },
  king: {
    kind: "man",
    robe: true,
    cloth: "#f4efe6",
    cape: "#7a1f3a",
    crown: true,
    beard: "#2a1a14",
    sash: "#e0b84a",
    skin: "#6e4230",
  },
  envoyA: {
    kind: "man",
    robe: true,
    cloth: "#5a2a6a",
    turban: "#c8a04a",
    faceless: true,
    skin: "#9a6a48",
    tibeb: false,
    sash: "#c8a04a",
  },
  envoyB: {
    kind: "man",
    robe: true,
    cloth: "#2a4a6a",
    turban: "#a04a3a",
    faceless: true,
    skin: "#8a5a3e",
    tibeb: false,
    sash: "#a04a3a",
  },
  guard: { kind: "man", skin: "#6e4230", beard: "#2a1a14" },
  aksumite: { kind: "woman", cloth: "#f2ece0", skin: "#6e4230" },
  aksumBoy: { kind: "boy", shirt: "#e8dcc4", shorts: "#6a4a2a", skin: "#6e4230" },
};
function cast(g, who, H) {
  return drawHuman(g, Object.assign({ H }, CAST[who]));
}
// a staff with a cross on top (the king's), or a plain walking stick
function staff(hand, len, cross) {
  const s = el("g", {}, hand);
  el(
    "path",
    {
      d: `M0,${-len * 0.55} L0,${len * 0.45}`,
      stroke: "#6a4a2a",
      "stroke-width": 7,
      "stroke-linecap": "round",
    },
    s,
  );
  if (cross) {
    el(
      "path",
      {
        d: `M0,${-len * 0.55 - 34} L0,${-len * 0.55 + 6} M-16,${-len * 0.55 - 18} L16,${-len * 0.55 - 18}`,
        stroke: "#e0b84a",
        "stroke-width": 7,
        "stroke-linecap": "round",
      },
      s,
    );
    el(
      "circle",
      { cx: 0, cy: -len * 0.55 - 18, r: 5, fill: "#c8403a", stroke: OUT, "stroke-width": 1.5 },
      s,
    );
  }
  return s;
}

// ---- the royal hall of Aksum: stone walls, Aksumite pillars, crimson hangings, window light, the throne
function drawCourt(g, floorY) {
  const G = el("g", {}, g);
  el("rect", { x: -300, y: -300, width: 1700, height: floorY + 300, fill: "#c9a982" }, G);
  el(
    "rect",
    {
      x: -300,
      y: -300,
      width: 1700,
      height: floorY + 300,
      fill: `url(#${FX}-hatch)`,
      opacity: 0.5,
    },
    G,
  );
  // courses of stone
  for (let y = 200; y < floorY; y += 90)
    el("path", { d: `M-300,${y} L1400,${y + 6}`, stroke: "#a8875e", "stroke-width": 3 }, G);
  // high windows with falling light
  [
    [260, 360],
    [820, 340],
  ].forEach(([x, y]) => {
    el(
      "path",
      {
        d: `M${x - 60},${y + 160} L${x - 60},${y} Q${x},${y - 70} ${x + 60},${y} L${x + 60},${y + 160} Z`,
        fill: "#fff2c8",
        stroke: OUT,
        "stroke-width": 4,
      },
      G,
    );
    el(
      "path",
      {
        d: `M${x - 60},${y + 160} L${x + 60},${y + 160} L${x + 280},${floorY + 40} L${x - 80},${floorY + 40} Z`,
        fill: "#fff2c8",
        opacity: 0.22,
      },
      G,
    );
  });
  // crimson hangings with gold borders
  [
    [-40, 120],
    [960, 120],
  ].forEach(([x, w]) => {
    el(
      "path",
      {
        d: `M${x},-100 L${x + w},-100 L${x + w},${floorY - 40} C${x + w * 0.7},${floorY - 70} ${x + w * 0.3},${floorY - 10} ${x},${floorY - 40} Z`,
        fill: "#8a2438",
        stroke: OUT,
        "stroke-width": 4,
      },
      G,
    );
    el(
      "path",
      {
        d: `M${x + 14},-100 L${x + 14},${floorY - 46} M${x + w - 14},-100 L${x + w - 14},${floorY - 46}`,
        stroke: "#e0b84a",
        "stroke-width": 6,
      },
      G,
    );
  });
  // pillars with stepped Aksumite capitals
  [140, 540, 940].forEach((x) => {
    el(
      "path",
      {
        d: `M${x - 44},${floorY} L${x - 40},200 L${x + 40},200 L${x + 44},${floorY} Z`,
        fill: "#b8966c",
        stroke: OUT,
        "stroke-width": 4,
      },
      G,
    );
    el(
      "path",
      {
        d: `M${x + 10},${floorY} L${x + 12},200 L${x + 40},200 L${x + 44},${floorY} Z`,
        fill: `url(#${FX}-hatch)`,
      },
      G,
    );
    el(
      "path",
      {
        d: `M${x - 70},200 L${x - 70},170 L${x - 56},170 L${x - 56},150 L${x + 56},150 L${x + 56},170 L${x + 70},170 L${x + 70},200 Z`,
        fill: "#a8875e",
        stroke: OUT,
        "stroke-width": 4,
      },
      G,
    );
  });
  // floor and carpet
  el(
    "rect",
    {
      x: -300,
      y: floorY,
      width: 1700,
      height: 900,
      fill: "#8a6a48",
      stroke: OUT,
      "stroke-width": 4,
    },
    G,
  );
  el(
    "path",
    {
      d: `M-300,${floorY + 70} L1400,${floorY + 70} M-300,${floorY + 170} L1400,${floorY + 170}`,
      stroke: "#6e5236",
      "stroke-width": 3,
    },
    G,
  );
  el(
    "path",
    {
      d: `M120,${floorY + 4} L1000,${floorY + 4} L1120,${floorY + 300} L0,${floorY + 300} Z`,
      fill: "#9a2a3a",
      stroke: OUT,
      "stroke-width": 3.5,
    },
    G,
  );
  el(
    "path",
    {
      d: `M140,${floorY + 20} L980,${floorY + 20} L1090,${floorY + 280} L30,${floorY + 280} Z`,
      fill: "none",
      stroke: "#e0b84a",
      "stroke-width": 5,
    },
    G,
  );
  // the throne: carved wood and gold, on a dais
  const T = el("g", {}, G);
  el(
    "path",
    {
      d: `M40,${floorY} L40,${floorY - 30} L360,${floorY - 30} L360,${floorY} Z`,
      fill: "#7a5a3a",
      stroke: OUT,
      "stroke-width": 3.5,
    },
    T,
  );
  el(
    "path",
    {
      d: `M110,${floorY - 30} L110,${floorY - 520} Q200,${floorY - 600} 290,${floorY - 520} L290,${floorY - 30} Z`,
      fill: "#6a3a22",
      stroke: OUT,
      "stroke-width": 4,
    },
    T,
  );
  el(
    "path",
    {
      d: `M130,${floorY - 60} L130,${floorY - 500} Q200,${floorY - 566} 270,${floorY - 500} L270,${floorY - 60}`,
      fill: "none",
      stroke: "#e0b84a",
      "stroke-width": 6,
    },
    T,
  );
  el(
    "path",
    {
      d: `M200,${floorY - 590} L200,${floorY - 640} M178,${floorY - 618} L222,${floorY - 618}`,
      stroke: "#e0b84a",
      "stroke-width": 8,
      "stroke-linecap": "round",
    },
    T,
  );
  return G;
}
// leather gifts: a rolled hide tied with straps
function hide(g, x, y, s, c) {
  const H = el("g", { transform: `translate(${x},${y}) scale(${s})` }, g);
  el(
    "path",
    {
      d: "M-60,-22 C-62,-34 60,-34 62,-22 L62,22 C60,34 -62,34 -60,22 Z",
      fill: c || "#9a6a3a",
      stroke: OUT,
      "stroke-width": 3,
    },
    H,
  );
  el(
    "ellipse",
    { cx: 60, cy: 0, rx: 10, ry: 22, fill: "#7a4a24", stroke: OUT, "stroke-width": 2.5 },
    H,
  );
  el("path", { d: "M-30,-28 L-30,28 M20,-28 L20,28", stroke: "#4a2a14", "stroke-width": 5 }, H);
  return H;
}
