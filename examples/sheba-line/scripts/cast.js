/* eslint-disable no-unused-vars -- inlined by build.py */
// ---------- the cast of the Sheba film, on the Yekuno rig
Object.assign(COSTUMES, {
  // Makeda, Queen of Sheba: white kemis to the ankle with a purple-gold-green tibeb, crimson cloak edged in gold,
  // shuruba braids, gold diadem, earrings
  makeda: {
    skin: "#7a4628",
    tunic: "#f3ead8",
    skirt: 160,
    tibeb: ["#6a2a7a", "#d9a43a", "#2f7a4f"],
    cloak: "#8a2030",
    cloakEdge: "#d9a840",
    sash: "#d9a43a",
    hair: "shuruba",
    hairC: "#1a100c",
    beard: "none",
    beardC: "#1a100c",
    age: 0.2,
    sleeves: "long",
    legs: "skin",
    feet: "#6a4020",
    crown: "queen",
    fem: true,
  },
  // Solomon: deep blue robe with a gold hem, crimson mantle, dark long beard, gold crown of seven points
  solomon: {
    skin: "#a8704a",
    tunic: "#2c3f7a",
    skirt: 158,
    tibeb: ["#d9a43a", "#f3ead8", "#d9a43a"],
    cloak: "#7a1f2a",
    cloakEdge: "#d9a840",
    sash: "#d9a43a",
    hair: "short",
    hairC: "#2a1a12",
    beard: "grey",
    beardC: "#2a1a12",
    age: 0.5,
    sleeves: "long",
    legs: "skin",
    feet: "#5a3820",
    crown: "sol",
  },
  // Menelik, grown: white kemis with the tibeb, blue cloak, red sash, natural hair, a young beard
  menelik: {
    skin: "#83502f",
    tunic: "#ece3cf",
    skirt: 128,
    tibeb: TIBEB,
    cloak: "#1f4a7a",
    cloakEdge: "#d9a840",
    sash: "#8a2a22",
    hair: "afro",
    hairC: "#1c120e",
    beard: "short",
    beardC: "#1c120e",
    age: 0,
    sleeves: "long",
    legs: "skin",
    feet: "#5a3a22",
  },
  // Tamrin the merchant: ochre robe, brown travelling cloak, white turban, black beard
  tamrin: {
    skin: "#8a5432",
    tunic: "#c27a3a",
    skirt: 150,
    tibeb: ["#6a3a1e", "#e9dcc2", "#6a3a1e"],
    cloak: "#6a3a1e",
    cloakEdge: "#c9a060",
    sash: "#e9dcc2",
    hair: "turban",
    hairC: "#efe6d2",
    beard: "black",
    beardC: "#1e1612",
    age: 0.5,
    sleeves: "long",
    legs: "skin",
    feet: "#4a3020",
  },
});

// ---------- a camel in profile facing right, feet on y=0, hump about 230 up; a silhouette with a lit rim.
// ph 0..1 walk phase; rider: draws a cloaked rider on the hump; load: bundles
function camel(parent, defs, L, col = "#2a1a1e", opts = {}) {
  const g = grp(parent);
  const legsG = grp(g),
    bodyG = grp(g);
  const legs = [0, 1, 2, 3].map(() =>
    el(
      "path",
      {
        fill: "none",
        stroke: col,
        "stroke-width": 13,
        "stroke-linecap": "round",
        "stroke-linejoin": "round",
      },
      legsG,
    ),
  );
  const bodyD =
    "M-92,-150 C-100,-190 -70,-226 -30,-232 C-6,-262 30,-262 44,-232 C66,-224 84,-206 90,-182 C100,-196 112,-228 120,-262 C124,-282 140,-292 158,-288 C172,-284 180,-276 182,-268 C176,-266 166,-266 160,-264 C150,-236 138,-196 124,-162 C110,-140 80,-132 60,-136 C20,-128 -40,-128 -70,-134 C-84,-136 -92,-142 -92,-150 Z";
  shape(bodyG, bodyD, col, { w: 0 });
  // tail
  line(bodyG, "M-90,-160 C-104,-150 -108,-128 -104,-112", col, 6);
  const rimP = L.rimOn ? rim(bodyG, defs, bodyD, L.rim, L.ang, 4, 0.75) : null;
  if (opts.load) {
    shape(bodyG, "M-70,-200 C-66,-232 -20,-240 -6,-212 C-4,-180 -60,-176 -70,-200 Z", col, {
      w: 0,
    });
    shape(bodyG, "M14,-214 C22,-246 66,-240 66,-210 C62,-184 20,-186 14,-214 Z", col, { w: 0 });
  }
  if (opts.rider) {
    const rd =
      "M-14,-244 C-18,-290 -6,-318 8,-324 C4,-338 12,-350 24,-348 C36,-346 40,-334 34,-324 C46,-316 52,-290 46,-246 Z";
    shape(bodyG, rd, col, { w: 0 });
    if (opts.crown)
      shape(bodyG, "M14,-350 L16,-364 L22,-356 L28,-366 L32,-350 Z", "#e3b54c", { w: 1.6 });
    if (L.rimOn) rim(bodyG, defs, rd, L.rim, L.ang, 3, 0.7);
  }
  const api = {
    g,
    set(P) {
      const ph = P.ph || 0;
      const hips = [
        [-56, -146, 0],
        [-40, -146, 0.5],
        [70, -146, 0.25],
        [86, -146, 0.75],
      ];
      hips.forEach(([hx, hy, off], i) => {
        const a = Math.sin((ph + off) * Math.PI * 2),
          b = Math.cos((ph + off) * Math.PI * 2);
        const fx = hx + a * 26,
          fy = -Math.max(0, b) * 16;
        const kx = (hx + fx) / 2 + (i < 2 ? -10 : 8),
          ky = -76 - Math.max(0, b) * 10;
        legs[i].setAttribute(
          "d",
          `M${hx},${hy} L${kx.toFixed(1)},${ky.toFixed(1)} L${fx.toFixed(1)},${fy.toFixed(1)}`,
        );
        legs[i].setAttribute("opacity", i % 2 ? 0.8 : 1);
      });
      const bob = Math.abs(Math.sin(ph * Math.PI * 2)) * 4;
      bodyG.setAttribute("transform", `translate(0,${-bob.toFixed(2)})`);
      g.setAttribute(
        "transform",
        `translate(${(P.x || 0).toFixed(1)},${(P.y || 0).toFixed(1)}) scale(${((P.s || 1) * (P.dir || 1)).toFixed(3)},${(P.s || 1).toFixed(3)})`,
      );
    },
  };
  return api;
}

// ---------- plate track: anchor position at film-local time t -> [x, y, pxPerMetre]
function anchorAt(TRACK, name, t) {
  const a = TRACK.anchors[name];
  const f = clamp(t * TRACK.fps, 0, a.length - 1);
  const i = Math.floor(f),
    j = Math.min(a.length - 1, i + 1),
    r = f - i;
  return [
    lerp(a[i][0], a[j][0], r),
    lerp(a[i][1], a[j][1], r),
    lerp(a[i][2], a[j][2], r),
    lerp(a[i][3] ?? 0, a[j][3] ?? 0, r),
  ];
}
// a person of `height` metres standing on an anchor: rig scale (the rig's figure is ~340 units tall)
const RIGH = 340;
function onAnchor(TRACK, name, t, height = 1.75, dx = 0) {
  const [x, y, ppm] = anchorAt(TRACK, name, t);
  return { x: x + dx * ppm, y, s: (ppm * height) / RIGH };
}

// silhouettes against a bright sky: near-black costumes with a warm rim
LIGHTS.sil = {
  ang: 170,
  key: [0.2, 0.15, 0.17],
  amb: [0.13, 0.1, 0.12],
  rim: "#ffc890",
  rimOn: true,
};
LIGHTS.silMoon = {
  ang: -150,
  key: [0.16, 0.17, 0.24],
  amb: [0.1, 0.1, 0.16],
  rim: "#b8cbff",
  rimOn: true,
};
LIGHTS.lamp = {
  ang: -30,
  key: [1.12, 0.84, 0.6],
  amb: [0.36, 0.26, 0.3],
  rim: "#ffc070",
  rimOn: true,
};

// position along a chain of anchors (crest0..crestN) at fractional index u, at time t
function chainAt(TRACK, prefix, u, t) {
  const n = Object.keys(TRACK.anchors).filter((k) => k.startsWith(prefix)).length;
  const uu = clamp(u, 0, n - 1),
    i = Math.min(n - 2, Math.floor(uu)),
    r = uu - i;
  const a = anchorAt(TRACK, prefix + i, t),
    b = anchorAt(TRACK, prefix + (i + 1), t);
  return [lerp(a[0], b[0], r), lerp(a[1], b[1], r), lerp(a[2], b[2], r)];
}
// a five-point star path, for flubber morphs
function starD(cx, cy, r, k = 0.45, n = 5) {
  const p = [];
  for (let i = 0; i < n * 2; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / n,
      rr = i % 2 ? r * k : r;
    p.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]);
  }
  return "M" + p.map((q) => q[0].toFixed(1) + "," + q[1].toFixed(1)).join(" L") + " Z";
}
// a question mark as one closed outline (perfect-freehand around a hook)
function questionD(cx, cy, s) {
  const pts = [];
  for (let i = 0; i <= 14; i++) {
    const a = Math.PI * (1.1 - (i / 14) * 1.55);
    pts.push([cx + Math.cos(a) * 26 * s, cy - 30 * s - Math.sin(a) * 26 * s]);
  }
  pts.push([cx + 2 * s, cy - 2 * s], [cx, cy + 14 * s]);
  return pfPath(pts, { size: 11 * s, thinning: 0.2, start: { taper: 0 }, end: { taper: 0 } });
}

// the plate's skyline (detected from the rendered frames) at screen x, time t
function skyAt(TRACK, x, t) {
  const S = TRACK.sky;
  if (!S) return 900;
  const fr = S.frames[clamp(Math.round(t * TRACK.fps), 0, S.frames.length - 1)];
  const u = clamp(x / S.step, 0, fr.length - 1),
    i = Math.min(fr.length - 2, Math.floor(u));
  return lerp(fr[i], fr[i + 1], u - i);
}

// wind ripples on a dune face below the skyline: freehand strokes that slide with the camera (parallax from a tracked
// near anchor; lines lower in frame are nearer and move more)
function ripples(parent, seed, n, col, hi, opts = {}) {
  const R = rng(seed);
  const g = grp(parent);
  // the face darkens toward the viewer (multiply), so the slope reads
  const shade = opts.shade
    ? el(
        "path",
        {
          fill: lin(
            defsOf(parent.ownerSVGElement || parent),
            [
              [0, opts.shade, 0],
              [1, opts.shade, 0.5],
            ],
            0,
            0,
            0,
            1,
          ),
          style: "mix-blend-mode:multiply",
        },
        g,
      )
    : null;
  const rs = [];
  for (let i = 0; i < n; i++) {
    const v = R(); // 0 = at the skyline, 1 = bottom of frame
    rs.push({
      u: -700 + R() * 2500,
      v: v * v,
      len: 60 + R() * 200,
      tilt: (R() - 0.5) * 0.12,
      dark: el("path", { fill: col, opacity: opts.op || 0.3 }, g),
      lite: el("path", { fill: hi, opacity: (opts.op || 0.3) * 0.8 }, g),
    });
  }
  return {
    g,
    set(TRACK, t, anchor) {
      const a0 = anchorAt(TRACK, anchor, 0),
        a = anchorAt(TRACK, anchor, t);
      const shift = a[0] - a0[0];
      if (shade) {
        let d = "M-10,1930";
        for (let x = -10; x <= 1090; x += 60) d += ` L${x},${skyAt(TRACK, x, t).toFixed(1)}`;
        shade.setAttribute("d", d + " L1090,1930 Z");
      }
      rs.forEach((r) => {
        const sky = skyAt(TRACK, 540, t);
        const y = sky + 40 + r.v * (1920 - sky - 40);
        const k = 0.35 + 1.6 * r.v;
        const span = 2500;
        const x = -700 + ((((r.u + shift * k + 700) % span) + span) % span);
        const top = skyAt(TRACK, x, t);
        if (y < top + 24) {
          r.dark.setAttribute("d", "");
          r.lite.setAttribute("d", "");
          return;
        }
        const L = r.len * (0.5 + r.v * 1.4),
          w = 2 + r.v * 6;
        const pts = [];
        for (let j = 0; j <= 10; j++) {
          const q = j / 10;
          pts.push([
            x + (q - 0.5) * L,
            y + (q - 0.5) * L * r.tilt - Math.sin(q * Math.PI) * L * 0.06,
          ]);
        }
        r.dark.setAttribute("d", pfPath(pts, { size: w, thinning: 0.7 }));
        r.lite.setAttribute(
          "d",
          pfPath(
            pts.map(([px, py]) => [px, py - w * 0.9]),
            { size: w * 0.6, thinning: 0.7 },
          ),
        );
      });
    },
  };
}
