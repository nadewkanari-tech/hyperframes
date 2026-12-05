/* eslint-disable no-unused-vars -- a library inlined into each scene by build.py; its functions are used there, not here */
// ---- "Four Bad Years": the camera, the extra cast and the props this film adds to the ink kit.
Object.assign(CAST, {
  minasBoy: { kind: "boy", shirt: "#f4efe6", shorts: "#e8dcc4", skin: "#6e4230", hair: "#1a0f14" },
  minasYemen: {
    kind: "boy",
    shirt: "#e8dcc4",
    shorts: "#c8b08a",
    skin: "#6e4230",
    turban: "#f6f1e6",
  },
  minasYoung: {
    kind: "man",
    robe: true,
    cloth: "#f4efe6",
    cape: "#3a2a5a",
    sash: "#e0b84a",
    skin: "#6e4230",
    beard: "#4a3a34",
  },
  muhammad: {
    kind: "boy",
    shirt: "#2f4a8a",
    shorts: "#e8dcc4",
    skin: "#b88660",
    turban: "#f6f1e6",
  },
  gelawdewos: {
    kind: "man",
    robe: true,
    cloth: "#f4efe6",
    cape: "#7a1f3a",
    crown: true,
    beard: "#1a1210",
    sash: "#e0b84a",
    skin: "#6e4230",
  },
  sebla: { kind: "woman", cloth: "#f2ece0", scarf: "#e8dcc4", skin: "#6e4230" },
  delwambara: { kind: "woman", cloth: "#2f4a8a", scarf: "#f6f1e6", skin: "#b88660", tibeb: false },
  oldLord: {
    kind: "man",
    robe: true,
    cloth: "#e8dcc4",
    cape: "#5a3a22",
    beard: "#c8c0b4",
    sash: "#8a2438",
    skin: "#6e4230",
  },
  oldLord2: {
    kind: "man",
    robe: true,
    cloth: "#efe6d2",
    cape: "#2a3a5a",
    beard: "#d8d0c4",
    sash: "#e0b84a",
    skin: "#5e3a28",
  },
  youngMan: { kind: "man", robe: true, cloth: "#f4efe6", sash: "#2f6a3a", skin: "#6e4230" },
  youngMan2: { kind: "man", robe: true, cloth: "#e8dcc4", sash: "#c8403a", skin: "#5e3a28" },
  tazkaro: {
    kind: "man",
    robe: true,
    cloth: "#f4efe6",
    cape: "#2f6a3a",
    sash: "#e0b84a",
    skin: "#5e3a28",
  },
  portu: { kind: "man", shirt: "#8a5a3a", skin: "#d8a888", beard: "#5a3a22", tibeb: false },
  portu2: { kind: "man", shirt: "#5a6a4a", skin: "#d8a888", beard: "#8a5a2a", tibeb: false },
  jesuit: {
    kind: "man",
    robe: true,
    cloth: "#24201e",
    beard: "#6a5a50",
    skin: "#d8a888",
    tibeb: false,
  },
  oviedo: {
    kind: "man",
    robe: true,
    cloth: "#24201e",
    cape: "#5a1a3a",
    beard: "#e8e0d4",
    skin: "#d8a888",
    tibeb: false,
  },
});

// monotone spline through keys [[t, v], ...]: one continuous curve that never overshoots a key
function spl(t, p) {
  const n = p.length;
  if (t <= p[0][0]) return p[0][1];
  if (t >= p[n - 1][0]) return p[n - 1][1];
  let i = 1;
  while (t > p[i][0]) i++;
  const [t0, v0] = p[i - 1],
    [t1, v1] = p[i];
  const sl = (j) => (p[j + 1][1] - p[j][1]) / (p[j + 1][0] - p[j][0]);
  const m = (j) => {
    if (j <= 0 || j >= n - 1) return 0;
    const a = sl(j - 1),
      b = sl(j);
    if (a * b <= 0) return 0;
    return Math.sign(a) * Math.min(Math.abs(a + b) / 2, 3 * Math.min(Math.abs(a), Math.abs(b)));
  };
  const h = t1 - t0,
    u = (t - t0) / h,
    u2 = u * u,
    u3 = u2 * u;
  return (
    (2 * u3 - 3 * u2 + 1) * v0 +
    (u3 - 2 * u2 + u) * h * m(i - 1) +
    (-2 * u3 + 3 * u2) * v1 +
    (u3 - u2) * h * m(i)
  );
}
// the camera: frame world point (px, py) at the frame centre, at scale s, tilted rot degrees
function camSet(world, px, py, s, rot = 0) {
  world.setAttribute(
    "transform",
    `translate(540,960) rotate(${rot.toFixed(3)}) scale(${s.toFixed(4)}) translate(${(-px).toFixed(2)},${(-py).toFixed(2)})`,
  );
}
// a camera path: keys for x, y, scale (and optional roll) on one spline each
function camPath(world, P) {
  return (t) => camSet(world, spl(t, P.x), spl(t, P.y), spl(t, P.s), P.r ? spl(t, P.r) : 0);
}
const place = (r, x, y, s = 1, flip = false, rot = 0) =>
  r.P.setAttribute(
    "transform",
    `translate(${x.toFixed(1)},${y.toFixed(1)}) rotate(${rot.toFixed(2)}) scale(${flip ? -s : s},${s})`,
  );
// a blink that comes round every few seconds, offset per character
const blinkAt = (t, ph = 0) => {
  const u = (((t + ph) % 3.9) + 3.9) % 3.9;
  return u < 0.18 ? 1 - Math.abs(u / 0.09 - 1) : 0;
};

// the Portuguese morion helmet: a steel comb and an upturned brim
function morion(r) {
  const a = r.fa,
    b = r.fb,
    g = el("g", {}, r.head0);
  el(
    "path",
    {
      d: `M${-a * 1.5},${-b * 0.38} C${-a * 1.1},${-b * 0.62} ${-a * 0.9},${-b * 0.5} ${-a * 0.8},${-b * 0.62} C${-a * 0.7},${-b * 1.5} ${a * 0.7},${-b * 1.5} ${a * 0.85},${-b * 0.62} C${a * 0.95},${-b * 0.5} ${a * 1.1},${-b * 0.62} ${a * 1.5},${-b * 0.38} C${a * 0.9},${-b * 0.36} ${-a * 0.9},${-b * 0.36} ${-a * 1.5},${-b * 0.38} Z`,
      fill: "#b8bcc4",
      stroke: OUT,
      "stroke-width": 2.6,
      "stroke-linejoin": "round",
    },
    g,
  );
  el(
    "path",
    {
      d: `M${-a * 0.55},${-b * 1.18} C${-a * 0.3},${-b * 1.62} ${a * 0.3},${-b * 1.62} ${a * 0.55},${-b * 1.18}`,
      fill: "#9aa0aa",
      stroke: OUT,
      "stroke-width": 2.4,
    },
    g,
  );
  el(
    "path",
    {
      d: `M${-a * 0.6},${-b * 0.9} C${-a * 0.2},${-b * 1.1} ${a * 0.3},${-b * 1.05} ${a * 0.6},${-b * 0.86}`,
      fill: "none",
      stroke: "#eef0f4",
      "stroke-width": 2,
      opacity: 0.7,
    },
    g,
  );
  return g;
}
// a black round cap for the Jesuits; a tall mitre for the bishop
function jesuitCap(r, mitre) {
  const a = r.fa,
    b = r.fb,
    g = el("g", {}, r.head0);
  if (mitre) {
    el(
      "path",
      {
        d: `M${-a * 0.85},${-b * 0.5} L${-a * 0.75},${-b * 1.6} Q0,${-b * 2.5} ${a * 0.75},${-b * 1.6} L${a * 0.85},${-b * 0.5} Q0,${-b * 0.66} ${-a * 0.85},${-b * 0.5} Z`,
        fill: "#f4efe6",
        stroke: OUT,
        "stroke-width": 2.6,
        "stroke-linejoin": "round",
      },
      g,
    );
    el(
      "path",
      {
        d: `M0,${-b * 0.6} L0,${-b * 2.0} M${-a * 0.3},${-b * 1.45} L${a * 0.3},${-b * 1.45}`,
        stroke: "#e0b84a",
        "stroke-width": a * 0.14,
        "stroke-linecap": "round",
      },
      g,
    );
  } else
    el(
      "path",
      {
        d: `M${-a * 0.98},${-b * 0.4} C${-a * 1.05},${-b * 1.25} ${a * 1.05},${-b * 1.25} ${a * 0.98},${-b * 0.4} C${a * 0.4},${-b * 0.55} ${-a * 0.4},${-b * 0.55} ${-a * 0.98},${-b * 0.4} Z`,
        fill: "#1a1614",
        stroke: OUT,
        "stroke-width": 2.6,
      },
      g,
    );
  return g;
}
// iron cuffs on both wrists, joined by a sagging chain (redrawn each frame from the two hands)
function shackles(r, world) {
  const cuff = (h) =>
    el(
      "rect",
      {
        x: -9,
        y: -6,
        width: 18,
        height: 14,
        rx: 3,
        fill: "#4a4a50",
        stroke: OUT,
        "stroke-width": 2.5,
      },
      h,
    );
  cuff(r.hand);
  cuff(r.handB);
  const ch = el(
    "path",
    {
      fill: "none",
      stroke: "#5a5a62",
      "stroke-width": 5,
      "stroke-dasharray": "9 4",
      "stroke-linecap": "round",
    },
    world,
  );
  return (sag = 40) => {
    if (sag === null) return ch.setAttribute("d", "");
    const [ax, ay] = worldPt(r.hand, 0, 2, world),
      [bx, by] = worldPt(r.handB, 0, 2, world);
    ch.setAttribute(
      "d",
      `M${ax.toFixed(1)},${ay.toFixed(1)} Q${((ax + bx) / 2).toFixed(1)},${(Math.max(ay, by) + sag).toFixed(1)} ${bx.toFixed(1)},${by.toFixed(1)}`,
    );
  };
}
// a crown on its own (to fly, fall and roll)
function looseCrown(g, a, b) {
  const G = el("g", {}, g);
  const I = el("g", {}, G);
  crownFor({ fa: a, fb: b, head0: I });
  return G;
}
// the sea: bands of ink waves that roll sideways; returns render(t)
function drawSea(g, y, cols) {
  const bands = (cols || ["#2a4a6a", "#21405e", "#183450", "#122a42"]).map((c, i) => {
    const p = el(
      "path",
      { fill: c, stroke: OUT, "stroke-width": 3.5, "stroke-linejoin": "round" },
      g,
    );
    return { p, y: y + i * 70, amp: 14 + i * 4, k: 0.012 - i * 0.0015, v: 0.9 + i * 0.35 };
  });
  return (t) =>
    bands.forEach((b) => {
      let d = `M-900,2600 L-900,${b.y}`;
      for (let x = -900; x <= 4400; x += 40)
        d += ` L${x},${(b.y + Math.sin(x * b.k + t * b.v) * b.amp + Math.sin(x * b.k * 2.3 - t * b.v * 1.4) * b.amp * 0.4).toFixed(1)}`;
      b.p.setAttribute("d", d + " L4400,2600 Z");
    });
}
// a royal campaign tent: red and white panels, a pole and a pennant
function drawTent(g, x, y, s, c1, c2) {
  const G = el("g", { transform: `translate(${x},${y}) scale(${s})` }, g);
  const A = c1 || "#a8322a",
    B = c2 || "#efe6d2";
  for (let i = 0; i < 6; i++) {
    const x0 = -300 + i * 100;
    el(
      "path",
      {
        d: `M0,-420 L${x0},-60 L${x0 + 100},-60 Z`,
        fill: i % 2 ? A : B,
        stroke: OUT,
        "stroke-width": 4,
        "stroke-linejoin": "round",
      },
      G,
    );
  }
  el(
    "path",
    {
      d: "M-300,-60 L300,-60 L300,0 L-300,0 Z",
      fill: shadeOf(A, 0.8),
      stroke: OUT,
      "stroke-width": 4,
    },
    G,
  );
  el("path", { d: "M0,-420 L0,-500", stroke: "#4a2a18", "stroke-width": 7 }, G);
  const pen = el("path", { fill: "#e0b84a", stroke: OUT, "stroke-width": 2.5 }, G);
  return (t) => {
    const w = Math.sin(t * 4) * 6;
    pen.setAttribute("d", `M0,-500 C24,${-504 + w} 46,${-494 - w} 70,${-490 + w} L0,-466 Z`);
  };
}
// a huge cliff edge (the rock of Lamalmon), seen side-on, dropping away to the right
function drawCliff(g, x, y, c) {
  const G = el("g", { transform: `translate(${x},${y})` }, g);
  el(
    "path",
    {
      d: "M-900,0 L0,0 C20,40 10,120 40,200 C60,320 30,480 70,640 C90,800 60,1000 100,1300 L-900,1300 Z",
      fill: c || "#4a3a34",
      stroke: OUT,
      "stroke-width": 5,
      "stroke-linejoin": "round",
    },
    G,
  );
  el(
    "path",
    {
      d: "M-900,0 L0,0 C20,40 10,120 40,200 C60,320 30,480 70,640 C90,800 60,1000 100,1300 L-200,1300 C-180,900 -220,500 -160,0 Z",
      fill: `url(#${FX}-hatch)`,
      opacity: 0.8,
    },
    G,
  );
  return G;
}
// a crate of muskets, lid open
function drawCrate(g, x, y, s) {
  const G = el("g", { transform: `translate(${x},${y}) scale(${s})` }, g);
  for (let i = 0; i < 5; i++)
    el(
      "path",
      {
        d: `M${-80 + i * 34},-70 L${-50 + i * 34},-190 L${-38 + i * 34},-188 L${-66 + i * 34},-70 Z`,
        fill: "#5a3a22",
        stroke: OUT,
        "stroke-width": 3,
      },
      G,
    );
  el(
    "path",
    { d: "M-110,0 L110,0 L110,-90 L-110,-90 Z", fill: "#8a5a32", stroke: OUT, "stroke-width": 4 },
    G,
  );
  el(
    "path",
    { d: "M-110,-45 L110,-45 M-40,-90 L-40,0 M40,-90 L40,0", stroke: "#5a3a22", "stroke-width": 3 },
    G,
  );
  return G;
}
// a parchment-coloured block of text in the HTML layer (crisp: outside the boiling world)
function card(tl, html, t0, t1, css) {
  const host = document.getElementById(`${FX}-svg`).parentNode;
  const d = document.createElement("div");
  d.innerHTML = html;
  d.style.cssText = `position:absolute;left:130px;right:190px;z-index:6;text-align:center;${css || ""}`;
  host.appendChild(d);
  tl.fromTo(
    d,
    { opacity: 0, y: 24 },
    { opacity: 1, y: 0, duration: 0.6, ease: "power3.out", immediateRender: true },
    t0,
  );
  if (t1) tl.to(d, { opacity: 0, y: -16, duration: 0.45, ease: "power2.in" }, t1);
  return d;
}
