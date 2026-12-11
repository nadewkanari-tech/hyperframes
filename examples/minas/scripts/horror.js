/* eslint-disable no-unused-vars -- a library inlined into each scene by build.py; its functions are used there, not here */
// ---- the horror kit: firelight, the hut, the coffee things, and the one who is late
Object.assign(CAST, {
  dawit: { kind: "man", shirt: "#e6dfcc", cape: "#5c4a3a", skin: "#6e4230", hair: "#1a0f14" },
  dawitIn: { kind: "man", shirt: "#e6dfcc", skin: "#6e4230", hair: "#1a0f14" },
  crone: { kind: "elder", cloth: "#d9d0bb", scarf: "#c9c0aa", skin: "#523224" },
  shepherd: { kind: "man", shirt: "#c9b48a", cape: "#6a4a2e", skin: "#5e3a28", beard: "#1a1210" },
  shepherdBoy: { kind: "boy", shirt: "#d8c8a8", shorts: "#7a5a3a", skin: "#6e4230" },
});
// a smooth, never-repeating flicker for firelight (0.8 .. 1.1)
function flick(t) {
  return (
    0.93 +
    0.07 * Math.sin(t * 11.3) +
    0.045 * Math.sin(t * 23.7 + 1.3) +
    0.04 * Math.sin(t * 5.1 + 2)
  );
}
// darkness with a pool of light in it: returns set(radius, dark, cx, cy)
function lightPool(svg, g, cx, cy, tint) {
  const id = `${FX}-pool${(lightPool.n = (lightPool.n || 0) + 1)}`;
  const c = tint || "#05030a";
  const gr = el(
    "radialGradient",
    { id, gradientUnits: "userSpaceOnUse", cx, cy, r: 700 },
    el("defs", {}, svg),
  );
  el("stop", { offset: 0, "stop-color": c, "stop-opacity": 0 }, gr);
  el("stop", { offset: 0.4, "stop-color": c, "stop-opacity": 0.18 }, gr);
  const s2 = el("stop", { offset: 1, "stop-color": c, "stop-opacity": 0.95 }, gr);
  el("rect", { x: -900, y: -900, width: 3000, height: 3800, fill: `url(#${id})` }, g);
  return (rad, dark = 0.95, x, y) => {
    gr.setAttribute("r", Math.max(1, rad).toFixed(1));
    s2.setAttribute("stop-opacity", dark.toFixed(3));
    if (x != null) {
      gr.setAttribute("cx", x.toFixed(1));
      gr.setAttribute("cy", y.toFixed(1));
    }
  };
}
// a small wood fire: returns set(t, k) with k = how alive it is (0..1.2)
function drawFire(g, s, bare) {
  const F = el("g", { transform: `scale(${s})` }, g);
  const glow = el(
    "ellipse",
    { cx: 0, cy: -50, rx: 230, ry: 190, fill: "#ff9a3a", opacity: 0.3, filter: `url(#${FX}-soft)` },
    F,
  );
  (bare
    ? []
    : [
        [-70, 8, 0.9],
        [60, 14, 0.8],
        [0, 22, 1],
      ]
  ).forEach(([x, y, k]) =>
    el(
      "ellipse",
      { cx: x, cy: y, rx: 44 * k, ry: 26 * k, fill: "#3a3432", stroke: OUT, "stroke-width": 3.5 },
      F,
    ),
  );
  if (!bare) {
    el(
      "path",
      { d: "M-96,-4 L84,-30 L90,-10 L-90,18 Z", fill: "#3a2418", stroke: OUT, "stroke-width": 3 },
      F,
    );
    el(
      "path",
      { d: "M96,-4 L-84,-30 L-90,-10 L90,18 Z", fill: "#2e1c12", stroke: OUT, "stroke-width": 3 },
      F,
    );
  }
  const coal = el("ellipse", { cx: 0, cy: -8, rx: 60, ry: 12, fill: "#ff6a2a", opacity: 0.8 }, F);
  const fl = [
    ["#c93a22", 1, 0],
    ["#ff9a3a", 0.72, 1.7],
    ["#ffe08a", 0.4, 3.1],
  ].map(([c, k, ph]) => ({ p: el("path", { fill: c }, F), k, ph }));
  const R = rng(5);
  const em = [];
  for (let i = 0; i < 12; i++)
    em.push({
      e: el("circle", { r: (2 + R() * 2.5).toFixed(1), fill: "#ffc86a" }, F),
      x: (R() - 0.5) * 90,
      v: 60 + R() * 80,
      ph: R() * 3,
      sw: 10 + R() * 24,
    });
  return (t, k = 1) => {
    fl.forEach((f) => {
      const h =
        200 * f.k * k * (1 + 0.12 * Math.sin(t * 9 + f.ph) + 0.07 * Math.sin(t * 17 + f.ph * 2));
      const w = 72 * f.k * (0.55 + 0.45 * Math.min(1, k));
      const sx = Math.sin(t * 6 + f.ph) * 16 * f.k,
        sx2 = Math.sin(t * 8.5 + f.ph + 1) * 26 * f.k;
      f.p.setAttribute(
        "d",
        `M${-w},-10 C${-w * 1.15},${-h * 0.4} ${-w * 0.3 + sx},${-h * 0.6} ${sx2.toFixed(1)},${-h.toFixed(1)} C${w * 0.5 + sx},${-h * 0.55} ${w * 1.15},${-h * 0.35} ${w},-10 Q0,10 ${-w},-10 Z`,
      );
    });
    em.forEach((m) => {
      const u = ((t * 0.5 + m.ph) % 1.6) / 1.6;
      m.e.setAttribute("cx", (m.x + Math.sin(t * 3 + m.ph * 5) * m.sw * u).toFixed(1));
      m.e.setAttribute("cy", (-40 - u * m.v * 3).toFixed(1));
      m.e.setAttribute("opacity", ((1 - u) * Math.min(1, k)).toFixed(3));
    });
    glow.setAttribute("opacity", (0.32 * Math.min(1.2, k) * flick(t)).toFixed(3));
    coal.setAttribute("opacity", (0.5 + 0.3 * Math.sin(t * 3)).toFixed(3));
  };
}
// the jebena: a black clay coffee pot on its straw ring. B rotates to pour; tip is the spout mouth in B space.
function drawJebena(g, s) {
  const J = el("g", { transform: `scale(${s})` }, g);
  el(
    "path",
    { d: "M-50,0 L50,0 L40,-16 L-40,-16 Z", fill: "#8a6a3a", stroke: OUT, "stroke-width": 3 },
    J,
  );
  const B = el("g", {}, J);
  const ink = "#17110f";
  el(
    "path",
    {
      d: "M50,-152 C116,-150 118,-66 58,-58",
      fill: "none",
      stroke: OUT,
      "stroke-width": 20,
      "stroke-linecap": "round",
    },
    B,
  );
  el(
    "path",
    {
      d: "M50,-152 C116,-150 118,-66 58,-58",
      fill: "none",
      stroke: ink,
      "stroke-width": 13,
      "stroke-linecap": "round",
    },
    B,
  );
  el(
    "path",
    {
      d: "M-38,-98 L-120,-152 L-108,-170 L-26,-122 Z",
      fill: ink,
      stroke: OUT,
      "stroke-width": 3.5,
      "stroke-linejoin": "round",
    },
    B,
  );
  el("circle", { cx: 0, cy: -76, r: 66, fill: ink, stroke: OUT, "stroke-width": 3.5 }, B);
  el(
    "path",
    {
      d: "M-20,-134 L-14,-232 L-28,-252 L28,-252 L14,-232 L20,-134 Z",
      fill: ink,
      stroke: OUT,
      "stroke-width": 3.5,
      "stroke-linejoin": "round",
    },
    B,
  );
  el(
    "path",
    {
      d: "M-46,-96 C-40,-122 -22,-136 -4,-136 M-14,-150 L-10,-226",
      fill: "none",
      stroke: "#a8744a",
      "stroke-width": 5,
      "stroke-linecap": "round",
      opacity: 0.7,
    },
    B,
  );
  return { J, B, tip: [-116, -162] };
}
// a sini: the small handleless cup. set(t, fill 0..1, hot 0..1)
function drawCup(g, s, band) {
  const C = el("g", { transform: `scale(${s})` }, g);
  const steam = [0, 1].map(() =>
    el(
      "path",
      { fill: "none", stroke: "#efe8da", "stroke-width": 5, "stroke-linecap": "round", opacity: 0 },
      C,
    ),
  );
  el(
    "path",
    {
      d: "M-27,-46 L27,-46 C27,-14 16,0 8,0 L-8,0 C-16,0 -27,-14 -27,-46 Z",
      fill: "#efe8da",
      stroke: OUT,
      "stroke-width": 3,
    },
    C,
  );
  el(
    "path",
    {
      d: "M-26,-36 L26,-36 M-24,-27 L24,-27",
      stroke: band || "#3a5a8a",
      "stroke-width": 3,
      fill: "none",
    },
    C,
  );
  el(
    "ellipse",
    { cx: 0, cy: -46, rx: 27, ry: 8, fill: "#efe8da", stroke: OUT, "stroke-width": 3 },
    C,
  );
  const coffee = el(
    "ellipse",
    { cx: 0, cy: -45.5, rx: 22, ry: 5.6, fill: "#170a06", opacity: 0 },
    C,
  );
  return {
    C,
    set(t, fill, hot) {
      coffee.setAttribute("opacity", fill.toFixed(3));
      steam.forEach((p, i) => {
        const x = i * 16 - 8,
          w = Math.sin(t * 1.6 + i * 2) * 10,
          w2 = Math.sin(t * 1.1 + i) * 16;
        p.setAttribute(
          "d",
          `M${x},-58 C${(x + w).toFixed(1)},-88 ${(x - w).toFixed(1)},-118 ${(x + w2).toFixed(1)},-156`,
        );
        p.setAttribute("opacity", (hot * (0.4 + 0.15 * Math.sin(t * 2 + i))).toFixed(3));
      });
    },
  };
}
// a round highland hut from outside. lit: firelight in the doorway.
function drawTukul(g, x, y, s) {
  const T = el("g", { transform: `translate(${x},${y}) scale(${s})` }, g);
  const halo = el(
    "ellipse",
    { cx: 0, cy: -90, rx: 260, ry: 220, fill: "#ff9a3a", opacity: 0, filter: `url(#${FX}-soft)` },
    T,
  );
  el(
    "path",
    {
      d: "M-225,0 L-225,-236 L225,-236 L225,0 Q0,22 -225,0 Z",
      fill: "#3e2e24",
      stroke: OUT,
      "stroke-width": 5,
    },
    T,
  );
  const R = rng(13);
  for (let i = -210; i < 220; i += 30)
    el(
      "path",
      {
        d: `M${i + R() * 6},-232 L${i + R() * 8},${4 + R() * 6}`,
        stroke: OUT,
        "stroke-width": 3 + R() * 2,
        opacity: 0.4,
        fill: "none",
      },
      T,
    );
  el(
    "path",
    { d: "M-225,0 L-225,-236 L225,-236 L225,0 Q0,22 -225,0 Z", fill: `url(#${FX}-hatch)` },
    T,
  );
  const door = el(
    "path",
    {
      d: "M-62,6 L-62,-176 Q0,-204 62,-176 L62,6 Z",
      fill: "#0a0608",
      stroke: OUT,
      "stroke-width": 5,
    },
    T,
  );
  const slot = el("g", {}, T);
  el(
    "path",
    {
      d: "M-300,-212 Q-160,-330 -14,-540 L14,-540 Q160,-330 300,-212 Q0,-170 -300,-212 Z",
      fill: "#2e2420",
      stroke: OUT,
      "stroke-width": 5,
      "stroke-linejoin": "round",
    },
    T,
  );
  for (let i = -9; i <= 9; i++)
    el(
      "path",
      {
        d: `M${i * 2},-530 Q${i * 16},-360 ${i * 31},${-206 - (81 - i * i) * 0.25}`,
        stroke: OUT,
        "stroke-width": 2.5,
        opacity: 0.45,
        fill: "none",
      },
      T,
    );
  el(
    "path",
    {
      d: "M-16,-536 L-10,-590 L10,-590 L16,-536 Z",
      fill: "#17110f",
      stroke: OUT,
      "stroke-width": 4,
    },
    T,
  );
  return {
    T,
    slot,
    light(k) {
      door.setAttribute(
        "fill",
        k > 0
          ? `rgb(${Math.round(10 + 245 * k)},${Math.round(6 + 150 * k)},${Math.round(8 + 50 * k)})`
          : "#0a0608",
      );
      halo.setAttribute("opacity", (0.55 * k).toFixed(3));
    },
  };
}
// the inside of the hut: wattle wall, a plank door on the right (hinged right), strewn grass on the floor
function drawHutInside(g, FLOOR) {
  const Hh = el("g", {}, g);
  el("rect", { x: -400, y: -400, width: 1880, height: FLOOR + 400, fill: "#5a3e2a" }, Hh);
  const R = rng(77);
  for (let x = -380; x < 1480; x += 44)
    el(
      "path",
      {
        d: `M${(x + R() * 8).toFixed(1)},-400 L${(x + R() * 10).toFixed(1)},${FLOOR}`,
        stroke: "#2e1e14",
        "stroke-width": (5 + R() * 4).toFixed(1),
        opacity: 0.5,
        fill: "none",
      },
      Hh,
    );
  [420, 820, 1200].forEach((y) =>
    el(
      "path",
      {
        d: `M-400,${y} Q540,${y + 30} 1480,${y}`,
        stroke: OUT,
        "stroke-width": 8,
        fill: "none",
        opacity: 0.5,
      },
      Hh,
    ),
  );
  el(
    "rect",
    { x: -400, y: -400, width: 1880, height: FLOOR + 400, fill: `url(#${FX}-hatch)`, opacity: 0.7 },
    Hh,
  );
  const wall = el("g", {}, Hh); // shadows on the wall go here
  const door = el("g", { transform: `translate(880,${FLOOR})` }, Hh);
  el(
    "path",
    {
      d: "M-128,6 L-128,-566 Q0,-616 128,-566 L128,6 Z",
      fill: "#2a1a10",
      stroke: OUT,
      "stroke-width": 6,
    },
    door,
  );
  const cid = `${FX}-doorclip`;
  el(
    "path",
    { d: "M-106,0 L-106,-548 Q0,-592 106,-548 L106,0 Z" },
    el("clipPath", { id: cid }, door),
  );
  const hole = el("g", { "clip-path": `url(#${cid})` }, door);
  el("rect", { x: -120, y: -620, width: 240, height: 640, fill: "#080612" }, hole);
  const fog = el(
    "ellipse",
    {
      cx: 0,
      cy: -60,
      rx: 150,
      ry: 150,
      fill: "#5a6484",
      opacity: 0.35,
      filter: `url(#${FX}-soft)`,
    },
    hole,
  );
  const slot = el("g", {}, hole);
  const leaf = el("g", {}, door);
  el(
    "path",
    {
      d: "M-106,0 L-106,-548 Q0,-592 106,-548 L106,0 Z",
      fill: "#6a4a2c",
      stroke: OUT,
      "stroke-width": 5,
    },
    leaf,
  );
  el(
    "path",
    {
      d: "M-53,-2 L-53,-568 M0,-2 L0,-588 M53,-2 L53,-568 M-104,-150 L104,-150 M-104,-420 L104,-420",
      stroke: OUT,
      "stroke-width": 4,
      fill: "none",
      opacity: 0.7,
    },
    leaf,
  );
  el(
    "path",
    { d: "M-106,0 L-106,-548 Q0,-592 106,-548 L106,0 Z", fill: `url(#${FX}-hatch)` },
    leaf,
  );
  el(
    "path",
    {
      d: `M-400,${FLOOR} L1480,${FLOOR} L1480,2400 L-400,2400 Z`,
      fill: "#3e2c1e",
      stroke: OUT,
      "stroke-width": 5,
    },
    Hh,
  );
  el(
    "path",
    {
      d: `M-400,${FLOOR + 240} L1480,${FLOOR + 240} L1480,2400 L-400,2400 Z`,
      fill: `url(#${FX}-hatch)`,
    },
    Hh,
  );
  for (let i = 0; i < 70; i++) {
    const x = 120 + R() * 840,
      y = FLOOR + 60 + R() * 230,
      a = R() * 3.14;
    el(
      "path",
      {
        d: `M${x.toFixed(1)},${y.toFixed(1)} l${(Math.cos(a) * 34).toFixed(1)},${(Math.sin(a) * 9).toFixed(1)}`,
        stroke: R() > 0.5 ? "#5a7a3a" : "#7a8a4a",
        "stroke-width": 3.5,
        "stroke-linecap": "round",
        opacity: 0.8,
      },
      Hh,
    );
  }
  return {
    Hh,
    wall,
    slot,
    doorX: 880,
    open(u) {
      leaf.setAttribute(
        "transform",
        `translate(106,0) scale(${(1 - u * 0.9).toFixed(3)},1) translate(-106,0)`,
      );
      fog.setAttribute("opacity", (0.2 + u * 0.3).toFixed(3));
    },
  };
}
// a low wooden stool
function drawStool(g, x, y) {
  const S = el("g", { transform: `translate(${x},${y})` }, g);
  el(
    "path",
    {
      d: "M-50,0 L-40,-70 L40,-70 L50,0 L34,0 L28,-50 L-28,-50 L-34,0 Z",
      fill: "#5a3a22",
      stroke: OUT,
      "stroke-width": 3.5,
    },
    S,
  );
  el(
    "path",
    {
      d: "M-56,-70 Q0,-58 56,-70 L52,-86 Q0,-76 -52,-86 Z",
      fill: "#7a5230",
      stroke: OUT,
      "stroke-width": 3.5,
    },
    S,
  );
  return S;
}
// the rekebot: the low tray-table the cups sit on
function drawTray(g, x, y, w) {
  const T = el("g", { transform: `translate(${x},${y})` }, g);
  el(
    "path",
    {
      d: `M${-w / 2 + 20},0 L${-w / 2 + 34},-44 L${w / 2 - 34},-44 L${w / 2 - 20},0 Z`,
      fill: "#4a2e1a",
      stroke: OUT,
      "stroke-width": 3.5,
    },
    T,
  );
  el(
    "path",
    {
      d: `M${-w / 2},-44 L${w / 2},-44 L${w / 2 - 8},-62 L${-w / 2 + 8},-62 Z`,
      fill: "#7a4e2a",
      stroke: OUT,
      "stroke-width": 3.5,
    },
    T,
  );
  return T;
}
// ---- the one who is late. Faces LEFT, origin at the feet, about 1150 tall at s=1.
// set({fold 0..1.4, armA:[sh,el], armB:[sh,el], legA:[hip,knee], legB:[hip,knee], head, eye 0..1, grin 0..1})
function drawThing(g, s) {
  const T = el("g", { transform: `scale(${s})` }, g);
  const A = { fill: "#06040a", stroke: "#3c2c44", "stroke-width": 3.5, "stroke-linejoin": "round" };
  const up = (p, len, w0, w1) =>
    el("path", Object.assign({ d: `M${-w0},4 L${w0},4 L${w1},${-len} L${-w1},${-len} Z` }, A), p);
  const down = (p, len, w0, w1) =>
    el("path", Object.assign({ d: `M${-w0},-4 L${w0},-4 L${w1},${len} L${-w1},${len} Z` }, A), p);
  const HIP = -600;
  const mkLeg = () => {
    const hip = el("g", {}, T);
    down(hip, 300, 20, 13);
    const knee = el("g", {}, hip);
    down(knee, 304, 13, 9);
    el("circle", Object.assign({ r: 17 }, A), knee);
    el("path", Object.assign({ d: "M-70,300 L10,292 L12,308 L-66,310 Z" }, A), knee);
    return { hip, knee };
  };
  const mkArm = (parent) => {
    const sh = el("g", {}, parent);
    down(sh, 330, 14, 9);
    const elb = el("g", {}, sh);
    down(elb, 350, 9, 6);
    el("circle", Object.assign({ r: 13 }, A), elb);
    el("circle", Object.assign({ r: 17 }, A), sh);
    const hand = el("g", { transform: "translate(0,350)" }, elb);
    [-34, -14, 6, 26].forEach((a, i) =>
      el(
        "path",
        Object.assign(
          {
            d: `M-3,0 L3,0 L1,${120 + (i % 2) * 24} L-1,${120 + (i % 2) * 24} Z`,
            transform: `rotate(${a})`,
          },
          A,
        ),
        hand,
      ),
    );
    return { sh, elb, hand };
  };
  const legB = mkLeg();
  const sp = [];
  let parent = el("g", { transform: `translate(0,${HIP})` }, T);
  const root = parent;
  const armBHost = el("g", {}, T); // placeholder so the far arm draws behind the spine
  for (let i = 0; i < 5; i++) {
    const g2 = el("g", {}, parent);
    sp.push(g2);
    parent = el("g", { transform: "translate(0,-96)" }, g2);
  }
  const armB = mkArm(sp[4]);
  sp.forEach((g2, i) => {
    const w = [22, 20, 34, 46, 50][i],
      w1 = [20, 34, 46, 50, 30][i];
    up(g2, 100, w, w1);
    if (i > 1)
      el(
        "path",
        {
          d: `M${-w + 6},-24 Q0,-40 ${w - 6},-24 M${-w + 4},-52 Q0,-68 ${w - 4},-52 M${-w + 4},-80 Q0,-96 ${w - 4},-80`,
          stroke: "#4a3854",
          "stroke-width": 3,
          opacity: 0.9,
          fill: "none",
        },
        g2,
      );
  });
  // a rotten shroud hanging off the shoulders
  el(
    "path",
    Object.assign(
      {
        d: "M-56,-96 L56,-96 L70,60 L52,20 L44,150 L24,60 L10,190 L-8,70 L-26,170 L-40,40 L-60,110 Z",
      },
      A,
      { fill: "#0b0810" },
    ),
    sp[4],
  );
  const neck = el("g", { transform: "translate(0,-96)" }, sp[4]);
  up(neck, 90, 10, 8);
  const head = el("g", { transform: "translate(0,-86)" }, neck);
  el(
    "path",
    Object.assign(
      { d: "M-58,-70 C-66,-170 50,-186 54,-84 C56,-30 30,34 -18,40 C-50,40 -54,-20 -58,-70 Z" },
      A,
    ),
    head,
  );
  const eyes = [
    [-36, -84, 9],
    [2, -90, 7],
  ].map(([x, y, r]) => {
    const e = el("g", { transform: `translate(${x},${y})` }, head);
    el("circle", { r, fill: "#fff6d8", filter: `url(#${FX}-glow)` }, e);
    return e;
  });
  const grin = el("path", { fill: "#fff6d8", stroke: "none" }, head);
  const armA = mkArm(sp[4]);
  const legA = mkLeg();
  armBHost.remove();
  const rot = (n, x, y, a) =>
    n.setAttribute("transform", `translate(${x},${y}) rotate(${a.toFixed(2)})`);
  function set(o) {
    const f = o.fold || 0;
    sp.forEach((g2, i) =>
      g2.setAttribute("transform", `rotate(${(-f * (i === 0 ? 14 : 24)).toFixed(2)})`),
    );
    neck.setAttribute("transform", `translate(0,-96) rotate(${(f * 70).toFixed(2)})`);
    const la = o.legA || [0, 0],
      lb = o.legB || [0, 0];
    rot(legA.hip, -8, HIP, la[0]);
    rot(legA.knee, 0, 300, la[1]);
    rot(legB.hip, 10, HIP, lb[0]);
    rot(legB.knee, 0, 300, lb[1]);
    const a = o.armA || [6, -8],
      b = o.armB || [-4, -6];
    const tot = f * 110;
    rot(armA.sh, -40, -90, a[0] + tot);
    rot(armA.elb, 0, 330, a[1]);
    rot(armB.sh, 36, -90, b[0] + tot);
    rot(armB.elb, 0, 330, b[1]);
    head.setAttribute("transform", `translate(0,-86) rotate(${(o.head || 0).toFixed(2)})`);
    const e = o.eye == null ? 1 : o.eye;
    eyes.forEach((n) => n.setAttribute("opacity", e.toFixed(3)));
    const gk = o.grin || 0;
    grin.setAttribute(
      "d",
      `M-50,-22 Q-20,${(-14 + gk * 40).toFixed(1)} 26,-30 Q-20,${(-14 + gk * 12).toFixed(1)} -50,-22 Z`,
    );
    grin.setAttribute("opacity", (gk * e).toFixed(3));
    root.setAttribute("transform", `translate(0,${HIP + (o.sink || 0)})`);
  }
  set({});
  return { T, set };
}
// its face, close: for the last second of the film
function drawScare(g) {
  const S = el("g", {}, g);
  el(
    "path",
    {
      d: "M-360,-80 C-380,-640 380,-640 360,-80 C350,360 170,640 0,660 C-170,640 -350,360 -360,-80 Z",
      fill: "#050308",
      stroke: "#4a3450",
      "stroke-width": 7,
    },
    S,
  );
  [-158, 158].forEach((x) => {
    el("circle", { cx: x, cy: -150, r: 104, fill: "#fff6d8", filter: `url(#${FX}-glowBig)` }, S);
    el("circle", { cx: x, cy: -150, r: 104, fill: "none", stroke: "#000", "stroke-width": 10 }, S);
    for (let i = 0; i < 7; i++) {
      const a = i * 0.9 + (x > 0 ? 0.4 : 0);
      el(
        "path",
        {
          d: `M${x + Math.cos(a) * 98},${-150 + Math.sin(a) * 98} Q${x + Math.cos(a + 0.3) * 60},${-150 + Math.sin(a + 0.3) * 60} ${x + Math.cos(a) * 34},${-150 + Math.sin(a) * 34}`,
          stroke: "#b0241a",
          "stroke-width": 3,
          fill: "none",
          opacity: 0.8,
        },
        S,
      );
    }
    el("circle", { cx: x * 0.95, cy: -144, r: 15, fill: "#000" }, S);
  });
  el(
    "path",
    {
      d: "M-250,170 C-130,120 130,120 250,170 C230,560 -230,560 -250,170 Z",
      fill: "#1c0306",
      stroke: "#000",
      "stroke-width": 8,
    },
    S,
  );
  const R = rng(3);
  for (let i = -6; i <= 6; i++) {
    const x = i * 36;
    const yt = 150 + i * i * 0.6;
    el(
      "path",
      {
        d: `M${x - 15},${yt} L${x},${yt + 110 + R() * 60} L${x + 15},${yt} Z`,
        fill: "#efe2c4",
        stroke: "#000",
        "stroke-width": 3,
      },
      S,
    );
    if (Math.abs(i) < 6) {
      const yb = 512 - i * i * 2.6;
      el(
        "path",
        {
          d: `M${x - 13},${yb} L${x + 4},${yb - 90 - R() * 50} L${x + 15},${yb} Z`,
          fill: "#efe2c4",
          stroke: "#000",
          "stroke-width": 3,
        },
        S,
      );
    }
  }
  return S;
}
// night ridgelines: jagged highland silhouettes
function drawRidge(g, y, color, seed, amp) {
  const R = rng(seed);
  let d = `M-500,2400 L-500,${y}`;
  for (let x = -500; x <= 1600; x += 90)
    d += ` L${x},${(y - R() * (amp || 120) - (R() > 0.8 ? 90 : 0)).toFixed(1)}`;
  d += " L1600,2400 Z";
  return el(
    "path",
    { d, fill: color, stroke: OUT, "stroke-width": 4, "stroke-linejoin": "round" },
    g,
  );
}
// a bare, twisted tree silhouette
function drawDeadTree(g, x, y, s, c) {
  const T = el("g", { transform: `translate(${x},${y}) scale(${s})` }, g);
  el(
    "path",
    {
      d: "M-22,0 C-16,-120 -30,-200 -10,-300 C-40,-360 -110,-390 -150,-470 C-90,-420 -50,-400 -8,-360 C-6,-440 -40,-520 -20,-610 C0,-540 14,-470 18,-380 C60,-430 120,-450 150,-530 C130,-440 80,-390 26,-320 C30,-220 16,-120 26,0 Z",
      fill: c || "#0c0a12",
      stroke: OUT,
      "stroke-width": 4,
      "stroke-linejoin": "round",
    },
    T,
  );
  return T;
}
// ears that make the horse a mule
function muleEars(horse) {
  const h = horse.G;
  return h;
}
// a point of `node` space in `world` space (world may carry the camera transform)
function worldPt(node, x, y, world) {
  const m = world.getCTM().inverse().multiply(node.getCTM());
  return [m.a * x + m.c * y + m.e, m.b * x + m.d * y + m.f];
}
// camera helper for a fixed svgOrigin of "540 960": frame world point (px,py) at screen centre with scale s
function camAt(px, py, s, cy) {
  return { scale: s, x: 540 - 540 - s * (px - 540), y: (cy || 960) - 960 - s * (py - 960) };
}
// stars
function drawStars(g, n, seed, h) {
  const R = rng(seed);
  const st = [];
  for (let i = 0; i < n; i++)
    st.push({
      e: el(
        "circle",
        {
          cx: (R() * 1500 - 200).toFixed(1),
          cy: (R() * (h || 900) - 200).toFixed(1),
          r: (1 + R() * 2).toFixed(1),
          fill: "#dfe6ff",
        },
        g,
      ),
      o: 0.25 + R() * 0.6,
      ph: R() * 6,
    });
  return (t, k = 1) =>
    st.forEach((s) =>
      s.e.setAttribute("opacity", (k * s.o * (0.75 + 0.25 * Math.sin(t * 1.7 + s.ph))).toFixed(3)),
    );
}
// the whole coffee-ceremony set, shared by the three scenes inside the hut
function hutSet(svg, A) {
  const L = {};
  ["hut", "ch", "fx", "dark", "top"].forEach((k) => (L[k] = el("g", {}, A)));
  const FLOOR = 1500;
  const hut = drawHutInside(L.hut, FLOOR);
  const stoolC = drawStool(L.ch, 250, FLOOR + 150);
  drawStool(L.ch, 818, FLOOR + 150);
  const jebFloor = drawJebena(el("g", { transform: `translate(346,${FLOOR + 250})` }, L.ch), 0.8);
  const crone = cast(L.ch, "crone", 420);
  const dawit = cast(L.ch, "dawitIn", 450);
  drawTray(L.ch, 510, FLOOR + 230, 330);
  const CX = [420, 480, 540, 600];
  const cups = CX.map((x, i) => {
    const G = el("g", { transform: `translate(${x},${FLOOR + 168})` }, L.ch);
    const c = drawCup(G, 1, i === 3 ? "#a01c14" : "#3a5a8a");
    c.G = G;
    c.x = x;
    return c;
  });
  const stream = el(
    "path",
    { fill: "none", stroke: "#1c0c06", "stroke-width": 5, "stroke-linecap": "round" },
    L.ch,
  );
  const fire = drawFire(el("g", { transform: `translate(628,${FLOOR + 40})` }, L.fx), 0.82);
  const pool = lightPool(svg, L.dark, 560, FLOOR - 40);
  // the pot in her hand
  const jh = el("g", {}, crone.hand);
  const jeb = drawJebena(el("g", { transform: "translate(62,76) scale(-1,1)" }, jh), 0.72);
  jeb.J.firstChild.remove();
  function seat() {
    crone.P.setAttribute("transform", `translate(250,${FLOOR + 240}) scale(-1,1)`);
    dawit.P.setAttribute("transform", `translate(800,${FLOOR + 262})`);
    sitPose(dawit);
  }
  // her pouring arm: reach 0..1 toward cup i, tilt 0..1. Draws the stream too.
  function pour(reach, tilt, i, world, held) {
    const sd = 30 + reach * (34 + i * 7),
      eb = -72 + reach * 50;
    poseArm(crone, sd, eb);
    upright(jh, sd, eb, -tilt * 46);
    jh.setAttribute("opacity", held ? 1 : 0);
    jebFloor.J.setAttribute("opacity", held ? 0 : 1);
    if (held && tilt > 0.8) {
      const [tx, ty] = worldPt(jeb.B, jeb.tip[0], jeb.tip[1], world);
      const cx = cups[i].x;
      stream.setAttribute(
        "d",
        `M${tx.toFixed(1)},${ty.toFixed(1)} Q${(tx + (cx - tx) * 0.8).toFixed(1)},${(ty + 6).toFixed(1)} ${cx},${FLOOR + 124}`,
      );
    } else stream.setAttribute("d", "");
  }
  return { L, FLOOR, hut, stoolC, crone, dawit, cups, fire, pool, seat, pour, jh };
}
