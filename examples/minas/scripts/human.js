/* eslint-disable no-unused-vars -- a library inlined into each scene by build.py; its functions are used there, not here */
// ---- anatomically proportioned people, drawn in ink (face LEFT; origin at the feet).
// drawHuman(g, o) -> rig { P, body, head, arm, fore, hand, armB, foreB, handB, legs, face, sh, shB, nk, hip, H }
//   o.kind: "elder" | "woman" | "man" | "girl" | "boy";  o.H: standing height in px
// Joints: arm (shoulder) > fore (elbow) > hand; legs[i].hip (hip) > legs[i].knee (knee).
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
function shadeOf(c, k = 0.8) {
  const n = parseInt(c.slice(1), 16);
  const f = (v) => Math.max(0, Math.round(v * k));
  return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`;
}
// a tapered limb segment from (0,0) down to (0,len): widths at top / bulge / bottom, rounded ends
function limbD(len, w0, wm, w1, at = 0.35) {
  const m = len * at;
  return `M${-w0},0 C${-w0},${-w0 * 0.9} ${w0},${-w0 * 0.9} ${w0},0 C${wm * 1.02},${m} ${w1 * 1.05},${len * 0.8} ${w1},${len} C${w1},${len + w1 * 0.9} ${-w1},${len + w1 * 0.9} ${-w1},${len} C${-w1 * 1.05},${len * 0.8} ${-wm * 1.02},${m} ${-w0},0 Z`;
}
// a sleeve / trouser leg over a limb: same taper, open (flat) at `frac` of the length
function sleeveD(len, w0, wm, w1, frac, pad) {
  const L = len * frac;
  const wl = w0 + (w1 - w0) * frac;
  return `M${-w0 - pad},${-pad * 0.6} C${-w0 - pad},${-w0 - pad} ${w0 + pad},${-w0 - pad} ${w0 + pad},${-pad * 0.6} C${wm + pad},${L * 0.4} ${wl + pad},${L * 0.8} ${wl + pad},${L} L${-wl - pad},${L} C${-wl - pad},${L * 0.8} ${-wm - pad},${L * 0.4} ${-w0 - pad},${-pad * 0.6} Z`;
}
function drawHuman(g, o) {
  const H = o.H;
  const kind = o.kind;
  const child = kind === "girl" || kind === "boy";
  const female = kind === "elder" || kind === "woman" || kind === "girl";
  const hh = child ? H / 6.2 : H / 7.5; // head height
  const a = hh * 0.39,
    b = hh * 0.5; // skull half width / half height
  const skin = o.skin || SKIN;
  const cloth = o.cloth || "#f4efe6";
  // vertical landmarks
  const yHead = -H + b;
  const yChin = -H + hh;
  const yNeck = yChin + hh * 0.26; // base of the neck
  const ySh = yChin + hh * 0.42; // shoulder line of the torso
  const yArm = ySh + hh * 0.16; // shoulder joint, tucked under the deltoid
  const yWaist = -H * 0.61;
  const yHip = -H * 0.49; // hip joint
  // widths (half), in head units
  const W =
    kind === "man"
      ? { n: 0.25, s: 0.98, c: 0.82, w: 0.6, h: 0.7 }
      : child
        ? { n: 0.21, s: 0.72, c: 0.62, w: 0.55, h: 0.6 }
        : { n: 0.22, s: 0.84, c: 0.74, w: 0.52, h: 0.78 };
  const nw = W.n * hh,
    sw = W.s * hh,
    cw = W.c * hh,
    ww = W.w * hh,
    hw = W.h * hh;
  const upper = H * 0.185,
    lower = H * 0.165;
  const thigh = H * 0.235,
    shin = H * 0.245;
  const aw = hh * (kind === "man" ? 0.2 : child ? 0.15 : 0.17); // upper-arm half width at the shoulder
  const lw = hh * (kind === "man" ? 0.3 : child ? 0.22 : 0.29); // thigh half width at the hip
  const longDress = kind === "elder" || kind === "woman" || !!o.robe;
  const tib = o.tibeb !== false;
  const scarf = o.scarf || "#fbf8f0";
  const P = el("g", {}, g);
  const body = el("g", {}, P);
  const legs = [];

  function leg(x, back) {
    const hip = el("g", { transform: `translate(${x},${yHip}) rotate(0)` }, body);
    const sk = back ? shadeOf(skin) : skin;
    el(
      "path",
      { d: limbD(thigh, lw, lw * 1.02, lw * 0.6), fill: sk, stroke: OUT, "stroke-width": 2.6 },
      hip,
    );
    if (kind === "man" && !o.robe)
      el(
        "path",
        {
          d: sleeveD(thigh, lw, lw * 1.02, lw * 0.6, 1.05, 3),
          fill: back ? shadeOf("#ece5d6") : "#ece5d6",
          stroke: OUT,
          "stroke-width": 2.6,
        },
        hip,
      );
    if (kind === "boy")
      el(
        "path",
        {
          d: sleeveD(thigh, lw, lw * 1.02, lw * 0.6, 0.5, 3),
          fill: back ? shadeOf(o.shorts) : o.shorts,
          stroke: OUT,
          "stroke-width": 2.6,
        },
        hip,
      );
    const knee = el("g", { transform: `translate(0,${thigh}) rotate(0)` }, hip);
    const kw = lw * 0.6;
    el(
      "path",
      {
        d: limbD(shin, kw, kw * 1.12, kw * 0.52, 0.28),
        fill: sk,
        stroke: OUT,
        "stroke-width": 2.6,
      },
      knee,
    );
    if (kind === "man" && !o.robe)
      el(
        "path",
        {
          d: sleeveD(shin, kw, kw * 1.12, kw * 0.52, 0.62, 2),
          fill: back ? shadeOf("#ece5d6") : "#ece5d6",
          stroke: OUT,
          "stroke-width": 2.6,
        },
        knee,
      );
    // foot, pointing left
    const fl = hh * 0.62,
      fy = shin;
    el(
      "path",
      {
        d: `M${kw * 0.55},${fy - kw * 0.7} C${kw * 0.8},${fy} ${kw * 0.8},${fy + kw * 0.75} ${kw * 0.3},${fy + kw * 0.75} L${-fl + 6},${fy + kw * 0.75} C${-fl - 4},${fy + kw * 0.75} ${-fl - 2},${fy + kw * 0.1} ${-fl + 8},${fy} C${-fl * 0.5},${fy - kw * 0.3} ${-kw * 0.6},${fy - kw * 0.5} ${-kw * 0.5},${fy - kw * 0.7} Z`,
        fill: o.shoes ? (back ? shadeOf(o.shoes) : o.shoes) : sk,
        stroke: OUT,
        "stroke-width": 2.6,
        "stroke-linejoin": "round",
      },
      knee,
    );
    legs.push({ hip, knee, x });
  }
  function arm(x, back) {
    const A = el("g", { transform: `translate(${x},${yArm}) rotate(0)` }, back ? body : P);
    const sk = back ? shadeOf(skin) : skin;
    const sleeve =
      kind === "boy"
        ? o.shirt
        : kind === "girl"
          ? o.dress
          : longDress
            ? cloth
            : kind === "man"
              ? "#f6f0e2"
              : null;
    const sv = sleeve && back ? shadeOf(sleeve) : sleeve;
    el(
      "path",
      { d: limbD(upper, aw, aw * 1.08, aw * 0.72), fill: sk, stroke: OUT, "stroke-width": 2.6 },
      A,
    );
    // sleeve length: long for kemis and shirts under the gabi, short for children
    const sFrac = longDress || kind === "man" ? 1.08 : 0.5;
    if (sleeve)
      el(
        "path",
        {
          d: sleeveD(upper, aw, aw * 1.08, aw * 0.72, sFrac, longDress ? 3 : 2.5),
          fill: sv,
          stroke: OUT,
          "stroke-width": 2.6,
          "stroke-linejoin": "round",
        },
        A,
      );
    const F = el("g", { transform: `translate(0,${upper}) rotate(-14)` }, A);
    const fw = aw * 0.72;
    el(
      "path",
      {
        d: limbD(lower, fw, fw * 1.05, fw * 0.62, 0.3),
        fill: sk,
        stroke: OUT,
        "stroke-width": 2.6,
      },
      F,
    );
    if (longDress)
      el(
        "path",
        {
          d: sleeveD(lower, fw, fw * 1.05, fw * 0.62, 0.86, 3.5),
          fill: sv,
          stroke: OUT,
          "stroke-width": 2.6,
          "stroke-linejoin": "round",
        },
        F,
      );
    if (kind === "man")
      el(
        "path",
        {
          d: sleeveD(lower, fw, fw * 1.05, fw * 0.62, 0.5, 3),
          fill: sv,
          stroke: OUT,
          "stroke-width": 2.6,
          "stroke-linejoin": "round",
        },
        F,
      );
    // hand: palm with a thumb toward the front
    const Hd = el("g", { transform: `translate(0,${lower})` }, F);
    const hw2 = fw * 0.85,
      hl = hh * 0.36;
    el(
      "path",
      {
        d: `M${-hw2},0 C${-hw2 * 1.25},${hl * 0.45} ${-hw2 * 0.9},${hl} ${-hw2 * 0.1},${hl} C${hw2 * 0.8},${hl} ${hw2 * 1.15},${hl * 0.5} ${hw2},0 Z`,
        fill: sk,
        stroke: OUT,
        "stroke-width": 2.4,
        "stroke-linejoin": "round",
      },
      Hd,
    );
    el(
      "path",
      {
        d: `M${-hw2 * 0.9},${hl * 0.2} C${-hw2 * 1.6},${hl * 0.35} ${-hw2 * 1.55},${hl * 0.6} ${-hw2 * 1.05},${hl * 0.62}`,
        fill: sk,
        stroke: OUT,
        "stroke-width": 2.2,
        "stroke-linecap": "round",
      },
      Hd,
    );
    const hand = el("g", { transform: `translate(0,${hl * 0.55})` }, Hd);
    return { A, F, hand };
  }

  // torso silhouette: neck base -> sloping trapezius -> rounded shoulder -> chest -> waist -> hips
  const torso = (pad = 0, bottom = yHip + hh * 0.15) =>
    `M${-nw},${yNeck - 2} C${-nw - (sw - nw) * 0.45},${yNeck + hh * 0.02} ${-sw + hh * 0.05},${ySh - hh * 0.12} ${-sw - pad},${ySh + hh * 0.05} ` +
    `C${-sw - hh * 0.06 - pad},${ySh + hh * 0.35} ${-cw - pad},${ySh + hh * 0.75} ${-cw - pad},${ySh + hh * 1.0} ` +
    `C${-cw - pad},${yWaist - hh * 0.4} ${-ww - pad},${yWaist - hh * 0.15} ${-ww - pad},${yWaist} ` +
    `C${-ww - pad},${yWaist + hh * 0.3} ${-hw - pad},${bottom - hh * 0.35} ${-hw - pad},${bottom} L${hw + pad},${bottom} ` +
    `C${hw + pad},${bottom - hh * 0.35} ${ww + pad},${yWaist + hh * 0.3} ${ww + pad},${yWaist} ` +
    `C${ww + pad},${yWaist - hh * 0.15} ${cw + pad},${yWaist - hh * 0.4} ${cw + pad},${ySh + hh * 1.0} ` +
    `C${cw + pad},${ySh + hh * 0.75} ${sw + hh * 0.06 + pad},${ySh + hh * 0.35} ${sw + pad},${ySh + hh * 0.05} ` +
    `C${sw - hh * 0.05},${ySh - hh * 0.12} ${nw + (sw - nw) * 0.45},${yNeck + hh * 0.02} ${nw},${yNeck - 2} Z`;

  if (o.cape) {
    el(
      "path",
      {
        d: `M${-sw * 0.9},${ySh} C${-sw * 1.4},${-H * 0.5} ${-hw * 1.9},${-H * 0.2} ${-hw * 2.0},${-hh * 0.1} L${hw * 2.1},${-hh * 0.1} C${hw * 2.0},${-H * 0.25} ${sw * 1.5},${-H * 0.5} ${sw * 0.95},${ySh} Z`,
        fill: o.cape,
        stroke: OUT,
        "stroke-width": 3,
        "stroke-linejoin": "round",
      },
      body,
    );
    el(
      "path",
      {
        d: `M${-hw * 1.95},${-hh * 0.3} L${hw * 2.05},${-hh * 0.3}`,
        stroke: "#e0b84a",
        "stroke-width": hh * 0.12,
      },
      body,
    );
  }
  const legX = [hw * 0.42, -hw * 0.38];
  const aB = arm(sw * 0.66, true);
  if (longDress) {
    leg(legX[0], true);
    leg(legX[1], false);
    // fitted kemis bodice flaring into an ankle-length skirt
    const hem = -hh * 0.18;
    el(
      "path",
      {
        d:
          torso(2, yWaist + hh * 0.2) +
          ` M${-ww - 2},${yWaist} C${-hw * 1.2},${yWaist + hh * 1.5} ${-hw * 1.55},${-H * 0.2} ${-hw * 1.7},${hem} C${-hw * 0.6},${hem + hh * 0.12} ${hw * 0.6},${hem + hh * 0.12} ${hw * 1.7},${hem} C${hw * 1.55},${-H * 0.2} ${hw * 1.2},${yWaist + hh * 1.5} ${ww + 2},${yWaist} Z`,
        fill: cloth,
        stroke: OUT,
        "stroke-width": 3,
        "stroke-linejoin": "round",
        "fill-rule": "nonzero",
      },
      body,
    );
    el(
      "path",
      {
        d: `M${-hw * 0.2},${yWaist + hh * 0.3} C${-hw * 0.4},${-H * 0.3} ${-hw * 0.7},${-H * 0.15} ${-hw * 0.8},${hem - 2} M${hw * 0.5},${yWaist + hh * 0.4} C${hw * 0.7},${-H * 0.3} ${hw * 1.0},${-H * 0.12} ${hw * 1.1},${hem - 2}`,
        fill: "none",
        stroke: shadeOf(cloth, 0.85),
        "stroke-width": 2.5,
      },
      body,
    );
    if (tib)
      tibeb(
        body,
        `M${-hw * 1.62},${hem - hh * 0.22} C${-hw * 0.6},${hem - hh * 0.1} ${hw * 0.6},${hem - hh * 0.1} ${hw * 1.62},${hem - hh * 0.22}`,
        hh * 0.2,
      );
    if (tib && female)
      tibeb(body, `M${-nw * 1.2},${yNeck + hh * 0.05} L${-nw * 0.5},${yNeck + hh * 0.9}`, hh * 0.1);
    if (o.sash)
      el(
        "path",
        {
          d: `M${-ww - 1},${yWaist - hh * 0.06} C${-ww * 0.3},${yWaist + hh * 0.06} ${ww * 0.3},${yWaist + hh * 0.06} ${ww + 1},${yWaist - hh * 0.06}`,
          fill: "none",
          stroke: o.sash,
          "stroke-width": hh * 0.16,
          "stroke-linecap": "round",
        },
        body,
      );
  } else if (kind === "man") {
    leg(legX[0], true);
    leg(legX[1], false);
    // a fitted white tunic to the knee, gently flared
    const hem = -H * 0.29;
    el(
      "path",
      {
        d:
          torso(2, yWaist + hh * 0.2) +
          ` M${-ww - 2},${yWaist} C${-hw * 1.05},${yWaist + hh * 0.8} ${-hw * 1.2},${hem - hh * 0.4} ${-hw * 1.25},${hem} C${-hw * 0.4},${hem + hh * 0.08} ${hw * 0.4},${hem + hh * 0.08} ${hw * 1.25},${hem} C${hw * 1.2},${hem - hh * 0.4} ${hw * 1.05},${yWaist + hh * 0.8} ${ww + 2},${yWaist} Z`,
        fill: "#f6f0e2",
        stroke: OUT,
        "stroke-width": 3,
        "stroke-linejoin": "round",
      },
      body,
    );
    el(
      "path",
      {
        d: `M${-hw * 0.3},${yWaist + hh * 0.3} C${-hw * 0.45},${-H * 0.4} ${-hw * 0.6},${-H * 0.34} ${-hw * 0.7},${hem - 2} M${hw * 0.4},${yWaist + hh * 0.4} C${hw * 0.55},${-H * 0.4} ${hw * 0.7},${-H * 0.35} ${hw * 0.8},${hem - 2}`,
        fill: "none",
        stroke: "#d6cfbf",
        "stroke-width": 2.4,
      },
      body,
    );
    // the gabi: a thick white shawl over both shoulders, its end hanging down the front
    const bandW = hh * 0.42;
    el(
      "path",
      {
        d: `M${sw + 2},${ySh + hh * 0.25} C${sw * 0.9},${ySh - hh * 0.25} ${nw * 1.6},${yNeck - hh * 0.12} ${0},${yNeck - hh * 0.06} C${-nw * 1.6},${yNeck - hh * 0.1} ${-sw * 0.95},${ySh - hh * 0.22} ${-sw - 4},${ySh + hh * 0.2} C${-sw - 6},${ySh + hh * 1.2} ${-cw - 4},${yWaist + hh * 0.5} ${-cw + 2},${-H * 0.4} L${-cw + bandW + 4},${-H * 0.42} C${-cw + bandW},${yWaist} ${-sw + bandW * 0.9},${ySh + hh * 0.9} ${-nw * 0.6},${yNeck + hh * 0.3} C${nw * 0.8},${yNeck + hh * 0.5} ${sw * 0.6},${ySh + hh * 0.6} ${sw * 0.7},${ySh + hh * 1.0} Z`,
        fill: "#fbf7ee",
        stroke: OUT,
        "stroke-width": 3,
        "stroke-linejoin": "round",
      },
      body,
    );
    el(
      "path",
      {
        d: `M${-sw * 0.7},${ySh + hh * 0.4} C${-cw * 0.8},${ySh + hh * 1.4} ${-cw * 0.75},${yWaist} ${-cw * 0.7 + bandW * 0.3},${-H * 0.42}`,
        fill: "none",
        stroke: "#d6cfbf",
        "stroke-width": 2.4,
      },
      body,
    );
    tibeb(
      body,
      `M${-cw + 6},${-H * 0.41 - hh * 0.08} L${-cw + bandW},${-H * 0.43 - hh * 0.08}`,
      hh * 0.1,
    );
  } else if (kind === "girl") {
    leg(legX[0], true);
    leg(legX[1], false);
    const hem = -H * 0.27;
    el(
      "path",
      {
        d:
          torso(2, yWaist + hh * 0.2) +
          ` M${-ww - 2},${yWaist} C${-hw * 1.15},${yWaist + hh * 0.6} ${-hw * 1.45},${hem - hh * 0.3} ${-hw * 1.55},${hem} C${-hw * 0.5},${hem + hh * 0.1} ${hw * 0.5},${hem + hh * 0.1} ${hw * 1.55},${hem} C${hw * 1.45},${hem - hh * 0.3} ${hw * 1.15},${yWaist + hh * 0.6} ${ww + 2},${yWaist} Z`,
        fill: o.dress,
        stroke: OUT,
        "stroke-width": 3,
        "stroke-linejoin": "round",
      },
      body,
    );
    tibeb(
      body,
      `M${-hw * 1.5},${hem - hh * 0.16} C${-hw * 0.5},${hem - hh * 0.06} ${hw * 0.5},${hem - hh * 0.06} ${hw * 1.5},${hem - hh * 0.16}`,
      hh * 0.16,
    );
  } else {
    leg(legX[0], true);
    leg(legX[1], false);
    el(
      "path",
      {
        d: `M${-hw - 2},${yWaist + hh * 0.2} L${hw + 2},${yWaist + hh * 0.2} L${hw + 4},${yHip + hh * 0.25} L${-hw - 4},${yHip + hh * 0.25} Z`,
        fill: o.shorts,
        stroke: OUT,
        "stroke-width": 2.8,
        "stroke-linejoin": "round",
      },
      body,
    );
    el(
      "path",
      { d: torso(2, yWaist + hh * 0.45), fill: o.shirt, stroke: OUT, "stroke-width": 3 },
      body,
    );
    el(
      "path",
      {
        d: `M${-nw * 1.2},${yNeck} C${-nw * 0.6},${yNeck + hh * 0.22} ${nw * 0.6},${yNeck + hh * 0.22} ${nw * 1.2},${yNeck}`,
        fill: "none",
        stroke: OUT,
        "stroke-width": 2.4,
      },
      body,
    );
    el(
      "path",
      {
        d: `M${-cw * 0.4},${ySh + hh * 0.8} C${-cw * 0.3},${yWaist - hh * 0.2} ${-ww * 0.4},${yWaist + hh * 0.2} ${-ww * 0.5},${yWaist + hh * 0.42}`,
        fill: "none",
        stroke: shadeOf(o.shirt, 0.75),
        "stroke-width": 2.4,
      },
      body,
    );
  }
  // shade the far side of the torso
  el(
    "path",
    {
      d: `M${cw * 0.35},${ySh + hh * 0.2} C${cw * 0.6},${ySh + hh * 0.8} ${ww * 0.7},${yWaist} ${hw * 0.6},${yHip} L${hw},${yHip} C${hw},${yWaist} ${cw},${ySh + hh * 0.8} ${sw},${ySh + hh * 0.1} Z`,
      fill: `url(#${FX}-hatch)`,
      opacity: 0.8,
    },
    body,
  );

  // neck and head
  const head = el("g", {}, P);
  el(
    "path",
    {
      d: `M${-a * 0.38},${yChin - b * 0.45} C${-a * 0.42},${yChin + hh * 0.05} ${-nw * 0.95},${yNeck - hh * 0.04} ${-nw * 1.05},${yNeck + 3} L${nw * 1.05},${yNeck + 3} C${nw * 0.95},${yNeck - hh * 0.06} ${a * 0.5},${yChin - b * 0.05} ${a * 0.52},${yChin - b * 0.55} Z`,
      fill: shadeOf(skin, 0.86),
      stroke: OUT,
      "stroke-width": 2.6,
    },
    head,
  );
  const H0 = el("g", { transform: `translate(0,${yHead})` }, head);
  if (longDress && female) {
    // netela: a fine white shawl, over the head and falling down the back and shoulders
    el(
      "path",
      {
        d: `M${a * 0.1},${-b * 1.2} C${a * 1.4},${-b * 1.12} ${a * 1.62},${b * 0.4} ${a * 1.5},${b * 1.8} C${a * 1.9},${b * 2.6} ${sw * 1.15},${b * 3.2} ${sw * 1.1},${-yHead + yWaist - b * 0.2} L${sw * 0.2},${-yHead + yWaist} C${a * 0.6},${b * 2.6} ${-a * 0.2},${b * 1.6} ${-a * 0.6},${b * 1.2} Z`,
        fill: scarf,
        stroke: OUT,
        "stroke-width": 3,
        "stroke-linejoin": "round",
      },
      H0,
    );
    if (tib)
      tibeb(
        H0,
        `M${sw * 1.08},${-yHead + yWaist - b * 0.3} C${sw * 1.1},${b * 3.0} ${a * 1.8},${b * 2.4} ${a * 1.48},${b * 1.75}`,
        hh * 0.09,
      );
  }
  const skull = `M${a * 0.72},${-b * 0.9} C${a * 0.4},${-b * 1.05} ${-a * 0.5},${-b * 1.06} ${-a * 0.85},${-b * 0.55} C${-a * 1.0},${-b * 0.3} ${-a * 0.98},${-b * 0.15} ${-a * 1.02},${-b * 0.05} C${-a * 1.08},${b * 0.06} ${-a * 1.2},${b * 0.14} ${-a * 1.16},${b * 0.2} C${-a * 1.12},${b * 0.25} ${-a * 1.02},${b * 0.25} ${-a * 0.98},${b * 0.27} C${-a * 1.04},${b * 0.34} ${-a * 1.06},${b * 0.42} ${-a * 0.98},${b * 0.5} C${-a * 0.95},${b * 0.62} ${-a * 0.86},${b * 0.78} ${-a * 0.68},${b * 0.86} C${-a * 0.3},${b * 1.02} ${a * 0.2},${b * 0.92} ${a * 0.5},${b * 0.6} C${a * 0.9},${b * 0.3} ${a * 1.02},${-b * 0.2} ${a * 0.72},${-b * 0.9} Z`;
  el(
    "path",
    { d: skull, fill: skin, stroke: OUT, "stroke-width": 2.8, "stroke-linejoin": "round" },
    H0,
  );
  el(
    "ellipse",
    {
      cx: a * 0.42,
      cy: b * 0.12,
      rx: a * 0.15,
      ry: b * 0.19,
      fill: skin,
      stroke: OUT,
      "stroke-width": 2.4,
    },
    H0,
  );
  el(
    "path",
    {
      d: `M${a * 0.36},${b * 0.02} C${a * 0.46},${b * 0.06} ${a * 0.46},${b * 0.2} ${a * 0.38},${b * 0.24}`,
      fill: "none",
      stroke: SKIN_D,
      "stroke-width": 1.8,
    },
    H0,
  );
  el(
    "path",
    {
      d: `M${-a * 0.3},${b * 0.25} C${-a * 0.15},${b * 0.55} ${a * 0.15},${b * 0.7} ${a * 0.4},${b * 0.55}`,
      fill: "none",
      stroke: SKIN_D,
      "stroke-width": 1.8,
      opacity: 0.6,
    },
    H0,
  );
  el(
    "path",
    {
      d: `M${-a * 0.94},${-b * 0.02} C${-a * 0.9},${b * 0.1} ${-a * 0.9},${b * 0.17} ${-a * 0.82},${b * 0.23}`,
      fill: "none",
      stroke: SKIN_D,
      "stroke-width": 1.8,
    },
    H0,
  );
  el(
    "path",
    {
      d: `M${-a * 0.92},${b * 0.4} C${-a * 0.86},${b * 0.43} ${-a * 0.76},${b * 0.43} ${-a * 0.7},${b * 0.4}`,
      fill: "none",
      stroke: "#4a2018",
      "stroke-width": 3,
      "stroke-linecap": "round",
    },
    H0,
  );
  if (kind === "elder")
    el(
      "path",
      {
        d: `M${-a * 0.62},${b * 0.42} C${-a * 0.52},${b * 0.5} ${-a * 0.48},${b * 0.58} ${-a * 0.5},${b * 0.66} M${-a * 0.1},${-b * 0.12} L${a * 0.1},${-b * 0.08} M${-a * 0.55},${-b * 0.5} L${-a * 0.2},${-b * 0.52}`,
        fill: "none",
        stroke: SKIN_D,
        "stroke-width": 1.8,
      },
      H0,
    );
  if (kind === "boy" || kind === "man") {
    el(
      "path",
      {
        d: `M${-a * 0.86},${-b * 0.5} C${-a * 0.62},${-b * 1.1} ${a * 0.7},${-b * 1.18} ${a * 0.86},${-b * 0.55} C${a * 1.0},${-b * 0.1} ${a * 0.9},${b * 0.2} ${a * 0.72},${b * 0.28} C${a * 0.6},${-b * 0.05} ${a * 0.2},${-b * 0.4} ${-a * 0.86},${-b * 0.5} Z`,
        fill: o.hair || "#1a0f14",
        stroke: OUT,
        "stroke-width": 2.4,
      },
      H0,
    );
    if (o.beard)
      el(
        "path",
        {
          d: `M${-a * 0.96},${b * 0.5} C${-a * 0.85},${b * 1.0} ${-a * 0.15},${b * 1.12} ${a * 0.42},${b * 0.62} C${a * 0.1},${b * 0.78} ${-a * 0.45},${b * 0.7} ${-a * 0.7},${b * 0.48} C${-a * 0.8},${b * 0.55} ${-a * 0.9},${b * 0.55} ${-a * 0.96},${b * 0.5} Z`,
          fill: o.beard,
          stroke: OUT,
          "stroke-width": 2.4,
        },
        H0,
      );
  }
  if (kind === "girl") {
    el(
      "path",
      {
        d: `M${-a * 0.86},${-b * 0.5} C${-a * 0.62},${-b * 1.12} ${a * 0.7},${-b * 1.2} ${a * 0.88},${-b * 0.55} C${a * 1.02},${-b * 0.1} ${a * 0.92},${b * 0.22} ${a * 0.74},${b * 0.3} C${a * 0.6},${-b * 0.05} ${a * 0.2},${-b * 0.42} ${-a * 0.86},${-b * 0.5} Z`,
        fill: "#1a0f14",
        stroke: OUT,
        "stroke-width": 2.4,
      },
      H0,
    );
    for (let k = 0; k < 4; k++)
      el(
        "path",
        {
          d: `M${-a * 0.55 + k * a * 0.38},${-b * 0.92} C${-a * 0.5 + k * a * 0.38},${-b * 0.7} ${-a * 0.45 + k * a * 0.4},${-b * 0.55} ${-a * 0.35 + k * a * 0.42},${-b * 0.44}`,
          fill: "none",
          stroke: "#3a2a2a",
          "stroke-width": 1.6,
        },
        H0,
      );
    el(
      "path",
      {
        d: `M${a * 0.8},${b * 0.05} C${a * 1.05},${b * 0.5} ${a * 0.98},${b * 1.0} ${a * 1.1},${b * 1.45}`,
        fill: "none",
        stroke: "#1a0f14",
        "stroke-width": a * 0.18,
        "stroke-linecap": "round",
      },
      H0,
    );
  }
  if (longDress && female) {
    el(
      "path",
      {
        d: `M${a * 0.2},${-b * 1.22} C${-a * 0.8},${-b * 1.25} ${-a * 1.22},${-b * 0.62} ${-a * 0.96},${-b * 0.4} C${-a * 0.6},${-b * 0.95} ${a * 0.6},${-b * 1.0} ${a * 0.95},${-b * 0.2} C${a * 1.1},${b * 0.4} ${a * 0.8},${b * 0.9} ${a * 0.55},${b * 1.25} C${a * 1.3},${b * 0.9} ${a * 1.5},${-b * 0.4} ${a * 1.0},${-b * 0.95} Z`,
        fill: scarf,
        stroke: OUT,
        "stroke-width": 2.8,
        "stroke-linejoin": "round",
      },
      H0,
    );
  }
  if (o.turban) {
    el(
      "path",
      {
        d: `M${-a * 0.96},${-b * 0.42} C${-a * 1.1},${-b * 1.1} ${a * 0.2},${-b * 1.45} ${a * 0.95},${-b * 0.95} C${a * 1.15},${-b * 0.6} ${a * 1.05},${-b * 0.2} ${a * 0.86},${-b * 0.12} C${a * 0.4},${-b * 0.32} ${-a * 0.3},${-b * 0.36} ${-a * 0.96},${-b * 0.42} Z`,
        fill: o.turban,
        stroke: OUT,
        "stroke-width": 2.6,
        "stroke-linejoin": "round",
      },
      H0,
    );
    el(
      "path",
      {
        d: `M${-a * 0.9},${-b * 0.62} C${-a * 0.3},${-b * 0.78} ${a * 0.5},${-b * 0.72} ${a * 0.98},${-b * 0.52} M${-a * 0.82},${-b * 0.86} C${-a * 0.2},${-b * 1.04} ${a * 0.5},${-b * 0.98} ${a * 0.92},${-b * 0.78} M${-a * 0.5},${-b * 1.08} C0,${-b * 1.2} ${a * 0.5},${-b * 1.14} ${a * 0.8},${-b * 1.0}`,
        fill: "none",
        stroke: shadeOf(o.turban, 0.78),
        "stroke-width": 2.2,
      },
      H0,
    );
    if (o.tail)
      el(
        "path",
        {
          d: `M${a * 0.8},${-b * 0.3} C${a * 1.25},${b * 0.3} ${a * 1.2},${b * 1.0} ${a * 1.35},${b * 1.6} L${a * 0.95},${b * 1.6} C${a * 0.9},${b * 1.0} ${a * 0.85},${b * 0.4} ${a * 0.6},${-b * 0.1} Z`,
          fill: o.turban,
          stroke: OUT,
          "stroke-width": 2.4,
        },
        H0,
      );
  }
  if (o.crown) {
    const cg = el("g", {}, H0);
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
  }
  // eye, brow, mouth (driven by face.set)
  const eye = el("g", { transform: `translate(${-a * 0.55},${-b * 0.1})` }, H0);
  const ew = a * 0.27,
    eh = b * 0.1;
  el(
    "path",
    {
      d: `M${-ew},0 C${-ew * 0.5},${-eh * 1.6} ${ew * 0.6},${-eh * 1.6} ${ew},0 C${ew * 0.5},${eh * 1.2} ${-ew * 0.5},${eh * 1.2} ${-ew},0 Z`,
      fill: "#f6efe0",
      stroke: OUT,
      "stroke-width": 1.8,
    },
    eye,
  );
  const iris = el("circle", { cx: -ew * 0.25, cy: 0, r: eh * 0.95, fill: "#1a0f14" }, eye);
  const lid = el("path", { fill: skin, stroke: OUT, "stroke-width": 1.8 }, eye);
  const brow = el(
    "path",
    { fill: "none", stroke: "#1a0f14", "stroke-width": 2.4, "stroke-linecap": "round" },
    H0,
  );
  const mouth = el(
    "path",
    { fill: "none", stroke: "#3a1612", "stroke-width": 2.2, "stroke-linecap": "round" },
    H0,
  );
  const mouthO = el(
    "ellipse",
    { cx: -a * 0.8, cy: b * 0.5, rx: 0, ry: 0, fill: "#2a1210", stroke: OUT, "stroke-width": 1.4 },
    H0,
  );
  if (o.faceless) {
    // the Companions are drawn without facial features
    [eye, brow, mouth, mouthO].forEach((n) => n.setAttribute("opacity", 0));
    H0.querySelectorAll("path").forEach((p) => {
      const st = p.getAttribute("stroke");
      if (st === SKIN_D || st === "#4a2018") p.remove();
    });
  }
  // the shapes of one mood (calm is a flat Q so every non-fear mouth shares one path structure)
  const look = (mood) => {
    const mx = -a * 0.84,
      my = b * 0.52;
    const fear = mood === "fear";
    const mouthD = fear
      ? `M${mx + a * 0.04},${my} Q${mx + a * 0.12},${my} ${mx + a * 0.2},${my}`
      : mood === "sly"
        ? `M${mx},${my} Q${mx + a * 0.14},${my + b * 0.02} ${mx + a * 0.3},${my - b * 0.07}`
        : mood === "sad"
          ? `M${mx},${my + b * 0.03} Q${mx + a * 0.12},${my - b * 0.03} ${mx + a * 0.26},${my + b * 0.03}`
          : mood === "calm"
            ? `M${mx},${my} Q${mx + a * 0.12},${my} ${mx + a * 0.24},${my}`
            : `M${mx - a * 0.02},${my - b * 0.02} Q${mx + a * 0.12},${my + b * 0.08} ${mx + a * 0.28},${my - b * 0.03}`;
    const browD = fear
      ? `M${-a * 0.85},${-b * 0.42} C${-a * 0.6},${-b * 0.52} ${-a * 0.4},${-b * 0.48} ${-a * 0.25},${-b * 0.36}`
      : mood === "sly"
        ? `M${-a * 0.85},${-b * 0.3} C${-a * 0.6},${-b * 0.26} ${-a * 0.4},${-b * 0.32} ${-a * 0.25},${-b * 0.42}`
        : mood === "sad"
          ? `M${-a * 0.85},${-b * 0.26} C${-a * 0.6},${-b * 0.36} ${-a * 0.4},${-b * 0.4} ${-a * 0.25},${-b * 0.42}`
          : `M${-a * 0.85},${-b * 0.32} C${-a * 0.6},${-b * 0.42} ${-a * 0.4},${-b * 0.42} ${-a * 0.25},${-b * 0.34}`;
    return { open: fear ? 1.35 : 1, mouthD, browD, o: fear ? 1 : 0 };
  };
  const face = {
    // set(blink, mood) as before; set(blink, mood, mood2, u) blends the two expressions (u 0..1)
    set(blink, mood, mood2, u = 0) {
      const A = look(mood),
        B = mood2 ? look(mood2) : A,
        v = mood2 ? Math.max(0, Math.min(1, u)) : 0;
      const mix = (x, y) => x + (y - x) * v;
      const open = mix(A.open, B.open),
        o = mix(A.o, B.o);
      const k = Math.max(0, Math.min(1, blink));
      eye.setAttribute(
        "transform",
        `translate(${-a * 0.55},${-b * 0.1}) scale(1,${open.toFixed(3)})`,
      );
      const ly = -eh * 1.6 + eh * 2.8 * k;
      lid.setAttribute(
        "d",
        `M${-ew * 1.15},${-eh * 1.9} L${ew * 1.15},${-eh * 1.9} L${ew * 1.1},${ly * 0.2} C${ew * 0.5},${ly} ${-ew * 0.5},${ly} ${-ew * 1.1},${ly * 0.2} Z`,
      );
      iris.setAttribute("opacity", k > 0.7 ? 0 : 1);
      const mouthD = v ? lerpD(A.mouthD, B.mouthD, v) : A.mouthD;
      mouth.setAttribute("d", o > 0.98 ? "" : mouthD);
      mouth.setAttribute("opacity", (1 - o).toFixed(3));
      mouthO.setAttribute("rx", (a * 0.11 * o).toFixed(2));
      mouthO.setAttribute("ry", (b * 0.11 * o).toFixed(2));
      brow.setAttribute("d", v ? lerpD(A.browD, B.browD, v) : A.browD);
    },
  };
  face.set(0, "calm");
  const aF = arm(-sw * 0.8, false);
  return {
    P,
    body,
    head,
    arm: aF.A,
    fore: aF.F,
    hand: aF.hand,
    armB: aB.A,
    foreB: aB.F,
    handB: aB.hand,
    legs,
    face,
    sh: [-sw * 0.8, yArm],
    shB: [sw * 0.66, yArm],
    nk: [0, yNeck],
    head0: H0,
    fa: a,
    fb: b,
    hip: yHip,
    H,
  };
}
// pose helpers: poseArm(rig, shoulderDeg, elbowDeg, dy, back) / poseLeg(rig, i, hipDeg, kneeDeg)
function poseArm(rig, deg, elbow = -14, dy = 0, back = false) {
  const [x, y] = back ? rig.shB : rig.sh;
  (back ? rig.armB : rig.arm).setAttribute(
    "transform",
    `translate(${x},${(y + dy).toFixed(2)}) rotate(${deg.toFixed(2)})`,
  );
  (back ? rig.foreB : rig.fore).setAttribute(
    "transform",
    `translate(0,${(rig.H * 0.185).toFixed(2)}) rotate(${elbow.toFixed(2)})`,
  );
}
function poseLeg(rig, i, hipDeg, kneeDeg) {
  const L = rig.legs[i];
  L.hip.setAttribute("transform", `translate(${L.x},${rig.hip}) rotate(${hipDeg.toFixed(2)})`);
  L.knee.setAttribute(
    "transform",
    `translate(0,${(rig.H * 0.235).toFixed(2)}) rotate(${kneeDeg.toFixed(2)})`,
  );
}
// walk cycle in render(t): hips swing, knees fold on the back-swing, body bobs. Returns the bob.
function walkPose(rig, t, w, speed = 7) {
  const s = Math.sin(t * speed);
  const bob = -Math.abs(Math.cos(t * speed)) * rig.H * 0.012 * w;
  rig.legs.forEach((L, i) => {
    const ph = i === 0 ? s : -s;
    poseLeg(rig, i, ph * 24 * w, Math.max(0, ph) * -32 * w);
  });
  rig.body.setAttribute("transform", `translate(0,${bob.toFixed(2)})`);
  return bob;
}
// sitting: thighs forward, shins down
function sitPose(rig) {
  rig.legs.forEach((L, i) => poseLeg(rig, i, 84 - i * 6, -84 + i * 4));
}
