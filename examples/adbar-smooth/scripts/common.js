/* eslint-disable no-unused-vars -- a library inlined into each scene by build.py; its functions are used there, not here */
// Shared drawing kit for the Adbar scenes. scripts/build.py inlines this into each
// composition (scene files cannot import each other). Everything is deterministic.
const NS = "http://www.w3.org/2000/svg";
const OUT = "#2a1a14";
function el(tag, attrs, parent) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (parent) parent.appendChild(e);
  return e;
}
function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}
function hash(a, b) {
  let h = (a * 374761393 + b * 668265263) >>> 0;
  h = ((h ^ (h >>> 13)) * 1274126177) >>> 0;
  return (h ^ (h >>> 16)) / 4294967296;
}

// ---- the warka tree: buttressed trunk, twisting roots, umbrella canopy, cloth ribbons
// pal: {trunk, trunkLight, trunkDark, leaf, leafLight, leafDark, ribbon:[...]}
function drawWarka(g, x, y, s, pal, opts = {}) {
  const T = el("g", { transform: `translate(${x},${y}) scale(${s})` }, g);
  const roots = el("g", {}, T);
  [
    "M-150,-40 C-260,-40 -400,-8 -620,30 C-400,18 -260,10 -130,6 Z",
    "M-120,-20 C-200,10 -260,60 -330,90 C-240,70 -170,40 -90,10 Z",
    "M150,-40 C260,-40 400,-6 640,28 C400,16 260,10 130,6 Z",
    "M120,-20 C210,14 280,56 360,84 C260,66 180,38 90,10 Z",
    "M-40,-10 C-50,40 -40,80 -70,120 C-20,90 0,50 20,0 Z",
  ].forEach((d) =>
    el(
      "path",
      { d, fill: pal.trunkDark, stroke: OUT, "stroke-width": 4, "stroke-linejoin": "round" },
      roots,
    ),
  );
  const trunk = el("g", {}, T);
  const trunkD =
    "M-300,0 C-240,-10 -200,-40 -150,-90 C-120,-140 -110,-220 -100,-300 C-95,-380 -110,-450 -150,-520 C-220,-600 -330,-660 -480,-720 L-470,-760 C-330,-710 -210,-660 -120,-600 C-110,-690 -170,-790 -250,-870 L-220,-892 C-140,-810 -80,-730 -50,-630 C-20,-730 40,-830 160,-910 L184,-884 C84,-806 34,-706 34,-606 C124,-666 304,-706 474,-746 L484,-712 C324,-662 174,-602 114,-522 C84,-452 94,-372 104,-302 C114,-222 124,-142 154,-92 C204,-42 244,-12 314,0 Z";
  el(
    "path",
    { d: trunkD, fill: pal.trunk, stroke: OUT, "stroke-width": 4.5, "stroke-linejoin": "round" },
    trunk,
  );
  // shading on the right, highlight on the left
  el(
    "path",
    {
      d: "M40,-80 C70,-180 60,-320 80,-420 C100,-500 160,-560 300,-640 L330,-610 C200,-560 130,-500 112,-420 C96,-330 110,-200 140,-96 C180,-40 230,-12 300,0 L60,0 Z",
      fill: pal.trunkDark,
      opacity: 0.55,
    },
    trunk,
  );
  el(
    "path",
    {
      d: "M-170,-70 C-140,-150 -128,-260 -120,-330 C-112,-400 -130,-460 -170,-520",
      fill: "none",
      stroke: pal.trunkLight,
      "stroke-width": 14,
      "stroke-linecap": "round",
      opacity: 0.6,
    },
    trunk,
  );
  el(
    "path",
    {
      d: "M40,-80 C70,-180 60,-320 80,-420 C100,-500 160,-560 300,-640 L330,-610 C200,-560 130,-500 112,-420 C96,-330 110,-200 140,-96 C180,-40 230,-12 300,0 L60,0 Z",
      fill: `url(#${FX}-hatch)`,
    },
    trunk,
  );
  // bark grain
  [
    "M-60,-40 C-70,-160 -50,-260 -64,-380 C-72,-450 -60,-500 -40,-560",
    "M10,-30 C0,-140 20,-250 6,-360 C-2,-430 14,-500 30,-560",
    "M-110,-60 C-104,-150 -96,-240 -90,-300",
    "M70,-60 C76,-150 72,-240 80,-300",
  ].forEach((d) =>
    el(
      "path",
      { d, fill: "none", stroke: OUT, "stroke-width": 4, "stroke-linecap": "round", opacity: 0.45 },
      trunk,
    ),
  );
  el(
    "ellipse",
    { cx: -30, cy: -330, rx: 22, ry: 34, fill: pal.trunkDark, stroke: OUT, "stroke-width": 4 },
    trunk,
  );
  // canopy: outline pass then fill pass = one merged silhouette with an outer line
  const can = el("g", {}, T);
  const blobs = [];
  const R = rng(opts.seed || 7);
  for (let i = 0; i < 26; i++) {
    const a = (i / 26) * Math.PI;
    const cx = Math.cos(a) * -560 * (0.75 + R() * 0.3);
    const cy = -900 - Math.sin(a) * 260 * (0.7 + R() * 0.5);
    blobs.push([cx, cy, 120 + R() * 70]);
  }
  for (let i = 0; i < 14; i++)
    blobs.push([-480 + i * 74 + R() * 30, -980 - R() * 120, 130 + R() * 50]);
  for (let i = 0; i < 9; i++) blobs.push([-420 + i * 105, -780 - R() * 30, 90 + R() * 30]);
  const outline = el("g", { fill: OUT }, can);
  const fill = el("g", { fill: pal.leaf }, can);
  const light = el("g", { fill: pal.leafLight, opacity: 0.9 }, can);
  blobs.forEach(([cx, cy, r]) => {
    el("circle", { cx, cy, r: r + 7 }, outline);
    el("circle", { cx, cy, r }, fill);
  });
  blobs.forEach(([cx, cy, r], i) => {
    if (cy < -930 && i % 2 === 0)
      el("circle", { cx: cx - r * 0.2, cy: cy - r * 0.25, r: r * 0.55 }, light);
  });
  const shade = el("g", { fill: pal.leafDark, opacity: 0.7 }, can);
  const hatch = el("g", { fill: `url(#${FX}-hatch)` }, can);
  blobs.forEach(([cx, cy, r]) => {
    if (cy > -880) {
      el("circle", { cx: cx + r * 0.1, cy: cy + r * 0.25, r: r * 0.6 }, shade);
      el("circle", { cx: cx + r * 0.1, cy: cy + r * 0.3, r: r * 0.55 }, hatch);
    }
  });
  // ribbons tied to the limbs (offerings of cloth)
  const ribbons = [];
  if (opts.ribbons !== false) {
    const rg = el("g", {}, T);
    [
      [-380, -690, 0],
      [-230, -830, 1],
      [140, -860, 2],
      [380, -720, 0],
      [-120, -600, 1],
      [260, -650, 2],
    ].forEach(([rx, ry, c], i) => {
      const r = el(
        "path",
        {
          fill: pal.ribbon[c % pal.ribbon.length],
          stroke: OUT,
          "stroke-width": 4,
          "stroke-linejoin": "round",
        },
        rg,
      );
      ribbons.push({ r, rx, ry, ph: i * 1.3, len: 110 + (i % 3) * 30 });
    });
  }
  function sway(t, wind = 1) {
    ribbons.forEach((b) => {
      const w = Math.sin(t * 2.2 + b.ph) * 14 * wind + wind * 10;
      const w2 = Math.sin(t * 3.1 + b.ph) * 20 * wind + wind * 22;
      b.r.setAttribute(
        "d",
        `M${b.rx - 10},${b.ry} C${b.rx - 12 + w * 0.4},${b.ry + b.len * 0.35} ${b.rx - 14 + w},${b.ry + b.len * 0.7} ${b.rx - 8 + w2},${b.ry + b.len} L${b.rx + 12 + w2},${b.ry + b.len - 6} C${b.rx + 10 + w},${b.ry + b.len * 0.65} ${b.rx + 12 + w * 0.4},${b.ry + b.len * 0.3} ${b.rx + 10},${b.ry} Z`,
      );
    });
  }
  sway(0);
  return { T, trunk, can, roots, sway };
}

// ---- fireflies / spirit motes, drawn as a function of time
function makeMotes(g, n, seed, box, color) {
  const R = rng(seed);
  const m = [];
  for (let i = 0; i < n; i++) {
    const c = el(
      "circle",
      { r: (3 + R() * 5).toFixed(1), fill: color, filter: `url(#${FX}-glow)` },
      g,
    );
    m.push({
      c,
      x: box[0] + R() * box[2],
      y: box[1] + R() * box[3],
      ax: 20 + R() * 50,
      ay: 20 + R() * 40,
      f: 0.3 + R() * 0.6,
      ph: R() * 6.28,
    });
  }
  return (t, k = 1) =>
    m.forEach((p, i) => {
      p.c.setAttribute("cx", (p.x + Math.sin(t * p.f + p.ph) * p.ax).toFixed(1));
      p.c.setAttribute("cy", (p.y + Math.cos(t * p.f * 0.8 + p.ph) * p.ay).toFixed(1));
      const tw = 0.35 + 0.65 * Math.max(0, Math.sin(t * (1.5 + p.f) + p.ph * 2));
      p.c.setAttribute("opacity", (tw * k).toFixed(3));
    });
}

// ---- glowing eyes in the bark: returns {g, lids, pupils}
function drawBarkEyes(g, x, y, s, pal) {
  const E = el("g", { transform: `translate(${x},${y}) scale(${s})` }, g);
  const parts = [];
  [-1, 1].forEach((side) => {
    const ex = side * 70;
    const sock = el("g", { transform: `translate(${ex},0) rotate(${side * -8})` }, E);
    const cid = `${FX}-eyeclip-${(drawBarkEyes.n = (drawBarkEyes.n || 0) + 1)}`;
    const cp = el("clipPath", { id: cid }, sock);
    el("path", { d: "M-62,0 C-40,-34 40,-34 62,0 C40,30 -40,30 -62,0 Z" }, cp);
    el("path", { d: "M-62,0 C-40,-34 40,-34 62,0 C40,30 -40,30 -62,0 Z", fill: "#0b0608" }, sock);
    const inner = el("g", { "clip-path": `url(#${cid})` }, sock);
    const iris = el("g", {}, inner);
    el(
      "ellipse",
      { cx: 0, cy: 0, rx: 46, ry: 24, fill: "#ffcf4a", filter: `url(#${FX}-glowBig)` },
      iris,
    );
    el("ellipse", { cx: 0, cy: 0, rx: 40, ry: 20, fill: "#ffe9a0" }, iris);
    const pupil = el("ellipse", { cx: 0, cy: 0, rx: 6, ry: 18, fill: "#1a0a06" }, iris);
    const lidTop = el(
      "path",
      {
        d: "M-70,2 C-40,-6 40,-6 70,2 L70,-44 L-70,-44 Z",
        fill: pal.trunk,
        stroke: OUT,
        "stroke-width": 3.5,
      },
      inner,
    );
    const lidBot = el(
      "path",
      {
        d: "M-70,2 C-40,10 40,10 70,2 L70,40 L-70,40 Z",
        fill: pal.trunk,
        stroke: OUT,
        "stroke-width": 3.5,
      },
      inner,
    );
    el(
      "path",
      {
        d: "M-62,0 C-40,-34 40,-34 62,0 C40,30 -40,30 -62,0 Z",
        fill: "none",
        stroke: OUT,
        "stroke-width": 4.5,
      },
      sock,
    );
    parts.push({ iris, pupil, lidTop, lidBot });
  });
  return { E, parts };
}
// open: 0 closed .. 1 open; look: -1..1 horizontal
function setEyes(eyes, open, look = 0) {
  eyes.parts.forEach((p) => {
    const o = Math.max(0, Math.min(1, open));
    p.lidTop.setAttribute("transform", `translate(0,${(-36 * o).toFixed(2)})`);
    p.lidBot.setAttribute("transform", `translate(0,${(32 * o).toFixed(2)})`);
    p.pupil.setAttribute("cx", (look * 22).toFixed(2));
    p.iris.setAttribute("opacity", Math.min(1, o * 1.6).toFixed(3));
  });
}

// ---- standard defs every scene uses (ids prefixed by the scene's FX constant)
function stdDefs(svg) {
  const d = el("defs", {}, svg);
  d.innerHTML = `
    <filter id="${FX}-glow" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="4" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <filter id="${FX}-glowBig" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="14" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
    <filter id="${FX}-soft" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="18"/></filter>
    <filter id="${FX}-boil" x="-5%" y="-5%" width="110%" height="110%"><feTurbulence id="${FX}-turb" type="fractalNoise" baseFrequency="0.03" numOctaves="2" seed="1" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="6" xChannelSelector="R" yChannelSelector="G"/></filter>
    <pattern id="${FX}-hatch" width="10" height="10" patternUnits="userSpaceOnUse"><rect width="10" height="10" fill="#1a0c24" fill-opacity="0.2"/></pattern>`;
  return d;
}

// ---- smooth keyframes: keys(t, [[t0,v0],[t1,v1],...]) eases between neighbours
function keys(t, arr) {
  if (t <= arr[0][0]) return arr[0][1];
  for (let i = 1; i < arr.length; i++) {
    if (t <= arr[i][0]) {
      const [a, va] = arr[i - 1],
        [b, vb] = arr[i];
      let u = (t - a) / (b - a);
      u = u * u * (3 - 2 * u);
      return va + (vb - va) * u;
    }
  }
  return arr[arr.length - 1][1];
}
// mist banks drifting sideways
function makeMist(g, n, seed, box, color, op) {
  const R = rng(seed);
  const m = [];
  for (let i = 0; i < n; i++) {
    const e = el(
      "ellipse",
      {
        rx: 220 + R() * 200,
        ry: 50 + R() * 50,
        fill: color,
        opacity: op * (0.5 + R() * 0.5),
        filter: `url(#${FX}-soft)`,
      },
      g,
    );
    m.push({ e, x: box[0] + R() * box[2], y: box[1] + R() * box[3], v: 12 + R() * 22, w: box[2] });
  }
  return (t) =>
    m.forEach((p) => {
      const x = box[0] + ((((p.x - box[0] - p.v * t) % p.w) + p.w) % p.w);
      p.e.setAttribute("cx", x.toFixed(1));
      p.e.setAttribute("cy", p.y.toFixed(1));
    });
}

// line boil: step the ink filter's noise 12 times a second (call first in render)
function boilTick(t) {
  const tb = document.getElementById(`${FX}-turb`);
  if (tb) tb.setAttribute("seed", 1 + (Math.floor(t * 12) % 6));
}

// foreground plants: dark silhouettes in the bottom corners, softly out of focus (depth of field)
function fgPlants(svg, color, seed = 3) {
  const defs = el("defs", {}, svg);
  const f = el(
    "filter",
    { id: `${FX}-dof`, x: "-20%", y: "-20%", width: "140%", height: "140%" },
    defs,
  );
  el("feGaussianBlur", { stdDeviation: 5 }, f);
  const g = el("g", { filter: `url(#${FX}-dof)`, fill: color }, svg);
  const R = rng(seed);
  [
    [-30, 1],
    [1110, -1],
  ].forEach(([x0, dir]) => {
    for (let i = 0; i < 9; i++) {
      const x = x0 + dir * (R() * 200),
        h = 160 + R() * 260,
        w = 18 + R() * 22,
        lean = dir * (20 + R() * 70);
      el(
        "path",
        {
          d: `M${x - w},1940 C${x - w * 0.4},${1940 - h * 0.5} ${x + lean * 0.5},${1940 - h * 0.8} ${x + lean},${1940 - h} C${x + lean * 0.4 + w * 0.3},${1940 - h * 0.7} ${x + w * 0.6},${1940 - h * 0.4} ${x + w},1940 Z`,
        },
        g,
      );
    }
    el("ellipse", { cx: x0 + dir * 60, cy: 1960, rx: 240, ry: 90 }, g);
  });
  return g;
}
