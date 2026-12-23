/* eslint-disable */ // a fragment of film.js: tools/assemble.py joins it to the shared engine and drops this line; film.js is linted whole
// drawing in a page's own texture pixels: on the table, or inside the lens
function onItem(c, cam, k, fn) {
  const it = IT[k],
    o = w2s(it.c, cam),
    s = cam.z * it.k;
  c.save();
  c.translate(o[0], o[1]);
  c.rotate(cam.th + (it.r * Math.PI) / 180);
  c.scale(s, s);
  c.translate(-it.size[0] / 2, -it.size[1] / 2);
  fn(1 / s);
  c.restore();
}
function onItemLens(c, st, k, fn) {
  const it = IT[k],
    o = int2s(it.c, st),
    s = st.S * it.k;
  c.save();
  c.translate(o[0], o[1]);
  c.rotate(st.cam.th + (it.r * Math.PI) / 180);
  c.scale(s, s);
  c.translate(-it.size[0] / 2, -it.size[1] / 2);
  fn(1 / s);
  c.restore();
}

// world-anchored item tags: number, short title, identifier
const TP = "zenodo.18285856",
  FE = "zenodo.18318206",
  FT = "zenodo.18318395",
  CC = "zenodo.18317798",
  PCH = "zenodo.18318703";
const TAGS = [
  ["fall", 0.0, "01", "Demmeksa, Transitional Period, p. 10", TP],
  ["title", T.n03, "02", "Transitional Period, title record", "CC BY 4.0"],
  ["happy", T.n05, "03", "Transitional Period, p. 9", TP],
  ["conf", T.n07, "04", "Transitional Period, p. 12", TP],
  ["table", T.n09, "05", "Transitional Period, p. 15", TP],
  ["charter", T.n10, "06", "Transitional Period, p. 13", TP],
  ["withdraw", T.n11, "07", "Transitional Period, p. 29", TP],
  ["chaos", T.n14, "08", "Transitional Period, p. 22", TP],
  ["art8", T.n16, "09", "Conceptual Challenges, p. 11", CC],
  ["art39", T.n18, "10", "Features of Ethiopian Federalism, p. 21", FT],
  ["nine", T.n19, "11", "Federalism and Ethiopian Federalism, p. 27", FE],
  ["cct", T.n22, "12", "Conceptual Challenges, title record", "CC BY 4.0"],
  ["gadaa", T.n25, "13", "Conceptual Challenges, p. 19", CC],
  ["hof", T.n26, "14", "Features of Ethiopian Federalism, p. 14", FT],
  ["addis", T.n28, "15", "Practical Challenges, PDF p. 3", PCH],
  ["borders", T.n29, "16", "Practical Challenges, PDF p. 5", PCH],
  ["acme", T.n30, "17", "Practical Challenges, PDF p. 14", PCH],
  ["trans", T.n32, "18", "Practical Challenges, PDF p. 16", PCH],
];
function tableTags(c, t, st) {
  const cam = st.cam;
  for (const [k, t0, no, ti, id] of TAGS) {
    const it = IT[k],
      a =
        eo(seg(t, t0 + 0.4, t0 + 0.9)) *
        (1 - seg(t, T.n34 - 0.2, T.n34 + 0.3)) *
        (1 - seg(t, OFF - 0.3, OFF));
    if (a <= 0) continue;
    const p = w2s(toW(it, [0, -26 / it.k]), cam);
    c.save();
    c.translate(p[0], p[1]);
    c.rotate(cam.th + (it.r * Math.PI) / 180);
    const sc = clamp(cam.z / 0.45, 0.42, 1.25);
    c.scale(sc, sc);
    c.globalAlpha = a;
    text(c, null, no, 0, 0, "500 22px PM", SIG);
    text(c, null, ti, 40, 0, "500 21px PS", INK);
    c.font = "500 21px PS";
    const w1 = c.measureText(ti).width;
    text(c, null, id, 40 + w1 + 16, 0, "400 18px PM", "rgba(21,23,26,0.62)");
    c.restore();
  }
}
function tracker(c, t) {
  for (const s of SECT) {
    const k = eo(seg(t, s.t0, s.t0 + 0.5)),
      out = seg(t, s.t1, s.t1 + 0.4);
    if (k <= 0 || out >= 1) continue;
    const x = 56,
      y = 48;
    c.save();
    c.globalAlpha = 1 - out;
    c.font = "500 26px PS";
    const tw = c.measureText(s.txt).width,
      w = tw + 60 + 76;
    wipe(c, x - 4, y - 4, w + 8, 72, k);
    plate(c, x, y, w, 64, 1.1);
    c.fillStyle = SIG;
    c.fillRect(x, y, 3, 64);
    text(c, `sec-${s.no}`, s.no, x + 28, y + 42, "500 26px PM", "#8fa0ff");
    text(c, `sec-${s.no}-t`, s.txt, x + 76, y + 42, "500 26px PS", WHITE);
    c.restore();
  }
}

// the era strip: 1550-2030, each dated event dropped on the line as the voice reaches it
function eraStrip(c, t) {
  const k = eo(seg(t, STRIP.t0, STRIP.t0 + 0.5)),
    out = seg(t, STRIP.t1, STRIP.t1 + 0.4);
  if (k <= 0 || out >= 1) return;
  const x = 56,
    y = 128,
    w = 600,
    h = 180,
    a0 = x + 40,
    a1 = x + w - 40,
    ay = y + 92;
  const X = (yr) => a0 + ((yr - ERA_Y0) / ERA_SPAN) * (a1 - a0);
  c.save();
  c.globalAlpha = 1 - out;
  wipe(c, x - 4, y - 4, w + 8, h + 8, k);
  plate(c, x, y, w, h, 1.1);
  c.fillStyle = SIG;
  c.fillRect(x, y, 3, h);
  text(c, "era-h", "THE YEARS · 1988–2028", x + 28, y + 42, "500 20px PM", "#a9b6ff");
  line(c, [a0, ay], [a1, ay], 2, "rgba(250,250,247,0.35)");
  for (let yr = 1990; yr <= 2020; yr += 10) {
    line(c, [X(yr), ay - 7], [X(yr), ay + 7], 2, "rgba(250,250,247,0.35)");
    text(c, `era-y${yr}`, String(yr), X(yr), ay + 32, "400 17px PM", DIMW, { align: "center" });
  }
  const cur = curEra(t);
  ERA.forEach((e, i) => {
    if (t < e[2]) return;
    const a = eo(seg(t, e[2], e[2] + 0.35)),
      on = i === cur;
    c.save();
    c.globalAlpha *= a;
    c.fillStyle = on ? WHITE : "rgba(143,160,255,0.75)";
    c.beginPath();
    c.arc(X(e[0]), ay, on ? 8 : 5, 0, Math.PI * 2);
    c.fill();
    if (on) {
      c.strokeStyle = SIG;
      c.lineWidth = 3;
      c.beginPath();
      c.arc(X(e[0]), ay, 14 * (0.6 + 0.4 * a), 0, Math.PI * 2);
      c.stroke();
    }
    c.restore();
  });
  if (cur >= 0) {
    const e = ERA[cur],
      a = eo(seg(t, e[2], e[2] + 0.35));
    c.save();
    c.globalAlpha *= a;
    text(c, "era-v", String(Math.floor(e[0])), x + 28, y + h - 20, "500 22px PM", "#8fa0ff");
    text(c, "era-t", e[1], x + 104, y + h - 20, "500 23px PS", WHITE);
    c.restore();
  }
  c.restore();
}

// marks on the pages (world-anchored; hidden under the loupe): a pen line under each lit line
function tableMarks(c, t, st) {
  const cam = st.cam;
  for (const pa of PAS) {
    if (DIVES.some((d) => d.pa === pa && t > d.drop - 0.4 && t < d.lift + 0.4)) continue;
    if (t < pa.t0 || t > pa.end + 0.8) continue;
    const ps = litP(pa, t),
      a = 1 - seg(t, pa.end, pa.end + 0.8);
    onItem(c, cam, pa.k, (px) => {
      c.globalAlpha = a;
      pa.b.forEach((q, i) => {
        if (ps[i] > 0) line(c, [q[0], q[3] + 6], [lerp(q[0], q[2], ps[i]), q[3] + 6], 3.5 * px);
      });
    });
  }
}

// a card whose rows appear one by one at their own times (screen right)
function listCard(c, t, o) {
  const k = eo(seg(t, o.t0, o.t0 + 0.5)),
    out = seg(t, o.t1, o.t1 + 0.4);
  if (k <= 0 || out >= 1) return;
  const rh = o.rh || 70,
    w = o.w || 750;
  const h = 92 + o.rows.length * rh + (o.foot ? 80 : 0) + 44;
  const x = o.x ?? 1120,
    y = o.y ?? 74;
  c.save();
  c.globalAlpha = 1 - out;
  wipe(c, x - 4, y - 4, w + 8, h + 8, k);
  plate(c, x, y, w, h, 1.1);
  c.fillStyle = SIG;
  c.fillRect(x, y, 3, h);
  text(c, `${o.id}-h`, o.head, x + 30, y + 52, "500 22px PM", "#a9b6ff");
  const cur = o.rows.filter((r) => t >= r[1]).length - 1;
  o.rows.forEach(([s, ti, sub], i) => {
    const a = eo(seg(t, ti, ti + 0.35));
    if (a <= 0) return;
    const yy = y + 92 + i * rh,
      on = o.hl !== false && i === cur && t < (o.hlEnd ?? o.t1);
    c.save();
    c.globalAlpha = (1 - out) * a * (on || o.hl === false ? 1 : 0.72);
    if (on) {
      c.fillStyle = "rgba(46,75,255,0.35)";
      c.fillRect(x + 12, yy - 4, w - 24, rh - 8);
      c.fillStyle = SIG;
      c.fillRect(x + 12, yy - 4, 5, rh - 8);
    }
    text(c, `${o.id}-${i}`, s, x + 36, yy + (sub ? 28 : 40), o.font || "500 28px PS", WHITE);
    if (sub) text(c, `${o.id}-s${i}`, sub, x + 36, yy + 56, "400 21px PS", DIMW);
    c.restore();
  });
  if (o.foot) {
    const e = eo(seg(t, o.foot[1], o.foot[1] + 0.4));
    if (e > 0) {
      c.save();
      c.globalAlpha = (1 - out) * e;
      const yy = y + 92 + o.rows.length * rh + 8;
      c.fillStyle = SIG;
      c.beginPath();
      c.roundRect(x + 30, yy, w - 60, 58, 3);
      c.fill();
      text(c, `${o.id}-f`, o.foot[0], x + 52, yy + 38, "500 25px PS", WHITE);
      c.restore();
    }
  }
  if (o.src) text(c, `${o.id}-src`, o.src, x + 30, y + h - 20, "400 18px PM", DIMW);
  c.restore();
}

// what the record shows, and where it comes from (the whole table)
const SRC = [
  ["Demmeksa, The Ethiopian Federation (2018): five chapters", "CC BY 4.0"],
  ["Transitional Period · Federalism and Ethiopian Federalism", "zenodo.18285856 · 18318206"],
  ["Features · Conceptual Challenges · Practical Challenges", "18318395 · 18317798 · 18318703"],
  ["items marked general history are not from these chapters", "as of 2026"],
];
function summary(c, t) {
  const t0 = T.n34 + 0.2;
  const k = eo(seg(t, t0, t0 + 0.6)),
    out = seg(t, OFF - 0.35, OFF);
  if (k <= 0 || out >= 1) return;
  const x = 470,
    y = 110,
    w = 980,
    h = 800;
  c.save();
  c.globalAlpha = 1 - out;
  wipe(c, x - 4, y - 4, w + 8, h + 8, k);
  plate(c, x, y, w, h, 1.15);
  c.fillStyle = SIG;
  c.fillRect(x, y, 4, h);
  text(c, "su-h", "THE RECORD · SIX PARTS", x + 50, y + 66, "500 24px PM", "#a9b6ff");
  const ITEMS = [
    ["assemblies and a law", "assemblies"],
    ["wars of expansion, on every side", "wars"],
    ["kingdoms and a conquest", "kingdoms"],
    ["a federation, still being tested", "federation"],
  ];
  ITEMS.forEach(([s, w0], i) => {
    const ti = wt("n34", w0, 0.2 + 0.2 * i) - 0.1,
      a = eo(seg(t, ti, ti + 0.35));
    if (a <= 0) return;
    const yy = y + 140 + i * 64;
    c.save();
    c.globalAlpha = (1 - out) * a;
    c.strokeStyle = "#8fa0ff";
    c.lineWidth = 4;
    c.lineCap = "round";
    c.beginPath();
    c.moveTo(x + 52, yy - 12);
    c.lineTo(x + 64, yy);
    c.lineTo(x + 86, yy - 26);
    c.stroke();
    text(c, `su-${i}`, s, x + 110, yy, "600 38px SF", WHITE);
    c.restore();
  });
  const sy = y + 500;
  line(c, [x + 50, sy - 30], [x + w - 50, sy - 30], 1.5, "rgba(250,250,247,0.25)");
  SRC.forEach(([a1, a2], i) => {
    const a = eo(seg(t, t0 + 1.0 + i * 0.25, t0 + 1.4 + i * 0.25));
    c.save();
    c.globalAlpha = (1 - out) * a;
    text(c, `src-${i}`, a1, x + 50, sy + 14 + i * 42, "500 21px PS", WHITE);
    text(c, `srci-${i}`, a2, x + w - 50, sy + 14 + i * 42, "400 18px PM", DIMW, { align: "right" });
    c.restore();
  });
  const nx = eo(seg(t, E.n34 - 0.2, E.n34 + 0.2));
  if (nx > 0) {
    c.save();
    c.globalAlpha = (1 - out) * nx;
    c.fillStyle = SIG;
    c.beginPath();
    c.roundRect(x + 50, y + h - 96, 520, 58, 3);
    c.fill();
    text(c, "su-next", "THE RECORD · PARTS 1–6 · END", x + 74, y + h - 57, "500 26px PM", WHITE);
    c.restore();
  }
  c.restore();
}

// reading cards (screen right)
const CX = 1120,
  CW = 750;
const HC = "#a9b6ff";
const H_ = (s) => [s, 22, "500 22px PM", HC];
const BIG = (s, z = 44) => [s, z, `600 ${z}px SF`];
const MID = (s, z = 34) => [s, z, `500 ${z}px PS`];
const SUB = (s, z = 22) => [s, z, `400 ${z}px PS`, DIMW];
const GH = "general history";
const CARDS = [
  [
    D.qui.full + 0.3,
    D.qui.rise + 0.3,
    [
      H_("ADDIS ABABA · 28 MAY 1991"),
      BIG("“quietly and abruptly”"),
      SUB("the capital falls without a battle in its streets"),
    ],
    "Transitional Period, p. 10",
    "qui",
  ],
  [
    T.n05 + 1.2,
    E.n05 + 0.5,
    [
      H_("LONDON · MAY 1991"),
      BIG("talks brokered", 42),
      BIG("by the United States", 42),
      SUB("the government and the rebel fronts at one table"),
    ],
    "Transitional Period, pp. 9–10",
    "lon",
  ],
  [
    T.n06 + 0.6,
    E.n06 + 0.5,
    [
      H_("THE AUTHOR'S ARGUMENT"),
      MID("Washington favoured the EPRDF"),
      MID("the OLF: “not happy”"),
      SUB("with the EPRDF taking power alone"),
    ],
    "Transitional Period, p. 9",
    "fav",
  ],
  [
    T.n08 + 0.6,
    E.n08 + 0.5,
    [
      H_("1–5 JULY 1991 · ADDIS ABABA"),
      BIG("500+ delegates"),
      SUB("over thirty organisations"),
      SUB("a precondition: “an ethnic-based organization”"),
    ],
    "Transitional Period, p. 12",
    "cnf",
  ],
  [
    T.n10 + 0.6,
    wt("n10", "proclamation", 0.75) - 0.7,
    [
      H_("THE TRANSITIONAL CHARTER · 22 JULY 1991"),
      BIG("self-determination", 42),
      SUB("Article 2: identity, self-administration,"),
      SUB("and a share in the central government"),
    ],
    "Transitional Period, p. 13",
    "chr",
  ],
  [
    wt("n10", "proclamation", 0.75) - 0.3,
    E.n10 + 0.5,
    [H_("PROCLAMATION 7/1992"), MID("regions drawn on lines"), MID("of language and identity")],
    "Transitional Period, p. 27",
    "pro",
  ],
  [
    T.n11 + 0.6,
    E.n11 + 0.5,
    [
      H_("JUNE 1992"),
      BIG("the OLF withdraws"),
      SUB("alleging harassment by the EPRDF and the OPDO"),
      SUB("after attacks on its camps, the chapter adds"),
    ],
    "Transitional Period, pp. 21, 29",
    "wdr",
  ],
  [
    T.n12 + 0.4,
    E.n12 + 0.5,
    [
      H_("JULY–AUGUST 1992"),
      BIG("20,000+ imprisoned"),
      SUB("OLF members, supporters and sympathisers"),
      SUB("by the author's account"),
    ],
    "Transitional Period, p. 29",
    "imp",
  ],
  [
    T.n13 + 0.4,
    E.n13 + 0.5,
    [
      H_("THE AUTHOR, ON THE OLF"),
      BIG("“the biggest mistake”", 42),
      SUB("in the view, he writes, of most Oromo political elites"),
    ],
    "Transitional Period, p. 29",
    "mst",
  ],
  [
    T.n14 + 0.6,
    E.n14 + 0.5,
    [
      H_("THE OTHER SIDE OF THE LEDGER"),
      MID("without the EPRDF:"),
      MID("“political chaos and civil war”"),
      SUB("HRW, 1992: the only working command structure"),
    ],
    "Transitional Period, p. 22",
    "led",
  ],
  [
    T.n15 + 0.6,
    E.n15 + 0.5,
    [
      H_("THE AUTHOR'S VERDICT · 1991–1995"),
      BIG("“a controlled", 46),
      BIG("political reset”", 46),
      SUB("not a liberal democratic opening"),
    ],
    "Transitional Period, abstract",
    "rst",
  ],
  [
    T.n17 + 0.6,
    E.n17 + 0.5,
    [
      H_("ARTICLE 8"),
      MID("“All sovereign power resides"),
      MID("in the Nations, Nationalities,"),
      MID("and Peoples of Ethiopia.”"),
    ],
    "Conceptual Challenges, p. 11",
    "a8",
  ],
  [
    D.a39.full + 0.3,
    D.a39.rise + 0.3,
    [
      H_("ARTICLE 39(1)"),
      MID("“an unconditional right"),
      MID("to self-determination,"),
      BIG("including the right to secession”", 38),
    ],
    "Features of Ethiopian Federalism, p. 21",
    "a39",
  ],
  [
    T.n19 + 0.6,
    E.n19 + 0.5,
    [
      H_("1995"),
      BIG("nine regional states", 42),
      SUB("and two cities: Addis Ababa, Dire Dawa"),
      SUB("“settlement patterns, language, identity, and consent”"),
    ],
    "Federalism and Ethiopian Federalism, p. 27",
    "nin",
  ],
  [
    T.n20 + 0.4,
    E.n20 + 0.5,
    [
      H_("OROMIA"),
      BIG("the largest state"),
      MID("Afaan Oromo, written in Qubee"),
      SUB("a Latin-based alphabet"),
    ],
    GH,
    "oro",
  ],
  [
    D.ndr.full + 0.3,
    D.ndr.rise + 0.3,
    [
      H_("THE AUTHOR'S TERM"),
      BIG("national diversity", 42),
      BIG("recognition federalism", 42),
      SUB("nations as “sovereign political subjects”"),
    ],
    "Conceptual Challenges, abstract",
    "ndr",
  ],
  [
    T.n25 + 0.6,
    E.n25 + 0.5,
    [
      H_("OLD ROOTS, IN THE AUTHOR'S VIEW"),
      MID("the Oromo: Gadaa,"),
      MID("“purely republican and limited”"),
      SUB("the Amhara and the Tigray: “great” nations too"),
    ],
    "Conceptual Challenges, p. 19",
    "roo",
  ],
  [
    T.n27 + 0.4,
    E.n27 + 0.5,
    [
      H_("THE HOUSE OF FEDERATION"),
      MID("“not interested in crosschecking"),
      MID("the breach of the Constitution”"),
      SUB("filled from the ruling party, the author argues"),
    ],
    "Features of Ethiopian Federalism, p. 14",
    "hfq",
  ],
  [
    T.n28 + 0.6,
    E.n28 + 0.5,
    [
      H_("ADDIS ABABA · FINFINNEE"),
      MID("the author: “the majority”"),
      MID("of residents are Amhara"),
      SUB("2007 census: Amhara about 47%, the largest group"),
    ],
    "Practical Challenges, PDF p. 3 · census: general history",
    "add",
  ],
  [
    T.n30 + 0.6,
    E.n30 + 0.5,
    [
      H_("ARTICLE 39, AS HE READS IT"),
      BIG("“acme of political rights”", 40),
      SUB("most nations want self-determination"),
      SUB("inside the federation, he argues"),
    ],
    "Practical Challenges, PDF p. 14",
    "acm",
  ],
  [
    T.n31 + 0.3,
    E.n31 + 0.6,
    [H_("THE CORE STATE"), BIG("Oromia"), SUB("“can make or break the Ethiopian Federation”")],
    "Practical Challenges, PDF p. 14",
    "cor",
  ],
  [
    D.trn.full + 0.3,
    D.trn.rise + 0.3,
    [
      H_("THE TEST, AS HE SET IT IN 2018"),
      MID("“no constitution has ever"),
      MID("transcended the regime"),
      MID("that introduced it”"),
    ],
    "Practical Challenges, PDF p. 16",
    "trn",
  ],
];

// ---------------- the map sheet (world-anchored, drawn over the table) ----------------
const KC = "#2e4bff", // the federal state, its cities
  OC = "#b45309"; // Oromia
const CITY = new Set(["Addis Ababa", "Dire Dawa"]);
const sceneDimAt = (t) =>
  0.4 * ss(seg(t, E.n04 + 0.2, E.n04 + 0.8)) * (1 - ss(seg(t, T.n05 + 0.3, T.n05 + 0.9))) +
  0.32 * ss(seg(t, T.n34, T.n34 + 0.6)) * (1 - ss(seg(t, OFF - 0.3, OFF)));
function halo(c, s, x, y, font, col, align = "left") {
  c.font = font;
  c.textAlign = align;
  c.lineJoin = "round";
  c.strokeStyle = "rgba(244,240,231,0.92)";
  c.lineWidth = 9;
  c.strokeText(s, x, y);
  c.fillStyle = col;
  c.fillText(s, x, y);
  c.textAlign = "left";
}
function mDot(c, lon, lat, a, col, label, dx = 18, dy = 12, align = "left", font = "500 38px PS") {
  if (a <= 0) return;
  const p = mapL(lon, lat);
  c.save();
  c.globalAlpha *= a;
  c.fillStyle = col;
  c.beginPath();
  c.arc(p[0], p[1], 10 + 8 * (1 - a), 0, Math.PI * 2);
  c.fill();
  if (label) halo(c, label, p[0] + dx, p[1] + dy, font, col, align);
  c.restore();
}
function mText(c, s, lon, lat, a, col, font = "500 34px PS", align = "left") {
  if (a <= 0) return;
  const p = mapL(lon, lat);
  c.save();
  c.globalAlpha *= a;
  halo(c, s, p[0], p[1], font, col, align);
  c.restore();
}
function mEll(c, lon, lat, rx, ry, col, fill, dash, a, lw = 5) {
  if (a <= 0) return;
  const p = mapL(lon, lat);
  c.save();
  c.globalAlpha *= a;
  c.beginPath();
  c.ellipse(p[0], p[1], rx * MAP.S, ry * MAP.S, 0, 0, Math.PI * 2);
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (col) {
    c.setLineDash(dash || []);
    c.strokeStyle = col;
    c.lineWidth = lw;
    c.stroke();
    c.setLineDash([]);
  }
  c.restore();
}
const grow = (t, t0, d = 1.6) => ss(seg(t, t0, t0 + d));
const fadeIn = (t, t0) => eo(seg(t, t0, t0 + 0.45));
function drawMap(c, t, st) {
  const cam = st.cam,
    z = cam.z,
    o = w2s(MAP.c, cam),
    R = 1150 * z;
  if (o[0] + R < 0 || o[0] - R > W || o[1] + R < 0 || o[1] - R > H) return;
  const L = lightAt(t),
    hw2 = MAP.w / 2,
    hh = MAP.h / 2;
  c.save();
  c.translate(o[0], o[1]);
  c.rotate(cam.th + (MAP.r * Math.PI) / 180);
  c.scale(z, z);
  // the sheet, with its shadow on the table
  c.save();
  c.shadowColor = "rgba(0,0,0,0.30)";
  c.shadowBlur = 26;
  c.shadowOffsetY = 10;
  const pl = Math.round(244 * L),
    pl2 = Math.round(240 * L),
    pl3 = Math.round(231 * L);
  c.fillStyle = `rgb(${pl},${pl2},${pl3})`;
  c.fillRect(-hw2, -hh, MAP.w, MAP.h);
  c.restore();
  // the map frame
  const f0 = mapL(32.7, 17.5),
    f1 = mapL(47.8, 1.7);
  c.save();
  c.beginPath();
  c.rect(f0[0], f0[1], f1[0] - f0[0], f1[1] - f0[1]);
  c.clip();
  c.fillStyle = "#d6e0e5";
  c.fillRect(f0[0], f0[1], f1[0] - f0[0], f1[1] - f0[1]);
  c.beginPath();
  for (const ring of HORN_LAND)
    ring.forEach((p, i) => (i ? c.lineTo(...mapL(p[0], p[1])) : c.moveTo(...mapL(p[0], p[1]))));
  c.fillStyle = "#f2ede1";
  c.fill("evenodd");
  c.strokeStyle = "rgba(40,44,48,0.75)";
  c.lineWidth = 2.6;
  c.stroke();
  // lakes (outlines approximate)
  mEll(c, 37.3, 12.0, 0.3, 0.36, "rgba(40,44,48,0.6)", "#d6e0e5", null, 1, 2);
  mEll(c, 36.05, 3.6, 0.16, 1.0, "rgba(40,44,48,0.6)", "#d6e0e5", null, 1, 2);
  // graticule
  c.strokeStyle = "rgba(40,60,80,0.14)";
  c.lineWidth = 1.5;
  for (let lo = 35; lo <= 45; lo += 5) {
    c.beginPath();
    c.moveTo(...mapL(lo, 17.5));
    c.lineTo(...mapL(lo, 1.7));
    c.stroke();
  }
  for (let la = 5; la <= 15; la += 5) {
    c.beginPath();
    c.moveTo(...mapL(32.7, la));
    c.lineTo(...mapL(47.8, la));
    c.stroke();
  }
  const sea = "italic 400 34px SF";
  mText(c, "Red Sea", 41.2, 14.9, 1, "rgba(50,80,100,0.75)", sea);
  mText(c, "Gulf of Aden", 45.0, 12.35, 1, "rgba(50,80,100,0.75)", sea);
  mText(c, "Indian Ocean", 47.6, 3.0, 1, "rgba(50,80,100,0.75)", sea, "right");
  mText(c, "ARABIA", 44.6, 15.2, 1, "rgba(40,44,48,0.45)", "500 30px PM");
  mText(c, "L. Tana", 36.9, 12.0, 1, "rgba(50,80,100,0.8)", "italic 400 26px SF", "right");
  // layers
  // Eritrea, independent from 1993
  const ea = fadeIn(t, ML.eri);
  mText(c, "ERITREA", 38.6, 15.75, ea, "rgba(40,44,48,0.55)", "500 30px PM", "center");
  mText(c, "independent, 1993", 38.6, 15.3, ea, "rgba(40,44,48,0.55)", "400 24px PS", "center");
  // the nine states and two cities, laid down one by one; Oromia warms when it is named
  const RN = Object.keys(ETH);
  const FILL = [
    "#e7dcc6",
    "#dfe4cf",
    "#eadad0",
    "#d9e0e6",
    "#e4dae6",
    "#dde7d8",
    "#efe3c8",
    "#ebe3d3",
  ];
  const omA = grow(t, ML.oromia, 0.8);
  RN.forEach((nm, i) => {
    const a = fadeIn(t, CITY.has(nm) ? ML.cities : ML.regs + i * 0.13);
    if (a <= 0) return;
    c.save();
    c.globalAlpha *= a;
    c.beginPath();
    for (const ring of ETH[nm])
      ring.forEach((p, j) => (j ? c.lineTo(...mapL(p[0], p[1])) : c.moveTo(...mapL(p[0], p[1]))));
    c.fillStyle = CITY.has(nm) ? "#d4cbbd" : FILL[i % FILL.length];
    c.fill();
    if (nm === "Oromia" && omA > 0) {
      c.fillStyle = `rgba(180,83,9,${0.3 * omA})`;
      c.fill();
    }
    c.strokeStyle = "rgba(40,44,48,0.7)";
    c.lineWidth = 2.2;
    c.stroke();
    c.restore();
  });
  // Oromia's outline pulses once: an Oromo region on the map of the state
  const op = Math.sin(Math.PI * seg(t, ML.first, ML.first + 2.2));
  if (op > 0) {
    c.save();
    c.globalAlpha *= op;
    c.beginPath();
    for (const ring of ETH.Oromia)
      ring.forEach((p, j) => (j ? c.lineTo(...mapL(p[0], p[1])) : c.moveTo(...mapL(p[0], p[1]))));
    c.strokeStyle = OC;
    c.lineWidth = 9;
    c.stroke();
    c.restore();
  }
  // the states' names
  const LBL = [
    ["Tigray", 38.9, 13.85],
    ["Afar", 40.9, 12.2],
    ["Amhara", 37.9, 11.35],
    ["Somali", 43.8, 6.9],
    ["Benishangul-", 35.35, 10.75],
    ["Gumuz", 35.35, 10.35],
    ["Gambella", 34.45, 7.75],
    ["SNNP", 36.75, 6.1],
  ];
  for (const [s, lo, la] of LBL)
    mText(c, s, lo, la, fadeIn(t, ML.regs + 0.6), "rgba(30,34,38,0.85)", "600 30px PS", "center");
  mText(
    c,
    "Oromia",
    38.9,
    7.75,
    fadeIn(t, ML.regs + 0.6),
    omA > 0.5 ? OC : "rgba(30,34,38,0.85)",
    `600 ${Math.round(34 + 12 * omA)}px SF`,
    "center",
  );
  mText(c, "Afaan Oromo · Qubee", 38.9, 7.1, fadeIn(t, ML.qubee), OC, "500 28px PS", "center");
  mDot(
    c,
    42.15,
    9.31,
    fadeIn(t, ML.regs + 0.9),
    "rgba(30,34,38,0.85)",
    "Harari",
    18,
    10,
    "left",
    "600 26px PS",
  );
  const ca = fadeIn(t, ML.cities);
  mDot(c, 38.76, 9.0, ca, KC, "Addis Ababa", -18, -14, "right", "600 28px PS");
  mDot(c, 41.86, 9.6, ca, KC, "Dire Dawa", 0, -22, "center", "600 26px PS");
  // n29: the capital inside Oromia, and the contested borders
  const aa = Math.sin(Math.PI * seg(t, ML.addis, ML.addis + 2.4));
  if (aa > 0) mEll(c, 38.76, 9.0, 0.5, 0.5, KC, null, null, aa, 6);
  const ab = fadeIn(t, ML.addis) * (1 - ss(seg(t, E.n29, E.n29 + 0.8)));
  mText(c, "Finfinnee, in the heart of Oromia", 38.4, 10.45, ab, KC, "500 28px PS", "center");
  const bf = 1 - ss(seg(t, T.n30, T.n30 + 1.0));
  [ML.b1, ML.b2, ML.b3, ML.b4].forEach((tb, i) => {
    const u = grow(t, tb, 1.1) * bf;
    if (u <= 0) return;
    c.save();
    c.strokeStyle = "#b91c1c";
    c.lineWidth = 9;
    c.lineCap = "round";
    c.setLineDash([16, 12]);
    for (const ln of BORD[i]) {
      const n = Math.max(1, Math.round(ln.length * u));
      c.beginPath();
      ln.slice(0, n).forEach((p, j) =>
        j ? c.lineTo(...mapL(p[0], p[1])) : c.moveTo(...mapL(p[0], p[1])),
      );
      c.stroke();
    }
    c.restore();
  });
  // n33: after 2018 (general history)
  const ta = fadeIn(t, ML.tig);
  if (ta > 0) {
    c.save();
    c.globalAlpha *= ta;
    c.beginPath();
    for (const ring of ETH.Tigray)
      ring.forEach((p, j) => (j ? c.lineTo(...mapL(p[0], p[1])) : c.moveTo(...mapL(p[0], p[1]))));
    c.clip();
    c.strokeStyle = "rgba(185,28,28,0.55)";
    c.lineWidth = 5;
    const q0 = mapL(36, 16),
      q1 = mapL(41, 12);
    for (let x = q0[0] - 500; x < q1[0] + 500; x += 26) {
      c.beginPath();
      c.moveTo(x, q0[1]);
      c.lineTo(x + (q1[1] - q0[1]), q1[1]);
      c.stroke();
    }
    c.restore();
    mText(c, "war, 2020–2022", 38.9, 13.3, ta, "#b91c1c", "600 28px PS", "center");
  }
  const ra = fadeIn(t, ML.arm);
  mEll(c, 35.9, 9.2, 0.75, 0.55, "#b91c1c", null, [14, 10], ra, 5);
  mEll(c, 38.3, 11.2, 0.75, 0.55, "#b91c1c", null, [14, 10], fadeIn(t, ML.arm + 0.4), 5);
  mText(c, "armed conflict", 35.9, 8.35, ra, "#b91c1c", "500 26px PS", "center");
  mText(
    c,
    "armed conflict",
    38.3,
    10.4,
    fadeIn(t, ML.arm + 0.4),
    "#b91c1c",
    "500 26px PS",
    "center",
  );
  c.restore(); // clip
  // frame and title block
  c.strokeStyle = "rgba(21,23,26,0.8)";
  c.lineWidth = 2.5;
  c.strokeRect(f0[0], f0[1], f1[0] - f0[0], f1[1] - f0[1]);
  text(c, null, "THE FEDERATION · 1995", f0[0], f0[1] - 34, "500 36px PM", INK);
  text(
    c,
    null,
    "schematic · regions: Natural Earth",
    f1[0],
    f0[1] - 34,
    "400 22px PM",
    "rgba(21,23,26,0.6)",
    { align: "right" },
  );
  for (const lo of [35, 40, 45])
    text(c, null, `${lo}°E`, mapL(lo, 1.7)[0], f1[1] + 34, "400 22px PM", "rgba(21,23,26,0.55)", {
      align: "center",
    });
  for (const la of [5, 10, 15])
    text(
      c,
      null,
      `${la}°N`,
      f1[0] + 14,
      mapL(47.8, la)[1] + 8,
      "400 22px PM",
      "rgba(21,23,26,0.55)",
    );
  const dim = sceneDimAt(t);
  if (dim > 0) {
    c.fillStyle = `rgba(0,0,0,${dim})`;
    c.fillRect(-hw2, -hh, MAP.w, MAP.h);
  }
  c.restore();
}

// ---------------- archive prints ----------------
const PIM = {};
const PRINT_LOAD = [...new Set(PRINTS.map((p) => p.img))].map((f) =>
  img("assets/prints/" + f).then((im) => {
    PIM[f] = im;
  }),
);
const backOut = (u) => {
  const s = 1.4;
  u = clamp(u, 0, 1) - 1;
  return u * u * ((s + 1) * u + s) + 1;
};
function prints(c, t) {
  PRINTS.forEach((p, i) => {
    if (t < p.t0 || t > p.t1 + 0.7) return;
    const im = PIM[p.img];
    if (!im) return;
    const Lz = p.zone === "L";
    const zone = Lz ? { x: 56, y: 444, w: 580, h: 506 } : { x: 1150, y: 452, w: 712, h: 500 };
    const pad = 16,
      capH = 70;
    const s = Math.min((zone.w - 2 * pad) / im.width, (zone.h - 2 * pad - capH) / im.height);
    const iw = im.width * s,
      ih = im.height * s;
    c.font = "500 22px PS";
    const cw1 = c.measureText(p.cap).width;
    c.font = "400 16px PM";
    const cw = Math.max(cw1, c.measureText(p.sub).width);
    const pw = Math.min(zone.w, Math.max(iw + 2 * pad, cw + 2 * pad + 8)),
      ph = ih + 2 * pad + capH;
    const cx = Lz ? zone.x + pw / 2 : zone.x + zone.w - pw / 2,
      cy = zone.y + ph / 2;
    const ein = backOut(seg(t, p.t0, p.t0 + 0.75)),
      eout = ss(seg(t, p.t1, p.t1 + 0.6)),
      sg = Lz ? -1 : 1,
      r0 = i % 2 ? 1.4 : -1.2;
    const dx = sg * 760 * Math.pow(eout, 1.6),
      dy = (1 - ein) * 620;
    const rr = r0 + (1 - ein) * 8 * sg + eout * 6 * sg;
    c.save();
    c.translate(cx + dx, cy + dy);
    c.rotate((rr * Math.PI) / 180);
    c.save();
    c.shadowColor = "rgba(0,0,0,0.42)";
    c.shadowBlur = 30;
    c.shadowOffsetY = 14 + 10 * (1 - ein);
    c.fillStyle = "#f6f3ec";
    c.fillRect(-pw / 2, -ph / 2, pw, ph);
    c.restore();
    const k = 1 + 0.07 * seg(t, p.t0, p.t1 + 0.6),
      ix = -iw / 2,
      iy = -ph / 2 + pad;
    c.save();
    c.beginPath();
    c.rect(ix, iy, iw, ih);
    c.clip();
    c.drawImage(im, ix - (iw * (k - 1)) / 2, iy - ih * (k - 1) * 0.35, iw * k, ih * k);
    c.restore();
    c.strokeStyle = "rgba(21,23,26,0.18)";
    c.lineWidth = 1;
    c.strokeRect(ix, iy, iw, ih);
    text(c, null, p.cap, -pw / 2 + pad + 4, ph / 2 - 40, "500 22px PS", INK);
    text(c, null, p.sub, -pw / 2 + pad + 4, ph / 2 - 15, "400 16px PM", "rgba(21,23,26,0.62)");
    c.restore();
  });
}

function overlay(t, st) {
  const c = ov;
  TXT = [];
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.clearRect(0, 0, W, H);
  const lensClip = () => {
    if (st.on && st.A > 0.5) {
      c.beginPath();
      c.rect(0, 0, W, H);
      c.arc(st.ls[0], st.ls[1], st.R * 1.31, 0, Math.PI * 2, true);
      c.clip("evenodd");
    }
  };
  c.save();
  lensClip();
  drawMap(c, t, st);
  tableTags(c, t, st);
  tableMarks(c, t, st);
  c.restore();
  lensMarks(c, t, st);
  prints(c, t);
  for (const [t0, t1, rows, src, id] of CARDS) card(c, t, t0, t1, CX, 74, CW, rows, src, id);
  listCard(c, t, {
    id: "sen",
    t0: T.n07 + 0.3,
    t1: E.n07 + 0.6,
    head: "SENAFE, ERITREA · LATE JUNE 1991",
    rows: [
      ["Meles Zenawi", SENAFE[0], "EPRDF"],
      ["Isaias Afwerki", SENAFE[1], "the Eritrean front, EPLF"],
      ["Lencho Lata", SENAFE[2], "OLF"],
    ],
    rh: 84,
    font: "600 32px SF",
    src: "Transitional Period, p. 11",
  });
  listCard(c, t, {
    id: "sts",
    t0: T.n09 + 0.3,
    t1: E.n09 + 0.6,
    head: "COUNCIL OF REPRESENTATIVES · 87 SEATS",
    rows: [
      ["EPRDF · 32", SEATS[0]],
      ["OLF · 12", SEATS[1], "the second-largest bloc"],
      ["27 other groups · 43", SEATS[2]],
    ],
    rh: 80,
    font: "600 32px SF",
    src: "Transitional Period, p. 15 (after Abraham, 1994)",
  });
  listCard(c, t, {
    id: "con",
    t0: T.n16 + 0.2,
    t1: E.n16 + 0.6,
    head: "THE CONSTITUTION",
    rows: [
      ["adopted · December 1994", T.n16 + 0.4],
      ["in force · August 1995", wt("n16", "august", 0.5) - 0.1],
      ["the Federal Democratic Republic", wt("n16", "federal", 0.8) - 0.1],
    ],
    rh: 66,
    font: "500 29px PS",
    src: GH,
  });
  listCard(c, t, {
    id: "hfd",
    t0: T.n21 + 0.2,
    t1: E.n21 + 0.6,
    head: "THE HOUSE OF FEDERATION",
    rows: [
      ["represents the nations", HOFR[0]],
      ["interprets the constitution", HOFR[1], "a task most federations give to a court"],
    ],
    rh: 84,
    font: "600 30px SF",
    src: "Features of Ethiopian Federalism, abstract",
  });
  listCard(c, t, {
    id: "lab",
    t0: T.n22 + 0.2,
    t1: E.n22 + 0.6,
    head: "WHAT SCHOLARS HAVE CALLED IT",
    rows: [
      ["ethnic", LABELS[0]],
      ["multinational", LABELS[1]],
      ["socialist", LABELS[2]],
      ["confederal", LABELS[3]],
    ],
    rh: 62,
    font: "600 32px SF",
    foot: ["“none hold up under scrutiny”", wt("n22", "none", 0.75) - 0.1],
    src: "Conceptual Challenges, abstract",
  });
  listCard(c, t, {
    id: "stn",
    t0: T.n23 + 0.2,
    t1: E.n23 + 0.6,
    head: "TWO KINDS OF FEDERATION (STEPAN)",
    rows: [
      ["coming-together", STEPAN[0], "separate states join"],
      ["holding-together", STEPAN[1], "one state shares its power"],
    ],
    rh: 84,
    font: "600 30px SF",
    foot: ["Ethiopia: neither, convincingly", STEPAN[2]],
    src: "Federalism and Ethiopian Federalism, abstract",
  });
  listCard(c, t, {
    id: "pty",
    t0: T.n26 + 0.2,
    t1: E.n26 + 0.6,
    head: "ONE PARTY, EVERY STATE",
    rows: [
      ["Oromia · Amhara · Tigray · SNNP", PARTY[0], "governed directly by the EPRDF"],
      ["Afar · Somali · Gambella · Benishangul · Harari", PARTY[1], "through allied parties"],
    ],
    rh: 84,
    font: "500 27px PS",
    src: "Practical Challenges, PDF p. 15",
  });
  listCard(c, t, {
    id: "bdr",
    t0: T.n29 + 0.2,
    t1: E.n29 + 0.6,
    head: "CONTESTED BORDERS",
    rows: [
      ["Somali · Oromia", ML.b1],
      ["Somali · Afar", ML.b2],
      ["Oromia · Benishangul-Gumuz", ML.b3],
      ["Oromia · SNNP", ML.b4],
    ],
    rh: 62,
    font: "500 29px PS",
    src: "Practical Challenges, PDF p. 5",
  });
  listCard(c, t, {
    id: "aft",
    t0: T.n33 + 0.2,
    t1: E.n33 + 0.6,
    head: "AFTER 2018 · GENERAL HISTORY",
    rows: [
      ["2018 · the ruling front changes its leader", AFTER[0]],
      ["2019 · it dissolves into a new party", AFTER[1]],
      ["2020–2022 · war in Tigray", AFTER[2]],
      ["conflict in parts of Oromia and Amhara", AFTER[3]],
    ],
    rh: 60,
    font: "500 26px PS",
    foot: ["the 1995 constitution: still in force", AFTER[4]],
    src: "general history, as of 2026",
  });
  titleCard(c, t);
  tracker(c, t);
  eraStrip(c, t);
  summary(c, t);
  subtitles(c, t);
}

function lensMarks(c, t, st) {
  const dv = st.dive;
  if (!dv || st.full < 0.02) return;
  const pa = dv.pa;
  const ps = litP(pa, t);
  c.save();
  c.globalAlpha = st.full;
  onItemLens(c, st, pa.k, (px) => {
    pa.b.forEach((q, i) => {
      if (ps[i] > 0) line(c, [q[0], q[3] + 6], [lerp(q[0], q[2], ps[i]), q[3] + 6], 3.5 * px);
    });
  });
  c.restore();
}

// the title, once the author is on the table
function titleCard(c, t) {
  const t0 = E.n04 + 0.35,
    t1 = T.n05 + 0.4;
  const k = eo(seg(t, t0, t0 + 0.6)),
    out = seg(t, t1, t1 + 0.5);
  if (k <= 0 || out >= 1) return;
  const x = 360,
    y = 330,
    w = 1200,
    h = 330;
  c.save();
  c.globalAlpha = 1 - out;
  wipe(c, x - 4, y - 4, w + 8, h + 8, k);
  plate(c, x, y, w, h, 1.15);
  c.fillStyle = SIG;
  c.fillRect(x, y, 6, h);
  text(c, "ti0", "THE RECORD · PART 6", x + 70, y + 84, "500 28px PM", "#8fa0ff");
  text(c, "ti1", "The Federation", x + 66, y + 192, "600 88px SF", WHITE);
  text(
    c,
    "ti2",
    "The transition of 1991, the constitution of 1995, and the test that followed",
    x + 70,
    y + 268,
    "400 30px PS",
    DIMW,
  );
  c.restore();
}

// ---------------- page contract ----------------
function setU(st, t) {
  const cam = st.cam;
  gl.uniform2f(U("uCam"), ...cam.c);
  gl.uniform1f(U("uZ"), cam.z);
  gl.uniform1f(U("uRot"), cam.th);
  gl.uniform1f(U("uT"), t);
  gl.uniform1f(U("uLight"), lightAt(t));
  gl.uniform2f(U("uLensC"), ...st.ls);
  gl.uniform1f(U("uLensR"), st.R);
  gl.uniform1f(U("uLensOn"), st.on);
  gl.uniform1f(U("uLensA"), st.A);
  gl.uniform1f(U("uLift"), st.lift);
  gl.uniform1f(U("uFull"), st.full);
  gl.uniform2f(U("uIntC"), ...st.ic);
  gl.uniform1f(U("uS"), st.S);
  gl.uniform1f(U("uK"), st.k);
  gl.uniform1f(U("uSceneDim"), sceneDimAt(t));
  const la = [],
    lb = [],
    lp = [],
    gw = [];
  const g = glowRecord(t);
  const Z4 = [0, 0, 0, 0];
  KEYS.forEach((k) => {
    // the passage on this page that is lit now, if any
    let pa = null;
    for (const q of PAS) if (q.k === k && t >= q.t0 - 1.0 && t <= q.end + 0.9) pa = q;
    if (pa) {
      const ps = litP(pa, t),
        dim = ss(seg(t, pa.t0 - 0.8, pa.t0 - 0.2)) * (1 - ss(seg(t, pa.end, pa.end + 0.8)));
      la.push(...pa.b[0]);
      lb.push(...(pa.b[1] || Z4));
      lp.push(t > pa.end + 0.8 ? 0 : ps[0], t > pa.end + 0.8 ? 0 : ps[1] || 0, dim);
    } else {
      la.push(...Z4);
      lb.push(...Z4);
      lp.push(0, 0, 0);
    }
    gw.push(g);
  });
  gl.uniform4fv(U("uLa"), la);
  gl.uniform4fv(U("uLb"), lb);
  gl.uniform3fv(U("uLp"), lp);
  gl.uniform1fv(U("uGlow"), gw);
}

// shared engine helpers this part does not draw with
void [lerp2, ring, dot];
