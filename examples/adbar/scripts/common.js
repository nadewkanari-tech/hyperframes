/* eslint-disable no-unused-vars -- a library inlined into each scene by build.py; its functions are used there, not here */
// Shared drawing kit for the Adbar scenes. scripts/build.py inlines this into each
// composition (scene files cannot import each other). Everything is deterministic.
const NS = "http://www.w3.org/2000/svg";
const OUT = "#22140f";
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
    <pattern id="${FX}-hatch" width="10" height="10" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><line x1="0" y1="0" x2="0" y2="10" stroke="#22140f" stroke-width="1.8" stroke-opacity="0.38"/></pattern>`;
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

// ---- characters (face LEFT; origin at the feet). Each returns a rig of groups.
const SKIN = "#7a4a32",
  SKIN_D = "#5e3824";
function tibeb(g, d, w) {
  // woven border: green / yellow / red bands
  el(
    "path",
    { d, fill: "none", stroke: "#2f8a4a", "stroke-width": w, "stroke-linecap": "round" },
    g,
  );
  el(
    "path",
    { d, fill: "none", stroke: "#f2c14e", "stroke-width": w * 0.6, "stroke-linecap": "round" },
    g,
  );
  el(
    "path",
    { d, fill: "none", stroke: "#c8403a", "stroke-width": w * 0.25, "stroke-linecap": "round" },
    g,
  );
}
function face(g, cx, cy, s, eyeR) {
  const eyes = el("g", {}, g);
  const lids = [];
  [
    [-17, 0],
    [11, -2],
  ].forEach(([dx, dy]) => {
    const e = el("g", { transform: `translate(${cx + dx * s},${cy + dy * s})` }, eyes);
    el("ellipse", { rx: eyeR * 0.8, ry: eyeR, fill: "#1a0f14" }, e);
    el("circle", { cx: -eyeR * 0.3, cy: -eyeR * 0.35, r: eyeR * 0.3, fill: "#fff" }, e);
    lids.push(
      el("rect", { x: -eyeR * 1.2, y: -eyeR * 1.3, width: eyeR * 2.4, height: 0, fill: SKIN }, e),
    );
  });
  const mouth = el(
    "path",
    { fill: "none", stroke: "#2a1210", "stroke-width": 3.5 * s, "stroke-linecap": "round" },
    g,
  );
  const mouthO = el(
    "ellipse",
    { cx: cx - 6 * s, cy: cy + 26 * s, rx: 0, ry: 0, fill: "#2a1210" },
    g,
  );
  const brows = el(
    "path",
    { fill: "none", stroke: "#1a0f14", "stroke-width": 3.5 * s, "stroke-linecap": "round" },
    g,
  );
  return {
    // blink 0..1, mood: smile | sly | fear | calm
    set(blink, mood) {
      lids.forEach((l) => l.setAttribute("height", (eyeR * 2.6 * blink).toFixed(2)));
      const m = { x: cx - 6 * s, y: cy + 24 * s };
      if (mood === "fear") {
        mouth.setAttribute("d", "");
        mouthO.setAttribute("rx", 7 * s);
        mouthO.setAttribute("ry", 10 * s);
        brows.setAttribute(
          "d",
          `M${cx - 26 * s},${cy - 18 * s} L${cx - 10 * s},${cy - 24 * s} M${cx + 4 * s},${cy - 26 * s} L${cx + 20 * s},${cy - 20 * s}`,
        );
      } else {
        mouthO.setAttribute("rx", 0);
        mouthO.setAttribute("ry", 0);
        const curve =
          mood === "sly"
            ? `M${m.x - 10 * s},${m.y} Q${m.x},${m.y + 4 * s} ${m.x + 12 * s},${m.y - 6 * s}`
            : mood === "calm"
              ? `M${m.x - 8 * s},${m.y} Q${m.x},${m.y + 3 * s} ${m.x + 8 * s},${m.y}`
              : `M${m.x - 11 * s},${m.y - 2 * s} Q${m.x},${m.y + 9 * s} ${m.x + 11 * s},${m.y - 2 * s}`;
        mouth.setAttribute("d", curve);
        brows.setAttribute(
          "d",
          mood === "sly"
            ? `M${cx - 26 * s},${cy - 20 * s} L${cx - 10 * s},${cy - 15 * s} M${cx + 2 * s},${cy - 15 * s} L${cx + 18 * s},${cy - 22 * s}`
            : `M${cx - 26 * s},${cy - 18 * s} Q${cx - 18 * s},${cy - 23 * s} ${cx - 10 * s},${cy - 19 * s} M${cx + 2 * s},${cy - 20 * s} Q${cx + 10 * s},${cy - 25 * s} ${cx + 18 * s},${cy - 20 * s}`,
        );
      }
    },
  };
}
function drawElder(g) {
  const P = el("g", {}, g);
  const body = el("g", {}, P);
  const armB = el("g", {}, body);
  el(
    "path",
    {
      d: "M10,0 C20,40 24,90 18,130 L-8,130 C-6,90 -6,40 -12,0 Z",
      fill: "#e9e2d4",
      stroke: OUT,
      "stroke-width": 3.5,
    },
    armB,
  );
  el("circle", { cx: 5, cy: 140, r: 15, fill: SKIN, stroke: OUT, "stroke-width": 4 }, armB);
  armB.setAttribute("transform", "translate(28,-290)");
  el("ellipse", { cx: -40, cy: -4, rx: 24, ry: 10, fill: "#2a1a14" }, body);
  el("ellipse", { cx: 26, cy: -4, rx: 24, ry: 10, fill: "#2a1a14" }, body);
  el(
    "path",
    {
      d: "M-58,-300 C-74,-200 -94,-80 -104,-6 L104,-6 C94,-80 74,-200 58,-300 Z",
      fill: "#f4efe6",
      stroke: OUT,
      "stroke-width": 4,
      "stroke-linejoin": "round",
    },
    body,
  );
  tibeb(body, "M-98,-40 C-30,-30 30,-30 98,-40", 16);
  el(
    "path",
    {
      d: "M-20,-290 C-26,-200 -30,-120 -36,-30",
      fill: "none",
      stroke: "#d8d0c0",
      "stroke-width": 4,
    },
    body,
  );
  const head = el("g", {}, P);
  el(
    "path",
    {
      d: "M-82,-300 C-92,-360 -70,-446 4,-452 C74,-446 96,-368 86,-300 C100,-250 110,-206 104,-170 L-96,-186 C-104,-230 -94,-270 -82,-300 Z",
      fill: "#fbf8f0",
      stroke: OUT,
      "stroke-width": 4,
      "stroke-linejoin": "round",
    },
    head,
  );
  tibeb(head, "M-94,-196 C-40,-176 40,-170 100,-182", 14);
  el(
    "ellipse",
    { cx: -14, cy: -356, rx: 40, ry: 48, fill: SKIN, stroke: OUT, "stroke-width": 3.5 },
    head,
  );
  el(
    "path",
    { d: "M-52,-362 C-62,-356 -60,-344 -50,-340", fill: SKIN, stroke: OUT, "stroke-width": 4 },
    head,
  );
  el(
    "path",
    {
      d: "M-58,-380 C-50,-420 30,-424 34,-380",
      fill: "none",
      stroke: "#fbf8f0",
      "stroke-width": 20,
    },
    head,
  );
  el(
    "path",
    { d: "M-60,-384 C-50,-430 34,-432 40,-384", fill: "none", stroke: OUT, "stroke-width": 4 },
    head,
  );
  el("circle", { cx: -40, cy: -334, r: 7, fill: "#c8645a", opacity: 0.45 }, head);
  const f = face(head, -16, -360, 1, 5);
  el(
    "path",
    { d: "M-34,-322 Q-24,-318 -14,-322", fill: "none", stroke: SKIN_D, "stroke-width": 2 },
    head,
  );
  const arm = el("g", { transform: "translate(-34,-288)" }, P);
  el(
    "path",
    {
      d: "M-14,0 C-20,40 -22,90 -16,130 L12,130 C10,90 12,40 18,0 Z",
      fill: "#f4efe6",
      stroke: OUT,
      "stroke-width": 3.5,
    },
    arm,
  );
  el("circle", { cx: -2, cy: 140, r: 15, fill: SKIN, stroke: OUT, "stroke-width": 4 }, arm);
  const hand = el("g", { transform: "translate(-2,142)" }, arm);
  return { P, body, head, arm, armB, hand, face: f };
}
function drawKid(g, o) {
  const P = el("g", {}, g);
  const body = el("g", {}, P);
  const legs = [];
  [-16, 14].forEach((x) => {
    const L = el("g", { transform: `translate(${x},-70)` }, body);
    el("path", { d: "M-8,0 L-8,64 L8,64 L8,0 Z", fill: SKIN, stroke: OUT, "stroke-width": 4 }, L);
    el("ellipse", { cx: -6, cy: 66, rx: 14, ry: 7, fill: "#2a1a14" }, L);
    legs.push(L);
  });
  const armB = el("g", { transform: "translate(20,-176)" }, body);
  el("path", { d: "M-7,0 L-7,74 L7,74 L7,0 Z", fill: SKIN, stroke: OUT, "stroke-width": 4 }, armB);
  el("circle", { cx: 0, cy: 80, r: 10, fill: SKIN, stroke: OUT, "stroke-width": 4 }, armB);
  if (o.dress) {
    el(
      "path",
      {
        d: "M-34,-186 C-44,-130 -56,-90 -62,-62 L62,-62 C56,-90 44,-130 34,-186 Z",
        fill: o.dress,
        stroke: OUT,
        "stroke-width": 3.5,
        "stroke-linejoin": "round",
      },
      body,
    );
    tibeb(body, "M-58,-76 C-20,-70 20,-70 58,-76", 9);
  } else {
    el(
      "path",
      {
        d: "M-30,-90 L-32,-58 L-2,-58 L0,-80 L2,-58 L32,-58 L30,-90 Z",
        fill: o.shorts,
        stroke: OUT,
        "stroke-width": 3.5,
        "stroke-linejoin": "round",
      },
      body,
    );
    el(
      "path",
      {
        d: "M-36,-186 C-40,-150 -38,-116 -34,-86 L34,-86 C38,-116 40,-150 36,-186 Z",
        fill: o.shirt,
        stroke: OUT,
        "stroke-width": 3.5,
        "stroke-linejoin": "round",
      },
      body,
    );
  }
  const head = el("g", {}, P);
  if (o.puffs) {
    el(
      "circle",
      { cx: -34, cy: -282, r: 24, fill: "#1a0f14", stroke: OUT, "stroke-width": 4 },
      head,
    );
    el(
      "circle",
      { cx: 30, cy: -286, r: 24, fill: "#1a0f14", stroke: OUT, "stroke-width": 4 },
      head,
    );
  }
  el("circle", { cx: 0, cy: -232, r: 52, fill: "#1a0f14", stroke: OUT, "stroke-width": 3.5 }, head);
  el(
    "ellipse",
    { cx: -10, cy: -222, rx: 44, ry: 46, fill: SKIN, stroke: OUT, "stroke-width": 3.5 },
    head,
  );
  el(
    "path",
    { d: "M-52,-226 C-60,-220 -58,-208 -50,-204", fill: SKIN, stroke: OUT, "stroke-width": 4 },
    head,
  );
  el(
    "path",
    { d: "M-50,-246 C-40,-282 30,-286 42,-240 C30,-262 -20,-268 -50,-246 Z", fill: "#1a0f14" },
    head,
  );
  el("circle", { cx: 26, cy: -220, r: 8, fill: SKIN_D, stroke: OUT, "stroke-width": 3 }, head);
  el("circle", { cx: -40, cy: -200, r: 8, fill: "#c8645a", opacity: 0.45 }, head);
  const f = face(head, -14, -228, 1.15, 7);
  const arm = el("g", { transform: "translate(-22,-176)" }, P);
  el("path", { d: "M-7,0 L-7,74 L7,74 L7,0 Z", fill: SKIN, stroke: OUT, "stroke-width": 4 }, arm);
  if (!o.dress)
    el(
      "path",
      { d: "M-12,-6 L-12,26 L12,26 L12,-6 Z", fill: o.shirt, stroke: OUT, "stroke-width": 4 },
      arm,
    );
  el("circle", { cx: 0, cy: 80, r: 10, fill: SKIN, stroke: OUT, "stroke-width": 4 }, arm);
  const hand = el("g", { transform: "translate(0,82)" }, arm);
  return { P, body, head, arm, armB, hand, legs, face: f };
}
// walk cycle applied in render(t): bob + leg swing while `w` (0..1) walking weight
function walkPose(rig, t, w, speed = 9) {
  const b = Math.abs(Math.sin(t * speed)) * -6 * w;
  rig.body.setAttribute("transform", `translate(0,${b.toFixed(2)})`);
  if (rig.legs)
    rig.legs.forEach((L, i) => {
      const base = i === 0 ? "translate(-16,-70)" : "translate(14,-70)";
      L.setAttribute(
        "transform",
        `${base} rotate(${(Math.sin(t * speed + i * Math.PI) * 24 * w).toFixed(2)})`,
      );
    });
  return b;
}

// line boil: step the ink filter's noise 12 times a second (call first in render)
function boilTick(t) {
  const tb = document.getElementById(`${FX}-turb`);
  if (tb) tb.setAttribute("seed", 1 + (Math.floor(t * 12) % 6));
}
