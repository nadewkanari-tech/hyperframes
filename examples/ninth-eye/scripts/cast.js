/* eslint-disable no-unused-vars -- inlined by build.py */
// ---------- palettes by light
const PAL = {
  candle: {
    skin: ["#9a5634", "#4b2416"],
    rim: "#ffc070",
    gabi: ["#f3e3c3", "#a98c6e"],
    turban: ["#fbeedb", "#b89b7c"],
    beard: ["#e4d9c8", "#8d7f70"],
    hair: ["#2b1a14", "#140b08"],
    eyeW: "#efe0c8",
    iris: "#1d100b",
    blanket: ["#b5473a", "#5e2019"],
    tibeb: ["#c0392b", "#2e7d55", "#e0a83a"],
    wood: ["#8a5a34", "#45281a"],
    mat: ["#c99a52", "#6e4a22"],
  },
  moon: {
    skin: ["#4e4a5e", "#211d2c"],
    rim: "#a9c4ff",
    gabi: ["#aab4cc", "#4b5270"],
    turban: ["#b7c1d8", "#545b7a"],
    beard: ["#9aa2b8", "#4a4f63"],
    hair: ["#1a1824", "#0c0b12"],
    eyeW: "#b8c2d6",
    iris: "#0e0c14",
    blanket: ["#5a3a52", "#2a1a2a"],
    tibeb: ["#6b3a52", "#2f4f5a", "#7d7a6a"],
    wood: ["#3d3a48", "#1c1a24"],
    mat: ["#5d5a62", "#2c2a32"],
  },
  dawn: {
    skin: ["#8a5a46", "#3e2620"],
    rim: "#ffd9b0",
    gabi: ["#efe6da", "#9c9aa8"],
    turban: ["#f6efe4", "#a7a4b0"],
    beard: ["#dcd6cc", "#87828a"],
    hair: ["#2a1c18", "#120c0a"],
    eyeW: "#f1e8da",
    iris: "#1d120d",
    blanket: ["#c4584a", "#6a2a26"],
    tibeb: ["#c8443a", "#3a8a62", "#e8b44a"],
    wood: ["#8a6a50", "#4a3628"],
    mat: ["#c9a46a", "#6e5634"],
  },
};

// rim light: the crescent of a shape that faces the light (shape minus itself shifted away from the light)
function rim(parent, defs, d, color, ang, px = 5, opacity = 0.9, transform) {
  const a = (ang * Math.PI) / 180,
    vx = -Math.cos(a) * px,
    vy = -Math.sin(a) * px;
  const id = uid("m");
  const m = el(
    "mask",
    { id, maskUnits: "userSpaceOnUse", x: -4000, y: -4000, width: 8000, height: 8000 },
    defs,
  );
  const host = transform ? el("g", { transform }, m) : m;
  el("path", { d, fill: "#fff" }, host);
  el("path", { d, fill: "#000", transform: `translate(${vx.toFixed(2)},${vy.toFixed(2)})` }, host);
  const r = el("path", { d, fill: color, mask: `url(#${id})`, opacity }, parent);
  return r;
}
// a part: cel-shaded fill + rim + outline, all from one path
function part(parent, defs, d, cols, L, opts = {}) {
  const g = grp(parent);
  shape(g, d, cel(defs, cols[0], cols[1], L.ang, opts.split == null ? 0.5 : opts.split), {
    w: opts.w,
  });
  if (opts.tex) texture(g, d, opts.tex, opts.texOp || 0.35);
  if (L.rim && opts.rim !== false)
    rim(g, defs, d, L.rimColor || L.pal.rim, L.ang, opts.rimPx || 4, opts.rimOp || 0.85);
  // outline on top so the rim stays inside it
  el(
    "path",
    {
      d,
      fill: "none",
      stroke: INK,
      "stroke-width": opts.w == null ? 3.2 : opts.w,
      "stroke-linejoin": "round",
    },
    g,
  );
  return g;
}

// ============ HAILE — the debtera. Old, thin, hunched over his work; seated cross-legged in profile, facing right.
// Floor at y=0. L = { pal, ang (light from, degrees), rim: bool }
function haile(parent, defs, L, opts = {}) {
  const P = L.pal;
  const root = grp(parent);
  // a draped cloth part: cel fill, weave texture, rim, folds, tibeb (clipped), outline
  function cloth(parent, d, foldsPts, tibebLines) {
    const g = grp(parent);
    shape(g, d, celR(defs, P.gabi[0], P.gabi[1], L.ang, 0.6, 0.05));
    texture(g, d, "tex", 0.22);
    if (L.rim) rim(g, defs, d, P.rim, L.ang, 5, 0.8);
    const cid = uid("c");
    el("path", { d }, el("clipPath", { id: cid }, defs));
    const inner = grp(g, { "clip-path": `url(#${cid})` });
    foldsPts.forEach((pts) =>
      el(
        "path",
        {
          d: pfPath(pts, { size: 6, thinning: 0.8, start: { taper: 40 }, end: { taper: 40 } }),
          fill: P.gabi[1],
          opacity: 0.6,
        },
        inner,
      ),
    );
    tibebLines.forEach(([dd, c, w]) => line(inner, dd, c, w));
    el(
      "path",
      { d, fill: "none", stroke: INK, "stroke-width": 3.2, "stroke-linejoin": "round" },
      g,
    );
    return g;
  }
  // torso (leans from the hips) drawn first; the crossed legs in front of it; then neck, head, arm (leaning with the torso)
  const torso = grp(root);
  const legs = grp(root);
  const body = grp(root);
  const torsoD =
    "M0,-248 C-40,-250 -72,-232 -84,-196 C-94,-166 -90,-130 -88,-100 C-86,-70 -92,-40 -96,-16 L40,-16 C40,-40 40,-70 40,-92 C40,-140 50,-196 40,-236 C28,-250 14,-252 0,-248 Z";
  cloth(
    torso,
    torsoD,
    [
      [
        [-50, -222],
        [-64, -160],
        [-70, -90],
        [-80, -20],
      ],
      [
        [-16, -190],
        [-24, -130],
        [-30, -60],
      ],
    ],
    [
      ["M-62,-232 C-40,-190 0,-160 44,-140", P.tibeb[0], 7],
      ["M-68,-222 C-44,-182 -4,-150 44,-130", P.tibeb[2], 2.6],
    ],
  );
  const legsD =
    "M-112,8 L172,8 C190,6 192,-12 180,-24 C168,-44 150,-62 120,-66 C96,-70 70,-62 40,-62 C0,-62 -70,-54 -98,-34 C-114,-22 -120,-4 -112,8 Z";
  cloth(
    legs,
    legsD,
    [
      [
        [60, -58],
        [110, -56],
        [150, -40],
        [170, -16],
      ],
      [
        [-60, -20],
        [0, -14],
        [60, -8],
      ],
      [
        [20, -44],
        [60, -36],
        [96, -14],
      ],
    ],
    [
      ["M-116,-4 C-20,-2 80,-2 186,-12", P.tibeb[0], 7],
      ["M-113,-14 C-20,-12 80,-12 182,-24", P.tibeb[1], 3.5],
      ["M-110,-21 C-20,-19 80,-19 176,-32", P.tibeb[2], 2.2],
    ],
  );
  // neck, thrust forward
  const neckD = "M4,-244 C10,-260 16,-270 22,-278 L44,-270 C40,-260 38,-250 42,-240 Z";
  shape(body, neckD, P.skin[1]);
  // HEAD (pivot at the neck), drawn large for appeal
  const headPivot = grp(body);
  const head = grp(headPivot, { transform: "translate(30,-262) scale(1.32) translate(-4,262)" });
  const headD =
    "M-30,-282 C-38,-302 -34,-330 -12,-339 C10,-347 31,-337 35,-319 C37,-311 37,-306 41,-301 C46,-295 54,-288 52,-283 C49,-280 43,-281 41,-283 C43,-278 43,-274 40,-272 C42,-268 41,-265 38,-263 C37,-256 31,-250 21,-249 L2,-252 C-14,-258 -24,-268 -30,-282 Z";
  shape(head, headD, celR(defs, P.skin[0], P.skin[1], L.ang, 0.58, 0.05));
  if (L.rim) rim(head, defs, headD, P.rim, L.ang, 2.6, 0.95);
  el(
    "path",
    { d: headD, fill: "none", stroke: INK, "stroke-width": 2.4, "stroke-linejoin": "round" },
    head,
  );
  // sunken cheek and age lines
  line(head, "M14,-292 C20,-284 26,-280 30,-279", P.skin[1], 3, { opacity: 0.7 });
  line(head, "M36,-300 C38,-296 40,-292 44,-290", INK, 1.1, { opacity: 0.5 });
  line(head, "M8,-316 C16,-319 25,-319 31,-316", INK, 1, { opacity: 0.35 });
  line(head, "M10,-310 C12,-306 12,-302 10,-299", INK, 1, { opacity: 0.4 });
  // ear
  shape(head, "M-10,-301 C-19,-303 -21,-290 -12,-284 C-7,-288 -6,-297 -10,-301 Z", P.skin[1], {
    w: 1.8,
  });
  // beard, hugging the jaw; moustache
  const beardD =
    "M-8,-288 C2,-279 14,-274 30,-275 C36,-272 40,-268 39,-263 C41,-256 37,-246 27,-243 C16,-241 4,-245 -6,-252 C-13,-260 -14,-276 -8,-288 Z";
  shape(head, beardD, celR(defs, P.beard[0], P.beard[1], L.ang, 0.6, 0.05), { w: 2 });
  [
    [
      [0, -270],
      [8, -258],
    ],
    [
      [12, -268],
      [18, -250],
    ],
    [
      [24, -266],
      [28, -250],
    ],
    [
      [34, -262],
      [33, -250],
    ],
  ].forEach((pts) =>
    el(
      "path",
      {
        d: pfPath(pts, { size: 2.6, thinning: 0.7, start: { taper: 6 }, end: { taper: 6 } }),
        fill: P.beard[1],
        opacity: 0.7,
      },
      head,
    ),
  );
  shape(head, "M30,-280 C36,-281 42,-280 44,-277 C41,-275 35,-275 29,-276 Z", P.beard[0], {
    w: 1.6,
  });
  const mouth = el(
    "path",
    { d: "M34,-271 C37,-270 39,-270 41,-271", fill: "none", stroke: INK, "stroke-width": 1.8 },
    head,
  );
  // eye: larger, set deep under the brow
  const eye = grp(head);
  el(
    "path",
    {
      d: "M14,-309 C20,-316 31,-316 36,-308 C30,-302 20,-302 14,-309 Z",
      fill: P.skin[1],
      opacity: 0.55,
    },
    eye,
  );
  shape(eye, "M17,-307 C22,-313 30,-313 34,-307 C30,-302 22,-302 17,-307 Z", P.eyeW, { w: 1.6 });
  const iris = el("circle", { cx: 28, cy: -307.5, r: 3.3, fill: P.iris }, eye);
  const glint = el("circle", { cx: 29.3, cy: -309, r: 1, fill: "#fff", opacity: 0.95 }, eye);
  const lid = el(
    "path",
    { fill: P.skin[1], stroke: INK, "stroke-width": 1.8, "stroke-linejoin": "round" },
    eye,
  );
  const brow = el(
    "path",
    {
      d: pfPath(
        [
          [13, -316],
          [21, -320],
          [30, -320],
          [37, -315],
        ],
        { size: 4.6, thinning: 0.4 },
      ),
      fill: P.beard[1],
    },
    head,
  );
  // turban
  const turD =
    "M-38,-294 C-50,-330 -24,-364 8,-363 C35,-362 49,-342 41,-318 C24,-323 -8,-318 -38,-294 Z";
  const tg = grp(head);
  shape(tg, turD, celR(defs, P.turban[0], P.turban[1], L.ang - 30, 0.6, 0.05), { w: 2.4 });
  texture(tg, turD, "tex", 0.18);
  [
    ["M-37,-305 C-20,-330 10,-345 40,-333", 0.55],
    ["M-31,-321 C-12,-344 14,-354 36,-346", 0.45],
    ["M-20,-343 C-6,-356 12,-360 27,-354", 0.4],
    ["M-8,-318 C2,-334 18,-346 34,-340", 0.3],
  ].forEach(([d, o]) => line(tg, d, P.turban[1], 2.2, { opacity: o }));
  if (L.rim) rim(tg, defs, turD, P.rim, L.ang - 30, 2.6, 0.9);
  // NEAR ARM: a round-jointed sleeve (outline stroke + fill stroke) by IK, hand with the reed pen
  const arm = grp(body);
  const sk = (w, c, o) =>
    el(
      "path",
      {
        fill: "none",
        stroke: c,
        "stroke-width": w,
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
        opacity: o == null ? 1 : o,
      },
      arm,
    );
  const upO = sk(40, INK),
    foO = sk(29, INK),
    up = sk(33.5, P.gabi[0]),
    fo = sk(23, P.gabi[0]);
  const upSh = sk(14, P.gabi[1], 0.8),
    foSh = sk(9, P.gabi[1], 0.8);
  const sleeveRim = el(
    "path",
    {
      fill: "none",
      stroke: P.rim,
      "stroke-width": 3,
      "stroke-linecap": "round",
      opacity: L.rim ? 0.7 : 0,
    },
    arm,
  );
  const hand = grp(arm);
  const pen = line(hand, "M4,-26 L14,6", "#6b4524", 3.4);
  const penTip = el("circle", { cx: 14, cy: 6, r: 1.8, fill: "#100604" }, hand);
  shape(
    hand,
    "M-10,-9 C2,-14 15,-9 17,0 C15,8 3,11 -9,8 C-14,4 -14,-4 -10,-9 Z",
    celR(defs, P.skin[0], P.skin[1], L.ang, 0.55),
    { w: 2.4 },
  );
  line(hand, "M2,-6 C8,-4 12,0 13,4", INK, 1.2, { opacity: 0.6 });
  const S0 = [4, -218];
  const api = {
    root,
    body,
    head,
    arm,
    eye,
    lid,
    iris,
    mouth,
    set(st) {
      const lean = (st.lean || 0) + 9,
        tilt = (st.tilt || 0) - 7;
      const lt = `rotate(${lean} -20 -40)`;
      body.setAttribute("transform", lt);
      torso.setAttribute("transform", lt);
      headPivot.setAttribute("transform", `rotate(${tilt} 30 -262)`);
      const b = clamp(st.blink || 0),
        lk = st.look || 0,
        lu = st.lookUp || 0;
      const y0 = -313 + b * 8;
      lid.setAttribute(
        "d",
        `M15,-307.5 C21,${-315.5 + b * 1} 30,${-315.5 + b * 1} 35.5,-307.5 C30,${y0 + 0.5} 21,${y0 + 0.5} 15,-307.5 Z`,
      );
      iris.setAttribute("cx", 28 + lk * 3);
      iris.setAttribute("cy", -307.5 - lu * 1.6);
      glint.setAttribute("cx", 29.3 + lk * 3);
      glint.setAttribute("cy", -309 - lu * 1.6);
      iris.setAttribute("r", st.pupil == null ? 3.3 : st.pupil);
      const mo = st.mouth || 0;
      mouth.setAttribute("d", `M34,-271 C37,${-270 + mo * 4} 39,${-270 + mo * 4} 41,-271`);
      const H = st.hand || [104, -124];
      const E = ik(S0, H, 84, 76, -1);
      const seg = (A, B, o = [0, 0]) =>
        `M${(A[0] + o[0]).toFixed(1)},${(A[1] + o[1]).toFixed(1)} L${(B[0] + o[0]).toFixed(1)},${(B[1] + o[1]).toFixed(1)}`;
      upO.setAttribute("d", seg(S0, E));
      up.setAttribute("d", seg(S0, E));
      foO.setAttribute("d", seg(E, H));
      fo.setAttribute("d", seg(E, H));
      // the shadow side of the sleeve: offset away from the light
      const a = (L.ang * Math.PI) / 180,
        ox = -Math.cos(a) * 8,
        oy = -Math.sin(a) * 8;
      upSh.setAttribute("d", seg(S0, E, [ox, oy]));
      foSh.setAttribute("d", seg(E, H, [ox * 0.6, oy * 0.6]));
      sleeveRim.setAttribute(
        "d",
        `M${S0[0] - ox * 1.7},${S0[1] - oy * 1.7} L${(E[0] - ox * 1.7).toFixed(1)},${(E[1] - oy * 1.7).toFixed(1)} L${(H[0] - ox * 1.7).toFixed(1)},${(H[1] - oy * 1.7).toFixed(1)}`,
      );
      const fa = (Math.atan2(H[1] - E[1], H[0] - E[0]) * 180) / Math.PI;
      hand.setAttribute(
        "transform",
        `translate(${(H[0] + 6).toFixed(1)},${(H[1] + 2).toFixed(1)}) rotate(${(fa * 0.35).toFixed(1)})`,
      );
      pen.style.display = penTip.style.display = st.noPen ? "none" : "";
    },
  };
  api.set({});
  return api;
}
// densify a polyline with Catmull-Rom points
function crPts(pts, per) {
  const out = [];
  const P = [pts[0], ...pts, pts[pts.length - 1]];
  for (let i = 1; i < P.length - 2; i++) {
    const p0 = P[i - 1],
      p1 = P[i],
      p2 = P[i + 1],
      p3 = P[i + 2];
    for (let k = 0; k < per; k++) {
      const t = k / per,
        t2 = t * t,
        t3 = t2 * t;
      out.push(
        [0, 1].map(
          (j) =>
            0.5 *
            (2 * p1[j] +
              (-p0[j] + p2[j]) * t +
              (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 +
              (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3),
        ),
      );
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

// ============ AMATA — the sick girl, seven. Lying on a mat under a red blanket; head at the origin, body to the right.
function amata(parent, defs, L) {
  const P = L.pal;
  const root = grp(parent);
  // mat (woven) and pillow
  shape(root, "M-90,26 L420,26 L430,44 L-100,44 Z", celR(defs, P.mat[0], P.mat[1], L.ang, 0.6), {
    w: 2.6,
  });
  for (let i = 0; i < 26; i++)
    line(root, `M${-92 + i * 20},28 L${-98 + i * 20.5},42`, P.mat[1], 1.4, { opacity: 0.6 });
  shape(
    root,
    "M-62,8 C-70,-14 -40,-22 -10,-18 C10,-16 26,-8 22,10 C20,24 -50,26 -62,8 Z",
    celR(defs, "#e9dcc4", "#8f7c66", L.ang - 40, 0.58),
    { w: 2.4 },
  );
  const upper = grp(root); // sits up around the hip
  // torso in a white dress (under the blanket, shows when she sits up)
  shape(
    upper,
    "M8,-6 C20,-28 60,-32 110,-28 C140,-24 160,-12 166,6 L170,24 L16,24 C6,16 4,4 8,-6 Z",
    celR(defs, "#efe4cf", "#9d8b76", L.ang, 0.6),
    { w: 2.6 },
  );
  // head lying on its back: face points up
  const head = grp(upper, { transform: "translate(14,-10) scale(1.35) translate(-14,10)" });
  const hair = shape(
    head,
    "M-34,-6 C-40,-34 -16,-50 6,-46 C20,-44 22,-34 14,-24 C4,-14 -12,-2 -34,-6 Z",
    P.hair[0],
    { w: 2.4 },
  );
  // cornrows
  [-26, -16, -6, 4].forEach((x, i) =>
    line(head, `M${x + 4},-46 C${x},-34 ${x - 6},-20 ${x - 12},-6`, P.hair[1], 1.6, {
      opacity: 0.8,
    }),
  );
  // braid tails on the pillow
  line(head, "M-34,-4 C-46,4 -50,14 -44,22", P.hair[0], 6);
  line(head, "M-26,0 C-34,10 -34,18 -28,24", P.hair[0], 6);
  const faceD =
    "M-6,-16 C-6,-36 6,-46 24,-44 C34,-43 38,-38 38,-34 C42,-33 46,-31 45,-28 C44,-25 40,-25 39,-24 C42,-20 42,-16 38,-14 C36,-6 26,0 12,0 C2,0 -6,-6 -6,-16 Z";
  shape(head, faceD, celR(defs, P.skin[0], P.skin[1], L.ang - 60, 0.56, 0.05), { w: 2.3 });
  if (L.rim) rim(head, defs, faceD, P.rim, L.ang - 60, 2.5, 0.9);
  // closed eye (an arc with lashes) / open eye
  const eyeC = grp(head);
  line(eyeC, "M18,-34 C21,-31 26,-31 29,-34", INK, 1.8);
  [
    [19, -33],
    [23, -31.5],
    [27, -32.5],
  ].forEach(([x, y]) => line(eyeC, `M${x},${y} L${x - 1},${y + 3}`, INK, 1.1));
  const eyeO = grp(head, { opacity: 0 });
  shape(eyeO, "M17,-34 C20,-39 27,-39 30,-34 C27,-31 20,-31 17,-34 Z", P.eyeW, { w: 1.4 });
  el("circle", { cx: 24.5, cy: -35, r: 2.6, fill: P.iris }, eyeO);
  el("circle", { cx: 25.4, cy: -36, r: 0.8, fill: "#fff" }, eyeO);
  // brow (worried when sick), mouth
  const brow = line(head, "M16,-40 C20,-42 26,-42 30,-39", INK, 1.6);
  const mouth = line(head, "M30,-14 C32,-15 34,-15 36,-14", INK, 1.6);
  // sweat beads
  const sweat = grp(head);
  [
    [4, -40],
    [10, -30],
    [34, -24],
  ].forEach(([x, y]) =>
    el(
      "path",
      { d: `M${x},${y} c-2,3 -2,5 0,5 c2,0 2,-2 0,-5 Z`, fill: "#dff1ff", opacity: 0.8 },
      sweat,
    ),
  );
  // blanket over the body (breathes)
  const blanket = grp(root);
  const blD =
    "M20,18 C30,-20 70,-34 140,-34 C220,-34 300,-26 360,-14 C400,-6 418,10 414,26 L20,26 Z";
  shape(blanket, blD, celR(defs, P.blanket[0], P.blanket[1], L.ang - 50, 0.6), { w: 2.6 });
  texture(blanket, blD, "tex", 0.25);
  const bcl = uid("c");
  el("path", { d: blD }, el("clipPath", { id: bcl }, defs));
  const bstripe = grp(blanket, { "clip-path": `url(#${bcl})` });
  [
    [120, P.tibeb[2]],
    [134, P.tibeb[1]],
    [300, P.tibeb[2]],
    [314, P.tibeb[1]],
  ].forEach(([x, c]) => line(bstripe, `M${x},-40 C${x + 6},-10 ${x + 4},10 ${x},30`, c, 5));
  if (L.rim) rim(blanket, defs, blD, P.rim, L.ang - 50, 3, 0.7);
  el("path", { d: blD, fill: "none", stroke: INK, "stroke-width": 2.6 }, blanket);
  const api = {
    root,
    set(st) {
      const br = st.breath || 0,
        sit = st.sit || 0,
        op = clamp(st.eyes || 0);
      blanket.setAttribute(
        "transform",
        `translate(0,26) scale(1,${1 + br * 0.06}) translate(0,-26)`,
      );
      upper.setAttribute("transform", `rotate(${sit * 72} 104 18)`);
      eyeC.setAttribute("opacity", 1 - op);
      eyeO.setAttribute("opacity", op);
      sweat.setAttribute("opacity", st.sweat == null ? 1 : st.sweat);
      const worry = st.worry == null ? 1 : st.worry;
      brow.setAttribute(
        "d",
        `M16,${-40 + worry * 1} C20,${-42 - worry * 1.5} 26,${-42 - worry * 0.5} 30,${-39 + worry * 0}`,
      );
      const sm = st.smile || 0;
      mouth.setAttribute("d", `M30,-14 C32,${-15 + sm * 3} 34,${-15 + sm * 3} 36,${-14 - sm * 1}`);
    },
  };
  api.set({});
  return api;
}

// ============ THE THING THAT CAME THROUGH — very tall, starved, wrapped in a black tattered shroud;
// no face: a cluster of eyes where a face should be. Front view, feet at y=0, ~900 units tall at scale 1.
// eyes: list of {x,y,r,rot} on the head/shoulders/arms; set({open:[0..1 per eye] or number, look:[x,y], arms, sway})
function creature(parent, defs, L, opts = {}) {
  const seed = opts.seed || 9,
    R = rng(seed);
  const root = grp(parent);
  const body = grp(root);
  const dark = opts.dark || "#0b0910",
    mid = opts.mid || "#1c1726",
    rimC = L.rimColor || L.pal.rim;
  const armsG = grp(body);
  // shroud: long, ragged hem, narrow shoulders, hunched
  let hem = [];
  for (let i = 0; i <= 18; i++) {
    const x = lerp(-160, 160, i / 18) + (R() - 0.5) * 8;
    hem.push([x, i % 2 ? -30 - R() * 140 : 4 + R() * 26 - (i % 4 === 0 ? 40 : 0)]);
  }
  const hemD = hem
    .map(([x, y], i) => {
      if (!i) return `L${x.toFixed(1)},${y.toFixed(1)}`;
      const [px, py] = hem[i - 1];
      return `Q${((px + x) / 2 + (R() - 0.5) * 14).toFixed(1)},${(Math.max(py, y) - 10).toFixed(1)} ${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(" ");
  const shroudD =
    "M-58,-790 C-118,-772 -136,-700 -142,-600 C-150,-440 -150,-260 -164,-40 " +
    hemD +
    " L164,-40 C150,-260 150,-440 142,-600 C136,-700 118,-772 58,-790 C30,-800 -30,-800 -58,-790 Z";
  shape(body, shroudD, celR(defs, mid, dark, L.ang, 0.7, 0.06), { w: 3 });
  texture(body, shroudD, "mottle", 0.5);
  // tatters and long folds
  const tg = grp(body, { opacity: 0.7 });
  for (let i = 0; i < 7; i++) {
    const x = -110 + i * 36 + R() * 10;
    tg.appendChild(
      el("path", {
        d: pfPath(
          [
            [x, -720 + R() * 40],
            [x + (R() - 0.5) * 20, -420],
            [x + (R() - 0.5) * 30, -80],
          ],
          { size: 5, thinning: 0.8, start: { taper: 80 }, end: { taper: 60 } },
        ),
        fill: "#000",
      }),
    );
  }
  if (L.rim) rim(body, defs, shroudD, rimC, L.ang, 5, 0.9);
  // legs: two sticks under the hem
  line(body, "M-40,-40 L-46,0", dark, 14);
  line(body, "M40,-40 L48,0", dark, 14);
  // head: a long, bowed, hooded skull
  const head = grp(body);
  const headD =
    "M-84,-760 C-96,-850 -70,-950 6,-972 C70,-950 96,-850 86,-760 C60,-740 -60,-740 -84,-760 Z";
  shape(head, headD, celR(defs, mid, dark, L.ang, 0.72, 0.05), { w: 3 });
  texture(head, headD, "mottle", 0.5);
  if (L.rim) rim(head, defs, headD, rimC, L.ang, 4, 0.9);
  line(head, "M-70,-790 C-60,-860 -30,-920 6,-950", "#000", 3, { opacity: 0.6 });
  line(head, "M76,-790 C66,-860 40,-920 8,-950", "#000", 3, { opacity: 0.6 });
  el(
    "path",
    {
      d: "M-52,-790 C-62,-850 -40,-920 4,-930 C46,-920 66,-850 56,-790 C30,-770 -28,-770 -52,-790 Z",
      fill: "#000",
    },
    head,
  );
  // eyes
  const EYES = opts.eyes || [
    [2, -862, 17, 0],
    [-26, -890, 11, -12],
    [30, -888, 11, 12],
    [-24, -834, 12, -4],
    [26, -830, 12, 6],
    [2, -806, 9, 0],
    [-38, -860, 8, -20],
    [40, -856, 8, 18],
    [-4, -912, 8, 0],
    [16, -908, 6, 8],
    [-14, -884, 6, 0],
    [44, -812, 6, 20],
    [-42, -810, 6, -20],
    [-70, -720, 9, -24],
    [74, -700, 8, 22],
    [-40, -650, 7, -6],
    [52, -610, 7, 8],
    [-6, -690, 6, 0],
  ];
  const eyes = EYES.map(([x, y, r, rot], i) => {
    const g = grp(body, { transform: `translate(${x},${y}) rotate(${rot})` });
    const glow = el(
      "ellipse",
      {
        cx: 0,
        cy: 0,
        rx: r * 2.6,
        ry: r * 1.6,
        fill: opts.eyeGlow || "#ffb347",
        opacity: 0,
        filter: `url(#${FX}-glow)`,
      },
      g,
    );
    const white = el(
      "ellipse",
      {
        cx: 0,
        cy: 0,
        rx: r,
        ry: r * 0.62,
        fill: opts.eyeColor || "#ffd27a",
        stroke: "#000",
        "stroke-width": 2,
      },
      g,
    );
    const pupil = el("ellipse", { cx: 0, cy: 0, rx: r * 0.22, ry: r * 0.55, fill: "#120400" }, g);
    const lid = el(
      "ellipse",
      { cx: 0, cy: 0, rx: r * 1.08, ry: r * 0.7, fill: dark, stroke: "#000", "stroke-width": 2 },
      g,
    );
    return { g, glow, white, pupil, lid, r, x, y };
  });
  // arms: very long, thin, by IK, with long fingers
  const arms = [-1, 1].map((sd) => {
    const o = el(
      "path",
      {
        fill: "none",
        stroke: "#000",
        "stroke-width": 24,
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
      },
      armsG,
    );
    const f = el(
      "path",
      {
        fill: "none",
        stroke: dark,
        "stroke-width": 17,
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
      },
      armsG,
    );
    const rimL = el(
      "path",
      {
        fill: "none",
        stroke: rimC,
        "stroke-width": 2.5,
        "stroke-linecap": "round",
        opacity: L.rim ? 0.8 : 0,
      },
      armsG,
    );
    const fingers = [0, 1, 2, 3].map(() =>
      el(
        "path",
        {
          fill: "none",
          stroke: dark,
          "stroke-width": 5,
          "stroke-linecap": "round",
          "stroke-linejoin": "round",
        },
        armsG,
      ),
    );
    return { sd, o, f, rimL, fingers };
  });
  const api = {
    root,
    eyes,
    head,
    body,
    set(st) {
      const open = st.open == null ? 0 : st.open;
      const lk = st.look || [0, 0];
      eyes.forEach((e, i) => {
        const v = clamp(Array.isArray(open) ? open[i] || 0 : open);
        e.lid.setAttribute("ry", (e.r * 0.7 * (1 - v)).toFixed(2));
        e.lid.setAttribute("cy", (-e.r * 0.62 * v).toFixed(2));
        e.white.setAttribute("ry", (e.r * 0.62 * Math.max(v, 0.02)).toFixed(2));
        e.glow.setAttribute("opacity", (v * (st.glow == null ? 0.8 : st.glow)).toFixed(3));
        e.pupil.setAttribute("cx", (lk[0] * e.r * 0.45).toFixed(2));
        e.pupil.setAttribute("cy", (lk[1] * e.r * 0.2).toFixed(2));
        e.pupil.setAttribute("ry", (e.r * 0.55 * v).toFixed(2));
      });
      const sway = st.sway || 0;
      body.setAttribute("transform", `rotate(${sway} 0 0)`);
      head.setAttribute("transform", `rotate(${st.headTilt || 0} 0 -786)`);
      const reach = st.reach || 0;
      arms.forEach((a) => {
        const S = [a.sd * 112, -700];
        const H = [
          a.sd * (176 - reach * 30) + (st.handX || 0),
          -110 - reach * 420 + (a.sd > 0 ? st.handDy || 0 : 0),
        ];
        const E = ik(S, H, 320, 320, a.sd > 0 ? 1 : -1);
        const d = `M${S[0]},${S[1]} L${E[0].toFixed(1)},${E[1].toFixed(1)} L${H[0].toFixed(1)},${H[1].toFixed(1)}`;
        a.o.setAttribute("d", d);
        a.f.setAttribute("d", d);
        a.rimL.setAttribute(
          "d",
          `M${S[0] + a.sd * 9},${S[1]} L${(E[0] + a.sd * 9).toFixed(1)},${E[1].toFixed(1)} L${(H[0] + a.sd * 9).toFixed(1)},${H[1].toFixed(1)}`,
        );
        const ang = Math.atan2(H[1] - E[1], H[0] - E[0]);
        a.fingers.forEach((f, k) => {
          const sp = (k - 1.5) * 0.22 + (st.claw || 0) * (k - 1.5) * 0.1;
          const l1 = 70 + (k === 1 || k === 2 ? 18 : 0),
            cu = 0.5 + (st.claw || 0) * 0.6;
          const p1 = [H[0] + Math.cos(ang + sp) * l1, H[1] + Math.sin(ang + sp) * l1];
          const p2 = [
            p1[0] + Math.cos(ang + sp + cu * a.sd) * 40,
            p1[1] + Math.sin(ang + sp + cu * a.sd) * 40,
          ];
          f.setAttribute(
            "d",
            `M${H[0].toFixed(1)},${H[1].toFixed(1)} L${p1[0].toFixed(1)},${p1[1].toFixed(1)} L${p2[0].toFixed(1)},${p2[1].toFixed(1)}`,
          );
        });
      });
    },
  };
  api.set({});
  return api;
}
