/* eslint-disable no-unused-vars -- a library inlined into each scene by build.py; its functions are used there, not here */
// ---- the cast of the Sarsa Dengel film: one look per character, used in every scene.
const CAST = {
  // the Ottoman pashas: kaftan, fur-trimmed robe, tall white kavuk turban
  ozdemir: {
    kind: "man",
    robe: true,
    cloth: "#b8322a",
    cape: "#5a3a22",
    beard: "#3a2a20",
    sash: "#e0b84a",
    skin: "#c8946a",
    kavuk: "#f6f1e6",
    tibeb: false,
  },
  ahmad: {
    kind: "man",
    robe: true,
    cloth: "#2f4a8a",
    cape: "#4a3020",
    beard: "#1a1210",
    sash: "#e0b84a",
    skin: "#b88660",
    kavuk: "#f6f1e6",
    tibeb: false,
  },
  osman: {
    kind: "man",
    robe: true,
    cloth: "#8a2a3a",
    cape: "#3a2a1a",
    beard: "#2a1a14",
    sash: "#e0b84a",
    skin: "#c8946a",
    kavuk: "#f6f1e6",
    tibeb: false,
  },
  kedwart: {
    kind: "man",
    robe: true,
    cloth: "#5a2a6a",
    cape: "#3a2a1a",
    beard: "#6a5a50",
    sash: "#e0b84a",
    skin: "#c8946a",
    kavuk: "#f6f1e6",
    tibeb: false,
  },
  // janissaries: blue coat, white börk with its long back flap
  jan: {
    kind: "man",
    robe: true,
    cloth: "#33508a",
    sash: "#c8403a",
    beard: "#2a1a14",
    skin: "#b88660",
    bork: "#f2ece0",
    tibeb: false,
  },
  jan2: {
    kind: "man",
    robe: true,
    cloth: "#8a2a2a",
    sash: "#e0b84a",
    beard: "#3a2a20",
    skin: "#c8946a",
    bork: "#f2ece0",
    tibeb: false,
  },
  // the Ethiopian court
  menas: {
    kind: "man",
    robe: true,
    cloth: "#f4efe6",
    cape: "#3a2a5a",
    crown: true,
    beard: "#4a3a34",
    sash: "#e0b84a",
    skin: "#6e4230",
  },
  sarsaBoy: {
    kind: "boy",
    robe: true,
    cloth: "#f4efe6",
    shirt: "#f4efe6",
    shorts: "#e8dcc4",
    cape: "#7a1f3a",
    crown: true,
    sash: "#e0b84a",
    skin: "#6e4230",
  },
  sarsa: {
    kind: "man",
    robe: true,
    cloth: "#f4efe6",
    cape: "#7a1f3a",
    crown: true,
    beard: "#1a1210",
    sash: "#e0b84a",
    skin: "#6e4230",
  },
  yeshaq: {
    kind: "man",
    robe: true,
    cloth: "#e8dcc4",
    cape: "#2a4a3a",
    beard: "#1a1210",
    sash: "#7a5a3a",
    skin: "#5e3a28",
  },
  hamalmal: {
    kind: "man",
    robe: true,
    cloth: "#e8dcc4",
    cape: "#6a4a1a",
    beard: "#1a1210",
    sash: "#3a2a1a",
    skin: "#6e4230",
  },
  fasil: {
    kind: "man",
    robe: true,
    cloth: "#efe6d2",
    cape: "#2a3a5a",
    beard: "#1a1210",
    sash: "#8a2438",
    skin: "#5e3a28",
  },
  priest: {
    kind: "man",
    robe: true,
    cloth: "#f4efe6",
    turban: "#fbf8f0",
    beard: "#8a8078",
    sash: "#e0b84a",
    skin: "#6e4230",
  },
  priest2: {
    kind: "man",
    robe: true,
    cloth: "#e8c84a",
    turban: "#fbf8f0",
    beard: "#2a1a14",
    sash: "#8a2438",
    skin: "#5e3a28",
  },
  warrior: { kind: "man", shirt: "#efe6d2", skin: "#6e4230", beard: "#1a1210", lion: true },
  warrior2: { kind: "man", shirt: "#d8c8a8", skin: "#5e3a28", lion: true },
  woman: { kind: "woman", cloth: "#f2ece0", skin: "#6e4230" },
  // Harar and the south
  sultan: {
    kind: "man",
    robe: true,
    cloth: "#2f6a3a",
    turban: "#f4efe4",
    beard: "#1a1210",
    sash: "#e0b84a",
    skin: "#6e4a34",
    tibeb: false,
  },
  harari: {
    kind: "man",
    robe: true,
    cloth: "#c8b08a",
    turban: "#e8dcc4",
    beard: "#2a1a14",
    skin: "#6e4a34",
    tibeb: false,
  },
  oromo: { kind: "man", shirt: "#c8a06a", skin: "#5e3a28", hair: "#1a0f14" },
  oromo2: { kind: "man", shirt: "#e8dcc4", skin: "#6e4230", hair: "#1a0f14", beard: "#1a1210" },
  // variants for single moments
  sarsaBoyBare: {
    kind: "boy",
    robe: true,
    cloth: "#f4efe6",
    shirt: "#f4efe6",
    shorts: "#e8dcc4",
    cape: "#7a1f3a",
    sash: "#e0b84a",
    skin: "#6e4230",
  },
  sarsaTeen: {
    kind: "man",
    robe: true,
    cloth: "#f4efe6",
    cape: "#7a1f3a",
    crown: true,
    sash: "#e0b84a",
    skin: "#6e4230",
  },
  sarsaOld: {
    kind: "man",
    robe: true,
    cloth: "#f4efe6",
    cape: "#7a1f3a",
    crown: true,
    beard: "#8a8078",
    sash: "#e0b84a",
    skin: "#6e4230",
  },
  ozdemirSick: {
    kind: "man",
    robe: true,
    cloth: "#e8dcc4",
    beard: "#3a2a20",
    skin: "#b88660",
    tibeb: false,
  },
};
function cast(g, who, H) {
  const o = Object.assign({ H }, CAST[who]);
  const r = drawHuman(g, o);
  if (o.kavuk) kavuk(r, o.kavuk);
  if (o.bork) bork(r, o.bork);
  if (o.lion) lionMane(r);
  return r;
}
// the pasha's kavuk: a tall, swelling white turban wound around a red cap, with a jewelled plume in front
function kavuk(r, c) {
  const a = r.fa,
    b = r.fb,
    G = el("g", {}, r.head0);
  el(
    "path",
    {
      d: `M${-a * 1.0},${-b * 0.42} C${-a * 1.35},${-b * 1.1} ${-a * 1.3},${-b * 2.2} ${-a * 0.8},${-b * 2.55} C${-a * 0.3},${-b * 2.8} ${a * 0.5},${-b * 2.78} ${a * 0.95},${-b * 2.45} C${a * 1.38},${-b * 2.1} ${a * 1.36},${-b * 1.0} ${a * 1.0},${-b * 0.4} C${a * 0.4},${-b * 0.58} ${-a * 0.4},${-b * 0.6} ${-a * 1.0},${-b * 0.42} Z`,
      fill: c,
      stroke: OUT,
      "stroke-width": 2.6,
      "stroke-linejoin": "round",
    },
    G,
  );
  el(
    "path",
    {
      d: `M${-a * 1.18},${-b * 1.0} C${-a * 0.4},${-b * 1.25} ${a * 0.5},${-b * 1.2} ${a * 1.2},${-b * 0.95} M${-a * 1.22},${-b * 1.55} C${-a * 0.4},${-b * 1.8} ${a * 0.5},${-b * 1.75} ${a * 1.24},${-b * 1.5} M${-a * 1.0},${-b * 2.15} C${-a * 0.3},${-b * 2.35} ${a * 0.5},${-b * 2.3} ${a * 1.08},${-b * 2.05}`,
      fill: "none",
      stroke: shadeOf(c, 0.78),
      "stroke-width": 2.2,
    },
    G,
  );
  el(
    "path",
    {
      d: `M${a * 0.9},${-b * 0.55} C${a * 1.2},${-b * 1.2} ${a * 1.25},${-b * 1.9} ${a * 0.9},${-b * 2.45} L${a * 0.5},${-b * 2.6} C${a * 0.9},${-b * 1.9} ${a * 0.85},${-b * 1.2} ${a * 0.55},${-b * 0.58} Z`,
      fill: `url(#${FX}-hatch)`,
    },
    G,
  );
  el(
    "path",
    {
      d: `M${-a * 1.15},${-b * 0.75} L${a * 1.1},${-b * 2.25}`,
      stroke: "#e0b84a",
      "stroke-width": a * 0.14,
      "stroke-linecap": "round",
    },
    G,
  );
  el(
    "path",
    {
      d: `M${-a * 0.62},${-b * 1.5} C${-a * 0.9},${-b * 2.4} ${-a * 0.5},${-b * 3.0} ${-a * 0.2},${-b * 3.2} C${-a * 0.35},${-b * 2.6} ${-a * 0.38},${-b * 2.0} ${-a * 0.42},${-b * 1.5} Z`,
      fill: "#f8f4ea",
      stroke: OUT,
      "stroke-width": 2,
    },
    G,
  );
  el(
    "circle",
    {
      cx: -a * 0.55,
      cy: -b * 1.5,
      r: a * 0.13,
      fill: "#c8403a",
      stroke: "#e0b84a",
      "stroke-width": 2.4,
    },
    G,
  );
  return G;
}
// the janissary börk: a tall felt cap that folds over into a long flap down the back
function bork(r, c) {
  const a = r.fa,
    b = r.fb,
    G = el("g", {}, r.head0);
  el(
    "path",
    {
      d: `M${a * 0.7},${-b * 1.9} C${a * 1.4},${-b * 1.6} ${a * 1.6},${-b * 0.2} ${a * 1.55},${b * 1.6} L${a * 1.1},${b * 1.6} C${a * 1.12},${b * 0.2} ${a * 1.0},${-b * 1.0} ${a * 0.4},${-b * 1.6} Z`,
      fill: shadeOf(c, 0.9),
      stroke: OUT,
      "stroke-width": 2.4,
      "stroke-linejoin": "round",
    },
    G,
  );
  el(
    "path",
    {
      d: `M${-a * 1.0},${-b * 0.45} C${-a * 1.05},${-b * 1.2} ${-a * 0.85},${-b * 1.9} ${-a * 0.4},${-b * 2.2} C${0},${-b * 2.35} ${a * 0.6},${-b * 2.2} ${a * 0.82},${-b * 1.8} C${a * 1.0},${-b * 1.2} ${a * 1.0},${-b * 0.8} ${a * 1.0},${-b * 0.42} C${a * 0.4},${-b * 0.58} ${-a * 0.4},${-b * 0.6} ${-a * 1.0},${-b * 0.45} Z`,
      fill: c,
      stroke: OUT,
      "stroke-width": 2.6,
      "stroke-linejoin": "round",
    },
    G,
  );
  el(
    "path",
    {
      d: `M${-a * 1.04},${-b * 0.6} C${-a * 0.4},${-b * 0.78} ${a * 0.4},${-b * 0.76} ${a * 1.02},${-b * 0.58}`,
      fill: "none",
      stroke: "#e0b84a",
      "stroke-width": a * 0.16,
    },
    G,
  );
  el(
    "path",
    {
      d: `M${-a * 0.55},${-b * 0.7} L${-a * 0.62},${-b * 1.5} C${-a * 0.66},${-b * 1.7} ${-a * 0.4},${-b * 1.72} ${-a * 0.4},${-b * 1.5} L${-a * 0.36},${-b * 0.72} Z`,
      fill: "#e0b84a",
      stroke: OUT,
      "stroke-width": 1.8,
    },
    G,
  );
  return G;
}
// the warrior's lion-mane headdress (anfarro): a ruff of mane around the face
function lionMane(r) {
  const a = r.fa,
    b = r.fb,
    G = el("g", {}, r.head0);
  G.parentNode.insertBefore(G, G.parentNode.firstChild);
  let d = "";
  for (let i = 0; i < 11; i++) {
    const t0 = -2.6 + i * 0.42,
      t1 = t0 + 0.21,
      t2 = t0 + 0.42;
    const p = (t, k) =>
      `${(Math.cos(t) * a * k + a * 0.2).toFixed(1)},${(Math.sin(t) * b * k * 1.05 - b * 0.15).toFixed(1)}`;
    d += (i ? " L" : "M") + p(t0, 1.35) + " L" + p(t1, 1.72) + " L" + p(t2, 1.35);
  }
  el(
    "path",
    {
      d: d + ` L${a * 0.2},${b * 0.2} Z`,
      fill: "#b8823a",
      stroke: OUT,
      "stroke-width": 2.4,
      "stroke-linejoin": "round",
    },
    G,
  );
  return G;
}
// a crown that can be lowered onto a bare head: returns the group (head coordinates)
function crownFor(r) {
  const a = r.fa,
    b = r.fb,
    cg = el("g", {}, r.head0);
  el(
    "path",
    {
      d: `M${-a * 0.92},${-b * 0.5} L${-a * 1.02},${-b * 1.55} C${-a * 0.4},${-b * 1.68} ${a * 0.4},${-b * 1.68} ${a * 1.02},${-b * 1.55} L${a * 0.92},${-b * 0.5} C${a * 0.3},${-b * 0.62} ${-a * 0.3},${-b * 0.62} ${-a * 0.92},${-b * 0.5} Z`,
      fill: "#e0b84a",
      stroke: OUT,
      "stroke-width": 2.6,
      "stroke-linejoin": "round",
    },
    cg,
  );
  el(
    "path",
    {
      d: `M${-a * 0.95},${-b * 0.8} C${-a * 0.3},${-b * 0.9} ${a * 0.3},${-b * 0.9} ${a * 0.95},${-b * 0.8} M${-a * 0.98},${-b * 1.25} C${-a * 0.3},${-b * 1.36} ${a * 0.3},${-b * 1.36} ${a * 0.98},${-b * 1.25}`,
      fill: "none",
      stroke: "#a07a24",
      "stroke-width": 2.2,
    },
    cg,
  );
  [-0.5, 0, 0.5].forEach((k) =>
    el(
      "circle",
      {
        cx: a * k,
        cy: -b * 1.03,
        r: a * 0.1,
        fill: k ? "#c8403a" : "#2f8a4a",
        stroke: OUT,
        "stroke-width": 1.6,
      },
      cg,
    ),
  );
  el(
    "path",
    {
      d: `M0,${-b * 1.62} L0,${-b * 2.05} M${-a * 0.18},${-b * 1.88} L${a * 0.18},${-b * 1.88}`,
      stroke: "#e0b84a",
      "stroke-width": a * 0.12,
      "stroke-linecap": "round",
    },
    cg,
  );
  return cg;
}
// ---- a parchment label stamped onto the frame (date, place, name): in at t0, out at t1
function stamp(tl, text, t0, t1, top, left, size) {
  const host = document.getElementById(`${FX}-svg`).parentNode;
  const d = document.createElement("div");
  d.textContent = text;
  d.style.cssText = `position:absolute;left:${Math.max(130, left == null ? 130 : left)}px;top:${top || 640}px;z-index:5;font-family:"Playfair Display",serif;font-weight:700;font-size:${size || 42}px;letter-spacing:0.06em;color:#2b1b12;background:#f3e4c3;padding:10px 26px 12px;border:4px solid #22140f;box-shadow:6px 8px 0 rgba(34,20,15,0.35);transform:rotate(-2deg);white-space:nowrap`;
  host.appendChild(d);
  tl.fromTo(
    d,
    { opacity: 0, clipPath: "inset(0% 100% 0% 0%)" },
    {
      opacity: 1,
      clipPath: "inset(0% 0% 0% 0%)",
      duration: 0.35,
      ease: "power3.out",
      immediateRender: true,
    },
    t0,
  );
  if (t1) tl.to(d, { opacity: 0, y: -10, duration: 0.3, ease: "power2.in" }, t1);
  return d;
}
// ---- an army: rows of soldiers with spears or muskets; returns {men, pose(t, walk, dx)}
function army(g, opts) {
  const R = rng(opts.seed || 5),
    men = [];
  const kinds = opts.who;
  for (let row = 0; row < opts.rows; row++) {
    for (let i = 0; i < opts.cols; i++) {
      const k = 1 - row * (opts.shrink || 0.12);
      const H = opts.H * k * (0.94 + R() * 0.1);
      const r = cast(g, kinds[(i + row) % kinds.length], H);
      const x = opts.x + i * opts.dx + row * (opts.rowDx || 30) + (R() - 0.5) * 20;
      const y = opts.y - row * (opts.rowDy || 50);
      let prop = null;
      if (opts.weapon === "spear") {
        prop = spear(r.hand, H * 0.95);
        if (opts.shields) shield(r.handB, H * 0.13);
      }
      if (opts.weapon === "musket") prop = musket(r.hand, H * 0.62);
      men.push({ r, x, y, ph: R() * 6, prop, k });
    }
  }
  // draw back rows first
  men
    .slice()
    .sort((a, b) => a.y - b.y)
    .forEach((m) => g.appendChild(m.r.P));
  const flip = opts.facing === "right" ? -1 : 1;
  return {
    men,
    pose(t, walk, dx, raise) {
      men.forEach((m) => {
        m.r.P.setAttribute(
          "transform",
          `translate(${(m.x + (dx || 0)).toFixed(1)},${m.y}) scale(${flip},1)`,
        );
        walkPose(m.r, t + m.ph, walk, 6.5);
        const up = raise || 0;
        const sd = 16 + up * 60 + Math.sin(t * 6.5 + m.ph) * 4 * walk,
          eb = -70 + up * 20;
        poseArm(m.r, sd, eb);
        poseArm(m.r, 24, -50, 0, true);
        if (m.prop) upright(m.prop, sd, eb, opts.weapon === "musket" ? 12 - up * 98 : -up * 50);
      });
    },
  };
}
// fall: tip a figure over its feet (dir -1 backwards for a left-facing figure)
function fallPose(r, x, y, u, dir, flip) {
  const f = flip ? -1 : 1;
  r.P.setAttribute(
    "transform",
    `translate(${x},${y}) scale(${f},1) rotate(${(u * 82 * (dir || 1)).toFixed(2)})`,
  );
}
// keep a held prop upright in body space whatever the arm is doing
function upright(prop, deg, elbow, extra = 0) {
  prop.setAttribute("transform", `rotate(${(-(deg + elbow) + extra).toFixed(2)})`);
}
function spear(hand, len) {
  const s = el("g", {}, hand);
  el(
    "path",
    {
      d: `M0,${len * 0.35} L0,${-len * 0.62}`,
      stroke: "#6a4a2a",
      "stroke-width": 6,
      "stroke-linecap": "round",
    },
    s,
  );
  el(
    "path",
    {
      d: `M0,${-len * 0.62 - 46} C9,${-len * 0.62 - 24} 9,${-len * 0.62 - 6} 0,${-len * 0.62 + 2} C-9,${-len * 0.62 - 6} -9,${-len * 0.62 - 24} 0,${-len * 0.62 - 46} Z`,
      fill: "#d8d0c0",
      stroke: OUT,
      "stroke-width": 2.4,
    },
    s,
  );
  return s;
}
// a round hide shield with a raised boss and silver studs
function shield(hand, rr) {
  const s = el("g", {}, hand);
  el("circle", { cx: 0, cy: 0, r: rr, fill: "#8a5a2a", stroke: OUT, "stroke-width": 3.5 }, s);
  el(
    "circle",
    { cx: 0, cy: 0, r: rr * 0.78, fill: "none", stroke: "#5a3a1a", "stroke-width": 3 },
    s,
  );
  el(
    "circle",
    {
      cx: -rr * 0.1,
      cy: -rr * 0.1,
      r: rr * 0.28,
      fill: "#b8823a",
      stroke: OUT,
      "stroke-width": 2.6,
    },
    s,
  );
  for (let i = 0; i < 8; i++)
    el(
      "circle",
      {
        cx: Math.cos(i * 0.785) * rr * 0.62,
        cy: Math.sin(i * 0.785) * rr * 0.62,
        r: rr * 0.06,
        fill: "#e8e0d0",
        stroke: OUT,
        "stroke-width": 1.2,
      },
      s,
    );
  el(
    "path",
    {
      d: `M${rr * 0.1},${-rr * 0.9} A${rr * 0.9},${rr * 0.9} 0 0 1 ${rr * 0.9},${rr * 0.1}`,
      fill: "none",
      stroke: "#22140f",
      "stroke-width": rr * 0.08,
      opacity: 0.3,
    },
    s,
  );
  return s;
}
// a matchlock musket, held across the body
function musket(hand, len) {
  const s = el("g", {}, hand);
  el(
    "path",
    {
      d: `M-6,${len * 0.3} L-4,${-len * 0.7} L4,${-len * 0.7} L6,${len * 0.3} Z`,
      fill: "#3a3a40",
      stroke: OUT,
      "stroke-width": 2.4,
    },
    s,
  );
  el(
    "path",
    {
      d: `M-10,${len * 0.1} L-8,${len * 0.42} C-8,${len * 0.5} 14,${len * 0.5} 14,${len * 0.42} L10,${len * 0.1} Z`,
      fill: "#7a4a2a",
      stroke: OUT,
      "stroke-width": 2.4,
    },
    s,
  );
  return s;
}
function scimitar(hand, len) {
  const s = el("g", {}, hand);
  el(
    "path",
    {
      d: `M-3,8 L-3,${-len * 0.2} C-6,${-len * 0.6} 6,${-len * 0.95} 26,${-len} C16,${-len * 0.8} 10,${-len * 0.5} 6,${-len * 0.2} L6,8 Z`,
      fill: "#e0e4ea",
      stroke: OUT,
      "stroke-width": 2.4,
    },
    s,
  );
  el(
    "path",
    { d: "M-14,-2 L18,-2", stroke: "#e0b84a", "stroke-width": 6, "stroke-linecap": "round" },
    s,
  );
  return s;
}
// a banner on a pole: the Ethiopian red-gold-green, or the Ottoman red with a crescent
function banner(hand, len, kind) {
  const s = el("g", {}, hand);
  el(
    "path",
    {
      d: `M0,${len * 0.3} L0,${-len * 0.7}`,
      stroke: "#6a4a2a",
      "stroke-width": 6,
      "stroke-linecap": "round",
    },
    s,
  );
  const flag = el("g", { transform: `translate(0,${-len * 0.7})` }, s);
  const cloth = el(
    "path",
    {
      fill: kind === "ottoman" ? "#b8322a" : kind === "green" ? "#2f6a3a" : "#e0b84a",
      stroke: OUT,
      "stroke-width": 3,
      "stroke-linejoin": "round",
    },
    flag,
  );
  const stripes = el("g", {}, flag);
  if (kind === "ottoman") {
    el(
      "path",
      {
        d: "M50,52 A22,22 0 1 1 50,92 A17,17 0 1 0 50,52 Z",
        fill: "#f6f1e6",
        stroke: OUT,
        "stroke-width": 1.6,
      },
      stripes,
    );
  } else if (kind === "green") {
    el("path", { d: "M14,60 L118,60", stroke: "#e0b84a", "stroke-width": 6 }, stripes);
  } else {
    el("path", { d: "M2,4 L120,10 L120,40 L2,36 Z", fill: "#2f8a4a" }, stripes);
    el("path", { d: "M2,84 L120,88 L120,116 L2,118 Z", fill: "#c8403a" }, stripes);
  }
  return (t) => {
    const w = Math.sin(t * 5) * 10,
      w2 = Math.cos(t * 5 + 1) * 8;
    cloth.setAttribute(
      "d",
      `M2,0 C40,${w} 80,${-w} 130,${w2} L130,${120 + w2} C80,${120 - w} 40,${120 + w} 2,124 Z`,
    );
    stripes.setAttribute("transform", `skewY(${(w2 * 0.2).toFixed(2)})`);
  };
}
// a processional umbrella of the church: a dome of red and gold with a fringe
function umbrella(hand, len, c) {
  const s = el("g", {}, hand);
  el(
    "path",
    {
      d: `M0,${len * 0.3} L0,${-len * 0.7}`,
      stroke: "#6a4a2a",
      "stroke-width": 6,
      "stroke-linecap": "round",
    },
    s,
  );
  const y = -len * 0.7;
  el(
    "path",
    {
      d: `M-90,${y + 20} C-80,${y - 60} 80,${y - 60} 90,${y + 20} Z`,
      fill: c || "#b8322a",
      stroke: OUT,
      "stroke-width": 3,
    },
    s,
  );
  el(
    "path",
    {
      d: `M-60,${y - 22} C-30,${y - 36} 30,${y - 36} 60,${y - 22}`,
      fill: "none",
      stroke: "#e0b84a",
      "stroke-width": 5,
    },
    s,
  );
  let fr = "";
  for (let i = 0; i < 12; i++) fr += `M${-88 + i * 16},${y + 20} L${-84 + i * 16},${y + 44} `;
  el("path", { d: fr, stroke: "#e0b84a", "stroke-width": 4, "stroke-linecap": "round" }, s);
  el(
    "path",
    {
      d: `M0,${y - 46} L0,${y - 80} M-12,${y - 66} L12,${y - 66}`,
      stroke: "#e0b84a",
      "stroke-width": 6,
      "stroke-linecap": "round",
    },
    s,
  );
  return s;
}
// a hand cross of the priests
function handCross(hand, sz) {
  const s = el("g", {}, hand);
  el(
    "path",
    {
      d: `M0,6 L0,${-sz} M${-sz * 0.4},${-sz * 0.62} L${sz * 0.4},${-sz * 0.62}`,
      stroke: "#e0b84a",
      "stroke-width": sz * 0.14,
      "stroke-linecap": "round",
    },
    s,
  );
  el(
    "circle",
    {
      cx: 0,
      cy: -sz * 0.62,
      r: sz * 0.12,
      fill: "none",
      stroke: "#e0b84a",
      "stroke-width": sz * 0.06,
    },
    s,
  );
  return s;
}
// ---- a horse in side view, facing left, with a draped caparison; set(t, w) runs the gallop.
// Add the rider to h.rider (between the far legs and the near body) so the body hides the robe below the hip.
function drawHorse(g, s, coat, cap) {
  const G = el("g", {}, g);
  const far = el("g", {}, G),
    rider = el("g", {}, G),
    near = el("g", {}, G);
  const legD = "M-9,0 C-12,30 -10,60 -8,92 L-10,128 L10,128 L8,92 C10,60 12,30 9,0 Z";
  const mkLeg = (parent, x, y, c) => {
    const L = el("g", { transform: `translate(${x},${y})` }, parent);
    const up = el(
      "path",
      {
        d: "M-15,-10 C-18,20 -12,50 -9,70 L9,70 C12,50 16,20 15,-10 Z",
        fill: c,
        stroke: OUT,
        "stroke-width": 3,
      },
      L,
    );
    const low = el("g", { transform: "translate(0,66)" }, L);
    el("path", { d: "M-8,0 L-7,56 L7,56 L8,0 Z", fill: c, stroke: OUT, "stroke-width": 3 }, low);
    el(
      "path",
      { d: "M-10,52 L-12,68 L12,68 L9,52 Z", fill: "#2a1a14", stroke: OUT, "stroke-width": 2.4 },
      low,
    );
    return { L, low, x, y };
  };
  const dark = shadeOf(coat, 0.72);
  const legs = [mkLeg(far, -104, -150, dark), mkLeg(far, 104, -150, dark)];
  const body = el("g", {}, near);
  el(
    "path",
    {
      d: "M120,-150 C150,-170 160,-215 135,-235 C80,-250 -20,-236 -90,-236 C-120,-250 -170,-300 -200,-330 C-215,-342 -232,-340 -242,-326 C-256,-302 -270,-282 -282,-262 C-288,-248 -272,-236 -256,-242 C-240,-250 -224,-262 -206,-272 C-196,-258 -182,-228 -166,-196 C-160,-162 -140,-136 -110,-130 C-40,-122 60,-122 120,-150 Z",
      fill: coat,
      stroke: OUT,
      "stroke-width": 4,
      "stroke-linejoin": "round",
    },
    body,
  );
  el(
    "path",
    {
      d: "M60,-140 C100,-150 130,-180 130,-226 C150,-200 150,-170 120,-150 Z",
      fill: `url(#${FX}-hatch)`,
    },
    body,
  );
  el(
    "path",
    {
      d: "M-92,-232 C-130,-252 -172,-302 -202,-336 C-196,-316 -186,-306 -178,-300 C-170,-292 -152,-272 -140,-262 C-128,-252 -112,-246 -98,-240 Z M-150,-282 L-136,-262 M-176,-308 L-162,-290",
      fill: "#1a1210",
      stroke: OUT,
      "stroke-width": 2.4,
      "stroke-linejoin": "round",
    },
    body,
  );
  el(
    "path",
    {
      d: "M-212,-336 L-206,-362 L-196,-334 Z",
      fill: coat,
      stroke: OUT,
      "stroke-width": 3,
      "stroke-linejoin": "round",
    },
    body,
  );
  el("circle", { cx: -230, cy: -314, r: 4.5, fill: "#1a1210" }, body);
  el("circle", { cx: -274, cy: -258, r: 3, fill: "#1a1210" }, body);
  el(
    "path",
    {
      d: "M-276,-266 L-222,-302 L-208,-274 M-222,-302 L-206,-336",
      fill: "none",
      stroke: "#8a2438",
      "stroke-width": 4.5,
      "stroke-linecap": "round",
      "stroke-linejoin": "round",
    },
    body,
  );
  el(
    "path",
    {
      d: "M-226,-298 C-200,-280 -170,-250 -150,-232",
      fill: "none",
      stroke: "#5a3a22",
      "stroke-width": 3,
    },
    body,
  );
  const tail = el("path", { fill: "#1a1210", stroke: OUT, "stroke-width": 3 }, body);
  el(
    "path",
    {
      d: "M-262,-326 L-210,-330 L-196,-318",
      fill: "none",
      stroke: "#8a2438",
      "stroke-width": 5,
      "stroke-linecap": "round",
    },
    body,
  );
  // caparison: a cloth over the back, red with a gold border and fringe
  el(
    "path",
    {
      d: `M-100,-238 C-40,-250 60,-250 110,-236 L116,-140 C40,-126 -40,-126 -112,-140 Z`,
      fill: cap || "#8a2438",
      stroke: OUT,
      "stroke-width": 3.5,
      "stroke-linejoin": "round",
    },
    body,
  );
  el(
    "path",
    {
      d: `M-110,-154 C-40,-140 40,-140 114,-154`,
      fill: "none",
      stroke: "#e0b84a",
      "stroke-width": 7,
    },
    body,
  );
  let fr = "";
  for (let i = 0; i < 14; i++) fr += `M${-106 + i * 16},${-140 + Math.abs(i - 6.5) * 0.4} l0,14 `;
  el("path", { d: fr, stroke: "#e0b84a", "stroke-width": 3.5, "stroke-linecap": "round" }, body);
  legs.push(mkLeg(near, -124, -150, coat), mkLeg(near, 84, -150, coat));
  G.setAttribute("transform", `scale(${s})`);
  return {
    G,
    rider,
    legs,
    set(t, w, speed = 9) {
      legs.forEach((L, i) => {
        const ph = t * speed + [0, 2.4, 0.8, 3.2][i];
        const sw = Math.sin(ph) * 30 * w;
        L.L.setAttribute("transform", `translate(${L.x},${L.y}) rotate(${sw.toFixed(2)})`);
        L.low.setAttribute(
          "transform",
          `translate(0,66) rotate(${(Math.max(0, Math.cos(ph)) * 50 * w * (i % 2 ? -1 : 1)).toFixed(2)})`,
        );
      });
      const bob = -Math.abs(Math.sin(t * speed)) * 12 * w;
      body.setAttribute(
        "transform",
        `translate(0,${bob.toFixed(1)}) rotate(${(Math.sin(t * speed) * 2 * w).toFixed(2)},0,-180)`,
      );
      rider.setAttribute("transform", `translate(0,${bob.toFixed(1)})`);
      const tw = Math.sin(t * speed * 0.7) * 16 * (0.3 + w);
      tail.setAttribute(
        "d",
        `M134,-232 C170,-232 ${186 + tw * 0.3},-180 ${176 + tw},-104 L${160 + tw},-106 C164,-170 156,-200 128,-208 Z`,
      );
      return bob;
    },
  };
}
// a seated rider on a horse: the rider's hip sits on the saddle (pass the horse's scale-free coords)
function mount(horse, who, H) {
  const id = `${FX}-rclip-${(mount.n = (mount.n || 0) + 1)}`;
  const cp = el("clipPath", { id }, horse.rider);
  el("rect", { x: -600, y: -1400, width: 1200, height: 1240 }, cp);
  const wrap = el("g", { "clip-path": `url(#${id})` }, horse.rider);
  const r = cast(wrap, who, H);
  r.P.setAttribute("transform", `translate(-6,${(-236 + r.H * 0.49).toFixed(1)})`);
  sitPose(r);
  return r;
}
// ---- an Ottoman galley: a long hull, oars, two lateen sails and the crescent flag; returns a sway fn
function drawGalley(g, s) {
  const G = el("g", { transform: `scale(${s})` }, g);
  const oars = el("g", {}, G);
  const oarL = [];
  for (let i = 0; i < 9; i++)
    oarL.push(
      el("path", { stroke: "#5a3420", "stroke-width": 5, "stroke-linecap": "round" }, oars),
    );
  el(
    "path",
    {
      d: "M-330,-10 C-300,40 280,44 360,-30 L420,-60 L370,-40 L330,-50 L-340,-44 Z",
      fill: "#7a4a2a",
      stroke: OUT,
      "stroke-width": 4,
      "stroke-linejoin": "round",
    },
    G,
  );
  el("path", { d: "M-320,-26 L340,-30", stroke: "#e0b84a", "stroke-width": 5 }, G);
  el(
    "path",
    { d: "M-320,-4 C-200,14 200,16 340,-14", fill: "none", stroke: "#4a2a18", "stroke-width": 3 },
    G,
  );
  el(
    "path",
    {
      d: "M-340,-44 L-370,-110 L-300,-110 L-300,-44 Z",
      fill: "#8a5a32",
      stroke: OUT,
      "stroke-width": 3.5,
    },
    G,
  );
  [-140, 120].forEach((x, i) => {
    el(
      "path",
      {
        d: `M${x},-44 L${x},${-420 + i * 60}`,
        stroke: "#4a2a18",
        "stroke-width": 8,
        "stroke-linecap": "round",
      },
      G,
    );
    el(
      "path",
      {
        d: `M${x - 170},${-120 + i * 10} C${x - 60},${-260 + i * 40} ${x + 40},${-380 + i * 50} ${x + 140},${-440 + i * 60} L${x + 6},-70 C${x - 60},-86 ${x - 120},-100 ${x - 170},${-120 + i * 10} Z`,
        fill: "#f2e6cc",
        stroke: OUT,
        "stroke-width": 3.5,
        "stroke-linejoin": "round",
      },
      G,
    );
    el(
      "path",
      {
        d: `M${x - 170},${-120 + i * 10} C${x - 60},${-260 + i * 40} ${x + 40},${-380 + i * 50} ${x + 140},${-440 + i * 60} L${x + 6},-70 Z`,
        fill: `url(#${FX}-hatch)`,
        opacity: 0.5,
      },
      G,
    );
  });
  const flag = el("path", { fill: "#b8322a", stroke: OUT, "stroke-width": 2.5 }, G);
  const cres = el("path", { fill: "#f6f1e6" }, G);
  return (t) => {
    oarL.forEach((o, i) => {
      const x = -260 + i * 64,
        a = Math.sin(t * 2.2 + i * 0.15) * 14;
      o.setAttribute("d", `M${x},-20 L${(x - 30 + a).toFixed(1)},${(70 - a * 0.4).toFixed(1)}`);
    });
    const w = Math.sin(t * 4) * 8;
    flag.setAttribute(
      "d",
      `M-140,-420 C-110,${-424 + w} -80,${-414 - w} -50,${-418 + w} L-50,-372 C-80,${-368 - w} -110,${-378 + w} -140,-374 Z`,
    );
    cres.setAttribute("d", "M-88,-408 A13,13 0 1 0 -88,-384 A10,10 0 1 1 -88,-408 Z");
  };
}
// ---- a field cannon on a wooden carriage; fire(t) returns {flash, recoil}
function drawCannon(g, s) {
  const G = el("g", { transform: `scale(${s})` }, g);
  const barrel = el("g", {}, G);
  el(
    "path",
    {
      d: "M-170,-70 L20,-96 C34,-98 44,-82 40,-66 L-170,-46 Z",
      fill: "#4a4a50",
      stroke: OUT,
      "stroke-width": 3.5,
      "stroke-linejoin": "round",
    },
    barrel,
  );
  el(
    "path",
    {
      d: "M-176,-74 L-176,-42 L-160,-44 L-160,-72 Z M-90,-82 L-90,-56 M-20,-90 L-20,-62",
      fill: "#5a5a62",
      stroke: OUT,
      "stroke-width": 3,
    },
    barrel,
  );
  el(
    "path",
    { d: "M-80,-40 L60,-60 L80,-10 L-40,-4 Z", fill: "#7a4a2a", stroke: OUT, "stroke-width": 3.5 },
    G,
  );
  el("circle", { cx: 30, cy: -10, r: 40, fill: "#6a4a2a", stroke: OUT, "stroke-width": 4 }, G);
  el(
    "path",
    {
      d: "M30,-50 L30,30 M-10,-10 L70,-10 M2,-38 L58,18 M58,-38 L2,18",
      stroke: "#3a2414",
      "stroke-width": 4,
    },
    G,
  );
  return { G, barrel };
}
// ---- billowing smoke puffs that rise and fade; returns render(t)
function makeSmoke(g, seed, x, y, t0, n, size, color) {
  const R = rng(seed),
    P = [];
  for (let i = 0; i < n; i++)
    P.push({
      e: el("circle", { fill: color || "#e8e0d4", stroke: OUT, "stroke-width": 2.5 }, g),
      dx: (R() - 0.3) * size * 2,
      dy: -R() * size * 1.4,
      r: size * (0.4 + R() * 0.6),
      d: R() * 0.25,
    });
  return (t) =>
    P.forEach((p) => {
      const u = Math.max(0, Math.min(1, (t - t0 - p.d) / 2.4));
      p.e.setAttribute("cx", (x + p.dx * Math.sqrt(u) * 1.6).toFixed(1));
      p.e.setAttribute("cy", (y + p.dy * u - u * size).toFixed(1));
      p.e.setAttribute("r", (u > 0 ? p.r * (0.3 + u * 1.2) : 0).toFixed(1));
      p.e.setAttribute("opacity", (u > 0 ? Math.max(0, 1 - u * u) : 0).toFixed(3));
    });
}
// ---- a stone fortress with crenellated walls and a tower; parts for tearing it down
function drawFort(g, x, y, s, flagKind) {
  const G = el("g", { transform: `translate(${x},${y}) scale(${s})` }, g);
  const blocks = [];
  const wall = (x0, w, h) => {
    const W = el("g", {}, G);
    el(
      "path",
      {
        d: `M${x0},0 L${x0},${-h} L${x0 + w},${-h} L${x0 + w},0 Z`,
        fill: "#c8b08a",
        stroke: OUT,
        "stroke-width": 4,
      },
      W,
    );
    el(
      "path",
      {
        d: `M${x0 + w * 0.6},0 L${x0 + w * 0.6},${-h} L${x0 + w},${-h} L${x0 + w},0 Z`,
        fill: `url(#${FX}-hatch)`,
      },
      W,
    );
    for (let yy = -40; yy > -h; yy -= 40)
      el("path", { d: `M${x0},${yy} L${x0 + w},${yy}`, stroke: "#9a7a58", "stroke-width": 2.5 }, W);
    for (let cx = x0; cx < x0 + w - 10; cx += 44)
      el(
        "path",
        {
          d: `M${cx},${-h} L${cx},${-h - 30} L${cx + 26},${-h - 30} L${cx + 26},${-h} Z`,
          fill: "#c8b08a",
          stroke: OUT,
          "stroke-width": 3.5,
        },
        W,
      );
    blocks.push(W);
    return W;
  };
  wall(-320, 240, 220);
  wall(80, 240, 220);
  const tw = wall(-90, 180, 380);
  el(
    "path",
    {
      d: "M-30,0 L-30,-110 Q0,-150 30,-110 L30,0 Z",
      fill: "#3a2418",
      stroke: OUT,
      "stroke-width": 3.5,
    },
    tw,
  );
  el("path", { d: "M-10,-260 L-10,-310 Q0,-322 10,-310 L10,-260 Z", fill: "#2a1a14" }, tw);
  let wave = null;
  if (flagKind) {
    el("path", { d: "M0,-410 L0,-540", stroke: "#4a2a18", "stroke-width": 6 }, tw);
    const f = el(
      "path",
      { fill: flagKind === "ottoman" ? "#b8322a" : "#e0b84a", stroke: OUT, "stroke-width": 2.5 },
      tw,
    );
    const c = el(
      "path",
      { d: "M34,-522 A12,12 0 1 0 34,-498 A9,9 0 1 1 34,-522 Z", fill: "#f6f1e6" },
      tw,
    );
    if (flagKind !== "ottoman") c.setAttribute("opacity", 0);
    wave = (t) => {
      const w = Math.sin(t * 4) * 7;
      f.setAttribute(
        "d",
        `M0,-540 C26,${-544 + w} 50,${-534 - w} 80,${-538 + w} L80,-490 C50,${-486 - w} 26,${-496 + w} 0,-490 Z`,
      );
    };
  }
  return { G, blocks, wave };
}
// ---- highland scenery: layered ambas (flat-topped mountains) in aerial perspective
function drawAmbas(g, y, cols, seed) {
  const R = rng(seed || 3);
  cols.forEach((c, k) => {
    const base = y + k * 90;
    let d = `M-400,${base + 400} L-400,${base}`;
    let x = -400;
    while (x < 1500) {
      const w = 160 + R() * 220,
        h = 80 + R() * 160 - k * 30,
        top = 60 + R() * 120;
      d += ` L${x + w * 0.25},${base - h} L${x + w * 0.25 + top},${base - h - R() * 10} L${x + w * 0.6 + top},${base}`;
      x += w * 0.6 + top;
    }
    d += ` L1500,${base + 400} Z`;
    el(
      "path",
      { d, fill: c, stroke: OUT, "stroke-width": 4 - k * 0.5, "stroke-linejoin": "round" },
      g,
    );
  });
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
