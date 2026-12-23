/* eslint-disable no-unused-vars -- a library inlined into each scene by build.py; its functions are used there, not here */
// ---- "Still Water": the lake, the reed boat, the island church and its bell, the faces in the water, the jar.
// Faces LEFT and origin at the base, like the rest of the kit. PF / ROUGH / FLUBBER come from scripts/vendor.
Object.assign(CAST, {
  tesfaye: { kind: "man", shirt: "#e2dac6", skin: "#6a4030", hair: "#1a0f14", beard: "#1a1210" },
  // what came back: the same man, grey and wet
  tesfayeWet: { kind: "man", shirt: "#8d989b", skin: "#454a4c", hair: "#0c1214", beard: "#0c1214" },
  almaz: { kind: "woman", cloth: "#ece4d2", skin: "#6e4230" },
  hiwot: { kind: "girl", dress: "#d9c39a", skin: "#7a4a32" },
});
const WATER = { deep: "#05080f", mid: "#0c1422", hi: "#26344e", moon: "#e8ecf4" };

// a full-width band of night water with ripple strokes (perfect-freehand) that drift and shimmer; returns set(t, k)
function drawWater(g, y, opts = {}) {
  const x0 = opts.x0 ?? -1200,
    x1 = opts.x1 ?? 2300,
    h = opts.h ?? 2600;
  const W = el("g", {}, g);
  if (!opts.ripplesOnly) {
    el("rect", { x: x0, y, width: x1 - x0, height: h, fill: opts.fill || WATER.mid }, W);
    el(
      "rect",
      {
        x: x0,
        y: y + 260,
        width: x1 - x0,
        height: h,
        fill: opts.deep || WATER.deep,
        opacity: 0.7,
        filter: `url(#${FX}-soft)`,
      },
      W,
    );
    el("path", { d: `M${x0},${y} L${x1},${y}`, stroke: OUT, "stroke-width": 4, fill: "none" }, W);
  }
  const R = rng(opts.seed || 3);
  const rip = [];
  const n = opts.n ?? 46;
  for (let i = 0; i < n; i++) {
    const depth = Math.pow(R(), 1.6); // more lines near the horizon
    const yy = y + 14 + depth * (opts.spread ?? 900);
    const len = 40 + depth * 220 * (0.6 + R() * 0.8);
    const w = 1.6 + depth * 4.5;
    const e = el(
      "path",
      {
        d: brush(
          `M0,0 C${len * 0.3},${-4 - depth * 6} ${len * 0.7},${-4 - depth * 6} ${len},0`,
          w,
          R() * 6,
        ),
        fill: opts.ripple || "#5a6c8c",
      },
      W,
    );
    rip.push({ e, x: x0 + R() * (x1 - x0), y: yy, v: 8 + R() * 18, ph: R() * 6, span: x1 - x0 });
  }
  return (t, k = 1) =>
    rip.forEach((r) => {
      const x = x0 + ((((r.x - x0 + r.v * t) % r.span) + r.span) % r.span);
      r.e.setAttribute(
        "transform",
        `translate(${x.toFixed(1)},${(r.y + Math.sin(t * 1.3 + r.ph) * 3).toFixed(1)})`,
      );
      r.e.setAttribute("opacity", (k * (0.35 + 0.35 * Math.sin(t * 1.7 + r.ph))).toFixed(3));
    });
}

// the moon and its broken column of light on the water; returns set(t)
function drawMoon(g, x, y, r, waterY) {
  const M = el("g", {}, g);
  el(
    "circle",
    { cx: x, cy: y, r: r * 3.2, fill: "#9aa8c8", opacity: 0.16, filter: `url(#${FX}-soft)` },
    M,
  );
  el("circle", { cx: x, cy: y, r, fill: WATER.moon, stroke: OUT, "stroke-width": 3 }, M);
  el(
    "path",
    {
      d: `M${x - r * 0.4},${y - r * 0.2} q${r * 0.2},${r * 0.3} ${r * 0.5},${r * 0.1}`,
      stroke: "#b8bccb",
      "stroke-width": 4,
      fill: "none",
      "stroke-linecap": "round",
    },
    M,
  );
  const bars = [];
  if (waterY != null) {
    const R = rng(91);
    for (let i = 0; i < 16; i++) {
      const yy = waterY + 16 + i * i * 2.6;
      const w = r * (0.5 + i * 0.09) * (0.7 + R() * 0.6);
      const e = el("path", { d: brush(`M${-w},0 L${w},0`, 3 + i * 0.4, i), fill: "#dfe4f0" }, M);
      bars.push({ e, y: yy, ph: R() * 6 });
    }
  }
  return (t) =>
    bars.forEach((b, i) => {
      b.e.setAttribute(
        "transform",
        `translate(${(x + Math.sin(t * 1.1 + b.ph) * (6 + i)).toFixed(1)},${b.y})`,
      );
      b.e.setAttribute("opacity", (0.45 + 0.35 * Math.sin(t * 2.3 + b.ph)).toFixed(3));
    });
}

// a papyrus clump: stems that sway, each with an umbel of fine rays; returns set(t)
function drawPapyrus(g, x, y, s, seed, col) {
  const P = el("g", { transform: `translate(${x},${y}) scale(${s})` }, g);
  const R = rng(seed);
  const c = col || "#1c2a22";
  const stems = [];
  const n = 6 + Math.floor(R() * 4);
  for (let i = 0; i < n; i++) {
    const bx = (R() - 0.5) * 90,
      h = 260 + R() * 220,
      lean = (R() - 0.5) * 120;
    const S = el("g", {}, P);
    el(
      "path",
      { d: brush(`M${bx},0 Q${bx + lean * 0.3},${-h * 0.5} ${bx + lean},${-h}`, 6, i), fill: c },
      S,
    );
    const U = el("g", { transform: `translate(${(bx + lean).toFixed(1)},${(-h).toFixed(1)})` }, S);
    for (let k = 0; k < 13; k++) {
      const a = -Math.PI / 2 + (k / 12 - 0.5) * 2.6;
      const L = 50 + R() * 40;
      el(
        "path",
        {
          d: brush(
            `M0,0 Q${(Math.cos(a) * L * 0.5).toFixed(1)},${(Math.sin(a) * L * 0.6 - 10).toFixed(1)} ${(Math.cos(a) * L).toFixed(1)},${(Math.sin(a) * L * 0.8 + 6).toFixed(1)}`,
            2.4,
            k + i,
          ),
          fill: c,
        },
        U,
      );
    }
    stems.push({ S, ph: R() * 6, a: 1 + R() * 2 });
  }
  return (t) =>
    stems.forEach((st) =>
      st.S.setAttribute("transform", `rotate(${(Math.sin(t * 0.9 + st.ph) * st.a).toFixed(2)})`),
    );
}

// the tankwa: a papyrus-reed boat, bow LEFT, origin at the waterline centre, ~640 long at s=1
function drawTankwa(g, s) {
  const T = el("g", { transform: `scale(${s})` }, g);
  const hull =
    "M-330,-140 C-312,-70 -262,-14 -160,8 L160,8 C258,-8 300,-46 322,-104 C300,-60 250,-40 162,-36 L-150,-36 C-232,-50 -290,-90 -330,-140 Z";
  el(
    "path",
    { d: hull, fill: "#a68a4e", stroke: OUT, "stroke-width": 5, "stroke-linejoin": "round" },
    T,
  );
  el(
    "path",
    {
      d: "M-300,-80 C-250,-10 -170,4 -150,6 L160,6 C250,-6 290,-36 310,-80 L310,10 L-300,10 Z",
      fill: `url(#${FX}-hatch)`,
    },
    T,
  );
  // reed bundles along the hull
  [-24, -12, 0].forEach((dy, i) =>
    el(
      "path",
      {
        d: `M${-318 + i * 10},${-118 + i * 12} C-270,${-50 + dy} -200,${-20 + dy} -150,${-22 + dy} L160,${-22 + dy} C240,${-26 + dy} 285,${-54 + dy} ${310 - i * 6},${-92 + i * 10}`,
        fill: "none",
        stroke: "#6a5228",
        "stroke-width": 3,
        opacity: 0.8,
      },
      T,
    ),
  );
  // rope ties
  for (let x = -270; x <= 270; x += 90) {
    const top = x < -150 ? -36 - (x + 150) * 0.45 : x > 160 ? -36 - (x - 160) * 0.5 : -36;
    el(
      "path",
      {
        d: `M${x},${top - 2} L${x + 8},6`,
        stroke: "#3a2814",
        "stroke-width": 6,
        "stroke-linecap": "round",
      },
      T,
    );
  }
  return { T };
}

// the island: a dark hump with trees, a round thatched church with its cross, and the bell on its frame
// returns {T, bell(deg), glow(k)}
function drawIsland(g, x, y, s, dark) {
  const T = el("g", { transform: `translate(${x},${y}) scale(${s})` }, g);
  const ink = dark ? "#0a0e14" : "#16201c";
  const R = rng(19);
  // trees behind
  for (let i = 0; i < 16; i++) {
    const cx = -380 + i * 52 + R() * 20,
      cy = -150 - R() * 110,
      r = 50 + R() * 40;
    el("circle", { cx, cy, r: r + 5, fill: OUT }, T);
    el("circle", { cx, cy, r, fill: dark ? "#0c1216" : "#1a2a22" }, T);
  }
  el(
    "path",
    {
      d: "M-470,8 C-380,-110 -200,-170 0,-176 C200,-170 380,-110 470,8 Z",
      fill: ink,
      stroke: OUT,
      "stroke-width": 5,
    },
    T,
  );
  // the church: round wall, conical thatch, a cross with small brass balls
  const C = el("g", { transform: "translate(-40,-150)" }, T);
  el(
    "path",
    {
      d: "M-80,0 L-80,-96 L80,-96 L80,0 Q0,14 -80,0 Z",
      fill: dark ? "#1a1a22" : "#6a5a48",
      stroke: OUT,
      "stroke-width": 4,
    },
    C,
  );
  const win = el(
    "rect",
    {
      x: -16,
      y: -78,
      width: 32,
      height: 46,
      rx: 14,
      fill: "#1a1210",
      stroke: OUT,
      "stroke-width": 3,
    },
    C,
  );
  el(
    "path",
    {
      d: "M-120,-90 L0,-250 L120,-90 Q0,-70 -120,-90 Z",
      fill: dark ? "#1e1c18" : "#7a6a40",
      stroke: OUT,
      "stroke-width": 4,
    },
    C,
  );
  for (let i = -100; i <= 100; i += 25)
    el(
      "path",
      { d: `M${i * 0.08},-240 L${i},-88`, stroke: OUT, "stroke-width": 2, opacity: 0.5 },
      C,
    );
  el(
    "path",
    {
      d: "M0,-250 L0,-320 M-22,-298 L22,-298",
      stroke: "#c8a85a",
      "stroke-width": 6,
      "stroke-linecap": "round",
    },
    C,
  );
  [
    [0, -326],
    [-26, -298],
    [26, -298],
  ].forEach(([cx, cy]) => el("circle", { cx, cy, r: 6, fill: "#c8a85a" }, C));
  // the bell frame: two posts and a beam, the bell swings from its middle
  const B = el("g", { transform: "translate(230,-120)" }, T);
  el(
    "path",
    {
      d: "M-60,40 L-50,-150 M60,40 L50,-150 M-80,-150 L80,-150",
      stroke: "#2a1e14",
      "stroke-width": 12,
      "stroke-linecap": "round",
    },
    B,
  );
  el(
    "path",
    {
      d: "M-60,40 L-50,-150 M60,40 L50,-150 M-80,-150 L80,-150",
      stroke: OUT,
      "stroke-width": 3,
      fill: "none",
    },
    B,
  );
  const bell = el("g", { transform: "translate(0,-150)" }, B);
  const bellBody = el("g", {}, bell);
  el("path", { d: "M-3,0 L-3,16 M3,0 L3,16", stroke: OUT, "stroke-width": 3 }, bellBody);
  el(
    "path",
    {
      d: "M-22,24 C-22,4 22,4 22,24 L28,62 Q0,70 -28,62 Z",
      fill: "#8a6a32",
      stroke: OUT,
      "stroke-width": 3.5,
    },
    bellBody,
  );
  el(
    "path",
    {
      d: "M-12,20 C-10,30 -12,46 -16,58",
      stroke: "#c8a85a",
      "stroke-width": 3,
      fill: "none",
      opacity: 0.7,
    },
    bellBody,
  );
  const halo = el(
    "circle",
    { cx: -40, cy: -200, r: 110, fill: "#ffb060", opacity: 0, filter: `url(#${FX}-soft)` },
    T,
  );
  return {
    T,
    bell(deg) {
      bellBody.setAttribute("transform", `rotate(${deg.toFixed(2)})`);
    },
    glow(k) {
      win.setAttribute(
        "fill",
        k > 0
          ? `rgb(${Math.round(26 + 229 * k)},${Math.round(18 + 150 * k)},${Math.round(16 + 60 * k)})`
          : "#1a1210",
      );
      halo.setAttribute("opacity", (0.35 * k).toFixed(3));
    },
  };
}
// bell swing from strike times: a damped swing that restarts on each strike
function bellSwing(t, strikes) {
  let a = 0;
  strikes.forEach((s) => {
    if (t >= s - 0.35) {
      const u = t - (s - 0.35);
      a = 22 * Math.sin(u * 4.5) * Math.exp(-u * 0.9);
    }
  });
  return a;
}
// a sound ring drawn on the air when the bell strikes; returns set(t)
function bellRings(g, x, y, strikes) {
  const rs = strikes.map(() =>
    el(
      "ellipse",
      { cx: x, cy: y, rx: 0, ry: 0, fill: "none", stroke: "#c8d2e8", "stroke-width": 3 },
      g,
    ),
  );
  return (t) =>
    strikes.forEach((s, i) => {
      const u = (t - s) / 2.4;
      const on = u > 0 && u < 1;
      rs[i].setAttribute("rx", on ? (40 + u * 520).toFixed(1) : 0);
      rs[i].setAttribute("ry", on ? (16 + u * 160).toFixed(1) : 0);
      rs[i].setAttribute("opacity", on ? ((1 - u) * 0.5).toFixed(3) : 0);
    });
}

// ---- a face seen from the front, for the faces in the water. Origin at the face centre, ~300 wide at s=1.
const MOUTH = {
  calm: "M-42,96 Q0,100 42,96 Q0,108 -42,96 Z",
  smile: "M-60,88 Q0,112 60,88 Q0,128 -60,88 Z",
  grin: "M-128,52 Q0,128 128,52 Q0,196 -128,52 Z",
  scream: "M-46,108 C-50,56 50,56 46,108 C44,196 -44,196 -46,108 Z",
};
function drawFaceFront(g, s, o = {}) {
  const G = el("g", { transform: `scale(${s})` }, g);
  const skin = o.skin || "#6a4030",
    hair = o.hair || "#1a0f14";
  el(
    "path",
    {
      d: "M-150,-40 C-170,-20 -170,30 -146,44 Z M150,-40 C170,-20 170,30 146,44 Z",
      fill: skin,
      stroke: OUT,
      "stroke-width": 4,
    },
    G,
  ); // ears
  el(
    "path",
    {
      d: "M-140,-70 C-150,40 -110,170 0,196 C110,170 150,40 140,-70 C130,-170 70,-210 0,-210 C-70,-210 -130,-170 -140,-70 Z",
      fill: skin,
      stroke: OUT,
      "stroke-width": 5,
    },
    G,
  );
  el(
    "path",
    {
      d: "M-140,-70 C-150,-150 -90,-220 0,-222 C90,-220 150,-150 140,-70 C120,-120 60,-150 0,-148 C-60,-150 -120,-120 -140,-70 Z",
      fill: hair,
      stroke: OUT,
      "stroke-width": 4,
    },
    G,
  );
  if (o.beard)
    el(
      "path",
      {
        d: "M-132,40 C-110,150 -60,196 0,198 C60,196 110,150 132,40 C112,110 70,150 0,150 C-70,150 -112,110 -132,40 Z",
        fill: hair,
        opacity: 0.85,
      },
      G,
    );
  el(
    "path",
    {
      d: "M-8,-40 C-14,10 -30,40 -22,56 C-10,64 10,64 22,56 C30,40 14,10 8,-40",
      fill: "none",
      stroke: OUT,
      "stroke-width": 3.5,
      "stroke-linecap": "round",
    },
    G,
  );
  el(
    "path",
    {
      d: "M-60,-16 C-40,-6 -60,30 -90,20 Z M60,-16 C40,-6 60,30 90,20 Z",
      fill: "#000",
      opacity: 0.12,
    },
    G,
  );
  const eyes = [-62, 62].map((x) => {
    const E = el("g", { transform: `translate(${x},-40)` }, G);
    const cid = `${FX}-eye${(drawFaceFront.n = (drawFaceFront.n || 0) + 1)}`;
    el("ellipse", { cx: 0, cy: 0, rx: 30, ry: 17 }, el("clipPath", { id: cid }, E));
    el(
      "ellipse",
      { cx: 0, cy: 0, rx: 44, ry: 28, fill: "#000", opacity: 0.22, filter: `url(#${FX}-glow)` },
      E,
    );
    el("ellipse", { cx: 0, cy: 0, rx: 30, ry: 17, fill: o.white || "#efe8d8" }, E);
    const inner = el("g", { "clip-path": `url(#${cid})` }, E);
    const iris = el("circle", { cx: 0, cy: 0, r: 11, fill: o.iris || "#1a0f14" }, inner);
    const glint = el(
      "circle",
      { cx: 0, cy: 0, r: 5, fill: o.glow || "#d8f0ff", opacity: 0, filter: `url(#${FX}-glow)` },
      inner,
    );
    const lid = el("path", { d: "", fill: skin }, inner);
    el(
      "ellipse",
      { cx: 0, cy: 0, rx: 30, ry: 17, fill: "none", stroke: OUT, "stroke-width": 3 },
      E,
    );
    const lash = el(
      "path",
      { d: "", fill: "none", stroke: OUT, "stroke-width": 3, "stroke-linecap": "round" },
      E,
    );
    return { E, iris, glint, lid, lash };
  });
  const brows = el(
    "path",
    { d: "", fill: "none", stroke: hair, "stroke-width": 9, "stroke-linecap": "round" },
    G,
  );
  const mouth = el(
    "path",
    {
      d: MOUTH.calm,
      fill: "#2a0c0a",
      stroke: OUT,
      "stroke-width": 3.5,
      "stroke-linejoin": "round",
    },
    G,
  );
  const teeth = el(
    "path",
    { d: "", fill: "none", stroke: "#d8d0bc", "stroke-width": 4, opacity: 0 },
    G,
  );
  function set(p) {
    const open = p.open ?? 1,
      look = p.look ?? 0;
    eyes.forEach((e, i) => {
      const ry = 17 * open;
      const top = 17 - Math.min(1.2, open) * 34,
        bot = 17 + 2 - Math.min(1, open) * 2;
      e.lid.setAttribute(
        "d",
        `M-34,-20 L34,-20 L34,${(top + 6).toFixed(1)} Q0,${(top - 4).toFixed(1)} -34,${(top + 6).toFixed(1)} Z M-34,22 L34,22 L34,${bot.toFixed(1)} L-34,${bot.toFixed(1)} Z`,
      );
      e.lash.setAttribute(
        "d",
        `M-30,${Math.max(-16, top + 4).toFixed(1)} Q0,${Math.max(-18, top - 5).toFixed(1)} 30,${Math.max(-16, top + 4).toFixed(1)}`,
      );
      e.iris.setAttribute("cx", (look * 10).toFixed(1));
      e.iris.setAttribute("cy", ((p.lookY ?? 0) * 6).toFixed(1));
      e.iris.setAttribute("r", (11 * (p.pupil ?? 1)).toFixed(1));
      e.glint.setAttribute("opacity", (p.glow ?? 0).toFixed(3));
      e.glint.setAttribute("cx", (look * 10).toFixed(1));
    });
    const fear = p.fear ?? 0,
      evil = p.evil ?? 0;
    const by = -78 - fear * 14 + evil * 8;
    brows.setAttribute(
      "d",
      `M-96,${(by + 6 - fear * 4 - evil * 10).toFixed(1)} Q-62,${(by - 10).toFixed(1)} -30,${(by + fear * 10 + evil * 12).toFixed(1)} M96,${(by + 6 - fear * 4 - evil * 10).toFixed(1)} Q62,${(by - 10).toFixed(1)} 30,${(by + fear * 10 + evil * 12).toFixed(1)}`,
    );
    const [a, b, u] = p.mouth || ["calm", "calm", 0];
    mouth.setAttribute("d", morph(MOUTH[a], MOUTH[b], u));
    const gr = (b === "grin" ? u : 0) + (a === "grin" ? 1 - u : 0);
    teeth.setAttribute("opacity", Math.max(0, gr * 1.4 - 0.4).toFixed(3));
    if (gr > 0) {
      let d = "M-100,78 Q0,126 100,78 ";
      for (let x = -96; x <= 96; x += 16)
        d += `M${x},${(78 + 46 * (1 - (x / 100) ** 2) * 0.55).toFixed(1)} l0,${(14 + 10 * (1 - (x / 100) ** 2)).toFixed(1)} `;
      teeth.setAttribute("d", d);
    }
  }
  set({});
  return { G, set };
}

// a wet grey arm reaching up out of the water; origin at the water surface. set(reach 0..1, curl 0..1, lean)
function drawReach(g, s, col) {
  const A = el("g", { transform: `scale(${s})` }, g);
  const outline = el("path", { d: "", fill: OUT }, A);
  const body = el("path", { d: "", fill: col || "#566266" }, A);
  const nails = el("g", {}, A);
  return (reach, curl, lean = 0) => {
    const L = 40 + reach * 520;
    const hx = lean * 160,
      hy = -L;
    const arm = `M0,40 C${(lean * 30).toFixed(1)},${(-L * 0.4).toFixed(1)} ${(hx * 0.7).toFixed(1)},${(hy * 0.8).toFixed(1)} ${hx.toFixed(1)},${hy.toFixed(1)}`;
    let o = brush(arm, 50, 1),
      b = brush(arm, 38, 1);
    nails.innerHTML = "";
    for (let f = 0; f < 5; f++) {
      const a = -Math.PI / 2 + (f - 2) * 0.34 + lean * 0.4;
      const fl = (f === 0 ? 70 : 110 - Math.abs(f - 2) * 12) * (1 - curl * 0.35);
      const c = curl * 1.3 * (f === 0 ? -0.6 : 1);
      const mx = hx + Math.cos(a) * fl * 0.55,
        my = hy + Math.sin(a) * fl * 0.55;
      const ex = hx + Math.cos(a + c) * fl,
        ey = hy + Math.sin(a + c) * fl;
      const d = `M${hx.toFixed(1)},${hy.toFixed(1)} Q${mx.toFixed(1)},${my.toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}`;
      o += " " + brush(d, 17, f + 2);
      b += " " + brush(d, 10, f + 2);
      el("circle", { cx: ex.toFixed(1), cy: ey.toFixed(1), r: 4, fill: "#2a2e30" }, nails);
    }
    outline.setAttribute("d", o);
    body.setAttribute("d", b);
  };
}

// a splash: a crown of water and flying drops; set(u) with u 0..1 over the splash
function drawSplash(g, s) {
  const S = el("g", { transform: `scale(${s})` }, g);
  const R = rng(5);
  const crown = el(
    "path",
    { d: "", fill: "#b8c6dc", stroke: OUT, "stroke-width": 3, opacity: 0 },
    S,
  );
  const drops = [];
  for (let i = 0; i < 26; i++) {
    const a = -Math.PI / 2 + (R() - 0.5) * 2.4;
    drops.push({
      e: el(
        "ellipse",
        { rx: 5 + R() * 7, ry: 9 + R() * 10, fill: "#cfdaea", stroke: OUT, "stroke-width": 2 },
        S,
      ),
      vx: Math.cos(a) * (300 + R() * 500),
      vy: Math.sin(a) * (500 + R() * 700),
    });
  }
  return (u) => {
    const on = u > 0 && u < 1;
    crown.setAttribute("opacity", on ? (1 - u).toFixed(3) : 0);
    if (on) {
      const h = 260 * Math.sin(Math.min(1, u * 1.6) * Math.PI);
      let d = `M-220,0 `;
      for (let i = 0; i <= 8; i++) {
        const x = -220 + i * 55;
        d += `L${(x - 10).toFixed(1)},${(-h * (0.6 + 0.4 * Math.sin(i * 1.7))).toFixed(1)} L${(x + 18).toFixed(1)},${(-h * 0.35).toFixed(1)} `;
      }
      crown.setAttribute("d", d + "L240,0 Z");
    }
    drops.forEach((p) => {
      const tt = u * 1.4;
      p.e.setAttribute("cx", (p.vx * tt).toFixed(1));
      p.e.setAttribute("cy", (p.vy * tt + 1400 * tt * tt).toFixed(1));
      p.e.setAttribute("opacity", on ? (1 - u).toFixed(3) : 0);
    });
  };
}
// rings spreading on the water from a point; set(t) with start times
function drawRings(g, x, y, starts, scale = 1) {
  const rs = [];
  starts.forEach(() => {
    for (let k = 0; k < 3; k++)
      rs.push(
        el(
          "ellipse",
          { cx: x, cy: y, rx: 0, ry: 0, fill: "none", stroke: "#8a9ab8", "stroke-width": 4 - k },
          g,
        ),
      );
  });
  return (t) =>
    starts.forEach((s0, i) => {
      for (let k = 0; k < 3; k++) {
        const e = rs[i * 3 + k],
          u = (t - s0 - k * 0.35) / 3.2;
        const on = u > 0 && u < 1;
        e.setAttribute("rx", on ? ((20 + u * 420) * scale).toFixed(1) : 0);
        e.setAttribute("ry", on ? ((6 + u * 90) * scale).toFixed(1) : 0);
        e.setAttribute("opacity", on ? ((1 - u) * 0.8).toFixed(3) : 0);
      }
    });
}
// water dripping off a figure onto the floor: drops fall from a strip [x0,x1] at y0 to y1; set(t, k)
function drawDrips(g, n, seed, x0, x1, y0, y1) {
  const R = rng(seed);
  const d = [];
  for (let i = 0; i < n; i++)
    d.push({
      e: el("ellipse", { rx: 2.6, ry: 5, fill: "#9fb2cc", stroke: OUT, "stroke-width": 1 }, g),
      x: x0 + R() * (x1 - x0),
      ph: R(),
      y0: y0 + R() * 200,
      sp: 0.8 + R() * 0.6,
    });
  return (t, k = 1) =>
    d.forEach((p) => {
      const u = (t * p.sp + p.ph) % 1;
      p.e.setAttribute("cx", p.x.toFixed(1));
      p.e.setAttribute("cy", (p.y0 + (y1 - p.y0) * u * u).toFixed(1));
      p.e.setAttribute("opacity", (k * (u < 0.92 ? 0.9 : 0)).toFixed(3));
    });
}
// the ensira: a tall clay water jar; origin at its base. Returns {J}
function drawJar(g, x, y, s) {
  const J = el("g", { transform: `translate(${x},${y}) scale(${s})` }, g);
  el(
    "path",
    {
      d: "M-70,-330 L-64,-300 C-150,-280 -190,-200 -180,-120 C-172,-40 -110,0 0,2 C110,0 172,-40 180,-120 C190,-200 150,-280 64,-300 L70,-330 Z",
      fill: "#7e4426",
      stroke: OUT,
      "stroke-width": 5,
    },
    J,
  );
  el(
    "path",
    {
      d: "M60,-280 C150,-250 182,-180 176,-120 C170,-50 110,-6 20,0 C100,-30 140,-80 140,-140 C140,-200 110,-250 60,-280 Z",
      fill: `url(#${FX}-hatch)`,
    },
    J,
  );
  el(
    "ellipse",
    { cx: 0, cy: -330, rx: 82, ry: 20, fill: "#5a2e18", stroke: OUT, "stroke-width": 4 },
    J,
  );
  el(
    "ellipse",
    { cx: 0, cy: -330, rx: 60, ry: 12, fill: "#05080f", stroke: OUT, "stroke-width": 3 },
    J,
  );
  el(
    "path",
    {
      d: "M-150,-200 C-110,-190 -60,-196 -20,-204 M-160,-160 C-110,-150 -60,-156 -10,-164",
      stroke: "#4a2414",
      "stroke-width": 4,
      fill: "none",
      opacity: 0.6,
    },
    J,
  );
  return { J };
}
// a grin on a profile head (drawHuman rig) that can stretch back past the cheek; returns set(u, open)
// u 0 = a small closed smile, 1 = too wide. Morphed with flubber.
function addGrin(rig) {
  const a = rig.fa,
    b = rig.fb,
    mx = -a * 0.84,
    my = b * 0.52;
  const f = (n) => n.toFixed(2);
  const small = `M${f(mx)},${f(my)} Q${f(mx + a * 0.15)},${f(my + b * 0.07)} ${f(mx + a * 0.32)},${f(my - b * 0.05)} Q${f(mx + a * 0.16)},${f(my + b * 0.13)} ${f(mx)},${f(my)} Z`;
  const wide = `M${f(mx - a * 0.06)},${f(my - b * 0.03)} Q${f(mx + a * 0.5)},${f(my + b * 0.42)} ${f(mx + a * 1.12)},${f(my - b * 0.4)} Q${f(mx + a * 0.6)},${f(my + b * 0.7)} ${f(mx - a * 0.06)},${f(my - b * 0.03)} Z`;
  const G = el("g", { opacity: 0 }, rig.head0);
  const m = el(
    "path",
    { d: small, fill: "#1a0606", stroke: OUT, "stroke-width": 1.8, "stroke-linejoin": "round" },
    G,
  );
  const teeth = el(
    "path",
    { d: "", fill: "none", stroke: "#d8d0bc", "stroke-width": 1.6, opacity: 0 },
    G,
  );
  return (u, on = 1) => {
    G.setAttribute("opacity", on);
    if (!on) return;
    m.setAttribute("d", morph(small, wide, u));
    teeth.setAttribute("opacity", Math.max(0, u * 1.5 - 0.3).toFixed(3));
    if (u > 0.2) {
      let d = "";
      for (let k = 1; k < 9; k++) {
        const s = k / 9,
          x = mx - a * 0.04 + s * (a * 1.1 * u + a * 0.3 * (1 - u)),
          y = my + Math.sin(s * Math.PI) * b * 0.2 * u - s * s * b * 0.36 * u;
        d += `M${f(x)},${f(y - b * 0.03)} l0,${f(b * 0.07)} `;
      }
      teeth.setAttribute("d", d);
    }
  };
}
// a cold pale shine in a profile eye; returns set(k)
function addGlint(rig, col) {
  const a = rig.fa,
    b = rig.fb;
  const c = el(
    "circle",
    {
      cx: f2(-a * 0.55),
      cy: f2(-b * 0.1),
      r: f2(a * 0.09),
      fill: col || "#d8f0ff",
      opacity: 0,
      filter: `url(#${FX}-glow)`,
    },
    rig.head0,
  );
  return (k) => c.setAttribute("opacity", k.toFixed(3));
}
const f2 = (n) => n.toFixed(2);
// a vertical gradient in the scene's defs: grad(defs, "sky", [[0,"#000"],[1,"#fff"]]) -> "url(#FX-sky)"
function grad(defs, id, stops) {
  const gr = el("linearGradient", { id: `${FX}-${id}`, x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
  stops.forEach(([o, c, op]) =>
    el("stop", { offset: o, "stop-color": c, "stop-opacity": op ?? 1 }, gr),
  );
  return `url(#${FX}-${id})`;
}
// the fisherman kneeling in his tankwa with a paddle. Origin at the boat's waterline centre.
// Everything of him below the waterline is clipped away, so an arm in the lake is under it.
// returns {B, man, boat, paddle, row(t, k), lean(deg)}
function drawBoatMan(g, who, H = 300, opts = {}) {
  const B = el("g", {}, g);
  // front: he kneels on the near gunwale, drawn over the hull (legs hidden), so he can lean out over the water toward us
  const boatFirst = opts.front ? drawTankwa(B, 1) : null;
  const cid = `${FX}-bclip${(drawBoatMan.n = (drawBoatMan.n || 0) + 1)}`;
  el("rect", { x: -900, y: -1200, width: 1800, height: 1200 }, el("clipPath", { id: cid }, B));
  const MG = el("g", { "clip-path": `url(#${cid})` }, B);
  const man = cast(MG, who, H);
  if (opts.front) man.legs.forEach((L) => L.hip.setAttribute("display", "none"));
  const st = { x: 70, y: H * 0.36, lean: 0 };
  const hipY = -H * 0.49;
  // the whole man tips forward about his hip; the legs counter-turn so they stay kneeling in the boat
  const apply = () => {
    man.P.setAttribute(
      "transform",
      `translate(${st.x.toFixed(1)},${st.y.toFixed(1)}) rotate(${st.lean.toFixed(2)},0,${hipY.toFixed(1)})`,
    );
    man.legs.forEach((L, i) => poseLeg(man, i, 84 - i * 6 - st.lean, -84 + i * 4));
  };
  apply();
  const paddle = el("g", {}, man.hand);
  el(
    "path",
    {
      d: `M0,${-H * 0.45} L0,${H * 0.7}`,
      stroke: "#3a2614",
      "stroke-width": 9,
      "stroke-linecap": "round",
    },
    paddle,
  );
  el(
    "path",
    { d: `M0,${-H * 0.45} L0,${H * 0.7}`, stroke: OUT, "stroke-width": 2, fill: "none" },
    paddle,
  );
  el(
    "path",
    {
      d: `M-15,${H * 0.6} C-22,${H * 0.78} -14,${H * 0.96} 0,${H} C14,${H * 0.96} 22,${H * 0.78} 15,${H * 0.6} Z`,
      fill: "#5a3a20",
      stroke: OUT,
      "stroke-width": 3,
    },
    paddle,
  );
  const boat = boatFirst || drawTankwa(B, 1);
  return {
    B,
    man,
    boat,
    paddle,
    // a slow rowing stroke; k 0 = resting with the paddle across his knees
    row(t, k = 1) {
      const ph = Math.sin(t * 1.7);
      const deg = 40 + ph * 26 * k,
        elb = -46 + ph * 12 * k;
      poseArm(man, deg, elb);
      poseArm(man, 30 + ph * 20 * k, -50, 0, true);
      paddle.setAttribute("transform", `rotate(${(-(deg + elb) + 14 + ph * 26 * k).toFixed(2)})`);
      paddle.setAttribute("opacity", 1);
    },
    lean(deg) {
      st.lean = deg;
      apply();
    },
    // where he kneels in the boat (boat coordinates; y is his feet)
    at(x, y = H * 0.36) {
      st.x = x;
      st.y = y;
      apply();
    },
  };
}
// a point in a node's own coordinates, carried up through every transform attribute to an ancestor (default: the world).
// Pure attribute arithmetic: no layout, so it gives the same answer when the scene is hidden or seeked out of order.
function toWorld(node, x, y, root) {
  root = root || document.getElementById(`${FX}-world`);
  let px = x,
    py = y;
  for (let n = node; n && n !== root; n = n.parentNode) {
    const tl = n.transform && n.transform.baseVal;
    if (!tl) continue;
    for (let i = tl.numberOfItems - 1; i >= 0; i--) {
      const m = tl.getItem(i).matrix;
      const nx = m.a * px + m.c * py + m.e;
      py = m.b * px + m.d * py + m.f;
      px = nx;
    }
  }
  return [px, py];
}
