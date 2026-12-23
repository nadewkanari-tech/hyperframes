/* eslint-disable no-unused-vars -- inlined by build.py */
// ---------- camera: layers with parallax p (1 = moves with the world, 0 = fixed to the screen). Frame 1080x1920, centre (540,960)
function camApply(layers, c) {
  layers.forEach(({ g, p }) => {
    const z = 1 + (c.z - 1) * p,
      x = 540 + (c.x - 540) * p,
      y = 960 + (c.y - 960) * p;
    g.setAttribute(
      "transform",
      `translate(540,960) rotate(${((c.r || 0) * p).toFixed(3)}) scale(${z.toFixed(4)}) translate(${(-x).toFixed(2)},${(-y).toFixed(2)})`,
    );
  });
}
// a keyed camera: [[t, x, y, z, r?], ...]
function camKeys(k, t) {
  const v = keys(
    k.map((q) => [q[0], [q[1], q[2], q[3], q[4] || 0]]),
    t,
  );
  return { x: v[0], y: v[1], z: v[2], r: v[3] };
}
// a stack of depth layers, back to front
function stage(svg, ps) {
  return ps.map((p) => ({ g: grp(svg), p }));
}
// ---------- light rig: a multiply layer (the light map) and a screen layer (glow), above everything they light
function lightRig(svg, defs, base = "#1a1220") {
  const dark = grp(svg, { style: "mix-blend-mode:multiply" });
  const gid = uid("r");
  const rg = el(
    "radialGradient",
    { id: gid, cx: 540, cy: 960, r: 900, gradientUnits: "userSpaceOnUse" },
    defs,
  );
  const st = ["0", "0.35", "0.75", "1"].map((o) =>
    el("stop", { offset: o, "stop-color": "#fff" }, rg),
  );
  el("rect", { x: -3000, y: -3000, width: 8000, height: 8000, fill: `url(#${gid})` }, dark);
  const add = grp(svg, { style: "mix-blend-mode:screen" });
  const gid2 = uid("r");
  const rg2 = el(
    "radialGradient",
    { id: gid2, cx: 540, cy: 960, r: 400, gradientUnits: "userSpaceOnUse" },
    defs,
  );
  const s2a = el("stop", { offset: 0, "stop-color": "#ff9a3a", "stop-opacity": 0.4 }, rg2);
  el("stop", { offset: 1, "stop-color": "#ff9a3a", "stop-opacity": 0 }, rg2);
  el("rect", { x: -3000, y: -3000, width: 8000, height: 8000, fill: `url(#${gid2})` }, add);
  return {
    dark,
    add,
    // screen-space light at (x,y), radius r, intensity k; cols = [centre, mid, edge, outside]
    set(x, y, r, k, cols, glow = 0.4, glowCol = "#ff9a3a") {
      const C = cols || ["#fff2d8", "#d0a070", "#5a3a50", base];
      rg.setAttribute("cx", x.toFixed(1));
      rg.setAttribute("cy", y.toFixed(1));
      rg.setAttribute("r", Math.max(40, r).toFixed(1));
      rg2.setAttribute("cx", x.toFixed(1));
      rg2.setAttribute("cy", y.toFixed(1));
      rg2.setAttribute("r", Math.max(20, r * 0.45).toFixed(1));
      st[0].setAttribute("stop-color", mixHex(C[3], C[0], k));
      st[1].setAttribute("stop-color", mixHex(C[3], C[1], k));
      st[2].setAttribute("stop-color", mixHex(C[3], C[2], Math.min(1, k * 1.2)));
      st[3].setAttribute("stop-color", C[3]);
      s2a.setAttribute("stop-color", glowCol);
      add.setAttribute("opacity", (glow * k).toFixed(3));
    },
  };
}
// screen-space grade: a colour wash (multiply) and a vignette, fixed to the frame
function grade(svg, defs, col = "#ffffff", vig = 0.55) {
  const g = grp(svg);
  const wash = el(
    "rect",
    { x: 0, y: 0, width: 1080, height: 1920, fill: col, style: "mix-blend-mode:multiply" },
    g,
  );
  const v = rad(
    defs,
    [
      [0, "#000", 0],
      [0.55, "#000", 0],
      [1, "#000", vig],
    ],
    0.5,
    0.48,
    0.75,
  );
  el("rect", { x: 0, y: 0, width: 1080, height: 1920, fill: v }, g);
  return { g, wash };
}
// ---------- skies
const SKY = {
  dawn: [
    [0, "#141c44"],
    [0.35, "#4a3a72"],
    [0.62, "#c06a72"],
    [0.82, "#f6a46a"],
    [1, "#ffdc9a"],
  ],
  day: [
    [0, "#3d6fb0"],
    [0.6, "#8fb8dc"],
    [1, "#e6e2cc"],
  ],
  gold: [
    [0, "#2c3c74"],
    [0.4, "#8a6a8a"],
    [0.7, "#f0a06a"],
    [1, "#ffe0a0"],
  ],
  dusk: [
    [0, "#1a1a3a"],
    [0.4, "#5a3a6a"],
    [0.75, "#c86a52"],
    [1, "#f2a062"],
  ],
  night: [
    [0, "#04060f"],
    [0.55, "#0e1834"],
    [1, "#24345a"],
  ],
};
// a sky gradient from y0 (zenith) to y1 (the horizon), solid beyond both ends
function sky(parent, defs, mode, opts = {}) {
  const g = grp(parent);
  const S = SKY[mode],
    y0 = opts.y0 == null ? -700 : opts.y0,
    y1 = opts.y1 == null ? 1250 : opts.y1;
  el("rect", { x: -3000, y: -4000, width: 8000, height: 4000 + y0 + 1, fill: S[0][1] }, g);
  el("rect", { x: -3000, y: y0, width: 8000, height: y1 - y0, fill: lin(defs, S, 0, 0, 0, 1) }, g);
  el("rect", { x: -3000, y: y1 - 1, width: 8000, height: 4000, fill: S[S.length - 1][1] }, g);
  if (mode === "night") {
    const R = rng(5);
    for (let i = 0; i < 260; i++)
      el(
        "circle",
        {
          cx: -1200 + R() * 3600,
          cy: y0 - 800 + R() * (y1 - y0 + 600),
          r: R() < 0.1 ? 2 : 1,
          fill: "#dfe6ff",
          opacity: 0.25 + R() * 0.6,
        },
        g,
      );
  }
  return g;
}
function sunDisc(parent, defs, x, y, r, col = "#fff2c8", glow = "#ffb86a") {
  const g = grp(parent);
  el(
    "circle",
    { cx: x, cy: y, r: r * 5, fill: glow, opacity: 0.16, filter: `url(#${FX}-glow2)` },
    g,
  );
  el(
    "circle",
    { cx: x, cy: y, r: r * 2.2, fill: glow, opacity: 0.3, filter: `url(#${FX}-glow2)` },
    g,
  );
  el("circle", { cx: x, cy: y, r, fill: col }, g);
  return g;
}
function moonDisc(parent, defs, x, y, r) {
  const g = grp(parent);
  el(
    "circle",
    { cx: x, cy: y, r: r * 4, fill: "#9fb4e8", opacity: 0.12, filter: `url(#${FX}-glow2)` },
    g,
  );
  el("circle", { cx: x, cy: y, r, fill: "#e8eeff" }, g);
  el("circle", { cx: x - r * 0.3, cy: y - r * 0.2, r: r * 0.22, fill: "#c4cce6", opacity: 0.7 }, g);
  el(
    "circle",
    { cx: x + r * 0.25, cy: y + r * 0.3, r: r * 0.15, fill: "#c4cce6", opacity: 0.6 },
    g,
  );
  return g;
}
function cloudBank(parent, defs, seed, x0, x1, y, n, col, op = 0.8, s = 1) {
  const g = grp(parent);
  const R = rng(seed);
  for (let i = 0; i < n; i++) {
    const x = x0 + ((x1 - x0) * (i + R() * 0.6)) / n,
      w = (160 + R() * 260) * s,
      h = (40 + R() * 50) * s;
    const yy = y + (R() - 0.5) * 80 * s;
    el(
      "ellipse",
      { cx: x, cy: yy, rx: w, ry: h, fill: col, opacity: op * 0.6, filter: `url(#${FX}-blur8)` },
      g,
    );
    el(
      "ellipse",
      {
        cx: x + w * 0.2,
        cy: yy - h * 0.4,
        rx: w * 0.55,
        ry: h * 0.8,
        fill: col,
        opacity: op * 0.5,
        filter: `url(#${FX}-blur8)`,
      },
      g,
    );
  }
  return g;
}
// ---------- the highlands: a ridge of flat-topped ambas as one silhouette, coloured by depth (0 far .. 1 near),
// with a glowing rim on the top edge when the light is behind them
function ridgePts(seed, x0, x1, y, h) {
  const R = rng(seed);
  const pts = [[x0, y]];
  let x = x0;
  while (x < x1) {
    const w = 180 + R() * 360,
      hh = h * (0.45 + R() * 0.65),
      top = y - hh,
      gap = 40 + R() * 160;
    // talus up, a cliff, the flat top with a notch or two, a cliff, talus down
    pts.push([x + gap * 0.5, y - hh * 0.18]);
    pts.push([x + gap * 0.8, y - hh * 0.42]);
    pts.push([x + gap, top + hh * 0.12]);
    pts.push([x + gap + 8, top]);
    const steps = 1 + Math.floor(R() * 3);
    for (let k = 1; k <= steps; k++) {
      const xx = x + gap + (w * k) / (steps + 1);
      const dy = (R() - 0.5) * hh * 0.12;
      pts.push([xx - 10, top + dy * 0.3]);
      pts.push([xx, top + dy]);
    }
    pts.push([x + gap + w - 8, top + (R() - 0.5) * 6]);
    pts.push([x + gap + w, top + hh * 0.14]);
    pts.push([x + gap + w + gap * 0.25, y - hh * 0.4]);
    pts.push([x + gap + w + gap * 0.6, y - hh * 0.16]);
    x += gap + w + gap * 0.6;
  }
  pts.push([x1 + 400, y]);
  return pts;
}
function ambas(parent, defs, seed, x0, x1, y, h, base, haze, depth, L, opts = {}) {
  const g = grp(parent);
  const pts = ridgePts(seed, x0, x1, y, h);
  const top = mixHex(tint(base, L.amb), haze, (1 - depth) * 0.75),
    bot = mixHex(top, haze, 0.55);
  const ridge = "M" + pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" L");
  const d = ridge + ` L${x1 + 400},${y + 2400} L${x0},${y + 2400} Z`;
  el(
    "path",
    {
      d,
      fill: lin(
        defs,
        [
          [0, top],
          [0.12, top],
          [0.3, bot],
          [1, bot],
        ],
        0,
        0,
        0,
        1,
      ),
    },
    g,
  );
  // cliff striations, faint
  const R = rng(seed + 9);
  let st = "";
  for (let i = 1; i < pts.length - 1; i++) {
    const [px, py] = pts[i];
    if (py < y - h * 0.3 && R() < 0.8)
      st += `M${px + (R() - 0.5) * 30},${py + 12} l${(R() - 0.5) * 8},${h * (0.15 + R() * 0.25)} `;
  }
  line(g, st, mixHex(top, "#000000", 0.2), 2, { opacity: 0.25 + depth * 0.25 });
  texture(g, d, "mottle", 0.25 + depth * 0.3);
  // rim of light on the ridge, strongest far away (backlight) or on near ridges (side light)
  if (opts.rim !== false) {
    line(g, ridge, L.rim, 6 + depth * 4, {
      opacity: (0.35 - depth * 0.15) * (opts.rimK || 1),
      filter: `url(#${FX}-blur3)`,
    });
    line(g, ridge, L.rim, 1.6 + depth, { opacity: (0.7 - depth * 0.3) * (opts.rimK || 1) });
  }
  if (depth > 0.6) line(g, ridge, INK, 2, { opacity: 0.5 });
  return g;
}
function hillBand(parent, defs, seed, x0, x1, y, amp, col, L, depth = 1, top = null) {
  const R = rng(seed);
  const pts = [];
  for (let x = x0; x <= x1; x += 120)
    pts.push([x, y - amp * (0.5 + 0.5 * Math.sin(x / 340 + seed) * (0.6 + R() * 0.4))]);
  const d = crD(pts, false) + ` L${x1},${y + 3000} L${x0},${y + 3000} Z`;
  const [l, s] = [tint(col, L.key), tint(col, L.amb)];
  const g = grp(parent);
  el(
    "path",
    {
      d,
      fill: lin(
        defs,
        [
          [0, top || l],
          [0.04, l],
          [0.35, s],
          [1, s],
        ],
        0,
        0,
        0,
        1,
      ),
    },
    g,
  );
  texture(g, d, "mottle", 0.4 * depth);
  line(g, crD(pts, false), INK, 2.2 * depth, { opacity: 0.6 });
  return g;
}
// an umbrella acacia
function acacia(parent, defs, x, y, s, L, col = "#4a6a32", seed = 1) {
  const g = grp(parent, { transform: `translate(${x},${y}) scale(${s})` });
  const tr = tone("#5a3a26", L),
    lf = tone(col, L);
  shape(
    g,
    "M-8,0 C-6,-40 -12,-80 -40,-120 L-30,-124 C-8,-96 0,-76 2,-60 C8,-80 20,-104 44,-126 L52,-120 C28,-96 14,-60 10,0 Z",
    tr[1],
    { w: 2.4 },
  );
  const R = rng(seed);
  for (let i = 0; i < 6; i++) {
    const cx = -90 + i * 36 + (R() - 0.5) * 10,
      cy = -138 - Math.sin((i / 5) * Math.PI) * 18 + (R() - 0.5) * 6;
    const d = `M${cx - 50},${cy} C${cx - 40},${cy - 30} ${cx + 40},${cy - 30} ${cx + 50},${cy} C${cx + 30},${cy + 14} ${cx - 30},${cy + 14} ${cx - 50},${cy} Z`;
    shape(g, d, celR(defs, lf[0], lf[1], L.ang, 0.6), { w: 2.2 });
  }
  return g;
}
// a eucalyptus: a pale, slightly leaning trunk and loose drooping clumps of leaves
function eucalyptus(parent, defs, x, y, h, L, seed = 1) {
  const g = grp(parent, { transform: `translate(${x},${y})` });
  const R = rng(seed);
  const tr = tone("#b8aa96", L),
    lf = tone("#5a6e4a", L);
  const lean = (R() - 0.5) * 40;
  shape(
    g,
    `M-9,0 C-7,${-h * 0.4} ${lean * 0.6 - 4},${-h * 0.75} ${lean - 2},${-h} L${lean + 3},${-h} C${lean * 0.6 + 4},${-h * 0.75} 7,${-h * 0.4} 11,0 Z`,
    celR(defs, tr[0], tr[1], L.ang, 0.6),
    { w: 2 },
  );
  for (let i = 0; i < 4; i++) {
    const yy = -h * (0.5 + R() * 0.12),
      side = i % 2 ? 1 : -1;
    line(
      g,
      `M${lean * 0.5},${yy} q${side * 30},${-20} ${side * (50 + R() * 30)},${-50 - R() * 30}`,
      tr[1],
      4,
    );
  }
  const blobs = [];
  for (let i = 0; i < 7; i++) {
    const k = i / 6,
      cy = -h * (0.55 + k * 0.45) + (R() - 0.5) * 20,
      cx = lean * (0.5 + k * 0.5) + (R() - 0.5) * (90 - k * 40) + (i % 2 ? 40 : -40) * (1 - k),
      rw = (70 - k * 26) * (0.8 + R() * 0.4),
      rh = rw * (0.55 + R() * 0.2);
    const pts = [];
    for (let j = 0; j < 9; j++) {
      const a = (j / 9) * Math.PI * 2,
        rr = 0.78 + R() * 0.3;
      pts.push([
        cx + Math.cos(a) * rw * rr,
        cy + Math.sin(a) * rh * rr + (Math.sin(a) > 0 ? rh * 0.35 : 0),
      ]);
    }
    blobs.push([cy, crD(pts, true)]);
  }
  blobs
    .sort((a, b) => a[0] - b[0])
    .forEach(([, d]) => {
      shape(g, d, celR(defs, lf[0], lf[1], L.ang, 0.58), { w: 2 });
      texture(g, d, "tex", 0.35);
    });
  return g;
}
function grassTufts(parent, seed, x0, x1, y, n, col, hgt = 26, w = 2) {
  const R = rng(seed);
  let d = "";
  for (let i = 0; i < n; i++) {
    const x = x0 + R() * (x1 - x0),
      yy = y + (R() - 0.5) * 30,
      h = hgt * (0.5 + R());
    d += `M${x - 6},${yy} Q${x - 4},${yy - h * 0.6} ${x - 10},${yy - h} M${x},${yy} Q${x + 1},${yy - h * 0.7} ${x + 3},${yy - h * 1.15} M${x + 5},${yy} Q${x + 7},${yy - h * 0.5} ${x + 13},${yy - h * 0.9} `;
  }
  return line(parent, d, col, w);
}
// ---------- moving particles: dust motes, embers, sparks. Deterministic: position is a function of t.
function particles(parent, seed, n, box, opts = {}) {
  const R = rng(seed);
  const ps = [];
  const g = grp(parent, opts.blend ? { style: `mix-blend-mode:${opts.blend}` } : {});
  for (let i = 0; i < n; i++) {
    const p = {
      x: box[0] + R() * box[2],
      y: box[1] + R() * box[3],
      r: (opts.r || 2) * (0.5 + R()),
      ph: R() * 10,
      sp: 0.5 + R(),
      o: 0.3 + R() * 0.7,
    };
    p.e = el("circle", { r: p.r, fill: opts.col || "#ffe8b0" }, g);
    if (opts.glow) p.e.setAttribute("filter", `url(#${FX}-glow)`);
    ps.push(p);
  }
  return {
    g,
    set(t, k = 1) {
      const vx = opts.vx || 0,
        vy = opts.vy || -10;
      ps.forEach((p) => {
        let x = p.x + (vx * p.sp + Math.sin(t * 0.7 + p.ph) * (opts.wob || 10)) * t,
          y = p.y + vy * p.sp * t + Math.cos(t * 0.9 + p.ph) * (opts.wob || 10);
        x = box[0] + ((((x - box[0]) % box[2]) + box[2]) % box[2]);
        y = box[1] + ((((y - box[1]) % box[3]) + box[3]) % box[3]);
        p.e.setAttribute("cx", x.toFixed(1));
        p.e.setAttribute("cy", y.toFixed(1));
        const fl = opts.flicker ? 0.5 + 0.5 * Math.sin(t * 9 + p.ph * 3) : 1;
        p.e.setAttribute("opacity", (p.o * k * fl).toFixed(3));
      });
    },
  };
}
// a puff of dust or smoke at a time: returns set(t)
function puff(parent, x, y, t0, opts = {}) {
  const g = grp(parent);
  const R = rng(Math.floor(x * 7 + y * 13 + t0 * 101));
  const n = opts.n || 7,
    ps = [];
  for (let i = 0; i < n; i++)
    ps.push({
      a: (R() - 0.5) * Math.PI * (opts.spread || 1.2) - Math.PI / 2,
      v: 40 + R() * 90,
      r: 10 + R() * 18,
      e: el("circle", { fill: opts.col || "#c8b090", filter: `url(#${FX}-blur8)` }, g),
    });
  return (t) => {
    const u = t - t0,
      life = opts.life || 1.2;
    ps.forEach((p) => {
      if (u < 0 || u > life) return p.e.setAttribute("opacity", 0);
      const k = u / life;
      p.e.setAttribute("cx", (x + Math.cos(p.a) * p.v * Math.sqrt(k) * (opts.s || 1)).toFixed(1));
      p.e.setAttribute(
        "cy",
        (y + Math.sin(p.a) * p.v * Math.sqrt(k) * 0.6 * (opts.s || 1) - k * 20).toFixed(1),
      );
      p.e.setAttribute("r", (p.r * (0.5 + k * 1.6) * (opts.s || 1)).toFixed(1));
      p.e.setAttribute("opacity", ((opts.op || 0.55) * (1 - k)).toFixed(3));
    });
  };
}
// soft light shafts (screen blend)
function godRays(parent, defs, x, y, ang, len, spread, n, col, op = 0.25) {
  const g = grp(parent, { style: "mix-blend-mode:screen" });
  const R = rng(Math.floor(x + y));
  const shafts = [];
  for (let i = 0; i < n; i++) {
    const a = ((ang + (i / (n - 1) - 0.5) * spread) * Math.PI) / 180,
      w = 20 + R() * 60;
    const dx = Math.cos(a) * len,
      dy = Math.sin(a) * len,
      nx = -Math.sin(a) * w,
      ny = Math.cos(a) * w;
    const gr = lin(
      defs,
      [
        [0, col, op],
        [1, col, 0],
      ],
      0,
      0,
      1,
      0,
    );
    const p = el(
      "path",
      {
        d: `M${x},${y} L${x + dx + nx},${y + dy + ny} L${x + dx - nx},${y + dy - ny} Z`,
        fill: col,
        opacity: op * (0.4 + R() * 0.6),
        filter: `url(#${FX}-blur8)`,
      },
      g,
    );
    shafts.push([p, R() * 6]);
  }
  return {
    g,
    set(t, k = 1) {
      shafts.forEach(([p, ph]) =>
        p.setAttribute("opacity", (op * k * (0.55 + 0.45 * Math.sin(t * 0.6 + ph))).toFixed(3)),
      );
    },
  };
}
function fogBand(parent, y, h, color, op, x0 = -1500, x1 = 2600) {
  return el(
    "rect",
    {
      x: x0,
      y: y - h / 2,
      width: x1 - x0,
      height: h,
      fill: color,
      opacity: op,
      filter: `url(#${FX}-fog)`,
    },
    parent,
  );
}
// ---------- fire: a torch flame or a campfire, flickering
function flame(parent, defs, x, y, s = 1, seed = 1) {
  const g = grp(parent, { transform: `translate(${x},${y}) scale(${s})` });
  const glow = el(
    "circle",
    { cx: 0, cy: -20, r: 70, fill: "#ff9a3a", opacity: 0.35, filter: `url(#${FX}-glow2)` },
    g,
  );
  const outer = el("path", { fill: "#ff7a1a" }, g),
    inner = el("path", { fill: "#ffd76a" }, g),
    core = el("path", { fill: "#fff6d0" }, g);
  return {
    g,
    set(t) {
      const f = (k, a) => fbm(t * 6 + k, seed + a);
      const fl = (w, h, k) => {
        const sx = (f(k, 1) - 0.5) * w * 0.8,
          hh = h * (0.8 + f(k, 2) * 0.4);
        return `M${-w},0 C${-w},${-hh * 0.4} ${sx - w * 0.3},${-hh * 0.7} ${sx},${-hh} C${sx + w * 0.3},${-hh * 0.7} ${w},${-hh * 0.4} ${w},0 C${w * 0.5},${w * 0.5} ${-w * 0.5},${w * 0.5} ${-w},0 Z`;
      };
      outer.setAttribute("d", fl(18, 64, 0));
      inner.setAttribute("d", fl(12, 44, 3));
      core.setAttribute("d", fl(6, 24, 7));
      glow.setAttribute("opacity", (0.28 + f(9, 4) * 0.2).toFixed(3));
    },
  };
}
// ---------- stone: a cel-shaded block with chisel marks
function stoneBlock(parent, defs, d, base, L, seed = 3) {
  const g = grp(parent);
  const c = tone(base, L);
  shape(g, d, celR(defs, c[0], c[1], L.ang, 0.62, 0.05, 0.4), { w: 3 });
  texture(g, d, "mottle", 0.5);
  texture(g, d, "tex", 0.3);
  return g;
}
// ---------- a Ge'ez / Latin line of text in a font, with an optional ink reveal (clip from the left)
function textLine(parent, defs, str, x, y, size, opts = {}) {
  const g = grp(parent);
  const t = el(
    "text",
    {
      x,
      y,
      "font-family": opts.font || '"EB Garamond", serif',
      "font-size": size,
      "font-weight": opts.weight || 400,
      fill: opts.fill || "#2a1810",
      "text-anchor": opts.anchor || "middle",
      "letter-spacing": opts.ls || 0,
    },
    g,
  );
  t.textContent = str;
  if (opts.stroke) {
    t.setAttribute("stroke", opts.stroke);
    t.setAttribute("stroke-width", opts.sw || 2);
    t.setAttribute("paint-order", "stroke");
  }
  const cid = uid("c");
  const cr = el(
    "rect",
    { x: x - 2000, y: y - size * 1.5, width: 0, height: size * 2.2 },
    el("clipPath", { id: cid }, defs),
  );
  g.setAttribute("clip-path", `url(#${cid})`);
  const w = opts.w || size * str.length * 0.6;
  const left = opts.anchor === "start" ? x - 30 : x - w / 2 - 70;
  cr.setAttribute("x", left);
  return {
    g,
    reveal(k) {
      cr.setAttribute("width", Math.max(0, (w + 140) * clamp(k)).toFixed(1));
    },
  };
}
// ---------- parchment page with a ruled border, for the manuscript scenes
function parchment(parent, defs, x, y, w, h, opts = {}) {
  const g = grp(parent);
  const d = `M${x},${y} L${x + w},${y} L${x + w},${y + h} L${x},${y + h} Z`;
  el(
    "path",
    {
      d,
      fill: lin(
        defs,
        [
          [0, "#efdcb0"],
          [0.5, "#e6cf9c"],
          [1, "#d8bd86"],
        ],
        0,
        0,
        1,
        1,
      ),
    },
    g,
  );
  texture(g, d, "mottle", opts.mottle == null ? 0.55 : opts.mottle);
  texture(g, d, "tex", 0.35);
  return g;
}
// a manuscript-style figure (flat, no rim, ink outline) for paintings within the film
const FLAT = { ang: -90, key: [1, 1, 1], amb: [0.86, 0.84, 0.82], rim: "#fff", rimOn: false };

// ---------- Bete Giyorgis, the cross church cut down into the rock at Roha
function crossD(r, w, cx = 0, cy = 0) {
  return `M${cx - w},${cy - r} L${cx + w},${cy - r} L${cx + w},${cy - w} L${cx + r},${cy - w} L${cx + r},${cy + w} L${cx + w},${cy + w} L${cx + w},${cy + r} L${cx - w},${cy + r} L${cx - w},${cy + w} L${cx - r},${cy + w} L${cx - r},${cy - w} L${cx - w},${cy - w} Z`;
}
// seen from straight above: the rock plateau, the square trench, the roof with its three nested crosses; sun from the upper left
function rockChurchPlan(parent, defs, L, R0 = 300) {
  const g = grp(parent);
  const rock = tone("#b07a5c", L),
    roof = tone("#c48a66", L);
  const P = R0 * 1.55;
  el("rect", { x: -2400, y: -2400, width: 4800, height: 4800, fill: rock[0] }, g);
  texture(g, "M-2400,-2400 H2400 V2400 H-2400 Z", "mottle", 0.35);
  texture(g, "M-2400,-2400 H2400 V2400 H-2400 Z", "tex", 0.4);
  // cracks and strata in the tuff
  const Rc = rng(77);
  let cr = "";
  for (let i = 0; i < 60; i++) {
    let x = (Rc() - 0.5) * 3600,
      y = (Rc() - 0.5) * 3600;
    cr += `M${x.toFixed(0)},${y.toFixed(0)}`;
    for (let k = 0; k < 4; k++)
      cr += ` l${((Rc() - 0.5) * 120).toFixed(0)},${((Rc() - 0.3) * 80).toFixed(0)}`;
  }
  line(g, cr, rock[1], 3, { opacity: 0.5 });
  // scrub on the plateau
  const R = rng(41);
  for (let i = 0; i < 140; i++) {
    const x = (R() - 0.5) * 3600,
      y = (R() - 0.5) * 3600;
    if (Math.abs(x) < P + 120 && Math.abs(y) < P + 120) continue;
    const r = 14 + R() * 26,
      bc = tone("#5a6a34", L);
    el("circle", { cx: x + r * 0.4, cy: y + r * 0.4, r, fill: "#000", opacity: 0.25 }, g);
    el(
      "circle",
      {
        cx: x,
        cy: y,
        r,
        fill: celR(defs, bc[0], bc[1], -135, 0.6),
        stroke: INK,
        "stroke-width": 2,
      },
      g,
    );
  }
  // the pit: dark floor, walls in shade on the lit side
  const pit = `M${-P},${-P} H${P} V${P} H${-P} Z`;
  shape(g, pit, mixHex(rock[1], "#1a0e10", 0.45), { w: 4 });
  el(
    "path",
    {
      d: `M${-P},${-P} H${P} L${P - 40},${-P + 40} H${-P + 40} V${P - 40} L${-P},${P} Z`,
      fill: mixHex(rock[1], "#000", 0.35),
    },
    g,
  );
  texture(g, pit, "mottle", 0.6);
  // the trench steps down from one side
  const steps = grp(g);
  for (let i = 0; i < 7; i++)
    shape(
      steps,
      `M${-P - 160 + i * 22},${-60} h22 v120 h-22 Z`,
      mixHex(rock[0], "#000", i * 0.06),
      { w: 1.8 },
    );
  // the church's shadow on the pit floor
  el(
    "path",
    {
      d: crossD(R0, R0 * 0.36, 34, 34),
      fill: "#100608",
      opacity: 0.55,
      filter: `url(#${FX}-blur3)`,
    },
    g,
  );
  // the roof: three nested crosses, each a step up
  [1, 0.78, 0.56].forEach((k, i) => {
    const d = crossD(R0 * k, R0 * 0.36 * k);
    shape(g, d, i === 0 ? roof[0] : mixHex(roof[0], "#fff4e0", i * 0.08), { w: 3.4 - i * 0.6 });
    // shade on the lower-right edges of each step
    el(
      "path",
      {
        d: `M${R0 * k},${-R0 * 0.36 * k} V${R0 * 0.36 * k} H${R0 * 0.36 * k} V${R0 * k} H${-R0 * 0.36 * k} l10,-10 H${R0 * 0.36 * k - 10} V${R0 * 0.36 * k - 10} H${R0 * k - 10} V${-R0 * 0.36 * k + 10} Z`,
        fill: roof[1],
        opacity: 0.8,
      },
      g,
    );
    texture(g, d, "mottle", 0.35);
  });
  return { g, P };
}
// one arm of the church seen from the trench: plinth, two rows of windows, roof edge. Base centre at (0,0), height ~ h
function rockChurchFacade(parent, defs, L, w = 380, h = 980) {
  const g = grp(parent);
  const st = tone("#c08462", L);
  const body = `M${-w / 2},0 V${-h} H${w / 2} V0 Z`;
  shape(g, body, celR(defs, st[0], st[1], L.ang, 0.66, 0.05, 0.5), { w: 3.6 });
  texture(g, body, "mottle", 0.6);
  texture(g, body, "tex", 0.35);
  // plinth steps
  for (let i = 0; i < 3; i++)
    shape(
      g,
      `M${-w / 2 - 40 + i * 12},${-i * 26} H${w / 2 + 40 - i * 12} V${-(i + 1) * 26} H${-w / 2 - 40 + i * 12} Z`,
      tone(mixHex("#c08462", "#7a4a36", 0.2 + i * 0.1), L)[i ? 0 : 1],
      { w: 2.6 },
    );
  // string courses
  [-h * 0.34, -h * 0.66, -h + 40].forEach((y) =>
    shape(g, `M${-w / 2 - 6},${y} H${w / 2 + 6} V${y - 14} H${-w / 2 - 6} Z`, st[0], { w: 2.4 }),
  );
  // lower blind windows (rectangular), upper windows with the arched, cross-topped heads
  const win = (x, y, ww, hh, arch) => {
    const d = arch
      ? `M${x - ww / 2},${y} V${y - hh * 0.7} Q${x - ww / 2},${y - hh} ${x},${y - hh} Q${x + ww / 2},${y - hh} ${x + ww / 2},${y - hh * 0.7} V${y} Z`
      : `M${x - ww / 2},${y} V${y - hh} H${x + ww / 2} V${y} Z`;
    shape(g, d, "#2a1216", { w: 3 });
    el(
      "path",
      {
        d,
        fill: "none",
        stroke: st[1],
        "stroke-width": 8,
        opacity: 0.7,
        transform: "translate(-4,-4)",
      },
      g,
    );
    if (arch) line(g, `M${x},${y - hh - 10} v-26 M${x - 12},${y - hh - 26} h24`, st[1], 6);
  };
  win(-w * 0.22, -h * 0.4, 58, 110, false);
  win(w * 0.22, -h * 0.4, 58, 110, false);
  win(-w * 0.22, -h * 0.72, 62, 150, true);
  win(w * 0.22, -h * 0.72, 62, 150, true);
  win(0, -h * 0.08, 90, 170, false);
  // the roof cross seen edge-on, and the light along the top
  shape(g, `M${-w / 2 - 10},${-h} H${w / 2 + 10} V${-h - 18} H${-w / 2 - 10} Z`, st[0], { w: 2.4 });
  if (L.rimOn) line(g, `M${-w / 2 - 10},${-h - 18} H${w / 2 + 10}`, L.rim, 4, { opacity: 0.8 });
  return g;
}
// a rock wall of the trench: a tall slab, its inner edge ragged, chisel marks
function trenchWall(parent, defs, L, x, side, y0, y1, seed = 5) {
  const R = rng(seed),
    pts = [];
  for (let y = y0; y <= y1; y += 60) pts.push([x + side * (R() * 26), y]);
  const far = x + side * 900;
  const d = `M${far},${y0} L${pts.map((p) => p.join(",")).join(" L")} L${far},${y1} Z`;
  const c = tone("#9a6248", L);
  const g = grp(parent);
  shape(
    g,
    d,
    lin(
      defs,
      [
        [0, c[side > 0 ? 0 : 1]],
        [1, mixHex(c[1], "#000", 0.25)],
      ],
      0,
      0,
      0,
      1,
    ),
    { w: 3.4 },
  );
  texture(g, d, "mottle", 0.7);
  let cm = "";
  for (let i = 0; i < 90; i++) {
    const yy = y0 + R() * (y1 - y0),
      xx = x + side * (40 + R() * 500);
    cm += `M${xx},${yy} l${side * (8 + R() * 10)},${6 + R() * 8} `;
  }
  line(g, cm, mixHex(c[1], "#000", 0.3), 2.4, { opacity: 0.55 });
  return g;
}
// ---------- furniture and props
// a throne in profile (facing right): a tall carved back on the left, a cushioned seat; the seat top is at (0,-170)
function throne(parent, defs, L, x, y, s = 1) {
  const g = grp(parent, { transform: `translate(${x},${y}) scale(${s})` });
  const wd = tone("#6a3420", L),
    gold = tone("#d9a43a", L),
    cl = tone("#8a1e2e", L);
  const back = "M-96,0 V-520 Q-96,-552 -70,-556 Q-46,-552 -46,-520 V-180 H-40 V0 Z";
  shape(g, back, celR(defs, wd[0], wd[1], L.ang, 0.6), { w: 3.4 });
  shape(g, "M-86,-200 V-500 H-56 V-200 Z", celR(defs, cl[0], cl[1], L.ang, 0.6), { w: 2.4 });
  shape(
    g,
    "M-82,-556 h24 v-36 h18 v-18 h-18 v-28 h-24 v28 h-18 v18 h18 Z",
    celR(defs, gold[0], gold[1], L.ang, 0.6),
    { w: 2.4 },
  );
  shape(g, "M-60,-170 H110 V-140 H-60 Z", celR(defs, wd[0], wd[1], L.ang, 0.6), { w: 3 });
  shape(
    g,
    "M-50,-176 Q30,-196 100,-178 Q110,-170 100,-166 H-50 Z",
    celR(defs, cl[0], cl[1], L.ang, 0.6),
    { w: 2.6 },
  );
  shape(
    g,
    "M80,-140 H104 V0 H80 Z M-50,-140 H-26 V0 H-50 Z",
    celR(defs, wd[0], wd[1], L.ang, 0.6),
    { w: 2.6 },
  );
  line(g, "M-60,-156 H110", gold[0], 4);
  shape(g, "M-140,-30 H200 V0 H-140 Z", celR(defs, gold[0], gold[1], L.ang, 0.6), { w: 2.6 });
  return g;
}
function candle(parent, defs, x, y, s = 1, seed = 1) {
  const g = grp(parent, { transform: `translate(${x},${y}) scale(${s})` });
  shape(
    g,
    "M-9,0 V-70 H9 V0 Z",
    lin(
      defs,
      [
        [0, "#f6ecd0"],
        [1, "#d8c49a"],
      ],
      0,
      0,
      1,
      0,
    ),
    { w: 2 },
  );
  const f = flame(g, defs, 0, -70, 0.45, seed);
  return { g, set: (t) => f.set(t) };
}
// a papyrus reed boat (tankwa), facing right, waterline at y=0
function tankwa(parent, defs, L, x, y, s = 1) {
  const g = grp(parent, { transform: `translate(${x},${y}) scale(${s})` });
  const c = tone("#c8a45a", L);
  const d =
    "M-150,-10 C-170,-40 -176,-58 -168,-64 C-120,-30 100,-30 168,-64 C176,-58 170,-40 150,-10 C80,8 -80,8 -150,-10 Z";
  shape(g, d, celR(defs, c[0], c[1], L.ang, 0.6), { w: 3 });
  line(g, "M-130,-30 C-60,-18 60,-18 130,-30 M-110,-16 C-40,-6 40,-6 110,-16", c[1], 2.4, {
    opacity: 0.8,
  });
  return g;
}
// a round church with a conical thatch roof and a cross, base centre (0,0)
function roundChurch(parent, defs, L, x, y, s = 1) {
  const g = grp(parent, { transform: `translate(${x},${y}) scale(${s})` });
  const wall = tone("#e2d4b8", L),
    th = tone("#a07a3a", L),
    gold = tone("#d9a43a", L);
  shape(g, "M-130,0 V-110 H130 V0 Z", celR(defs, wall[0], wall[1], L.ang, 0.62), { w: 3 });
  texture(g, "M-130,0 V-110 H130 V0 Z", "mottle", 0.4);
  shape(g, "M-26,0 V-70 Q0,-92 26,-70 V0 Z", "#2a1a14", { w: 2.6 });
  const roof = "M-170,-100 L0,-270 L170,-100 Q0,-80 -170,-100 Z";
  shape(g, roof, celR(defs, th[0], th[1], L.ang, 0.6), { w: 3 });
  texture(g, roof, "tex", 0.5);
  line(g, "M-110,-140 L0,-250 M-40,-104 L0,-250 M40,-104 L0,-250 M110,-140 L0,-250", th[1], 2, {
    opacity: 0.6,
  });
  shape(g, "M-4,-270 V-330 H4 V-270 Z M-18,-310 H18 V-302 H-18 Z", gold[0], { w: 2 });
  return g;
}
// a closed book with a tooled leather cover, centre (0,0)
function bookClosed(parent, defs, L, x, y, s = 1, col = "#6a2a1a") {
  const g = grp(parent, { transform: `translate(${x},${y}) scale(${s})` });
  const c = tone(col, L),
    gold = tone("#d9a43a", L);
  shape(g, "M-180,-250 H190 V250 H-180 Z", "#e8dcc0", { w: 3 });
  shape(g, "M-196,-260 H180 V240 H-196 Z", celR(defs, c[0], c[1], L.ang, 0.6), { w: 3.4 });
  texture(g, "M-196,-260 H180 V240 H-196 Z", "mottle", 0.6);
  line(g, "M-170,-234 H154 V214 H-170 Z", gold[0], 4);
  line(g, crossD(110, 26, -8, -10), gold[0], 5);
  return g;
}

// ---------- the royal genealogy as a vine on a page: Solomon & Sheba (top) → the kings of Aksum → Yekuno Amlak (bottom).
// Page coordinates: x 140..940, y -1400..1700. Returns the parts so scenes can draw, reveal and break it.
function genealogy(parent, defs) {
  const g = grp(parent);
  parchment(g, defs, 100, -1500, 880, 3300, { mottle: 0.22 });
  line(g, "M130,-1470 H950 V1770 H130 Z", "#7a1a12", 6);
  line(g, "M146,-1454 H934 V1754 H146 Z", "#c89a3a", 3);
  const medal = (x, y, r, label, geez) => {
    const m = grp(g);
    el("circle", { cx: x, cy: y, r: r + 14, fill: "#c89a3a", stroke: INK, "stroke-width": 3 }, m);
    el("circle", { cx: x, cy: y, r, fill: "#e8d4a4", stroke: "#7a1a12", "stroke-width": 4 }, m);
    const inner = grp(m);
    const cid = uid("c");
    el("circle", { cx: x, cy: y, r: r - 2 }, el("clipPath", { id: cid }, defs));
    inner.setAttribute("clip-path", `url(#${cid})`);
    const lb = textLine(m, defs, label, x, y + r + 74, 50, {
      weight: 700,
      fill: "#2a1410",
      w: label.length * 26,
    });
    const gz = geez
      ? textLine(m, defs, geez, x, y + r + 128, 40, {
          font: '"Noto Serif Ethiopic", serif',
          weight: 700,
          fill: "#7a1a12",
          w: 260,
        })
      : null;
    return { m, inner, lb, gz };
  };
  // Solomon and the Queen of Sheba
  const top = medal(540, -1150, 150, "Solomon & the Queen of Sheba", "ሰሎሞን ወንግሥተ ሳባ");
  const sol = person(
    top.inner,
    defs,
    FLAT,
    {
      ...COSTUMES.zag,
      tunic: "#2c4f8a",
      cloak: "#b8322a",
      beard: "black",
      beardC: "#1e1612",
      crosses: false,
      crown: "yek",
    },
    { lite: true },
  );
  sol.set(mergeP(POSE.stand(0, 0), { x: 470, y: -620, s: 1.45, look: 0.2 }));
  const sheba = person(
    top.inner,
    defs,
    FLAT,
    {
      ...COSTUMES.priest,
      tunic: "#b8322a",
      cloak: "#d9a43a",
      cloakEdge: "#7a1a12",
      hair: "afro",
      hairC: "#1e1612",
      beard: "none",
      crown: "yek",
      skin: SKIN.light,
    },
    { lite: true },
  );
  sheba.set(mergeP(POSE.stand(0, 0), { x: 620, y: -610, s: 1.4, dir: -1, look: 0.2 }));
  // the kings of Aksum: a stele
  const aks = medal(540, -140, 130, "the kings of Aksum", "ነገሥተ አክሱም");
  const st = tone("#9a8a78", FLAT);
  shape(aks.inner, "M500,40 V-200 Q540,-260 580,-200 V40 Z", celR(defs, st[0], st[1], -90, 0.6), {
    w: 3,
  });
  for (let i = 0; i < 5; i++)
    shape(aks.inner, `M520,${-20 - i * 40} h40 v-22 h-40 Z`, "#4a3a30", { w: 1.6 });
  // Yekuno Amlak
  const yk = medal(540, 1140, 150, "Yekuno Amlak", "ይኩኖ አምላክ");
  const yp = person(yk.inner, defs, FLAT, { ...COSTUMES.yek, crown: "yek" }, { lite: true });
  yp.set(mergeP(POSE.stand(0, 0), { x: 500, y: 1720, s: 1.6, look: 0.2 }));
  // the vine: two stretches, each a perfect-freehand stroke with leaves
  const vinePts = (y0, y1, seed) => {
    const R = rng(seed),
      pts = [];
    for (let i = 0; i <= 100; i++) {
      const k = i / 100;
      pts.push([
        540 + Math.sin(k * Math.PI * 3 + seed) * 40 * Math.sin(k * Math.PI),
        lerp(y0, y1, k),
      ]);
    }
    return pts;
  };
  const upper = vinePts(-990, -310, 1),
    lower = vinePts(30, 980, 2);
  const vU = el("path", { fill: "#3a5a2a" }, g),
    vL = el("path", { fill: "#3a5a2a" }, g);
  const leaves = (pts, seed) => {
    const R = rng(seed),
      lv = [];
    for (let i = 8; i < pts.length - 4; i += 9) {
      const [x, y] = pts[i],
        side = (i / 9) % 2 ? 1 : -1;
      const e = shape(
        g,
        `M${x},${y} q${side * 30},-34 ${side * 64},-12 q${-side * 30},30 ${-side * 64},12 Z`,
        R() < 0.5 ? "#4a7a3a" : "#3a6a2e",
        { w: 2 },
      );
      lv.push([i / pts.length, e]);
    }
    return lv;
  };
  const lU = leaves(upper, 3),
    lL = leaves(lower, 4);
  g.insertBefore(vU, top.m);
  g.insertBefore(vL, top.m);
  const draw = (path, lv, pts, k) => {
    const n = Math.floor(clamp(k) * pts.length);
    path.setAttribute(
      "d",
      n > 2 ? pfPath(pts.slice(0, n), { size: 14, thinning: 0.3, smoothing: 0.7 }) : "",
    );
    lv.forEach(([u, e]) => e.setAttribute("opacity", u < k ? 1 : 0));
  };
  return { g, top, aks, yk, upper, lower, vU, vL, lU, lL, draw };
}
