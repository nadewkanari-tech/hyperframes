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
function box(c, x0, y0, x1, y1, lw, col = SIG, fill = null) {
  if (fill) {
    c.fillStyle = fill;
    c.fillRect(x0, y0, x1 - x0, y1 - y0);
  }
  c.strokeStyle = col;
  c.lineWidth = lw;
  c.beginPath();
  c.roundRect(x0, y0, x1 - x0, y1 - y0, 4 * lw);
  c.stroke();
}
const FILL = "rgba(46,75,255,0.10)";

// world-anchored item tags: number, short title, identifier
const DG = "zenodo.18436246";
const TAGS = [
  ["buttaa", 0.0, "01", "Demmeksa, Duula Galaa, p. 282", DG],
  ["fig5", T.n03, "02", "Duula Galaa, p. 301 · Figure 5", DG],
  ["open", T.n04 + 0.6, "03", "Duula Galaa, p. 277", DG],
  ["bokkuu", T.n06, "04", "Duula Galaa, p. 283", DG],
  ["bali", T.n08, "05", "Duula Galaa, p. 289", DG],
  ["laws", T.n09, "06", "Duula Galaa, p. 292", DG],
  ["fig6", T.n11, "07", "Duula Galaa, p. 323 · Figure 6", DG],
  ["berm", T.n12, "08", "Duula Galaa, p. 294 · Bermudez", DG],
  ["gabra", T.n14, "09", "Duula Galaa, p. 297", DG],
  ["master", T.n15, "10", "Duula Galaa, p. 299", DG],
  ["jugol", T.n17, "11", "Duula Galaa, p. 300", DG],
  ["fasil", T.n18, "12", "Duula Galaa, p. 319", DG],
  ["harar", T.n19, "13", "Duula Galaa, p. 320", DG],
  ["roob", T.n20, "14", "Duula Galaa, p. 322", DG],
  ["exterm", T.n21, "15", "Duula Galaa, p. 324", DG],
  ["susen", T.n23, "16", "Duula Galaa, p. 326", DG],
  ["mulataa", T.n24, "17", "Duula Galaa, p. 332", DG],
  ["treaty", T.n25, "18", "Duula Galaa, p. 338", DG],
  ["caffee", T.n26, "19", "Duula Galaa, p. 339", DG],
  ["nagarit", T.n27, "20", "Duula Galaa, p. 350", DG],
  ["title", T.n29, "21", "Duula Galaa, title record", "CC BY 4.0"],
  ["reclaim", T.n30, "22", "Duula Galaa, p. 281", DG],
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

// the calendar ribbon: twelve eight-year classes, 1522-1618, under the tracker
function ribbon(c, t) {
  const k = eo(seg(t, RIB.t0, RIB.t0 + 0.5)),
    out = seg(t, RIB.t1, RIB.t1 + 0.4);
  if (k <= 0 || out >= 1) return;
  const x = 56,
    y = 128,
    cw = 46,
    gap = 6,
    w = 12 * cw + 11 * gap + 56,
    h = 104;
  c.save();
  c.globalAlpha = 1 - out;
  wipe(c, x - 4, y - 4, w + 8, h + 8, k);
  plate(c, x, y, w, h, 1.1);
  c.fillStyle = SIG;
  c.fillRect(x, y, 3, h);
  const cur = curClass(t),
    done = t >= CL_DONE;
  for (let i = 0; i < 12; i++) {
    const a = eo(seg(t, CELLS[i], CELLS[i] + 0.25));
    if (a <= 0) continue;
    const cx = x + 28 + i * (cw + gap),
      cy = y + 22;
    c.save();
    c.globalAlpha *= a;
    const gen =
      t > GEN[0] && t < E.n07 + 0.8
        ? i < 5 && t < GEN[1]
          ? 1
          : i >= 5 && i < 10 && t >= GEN[1]
            ? 1
            : 0
        : 0;
    if (done || i < cur) c.fillStyle = "rgba(143,160,255,0.55)";
    else if (i === cur) c.fillStyle = SIG;
    else c.fillStyle = gen ? "rgba(46,75,255,0.75)" : "rgba(250,250,247,0.12)";
    c.fillRect(cx, cy, cw, 18);
    if (i === cur && !done) {
      c.strokeStyle = WHITE;
      c.lineWidth = 2;
      c.strokeRect(cx - 1, cy - 1, cw + 2, 20);
    }
    c.restore();
  }
  // the label: the class in the voice, or the frame of the whole
  let lab = "BUTTAA WARS · 1522–1618 · TWELVE CLASSES";
  if (t > GEN[0] && t < E.n07 + 0.8)
    lab = t < GEN[1] ? "THE FATHERS · 1522–1562" : "THE SONS · 1562–1602";
  else if (done) lab = "TWELVE CLASSES · 96 YEARS · 1522–1618";
  else if (cur >= 0) {
    const [n, y0] = CLASSES[cur];
    lab = `${String(cur + 1).padStart(2, "0")} · ${n.toUpperCase()} · ${y0}–${y0 + 8}`;
  }
  text(c, "rib-l", lab, x + 28, y + 80, "500 22px PM", "#c3ccff");
  c.restore();
}

// marks on the pages (world-anchored; hidden under the loupe)
function tableMarks(c, t, st) {
  const cam = st.cam;
  // Figure 5: the fathers named one by one; the two generations; then the class in the voice
  if (t > NAMES[0] - 0.2 && t < OFF)
    onItem(c, cam, "fig5", (px) => {
      const a = 1 - seg(t, T.n33 + 2, T.n33 + 3);
      c.globalAlpha = a;
      F5K.forEach((key, i) => {
        let k = 0,
          on = false;
        if (i < 5 && t < E.n03 + 0.8) {
          k = eo(seg(t, NAMES[i], NAMES[i] + 0.3));
          on = t < (NAMES[i + 1] ?? E.n03 + 0.3);
        } else if (t > GEN[0] && t < E.n07 + 0.8) {
          k = i < 5 ? eo(seg(t, GEN[0], GEN[0] + 0.4)) : eo(seg(t, GEN[1], GEN[1] + 0.4));
          on = i < 5 ? t < GEN[1] : true;
        } else if (t > CLT[0]) {
          const cur = curClass(t);
          k = cur === i || (i < cur && cur < 10) ? 1 : 0;
          on = cur === i;
        }
        if (k <= 0) return;
        const q = F5[key];
        c.save();
        c.globalAlpha *= k;
        box(c, q[0] - 6, q[1] - 6, q[2] + 6, q[3] + 6, (on ? 6 : 3) * px, SIG, on ? FILL : null);
        c.restore();
      });
    });
  // Figure 6: the Oromo between two powers
  {
    const ORO = wt("n11", "oromo", 0.5) - 0.1;
    const a = 1 - seg(t, E.n11 + 0.6, E.n11 + 1.2);
    if (t > ORO - 0.2 && a > 0)
      onItem(c, cam, "fig6", (px) => {
        c.globalAlpha = a;
        for (const [kk, ti] of [
          ["oro", ORO],
          ["aby", POW[0]],
          ["adal", POW[1]],
        ]) {
          const k = eo(seg(t, ti, ti + 0.5));
          if (k <= 0) continue;
          const e = F6[kk];
          c.save();
          c.beginPath();
          c.ellipse(
            e.c[0],
            e.c[1],
            e.r[0],
            e.r[1],
            0,
            -Math.PI / 2,
            -Math.PI / 2 + k * Math.PI * 2,
          );
          c.strokeStyle = SIG;
          c.lineWidth = (kk === "oro" ? 6 : 4) * px;
          c.stroke();
          if (kk === "oro") {
            c.globalAlpha *= 0.7 * k;
            c.fillStyle = "rgba(46,75,255,0.10)";
            c.fill();
          }
          c.restore();
        }
      });
  }
  // lit passages: a pen line under each line as the voice reaches it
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
  ["quoted there: Bahrey 1593 (tr. Getachew Haile 2002)", "Atsme Giyorgis (Tafla 1987)"],
  ["and: Bermudez · Hassen 1990 · Bokku 2011 · Delebo", "CC BY 4.0"],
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
  text(c, "su-h", "PART 3 · WHAT THE RECORD SHOWS", x + 50, y + 66, "500 24px PM", "#a9b6ff");
  const ITEMS = [
    ["wars declared by an assembly", "wars"],
    ["on a fixed eight-year calendar", "calendar"],
    ["fought by classes with names", "classes"],
    ["an ordered army, not a horde", "ordered"],
    ["against two powers expanding too", "powers"],
  ];
  ITEMS.forEach(([s, w0], i) => {
    const ti = wt("n33", w0, 0.1 + 0.18 * i) - 0.1,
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
    c.roundRect(x + 50, y + h - 96, 500, 58, 3);
    c.fill();
    text(c, "su-next", "NEXT · PART 4 · THE MYTHS", x + 74, y + h - 57, "500 26px PM", WHITE);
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
    T.n01 + 1.0,
    E.n02 + 0.6,
    [
      H_("THE WITNESS"),
      BIG("Abba Bahrey, 1593"),
      SUB("a monk of the Christian kingdom"),
      SUB("his record: Amharic translation by Getachew Haile, 2002"),
    ],
    "Duula Galaa, pp. 282, 286",
    "wit",
  ],
  [
    T.n05 + 1.2,
    E.n05 + 0.6,
    [
      H_("THE BUTTAA WARS"),
      BIG("12 campaigns · 1522–1618"),
      SUB("one after each eight-year handover of power"),
    ],
    "Duula Galaa, p. 282, after Jalata 2005",
    "but",
  ],
  [
    T.n06 + 1.0,
    E.n06 + 0.6,
    [
      H_("WHO DECLARES WAR"),
      BIG("the assembly only"),
      SUB("the war leader carries the Abbaa Bokkuu's sceptre as proof"),
    ],
    "Duula Galaa, p. 283",
    "dec",
  ],
  [
    T.n07 + 1.0,
    E.n07 + 0.7,
    [
      H_("TWO GENERATIONS"),
      MID("the fathers · 1522–1562"),
      MID("the sons · 1562–1602"),
      SUB("a son governs forty years after his father"),
    ],
    "Duula Galaa, pp. 287, 301",
    "gen",
  ],
  [
    T.n08 + 1.0,
    E.n08 + 0.6,
    [
      H_("CLASS 1 · MALBAA · 1522–1530"),
      BIG("into Bali"),
      SUB("where was Bali? On the Awash, or near today's Bale:"),
      SUB("disputed"),
    ],
    "Duula Galaa, pp. 282, 289",
    "c1",
  ],
  [
    T.n11 + 1.0,
    E.n11 + 0.6,
    [
      H_("CLASS 3 · KIILOLEE · 1538–1546"),
      BIG("two fronts"),
      SUB("the Christian kingdom and Adal · lowland Dawwaro taken"),
    ],
    "Duula Galaa, pp. 293–294 · map p. 323",
    "c3",
  ],
  [
    D.berm.full + 0.3,
    D.berm.rise + 0.3,
    [
      H_("AN EYEWITNESS · BERMUDEZ, 1540s"),
      BIG("“advanced collected in bodies"),
      BIG("like squadrons”"),
      SUB("a Portuguese commander on the Dawwaro frontier"),
    ],
    "Duula Galaa, p. 294, after Pankhurst 1997",
    "bm",
  ],
  [
    T.n14 + 1.0,
    E.n14 + 0.6,
    [
      H_("CLASS 4 · BIIFOLEE · 1546–1554"),
      BIG("Waj and Fatagar"),
      SUB("captives kept, not killed: “gabra”"),
    ],
    "Duula Galaa, pp. 295, 297",
    "c4",
  ],
  [
    T.n16 + 1.0,
    E.n16 + 0.6,
    [
      H_("HAZALO · 1559"),
      BIG("Adal's army destroyed"),
      SUB("on its march home from killing Emperor Galawdewos"),
    ],
    "Duula Galaa, pp. 299–300",
    "haz",
  ],
  [
    T.n17 + 1.0,
    E.n17 + 0.7,
    [
      H_("HARAR · 1559–1567"),
      BIG("the Jugol wall"),
      SUB("built against the Oromo · a World Heritage site today"),
    ],
    "Duula Galaa, p. 300, after Delebo",
    "jug",
  ],
  [
    T.n18 + 1.2,
    E.n18 + 0.6,
    [
      H_("CLASS 6 · HARMUUFAA · 1562–1570"),
      BIG("the sons take over"),
      SUB("Fasil, royal governor of Damot, killed"),
    ],
    "Duula Galaa, pp. 316, 319",
    "c6",
  ],
  [
    T.n19 + 1.0,
    E.n19 + 0.6,
    [
      H_("HARAR · 1568"),
      BIG("a peace treaty"),
      SUB("the emir and the Abbaa Gadaas · drought 1567–1570"),
    ],
    "Duula Galaa, p. 320, after Levine 1974",
    "tre",
  ],
  [
    T.n20 + 1.0,
    E.n20 + 0.6,
    [
      H_("CLASS 7 · ROOBALEE · 1570–1578"),
      BIG("several fronts at once"),
      SUB("directed from Odaa Nabee, near Addis Ababa"),
    ],
    "Duula Galaa, p. 322",
    "c7",
  ],
  [
    D.ext.full + 0.3,
    T.n22 + 0.2,
    [
      H_("THE KINGDOM STRIKES BACK"),
      MID("Emperor Sarsa Dengel · r. 1563–1597"),
      BIG("“exterminated”"),
      SUB("three Marawwaa branches, near Lake Tana, 1577–78"),
    ],
    "Duula Galaa, p. 324, after Tafla 1987",
    "ext",
  ],
  [
    T.n22 + 0.5,
    D.ext.rise + 0.3,
    [
      H_("BOTH WAYS"),
      BIG("victories and defeats", 40),
      SUB("on every side, in the same chronicles"),
    ],
    "Duula Galaa, pp. 321–325",
    "bw",
  ],
  [
    T.n23 + 1.0,
    E.n23 + 0.6,
    [
      H_("CLASS 8 · BIRMAJII · 1578–1586"),
      BIG("one slow mass"),
      SUB("c. 1580: the boy Susenyos is captured"),
    ],
    "Duula Galaa, pp. 325–326",
    "c8",
  ],
  [
    T.n26 + 1.0,
    E.n26 + 0.6,
    [
      H_("CLASS 10 · DUULOO · 1594–1602"),
      BIG("a Caffee in Gojjam"),
      SUB("then: slower, and divided"),
    ],
    "Duula Galaa, pp. 339, 347",
    "c10",
  ],
  [
    D.nag.full + 0.3,
    D.nag.rise + 0.3,
    [
      H_("1611 · SUSENYOS"),
      BIG("“not only as Luba"),
      BIG("but also as a king”"),
      SUB("adopted among the Oromo · emperor 1607–1632"),
    ],
    "Duula Galaa, p. 350, after Tafla 1987",
    "sus",
  ],
  [
    T.n28 + 0.6,
    E.n28 + 0.8,
    [H_("1522–1618"), BIG("twelve classes"), SUB("ninety-six years, eight at a time")],
    "Duula Galaa, pp. 287–352",
    "all",
  ],
  [
    T.n29 + 1.0,
    E.n29 + 0.7,
    [
      H_("THE AUTHOR'S THESIS"),
      BIG("Duula Galaa"),
      SUB("“restorative movements to reclaim dispossessed"),
      SUB("ancestral lands”"),
    ],
    "Duula Galaa, title record, abstract",
    "the",
  ],
  [
    D.has.full + 0.3,
    D.has.rise + 0.3,
    [
      H_("THE NARROW CLAIM · SUPPORTED"),
      MID("a return to land the Christian state took", 30),
      SUB("“at least in the south of what is today Shewa”"),
      SUB("Mohammed Hassen, 1990"),
    ],
    "Duula Galaa, p. 281",
    "nar",
  ],
  [
    T.n31 + 1.0,
    E.n31 + 0.7,
    [
      H_("THE WIDE CLAIM · CONTESTED"),
      MID("a Father Land from Tanzania to Sudan", 30),
      MID("descent from ancient Kush", 30),
      SUB("some sources, in the author's words, “await validation”"),
    ],
    "Duula Galaa, pp. 279, 281, 331",
    "wid",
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
    id: "nm",
    t0: T.n03 + 0.6,
    t1: E.n03 + 0.6,
    head: "THE CLASSES BAHREY NAMED · THE FATHERS",
    rows: CLASSES.slice(0, 5).map(([n, y0], i) => [`${n} · ${y0}–${y0 + 8}`, NAMES[i]]),
    rh: 60,
    font: "500 30px PS",
    src: "Duula Galaa, p. 301 · Figure 5",
  });
  listCard(c, t, {
    id: "c2",
    t0: T.n09 + 1.0,
    t1: E.n10 + 0.7,
    head: "CLASS 2 · MUUDANAA · 1530–1538 · TWO LAWS",
    rows: [
      ["all the warrior grades must fight", LAW2[0]],
      ["every new class must free new land", LAW2[1]],
    ],
    rh: 70,
    foot: ["“the turning point”, in the author's reading", T.n10 + 0.3],
    src: "Duula Galaa, p. 292, after Bokku 2011",
  });
  listCard(c, t, {
    id: "c5",
    t0: T.n15 + 0.8,
    t1: E.n15 + 0.6,
    head: "CLASS 5 · MICHILLEE · 1554–1562",
    rows: [
      ["a new war law", MICH[0]],
      ["a cavalry", MICH[1]],
      ["they stay on the land they take", MICH[2]],
    ],
    rh: 66,
    src: "Duula Galaa, pp. 298–299, citing Bahrey",
  });
  listCard(c, t, {
    id: "c9",
    t0: T.n24 + 0.8,
    t1: E.n24 + 0.6,
    head: "CLASS 9 · MUL'ATAA · 1586 · THREE DIRECTIONS",
    rows: [
      ["Maccaa", DIRS[0], "from Gindabarat"],
      ["Tuulamaa", DIRS[1], "from Amonat and Walaqa"],
      ["Marawwaa and Wallo", DIRS[2], "from the Bashilo and Mille rivers"],
    ],
    rh: 80,
    foot: ["Bahrey's record ends: 1593", wt("n24", "record", 0.8) - 0.2],
    src: "Duula Galaa, p. 332, after Etefa 2012",
  });
  listCard(c, t, {
    id: "atg",
    t0: T.n25 + 0.8,
    t1: E.n25 + 0.6,
    head: "ATSME GIYORGIS ADDS",
    rows: [
      ["the kingdom copies Oromo shields, songs, decorations", ADDS[0]],
      ["a covenant of peace, except in Foollee", ADDS[1], "Foollee: the month of the handover"],
    ],
    rh: 84,
    font: "500 26px PS",
    src: "Duula Galaa, pp. 337–338, after Tafla 1987",
  });
  listCard(c, t, {
    id: "cau",
    t0: T.n32 + 0.8,
    t1: E.n32 + 0.6,
    head: "OTHER CAUSES HISTORIANS WEIGH",
    rows: [
      ["the vacuum after the Adal war", CAUSE[0]],
      ["drought and famine", CAUSE[1]],
      ["the eight-year rhythm itself", CAUSE[2]],
    ],
    rh: 64,
    hlEnd: SYS,
    foot: ["not chaos, but a system", SYS],
    src: "e.g. Hassen 1990; Pankhurst 1997",
  });
  titleCard(c, t);
  tracker(c, t);
  ribbon(c, t);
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
  text(c, "ti0", "THE RECORD · PART 3", x + 70, y + 84, "500 28px PM", "#8fa0ff");
  text(c, "ti1", "The Campaigns", x + 66, y + 196, "600 112px SF", WHITE);
  text(c, "ti2", "Twelve wars, eight years apart: 1522–1618", x + 70, y + 268, "400 32px PS", DIMW);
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
  gl.uniform1f(U("uSceneDim"), dimT + dimS);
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
