/* eslint-disable no-unused-vars -- a library inlined into each scene by build.py; its functions are used there, not here */
// Cartoon ink kit for "The Emperor's Train". scripts/build.py inlines this into each
// composition (scene files cannot import each other). Everything is a pure function of time.
const NS = "http://www.w3.org/2000/svg";
const PAL = {
  ink: "#131824",
  night: "#1b2334",
  dusk: "#2c3550",
  paper: "#eadfc6",
  white: "#f3ecda",
  sand: "#d8b87c",
  ochre: "#c8862a",
  gold: "#e0b04a",
  red: "#9a2a1c",
  blood: "#6e1a12",
  olive: "#56633a",
  khaki: "#a39162",
  ital: "#6e7b5c",
  italD: "#4d5842",
  skin: "#7b4a2d",
  skinD: "#5b351f",
  pale: "#d9a988",
  grey: "#6f7582",
  steel: "#3a4252",
};
// Cartoon ink: every solid-filled shape gets a drawn outline unless it opts out (stroke given, see-through, or filtered).
const INKED = { path: 1, rect: 1, ellipse: 1, circle: 1, polygon: 1 };
function el(tag, attrs, parent) {
  const e = document.createElementNS(NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  if (
    INKED[tag] &&
    typeof attrs.fill === "string" &&
    attrs.fill[0] === "#" &&
    !("stroke" in attrs) &&
    !("opacity" in attrs) &&
    !("filter" in attrs) &&
    !(tag === "circle" && attrs.r < 5)
  ) {
    e.setAttribute("stroke", "#131824");
    e.setAttribute("stroke-width", 6);
    e.setAttribute("stroke-linejoin", "round");
    e.setAttribute("paint-order", "stroke");
  }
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
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
// smoothstep keyframes: settle at every key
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
// spline keyframes: one continuous curve through the keys (for camera paths that never stop dead)
function spl(t, p) {
  const n = p.length;
  if (t <= p[0][0]) return p[0][1];
  if (t >= p[n - 1][0]) return p[n - 1][1];
  let i = 1;
  while (t > p[i][0]) i++;
  const [t0, v0] = p[i - 1],
    [t1, v1] = p[i];
  const sl = (j) => (p[j + 1][1] - p[j][1]) / (p[j + 1][0] - p[j][0]);
  // monotone tangents: a held value stays held, and a long move never overshoots its key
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
function stdDefs(svg) {
  const d = el("defs", {}, svg);
  d.innerHTML = `
    <filter id="${FX}-sh" x="-20%" y="-20%" width="140%" height="140%"><feTurbulence type="fractalNoise" baseFrequency="0.022" numOctaves="2" seed="7" result="n"/><feDisplacementMap in="SourceGraphic" in2="n" scale="5" xChannelSelector="R" yChannelSelector="G"/></filter>
    <filter id="${FX}-soft" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="22"/></filter>
    <filter id="${FX}-mist" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="40"/></filter>
    <filter id="${FX}-glow" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="9" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
  return d;
}
function grad(svg, id, stops, x2 = 0, y2 = 1) {
  const g = el("linearGradient", { id, x1: 0, y1: 0, x2, y2 }, svg.querySelector("defs"));
  stops.forEach(([o, c, a]) =>
    el("stop", { offset: o, "stop-color": c, "stop-opacity": a === undefined ? 1 : a }, g),
  );
  return `url(#${id})`;
}
function radial(svg, id, stops) {
  const g = el("radialGradient", { id }, svg.querySelector("defs"));
  stops.forEach(([o, c, a]) =>
    el("stop", { offset: o, "stop-color": c, "stop-opacity": a === undefined ? 1 : a }, g),
  );
  return `url(#${id})`;
}
// multiplane camera: layers = [[group, depth 0..1.4]]; cx,cy = where the camera looks, relative to frame centre
function camRig(layers) {
  return (cx, cy, z, rot = 0) =>
    layers.forEach(([g, d]) => {
      const k = 1 + (z - 1) * (0.3 + 0.7 * d);
      g.setAttribute(
        "transform",
        `translate(540,960) rotate(${(rot * d).toFixed(3)}) scale(${k.toFixed(4)}) translate(${(-540 - cx * d).toFixed(2)},${(-960 - cy * d).toFixed(2)})`,
      );
    });
}

// ---- a cut-paper person. Design height 400, feet at (0,0), facing +x. o: {skin, top, bottom, robe, cape, capeTrim,
// hat: pith|cap|fedora|mane|wrap|helmet, hatColor, hair, beard, sash, shoe, shadow:false}
function fig(parent, o = {}) {
  const P = el("g", {}, parent);
  const In = el("g", { filter: o.shadow === false ? "" : `url(#${FX}-sh)` }, P);
  if (o.shadow === false) In.removeAttribute("filter");
  const skin = o.skin || PAL.skin,
    top = o.top || PAL.khaki,
    bottom = o.bottom || top,
    shoe = o.shoe || "#1a1410";
  const limb = (g, x1, y1, x2, y2, w, c) =>
    el(
      "path",
      {
        d: `M${x1},${y1} L${x2},${y2}`,
        stroke: c,
        "stroke-width": w,
        "stroke-linecap": "round",
        fill: "none",
      },
      g,
    );
  const INK = PAL.ink;
  const mkLeg = (dark) => {
    const th = el("g", {}, In);
    limb(th, 0, -200, 0, -104, 43, INK);
    const sh = el("g", {}, th);
    limb(sh, 0, -100, 0, -14, 36, INK);
    el("path", { d: "M-15,-18 L16,-18 Q38,-10 38,3 L-15,3 Z", fill: shoe }, sh);
    limb(sh, 0, -100, 0, -14, 27, dark ? shade(o.boot || bottom) : o.boot || bottom);
    limb(th, 0, -200, 0, -104, 34, dark ? shade(bottom) : bottom);
    return { th, sh };
  };
  const mkArm = (g, dark) => {
    const up = el("g", {}, g);
    limb(up, 0, -326, 0, -268, 35, INK);
    const fo = el("g", {}, up);
    limb(fo, 0, -264, 0, -210, 30, INK);
    limb(fo, 0, -264, 0, -210, 21, dark ? shade(o.sleeve || top) : o.sleeve || top);
    const hand = el("g", { transform: "translate(0,-204)" }, fo);
    el("circle", { r: 13, fill: dark ? shade(skin) : skin }, hand);
    limb(up, 0, -326, 0, -268, 26, dark ? shade(o.sleeve || top) : o.sleeve || top);
    return { up, fo, hand };
  };
  const legB = mkLeg(true);
  const legF = mkLeg(false);
  const body = el("g", {}, In);
  const armB = mkArm(body, true);
  let capeEl = null;
  if (o.cape) {
    capeEl = el("path", { fill: o.cape }, body);
    if (o.capeTrim)
      el(
        "path",
        { d: "M-40,-334 L-66,-74", stroke: o.capeTrim, "stroke-width": 5, fill: "none" },
        body,
      );
  }
  const robe = o.robe;
  const torso = el(
    "path",
    {
      d: robe
        ? "M-31,-334 Q0,-346 31,-334 L44,-52 Q0,-40 -44,-52 Z"
        : "M-31,-334 Q0,-346 31,-334 L27,-192 Q0,-184 -27,-192 Z",
      fill: robe || top,
    },
    body,
  );
  el(
    "path",
    {
      d: robe
        ? "M-31,-334 Q-16,-340 -6,-340 L-10,-46 Q-30,-46 -44,-52 Z"
        : "M-31,-334 Q-16,-340 -6,-340 L-8,-188 Q-18,-188 -27,-192 Z",
      fill: "#000",
      opacity: 0.16,
    },
    body,
  );
  if (o.sash)
    el(
      "path",
      {
        d: robe
          ? "M-30,-330 L34,-214 L38,-150 L-33,-300 Z"
          : "M-30,-330 L28,-236 L28,-206 L-31,-302 Z",
        fill: o.sash,
      },
      body,
    );
  if (o.belt) el("path", { d: "M-28,-214 L28,-214 L28,-198 L-28,-198 Z", fill: o.belt }, body);
  if (o.buttons)
    [-310, -282, -254, -226].forEach((y) =>
      el("circle", { cx: 8, cy: y, r: 3.4, fill: o.buttons }, body),
    );
  if (robe && o.hem)
    el("path", { d: "M-44,-70 L44,-70 L44,-52 Q0,-40 -44,-52 Z", fill: o.hem }, body);
  // head
  const headJ = el("g", {}, body);
  // a cartoon head: a third larger than life, with a big eye that blinks
  const head = el("g", { transform: "translate(2,-340) scale(1.32) translate(-2,340)" }, headJ);
  el("path", { d: "M-9,-354 L11,-354 L11,-330 L-9,-330 Z", fill: shade(skin) }, head);
  const NOSE = "M24,-388 Q42,-376 38,-368 Q32,-362 24,-366 Z";
  el("path", { d: NOSE, fill: skin }, head);
  el("ellipse", { cx: -14, cy: -374, rx: 7, ry: 10, fill: shade(skin, 0.86) }, head);
  el("ellipse", { cx: 5, cy: -376, rx: 24, ry: 28, fill: skin }, head);
  el("path", { d: NOSE, fill: skin, stroke: "none" }, head);
  el(
    "path",
    {
      d: "M-19,-376 A24,28 0 0 0 5,-348 L5,-404 A24,28 0 0 0 -19,-376 Z",
      fill: "#000",
      opacity: 0.14,
    },
    head,
  );
  if (o.hair !== false)
    el(
      "path",
      {
        d:
          o.hairD ||
          "M-20,-380 Q-24,-412 6,-408 Q30,-406 30,-388 Q14,-398 -2,-392 Q-12,-388 -14,-372 Z",
        fill: o.hair || "#15100c",
      },
      head,
    );
  if (o.beard)
    el(
      "path",
      { d: "M-6,-366 Q4,-360 28,-364 Q34,-350 24,-342 Q10,-334 -2,-346 Z", fill: o.beard },
      head,
    );
  if (o.tache)
    el("path", { d: "M18,-364 Q28,-368 36,-360 Q28,-358 18,-360 Z", fill: o.tache }, head);
  const eye = el("g", {}, head);
  el(
    "ellipse",
    { cx: 17, cy: -380, rx: 7.5, ry: 8.5, fill: "#f6f1e4", stroke: INK, "stroke-width": 2.2 },
    eye,
  );
  el("circle", { cx: 20, cy: -379, r: 3.6, fill: "#120c08", stroke: "none" }, eye);
  el(
    "path",
    {
      d: o.browD || "M7,-393 Q17,-398 28,-391",
      stroke: "#120c08",
      "stroke-width": 3.4,
      "stroke-linecap": "round",
      fill: "none",
    },
    head,
  );
  if (!o.beard)
    el(
      "path",
      {
        d: "M17,-357 Q24,-354 30,-358",
        stroke: "#120c08",
        "stroke-width": 2.6,
        "stroke-linecap": "round",
        fill: "none",
      },
      head,
    );
  const blink = (t, ph = 0) => {
    const u = (((t + ph * 1.7) % 3.7) + 3.7) % 3.7;
    const k = u < 0.16 ? 0.12 + 0.88 * Math.abs(u / 0.08 - 1) : 1;
    eye.setAttribute(
      "transform",
      `translate(0,${(-380 * (1 - k)).toFixed(2)}) scale(1,${k.toFixed(3)})`,
    );
  };
  const hc = o.hatColor || PAL.khaki;
  if (o.hat === "pith") {
    el("path", { d: "M-24,-388 Q-22,-424 6,-424 Q34,-424 34,-390 Z", fill: hc }, head);
    el(
      "path",
      { d: "M-38,-384 Q4,-398 50,-380 L48,-374 Q4,-388 -36,-378 Z", fill: shade(hc) },
      head,
    );
  } else if (o.hat === "cap") {
    el("path", { d: "M-22,-392 Q-22,-418 6,-418 Q30,-418 31,-394 Z", fill: hc }, head);
    el("path", { d: "M-22,-396 L31,-396 L31,-388 L-22,-388 Z", fill: o.band || PAL.red }, head);
    el("path", { d: "M26,-392 L50,-384 L28,-384 Z", fill: "#15100c" }, head);
  } else if (o.hat === "fedora") {
    el("path", { d: "M-20,-394 Q-20,-424 6,-420 Q30,-424 30,-394 Z", fill: hc }, head);
    el(
      "path",
      { d: "M-36,-392 Q4,-402 46,-390 L44,-384 Q4,-394 -34,-386 Z", fill: shade(hc) },
      head,
    );
  } else if (o.hat === "helmet") {
    el(
      "path",
      {
        d: "M-26,-382 Q-26,-422 6,-422 Q36,-422 36,-382 Q20,-388 4,-388 Q-12,-388 -26,-382 Z",
        fill: hc,
      },
      head,
    );
  } else if (o.hat === "mane") {
    // the lion's-mane headdress of a war leader
    let d = "M-26,-374 ";
    for (let i = 0; i <= 10; i++) {
      const a = Math.PI * (1.05 - i * 0.11),
        r1 = 52,
        r0 = 34;
      d += `L${(5 + Math.cos(a) * r1).toFixed(1)},${(-380 - Math.sin(a) * r1).toFixed(1)} L${(5 + Math.cos(a - 0.055 * Math.PI) * r0).toFixed(1)},${(-380 - Math.sin(a - 0.055 * Math.PI) * r0).toFixed(1)} `;
    }
    el("path", { d: d + "Z", fill: hc }, head).parentNode.insertBefore(
      head.lastChild,
      head.firstChild,
    );
    el(
      "path",
      { d: "M-20,-392 Q4,-404 31,-392 L31,-384 Q4,-396 -20,-384 Z", fill: PAL.gold },
      head,
    );
  } else if (o.hat === "wrap") {
    el(
      "path",
      { d: "M-22,-386 Q-24,-416 6,-414 Q32,-414 31,-390 Q4,-400 -22,-386 Z", fill: hc },
      head,
    );
  }
  const armF = mkArm(body, false);
  const f = { P, In, body, head, legF, legB, armF, armB, torso, blink, H: 430 };
  const sway = (k) => {
    if (capeEl)
      capeEl.setAttribute(
        "d",
        `M-38,-338 Q-52,-220 ${(-74 - k * 26).toFixed(1)},-66 Q${(-10 - k * 14).toFixed(1)},-52 ${(40 - k * 10).toFixed(1)},-70 L34,-338 Z`,
      );
  };
  sway(0);
  f.sway = sway;
  // angles in degrees; 0 hangs straight down, positive swings forward (the way the figure faces)
  f.pose = (p) => {
    const L = (leg, a) => {
      leg.th.setAttribute("transform", `rotate(${(-a[0]).toFixed(2)},0,-200)`);
      leg.sh.setAttribute("transform", `rotate(${a[1].toFixed(2)},0,-102)`);
    };
    const A = (arm, a) => {
      arm.up.setAttribute("transform", `rotate(${(-a[0]).toFixed(2)},0,-326)`);
      arm.fo.setAttribute("transform", `rotate(${(-a[1]).toFixed(2)},0,-266)`);
    };
    if (p.legF) L(legF, p.legF);
    if (p.legB) L(legB, p.legB);
    if (p.armF) A(armF, p.armF);
    if (p.armB) A(armB, p.armB);
    if (p.head !== undefined)
      headJ.setAttribute("transform", `rotate(${p.head.toFixed(2)},2,-346)`);
    if (p.lean !== undefined) body.setAttribute("transform", `rotate(${p.lean.toFixed(2)},0,-200)`);
    if (p.sway !== undefined) sway(p.sway);
    return f;
  };
  f.at = (x, y, s = 1, flip = false, rot = 0, bob = 0) => {
    P.setAttribute(
      "transform",
      `translate(${x.toFixed(1)},${(y - bob).toFixed(1)}) rotate(${rot.toFixed(2)}) scale(${(flip ? -s : s).toFixed(4)},${s.toFixed(4)})`,
    );
    return f;
  };
  // k: 0 standing .. 1 full stride. Returns the vertical bob to feed into at().
  f.walk = (t, k = 1, speed = 6, armK = 1) => {
    const p = t * speed,
      s = Math.sin(p),
      c = Math.cos(p);
    f.pose({
      legF: [26 * k * s, 34 * k * Math.max(0, -c)],
      legB: [-26 * k * s, 34 * k * Math.max(0, c)],
      armF: [-22 * k * s * armK, 14 * k + 8 * k * Math.max(0, -s)],
      armB: [22 * k * s * armK, 14 * k + 8 * k * Math.max(0, s)],
      lean: 3 * k,
      sway: k * (0.6 + 0.3 * Math.sin(p * 0.5)),
    });
    blink(t);
    return Math.abs(c) * 7 * k;
  };
  f.stand = (t = 0, ph = 0) => {
    blink(t, ph);
    return f.pose({
      legF: [3, 0],
      legB: [-3, 0],
      armF: [4, 8],
      armB: [-4, 6],
      head: Math.sin(t * 0.7 + ph) * 1.5,
      lean: Math.sin(t * 0.9 + ph) * 0.6,
      sway: 0.1 + 0.08 * Math.sin(t * 1.1 + ph),
    });
  };
  f.sit = () => f.pose({ legF: [84, 84], legB: [78, 80], lean: 2 });
  f.stand();
  return f;
}
function shade(c, k = 0.72) {
  const n = parseInt(c.slice(1), 16);
  const r = Math.round(((n >> 16) & 255) * k),
    g = Math.round(((n >> 8) & 255) * k),
    b = Math.round((n & 255) * k);
  return "#" + ((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1);
}
// the cast, as costumes
const CAST = {
  emperor: {
    top: "#b6a274",
    bottom: "#b6a274",
    boot: "#2a1c12",
    cape: "#11141c",
    capeTrim: PAL.gold,
    beard: "#15100c",
    tache: "#15100c",
    belt: "#3a2616",
    buttons: PAL.gold,
  },
  emperorPith: {
    top: "#b6a274",
    bottom: "#b6a274",
    boot: "#2a1c12",
    cape: "#11141c",
    capeTrim: PAL.gold,
    beard: "#15100c",
    tache: "#15100c",
    belt: "#3a2616",
    buttons: PAL.gold,
    hat: "pith",
    hatColor: "#d9cba6",
  },
  emperorCoat: {
    robe: "#161a24",
    top: "#161a24",
    bottom: "#23262e",
    beard: "#15100c",
    tache: "#15100c",
    hat: "fedora",
    hatColor: "#23262e",
    hem: "#0e1118",
  },
  ras: {
    robe: PAL.white,
    top: PAL.white,
    bottom: PAL.white,
    cape: "#1a1418",
    capeTrim: PAL.gold,
    beard: "#d8d2c6",
    hat: "mane",
    hatColor: "#b9772c",
    sash: PAL.red,
    hem: "#d9cfb8",
  },
  rasYoung: {
    robe: PAL.white,
    top: PAL.white,
    bottom: PAL.white,
    cape: "#2a1a14",
    capeTrim: PAL.gold,
    beard: "#15100c",
    hat: "mane",
    hatColor: "#a6641f",
    sash: PAL.olive,
    hem: "#d9cfb8",
  },
  warrior: {
    robe: PAL.white,
    top: PAL.white,
    bottom: PAL.white,
    sash: "#d9cfb8",
    hem: "#cfc4aa",
    hairD: "M-22,-374 Q-30,-420 6,-416 Q36,-414 31,-386 Q14,-400 -4,-392 Q-14,-388 -14,-370 Z",
  },
  patriot: {
    robe: "#cfc4aa",
    top: "#cfc4aa",
    bottom: "#b9ad90",
    sash: PAL.olive,
    hem: "#a89c80",
    beard: "#15100c",
    hairD: "M-26,-372 Q-36,-426 6,-422 Q42,-420 33,-384 Q14,-400 -4,-392 Q-14,-388 -14,-368 Z",
  },
  takkala: {
    robe: PAL.white,
    top: PAL.white,
    bottom: PAL.white,
    cape: "#3a2a22",
    beard: "#15100c",
    tache: "#15100c",
    hem: "#d9cfb8",
    sash: "#d9cfb8",
  },
  takkalaOld: {
    robe: "#2b2e38",
    top: "#2b2e38",
    bottom: "#23262e",
    beard: "#d8d2c6",
    tache: "#d8d2c6",
    hair: "#bdb7aa",
    hem: "#1c1f27",
  },
  official: {
    robe: PAL.white,
    top: PAL.white,
    bottom: PAL.white,
    cape: "#22262f",
    beard: "#3a3028",
    hem: "#d9cfb8",
  },
  italian: {
    skin: PAL.pale,
    top: PAL.ital,
    bottom: PAL.ital,
    boot: "#2a2018",
    hat: "pith",
    hatColor: "#8b9474",
    belt: "#3a2a1c",
  },
  italianOfficer: {
    skin: PAL.pale,
    top: PAL.italD,
    bottom: PAL.italD,
    boot: "#1c1410",
    hat: "cap",
    hatColor: PAL.italD,
    band: "#15100c",
    belt: "#3a2a1c",
    buttons: PAL.gold,
    tache: "#2a2018",
  },
  duce: {
    skin: PAL.pale,
    top: "#14161c",
    bottom: "#14161c",
    boot: "#0c0c10",
    hat: "cap",
    hatColor: "#14161c",
    band: PAL.red,
    belt: "#3a2a1c",
    buttons: PAL.gold,
    hair: false,
  },
  diplomat: {
    skin: PAL.pale,
    top: "#23262e",
    bottom: "#2e323c",
    hat: "fedora",
    hatColor: "#2e323c",
    tache: "#3a3028",
  },
  diplomat2: {
    skin: "#e0b596",
    top: "#3a3f4a",
    bottom: "#23262e",
    hair: "#b9b2a4",
    tache: "#b9b2a4",
  },
  british: {
    skin: PAL.pale,
    top: "#a8996a",
    bottom: "#a8996a",
    boot: "#3a2616",
    hat: "cap",
    hatColor: "#a8996a",
    band: "#7a2a1c",
    belt: "#5a3a20",
    buttons: PAL.gold,
    tache: "#6a4a2a",
  },
  askari: {
    top: PAL.ital,
    bottom: PAL.ital,
    boot: "#2a2018",
    hat: "wrap",
    hatColor: PAL.red,
    belt: "#3a2a1c",
  },
};
function cast(parent, who, extra) {
  return fig(parent, Object.assign({}, CAST[who], extra || {}));
}
// a rifle or spear held in a figure's hand (the hand group moves with the forearm)
function rifle(hand, len = 150, c = "#2a1c12") {
  const g = el("g", {}, hand);
  el(
    "path",
    { d: `M-40,6 L${len - 40},-6`, stroke: c, "stroke-width": 8, "stroke-linecap": "round" },
    g,
  );
  el(
    "path",
    {
      d: `M${len - 60},-4 L${len - 6},-9`,
      stroke: "#3a4252",
      "stroke-width": 4,
      "stroke-linecap": "round",
    },
    g,
  );
  return g;
}

// ---- a crowd of small paper figures. box: [x0, x1, y, dy]. opts: {h, colors, heads, pole (spear/rifle length), hat, flip}
function mob(g, n, seed, box, opts = {}) {
  const R = rng(seed),
    h = opts.h || 150,
    list = [];
  const cols = opts.colors || [PAL.white, "#d9cfb8", "#c9bea4"],
    skins = opts.heads || [PAL.skin, PAL.skinD];
  for (let i = 0; i < n; i++) {
    const s = (h / 150) * (0.9 + R() * 0.2),
      y = box[2] + R() * box[3];
    list.push({
      x: box[0] + ((i + R() * 0.8) / n) * (box[1] - box[0]),
      y,
      s,
      ph: R() * 6.28,
      c: cols[Math.floor(R() * cols.length)],
      k: skins[Math.floor(R() * skins.length)],
      pole: opts.pole ? opts.pole * (0.85 + R() * 0.3) : 0,
      pa: -8 + R() * 16,
    });
  }
  list.sort((a, b) => a.y - b.y);
  list.forEach((m) => {
    m.G = el("g", {}, g);
    m.ol = el("path", { stroke: PAL.ink, "stroke-width": 17, "stroke-linecap": "round" }, m.G);
    m.lb = el(
      "path",
      { stroke: shade(m.c, 0.6), "stroke-width": 11, "stroke-linecap": "round" },
      m.G,
    );
    m.lf = el(
      "path",
      { stroke: shade(m.c, 0.75), "stroke-width": 11, "stroke-linecap": "round" },
      m.G,
    );
    if (m.pole)
      el(
        "path",
        {
          d: `M10,-70 L${(10 + Math.sin((m.pa * Math.PI) / 180) * m.pole).toFixed(1)},${(-70 - m.pole).toFixed(1)}`,
          stroke: opts.poleColor || "#2a1c12",
          "stroke-width": 4.5,
          "stroke-linecap": "round",
        },
        m.G,
      );
    el("path", { d: "M-17,-122 Q0,-130 17,-122 L21,-48 Q0,-42 -21,-48 Z", fill: m.c }, m.G);
    el(
      "path",
      { d: "M-17,-122 Q-8,-126 -3,-126 L-5,-45 Q-14,-45 -21,-48 Z", fill: "#000", opacity: 0.16 },
      m.G,
    );
    el("circle", { cx: 2, cy: -136, r: 12.5, fill: m.k }, m.G);
    if (opts.hat)
      el("path", { d: "M-14,-140 Q2,-162 18,-140 L24,-136 L-18,-136 Z", fill: opts.hat }, m.G);
    else
      el(
        "path",
        { d: "M-11,-140 Q-12,-152 3,-150 Q16,-150 15,-140 Q4,-146 -11,-140 Z", fill: "#15100c" },
        m.G,
      );
  });
  // walk: stride 0..1; dx: horizontal offset; fall: 0..1 tips figures over (for a rout)
  return (t, walk = 0, dx = 0, speed = 7, fall = 0) =>
    list.forEach((m) => {
      const p = t * speed + m.ph,
        a = Math.sin(p) * 16 * walk;
      m.lf.setAttribute("d", `M-7,-48 L${(-7 + a).toFixed(1)},0`);
      m.lb.setAttribute("d", `M7,-48 L${(7 - a).toFixed(1)},0`);
      m.ol.setAttribute("d", `M-7,-48 L${(-7 + a).toFixed(1)},0 M7,-48 L${(7 - a).toFixed(1)},0`);
      const f = typeof fall === "function" ? fall(m) : fall;
      m.G.setAttribute(
        "transform",
        `translate(${(m.x + dx).toFixed(1)},${(m.y - Math.abs(Math.cos(p)) * 4 * walk).toFixed(1)}) rotate(${(f * 82 * (opts.flip ? 1 : -1)).toFixed(1)}) scale(${opts.flip ? -m.s : m.s},${m.s})`,
      );
    });
}

// ---- landscape
function ridge(g, baseY, seed, color, amp = 160, step = 150, x0 = -700, x1 = 1800) {
  const R = rng(seed);
  let d = `M${x0},${baseY + 1200} L${x0},${baseY}`;
  let x = x0,
    y = baseY - R() * amp;
  while (x < x1) {
    const nx = x + step * (0.6 + R() * 0.8),
      ny = baseY - R() * amp;
    d += ` Q${(x + (nx - x) * 0.5 + (R() - 0.5) * 30).toFixed(0)},${(Math.min(y, ny) - R() * amp * 0.35).toFixed(0)} ${nx.toFixed(0)},${ny.toFixed(0)}`;
    x = nx;
    y = ny;
  }
  return el("path", { d: d + ` L${x1},${baseY + 1200} Z`, fill: color }, g);
}
// a flat-topped amba (table mountain)
function amba(g, x, y, w, h, color, light) {
  const G = el("g", {}, g);
  el(
    "path",
    {
      d: `M${x - w * 0.95},${y} L${x - w * 0.52},${y - h * 0.78} L${x - w * 0.46},${y - h} L${x + w * 0.42},${y - h * 1.02} L${x + w * 0.5},${y - h * 0.8} L${x + w * 0.98},${y} Z`,
      fill: color,
    },
    G,
  );
  el(
    "path",
    {
      d: `M${x - w * 0.46},${y - h} L${x + w * 0.42},${y - h * 1.02} L${x + w * 0.5},${y - h * 0.8} L${x + w * 0.1},${y - h * 0.74} L${x - w * 0.52},${y - h * 0.78} Z`,
      fill: light || shade(color, 1.25),
    },
    G,
  );
  el(
    "path",
    {
      d: `M${x + w * 0.1},${y - h * 0.74} L${x + w * 0.5},${y - h * 0.8} L${x + w * 0.98},${y} L${x + w * 0.3},${y} Z`,
      fill: "#000",
      opacity: 0.2,
    },
    G,
  );
  return G;
}
function acacia(g, x, y, s, color = "#1a2a22") {
  const G = el("g", { transform: `translate(${x},${y}) scale(${s})` }, g);
  el(
    "path",
    {
      d: "M-6,0 Q-2,-70 -30,-120 M0,-60 Q10,-100 44,-128",
      stroke: color,
      "stroke-width": 9,
      fill: "none",
      "stroke-linecap": "round",
    },
    G,
  );
  el(
    "path",
    {
      d: "M-120,-118 Q-60,-160 10,-150 Q80,-166 130,-126 Q60,-112 0,-116 Q-60,-106 -120,-118 Z",
      fill: color,
    },
    G,
  );
  return G;
}
function stars(g, n, seed, box) {
  const R = rng(seed);
  for (let i = 0; i < n; i++)
    el(
      "circle",
      {
        cx: (box[0] + R() * box[2]).toFixed(0),
        cy: (box[1] + R() * box[3]).toFixed(0),
        r: (0.8 + R() * 2).toFixed(1),
        fill: "#f3ecda",
        opacity: (0.3 + R() * 0.6).toFixed(2),
      },
      g,
    );
}
// soft drifting clouds (smoke, dust, gas, mist). returns fn(t, k)
function clouds(g, n, seed, box, color, op, opts = {}) {
  const R = rng(seed),
    list = [];
  for (let i = 0; i < n; i++) {
    const e = el(
      "ellipse",
      {
        rx: (opts.rx || 160) * (0.6 + R() * 0.9),
        ry: (opts.ry || 70) * (0.6 + R() * 0.9),
        fill: color,
        filter: `url(#${FX}-${opts.sharp ? "soft" : "mist"})`,
      },
      g,
    );
    list.push({
      e,
      x: box[0] + R() * box[2],
      y: box[1] + R() * box[3],
      vx: (opts.vx || 14) * (0.5 + R()),
      vy: (opts.vy || 0) * (0.5 + R()),
      ph: R() * 6.28,
      o: op * (0.55 + R() * 0.45),
    });
  }
  return (t, k = 1) =>
    list.forEach((p) => {
      const x = box[0] + ((((p.x - box[0] + p.vx * t) % box[2]) + box[2]) % box[2]);
      const y = box[1] + ((((p.y - box[1] + p.vy * t) % box[3]) + box[3]) % box[3]);
      p.e.setAttribute("cx", x.toFixed(1));
      p.e.setAttribute("cy", (y + Math.sin(t * 0.5 + p.ph) * 12).toFixed(1));
      p.e.setAttribute("opacity", (p.o * k).toFixed(3));
    });
}
// a paper flame. returns fn(t, k)
function flame(g, s, cols = ["#b1321c", "#e8872c", "#f6d27a"]) {
  const F = el("g", { transform: `scale(${s})` }, g);
  el(
    "ellipse",
    {
      cx: 0,
      cy: -60,
      rx: 190,
      ry: 170,
      fill: "#f08a2c",
      opacity: 0.28,
      filter: `url(#${FX}-mist)`,
    },
    F,
  );
  const fl = cols.map((c, i) => ({
    p: el("path", { fill: c, stroke: "none" }, F),
    k: [1, 0.7, 0.4][i],
    ph: i * 1.7,
  }));
  return (t, k = 1) =>
    fl.forEach((f) => {
      const h =
        210 * f.k * k * (1 + 0.1 * Math.sin(t * 5 + f.ph) + 0.06 * Math.sin(t * 8.3 + f.ph * 2));
      const w = 74 * f.k * (0.5 + 0.5 * Math.min(1, k));
      const a = Math.sin(t * 3.1 + f.ph) * 18 * f.k,
        b = Math.sin(t * 4.3 + f.ph + 1) * 28 * f.k;
      f.p.setAttribute(
        "d",
        `M${-w},0 C${-w * 1.2},${(-h * 0.4).toFixed(1)} ${(-w * 0.3 + a).toFixed(1)},${(-h * 0.62).toFixed(1)} ${b.toFixed(1)},${(-h).toFixed(1)} C${(w * 0.5 + a).toFixed(1)},${(-h * 0.56).toFixed(1)} ${w * 1.2},${(-h * 0.36).toFixed(1)} ${w},0 Q0,16 ${-w},0 Z`,
      );
    });
}
// rising smoke column made of soft puffs. returns fn(t, k)
function smoke(g, x, y, n, seed, color = "#2a2c34", opts = {}) {
  const R = rng(seed),
    list = [];
  for (let i = 0; i < n; i++)
    list.push({
      e: el("circle", { fill: color, filter: `url(#${FX}-soft)` }, g),
      ph: i / n,
      dx: (R() - 0.5) * 2,
      r: 0.7 + R() * 0.6,
    });
  const H = opts.h || 620,
    lean = opts.lean || 120,
    sp = opts.speed || 0.16,
    r0 = opts.r || 46;
  return (t, k = 1) =>
    list.forEach((p) => {
      const u = (((t * sp + p.ph) % 1) + 1) % 1;
      p.e.setAttribute(
        "cx",
        (x + lean * u * u + p.dx * 60 * u + Math.sin(t * 0.8 + p.ph * 20) * 14 * u).toFixed(1),
      );
      p.e.setAttribute("cy", (y - H * u).toFixed(1));
      p.e.setAttribute("r", (r0 * p.r * (0.5 + 1.9 * u)).toFixed(1));
      p.e.setAttribute(
        "opacity",
        (Math.sin(Math.PI * Math.min(1, u * 1.05)) * 0.75 * k).toFixed(3),
      );
    });
}

// ---- machines
// a steam train facing +x. returns {G, roll(dist), len, chimney:[x,y]}
function drawTrain(g, cars = 3, o = {}) {
  const G = el("g", {}, g),
    body = o.body || "#14171f",
    trim = o.trim || PAL.red,
    lit = o.lit || "#f4cf7a";
  const wheels = [];
  const wheel = (x, r) => {
    const w = el("g", { transform: `translate(${x},${-r})` }, G);
    el("circle", { r, fill: "#0c0e13" }, w);
    el("circle", { r: r - 7, fill: "none", stroke: trim, "stroke-width": 4 }, w);
    const sp = el("g", {}, w);
    for (let i = 0; i < 4; i++)
      el(
        "path",
        {
          d: `M${-r + 8},0 L${r - 8},0`,
          transform: `rotate(${i * 45})`,
          stroke: "#3a4252",
          "stroke-width": 4,
        },
        sp,
      );
    el("circle", { r: 8, fill: trim }, w);
    wheels.push({ sp, r, x });
    return w;
  };
  let x = 0;
  for (let c = cars - 1; c >= 0; c--) {
    const cx = x;
    el(
      "path",
      {
        d: `M${cx},-60 L${cx},-220 Q${cx},-240 ${cx + 20},-240 L${cx + 400},-240 Q${cx + 420},-240 ${cx + 420},-220 L${cx + 420},-60 Z`,
        fill: c === 1 && o.royal ? o.royal : "#2a1c16",
      },
      G,
    );
    el(
      "path",
      { d: `M${cx - 6},-246 L${cx + 426},-246 L${cx + 420},-232 L${cx},-232 Z`, fill: "#0e1016" },
      G,
    );
    el(
      "path",
      {
        d: `M${cx},-120 L${cx + 420},-120 L${cx + 420},-108 L${cx},-108 Z`,
        fill: PAL.gold,
        opacity: 0.8,
      },
      G,
    );
    for (let i = 0; i < 5; i++)
      el(
        "path",
        { d: `M${cx + 28 + i * 76},-206 h56 v62 h-56 Z`, fill: lit, opacity: o.dark ? 0.25 : 0.95 },
        G,
      );
    el(
      "path",
      { d: `M${cx + 420},-80 L${cx + 440},-80`, stroke: "#0c0e13", "stroke-width": 10 },
      G,
    );
    wheel(cx + 80, 34);
    wheel(cx + 340, 34);
    x += 440;
  }
  // tender + engine
  const ex = x;
  el("path", { d: `M${ex},-60 L${ex},-200 L${ex + 190},-200 L${ex + 190},-60 Z`, fill: body }, G);
  el("path", { d: `M${ex + 12},-200 Q${ex + 95},-232 ${ex + 178},-200 Z`, fill: "#0a0b0f" }, G);
  wheel(ex + 50, 32);
  wheel(ex + 140, 32);
  const lx = ex + 206;
  el("path", { d: `M${lx},-60 L${lx},-270 L${lx + 150},-270 L${lx + 150},-60 Z`, fill: body }, G);
  el(
    "path",
    {
      d: `M${lx - 10},-282 L${lx + 164},-282 L${lx + 156},-266 L${lx - 4},-266 Z`,
      fill: "#0a0b0f",
    },
    G,
  );
  el("path", { d: `M${lx + 30},-246 h80 v70 h-80 Z`, fill: lit, opacity: 0.9 }, G);
  el(
    "path",
    {
      d: `M${lx + 150},-70 L${lx + 150},-210 Q${lx + 150},-226 ${lx + 170},-226 L${lx + 470},-226 Q${lx + 500},-226 ${lx + 500},-196 L${lx + 500},-70 Z`,
      fill: body,
    },
    G,
  );
  el(
    "path",
    { d: `M${lx + 150},-150 L${lx + 500},-150 L${lx + 500},-138 L${lx + 150},-138 Z`, fill: trim },
    G,
  );
  el(
    "path",
    { d: `M${lx + 400},-226 L${lx + 394},-300 L${lx + 446},-300 L${lx + 440},-226 Z`, fill: body },
    G,
  );
  el(
    "path",
    { d: `M${lx + 386},-312 L${lx + 454},-312 L${lx + 448},-296 L${lx + 392},-296 Z`, fill: trim },
    G,
  );
  el("path", { d: `M${lx + 250},-226 Q${lx + 280},-262 ${lx + 310},-226 Z`, fill: PAL.gold }, G);
  el("path", { d: `M${lx + 500},-70 L${lx + 560},-20 L${lx + 500},-20 Z`, fill: "#0a0b0f" }, G);
  el("circle", { cx: lx + 500, cy: -186, r: 18, fill: lit, filter: `url(#${FX}-glow)` }, G);
  wheel(lx + 60, 46);
  const w1 = wheel(lx + 210, 52),
    w2 = wheel(lx + 330, 52);
  wheel(lx + 446, 34);
  const rod = el("path", { stroke: "#8a909c", "stroke-width": 9, "stroke-linecap": "round" }, G);
  el("path", { d: `M${-40},-58 L${lx + 520},-58`, stroke: "#0a0b0f", "stroke-width": 8 }, G);
  return {
    G,
    len: lx + 560,
    chimney: [lx + 420, -312],
    door: [440 + 60, -60],
    roll: (dist) => {
      wheels.forEach((w) =>
        w.sp.setAttribute("transform", `rotate(${(((dist / w.r) * 180) / Math.PI).toFixed(1)})`),
      );
      const a = dist / 52;
      rod.setAttribute(
        "d",
        `M${(lx + 210 + Math.cos(a) * 30).toFixed(1)},${(-52 + Math.sin(a) * 30).toFixed(1)} L${(lx + 330 + Math.cos(a) * 30).toFixed(1)},${(-52 + Math.sin(a) * 30).toFixed(1)}`,
      );
    },
  };
}
function drawRails(g, y, x0 = -900, x1 = 2400) {
  for (let x = x0; x < x1; x += 46)
    el("path", { d: `M${x},${y + 2} h26 v12 h-26 Z`, fill: "#2a1c16" }, g);
  el("path", { d: `M${x0},${y} L${x1},${y}`, stroke: "#8a909c", "stroke-width": 5 }, g);
}
// a three-engined bomber seen from below and ahead. returns {G, spin(t)}
function drawPlane(g, s = 1, color = "#0f1218") {
  const G = el("g", {}, g),
    I = el("g", { transform: `scale(${s})` }, G);
  el("path", { d: "M-210,-6 Q0,-22 210,-6 L210,8 Q0,2 -210,8 Z", fill: color }, I);
  el(
    "path",
    { d: "M-16,-70 Q0,-84 16,-70 L12,70 L60,96 L60,106 L-60,106 L-60,96 L-12,70 Z", fill: color },
    I,
  );
  const props = [-100, 0, 100].map((x) => {
    el("ellipse", { cx: x, cy: x ? -14 : -78, rx: 12, ry: 18, fill: color }, I);
    return el(
      "ellipse",
      { cx: x, cy: x ? -32 : -96, rx: 34, ry: 5, fill: "#c9cdd6", opacity: 0.35 },
      I,
    );
  });
  return {
    G,
    spin: (t) =>
      props.forEach((p, i) =>
        p.setAttribute("rx", (22 + 12 * Math.abs(Math.sin(t * 40 + i))).toFixed(1)),
      ),
  };
}
function drawFlag(g, cols, w = 150, h = 96) {
  const G = el("g", {}, g);
  el(
    "path",
    { d: `M0,0 L0,${-h * 3.2}`, stroke: "#2a1c12", "stroke-width": 7, "stroke-linecap": "round" },
    G,
  );
  const strips = cols.map((c) => el("path", { fill: c }, G));
  return {
    G,
    wave: (t, vertical = false) =>
      strips.forEach((p, i) => {
        const n = cols.length,
          top = -h * 3.2;
        const pt = (u, v) => {
          const wv = Math.sin(t * 3.4 - u * 5) * 9 * u;
          return `${(u * w).toFixed(1)},${(top + v * h + wv).toFixed(1)}`;
        };
        const a = i / n,
          b = (i + 1) / n;
        if (vertical) p.setAttribute("d", `M${pt(a, 0)} L${pt(b, 0)} L${pt(b, 1)} L${pt(a, 1)} Z`);
        else
          p.setAttribute(
            "d",
            `M${pt(0, a)} L${pt(0.5, a)} L${pt(1, a)} L${pt(1, b)} L${pt(0.5, b)} L${pt(0, b)} Z`,
          );
      }),
  };
}
const ETH = ["#2f7a3c", "#e6c23c", "#b3261c"],
  ITA = ["#2f7a3c", "#efe9da", "#b3261c"];

// ---- text plates (kept clear of the caption band and the app's side rails)
function plate(g, text, x, y, o = {}) {
  const G = el("g", { opacity: 0 }, g),
    size = o.size || 34,
    w = o.w || text.length * size * 0.66 + 56;
  el("path", { d: `M0,0 h${w} v${size + 30} h${-w} Z`, fill: o.bg || PAL.ink, opacity: 0.92 }, G);
  el("path", { d: `M0,0 h8 v${size + 30} h-8 Z`, fill: o.bar || PAL.ochre }, G);
  el(
    "text",
    {
      x: 30,
      y: size + 9,
      "font-family": "'EB Garamond', serif",
      "font-weight": 700,
      "font-size": size,
      "letter-spacing": "0.14em",
      fill: o.fill || PAL.paper,
    },
    G,
  ).textContent = text;
  return (a, slide = 0) => {
    G.setAttribute("opacity", a.toFixed(3));
    G.setAttribute("transform", `translate(${(x - (1 - a) * 40 + slide).toFixed(1)},${y})`);
  };
}
function bigText(g, text, x, y, size, fill, o = {}) {
  const t = el(
    "text",
    {
      x,
      y,
      "text-anchor": o.anchor || "middle",
      "font-family": o.font || "'Playfair Display', serif",
      "font-weight": 700,
      "font-size": size,
      "letter-spacing": o.ls || "0.04em",
      fill,
      opacity: 0,
    },
    g,
  );
  if (o.italic) t.setAttribute("font-style", "italic");
  t.textContent = text;
  return t;
}

// ---- the Horn of Africa in 1935. pt(lon, lat) -> [x, y]
function drawHorn(g, k = 62, ox = 0, oy = 0) {
  const pt = (lon, lat) => [ox + (lon - 32) * k, oy + (19 - lat) * k];
  const poly = (pts, fill, extra) =>
    el(
      "path",
      Object.assign(
        {
          d:
            "M" +
            pts
              .map((p) =>
                pt(p[0], p[1])
                  .map((v) => v.toFixed(1))
                  .join(","),
              )
              .join(" L") +
            " Z",
          fill,
        },
        extra || {},
      ),
      g,
    );
  const sea = poly(
    [
      [0, 40],
      [80, 40],
      [80, -24],
      [0, -24],
    ],
    "#1d2c40",
  );
  const land = poly(
    [
      [0, 40],
      [35, 40],
      [37.2, 20],
      [38.6, 18],
      [39.4, 15.7],
      [40.2, 14.9],
      [41.4, 13.9],
      [42.7, 13],
      [43.3, 12.4],
      [43.4, 11.6],
      [44.3, 10.4],
      [46.5, 10.8],
      [49, 11.3],
      [51.2, 11.9],
      [50.8, 9.4],
      [49.8, 8],
      [48, 5],
      [46, 2.4],
      [44, 1],
      [42.5, -0.9],
      [41.6, -1.7],
      [40, -3],
      [39, -4],
      [39, -24],
      [0, -24],
    ],
    "#3b4150",
  );
  const eth = poly(
    [
      [36.5, 14.3],
      [37.6, 14.2],
      [38.4, 14.5],
      [39, 14.6],
      [39.9, 14.4],
      [40.8, 14.1],
      [41.6, 13.4],
      [42.4, 12.5],
      [41.8, 11.7],
      [41.8, 11],
      [42.9, 10.9],
      [43.6, 9.4],
      [44, 9],
      [47, 8],
      [48, 8],
      [44.9, 4.9],
      [43.5, 4.8],
      [42, 4.2],
      [41.9, 3.98],
      [41, 3.9],
      [39.5, 3.5],
      [38.1, 3.6],
      [36.8, 4.45],
      [35.9, 4.6],
      [35.8, 5.3],
      [35.3, 5.4],
      [34.7, 6.7],
      [33, 7.9],
      [34.1, 8.6],
      [34.1, 9.5],
      [34.3, 10.6],
      [34.9, 10.9],
      [35.1, 11.8],
      [36.1, 12.7],
    ],
    "#c9a45c",
  );
  const eri = poly(
    [
      [36.5, 14.3],
      [36.4, 15.1],
      [37, 17],
      [38.6, 18],
      [39.4, 15.7],
      [40.2, 14.9],
      [41.4, 13.9],
      [42.7, 13],
      [43.1, 12.7],
      [42.4, 12.5],
      [41.6, 13.4],
      [40.8, 14.1],
      [39.9, 14.4],
      [39, 14.6],
      [38.4, 14.5],
      [37.6, 14.2],
    ],
    "#7d8a66",
  );
  const som = poly(
    [
      [48, 8],
      [49, 9],
      [49, 11.3],
      [51.2, 11.9],
      [50.8, 9.4],
      [49.8, 8],
      [48, 5],
      [46, 2.4],
      [44, 1],
      [42.5, -0.9],
      [41.6, -1.7],
      [41, -0.9],
      [41, 2.8],
      [41.9, 3.98],
      [42, 4.2],
      [43.5, 4.8],
      [44.9, 4.9],
    ],
    "#7d8a66",
  );
  return { pt, sea, land, eth, eri, som };
}
function pin(g, x, y, label, o = {}) {
  const G = el("g", { transform: `translate(${x},${y})`, opacity: 0 }, g);
  const ring = el(
    "circle",
    { r: 10, fill: "none", stroke: o.color || PAL.red, "stroke-width": 4 },
    G,
  );
  el("circle", { r: o.r || 9, fill: o.color || PAL.red, stroke: PAL.paper, "stroke-width": 3 }, G);
  if (label)
    el(
      "text",
      {
        x: o.left ? -20 : 20,
        y: 9,
        "text-anchor": o.left ? "end" : "start",
        "font-family": "'EB Garamond', serif",
        "font-weight": 700,
        "font-size": o.size || 26,
        "letter-spacing": "0.1em",
        fill: o.fill || PAL.ink,
        stroke: o.halo || "#c9a45c",
        "stroke-width": 5,
        "paint-order": "stroke",
      },
      G,
    ).textContent = label;
  return (a, t = 0) => {
    G.setAttribute("opacity", a.toFixed(3));
    const u = (t * 0.7) % 1;
    ring.setAttribute("r", (10 + u * 34).toFixed(1));
    ring.setAttribute("opacity", (1 - u).toFixed(3));
  };
}
