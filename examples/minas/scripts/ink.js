/* eslint-disable no-unused-vars -- a library inlined into each scene by build.py; its functions are used there, not here */
// ---- the ink pass: hand-inked outlines (perfect-freehand), sketchy hatching (Rough.js) and shape morphs (flubber).
// The three libraries are vendored under scripts/vendor (MIT) and inlined by build.py as PF, ROUGH and FLUBBER.
// A scene opts in with `const INK = true;`; the scene wrapper then calls inkPass(world) after the first render
// and the returned fn after every render. Everything is seeded and recomputed from element state, so it seeks cleanly.

// outline points -> filled SVG path (the standard perfect-freehand recipe)
function strokeToD(pts) {
  if (pts.length < 3) return "";
  let d = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)} Q`;
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i],
      [x1, y1] = pts[(i + 1) % pts.length];
    d += `${x0.toFixed(1)},${y0.toFixed(1)} ${((x0 + x1) / 2).toFixed(1)},${((y0 + y1) / 2).toFixed(1)} `;
  }
  return d + "Z";
}
let INK_PROBE = null;
function inkProbe() {
  if (INK_PROBE) return INK_PROBE;
  const s = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  s.setAttribute("width", 0);
  s.setAttribute("height", 0);
  s.style.cssText = "position:absolute;left:-9999px;top:0;visibility:hidden";
  document.body.appendChild(s);
  INK_PROBE = el("path", {}, s);
  return INK_PROBE;
}
// one brush stroke along a subpath: pen pressure wanders along the line, open lines taper at both ends
function brush(d, w, seed) {
  const p = inkProbe();
  p.setAttribute("d", d);
  const len = p.getTotalLength();
  if (!(len > 2)) return "";
  const closed = /z\s*$/i.test(d.trim());
  const n = Math.max(6, Math.min(420, Math.round(len / 3.5)));
  const pts = [];
  for (let i = 0; i <= n; i++) {
    const s = (len * i) / n,
      q = p.getPointAtLength(s);
    const pr = 0.5 + 0.36 * Math.sin(s / 47 + seed) + 0.16 * Math.sin(s / 15 + seed * 2.3);
    pts.push([q.x, q.y, Math.max(0.05, Math.min(1, pr))]);
  }
  const taper = closed ? 0 : Math.min(len * 0.3, w * 9);
  return strokeToD(
    PF.getStroke(pts, {
      size: w * 1.15,
      thinning: 0.78,
      smoothing: 0.55,
      streamline: 0.25,
      simulatePressure: false,
      last: true,
      start: { taper, cap: true },
      end: { taper, cap: true },
    }),
  );
}
// a shape's outline as brush strokes, one per subpath (relative moves stay as plain strokes)
function brushShape(node, w, seed) {
  let d = node.getAttribute("d");
  const tag = node.tagName;
  if (tag === "circle" || tag === "ellipse") {
    const cx = +node.getAttribute("cx") || 0,
      cy = +node.getAttribute("cy") || 0;
    const rx = +(node.getAttribute("rx") || node.getAttribute("r")) || 0,
      ry = +(node.getAttribute("ry") || node.getAttribute("r")) || 0;
    if (rx < 1 || ry < 1) return "";
    d = `M${cx - rx},${cy} A${rx},${ry} 0 1 0 ${cx + rx},${cy} A${rx},${ry} 0 1 0 ${cx - rx},${cy} Z`;
  }
  if (!d || /m/.test(d)) return null;
  return d
    .split(/(?=M)/)
    .map((sp, i) => brush(sp, w, seed + i * 1.7))
    .join(" ");
}
const INK_ATTRS = ["d", "cx", "cy", "r", "rx", "ry", "x", "y", "width", "height"];
const inkSig = (n) => INK_ATTRS.map((a) => n.getAttribute(a)).join("|");
function inkPass(world, opts = {}) {
  const items = [];
  let k = 0;
  // 1. outlines: every inked stroke gets a pressure-varying brush twin; the plain stroke stays as a fallback
  world.querySelectorAll("path,circle,ellipse").forEach((n) => {
    if (n.getAttribute("stroke") !== OUT || n.closest("defs,clipPath,pattern")) return;
    const w = +n.getAttribute("stroke-width") || 1;
    if (w < 1.4) return;
    const seed = (k++ * 2.399) % 6.283;
    const d = brushShape(n, w, seed);
    if (!d) return;
    const twin = el("path", { d, fill: OUT, "pointer-events": "none" }, n.parentNode);
    n.parentNode.insertBefore(twin, n.nextSibling);
    items.push({ n, twin, sig: inkSig(n), op: n.getAttribute("opacity"), kind: "ink", w });
  });
  // 2. hatching: the ruled pattern fill becomes Rough.js hachure, drawn with a wobbling pen
  if (opts.hatch !== false) {
    const gen = ROUGH.generator();
    world.querySelectorAll("path,rect").forEach((n) => {
      if (!/-hatch\)/.test(n.getAttribute("fill") || "") || n.closest("defs,pattern")) return;
      const sd = 1 + (k++ % 97);
      const R = (a) => +n.getAttribute(a) || 0;
      const src =
        n.tagName === "rect"
          ? `M${R("x")},${R("y")} h${R("width")} v${R("height")} h${-R("width")} Z`
          : n.getAttribute("d");
      const dr = gen.path(src, {
        seed: sd,
        roughness: 1.6,
        bowing: 1.4,
        stroke: "none",
        fill: OUT,
        fillStyle: "hachure",
        hachureAngle: -52,
        hachureGap: 12,
        fillWeight: 1.7,
      });
      const g = el(
        "g",
        {
          opacity: (+(n.getAttribute("opacity") || 1) * 0.34).toFixed(3),
          "pointer-events": "none",
        },
        n.parentNode,
      );
      n.parentNode.insertBefore(g, n.nextSibling);
      gen.toPaths(dr).forEach((p) =>
        el(
          "path",
          {
            d: p.d,
            fill: "none",
            stroke: p.stroke,
            "stroke-width": p.strokeWidth,
            "stroke-linecap": "round",
          },
          g,
        ),
      );
      items.push({ n, twin: g, sig: inkSig(n), kind: "hatch" });
    });
  }
  // per frame: show the inked twin while its source still has the shape it was inked from
  const sync = () =>
    items.forEach((it) => {
      const same = inkSig(it.n) === it.sig;
      it.twin.style.display = same ? "" : "none";
      if (it.kind === "ink") {
        it.n.setAttribute("stroke-opacity", same ? 0 : 1);
        if (same) it.twin.setAttribute("opacity", it.n.getAttribute("opacity") ?? 1);
      } else it.n.style.display = same ? "none" : "";
    });
  sync();
  return sync;
}

// ---- morphs: flubber between two closed shapes (cached), and a plain number-lerp for matching open paths
const MORPHS = new Map();
function morph(a, b, u) {
  if (u <= 0) return a;
  if (u >= 1) return b;
  const key = a + "|" + b;
  if (!MORPHS.has(key)) MORPHS.set(key, FLUBBER.interpolate(a, b, { maxSegmentLength: 4 }));
  return MORPHS.get(key)(u);
}
function lerpD(a, b, u) {
  const ta = a.match(/[A-Za-z]|-?[\d.]+(?:e-?\d+)?/g) || [],
    tb = b.match(/[A-Za-z]|-?[\d.]+(?:e-?\d+)?/g) || [];
  if (
    ta.length !== tb.length ||
    ta.some((x, i) => isNaN(x) !== isNaN(tb[i]) || (isNaN(x) && x !== tb[i]))
  )
    return u < 0.5 ? a : b;
  return ta.map((x, i) => (isNaN(x) ? x : (+x + (+tb[i] - +x) * u).toFixed(2))).join(" ");
}
