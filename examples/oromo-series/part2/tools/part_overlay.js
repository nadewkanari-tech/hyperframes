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
const TAGS = [
  ["maxim", 0.0, "01", "Demmeksa, Gadaa Constitution, p. 91", "zenodo.18642900"],
  ["title", T.n04 + 0.6, "02", "Gadaa Constitution, title record", "CC BY 4.0"],
  ["legesse", T.n07, "03", "Constitution, p. 93 · Legesse's eighteen", "zenodo.18642900"],
  ["supreme", T.n09, "04", "Constitution, p. 94", "zenodo.18642900"],
  ["caffee", T.n10, "05", "Constitution, p. 97", "zenodo.18642900"],
  ["tumaa", T.n13, "06", "Demmeksa, Republican and Federal, p. 170", "zenodo.18643066"],
  ["fig35", T.n15, "07", "Republican and Federal, p. 171 · Figure 3.5", "zenodo.18643066"],
  ["fig33", T.n17, "08", "Republican and Federal, p. 147 · Figure 3.3", "zenodo.18643066"],
  ["term", T.n19, "09", "Constitution, p. 99", "zenodo.18642900"],
  ["war", T.n20, "10", "Constitution, p. 96", "zenodo.18642900"],
  ["fig32", T.n25, "11", "Republican and Federal, p. 140 · Figure 3.2", "zenodo.18643066"],
  ["arsi", T.n26, "12", "Republican and Federal, p. 142", "zenodo.18643066"],
  ["fig31", T.n27, "13", "Republican and Federal, p. 139 · Figure 3.1", "zenodo.18643066"],
  ["pan", T.n28, "14", "Republican and Federal, p. 138", "zenodo.18643066"],
  ["limits", T.n29, "15", "Republican and Federal, p. 202", "zenodo.18643066"],
];
function tableTags(c, t, st) {
  const cam = st.cam;
  for (const [k, t0, no, ti, id] of TAGS) {
    const it = IT[k],
      a =
        eo(seg(t, t0 + 0.4, t0 + 0.9)) *
        (1 - seg(t, T.n32 - 0.2, T.n32 + 0.3)) *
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

// marks on the pages (world-anchored; hidden under the loupe)
function tableMarks(c, t, st) {
  const cam = st.cam;
  // the keepers of the law (p. 91)
  {
    const a =
      eo(seg(t, wt("n06", "senior", 0.15), wt("n06", "senior", 0.15) + 0.35)) *
      (1 - seg(t, E.n06 + 0.4, E.n06 + 1.0));
    if (a > 0)
      onItem(c, cam, "maxim", (px) => {
        c.globalAlpha = a;
        box(c, 296, 1280, 386, 1322, 4 * px, SIG, FILL);
      });
  }
  // Legesse's eighteen: the whole list, then the principles the voice names
  {
    const a = 1 - seg(t, E.n24 + 0.8, E.n24 + 1.4);
    if (t > T.n07 + 0.6 && a > 0)
      onItem(c, cam, "legesse", (px) => {
        c.globalAlpha = a;
        const k = eo(seg(t, T.n07 + 0.8, T.n07 + 1.6)) * (1 - seg(t, E.n08 + 0.6, E.n08 + 1.2));
        if (k > 0) {
          box(
            c,
            LIST.x0 - 30,
            LIST.top - 14,
            LIST.x1 + 20,
            lerp(LIST.top - 14, LIST.bot + 12, k),
            4 * px,
          );
          text(c, null, "18", LIST.x0 - 56, LIST.top + 30, "600 46px SF", SIG, { align: "right" });
        }
        const it15 = eo(seg(t, wt("n24", "balance", 0.2) - 0.2, wt("n24", "balance", 0.2) + 0.2));
        if (it15 > 0) {
          const q = ITEM[15];
          box(
            c,
            q[0] - 10,
            q[1] - 6,
            lerp(q[0] - 10, q[2] + 12, it15),
            q[3] + 6,
            4.5 * px,
            SIG,
            FILL,
          );
        }
      });
  }
  // Figure 3.3: the government, then the three branches, then the Qaalluu set apart
  {
    const a = 1 - seg(t, E.n23 + 0.8, E.n23 + 1.4);
    if (t > T.n22 && a > 0)
      onItem(c, cam, "fig33", (px) => {
        c.globalAlpha = a;
        const g = eo(seg(t, T.n22 + 0.4, T.n22 + 0.9));
        if (g > 0) box(c, ...F33.gov, 4 * px, SIG, null);
        [
          ["exe", "ag"],
          ["leg", "al"],
          ["jud", "se"],
        ].forEach(([b, n], i) => {
          const k = eo(seg(t, BR[i], BR[i] + 0.35));
          if (k <= 0) return;
          const on = t < (BR[i + 1] ?? E.n22 + 0.3);
          box(c, ...F33[b], (on ? 5 : 3) * px, SIG, on ? FILL : null);
          c.save();
          c.globalAlpha *= k;
          box(c, ...F33[n], (on ? 5 : 3) * px, SIG, on ? FILL : null);
          c.restore();
        });
        const q = eo(seg(t, wt("n23", "ritual", 0.2) - 0.1, wt("n23", "ritual", 0.2) + 0.4));
        if (q > 0) {
          c.save();
          c.globalAlpha *= q;
          box(c, ...F33.qa, 5 * px, SIG, FILL);
          box(c, ...F33.qaalluu, 5 * px, SIG, FILL);
          c.restore();
        }
      });
  }
  // Figure 3.2: the pyramid fills from the village up
  {
    const a = 1 - seg(t, E.n25 + 1.0, E.n25 + 1.6);
    if (t > PYT[0] - 0.2 && a > 0)
      onItem(c, cam, "fig32", (px) => {
        c.globalAlpha = a;
        const n = PYT.filter((p) => t >= p).length;
        for (let i = 0; i < n; i++) {
          const band = PYR.bands[4 - i],
            k = eo(seg(t, PYT[i], PYT[i] + 0.4)),
            on = i === n - 1,
            hwT = PYR.slope * (band[0] - PYR.apex),
            hwB = PYR.slope * (band[1] - PYR.apex);
          c.save();
          c.globalAlpha *= k;
          c.beginPath();
          c.moveTo(PYR.cx - hwT, band[0] + 4);
          c.lineTo(PYR.cx + hwT, band[0] + 4);
          c.lineTo(PYR.cx + hwB, band[1] - 4);
          c.lineTo(PYR.cx - hwB, band[1] - 4);
          c.closePath();
          c.fillStyle = on ? "rgba(46,75,255,0.18)" : "rgba(46,75,255,0.07)";
          c.fill();
          c.strokeStyle = SIG;
          c.lineWidth = (on ? 5 : 3) * px;
          c.stroke();
          c.restore();
        }
      });
  }
  // Figure 3.1: eight regions, two halves, one nation
  {
    const a = 1 - seg(t, E.n27 + 0.8, E.n27 + 1.4);
    if (t > F31T[1] - 0.2 && a > 0)
      onItem(c, cam, "fig31", (px) => {
        c.globalAlpha = a;
        F31.reg.forEach((r, i) => {
          const k = eo(seg(t, F31T[1] + i * 0.08, F31T[1] + i * 0.08 + 0.3));
          if (k > 0) {
            c.save();
            c.globalAlpha *= k;
            box(c, ...r, 3 * px, SIG, t < F31T[2] ? FILL : null);
            c.restore();
          }
        });
        for (const [kk, ti] of [
          ["boor", F31T[2]],
          ["baar", F31T[2] + 0.25],
          ["nation", F31T[3]],
        ]) {
          const k = eo(seg(t, ti, ti + 0.4));
          if (k <= 0) continue;
          const on = kk === "nation" ? true : t < F31T[3];
          c.save();
          c.globalAlpha *= k;
          box(c, ...F31[kk], (on ? 5 : 3) * px, SIG, on ? FILL : null);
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
    w = o.w || 700;
  const h = 92 + o.rows.length * rh + (o.foot ? 80 : 0) + 44;
  const x = o.x ?? 1170,
    y = o.y ?? 96;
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
  ["Demmeksa, Gadaa Constitution (2020)", "doi 10.5281/zenodo.18642900"],
  ["Demmeksa, Gadaa System: Republican and Federal (2020)", "doi 10.5281/zenodo.18643066"],
  ["quoted there: Legesse 2006 · Atsme Giyorgis (Tafla 1987)", "Teso et al. 2016"],
  ["both chapters: Gadaa System: Heritage of Humanity", "CC BY 4.0"],
];
function summary(c, t) {
  const t0 = T.n32 + 0.2;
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
  text(c, "su-h", "PART 2 · WHAT THE RECORD SHOWS", x + 50, y + 66, "500 24px PM", "#a9b6ff");
  const ITEMS = [
    ["a law above every office", "law"],
    ["made only by an assembly", "made"],
    ["a ruler who reports, and can be removed", "ruler"],
    ["a war leader under civilian rule", "war"],
    ["one voice that could say: wait", "hammered"],
  ];
  ITEMS.forEach(([s, w0], i) => {
    const ti = wt("n32", w0, 0.15 + 0.17 * i) - 0.1,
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
  const sy = y + 490;
  line(c, [x + 50, sy - 30], [x + w - 50, sy - 30], 1.5, "rgba(250,250,247,0.25)");
  SRC.forEach(([a1, a2], i) => {
    const a = eo(seg(t, t0 + 1.0 + i * 0.25, t0 + 1.4 + i * 0.25));
    c.save();
    c.globalAlpha = (1 - out) * a;
    text(c, `src-${i}`, a1, x + 50, sy + 14 + i * 42, "500 22px PS", WHITE);
    text(c, `srci-${i}`, a2, x + w - 50, sy + 14 + i * 42, "400 18px PM", DIMW, { align: "right" });
    c.restore();
  });
  const nx = eo(seg(t, T.n33 + 0.1, T.n33 + 0.5));
  if (nx > 0) {
    c.save();
    c.globalAlpha = (1 - out) * nx;
    c.fillStyle = SIG;
    c.beginPath();
    c.roundRect(x + 50, y + h - 96, 560, 58, 3);
    c.fill();
    text(c, "su-next", "NEXT · PART 3 · THE CAMPAIGNS", x + 74, y + h - 57, "500 26px PM", WHITE);
    c.restore();
  }
  c.restore();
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
  tableTags(c, t, st);
  tableMarks(c, t, st);
  c.restore();
  lensMarks(c, t, st);
  // reading cards (screen)
  const CX = 1120,
    CW = 750;
  const H2 = "500 22px PM",
    HC = "#a9b6ff";
  card(
    c,
    t,
    T.n01 + 1.0,
    E.n01 + 0.6,
    CX,
    74,
    CW,
    [
      ["FROM ORAL TRADITION", 22, H2, HC],
      ["50 principles · 550 laws", 46, "500 46px PM"],
    ],
    "Gadaa Constitution, p. 91",
    "fif",
  );
  card(
    c,
    t,
    T.n02 + 0.6,
    E.n02 + 0.8,
    CX,
    74,
    CW,
    [
      ["THE MAXIM", 22, H2, HC],
      ["Heerri shantama;", 44, "600 44px SF"],
      ["seerri dhibba shaniif shantama.", 44, "600 44px SF"],
      ["the constitution: fifty · the laws: five hundred and fifty", 22, "400 22px PS", DIMW],
    ],
    "Gadaa Constitution, p. 91",
    "max",
  );
  card(
    c,
    t,
    T.n03 + 1.0,
    E.n03 + 0.7,
    CX,
    74,
    CW,
    [
      ["EVERY EIGHT YEARS", 22, H2, HC],
      ["recited aloud to the assembly", 36, "500 36px PS"],
      ["article by article, for review and amendment", 24, "400 24px PS", DIMW],
    ],
    "Gadaa Constitution, p. 91",
    "rec",
  );
  card(
    c,
    t,
    T.n05 + 1.4,
    E.n06 + 0.7,
    CX,
    74,
    CW,
    [
      ["TWO LAYERS OF LAW", 22, H2, HC],
      ["heera · the constitution", 38, "600 38px SF"],
      ["seera · the laws the assembly makes", 38, "600 38px SF"],
      ["kept by the senior hayyuu, for life", 24, "400 24px PS", DIMW],
    ],
    "Gadaa Constitution, pp. 91–92",
    "lay",
  );
  card(
    c,
    t,
    T.n07 + 1.6,
    E.n07 + 0.8,
    CX,
    74,
    CW,
    [
      ["THE FIFTY PRINCIPLES", 22, H2, HC],
      ["18 · Asmarom Legesse, 2006", 34, "500 34px PS"],
      ["from fieldwork among the Borana, 1970s", 22, "400 22px PS", DIMW],
      ["+ 32 · Demmeksa, 2020", 34, "500 34px PS"],
      ["from common Oromo knowledge", 22, "400 22px PS", DIMW],
    ],
    "Gadaa Constitution, pp. 93, 103",
    "fifty",
  );
  card(
    c,
    t,
    T.n08 + 0.3,
    E.n08 + 1.0,
    CX,
    74,
    CW,
    [
      ["HOW THIS FILM USES THE LIST", 22, H2, HC],
      ["the 18: documented fieldwork", 32, "500 32px PS"],
      ["the 32: the author's proposal, “exploratory”", 32, "500 32px PS"],
      ["a reconstruction, for scholars to test", 24, "400 24px PS", DIMW],
    ],
    "Gadaa Constitution, p. 93",
    "use",
  );
  card(
    c,
    t,
    D.sup.full + 0.4,
    D.sup.rise + 0.3,
    CX,
    74,
    CW,
    [
      ["PRINCIPLE 1 · OLAANTUMMAA SEERAA", 22, H2, HC],
      ["no one above the law", 44, "600 44px SF"],
      ["not the Abbaa Gadaa, the war leader, the Qaalluu or the judges", 21, "400 21px PS", DIMW],
    ],
    "Gadaa Constitution, p. 94",
    "sup",
  );
  card(
    c,
    t,
    T.n10 + 1.4,
    E.n10 + 0.8,
    CX,
    74,
    CW,
    [
      ["THE “GREAT LAWMAKERS”", 22, H2, HC],
      ["Dawwe Gobbo · Borana", 34, "500 34px PS"],
      ["Makko Bili · Maccaa", 34, "500 34px PS"],
      ["they chaired the debate; they did not give the law", 22, "400 22px PS", DIMW],
    ],
    "Gadaa Constitution, p. 97",
    "glm",
  );
  card(
    c,
    t,
    T.n11 + 1.0,
    E.n11 + 0.8,
    CX,
    74,
    CW,
    [
      ["THE CAFFEE", 22, H2, HC],
      ["the highest authority", 44, "600 44px SF"],
      ["meets mid-term, every eight years", 24, "400 24px PS", DIMW],
    ],
    "Republican and Federal, p. 146",
    "caf",
  );
  card(
    c,
    t,
    T.n12 + 0.5,
    E.n12 + 0.7,
    CX,
    74,
    CW,
    [
      ["ASMAROM LEGESSE, 2006", 22, H2, HC],
      ["Oromo Democracy", 40, "600 40px SF"],
    ],
    "quoted in Gadaa Constitution, p. 97",
    "leg",
  );
  card(
    c,
    t,
    T.n13 + 1.2,
    E.n13 + 0.8,
    CX,
    74,
    CW,
    [
      ["SEERA TUMAA · “HAMMERED LAW”", 22, H2, HC],
      ["village → clan → district → Caffee", 34, "500 34px PS"],
      ["proposals are refined on the way up", 24, "400 24px PS", DIMW],
    ],
    "Republican and Federal, pp. 146, 170",
    "tum",
  );
  card(
    c,
    t,
    D.obj.full + 0.3,
    D.obj.rise + 0.3,
    CX,
    74,
    CW,
    [
      ["ONE WORD", 22, H2, HC],
      ["“Qabaddhe!”", 56, "600 56px SF"],
      ["“I have hold of it”: one rightful objection stops a law", 22, "400 22px PS", DIMW],
    ],
    "Republican and Federal, p. 170",
    "qab",
  );
  card(
    c,
    t,
    T.n15 + 0.7,
    E.n15 + 0.5,
    CX,
    74,
    CW,
    [
      ["CONSENSUS ONLY", 22, H2, HC],
      ["a whip strikes the ground", 40, "600 40px SF"],
      ["seera baasuu: the law is raised into force", 22, "400 22px PS", DIMW],
    ],
    "Republican and Federal, p. 171",
    "whp",
  );
  card(
    c,
    t,
    T.n16 + 1.0,
    E.n16 + 0.8,
    CX,
    74,
    CW,
    [
      ["THE COST", 22, H2, HC],
      ["attacked while in session", 40, "600 40px SF"],
      ["Atsme Giyorgis, as cited from Bairu Tafla (1987)", 22, "400 22px PS", DIMW],
    ],
    "Republican and Federal, p. 171",
    "cost",
  );
  listCard(c, t, {
    id: "rev",
    t0: T.n17 + 1.2,
    t1: E.n18 + 0.9,
    head: "THE MID-TERM REVIEW",
    rows: [
      ["the council reports to the Caffee", T.n17 + 1.3, "anyone may bring a grievance"],
      ["praise", VERD[0]],
      ["reprimand", VERD[1]],
      ["remove the Abbaa Gadaa", VERD[2]],
      ["dismiss the whole council", VERD[3]],
    ],
    rh: 66,
    foot: ["removal was rare (p. 147)", PA.rare.t0],
    src: "Constitution, p. 95 · Republican and Federal, p. 147",
  });
  card(
    c,
    t,
    T.n19 + 0.8,
    E.n19 + 0.8,
    CX,
    74,
    CW,
    [
      ["PRINCIPLE 8", 22, H2, HC],
      ["one term · eight years", 44, "600 44px SF"],
      ["no second term, no extension", 24, "400 24px PS", DIMW],
    ],
    "Constitution, p. 99, quoting Legesse 2006, p. 219",
    "one",
  );
  card(
    c,
    t,
    T.n20 + 1.0,
    D.war.drop + 0.2,
    CX,
    74,
    CW,
    [
      ["WAR AND PEACE · PRINCIPLE 3", 22, H2, HC],
      ["declared only by the Caffee", 40, "600 40px SF"],
      ["the Abbaa Duulaa carries it out: one war, one term", 22, "400 22px PS", DIMW],
    ],
    "Gadaa Constitution, pp. 95–96",
    "war",
  );
  listCard(c, t, {
    id: "br",
    t0: T.n22 + 1.0,
    t1: E.n22 + 0.7,
    head: "THREE BRANCHES",
    rows: [
      ["Abbaa Gadaa", BR[0], "the executive"],
      ["Abbaa Alangaa", BR[1], "enforces the law: close to a public prosecutor"],
      ["Abbaa Seeraa", BR[2], "keeps the laws in memory; chief justice"],
    ],
    rh: 84,
    src: "Republican and Federal, pp. 147, 152",
  });
  card(
    c,
    t,
    T.n23 + 0.6,
    E.n23 + 0.8,
    CX,
    74,
    CW,
    [
      ["RITUAL AND POLITICS APART", 22, H2, HC],
      ["Qaalluu: hereditary, no secular office", 32, "500 32px PS"],
      ["among the Borana: Gadaa councils move, Qaalluu stay", 22, "400 22px PS", DIMW],
    ],
    "Gadaa Constitution, pp. 101, 103",
    "qal",
  );
  card(
    c,
    t,
    T.n24 + 1.2,
    E.n24 + 0.8,
    CX,
    74,
    CW,
    [
      ["BALANCED OPPOSITION · PRINCIPLE 15", 22, H2, HC],
      ["neighbours in the cycle: rivals", 32, "500 32px PS"],
      ["one step apart: allies", 32, "500 32px PS"],
      ["fathers against sons; grandfathers with grandsons", 22, "400 22px PS", DIMW],
    ],
    "Gadaa Constitution, p. 102, after Legesse 2006",
    "bal",
  );
  listCard(c, t, {
    id: "pyr",
    t0: T.n25 + 1.0,
    t1: E.n25 + 0.9,
    head: "ONE LOCAL POLITY · FROM THE GROUND UP",
    rows: [
      "village · warra",
      "sub-district · qomoo",
      "district · sub-gosa",
      "clan · gosa",
      "the Caffee",
    ].map((s, i) => [s, PYT[i]]),
    rh: 62,
    src: "Republican and Federal, p. 140 · Figure 3.2",
  });
  listCard(c, t, {
    id: "ars",
    t0: T.n26 + 0.5,
    t1: E.n26 + 0.8,
    head: "THE ARSI CAFFEE (MANBADHA)",
    rows: [
      ["20 sub-moiety assemblies", wt("n26", "20", 0.3)],
      ["about 500 sub-clan assemblies", wt("n26", "500", 0.55)],
      ["close to 10,000 village assemblies", wt("n26", "10", 0.85)],
    ],
    rh: 64,
    hl: false,
    font: "500 32px PS",
    src: "Republican and Federal, p. 142, citing Teso et al. 2016",
  });
  card(
    c,
    t,
    T.n27 + 1.0,
    E.n27 + 0.8,
    CX,
    74,
    CW,
    [
      ["A CONFEDERATION", 22, H2, HC],
      ["8 regions → 2 halves → 1 nation", 38, "500 38px PM"],
      ["Booranaa and Baarentuu", 24, "400 24px PS", DIMW],
    ],
    "Republican and Federal, pp. 139–141 · Figure 3.1",
    "con",
  );
  card(
    c,
    t,
    D.pan.full + 0.3,
    D.pan.rise + 0.3,
    CX,
    74,
    CW,
    [
      ["IN PRINCIPLE ONLY", 22, H2, HC],
      ["the assembly of the whole nation", 30, "500 30px PS"],
      ["has not met for centuries", 44, "600 44px SF"],
    ],
    "Republican and Federal, p. 138",
    "pan",
  );
  listCard(c, t, {
    id: "lim",
    t0: T.n29 + 1.0,
    t1: E.n31 + 0.9,
    head: "THE AUTHOR'S OWN LIST OF WEAKNESSES",
    rows: [
      [
        "women: outside the grades and the vote",
        LIMT[0],
        "represented by husbands; the Siiqqee their own assembly",
      ],
      ["party: inherited from the father", LIMT[1]],
      ["first election: at 24 at most, peers only", LIMT[2]],
      ["“right birth”: a set window of years", LIMT[3]],
      ["memory: few written records", LIMT[4]],
    ],
    rh: 70,
    hlEnd: PA.ref.t0,
    foot: ["“it is high time to reform”", PA.ref.t0],
    src: "Republican and Federal, pp. 201–204",
  });
  titleCard(c, t);
  tracker(c, t);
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
  text(c, "ti0", "THE RECORD · PART 2", x + 70, y + 84, "500 28px PM", "#8fa0ff");
  text(c, "ti1", "The Law", x + 66, y + 196, "600 112px SF", WHITE);
  text(
    c,
    "ti2",
    "The constitution that was never written down",
    x + 70,
    y + 268,
    "400 32px PS",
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
  const dimT =
    0.4 * ss(seg(t, E.n04 + 0.2, E.n04 + 0.8)) * (1 - ss(seg(t, T.n05 + 0.3, T.n05 + 0.9)));
  const dimS = 0.32 * ss(seg(t, T.n32, T.n32 + 0.6)) * (1 - ss(seg(t, OFF - 0.3, OFF)));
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
