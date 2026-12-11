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
const DG = "zenodo.18436246";
const TAGS = [
  ["defame", 0.0, "01", "Demmeksa, Duula Galaa, p. 279", DG],
  ["title", T.n04, "02", "Duula Galaa, title record", "CC BY 4.0"],
  ["assim", T.n05, "03", "Duula Galaa, p. 277", DG],
  ["sult", T.n06, "04", "Duula Galaa, p. 278", DG],
  ["subj", T.n13, "05", "Duula Galaa, p. 311", DG],
  ["client", T.n15, "06", "Duula Galaa, p. 312", DG],
  ["dhal", T.n16, "07", "Duula Galaa, p. 328", DG],
  ["sovr", T.n18, "08", "Duula Galaa, p. 314", DG],
  ["equal", T.n18, "09", "Duula Galaa, p. 315", DG],
  ["assem", T.n19, "10", "Duula Galaa, p. 313", DG],
  ["marry", T.n20, "11", "Duula Galaa, p. 329", DG],
  ["agew", T.n21, "12", "Duula Galaa, p. 351", DG],
];
function tableTags(c, t, st) {
  const cam = st.cam;
  for (const [k, t0, no, ti, id] of TAGS) {
    const it = IT[k],
      a =
        eo(seg(t, t0 + 0.4, t0 + 0.9)) *
        (1 - seg(t, T.n33 - 0.2, T.n33 + 0.3)) *
        (1 - seg(t, OFF - 0.3, OFF));
    if (a <= 0) continue;
    const p = w2s(toW(it, [0, -26 / it.k]), cam);
    c.save();
    c.translate(p[0], p[1]);
    c.rotate(cam.th + (it.r * Math.PI) / 180);
    const sc = clamp(cam.z / 0.45, 0.42, 1.25);
    c.scale(sc, sc);
    c.globalAlpha = a * (1 - 0.75 * cmpDim(t));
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

// the ledger: the three stories, the one under test, and the verdicts as they are written in
function ledger(c, t) {
  const k = eo(seg(t, LEDGER.t0, LEDGER.t0 + 0.5)),
    out = seg(t, LEDGER.t1, LEDGER.t1 + 0.4);
  if (k <= 0 || out >= 1) return;
  const x = 56,
    y = 128,
    w = 560,
    rh = 70,
    h = 64 + STORIES.length * rh + 10;
  c.save();
  c.globalAlpha = 1 - out;
  wipe(c, x - 4, y - 4, w + 8, h + 8, k);
  plate(c, x, y, w, h, 1.1);
  c.fillStyle = SIG;
  c.fillRect(x, y, 3, h);
  text(c, "lg-h", "THREE STORIES · TESTED", x + 28, y + 42, "500 20px PM", "#a9b6ff");
  const cur = curStory(t);
  STORIES.forEach((s, i) => {
    const yy = y + 64 + i * rh,
      on = i === cur,
      v = eo(seg(t, s.vt, s.vt + 0.45));
    c.save();
    c.globalAlpha *= on ? 1 : 0.66;
    if (on) {
      c.fillStyle = "rgba(46,75,255,0.35)";
      c.fillRect(x + 12, yy - 2, w - 24, rh - 8);
      c.fillStyle = SIG;
      c.fillRect(x + 12, yy - 2, 5, rh - 8);
    }
    text(c, `lg-n${i}`, String(i + 1), x + 32, yy + 30, "500 22px PM", "#8fa0ff");
    text(c, `lg-${i}`, `“${s.txt}”`, x + 62, yy + 30, "500 24px PS", WHITE);
    if (v > 0) {
      // the story struck through, the record's answer under it
      c.font = "500 24px PS";
      const tw = c.measureText(`“${s.txt}”`).width;
      line(c, [x + 60, yy + 22], [x + 60 + tw * v, yy + 22], 2, "rgba(250,250,247,0.75)");
      c.globalAlpha *= v;
      text(c, `lg-v${i}`, `→ ${s.v}`, x + 62, yy + 56, "500 21px PM", "#c3ccff");
    }
    c.restore();
  });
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

// the mirror: the Mongols beside the Oromo, a row at a time (this film's comparison, not the author's)
const cmpDim = (t) =>
  ss(seg(t, CMP.t0 - 0.4, CMP.t0 + 0.4)) * (1 - ss(seg(t, CMP.t1 - 0.2, CMP.t1 + 0.4)));
const CMP_ROWS = [
  ["PEOPLE", "steppe herders, few cities", "herders and farmers, no capital"],
  ["ASSEMBLY", "the kurultai chose the khan", "the Caffee, every eight years"],
  ["LAW", "the Yassa", "Heera Gadaa"],
  ["ARMY", "units of 10, 100, 1,000", "classes on an eight-year calendar"],
  ["CONQUEST", "among the most violent in history", "violent, as on every side"],
  ["AFTER", "took on the faiths of Persia, China", "frontier groups absorbed"],
  ["REMEMBERED", "the violence, and law and trade", "by the same rule?"],
];
function compare(c, t) {
  const k = eo(seg(t, CMP.t0, CMP.t0 + 0.5)),
    out = seg(t, CMP.t1, CMP.t1 + 0.4);
  if (k <= 0 || out >= 1) return;
  const x = 680,
    y = 74,
    w = 1184,
    rh = 74,
    c0 = x + 30,
    c1 = x + 230,
    c2 = x + 700;
  const h = 150 + CMP_ROWS.length * rh + 70;
  c.save();
  c.globalAlpha = 1 - out;
  wipe(c, x - 4, y - 4, w + 8, h + 8, k);
  plate(c, x, y, w, h, 1.15);
  c.fillStyle = SIG;
  c.fillRect(x, y, 4, h);
  text(
    c,
    "cm-h",
    "A COMPARISON · THIS FILM'S, NOT THE AUTHOR'S",
    c0,
    y + 50,
    "500 21px PM",
    "#a9b6ff",
  );
  const hm = eo(seg(t, CMP_M[0] - 0.4, CMP_M[0])),
    ho = eo(seg(t, CMP_O[0], CMP_O[0] + 0.4));
  if (hm > 0) {
    c.save();
    c.globalAlpha *= hm;
    text(c, "cm-m", "MONGOLS · 13th c.", c1, y + 112, "600 34px SF", WHITE);
    c.restore();
  }
  if (ho > 0) {
    c.save();
    c.globalAlpha *= ho;
    text(c, "cm-o", "OROMO · 16th c.", c2, y + 112, "600 34px SF", WHITE);
    c.restore();
  }
  line(c, [c0, y + 134], [x + w - 30, y + 134], 1.5, "rgba(250,250,247,0.25)");
  CMP_ROWS.forEach(([lab, m, o], i) => {
    const yy = y + 150 + i * rh,
      a = eo(seg(t, CMP_M[i], CMP_M[i] + 0.35)),
      b = eo(seg(t, CMP_O[i], CMP_O[i] + 0.35));
    if (a <= 0) return;
    c.save();
    c.globalAlpha *= a;
    text(c, `cm-l${i}`, lab, c0, yy + 44, "500 19px PM", "#8fa0ff");
    text(c, `cm-a${i}`, m, c1, yy + 44, "500 26px PS", WHITE);
    if (b > 0) {
      c.globalAlpha *= b;
      const last = i === CMP_ROWS.length - 1;
      if (last) {
        c.fillStyle = SIG;
        c.beginPath();
        c.roundRect(c2 - 14, yy + 10, 440, 50, 3);
        c.fill();
      }
      text(c, `cm-b${i}`, o, c2, yy + 44, last ? "600 28px PS" : "500 26px PS", WHITE);
    }
    c.restore();
  });
  text(
    c,
    "cm-s",
    "general history · Demmeksa's chapters do not discuss the Mongols",
    c0,
    y + h - 26,
    "400 18px PM",
    DIMW,
  );
  c.restore();
}

// what the record shows, and where it comes from (the whole table)
const SRC = [
  ["Demmeksa, Duula Galaa (2018), in New Order in East Africa", "doi 10.5281/zenodo.18436246"],
  ["quoted there: Hassen 1990 · Atsme Giyorgis (Tafla 1987)", "Cerulli 1922 · Bermudez"],
  ["the Mongol comparison: general history, not the author's", "CC BY 4.0"],
];
function summary(c, t) {
  const t0 = T.n33 + 0.2;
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
  text(c, "su-h", "PART 4 · WHAT THE RECORD SHOWS", x + 50, y + 66, "500 24px PM", "#a9b6ff");
  const ITEMS = [
    ["land contested for centuries", "land"],
    ["a way for outsiders to become Oromo", "way"],
    ["absorption in both directions", "absorption"],
    ["real limits", "real"],
    ["a rule applied unevenly", "rule"],
  ];
  ITEMS.forEach(([s, w0], i) => {
    const ti = wt("n33", w0, 0.05 + 0.2 * i) - 0.1,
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
  const nx = eo(seg(t, T.n34 + 0.1, T.n34 + 0.5));
  if (nx > 0) {
    c.save();
    c.globalAlpha = (1 - out) * nx;
    c.fillStyle = SIG;
    c.beginPath();
    c.roundRect(x + 50, y + h - 96, 720, 58, 3);
    c.fill();
    text(
      c,
      "su-next",
      "NEXT · PART 5 · KINGDOMS AND CONQUEST",
      x + 74,
      y + h - 57,
      "500 26px PM",
      WHITE,
    );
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
const CARDS = [
  [
    D.def.full + 0.3,
    D.def.rise + 0.3,
    [
      H_("A WHOLE NATION DEFAMED"),
      BIG("“traitors, pagan, and cruel”"),
      SUB("after a war in Shewa, c. 1529: one historian's account (Jiksa),"),
      SUB("given in the chapter with caution"),
    ],
    "Duula Galaa, p. 279",
    "def",
  ],
  [
    T.n05 + 1.2,
    E.n05 + 0.6,
    [H_("BEFORE 1522"), BIG("a frontier of expanding powers", 40)],
    "Duula Galaa, pp. 277–278",
    "b15",
  ],
  [
    PA.zag.t0 - 0.2,
    E.n06 + 0.6,
    [
      H_("AKSUM · ZAGWE · c. 100–1270"),
      BIG("expansion south"),
      SUB("“including into the Oromo land”: the author's reading"),
    ],
    "Duula Galaa, pp. 277–278",
    "zag",
  ],
  [
    T.n07 + 1.0,
    E.n07 + 0.6,
    [
      H_("SEVEN SULTANATES · 14TH CENTURY"),
      MID("Ifat · Dawwaro · Arbabini · Hadiya"),
      MID("Sharka · Bali · Darra"),
    ],
    "Duula Galaa, p. 278, after Delebo",
    "sev",
  ],
  [
    T.n08 + 1.0,
    E.n08 + 0.6,
    [
      H_("AMDE TSION · r. 1314–1344"),
      BIG("the first great expansion south", 40),
      SUB("annexed Oromo communities, after Mohammed Hassen 1990"),
    ],
    "Duula Galaa, p. 278",
    "amd",
  ],
  [
    T.n10 + 1.0,
    E.n10 + 0.6,
    [
      H_("BEFORE THE WARS · 1540s"),
      BIG("a marriage alliance"),
      SUB("a Galaan chief and the aunt of Emperor Galawdewos"),
      SUB("reported by Bermudez"),
    ],
    "Duula Galaa, p. 278, after Gidada 2016",
    "aun",
  ],
  [
    T.n11 + 1.0,
    E.n11 + 0.6,
    [
      H_("THE ADAL WAR · 1529–1543"),
      BIG("Ahmad Gragn"),
      SUB("most of the Christian highlands overrun · both sides exhausted"),
    ],
    "Duula Galaa, p. 279 · general history",
    "adl",
  ],
  [
    T.n13 + 1.2,
    E.n13 + 0.6,
    [H_("THE SECOND STORY"), BIG("conquest, killing,"), BIG("and a way in")],
    "Duula Galaa, pp. 311–315, 327–329",
    "s2",
  ],
  [
    T.n14 + 1.0,
    E.n14 + 0.6,
    [H_("GABBARO"), BIG("“subjects”"), SUB("under Gadaa law, without a full voice in it")],
    "Duula Galaa, p. 311",
    "gab",
  ],
  [
    T.n15 + 1.0,
    E.n15 + 0.6,
    [H_("ARTISANS"), BIG("“not enslaved but clients”", 40), SUB("Cerulli, 1922, quoted")],
    "Duula Galaa, p. 312",
    "art",
  ],
  [
    D.eq.full + 0.3,
    D.eq.rise + 0.3,
    [
      H_("TENS OF THOUSANDS · THE AUTHOR'S ESTIMATE"),
      BIG("“equally Oromo"),
      BIG("as those born to Oromo”"),
    ],
    "Duula Galaa, p. 315",
    "eq",
  ],
  [
    T.n19 + 1.0,
    E.n19 + 0.6,
    [
      H_("EARLY 1600s · THE GABBARO"),
      BIG("their own assembly"),
      SUB("a second Caffee · Hassen 1990, pp. 65, 69"),
    ],
    "Duula Galaa, p. 313",
    "asm",
  ],
  [
    T.n20 + 1.0,
    E.n20 + 0.6,
    [
      H_("c. 1578 · GADAA BIRMAJII"),
      BIG("cross-marriage allowed"),
      SUB("with former enemies at peace · after Atsme Giyorgis"),
    ],
    "Duula Galaa, p. 329",
    "mar",
  ],
  [
    T.n22 + 0.6,
    E.n22 + 0.8,
    [H_("BOTH DIRECTIONS"), BIG("the record of a frontier", 40), SUB("not of an extermination")],
    "Duula Galaa, pp. 311–351",
    "bd",
  ],
  [
    T.n23 + 1.0,
    E.n23 + 0.6,
    [
      H_("THE LIMITS"),
      BIG("absorption is not equality", 40),
      SUB("gabbaro waited generations · artisans “a lower caste”"),
    ],
    "Duula Galaa, p. 312",
    "lim",
  ],
  [
    T.n24 + 1.0,
    E.n24 + 0.6,
    [
      H_("THE AUTHOR'S ARGUMENT · DEBATED"),
      BIG("no slavery under full Gadaa", 40),
      SUB("slavery took root only in the 19th century, he argues"),
    ],
    "Duula Galaa, pp. 313–315",
    "slv",
  ],
  [
    D.moo.full + 0.3,
    D.moo.rise + 0.3,
    [
      H_("THE LATER RECORD · 19TH CENTURY"),
      BIG("“the making and the trading"),
      BIG("of slaves”"),
      SUB("some Oromo kings (Mootii) and traders, with Arab and"),
      SUB("Abyssinian partners"),
    ],
    "Duula Galaa, p. 315",
    "moo",
  ],
  [
    T.n26 + 1.0,
    E.n26 + 0.6,
    [
      H_("SUSENYOS · r. 1607–1632"),
      BIG("“cruelty to the ‘art’"),
      BIG("of government”"),
      SUB("the Agaw ruined in his wars on the Oromo · Hassen 1990"),
    ],
    "Duula Galaa, p. 351",
    "cru",
  ],
];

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
  tableTags(c, t, st);
  tableMarks(c, t, st);
  c.restore();
  lensMarks(c, t, st);
  for (const [t0, t1, rows, src, id] of CARDS) card(c, t, t0, t1, CX, 74, CW, rows, src, id);
  listCard(c, t, {
    id: "st",
    t0: T.n02 - 0.2,
    t1: E.n02 + 0.6,
    head: "THREE STORIES, TOLD FOR CENTURIES",
    rows: STORIES.map((s, i) => [`${i + 1} · “${s.txt}”`, s.t0]),
    rh: 64,
    font: "500 30px PS",
  });
  listCard(c, t, {
    id: "deb",
    t0: T.n09 + 0.3,
    t1: E.n09 + 0.6,
    head: "WHAT IS DEBATED, AND WHAT IS NOT",
    rows: [
      ["how far north the Oromo lived before 1500", DEB[0], "debated"],
      ["which way the earlier expansion ran", DEB[1], "south: the kingdom was expanding"],
    ],
    rh: 84,
    font: "500 27px PS",
    src: "Duula Galaa, pp. 277–279",
  });
  listCard(c, t, {
    id: "vac",
    t0: T.n12 + 0.3,
    t1: E.n12 + 0.7,
    head: "THE VACUUM AFTER ADAL",
    rows: [
      ["explains the speed of the advance", VAC[0]],
      ["not the only cause of the kingdom's losses", VAC[1]],
    ],
    rh: 66,
    font: "500 27px PS",
    foot: ["Adal had taken much of the highlands first", VAC[2]],
  });
  listCard(c, t, {
    id: "mog",
    t0: T.n16 + 1.0,
    t1: E.n17 + 0.7,
    head: "MOGGAASAA · ADOPTION INTO A CLAN",
    rows: [
      ["dhalataa", WORDS[0], "“sons” · the same rights as those born to the clan"],
      ["ilmaan gosaa", WORDS[1], "“sons of the clan” · the Maccaa term"],
      ["yaabbataa", WORDS[2], "“riders” · adopted men in the cavalry"],
    ],
    rh: 84,
    font: "600 32px SF",
    src: "Duula Galaa, p. 328, after Hassen 1990, pp. 63–64",
  });
  listCard(c, t, {
    id: "way",
    t0: T.n18 + 0.3,
    t1: D.eq.drop + 0.2,
    head: "WAYS IN",
    rows: [
      ["moggaasaa", WAYS[0], "a family adopted into a clan"],
      ["Oromsuu", WAYS[1], "naturalization"],
      ["guddifachaa", WAYS[2], "the adoption of individuals"],
    ],
    rh: 80,
    font: "600 32px SF",
    src: "Duula Galaa, p. 314",
  });
  listCard(c, t, {
    id: "ks",
    t0: T.n21 + 0.4,
    t1: E.n21 + 0.6,
    head: "FROM THE KINGDOM'S SIDE",
    rows: [
      ["Sarsa Dengel settles friendly Oromo", KSIDE[0], "in Gojjam and Dembia · after Etefa 2012"],
      ["Oromo soldiers in Susenyos's army", KSIDE[1], "“an important part of the royal army”"],
    ],
    rh: 84,
    font: "500 27px PS",
    src: "Duula Galaa, pp. 329, 351",
  });
  compare(c, t);
  titleCard(c, t);
  tracker(c, t);
  ledger(c, t);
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
  const x = 440,
    y = 330,
    w = 1040,
    h = 330;
  c.save();
  c.globalAlpha = 1 - out;
  wipe(c, x - 4, y - 4, w + 8, h + 8, k);
  plate(c, x, y, w, h, 1.15);
  c.fillStyle = SIG;
  c.fillRect(x, y, 6, h);
  text(c, "ti0", "THE RECORD · PART 4", x + 70, y + 84, "500 28px PM", "#8fa0ff");
  text(c, "ti1", "The Myths", x + 66, y + 196, "600 112px SF", WHITE);
  text(c, "ti2", "Three stories, tested against the record", x + 70, y + 268, "400 32px PS", DIMW);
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
  const dimT =
    0.4 * ss(seg(t, E.n04 + 0.2, E.n04 + 0.8)) * (1 - ss(seg(t, T.n05 + 0.3, T.n05 + 0.9)));
  const dimS = 0.32 * ss(seg(t, T.n33, T.n33 + 0.6)) * (1 - ss(seg(t, OFF - 0.3, OFF)));
  gl.uniform1f(U("uSceneDim"), dimT + dimS + 0.42 * cmpDim(t));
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
