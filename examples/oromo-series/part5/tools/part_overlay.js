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
const DG = "zenodo.18436246",
  GP = "ssrn.6085427",
  BS = "zenodo.18289923";
const TAGS = [
  ["bruce", 0.0, "01", "Demmeksa, Duula Galaa, p. 335", DG],
  ["title", T.n04, "02", "Duula Galaa, title record", "CC BY 4.0"],
  ["masters", T.n05, "03", "Duula Galaa, p. 359", DG],
  ["mootii", T.n10, "04", "Gadaa System in Practice, p. 228", GP],
  ["impose", T.n12, "05", "Gadaa System in Practice, p. 229", GP],
  ["conq", T.n16, "06", "Background to Self-determination, p. 7", BS],
  ["rifles", T.n18, "07", "Background to Self-determination, p. 8", BS],
  ["halved", T.n19, "08", "Gadaa System in Practice, p. 237", GP],
  ["ban", T.n24, "09", "Duula Galaa, p. 344", DG],
  ["boorana", T.n26, "10", "Gadaa System in Practice, p. 238", GP],
  ["unesco", T.n27, "11", "Gadaa System in Practice, p. 241", GP],
];
function tableTags(c, t, st) {
  const cam = st.cam;
  for (const [k, t0, no, ti, id] of TAGS) {
    const it = IT[k],
      a =
        eo(seg(t, t0 + 0.4, t0 + 0.9)) *
        (1 - seg(t, T.n29 - 0.2, T.n29 + 0.3)) *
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
  const X = (yr) => a0 + ((yr - 1550) / 480) * (a1 - a0);
  c.save();
  c.globalAlpha = 1 - out;
  wipe(c, x - 4, y - 4, w + 8, h + 8, k);
  plate(c, x, y, w, h, 1.1);
  c.fillStyle = SIG;
  c.fillRect(x, y, 3, h);
  text(c, "era-h", "THE YEARS · 1550–2030", x + 28, y + 42, "500 20px PM", "#a9b6ff");
  line(c, [a0, ay], [a1, ay], 2, "rgba(250,250,247,0.35)");
  for (let yr = 1600; yr <= 2000; yr += 100) {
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
    text(c, "era-v", String(e[0]), x + 28, y + h - 20, "500 22px PM", "#8fa0ff");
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
  ["Demmeksa, Duula Galaa (2018), in New Order in East Africa", "doi 10.5281/zenodo.18436246"],
  ["Demmeksa, Gadaa System in Practice (SSRN)", "doi 10.2139/ssrn.6085427"],
  ["Demmeksa, Background to Self-determination (2018)", "doi 10.5281/zenodo.18289923"],
  ["items marked general history are not from these chapters", "CC BY 4.0"],
];
function summary(c, t) {
  const t0 = T.n29 + 0.2;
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
  text(c, "su-h", "PART 5 · WHAT THE RECORD SHOWS", x + 50, y + 66, "500 24px PM", "#a9b6ff");
  const ITEMS = [
    ["stopped by disease and division", "stopped"],
    ["lords at Gondar", "lords"],
    ["kings in the Gibe", "kings"],
    ["a conquest by rifles, remembered two ways", "conquest"],
    ["a system banned, and kept", "system"],
  ];
  ITEMS.forEach(([s, w0], i) => {
    const ti = wt("n29", w0, 0.05 + 0.2 * i) - 0.1,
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
  const nx = eo(seg(t, T.n30 + 0.1, T.n30 + 0.5));
  if (nx > 0) {
    c.save();
    c.globalAlpha = (1 - out) * nx;
    c.fillStyle = SIG;
    c.beginPath();
    c.roundRect(x + 50, y + h - 96, 600, 58, 3);
    c.fill();
    text(c, "su-next", "NEXT · PART 6 · THE FEDERATION", x + 74, y + h - 57, "500 26px PM", WHITE);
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
    D.smp.full + 0.3,
    D.smp.rise + 0.3,
    [
      H_("JAMES BRUCE · GONDAR, 1770s"),
      BIG("“whole provinces conquered"),
      BIG("by them became desert”"),
      SUB("smallpox among the Oromo, as quoted in the chapter"),
    ],
    "Duula Galaa, p. 335",
    "smp",
  ],
  [
    T.n05 + 1.2,
    E.n05 + 0.6,
    [
      H_("FROM THE EARLY 1600s"),
      BIG("Yejju · Wallo · Raya"),
      SUB("northern Oromo groups ally with the kingdom, and join it"),
    ],
    "Duula Galaa, p. 359",
    "yej",
  ],
  [
    D.mas.full + 0.3,
    D.mas.rise + 0.3,
    [
      H_("IN THE CHAPTER'S WORDS"),
      BIG("“the masters of the"),
      BIG("Abyssinian kingdom”"),
      SUB("ruling it, directly and indirectly, for almost a century"),
    ],
    "Duula Galaa, p. 359",
    "mas",
  ],
  [
    T.n07 + 1.0,
    E.n07 + 0.6,
    [H_("IYOAS · CROWNED 1755"), BIG("an Oromo mother"), SUB("Oromo spoken at his court")],
    GH,
    "iyo",
  ],
  [
    T.n08 + 1.0,
    E.n08 + 0.6,
    [
      H_("THE YEJJU REGENTS · 1780s–1853"),
      BIG("emperors in name only", 40),
      SUB("Ras Ali II defeated in 1853 by Kassa, crowned Tewodros"),
    ],
    GH,
    "reg",
  ],
  [
    T.n09 + 1.0,
    E.n09 + 0.6,
    [
      H_("THE COST, AS THE CHAPTER COUNTS IT"),
      MID("more Oromo assimilated"),
      MID("Oromo unity lost"),
      SUB("until the late 19th century"),
    ],
    "Duula Galaa, p. 359",
    "cst",
  ],
  [
    T.n10 + 1.2,
    E.n10 + 0.6,
    [
      H_("THE SOUTH-WEST · 19TH CENTURY"),
      BIG("trade, wealth, war leaders", 40),
      SUB("abbaa duulaa: the leader of a campaign"),
    ],
    "Gadaa System in Practice, p. 228",
    "trd",
  ],
  [
    PA.mon.t0 - 0.2,
    E.n11 + 0.6,
    [
      H_("MOOTII · KINGS"),
      BIG("“a few Oromo monarchies”", 40),
      SUB("set up with the wealthy traders as their clients"),
    ],
    "Gadaa System in Practice, p. 228",
    "mon",
  ],
  [
    PA.imp.t0 - 0.2,
    E.n13 + 0.6,
    [
      H_("THE AUTHOR'S VERDICT"),
      BIG("“a self-imposition”"),
      SUB("of the wealthy and a few war leaders"),
      SUB("Gadaa no longer a government there, still a culture"),
    ],
    "Gadaa System in Practice, p. 229",
    "imp",
  ],
  [
    T.n14 + 0.8,
    E.n14 + 0.6,
    [H_("EVERYWHERE ELSE"), BIG("Gadaa, a full government"), SUB("until the end of the century")],
    "Gadaa System in Practice, p. 229",
    "els",
  ],
  [
    T.n15 + 0.8,
    E.n15 + 0.6,
    [
      H_("IN SHORT"),
      BIG("kingdoms: late, out of trade", 40),
      SUB("a step away from Gadaa, in the author's view"),
    ],
    "Gadaa System in Practice, pp. 228–229",
    "kng",
  ],
  [
    PA.trp.t0 - 0.2,
    E.n16 + 0.6,
    [
      H_("MENELIK OF SHEWA · TO 1900"),
      BIG("“three folds”"),
      SUB("the kingdom's territory, by the end of the 19th century"),
    ],
    "Background to Self-determination, p. 7",
    "trp",
  ],
  [
    D.rif.full + 0.3,
    D.rif.rise + 0.3,
    [
      H_("FIREARMS · 1869–1900"),
      BIG("715,000 rifles"),
      SUB("from Britain, France, Italy and Russia"),
      SUB("the author's figure, citing earlier historians"),
    ],
    "Background to Self-determination, p. 8",
    "rif",
  ],
  [
    PA.spr.t0 - 0.2,
    E.n18 + 0.6,
    [H_("ON THE OTHER SIDE"), BIG("spears, swords, shields", 40), SUB("“made of skin”")],
    "Background to Self-determination, p. 8",
    "spr",
  ],
  [
    T.n20 + 1.0,
    E.n20 + 0.6,
    [
      H_("AFTER THE CONQUEST"),
      BIG("land to settlers and soldiers", 38),
      SUB("the nafxanyaa · a tenancy the author calls servitude"),
    ],
    "Background to Self-determination, p. 20 · Gadaa in Practice, p. 237",
    "naf",
  ],
  [
    PA.hal.t0 - 0.2,
    E.n21 + 0.6,
    [
      H_("THE AUTHOR'S FIGURE · DISPUTED"),
      BIG("“reduced them to half”", 40),
      SUB("the same years: the great famine of 1888–1892,"),
      SUB("with a cattle plague (general history)"),
    ],
    "Gadaa System in Practice, p. 237",
    "hal",
  ],
  [
    T.n23 + 1.0,
    E.n23 + 0.6,
    [
      H_("ADWA · 1896"),
      BIG("Italy defeated"),
      SUB("an army drawn from many peoples · independence kept"),
      SUB("a triumph to some, a conquest to others"),
    ],
    GH,
    "adw",
  ],
  [
    PA.ban.t0 - 0.2,
    E.n24 + 0.6,
    [H_("BANNED · 1885"), BIG("Menelik's formal ban", 40), SUB("the chapter, citing Baissa")],
    "Duula Galaa, p. 344",
    "ban",
  ],
  [
    PA.era.t0 - 0.2,
    E.n25 + 0.6,
    [
      H_("1890s–1991"),
      BIG("it survived"),
      SUB("“banning, suppression, and several attempts"),
      SUB("to eradicate its symbolic manifestations”"),
    ],
    "Gadaa System in Practice, p. 237",
    "srv",
  ],
  [
    PA.mtw.t0 - 0.2,
    E.n26 + 0.6,
    [
      H_("1967 · HAILE SELASSIE I"),
      BIG("the MTWA banned", 40),
      SUB("Matcha-Tulama Welfare Association · leaders imprisoned"),
    ],
    "Background to Self-determination, p. 8",
    "mtw",
  ],
  [
    PA.jud.t0 - 0.2,
    E.n27 + 0.6,
    [
      H_("BOORANA · GUJI · KARRAYYU"),
      BIG("Gadaa never stopped", 40),
      SUB("judgments passed against government officials"),
    ],
    "Gadaa System in Practice, p. 238",
    "jud",
  ],
  [
    D.une.full + 0.3,
    D.une.rise + 0.3,
    [
      H_("UNESCO · 2016"),
      BIG("intangible heritage"),
      BIG("of humanity"),
      SUB("“an indigenous democratic socio-political system”"),
    ],
    "Gadaa System in Practice, p. 241",
    "une",
  ],
];

// ---------------- the map sheet (world-anchored, drawn over the table) ----------------
const KC = "#2e4bff", // the kingdom
  OC = "#b45309"; // the Oromo
const sceneDimAt = (t) =>
  0.4 * ss(seg(t, E.n04 + 0.2, E.n04 + 0.8)) * (1 - ss(seg(t, T.n05 + 0.3, T.n05 + 0.9))) +
  0.32 * ss(seg(t, T.n29, T.n29 + 0.6)) * (1 - ss(seg(t, OFF - 0.3, OFF)));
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
function qpt(p0, p1, p2, u) {
  const a = (1 - u) * (1 - u),
    b = 2 * (1 - u) * u,
    d = u * u;
  return [a * p0[0] + b * p1[0] + d * p2[0], a * p0[1] + b * p1[1] + d * p2[1]];
}
// a curved arrow in map coordinates (lon, lat), drawn up to `u` of its length
function mArrow(c, a, m, b, u, col, lw = 7) {
  if (u <= 0) return;
  const p0 = mapL(...a),
    p1 = mapL(...m),
    p2 = mapL(...b);
  const n = 40,
    pts = [];
  for (let i = 0; i <= n * u; i++) pts.push(qpt(p0, p1, p2, i / n));
  const e = qpt(p0, p1, p2, u);
  pts.push(e);
  c.strokeStyle = col;
  c.lineWidth = lw;
  c.lineCap = "round";
  c.beginPath();
  pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p)));
  c.stroke();
  const q = qpt(p0, p1, p2, Math.max(0, u - 0.04)),
    ang = Math.atan2(e[1] - q[1], e[0] - q[0]),
    hs = lw * 4.2;
  c.fillStyle = col;
  c.beginPath();
  c.moveTo(e[0] + Math.cos(ang) * hs * 0.5, e[1] + Math.sin(ang) * hs * 0.5);
  c.lineTo(e[0] + Math.cos(ang + 2.5) * hs, e[1] + Math.sin(ang + 2.5) * hs);
  c.lineTo(e[0] + Math.cos(ang - 2.5) * hs, e[1] + Math.sin(ang - 2.5) * hs);
  c.closePath();
  c.fill();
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
  // 1. lords at Gondar: the northern Oromo join the kingdom
  // the northern story steps back once the conquest begins
  const nb = 1 - ss(seg(t, ML.exp - 1.2, ML.exp - 0.2));
  mDot(
    c,
    37.47,
    12.6,
    fadeIn(t, ML.gondar),
    KC,
    nb > 0.01 ? "Gondar · the royal court" : "Gondar",
    0,
    -24,
    "center",
    "500 32px PS",
  );
  const na = fadeIn(t, ML.north);
  mDot(c, 39.6, 12.75, na, OC, "Raya", 22, 12);
  mDot(c, 39.55, 11.85, na, OC, "Yejju", 22, 12);
  mDot(c, 39.63, 11.13, na, OC, "Wallo", 22, 12);
  const jg = grow(t, ML.join, 1.8);
  mArrow(c, [39.35, 11.85], [38.6, 12.7], [37.75, 12.62], jg, OC, 8);
  mText(
    c,
    "allied, then joined, from the early 1600s",
    39.9,
    13.6,
    fadeIn(t, ML.join + 0.5) * nb,
    OC,
    "500 30px PS",
  );
  const ip = Math.sin(Math.PI * seg(t, ML.iyoas, ML.iyoas + 2.4));
  if (ip > 0 && nb > 0) mEll(c, 37.47, 12.6, 0.45, 0.45, KC, null, null, ip, 6);
  mText(
    c,
    "Iyoas, 1755: an Oromo mother",
    37.3,
    13.5,
    fadeIn(t, ML.iyoas) * nb,
    KC,
    "500 28px PS",
    "center",
  );
  mArrow(c, [39.4, 11.7], [38.5, 11.6], [37.75, 12.35], grow(t, ML.regents, 1.6) * nb, OC, 12);
  mText(
    c,
    "the Yejju regents, 1780s–1853",
    38.55,
    10.55,
    fadeIn(t, ML.regents + 0.6) * nb,
    OC,
    "600 32px PS",
    "center",
  );
  mText(
    c,
    "Ras Ali II defeated, 1853",
    38.55,
    10.1,
    fadeIn(t, ML.ali) * nb,
    "rgba(40,44,48,0.85)",
    "500 28px PS",
    "center",
  );
  // 2. the Gibe kingdoms (positions approximate)
  const GB = [
    ["Limmu-Ennarea", 37.05, 8.35, 0],
    ["Gumma", 36.45, 8.25, 2],
    ["Gomma", 36.6, 7.85, 3],
    ["Jimma", 36.85, 7.62, 1],
    ["Gera", 36.25, 7.55, 4],
  ];
  const gb = 1 - ss(seg(t, ML.exp - 1.2, ML.exp - 0.2));
  for (const [nm, lo, la, i] of GB)
    mDot(
      c,
      lo,
      la,
      fadeIn(t, GIBE[i]),
      OC,
      i === 1 || gb > 0.01 ? nm : "",
      i <= 1 ? 20 : -20,
      10,
      i <= 1 ? "left" : "right",
      "500 30px PS",
    );
  mText(
    c,
    "THE GIBE KINGDOMS (approx.)",
    36.7,
    9.0,
    fadeIn(t, ML.gibe) * gb,
    OC,
    "500 28px PM",
    "center",
  );
  // 3. the conquest from Shewa
  mDot(c, 38.75, 9.05, fadeIn(t, ML.shewa), KC, "Shewa · Menelik", 0, -24, "center");
  const ex = (d) => grow(t, ML.exp + d, 1.8);
  mArrow(c, [38.6, 8.9], [37.4, 8.6], [36.6, 7.4], ex(0), KC, 9);
  mArrow(c, [38.7, 8.85], [38.9, 7.6], [38.4, 6.4], ex(0.3), KC, 9);
  mArrow(c, [38.9, 8.9], [40.6, 8.3], [41.9, 9.15], ex(0.6), KC, 9);
  mArrow(c, [38.5, 9.1], [37.2, 9.4], [35.9, 9.0], ex(0.9), KC, 9);
  mArrow(c, [38.8, 8.85], [39.4, 6.4], [38.6, 4.6], ex(1.2), KC, 9);
  mText(c, "south, east and west, to 1900", 39.75, 7.3, fadeIn(t, ML.exp + 0.8), KC, "600 30px PS");
  const fx = (lo, la, nm, tt, dx = 22, al = "left") => {
    const a = fadeIn(t, tt);
    if (a <= 0) return;
    const p = mapL(lo, la);
    c.save();
    c.globalAlpha *= a;
    c.strokeStyle = "#8a1c1c";
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(p[0] - 14, p[1] - 14);
    c.lineTo(p[0] + 14, p[1] + 14);
    c.moveTo(p[0] + 14, p[1] - 14);
    c.lineTo(p[0] - 14, p[1] + 14);
    c.stroke();
    halo(c, nm, p[0] + dx, p[1] + 10, "500 28px PS", "#8a1c1c", al);
    c.restore();
  };
  fx(36.25, 7.15, "Kaffa", ML.fell, -22, "right");
  fx(37.75, 6.85, "Wolaita", ML.fell + 0.25);
  fx(38.5, 6.95, "Sidama", ML.fell + 0.5);
  fx(42.12, 9.31, "Harar", ML.harar);
  // 4. not one people against another
  mText(
    c,
    "Ras Gobana Dacche, an Oromo general",
    38.95,
    10.25,
    fadeIn(t, ML.gobana),
    KC,
    "500 28px PS",
  );
  const ag = fadeIn(t, ML.agree);
  mEll(c, 36.85, 7.62, 0.32, 0.32, "#1f7a3a", null, null, ag, 5);
  mDot(c, 36.55, 9.08, ag, "#1f7a3a", "Leeqaa", -22, 10, "right", "500 30px PS");
  mText(c, "by agreement", 36.3, 8.55, ag, "#1f7a3a", "600 30px PS", "right");
  // 5. Adwa
  mDot(c, 38.9, 14.16, fadeIn(t, ML.adwa), KC, "Adwa, 1896", 22, 12, "left", "600 36px PS");
  mText(
    c,
    "ITALIAN ERITREA",
    38.2,
    15.6,
    fadeIn(t, ML.adwa + 0.4),
    "rgba(40,44,48,0.7)",
    "500 28px PM",
    "center",
  );
  mArrow(c, [38.8, 9.3], [38.2, 11.8], [38.85, 13.85], grow(t, ML.army, 2.0), KC, 10);
  // 6. the south: Gadaa kept governing
  const sa = fadeIn(t, ML.south);
  mDot(c, 38.3, 4.7, sa, OC, "Boorana", 22, 12);
  mDot(c, 38.9, 5.8, fadeIn(t, ML.south + 0.3), OC, "Guji", 22, 12);
  mDot(c, 39.95, 8.85, fadeIn(t, ML.south + 0.6), OC, "Karrayyu", 22, -14);
  mText(
    c,
    "Gadaa never stopped governing",
    39.6,
    4.1,
    fadeIn(t, ML.south + 1.0),
    OC,
    "600 30px PS",
  );
  c.restore(); // clip
  // frame and title block
  c.strokeStyle = "rgba(21,23,26,0.8)";
  c.lineWidth = 2.5;
  c.strokeRect(f0[0], f0[1], f1[0] - f0[0], f1[1] - f0[1]);
  text(c, null, "THE KINGDOM AND THE SOUTH · c. 1600–1900", f0[0], f0[1] - 34, "500 36px PM", INK);
  text(
    c,
    null,
    "schematic · places approximate",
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
    id: "stp",
    t0: T.n03 + 0.2,
    t1: E.n03 + 0.6,
    head: "WHY THE ADVANCE STOPPED",
    rows: [
      ["the kingdom's chronicles", STOP[0], "its soldiers"],
      ["the chapter", STOP[1], "Bruce, and the disease"],
      ["by the 1600s", STOP[2], "two societies living inside each other"],
    ],
    rh: 84,
    font: "500 28px PS",
    src: "Duula Galaa, p. 335",
  });
  listCard(c, t, {
    id: "gib",
    t0: T.n12 + 0.2,
    t1: E.n12 + 0.6,
    head: "THE GIBE KINGDOMS",
    rows: [
      ["Limmu-Ennarea", GIBE[0]],
      ["Jimma", GIBE[1], "the strongest, rich on trade"],
      ["Gumma", GIBE[2]],
      ["Gomma", GIBE[3]],
      ["Gera", GIBE[4]],
    ],
    rh: 72,
    font: "600 32px SF",
    src: GH,
  });
  listCard(c, t, {
    id: "fel",
    t0: T.n17 + 0.2,
    t1: E.n17 + 0.6,
    head: "FORMERLY INDEPENDENT · FELL",
    rows: [
      ["Oromo republics and kingdoms", FELL[0]],
      ["Kaffa · Wolaita · Sidama", FELL[1]],
      ["the emirate of Harar", FELL[2]],
    ],
    rh: 66,
    font: "500 29px PS",
    src: "Background to Self-determination, p. 7",
  });
  listCard(c, t, {
    id: "not",
    t0: T.n19 + 0.3,
    t1: E.n19 + 0.6,
    head: "NOT ONE PEOPLE AGAINST ANOTHER",
    rows: [
      ["Ras Gobana Dacche", NOT1[0], "an Oromo general, among Menelik's most successful"],
      ["Jimma · the Leeqaa states", NOT1[1], "submitted by agreement, kept their thrones a while"],
    ],
    rh: 84,
    font: "600 30px SF",
    src: GH,
  });
  listCard(c, t, {
    id: "nam",
    t0: T.n22 + 0.3,
    t1: E.n22 + 0.6,
    head: "WHAT TO CALL IT",
    rows: [
      ["unification", NAME[0], "of old territories"],
      ["colonial conquest", NAME[1], "the author's school"],
      ["“merely an apologist thesis”", NAME[2], "the author, on the first"],
    ],
    rh: 84,
    font: "600 30px SF",
    src: "Background to Self-determination, p. 7",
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
  text(c, "ti0", "THE RECORD · PART 5", x + 70, y + 84, "500 28px PM", "#8fa0ff");
  text(c, "ti1", "Kingdoms and Conquest", x + 66, y + 192, "600 88px SF", WHITE);
  text(
    c,
    "ti2",
    "Lords at Gondar, kings in the Gibe, and the conquest of the south",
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
