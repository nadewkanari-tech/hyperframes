/* eslint-disable no-unused-vars -- inlined by build.py */
// rim light crescent for a fixed path (from The Ninth Eye)
function rim(parent, defs, d, color, ang, px = 5, opacity = 0.9, transform) {
  const a = (ang * Math.PI) / 180,
    vx = -Math.cos(a) * px,
    vy = -Math.sin(a) * px;
  const id = uid("m");
  const m = el(
    "mask",
    { id, maskUnits: "userSpaceOnUse", x: -6000, y: -6000, width: 12000, height: 12000 },
    defs,
  );
  const host = transform ? el("g", { transform }, m) : m;
  el("path", { d, fill: "#fff" }, host);
  el("path", { d, fill: "#000", transform: `translate(${vx.toFixed(2)},${vy.toFixed(2)})` }, host);
  return el("path", { d, fill: color, mask: `url(#${id})`, opacity }, parent);
}
// ---------- light: every costume is one base colour; a scene's light turns it into lit / shade / rim
// L = { ang (degrees light comes FROM: 0 right, -90 above), key [r,g,b], amb [r,g,b], rim "#hex", rimOn }
const LIGHTS = {
  day: { ang: -50, key: [1.04, 1.0, 0.92], amb: [0.5, 0.5, 0.62], rim: "#fff2cf", rimOn: true },
  gold: { ang: -20, key: [1.16, 0.92, 0.68], amb: [0.42, 0.36, 0.5], rim: "#ffd08a", rimOn: true },
  dusk: { ang: 160, key: [1.0, 0.66, 0.52], amb: [0.3, 0.27, 0.42], rim: "#ff9a62", rimOn: true },
  moon: { ang: -140, key: [0.46, 0.56, 0.82], amb: [0.16, 0.18, 0.3], rim: "#a9c4ff", rimOn: true },
  torch: { ang: -10, key: [1.18, 0.78, 0.48], amb: [0.2, 0.15, 0.22], rim: "#ffb35a", rimOn: true },
  church: { ang: -60, key: [1.12, 0.94, 0.72], amb: [0.3, 0.24, 0.3], rim: "#ffe0a0", rimOn: true },
  dawn: { ang: -15, key: [1.06, 0.86, 0.78], amb: [0.42, 0.4, 0.56], rim: "#ffd9b0", rimOn: true },
};
function hexRGB(h) {
  return [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
}
function rgbHex(c) {
  return (
    "#" +
    c
      .map((v) =>
        Math.round(clamp(v, 0, 255))
          .toString(16)
          .padStart(2, "0"),
      )
      .join("")
  );
}
function tint(base, m) {
  const c = hexRGB(base);
  return rgbHex(c.map((v, i) => v * m[i]));
}
function tone(base, L) {
  return [tint(base, L.key), tint(base, L.amb)];
}
function mixHex(a, b, t) {
  const A = hexRGB(a),
    B = hexRGB(b);
  return rgbHex(A.map((v, i) => lerp(v, B[i], clamp(t))));
}
// rim light crescent (shape minus itself shifted away from the light), on a mask that can be re-pathed every frame
function rimLive(parent, defs, color, ang, px, op) {
  const a = (ang * Math.PI) / 180,
    vx = -Math.cos(a) * px,
    vy = -Math.sin(a) * px;
  const id = uid("m");
  const m = el(
    "mask",
    { id, maskUnits: "userSpaceOnUse", x: -6000, y: -6000, width: 12000, height: 12000 },
    defs,
  );
  const a1 = el("path", { fill: "#fff" }, m);
  const a2 = el(
    "path",
    { fill: "#000", transform: `translate(${vx.toFixed(2)},${vy.toFixed(2)})` },
    m,
  );
  const r = el("path", { fill: color, mask: `url(#${id})`, opacity: op }, parent);
  return (d) => {
    a1.setAttribute("d", d);
    a2.setAttribute("d", d);
    r.setAttribute("d", d);
  };
}
// a live cel part whose outline changes every frame: fill (two-tone, curved terminator), texture, rim, outline
function livePart(parent, defs, cols, L, opts = {}) {
  const g = grp(parent);
  const fill = el(
    "path",
    { fill: celR(defs, cols[0], cols[1], L.ang, opts.split || 0.6, 0.05, opts.reach || 0.42) },
    g,
  );
  const tex =
    opts.tex === false
      ? null
      : el("path", { fill: "#000", filter: `url(#${FX}-tex)`, opacity: opts.texOp || 0.2 }, g);
  const inner = grp(g);
  const cid = uid("c");
  const clipP = el("path", {}, el("clipPath", { id: cid }, defs));
  inner.setAttribute("clip-path", `url(#${cid})`);
  const rimSet =
    L.rimOn && opts.rim !== false
      ? rimLive(g, defs, L.rim, L.ang, opts.rimPx || 5, opts.rimOp || 0.8)
      : null;
  const out = el(
    "path",
    { fill: "none", stroke: INK, "stroke-width": opts.w || 3.2, "stroke-linejoin": "round" },
    g,
  );
  return {
    g,
    inner,
    set(d) {
      fill.setAttribute("d", d);
      if (tex) tex.setAttribute("d", d);
      clipP.setAttribute("d", d);
      if (rimSet) rimSet(d);
      out.setAttribute("d", d);
    },
  };
}
// a limb drawn as round-capped strokes: ink outline, cloth/skin fill, a shade stripe away from the light, a rim stripe toward it
function limb(parent, L, col, w) {
  const g = grp(parent);
  const [lit, sh] = tone(col, L);
  const mk = (sw, c, o) =>
    el(
      "path",
      {
        fill: "none",
        stroke: c,
        "stroke-width": sw,
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        opacity: o,
      },
      g,
    );
  const o = mk(w + 6.4, INK, 1),
    f = mk(w, lit, 1),
    s = mk(w * 0.42, sh, 0.85),
    r = mk(2.6, L.rim, L.rimOn ? 0.75 : 0);
  const a = (L.ang * Math.PI) / 180,
    ox = -Math.cos(a),
    oy = -Math.sin(a);
  return {
    g,
    set(pts) {
      const P = (dx, dy) =>
        "M" + pts.map((p) => `${(p[0] + dx).toFixed(1)},${(p[1] + dy).toFixed(1)}`).join(" L");
      o.setAttribute("d", P(0, 0));
      f.setAttribute("d", P(0, 0));
      s.setAttribute("d", P(ox * w * 0.26, oy * w * 0.26));
      r.setAttribute("d", P(-ox * w * 0.36, -oy * w * 0.36));
    },
  };
}
const V2 = (a, l) => [Math.sin((a * Math.PI) / 180) * l, Math.cos((a * Math.PI) / 180) * l]; // angle from straight down, + = forward
const add2 = (p, q) => [p[0] + q[0], p[1] + q[1]];
function hull(pts) {
  const P = pts.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  const cr = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
  const lo = [],
    up = [];
  for (const p of P) {
    while (lo.length >= 2 && cr(lo[lo.length - 2], lo[lo.length - 1], p) <= 0) lo.pop();
    lo.push(p);
  }
  for (const p of P.slice().reverse()) {
    while (up.length >= 2 && cr(up[up.length - 2], up[up.length - 1], p) <= 0) up.pop();
    up.push(p);
  }
  return lo.slice(0, -1).concat(up.slice(0, -1));
}
function polyD(pts, closed = true) {
  return (
    "M" + pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" L") + (closed ? " Z" : "")
  );
}

// ---------- the cast: one base colour per piece of clothing, fixed for the whole film
const SKIN = {
  yek: "#8e5536",
  old: "#7e4a30",
  soldier: "#7a4528",
  light: "#9a6040",
  dark: "#5e341e",
};
const TIBEB = ["#b8322a", "#2f7a4f", "#d9a43a"];
const COSTUMES = {
  // Yekuno Amlak: white kemis with a red-green-gold tibeb hem, green cloak with a gold border, red sash, short dark beard, natural hair
  yek: {
    skin: SKIN.yek,
    tunic: "#ece3cf",
    skirt: 128,
    tibeb: TIBEB,
    cloak: "#2f6a45",
    cloakEdge: "#d9a840",
    sash: "#8a2a22",
    hair: "afro",
    hairC: "#1c120e",
    beard: "short",
    beardC: "#1c120e",
    age: 0,
    sleeves: "long",
    legs: "skin",
    feet: "#5a3a22",
  },
  // the Zagwe king: purple robe with gold crosses, grey beard, domed gold crown
  zag: {
    skin: SKIN.old,
    tunic: "#5a2a6e",
    skirt: 150,
    tibeb: ["#d9a43a", "#d9a43a", "#3a1640"],
    cloak: "#3e1c4e",
    cloakEdge: "#d9a840",
    sash: "#d9a43a",
    hair: "short",
    hairC: "#3a3434",
    beard: "grey",
    beardC: "#b7b0a6",
    age: 1,
    sleeves: "long",
    legs: "skin",
    feet: "#3a2416",
    crown: "dome",
    crosses: true,
  },
  // the abbot Iyasus Mo'a: ochre habit, round monk's cap, white beard
  abbot: {
    skin: SKIN.old,
    tunic: "#b8862e",
    skirt: 150,
    tibeb: ["#7a4a1a", "#7a4a1a", "#7a4a1a"],
    cloak: "#8a5e22",
    cloakEdge: "#6a4012",
    sash: "#6a4012",
    hair: "qob",
    hairC: "#c99a3a",
    beard: "white",
    beardC: "#e8e0d2",
    age: 1,
    sleeves: "long",
    legs: "skin",
    feet: "#4a3020",
  },
  // priests: white turban and gabi with a blue hem
  priest: {
    skin: SKIN.light,
    tunic: "#efe8da",
    skirt: 150,
    tibeb: ["#2c4f8a", "#d9a43a", "#2c4f8a"],
    cloak: "#e6dfd0",
    cloakEdge: "#2c4f8a",
    sash: "#2c4f8a",
    hair: "turban",
    hairC: "#f4efe4",
    beard: "black",
    beardC: "#1e1612",
    age: 0.5,
    sleeves: "long",
    legs: "skin",
    feet: "#4a3020",
  },
  monk: {
    skin: SKIN.dark,
    tunic: "#c49a48",
    skirt: 150,
    tibeb: ["#7a4a1a", "#7a4a1a", "#7a4a1a"],
    cloak: null,
    sash: "#6a4012",
    hair: "qob",
    hairC: "#d0a850",
    beard: "black",
    beardC: "#1e1612",
    age: 0.3,
    sleeves: "long",
    legs: "skin",
    feet: "#4a3020",
  },
  // soldiers: short tunic; the sash says the side (green: Yekuno's men, purple: the Zagwe)
  solG: {
    skin: SKIN.soldier,
    tunic: "#e6dcc6",
    skirt: 70,
    tibeb: ["#2f7a4f", "#2f7a4f", "#d9a43a"],
    cloak: null,
    sash: "#2f7a4f",
    hair: "short",
    hairC: "#1a110d",
    beard: "black",
    beardC: "#1a110d",
    age: 0,
    sleeves: "short",
    legs: "skin",
    feet: "#5a3a22",
  },
  solP: {
    skin: SKIN.dark,
    tunic: "#d8cfbb",
    skirt: 70,
    tibeb: ["#5a2a6e", "#5a2a6e", "#d9a43a"],
    cloak: null,
    sash: "#5a2a6e",
    hair: "short",
    hairC: "#1a110d",
    beard: "black",
    beardC: "#1a110d",
    age: 0,
    sleeves: "short",
    legs: "skin",
    feet: "#3a2416",
    cap: "#5a2a6e",
  },
  // the men of Shewa and the sultan's riders: white turban, indigo robe
  shewa: {
    skin: SKIN.dark,
    tunic: "#2e3f6e",
    skirt: 110,
    tibeb: ["#e6dcc6", "#e6dcc6", "#d9a43a"],
    cloak: "#e8e2d4",
    cloakEdge: "#2e3f6e",
    sash: "#e8e2d4",
    hair: "turban",
    hairC: "#f2ede2",
    beard: "black",
    beardC: "#1a110d",
    age: 0.2,
    sleeves: "long",
    legs: "skin",
    feet: "#3a2416",
  },
  lord: {
    skin: SKIN.light,
    tunic: "#e9e0ca",
    skirt: 128,
    tibeb: ["#2c4f8a", "#d9a43a", "#b8322a"],
    cloak: "#7a2a22",
    cloakEdge: "#d9a840",
    sash: "#2c4f8a",
    hair: "afro",
    hairC: "#241812",
    beard: "black",
    beardC: "#241812",
    age: 0.6,
    sleeves: "long",
    legs: "skin",
    feet: "#4a3020",
  },
  mason: {
    skin: SKIN.dark,
    tunic: "#cdbf9e",
    skirt: 62,
    tibeb: ["#8a6a3a", "#8a6a3a", "#8a6a3a"],
    cloak: null,
    sash: "#8a6a3a",
    hair: "short",
    hairC: "#1a110d",
    beard: "none",
    beardC: "#1a110d",
    age: 0,
    sleeves: "none",
    legs: "skin",
    feet: "#3a2416",
  },
  scribe: {
    skin: SKIN.old,
    tunic: "#efe6d4",
    skirt: 150,
    tibeb: TIBEB,
    cloak: "#e4dccb",
    cloakEdge: "#b8322a",
    sash: "#b8322a",
    hair: "turban",
    hairC: "#f4efe4",
    beard: "grey",
    beardC: "#d8d0c4",
    age: 1,
    sleeves: "long",
    legs: "skin",
    feet: "#4a3020",
  },
};

// ---------- props, drawn in the hand's frame (x along the hand's pointing direction)
function propDraw(g, defs, L, kind) {
  const steel = tone("#cfd6de", L),
    gold = tone("#e0b04a", L),
    wood = tone("#7a5232", L),
    hide = tone("#b07a48", L);
  if (kind === "sword") {
    // a long, slightly curved blade; the hilt in the fist
    shape(g, "M-14,-4 L14,-4 L14,4 L-14,4 Z", wood[1], { w: 2 });
    shape(g, "M10,-12 L16,-12 L16,12 L10,12 Z", gold[0], { w: 2 });
    const b = "M16,-4 C70,-10 130,-18 178,-40 C140,-12 80,0 16,4 Z";
    shape(g, b, celR(defs, steel[0], steel[1], L.ang, 0.55), { w: 2.4 });
    line(g, "M20,-1 C80,-6 130,-14 170,-34", "#ffffff", 1.4, { opacity: 0.7 });
  } else if (kind === "spear") {
    line(g, "M-120,0 L190,0", INK, 9);
    line(g, "M-120,0 L190,0", wood[0], 5);
    shape(
      g,
      "M186,-7 C205,-6 222,-2 236,0 C222,2 205,6 186,7 Z",
      celR(defs, steel[0], steel[1], L.ang, 0.55),
      { w: 2.2 },
    );
  } else if (kind === "cross") {
    line(g, "M0,0 L46,0", INK, 7);
    line(g, "M0,0 L46,0", gold[1], 4);
    const c = "M46,-4 L58,-4 L58,-16 L66,-16 L66,-4 L78,-4 L78,4 L66,4 L66,16 L58,16 L58,4 L46,4 Z";
    shape(
      g,
      `M62,-22 C70,-22 74,-16 74,-8 L82,-8 C90,-8 92,8 82,8 L74,8 C74,16 70,22 62,22 C54,22 50,16 50,8 L42,8 C34,8 34,-8 42,-8 L50,-8 C50,-16 54,-22 62,-22 Z`,
      celR(defs, gold[0], gold[1], L.ang, 0.55),
      { w: 2.2 },
    );
    el("circle", { cx: 62, cy: 0, r: 6, fill: "none", stroke: INK, "stroke-width": 2 }, g);
  } else if (kind === "staff") {
    line(g, "M-150,0 L120,0", INK, 9);
    line(g, "M-150,0 L120,0", wood[0], 5);
    shape(g, "M120,-10 C134,-12 140,0 134,10 C128,16 118,12 120,0 Z", gold[0], { w: 2 });
  } else if (kind === "torch") {
    line(g, "M-20,0 L60,0", INK, 11);
    line(g, "M-20,0 L60,0", wood[0], 7);
    shape(g, "M54,-9 L72,-11 L72,11 L54,9 Z", hide[1], { w: 2 });
  } else if (kind === "sistrum") {
    line(g, "M0,0 L30,0", INK, 6);
    line(g, "M0,0 L30,0", gold[1], 3);
    shape(g, "M30,-14 C60,-20 70,0 60,10 L30,14", "none", { w: 4 });
    line(g, "M30,-14 C60,-20 70,0 60,10 L30,14", gold[0], 2.4);
    [-6, 2, 9].forEach((y) => line(g, `M36,${y} L58,${y}`, gold[0], 2));
  } else if (kind === "book") {
    shape(g, "M-4,-30 L40,-34 L40,30 L-4,30 Z", tone("#6a2a1e", L)[0], { w: 2.4 });
    line(g, "M4,-26 L34,-29", gold[0], 2);
  } else if (kind === "pen") {
    line(g, "M-6,-22 L12,10", "#6b4524", 3.2);
  } else if (kind === "mallet") {
    line(g, "M-10,0 L52,0", INK, 9);
    line(g, "M-10,0 L52,0", wood[0], 5);
    shape(g, "M46,-16 L70,-16 L70,16 L46,16 Z", celR(defs, wood[0], wood[1], L.ang, 0.6), {
      w: 2.4,
    });
  } else if (kind === "chisel") {
    line(g, "M-6,0 L44,0", INK, 8);
    line(g, "M-6,0 L44,0", steel[1], 4.4);
    line(g, "M30,0 L44,0", steel[0], 3);
  } else if (kind === "crown") {
    crownDraw(g, defs, L, "yek", 0, 0, 0.9);
  } else if (kind === "baby") {
    // a swaddled baby in a white netela with a blue-gold border, head toward the hand's thumb side
    const cloth = tone("#f1e9d8", L);
    const d =
      "M-30,-18 C-10,-30 40,-30 62,-16 C74,-6 70,12 54,18 C30,26 -10,24 -28,12 C-38,4 -38,-10 -30,-18 Z";
    shape(g, d, celR(defs, cloth[0], cloth[1], L.ang, 0.6), { w: 2.4 });
    line(g, "M-20,14 C10,22 40,20 58,12", tone("#2c4f8a", L)[0], 3);
    line(g, "M-18,10 C10,18 40,16 56,8", tone("#d9a43a", L)[0], 1.8);
    const sk = tone("#7a4a30", L);
    const h = "M52,-20 C64,-30 84,-26 86,-10 C88,4 76,12 64,10 C54,8 46,-6 52,-20 Z";
    shape(g, h, celR(defs, sk[0], sk[1], L.ang, 0.6), { w: 2.2 });
    shape(g, "M56,-22 C66,-32 84,-28 86,-14 C76,-22 66,-22 56,-22 Z", tone("#1c120e", L)[0], {
      w: 1.6,
    });
    line(g, "M72,-8 C75,-6 78,-6 80,-8", INK, 1.4);
    line(g, "M76,0 C78,1 80,1 81,0", INK, 1.2);
  } else if (kind === "ring") {
    el("circle", { cx: 10, cy: -6, r: 7, fill: "none", stroke: INK, "stroke-width": 5.4 }, g);
    el("circle", { cx: 10, cy: -6, r: 7, fill: "none", stroke: gold[0], "stroke-width": 3 }, g);
    el("circle", { cx: 10, cy: -14, r: 3.4, fill: "#c0303a", stroke: INK, "stroke-width": 1.2 }, g);
    el("circle", { cx: 9, cy: -15, r: 1, fill: "#fff", opacity: 0.9 }, g);
  } else if (kind === "scroll") {
    shape(g, "M-6,-34 L30,-34 L30,30 L-6,30 Z", tone("#e9d9b0", L)[0], { w: 2.2 });
    [-22, -12, -2, 8, 18].forEach((y) => line(g, `M2,${y} L24,${y}`, INK, 1.2, { opacity: 0.5 }));
    line(g, "M-10,-36 L34,-36", wood[0], 6);
    line(g, "M-10,32 L34,32", wood[0], 6);
  }
}
function shieldDraw(g, defs, L, col = "#b07a48") {
  const h = tone(col, L);
  const d =
    "M0,-58 C34,-58 52,-30 52,0 C52,30 34,58 0,58 C-34,58 -52,30 -52,0 C-52,-30 -34,-58 0,-58 Z";
  shape(g, d, celR(defs, h[0], h[1], L.ang, 0.58), { w: 3 });
  texture(g, d, "mottle", 0.4);
  el(
    "circle",
    { cx: 0, cy: 0, r: 14, fill: tone("#d9a43a", L)[0], stroke: INK, "stroke-width": 2.4 },
    g,
  );
  [22, 38].forEach((r) =>
    el(
      "circle",
      { cx: 0, cy: 0, r, fill: "none", stroke: h[1], "stroke-width": 2, opacity: 0.8 },
      g,
    ),
  );
  if (L.rimOn) rim(g, defs, d, L.rim, L.ang, 4, 0.8);
}
// crowns, in head space (Haile's head coordinates: the head top is near y=-345)
function crownDraw(g, defs, L, kind, x = 0, y = 0, s = 1) {
  const c = grp(g, { transform: `translate(${x},${y}) scale(${s})` });
  const gold = tone("#e3b54c", L);
  if (kind === "queen") {
    // Makeda: a gold diadem rising to a point at the front, a red stone, gold drops on the brow
    const d = "M-30,0 L-32,-14 L-14,-22 L4,-44 L18,-24 L34,-16 L32,0 Z";
    shape(c, d, celR(defs, gold[0], gold[1], L.ang, 0.55), { w: 2.4 });
    el(
      "ellipse",
      { cx: 4, cy: -20, rx: 4.6, ry: 6, fill: "#c0303a", stroke: INK, "stroke-width": 1.4 },
      c,
    );
    el("circle", { cx: 3, cy: -23, r: 1.4, fill: "#fff", opacity: 0.8 }, c);
    [-20, -8, 20].forEach((xx) =>
      el("circle", { cx: xx, cy: 4, r: 2.6, fill: gold[0], stroke: INK, "stroke-width": 1 }, c),
    );
    if (L.rimOn) rim(c, defs, d, L.rim, L.ang, 3, 0.9);
    return c;
  }
  if (kind === "sol") {
    // Solomon: a broad gold crown of seven points, each tipped with a pearl
    const d =
      "M-34,0 L-38,-34 L-26,-20 L-16,-42 L-6,-22 L4,-46 L14,-22 L24,-42 L32,-20 L40,-34 L36,0 Z";
    shape(c, d, celR(defs, gold[0], gold[1], L.ang, 0.55), { w: 2.6 });
    line(c, "M-34,-8 L36,-8", INK, 1.6, { opacity: 0.7 });
    [
      [-38, -34],
      [-16, -42],
      [4, -46],
      [24, -42],
      [40, -34],
    ].forEach(([x, y]) =>
      el(
        "circle",
        { cx: x, cy: y - 3, r: 4, fill: "#f6efe0", stroke: INK, "stroke-width": 1.4 },
        c,
      ),
    );
    [-18, 4, 24].forEach((xx, i) =>
      el(
        "circle",
        {
          cx: xx,
          cy: -2 - 6,
          r: 3.4,
          fill: i === 1 ? "#2c4f8a" : "#c0303a",
          stroke: INK,
          "stroke-width": 1.2,
        },
        c,
      ),
    );
    if (L.rimOn) rim(c, defs, d, L.rim, L.ang, 3, 0.9);
    return c;
  }
  if (kind === "dome") {
    const d = "M-34,0 C-36,-30 -20,-52 0,-54 C20,-52 36,-30 34,0 Z";
    shape(c, d, celR(defs, gold[0], gold[1], L.ang, 0.55), { w: 2.6 });
    line(c, "M-34,-6 L34,-6", INK, 2);
    [-20, 0, 20].forEach((xx) =>
      el("circle", { cx: xx, cy: -22, r: 4, fill: "#b8322a", stroke: INK, "stroke-width": 1.4 }, c),
    );
    shape(
      c,
      "M-3,-54 L3,-54 L3,-68 L9,-68 L9,-74 L3,-74 L3,-80 L-3,-80 L-3,-74 L-9,-74 L-9,-68 L-3,-68 Z",
      gold[0],
      { w: 1.8 },
    );
    if (L.rimOn) rim(c, defs, d, L.rim, L.ang, 3, 0.9);
  } else {
    // Yekuno's crown: a tall gold band in three tiers with a cross on top (the Solomonic crown, later shape)
    const d = "M-30,0 L-34,-30 C-30,-46 -18,-56 0,-58 C18,-56 30,-46 34,-30 L30,0 Z";
    shape(c, d, celR(defs, gold[0], gold[1], L.ang, 0.55), { w: 2.6 });
    [-10, -24, -38].forEach((yy) =>
      line(c, `M-31,${yy} C-10,${yy - 4} 10,${yy - 4} 31,${yy}`, INK, 1.6, { opacity: 0.8 }),
    );
    [-18, 0, 18].forEach((xx, i) =>
      el(
        "circle",
        {
          cx: xx,
          cy: -17,
          r: 3.6,
          fill: i === 1 ? "#2f7a4f" : "#b8322a",
          stroke: INK,
          "stroke-width": 1.2,
        },
        c,
      ),
    );
    shape(
      c,
      "M-3,-58 L3,-58 L3,-74 L10,-74 L10,-80 L3,-80 L3,-88 L-3,-88 L-3,-80 L-10,-80 L-10,-74 L-3,-74 Z",
      gold[0],
      { w: 1.8 },
    );
    if (L.rimOn) rim(c, defs, d, L.rim, L.ang, 3, 0.9);
  }
  return c;
}

// ---------- the head, in profile facing right (Haile's construction, in his coordinates; pivot (4,-262))
function headDraw(parent, defs, L, C) {
  const skin = tone(C.skin, L),
    hair = tone(C.hairC, L),
    beard = tone(C.beardC, L);
  const head = grp(parent);
  const back = grp(head); // hair behind the head
  const headD =
    "M-30,-282 C-38,-302 -34,-330 -12,-339 C10,-347 31,-337 35,-319 C37,-311 37,-306 41,-301 C46,-295 54,-288 52,-283 C49,-280 43,-281 41,-283 C43,-278 43,-274 40,-272 C42,-268 41,-265 38,-263 C37,-256 31,-250 21,-249 L2,-252 C-14,-258 -24,-268 -30,-282 Z";
  const puff = (cx, cy, rx, ry, n, seed) => {
    const R = rng(seed),
      pts = [];
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2,
        k = 1 + (R() - 0.5) * 0.12 + (i % 2 ? 0.05 : -0.03);
      pts.push([cx + Math.cos(a) * rx * k, cy + Math.sin(a) * ry * k]);
    }
    return crD(pts, true);
  };
  if (C.hair === "afro") {
    const d = puff(-10, -318, 42, 36, 22, 4);
    shape(back, d, celR(defs, hair[0], hair[1], L.ang, 0.66), { w: 2.4 });
    texture(back, d, "tex", 0.5);
  }
  if (C.hair === "shuruba") {
    // braids gathered at the nape and falling to the shoulders
    for (let i = 0; i < 7; i++) {
      const x0 = -34 + i * 3.5,
        y0 = -300 + i * 2;
      const pts = [];
      for (let k = 0; k <= 6; k++)
        pts.push([x0 - 8 - k * 2.2 + Math.sin(k + i) * 1.5, y0 + k * 13]);
      el(
        "path",
        { d: pfPath(pts, { size: 9, thinning: 0.3, end: { taper: 10 } }), fill: INK },
        back,
      );
      el(
        "path",
        {
          d: pfPath(pts, { size: 6.4, thinning: 0.3, end: { taper: 10 } }),
          fill: i % 2 ? hair[1] : hair[0],
        },
        back,
      );
    }
  }
  shape(head, headD, celR(defs, skin[0], skin[1], L.ang, 0.58, 0.05), { w: 2.4 });
  if (L.rimOn) rim(head, defs, headD, L.rim, L.ang, 2.6, 0.9);
  el(
    "path",
    { d: headD, fill: "none", stroke: INK, "stroke-width": 2.4, "stroke-linejoin": "round" },
    head,
  );
  if (C.age > 0.6) {
    line(head, "M14,-292 C20,-284 26,-280 30,-279", skin[1], 3, { opacity: 0.6 });
    line(head, "M8,-316 C16,-319 25,-319 31,-316", INK, 1, { opacity: 0.35 });
  }
  line(head, "M36,-300 C38,-296 40,-292 44,-290", INK, 1.1, { opacity: 0.45 }); // nostril line
  shape(head, "M-10,-301 C-19,-303 -21,-290 -12,-284 C-7,-288 -6,-297 -10,-301 Z", skin[1], {
    w: 1.8,
  }); // ear
  // hair on top (front part)
  if (C.hair === "afro") {
    // the front of the hair, over the brow line; curls as small dark dots, a soft sheen
    const d =
      "M24,-328 C22,-350 4,-358 -14,-356 C-32,-352 -44,-338 -46,-318 C-40,-324 -30,-330 -18,-332 C-4,-334 10,-332 24,-328 Z";
    shape(head, d, celR(defs, hair[0], hair[1], L.ang, 0.66), { w: 2 });
    const R = rng(31);
    for (let i = 0; i < 34; i++) {
      const a = Math.PI * (1.0 + R() * 1.0),
        rr = 14 + R() * 30;
      el(
        "circle",
        {
          cx: -10 + Math.cos(a) * rr,
          cy: -318 + Math.sin(a) * rr * 0.86,
          r: 1.6 + R() * 1.4,
          fill: hair[1],
          opacity: 0.55,
        },
        head,
      );
    }
    if (L.rimOn)
      el(
        "path",
        {
          d: "M-40,-340 C-28,-356 -6,-362 14,-354",
          fill: "none",
          stroke: L.rim,
          "stroke-width": 3,
          opacity: 0.35,
          "stroke-linecap": "round",
          filter: `url(#${FX}-blur3)`,
        },
        head,
      );
  } else if (C.hair === "short") {
    const d =
      "M22,-334 C14,-348 -8,-352 -24,-342 C-36,-332 -38,-312 -32,-296 C-26,-304 -22,-318 -10,-326 C0,-332 12,-334 22,-334 Z";
    shape(head, d, celR(defs, hair[0], hair[1], L.ang, 0.6), { w: 2 });
  } else if (C.hair === "turban") {
    const tur = tone(C.hairC, L);
    const turD =
      "M-38,-294 C-50,-330 -24,-364 8,-363 C35,-362 49,-342 41,-318 C24,-323 -8,-318 -38,-294 Z";
    shape(head, turD, celR(defs, tur[0], tur[1], L.ang - 30, 0.6, 0.05), { w: 2.4 });
    texture(head, turD, "tex", 0.18);
    [
      ["M-37,-305 C-20,-330 10,-345 40,-333", 0.55],
      ["M-31,-321 C-12,-344 14,-354 36,-346", 0.45],
      ["M-20,-343 C-6,-356 12,-360 27,-354", 0.4],
    ].forEach(([d, o]) => line(head, d, tur[1], 2.2, { opacity: o }));
    if (L.rimOn) rim(head, defs, turD, L.rim, L.ang - 30, 2.6, 0.9);
  } else if (C.hair === "qob") {
    const cap = tone(C.hairC, L);
    const d =
      "M-38,-298 C-44,-334 -16,-356 10,-354 C34,-352 46,-334 40,-312 C22,-318 -8,-316 -38,-298 Z";
    shape(head, d, celR(defs, cap[0], cap[1], L.ang, 0.58), { w: 2.4 });
    line(head, "M-36,-306 C-10,-322 18,-326 40,-318", cap[1], 3, { opacity: 0.7 });
    if (L.rimOn) rim(head, defs, d, L.rim, L.ang, 2.6, 0.85);
  }
  if (C.hair === "shuruba") {
    // cornrows from the brow back over the crown
    const d =
      "M26,-330 C22,-350 2,-358 -16,-355 C-34,-350 -44,-334 -42,-312 C-38,-300 -34,-292 -30,-286 C-30,-300 -26,-316 -14,-326 C-2,-334 12,-334 26,-330 Z";
    shape(head, d, celR(defs, hair[0], hair[1], L.ang, 0.62), { w: 2.2 });
    for (let i = 0; i < 6; i++) {
      const y = -332 + i * 4.5;
      line(
        head,
        `M${22 - i * 5},${y + 2} C${6 - i * 4},${y - 14 + i * 2} ${-20 - i * 2},${y - 14 + i * 4} ${-38 + i * 1},${y + 20 + i * 4}`,
        hair[1],
        1.6,
        { opacity: 0.8 },
      );
    }
    if (L.rimOn) rim(head, defs, d, L.rim, L.ang, 2.4, 0.7);
  }
  if (C.fem) {
    // earring and necklace in gold
    const g2 = tone("#e3b54c", L);
    el("circle", { cx: -12, cy: -280, r: 5, fill: "none", stroke: INK, "stroke-width": 3.4 }, head);
    el("circle", { cx: -12, cy: -280, r: 5, fill: "none", stroke: g2[0], "stroke-width": 2 }, head);
  }
  if (C.cap) {
    const cp = tone(C.cap, L);
    line(head, "M-34,-300 C-14,-318 14,-326 36,-322", INK, 9);
    line(head, "M-34,-300 C-14,-318 14,-326 36,-322", cp[0], 5.4);
  }
  // beard
  let beardD = null;
  if (C.beard === "short" || C.beard === "black")
    beardD =
      "M-6,-288 C2,-280 14,-276 30,-276 C36,-273 40,-268 39,-263 C40,-257 36,-250 27,-248 C16,-246 4,-250 -4,-256 C-10,-264 -11,-278 -6,-288 Z";
  else if (C.beard === "grey")
    beardD =
      "M-8,-288 C2,-279 14,-274 30,-275 C36,-272 40,-268 39,-262 C41,-252 37,-240 27,-236 C16,-233 4,-238 -6,-248 C-13,-258 -14,-276 -8,-288 Z";
  else if (C.beard === "white")
    beardD =
      "M-8,-288 C2,-279 14,-274 30,-275 C36,-272 40,-266 39,-256 C41,-240 34,-222 24,-214 C14,-210 4,-222 -4,-236 C-12,-252 -14,-276 -8,-288 Z";
  if (beardD) {
    shape(head, beardD, celR(defs, beard[0], beard[1], L.ang, 0.6, 0.05), { w: 2 });
    for (let i = 0; i < 4; i++)
      el(
        "path",
        {
          d: pfPath(
            [
              [2 + i * 10, -270],
              [6 + i * 9, -254],
            ],
            { size: 2.4, thinning: 0.7, start: { taper: 6 }, end: { taper: 6 } },
          ),
          fill: beard[1],
          opacity: 0.65,
        },
        head,
      );
    shape(head, "M30,-280 C36,-281 42,-280 44,-277 C41,-275 35,-275 29,-276 Z", beard[0], {
      w: 1.4,
    });
  }
  // mouth: a line, or open (shout)
  const mouth = el(
    "path",
    { fill: "#3a1410", stroke: INK, "stroke-width": 1.8, "stroke-linejoin": "round" },
    head,
  );
  // eye
  const eye = grp(head, { transform: "translate(26,-308) scale(1.18) translate(-26,308)" });
  el(
    "path",
    {
      d: "M14,-309 C20,-316 31,-316 36,-308 C30,-302 20,-302 14,-309 Z",
      fill: skin[1],
      opacity: 0.5,
    },
    eye,
  );
  shape(
    eye,
    "M17,-307 C22,-313 30,-313 34,-307 C30,-302 22,-302 17,-307 Z",
    tint("#efe4d0", L.key),
    { w: 1.6 },
  );
  const iris = el("circle", { cx: 28, cy: -307.5, r: 3.4, fill: "#170c08" }, eye);
  const glint = el("circle", { cx: 29.3, cy: -309, r: 1, fill: "#fff", opacity: 0.95 }, eye);
  const lid = el(
    "path",
    { fill: skin[1], stroke: INK, "stroke-width": 1.8, "stroke-linejoin": "round" },
    eye,
  );
  if (C.fem) line(eye, "M33,-311 L39,-315 M34.5,-309 L40,-311", INK, 1.5);
  const brow = el("path", { fill: C.age > 0.7 ? beard[1] : hair[1] }, head);
  const crownG = grp(head);
  if (C.crown) crownDraw(crownG, defs, L, C.crown, 4, -334, 1);
  return {
    head,
    crownG,
    set(st) {
      const b = clamp(st.blink || 0),
        lk = st.look || 0,
        lu = st.lookUp || 0,
        br = st.brow || 0; // -1 angry .. +1 worried
      const y0 = -313 + b * 8;
      lid.setAttribute(
        "d",
        `M15,-307.5 C21,${-315.5 + b} 30,${-315.5 + b} 35.5,-307.5 C30,${y0 + 0.5} 21,${y0 + 0.5} 15,-307.5 Z`,
      );
      iris.setAttribute("cx", 28 + lk * 3);
      iris.setAttribute("cy", -307.5 - lu * 1.6);
      glint.setAttribute("cx", 29.3 + lk * 3);
      glint.setAttribute("cy", -309 - lu * 1.6);
      brow.setAttribute(
        "d",
        pfPath(
          [
            [13, -316 - br * 2],
            [21, -321 + br * 1.5],
            [30, -321 + br * 0.5 - (br < 0 ? -br * 3 : 0)],
            [37, -316 + (br < 0 ? -br * 4 : -br * 2)],
          ],
          { size: 4.6, thinning: 0.4 },
        ),
      );
      const mo = clamp(st.mouth || 0);
      if (mo > 0.08)
        mouth.setAttribute(
          "d",
          `M32,-272 C36,-271 40,-271 43,-272 C42,${-272 + mo * 10} 37,${-271 + mo * 12} 33,${-271 + mo * 7} Z`,
        );
      else
        mouth.setAttribute(
          "d",
          `M34,-271 C37,${-270 + (st.smile || 0) * -2} 39,${-270 + (st.smile || 0) * -2} 41,-271`,
        );
      crownG.style.display = st.noCrown ? "none" : "";
    },
  };
}

// ---------- a person. Feet on y=0, facing right; set(P) poses it. Bones: thigh 84, shin 80, ankle 10, torso 124, neck 14,
// upper arm 64, forearm 60. Angles in degrees from straight down, + = forward (toward the facing side).
function person(parent, defs, L, costume, opts = {}) {
  const C = typeof costume === "string" ? COSTUMES[costume] : costume;
  const root = grp(parent);
  const TH = 84,
    SH = 80,
    AN = 10,
    TO = 124,
    UA = 64,
    FA = 60;
  const skinT = tone(C.skin, L);
  const lite = !!opts.lite;
  const Lp = lite ? { ...L, rimOn: false } : L;
  const shadow = el("ellipse", { cx: 0, cy: 2, rx: 70, ry: 10, fill: "#000", opacity: 0.28 }, root);
  const cloakG = grp(root);
  const cloak = C.cloak ? livePart(cloakG, defs, tone(C.cloak, L), Lp, { tex: !lite }) : null;
  const cloakEdge = C.cloak
    ? el(
        "path",
        {
          fill: "none",
          stroke: tone(C.cloakEdge, L)[0],
          "stroke-width": 5,
          "stroke-linecap": "round",
        },
        cloakG,
      )
    : null;
  const farArmG = grp(root),
    farLegG = grp(root),
    nearLegG = grp(root),
    bodyG = grp(root),
    headG = grp(root),
    mantleG = grp(root),
    nearArmG = grp(root);
  const dim = { key: L.key.map((v) => v * 0.78), amb: L.amb.map((v) => v * 0.8) };
  const Lfar = { ...Lp, key: dim.key, amb: dim.amb, rimOn: false };
  const legCol = C.legs === "skin" ? C.skin : C.legs;
  const farThigh = limb(farLegG, Lfar, legCol, 26),
    nearThigh = limb(nearLegG, Lp, legCol, 27);
  const footD = "M-6,-10 C4,-12 22,-8 30,-2 C32,2 28,4 20,4 L-8,4 C-12,2 -12,-6 -6,-10 Z";
  const farFoot = grp(farLegG),
    nearFoot = grp(nearLegG);
  shape(farFoot, footD, tone(C.feet, Lfar)[0], { w: 2.4 });
  shape(nearFoot, footD, celR(defs, ...tone(C.feet, L), L.ang, 0.6), { w: 2.4 });
  const body = livePart(bodyG, defs, tone(C.tunic, L), Lp, { tex: !lite, split: 0.58 });
  // tibeb band at the hem, folds, and (the Zagwe king) little gold crosses, inside the body's clip
  const hemLines = C.tibeb.map((c, i) =>
    el(
      "path",
      {
        fill: "none",
        stroke: tone(c, L)[0],
        "stroke-width": [7, 3.4, 2.2][i],
        "stroke-linecap": "butt",
      },
      body.inner,
    ),
  );
  const folds = [0, 1, 2].map(() =>
    el("path", { fill: tone(C.tunic, L)[1], opacity: 0.55 }, body.inner),
  );
  const crossG = C.crosses ? grp(body.inner) : null;
  if (crossG) {
    const R = rng(7);
    for (let i = 0; i < 40; i++) {
      const x = -90 + (i % 8) * 26 + (Math.floor(i / 8) % 2) * 13,
        y = -300 + Math.floor(i / 8) * 60;
      const c = el(
        "path",
        {
          d: `M${x - 4},${y} L${x + 4},${y} M${x},${y - 4} L${x},${y + 4}`,
          stroke: tone("#d9a43a", L)[0],
          "stroke-width": 2.2,
        },
        crossG,
      );
    }
  }
  const sash = el(
    "path",
    { fill: "none", stroke: tone(C.sash, L)[0], "stroke-width": 11, "stroke-linecap": "round" },
    bodyG,
  );
  const sashO = el("path", { fill: "none", stroke: INK, "stroke-width": 1.6, opacity: 0.7 }, bodyG);
  const sheath = opts.sheath
    ? el(
        "path",
        {
          fill: "none",
          stroke: tone("#4a2e1c", L)[0],
          "stroke-width": 7,
          "stroke-linecap": "round",
        },
        bodyG,
      )
    : null;
  const mantle =
    C.cloak && !lite
      ? livePart(mantleG, defs, tone(C.cloak, L), Lp, { tex: true, rimPx: 4 })
      : null;
  const mantleEdge = mantle
    ? el(
        "path",
        {
          fill: "none",
          stroke: tone(C.cloakEdge, L)[0],
          "stroke-width": 4.4,
          "stroke-linecap": "round",
        },
        mantleG,
      )
    : null;
  const neck = limb(headG, Lp, C.skin, 22);
  const headPivot = grp(headG);
  const H = headDraw(headPivot, defs, Lp, C);
  const sleeveC = C.sleeves === "long" ? C.tunic : C.skin;
  const farUp = limb(farArmG, Lfar, sleeveC, 25),
    farFo = limb(farArmG, Lfar, C.sleeves === "long" ? C.tunic : C.skin, 21);
  const nearUp = limb(nearArmG, Lp, sleeveC, 26),
    nearFo = limb(nearArmG, Lp, C.sleeves === "long" ? C.tunic : C.skin, 22);
  const farShortSleeve = C.sleeves === "short" ? limb(farArmG, Lfar, C.tunic, 28) : null;
  const nearShortSleeve = C.sleeves === "short" ? limb(nearArmG, Lp, C.tunic, 29) : null;
  const handD = "M-9,-10 C3,-14 16,-9 17,0 C16,9 4,12 -9,9 C-14,5 -14,-5 -9,-10 Z";
  const farHand = grp(farArmG),
    nearHand = grp(nearArmG);
  const farProp = grp(farHand),
    nearProp = grp(nearHand);
  shape(farHand, handD, skinT[1], { w: 2.2 });
  shape(nearHand, handD, celR(defs, skinT[0], skinT[1], L.ang, 0.55), { w: 2.2 });
  // props: held in a hand frame; the shield rides on the forearm
  if (opts.far) propDraw(farProp, defs, Lfar, opts.far);
  if (opts.near) propDraw(nearProp, defs, L, opts.near);
  const shieldG = opts.shield ? grp(opts.shield === "far" ? farArmG : nearArmG) : null;
  if (shieldG) shieldDraw(shieldG, defs, opts.shield === "far" ? Lfar : L, opts.shieldCol);
  farArmG.appendChild(farHand);
  nearArmG.appendChild(nearHand);
  if (shieldG && opts.shield === "far") farArmG.appendChild(shieldG);
  // a little spring for the cloak and the hem, driven by the root's motion
  let prevX = null,
    swing = 0;
  const api = {
    root,
    H,
    nearProp,
    farProp,
    joints: {},
    set(P) {
      const s = P.s || 1,
        dir = P.dir || 1;
      // hand targets given in the parent's coordinates
      const loc = (w) => [(w[0] - (P.x || 0)) / (s * dir), (w[1] - (P.y || 0)) / s];
      if (P.nHandW) P = { ...P, nHand: loc(P.nHandW) };
      if (P.fHandW) P = { ...P, fHand: loc(P.fHandW) };
      root.setAttribute(
        "transform",
        `translate(${(P.x || 0).toFixed(1)},${(P.y || 0).toFixed(1)}) scale(${(s * dir).toFixed(4)},${s.toFixed(4)})${P.rot ? ` rotate(${P.rot})` : ""}`,
      );
      root.style.display = P.hide ? "none" : "";
      if (P.hide) return;
      root.setAttribute("opacity", P.op == null ? 1 : P.op);
      const lg = P.legs || {},
        nL = lg.n || [4, 6],
        fL = lg.f || [-4, 4];
      const hipH = TH + SH + AN;
      // hip height: from the lower standing leg unless given
      const legEnd = (hip, a) => {
        const k = add2(hip, V2(a[0], TH));
        const an = add2(k, V2(a[0] - a[1], SH));
        return [k, an];
      };
      let hip = [P.hx || 0, -hipH + (P.hy || 0)];
      if (P.seat) hip = [P.hx || 0, P.hy || 0];
      else if (P.ground !== false) {
        const [, an1] = legEnd([0, 0], nL),
          [, an2] = legEnd([0, 0], fL);
        const low = Math.max(an1[1], an2[1]) + AN;
        hip = [P.hx || 0, -low + (P.hy || 0)];
      }
      const [nK, nA] = legEnd(hip, nL),
        [fK, fA] = legEnd(hip, fL);
      const nF = add2(nA, [0, AN]),
        fF = add2(fA, [0, AN]);
      farThigh.set([hip, fK, fA]);
      nearThigh.set([hip, nK, nA]);
      const footRot = (a, base) =>
        `translate(${a[0].toFixed(1)},${(a[1] + AN).toFixed(1)}) rotate(${(base || 0).toFixed(1)})`;
      farFoot.setAttribute("transform", footRot(fA, lg.fFoot));
      nearFoot.setAttribute("transform", footRot(nA, lg.nFoot));
      // torso frame
      const lean = P.lean || 0,
        la = (lean * Math.PI) / 180;
      const u = [Math.sin(la), -Math.cos(la)],
        f = [Math.cos(la), Math.sin(la)];
      const at = (t, n) => [hip[0] + u[0] * t + f[0] * n, hip[1] + u[1] * t + f[1] * n];
      const neckB = at(TO, 2),
        neckT = at(TO + 20, 6);
      // body = torso + skirt, as a smoothed hull around the torso and the legs down to the hem
      const SK = C.skirt;
      const along = (h, k, a, dist) => {
        if (dist <= TH) return add2(h, [((k[0] - h[0]) * dist) / TH, ((k[1] - h[1]) * dist) / TH]);
        const r = Math.min(1, (dist - TH) / SH);
        return add2(k, [(a[0] - k[0]) * r, (a[1] - k[1]) * r]);
      };
      const hemN = along(hip, nK, nA, SK),
        hemF = along(hip, fK, fA, SK);
      const sw = clamp(swing, -1, 1) * 14;
      const torsoPts = [
        at(TO - 2, -26),
        at(TO - 6, 26),
        at(98, 34),
        at(56, 31),
        at(10, 30),
        at(0, -32),
        at(60, -29),
        at(108, -31),
      ];
      const spread = Math.abs(nK[0] - fK[0]);
      let hp;
      if (P.seat) {
        const kf = nK[0] > fK[0] ? nK : fK;
        hp = hull(
          torsoPts.concat([
            [kf[0] + 16, kf[1] - 22],
            [kf[0] + 18, kf[1] + 18],
            [kf[0] + 6, hip[1] + SK],
            [hip[0] - 34, hip[1] + SK - 10],
          ]),
        );
        var hemPts = [
          [hip[0] - 34, hip[1] + SK - 10],
          [kf[0] + 6, hip[1] + SK],
        ];
      } else {
        const hc = hip[0] * 0.35 + ((nK[0] + fK[0]) / 2) * 0.65 - sw * 0.6;
        const W = 70 + Math.min(70, spread * 0.55),
          hy0 = hip[1] + SK - Math.min(40, spread * 0.18);
        var hemPts = [
          [hc - W / 2 - 4, hy0],
          [hc + W / 2 + 4, hy0 + 2],
        ];
        hp = hull(
          torsoPts.concat(hemPts, [
            [hc - W / 2 + 4, hy0 + 6],
            [hc + W / 2 - 4, hy0 + 8],
          ]),
        );
      }
      const bodyD = crD(hp, true);
      body.set(bodyD);
      // tibeb along the lowest edge of the hem
      const lows = hemPts.slice().sort((a, b) => a[0] - b[0]);
      const hl = lows[0],
        hr = lows[lows.length - 1];
      [10, 19, 26].forEach((dy, i) =>
        hemLines[i].setAttribute(
          "d",
          `M${hl[0] - 30},${(hl[1] - dy).toFixed(1)} L${hr[0] + 30},${(hr[1] - dy).toFixed(1)}`,
        ),
      );
      // folds from the belt down toward each knee
      const belt = at(52, 0);
      [nK, fK, add2(hip, [0, 40])].forEach((k, i) =>
        folds[i].setAttribute(
          "d",
          pfPath([at(46, -10 + i * 10), [(belt[0] + k[0]) / 2, (belt[1] + k[1]) / 2], k], {
            size: 5,
            thinning: 0.8,
            start: { taper: 30 },
            end: { taper: 30 },
          }),
        ),
      );
      if (crossG)
        crossG.setAttribute(
          "transform",
          `translate(${hip[0].toFixed(1)},${(hip[1] + hipH).toFixed(1)})`,
        );
      const sA = at(54, -27),
        sB = at(50, 29);
      sash.setAttribute(
        "d",
        `M${sA[0].toFixed(1)},${sA[1].toFixed(1)} L${sB[0].toFixed(1)},${sB[1].toFixed(1)}`,
      );
      sashO.setAttribute(
        "d",
        `M${sA[0].toFixed(1)},${(sA[1] + 6).toFixed(1)} L${sB[0].toFixed(1)},${(sB[1] + 6).toFixed(1)}`,
      );
      if (sheath) {
        const a0 = at(46, -20),
          a1 = add2(a0, V2(-62 + lean, 110));
        sheath.setAttribute(
          "d",
          `M${a0[0].toFixed(1)},${a0[1].toFixed(1)} Q${(a0[0] - 30).toFixed(1)},${(a0[1] + 50).toFixed(1)} ${a1[0].toFixed(1)},${a1[1].toFixed(1)}`,
        );
        sheath.style.display = P.noSheath ? "none" : "";
      }
      // cloak: hangs from the shoulders behind the back, trailing with wind and motion
      if (cloak) {
        const wind = (P.wind || 0) + Math.abs(swing) * 0.6,
          ph = P.t || 0;
        const tr = [];
        for (let k = 0; k <= 5; k++) {
          const tt = TO - 6 - k * 44;
          const base = at(tt, -34);
          const fl = Math.pow(k / 5, 1.3);
          tr.push([
            base[0] - fl * (22 + wind * 60) - 6 + Math.sin(ph * 3.1 + k) * 3 * (1 + wind * 3),
            base[1] + fl * wind * -24 + Math.cos(ph * 2.3 + k) * wind * 6,
          ]);
        }
        const bot = tr[tr.length - 1];
        const pts = [
          at(TO + 2, 10),
          at(TO + 6, -10),
          ...tr,
          [bot[0] + 30, bot[1] + 6],
          at(-90, 10),
          at(40, 14),
        ];
        cloak.set(crD(pts, true));
        cloakEdge.setAttribute("d", crD(tr.concat([[bot[0] + 30, bot[1] + 6]]), false));
        if (mantle) {
          const m = [
            at(TO + 4, -14),
            at(TO + 2, 18),
            at(TO - 28, 30),
            at(TO - 58, 16),
            at(TO - 64, -6),
            at(TO - 40, -26),
          ];
          mantle.set(crD(m, true));
          mantleEdge.setAttribute(
            "d",
            crD([at(TO + 2, 18), at(TO - 28, 30), at(TO - 58, 16)], false),
          );
        }
      }
      // neck and head
      neck.set([neckB, neckT]);
      const hs = 0.98 * (P.headS || 1);
      headPivot.setAttribute(
        "transform",
        `translate(${neckT[0].toFixed(1)},${neckT[1].toFixed(1)}) rotate(${(lean * 0.5 + (P.tilt || 0)).toFixed(2)}) scale(${hs}) translate(-4,262)`,
      );
      H.set(P);
      // arms
      const shN = at(TO - 16, 6),
        shF = at(TO - 16, -8);
      const arm = (sh, a, hand) => {
        let el_, hd;
        if (hand) {
          // a target out of reach pulls the arm straight toward it instead of stretching it
          const dx = hand[0] - sh[0],
            dy = hand[1] - sh[1],
            d = Math.hypot(dx, dy),
            mx = (UA + FA) * 0.99;
          hd = d > mx ? [sh[0] + (dx * mx) / d, sh[1] + (dy * mx) / d] : hand;
          el_ = ik(sh, hd, UA, FA, a && a.bend != null ? a.bend : -1);
        } else {
          const aa = a || [10, 20];
          el_ = add2(sh, V2(aa[0] + lean, UA));
          hd = add2(el_, V2(aa[0] + aa[1] + lean, FA));
        }
        return [el_, hd];
      };
      const [nE, nH] = arm(shN, P.nArm, P.nHand),
        [fE, fH] = arm(shF, P.fArm, P.fHand);
      farUp.set([shF, fE]);
      farFo.set([fE, fH]);
      nearUp.set([shN, nE]);
      nearFo.set([nE, nH]);
      const mid = (A, B, r) => [A[0] + (B[0] - A[0]) * r, A[1] + (B[1] - A[1]) * r];
      if (farShortSleeve) farShortSleeve.set([shF, mid(shF, fE, 0.55)]);
      if (nearShortSleeve) nearShortSleeve.set([shN, mid(shN, nE, 0.55)]);
      const ang = (A, B) => (Math.atan2(B[1] - A[1], B[0] - A[0]) * 180) / Math.PI;
      const fa = ang(nE, nH),
        ffa = ang(fE, fH);
      nearHand.setAttribute(
        "transform",
        `translate(${nH[0].toFixed(1)},${nH[1].toFixed(1)}) rotate(${(fa + (P.nWrist || 0)).toFixed(1)})`,
      );
      farHand.setAttribute(
        "transform",
        `translate(${fH[0].toFixed(1)},${fH[1].toFixed(1)}) rotate(${(ffa + (P.fWrist || 0)).toFixed(1)})`,
      );
      nearProp.setAttribute("transform", `rotate(${(P.nPropA || 0).toFixed(1)})`);
      farProp.setAttribute("transform", `rotate(${(P.fPropA || 0).toFixed(1)})`);
      if (shieldG) {
        const sp = opts.shield === "far" ? mid(fE, fH, 0.55) : mid(nE, nH, 0.55);
        shieldG.setAttribute(
          "transform",
          `translate(${sp[0].toFixed(1)},${sp[1].toFixed(1)}) scale(0.62,1)`,
        );
      }
      shadow.setAttribute("rx", 60 + Math.abs(nA[0] - fA[0]) * 0.4);
      api.joints = { hip, nK, fK, nA, fA, nH, fH, nE, fE, neckT, head: at(TO + 70, 10) };
      // spring for hem and cloak
      const x = P.x || 0;
      if (prevX != null) swing = lerp(swing, clamp(((x - prevX) * dir) / 12, -1, 1), 0.25);
      prevX = x;
      if (P.swing != null) swing = P.swing;
    },
  };
  return api;
}

// ---------- pose helpers (all return partial poses to merge)
const POSE = {
  stand: (t = 0, k = 1) => ({
    legs: { n: [3, 4], f: [-3, 3] },
    nArm: [8 + Math.sin(t * 1.3) * 2 * k, 14],
    fArm: [-6, 12],
    hy: Math.sin(t * 2.2) * 1.2 * k,
  }),
  walk: (ph, k = 1) => {
    const a = Math.sin(ph * Math.PI * 2),
      b = Math.cos(ph * Math.PI * 2);
    return {
      legs: {
        n: [a * 24 * k, Math.max(0, -b) * 36 * k + 6],
        f: [-a * 24 * k, Math.max(0, b) * 36 * k + 6],
        nFoot: Math.max(0, -b) * -14,
        fFoot: Math.max(0, b) * -14,
      },
      nArm: [-a * 20 * k, 18],
      fArm: [a * 20 * k, 18],
      hy: -Math.abs(Math.sin(ph * Math.PI * 2)) * 4 * k,
      lean: 4 * k,
    };
  },
  run: (ph, k = 1) => {
    const a = Math.sin(ph * Math.PI * 2),
      b = Math.cos(ph * Math.PI * 2);
    return {
      legs: {
        n: [12 + a * 44 * k, 30 + Math.max(0, -b) * 70 * k],
        f: [12 - a * 44 * k, 30 + Math.max(0, b) * 70 * k],
        nFoot: -20 * Math.max(0, -b),
        fFoot: -20 * Math.max(0, b),
      },
      nArm: [-a * 50 * k + 10, 70],
      fArm: [a * 50 * k + 10, 70],
      hy: -Math.abs(b) * 12 * k + 6,
      lean: 16 * k,
    };
  },
  kneel: () => ({
    legs: { n: [80, 92], f: [-20, 130], fFoot: 60 },
    lean: 6,
    nArm: [20, 30],
    fArm: [10, 20],
  }),
  sit: () => ({
    legs: { n: [86, 86], f: [80, 84] },
    ground: false,
    hy: 66,
    lean: -2,
    nArm: [30, 50],
    fArm: [20, 50],
  }),
  ride: () => ({
    legs: { n: [62, 70, 0], f: [58, 66] },
    ground: false,
    lean: 6,
    nArm: [40, 40],
    fArm: [30, 40],
  }),
  climb: (ph) => {
    const a = Math.sin(ph * Math.PI * 2);
    return {
      legs: { n: [40 + a * 30, 70 + a * 20], f: [40 - a * 30, 70 - a * 20] },
      ground: false,
      lean: 8,
      nArm: [170 + a * 12, 8],
      fArm: [176 - a * 12, 8],
    };
  },
};
function mergeP(...ps) {
  const o = {};
  for (const p of ps) {
    if (!p) continue;
    for (const k in p) o[k] = k === "legs" && o.legs ? { ...o.legs, ...p.legs } : p[k];
  }
  return o;
}

// ---------- a horse in profile, facing right; hooves on y=0, withers about 240 up. gait: 'stand' | 'walk' | 'gallop', ph 0..1
function horse(parent, defs, L, col = "#6a4026", opts = {}) {
  const root = grp(parent);
  const c = tone(col, L),
    dk = mixHex(col, "#140a06", 0.6),
    Lf = { ...L, key: L.key.map((v) => v * 0.72), amb: L.amb.map((v) => v * 0.78), rimOn: false };
  const shadow = el("ellipse", { cx: 0, cy: 3, rx: 150, ry: 13, fill: "#000", opacity: 0.3 }, root);
  const farLegs = grp(root),
    tailG = grp(root),
    nearLegs = grp(root),
    bodyG = grp(root),
    tackG = grp(root);
  // a leg: upper (thick) and lower (thin) strokes, then a hoof
  const mkLeg = (g, Lx, far) => {
    const mu = limb(g, Lx, col, 62),
      up = limb(g, Lx, col, 36),
      lo = limb(g, Lx, col, 17),
      hf = grp(g);
    shape(hf, "M-10,-14 L10,-14 L13,2 L-13,2 Z", tone(dk, Lx)[0], { w: 2.2 });
    return { mu, up, lo, hf };
  };
  const FL = [mkLeg(farLegs, Lf), mkLeg(farLegs, Lf)],
    NL = [mkLeg(nearLegs, L), mkLeg(nearLegs, L)];
  const tail = el(
    "path",
    { fill: tone(dk, L)[0], stroke: INK, "stroke-width": 2.4, "stroke-linejoin": "round" },
    tailG,
  );
  const bodyD =
    "M-122,-226 C-80,-246 -10,-240 40,-238 C60,-240 72,-246 82,-246 C108,-262 140,-304 176,-334 C186,-342 198,-342 206,-332 C224,-320 244,-292 260,-268 C266,-258 262,-248 250,-246 C238,-244 226,-250 214,-256 C200,-262 190,-268 180,-272 C164,-254 150,-232 138,-212 C130,-196 124,-178 114,-164 C80,-148 20,-142 -40,-144 C-74,-146 -96,-152 -110,-164 C-128,-178 -136,-206 -122,-226 Z";
  shape(bodyG, bodyD, celR(defs, c[0], c[1], L.ang, 0.6, 0.05, 0.38), { w: 3.2 });
  texture(bodyG, bodyD, "tex", 0.2);
  texture(bodyG, bodyD, "mottle", 0.25);
  // muscle lines: shoulder, hip, jaw
  line(bodyG, "M96,-226 C110,-200 112,-178 104,-162", c[1], 3, { opacity: 0.55 });
  line(bodyG, "M-84,-232 C-64,-210 -66,-180 -84,-160", c[1], 3, { opacity: 0.55 });
  line(bodyG, "M188,-270 C200,-284 214,-286 226,-276", c[1], 2.4, { opacity: 0.6 });
  if (L.rimOn) rim(bodyG, defs, bodyD, L.rim, L.ang, 5, 0.8);
  el(
    "path",
    { d: bodyD, fill: "none", stroke: INK, "stroke-width": 3.2, "stroke-linejoin": "round" },
    bodyG,
  );
  shape(bodyG, "M188,-334 C190,-352 198,-362 202,-364 C204,-352 202,-340 198,-332 Z", c[1], {
    w: 2.2,
  }); // ear
  el("ellipse", { cx: 216, cy: -306, rx: 5, ry: 4.2, fill: "#120806" }, bodyG);
  el("circle", { cx: 217.5, cy: -307.5, r: 1.3, fill: "#fff" }, bodyG);
  el(
    "path",
    { d: "M252,-262 C256,-264 258,-260 255,-257", fill: "none", stroke: INK, "stroke-width": 2 },
    bodyG,
  );
  // bridle and reins
  line(
    bodyG,
    "M196,-330 L190,-276 M190,-276 C210,-272 236,-262 250,-254 M206,-320 C222,-300 236,-282 248,-262",
    "#3a2012",
    3,
  );
  const reins = line(tackG, "M246,-256 C200,-240 150,-232 100,-236", "#3a2012", 2.4);
  // mane
  const mane = el(
    "path",
    { fill: tone(dk, L)[0], stroke: INK, "stroke-width": 2, "stroke-linejoin": "round" },
    bodyG,
  );
  if (opts.cloth) {
    const cl = tone(opts.cloth, L);
    const d = "M-44,-244 C-10,-252 34,-252 62,-246 L66,-182 C30,-172 -20,-172 -48,-182 Z";
    shape(tackG, d, celR(defs, cl[0], cl[1], L.ang, 0.6), { w: 2.6 });
    line(tackG, "M-46,-190 C-14,-180 30,-180 64,-190", tone("#d9a43a", L)[0], 4);
    line(tackG, "M-30,-246 C0,-254 30,-254 52,-248", tone("#4a2e1c", L)[0], 7);
  }
  const api = {
    root,
    saddle: [10, -246],
    set(P) {
      const s = (P.s || 1) * 1.3,
        dir = P.dir || 1,
        ph = P.ph || 0,
        g = P.gait || "stand",
        t = P.t || 0;
      root.setAttribute(
        "transform",
        `translate(${(P.x || 0).toFixed(1)},${(P.y || 0).toFixed(1)}) scale(${(s * dir).toFixed(4)},${s.toFixed(4)})`,
      );
      const amp = g === "gallop" ? 1 : g === "walk" ? 0.4 : 0;
      const bob =
        g === "gallop"
          ? -Math.abs(Math.sin(ph * Math.PI * 2)) * 14 + 4
          : g === "walk"
            ? Math.sin(ph * Math.PI * 4) * 2
            : 0;
      const pitch = g === "gallop" ? Math.sin(ph * Math.PI * 2 + 0.6) * 4 : 0;
      const tr = `translate(0,${bob.toFixed(1)}) rotate(${pitch.toFixed(2)} 0 -200)`;
      bodyG.setAttribute("transform", tr);
      tackG.setAttribute("transform", tr);
      tailG.setAttribute("transform", tr);
      api.bob = bob;
      api.pitch = pitch;
      // legs: front roots near (100,-176), hind roots near (-90,-182); upper 82, lower 88 (+ hoof)
      const legSet = (Lg, rx, off, front) => {
        const p = (ph + off) % 1,
          a = Math.sin(p * Math.PI * 2),
          b = Math.cos(p * Math.PI * 2);
        const pr = (pitch * Math.PI) / 180;
        const r0 = [
          rx * Math.cos(pr) - (-170 + 200) * Math.sin(pr),
          bob - 200 + rx * Math.sin(pr) + (-170 + 200) * Math.cos(pr),
        ];
        const swingA = amp * (front ? 38 : 32) * a + (front ? 2 : -4);
        const bend = (front ? 1 : -1) * Math.max(0, b) * (g === "gallop" ? 95 : 55) * amp;
        const K = add2(r0, V2(swingA, 80));
        const lowA = swingA - bend + (front ? 0 : 8);
        const A = add2(K, V2(lowA, 76 + (front ? 0 : 4)));
        Lg.mu.set([add2(r0, [0, -14]), add2(r0, V2(swingA, 30))]);
        Lg.up.set([r0, K]);
        Lg.lo.set([K, A]);
        Lg.hf.setAttribute(
          "transform",
          `translate(${A[0].toFixed(1)},${(A[1] + 12).toFixed(1)}) rotate(${(-lowA * 0.6).toFixed(1)})`,
        );
        return A[1] + 14;
      };
      // a rotary gallop: near fore, far fore, far hind, near hind
      const lows = [
        legSet(FL[0], 92, 0.1, true),
        legSet(NL[0], 104, 0.0, true),
        legSet(FL[1], -84, 0.55, false),
        legSet(NL[1], -96, 0.45, false),
      ];
      // keep the lowest hoof on the ground
      const low = Math.max(...lows);
      [farLegs, nearLegs].forEach((gg) =>
        gg.setAttribute("transform", `translate(0,${(-low).toFixed(1)})`),
      );
      [bodyG, tackG, tailG].forEach((gg) =>
        gg.setAttribute("transform", `translate(0,${(-low).toFixed(1)}) ${tr}`),
      );
      api.lift = -low;
      const fl = g === "gallop" ? 1 : g === "walk" ? 0.4 : 0.12;
      const tw = Math.sin(t * 4.2) * 6 * (1 + fl);
      tail.setAttribute(
        "d",
        `M-124,-222 C${-160 - fl * 34},${-226 + tw} ${-178 - fl * 60},${-170 + tw} ${-170 - fl * 70},${-96 - fl * 50 + tw} C${-160 - fl * 40},${-120 - fl * 30 + tw} -146,-168 -120,-196 Z`,
      );
      const mw = Math.sin(t * 5.3) * 4 * (1 + fl);
      mane.setAttribute(
        "d",
        `M186,-338 C${168 - fl * 10},${-330 + mw} ${140 - fl * 14},${-300 + mw} ${110 - fl * 18},${-260 + mw} C${100 - fl * 20},${-250 + mw} ${92 - fl * 14},${-248 + mw} 84,-246 C108,-262 140,-304 176,-334 C180,-338 184,-340 186,-338 Z`,
      );
      shadow.setAttribute("rx", 150);
    },
    // where a rider's hip sits, in the parent's coordinates
    seat(P) {
      const s = (P.s || 1) * 1.3,
        dir = P.dir || 1;
      return [(P.x || 0) + dir * s * 6, (P.y || 0) + s * (api.lift + api.bob - 240)];
    },
  };
  api.set({});
  return api;
}
