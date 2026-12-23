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
  [
    "bruce",
    0.0,
    "01",
    "Demmeksa, Age-sets and Gadaa-grades, p. 47 · quoting Bruce",
    "zenodo.18642769",
  ],
  ["title", T.n04 + 0.6, "02", "Age-sets and Gadaa-grades, title record", "CC BY 4.0"],
  ["ages", T.n05, "03", "Age-sets, p. 3 · Figure 1.1", "zenodo.18642769"],
  ["table", T.n06, "04", "Age-sets, p. 9 · Table 1.2", "zenodo.18642769"],
  ["ladder", T.n08, "05", "Age-sets, p. 8 · Figure 1.3", "zenodo.18642769"],
  ["wheel", T.n14, "06", "Age-sets, p. 80 · Figure 1.9", "zenodo.18642769"],
  ["gen", T.n16, "07", "Age-sets, p. 6 · Figure 1.2", "zenodo.18642769"],
  ["elect", T.n18, "08", "Age-sets, p. 48 · Figure 1.5", "zenodo.18642769"],
  ["hand", T.n24, "09", "Age-sets, p. 52", "zenodo.18642769"],
  ["stag", T.n26, "10", "Age-sets, p. 55 · Figure 1.6", "zenodo.18642769"],
  ["lobo", T.n27, "11", "Demmeksa, Gadaa System in Practice, p. 221", "ssrn.6085427"],
  ["chron", T.n28, "12", "Gadaa System in Practice, p. 240", "ssrn.6085427"],
  ["unesco", T.n29, "13", "Gadaa System in Practice, p. 241", "ssrn.6085427"],
  ["siiq", T.n30, "14", "Demmeksa, Gadaa Constitution, p. 127", "zenodo.18642900"],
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
  // 1. the eleven age-sets, one by one
  {
    const a = 1 - seg(t, E.n05 + 0.6, E.n05 + 1.2);
    if (t > AGT[0] - 0.1 && a > 0)
      onItem(c, cam, "ages", (px) => {
        c.globalAlpha = a;
        AGES.forEach((p, i) => {
          const k = eo(seg(t, AGT[i], AGT[i] + 0.3));
          if (k <= 0) return;
          const cur = i === AGES.filter((_, j) => t >= AGT[j]).length - 1;
          box(
            c,
            p[0] - 38,
            604 + 10 * (1 - k),
            p[0] + 38,
            770 - 10 * (1 - k),
            (cur ? 4.5 : 3) * px,
            SIG,
            cur ? FILL : null,
          );
        });
      });
  }
  // the table: rows named in the voice, then the grades column, then the grade that governs
  {
    const a = 1 - seg(t, E.n07 + 0.8, E.n07 + 1.4);
    if (t > T.n06 && a > 0)
      onItem(c, cam, "table", (px) => {
        c.globalAlpha = a;
        const rows = [
          [1, wt("n06", "boys", 0.18)],
          [2, wt("n06", "16", 0.32)],
          [4, wt("n06", "32", 0.66)],
        ];
        for (const [r, t0] of rows) {
          const k = eo(seg(t, t0, t0 + 0.35)),
            dim = 1 - 0.55 * seg(t, T.n07, T.n07 + 0.5);
          if (k <= 0) continue;
          c.save();
          c.globalAlpha = a * dim;
          box(c, 266, ROW(r) - 25, lerp(266, 596, k), ROW(r) + 25, 3 * px, SIG, FILL);
          c.restore();
        }
        const g = eo(seg(t, T.n07 + 0.6, T.n07 + 1.3));
        if (g > 0) box(c, 604, 806, 996, lerp(806, 1372, g), 4 * px, SIG);
        const v = eo(seg(t, wt("n07", "governs", 0.9) - 0.1, wt("n07", "governs", 0.9) + 0.3));
        if (v > 0) box(c, 610, ROW(5) - 24, lerp(610, 990, v), ROW(5) + 24, 4 * px, SIG, FILL);
      });
  }
  // 2. the ladder: a marker climbs, crosses the top, and comes down
  {
    const a = 1 - seg(t, E.n13 + 1.2, E.n13 + 1.8);
    if (t > GT[0] - 0.2 && a > 0)
      onItem(c, cam, "ladder", (px) => {
        c.globalAlpha = a;
        const n = GT.filter((g) => t >= g).length,
          i = Math.max(0, n - 1);
        const nxt = Math.min(10, i + 1),
          u = i < 10 ? eio(clamp((t - GT[i]) / 0.35, 0, 1)) * (t >= GT[nxt] - 0.35 ? 1 : 0) : 0;
        // the path walked so far
        c.strokeStyle = SIG;
        c.lineWidth = 5 * px;
        c.lineCap = "round";
        c.lineJoin = "round";
        c.beginPath();
        c.moveTo(STEP[0][0], STEP[0][1] - 40);
        for (let j = 1; j <= i; j++) c.lineTo(STEP[j][0], STEP[j][1] - 40);
        c.stroke();
        for (let j = 0; j <= i; j++) {
          const k = eo(seg(t, GT[j], GT[j] + 0.3));
          box(
            c,
            STEP[j][0] - 34,
            STEP[j][1] - 33,
            STEP[j][0] + 34,
            STEP[j][1] + 33,
            (j === i ? 5 : 3) * px,
            SIG,
            j === i ? FILL : null,
          );
          if (j < i) dot(c, [STEP[j][0], STEP[j][1] - 40], 7 * px);
          else {
            c.save();
            c.globalAlpha *= k;
            dot(c, [STEP[j][0], STEP[j][1] - 40 - 16 * (1 - k)], 13 * px);
            c.restore();
          }
        }
        // up, across, down: the whole arc once more on line 13
        const w = seg(t, T.n13 + 0.2, E.n13 - 0.2);
        if (w > 0) {
          c.save();
          c.globalAlpha = a * (1 - seg(w, 0.85, 1));
          c.lineWidth = 9 * px;
          c.strokeStyle = "rgba(46,75,255,0.55)";
          c.beginPath();
          const f = eio(w) * 10,
            j0 = Math.floor(f);
          c.moveTo(STEP[0][0], STEP[0][1] - 40);
          for (let j = 1; j <= j0; j++) c.lineTo(STEP[j][0], STEP[j][1] - 40);
          if (j0 < 10) {
            const p = lerp2(STEP[j0], STEP[j0 + 1], f - j0);
            c.lineTo(p[0], p[1] - 40);
          }
          c.stroke();
          c.restore();
        }
        void u;
      });
  }
  // 3. the wheel turns, party by party
  {
    const a = 1 - seg(t, E.n15 + 1.4, E.n15 + 2.0);
    if (t > WT[0] - 0.2 && a > 0)
      onItem(c, cam, "wheel", (px) => {
        c.globalAlpha = a;
        const n = WT.filter((g) => t >= g).length;
        WHL.lab.forEach(([, p], i) => {
          if (i >= n) return;
          const k = eo(seg(t, WT[i], WT[i] + 0.3));
          box(
            c,
            p[0] - 95,
            p[1] - 52 + 6 * (1 - k),
            p[0] + 95,
            p[1] + 52 - 6 * (1 - k),
            (i === n - 1 && t < WEND ? 5 : 3) * px,
            SIG,
            i === n - 1 && t < WEND ? FILL : null,
          );
        });
        const a0 = -Math.PI / 2 + 0.6,
          sw = seg(t, WT[0], WEND);
        if (sw > 0) {
          c.strokeStyle = SIG;
          c.lineWidth = 8 * px;
          c.lineCap = "round";
          c.beginPath();
          c.arc(WHL.c[0], WHL.c[1], WHL.r + 30, a0, a0 + Math.PI * 2 * eio(sw) * 0.985);
          c.stroke();
        }
      });
  }
  // fathers and sons: forty years apart
  {
    const a = 1 - seg(t, E.n16 + 1.2, E.n16 + 1.8);
    if (t > GA[0] - 0.2 && a > 0)
      onItem(c, cam, "gen", (px) => {
        c.globalAlpha = a;
        GA.forEach((g, i) => {
          const k = eo(seg(t, g, g + 0.5));
          if (k <= 0) return;
          const y = GEN.rows[i];
          box(c, 212, y - 27, 498, y + 27, 3.5 * px, SIG, FILL);
          const x1 = lerp(GEN.fx + 6, GEN.sx - 8, k);
          line(c, [GEN.fx + 6, y], [x1, y], 5 * px);
          if (k > 0.95) {
            c.fillStyle = SIG;
            c.beginPath();
            c.moveTo(GEN.sx - 6, y);
            c.lineTo(GEN.sx - 26, y - 11);
            c.lineTo(GEN.sx - 26, y + 11);
            c.fill();
            box(c, 692, y - 27, 988, y + 27, 3.5 * px, SIG, FILL);
          }
          c.save();
          c.globalAlpha *= eo(seg(t, g + 0.4, g + 0.8));
          plate(c, 540, y - 60, 112, 34, 1.1);
          text(c, `g40-${i}`, "+40 yrs", 596, y - 36, "500 20px PM", WHITE, { align: "center" });
          c.restore();
        });
      });
  }
  // 4. the election periods A and B
  {
    const a = 1 - seg(t, E.n23 + 0.8, E.n23 + 1.4);
    if (t > STAGE[0] - 0.2 && a > 0)
      onItem(c, cam, "elect", (px) => {
        c.globalAlpha = a;
        const kA = eo(seg(t, wt("n19", "end", 0.2), wt("n19", "end", 0.2) + 0.4));
        if (kA > 0) {
          ring(c, ELA, 40 * kA + 8, 1, 5 * px);
          box(c, 336, 918, 468, 952, 3.5 * px, SIG, FILL);
        }
        const kB = eo(seg(t, wt("n20", "16", 0.05), wt("n20", "16", 0.05) + 0.4));
        if (kB > 0) {
          ring(c, ELB, 40 * kB + 8, 1, 5 * px);
          line(c, [ELA[0] + 50, ELA[1]], [lerp(ELA[0] + 50, ELB[0] - 50, kB), ELB[1]], 4 * px);
          c.save();
          c.globalAlpha *= kB;
          plate(c, 528, 1000, 140, 34, 1.1);
          text(c, "ab16", "16 years", 598, 1024, "500 20px PM", WHITE, { align: "center" });
          c.restore();
        }
      });
  }
  // 5. staggered succession: one government after the next, each cell outlined in turn
  {
    const a = 1 - seg(t, E.n26 + 1.0, E.n26 + 1.6);
    if (t > T.n26 + 1.4 && a > 0)
      onItem(c, cam, "stag", (px) => {
        c.globalAlpha = a;
        const t0 = T.n26 + 1.6,
          t1 = wt("n26", "replace", 0.7, true);
        STG.forEach((p, j) => {
          const tj = lerp(t0, t1, j / (STG.length - 1)),
            k = eo(seg(t, tj, tj + 0.3));
          if (k <= 0) return;
          const on = t < lerp(t0, t1, (j + 1) / (STG.length - 1)) || j === STG.length - 1;
          box(
            c,
            p[0] - 66,
            p[1] - 19 - 4 * (1 - k),
            p[0] + 66,
            p[1] + 19 + 4 * (1 - k),
            (on ? 5 : 3.5) * px,
            SIG,
            on ? FILL : null,
          );
          if (j > 0) {
            const q = STG[j - 1];
            line(
              c,
              [q[0] + 66, q[1] - 19],
              [lerp(q[0] + 66, p[0] - 66, k), lerp(q[1] - 19, p[1] + 19, k)],
              2.5 * px,
            );
          }
        });
      });
  }
  // underlines under lit passages, on the table
  for (const pa of PAS) {
    if (st.dive && st.dive.pa === pa && st.full > 0.02) continue;
    const a = 1 - seg(t, pa.end, pa.end + 0.6);
    if (t < pa.t0 || a <= 0) continue;
    const ps = litP(pa, t);
    onItem(c, cam, pa.k, (px) => {
      c.globalAlpha = a;
      pa.b.forEach((q, i) => {
        if (ps[i] > 0) line(c, [q[0], q[3] + 6], [lerp(q[0], q[2], ps[i]), q[3] + 6], 3.5 * px);
      });
    });
  }
}

// inside the lens: the lit passage underlined as it is read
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
  text(c, "ti0", "THE RECORD · PART 1", x + 70, y + 84, "500 28px PM", "#8fa0ff");
  text(c, "ti1", "The Ladder", x + 66, y + 196, "600 112px SF", WHITE);
  text(
    c,
    "ti2",
    "How Gadaa organised a life, grade by grade",
    x + 70,
    y + 268,
    "400 32px PS",
    DIMW,
  );
  c.restore();
}

// the eleven grades, listed as the voice names them (screen right)
function gradeList(c, t) {
  const t0 = T.n08 + 1.2,
    t1 = E.n13 + 0.8;
  const k = eo(seg(t, t0, t0 + 0.5)),
    out = seg(t, t1, t1 + 0.4);
  if (k <= 0 || out >= 1) return;
  const x = 1300,
    y = 120,
    w = 570,
    rh = 62;
  const h = 96 + GROWS.length * rh + 54;
  c.save();
  c.globalAlpha = 1 - out;
  wipe(c, x - 4, y - 4, w + 8, h + 8, k);
  plate(c, x, y, w, h, 1.1);
  c.fillStyle = SIG;
  c.fillRect(x, y, 3, h);
  text(c, "gl-h", "THE ELEVEN GRADES · 8 YEARS EACH", x + 30, y + 52, "500 22px PM", "#a9b6ff");
  const cur = GT.filter((g) => t >= g).length - 1;
  GROWS.forEach(([no, nm, gl], i) => {
    const ti = GT[GROWS[i][3][0]],
      a = eo(seg(t, ti, ti + 0.35));
    if (a <= 0) return;
    const yy = y + 96 + i * rh + 30,
      on = GROWS[i][3].includes(cur) && t < T.n13;
    c.save();
    c.globalAlpha = (1 - out) * a * (on || t >= T.n13 ? 1 : 0.62);
    if (on) {
      c.fillStyle = "rgba(46,75,255,0.35)";
      c.fillRect(x + 12, yy - 36, w - 24, rh - 6);
      c.fillStyle = SIG;
      c.fillRect(x + 12, yy - 36, 5, rh - 6);
    }
    text(c, `gl-n${i}`, no, x + 34, yy + 2, "500 22px PM", "#a9b6ff");
    text(c, `gl-m${i}`, nm, x + 128, yy + 2, "500 28px PS", WHITE);
    text(c, `gl-g${i}`, gl, x + 330, yy + 2, "400 22px PS", DIMW);
    c.restore();
  });
  text(c, "gl-s", "Age-sets and Gadaa-grades, pp. 8–9", x + 30, y + h - 22, "400 18px PM", DIMW);
  c.restore();
}

// the election, stage by stage (screen right)
function stagesCard(c, t) {
  const t0 = T.n18 + 1.2,
    t1 = E.n23 + 0.9;
  const k = eo(seg(t, t0, t0 + 0.5)),
    out = seg(t, t1, t1 + 0.4);
  if (k <= 0 || out >= 1) return;
  const S4 = [
    ["1", "End of Qondaala", "six leaders elected on merit"],
    ["2", "+16 years · the Caffee", "clan delegates nominate three"],
    ["3", "The clan whose turn it is", "chooses the First Abbaa Gadaa"],
    ["4", "The Caffee", "examines him, and can refuse"],
  ];
  const x = 1250,
    y = 96,
    w = 620,
    rh = 118;
  const h = 92 + S4.length * rh + 128;
  c.save();
  c.globalAlpha = 1 - out;
  wipe(c, x - 4, y - 4, w + 8, h + 8, k);
  plate(c, x, y, w, h, 1.1);
  c.fillStyle = SIG;
  c.fillRect(x, y, 3, h);
  text(c, "st-h", "ELECTING THE ABBAA GADAA", x + 30, y + 52, "500 22px PM", "#a9b6ff");
  S4.forEach(([no, a1, a2], i) => {
    const a = eo(seg(t, STAGE[i], STAGE[i] + 0.4));
    if (a <= 0) return;
    const yy = y + 92 + i * rh,
      on = t < (STAGE[i + 1] ?? T.n23);
    c.save();
    c.globalAlpha = (1 - out) * a * (on ? 1 : 0.6);
    c.strokeStyle = on ? SIG : "rgba(143,160,255,0.6)";
    c.lineWidth = 3;
    c.beginPath();
    c.arc(x + 58, yy + 42, 24, 0, Math.PI * 2);
    c.stroke();
    if (on) {
      c.fillStyle = SIG;
      c.fill();
    }
    text(c, `st-n${i}`, no, x + 58, yy + 51, "500 24px PM", WHITE, { align: "center" });
    if (i < S4.length - 1)
      line(c, [x + 58, yy + 70], [x + 58, yy + rh + 12], 2, "rgba(143,160,255,0.5)");
    text(c, `st-a${i}`, a1, x + 104, yy + 36, "500 28px PS", WHITE);
    text(c, `st-b${i}`, a2, x + 104, yy + 72, "400 24px PS", DIMW);
    c.restore();
  });
  const e = eo(seg(t, wt("n23", "all", 0.45) - 0.1, wt("n23", "all", 0.45) + 0.4));
  if (e > 0) {
    c.save();
    c.globalAlpha = (1 - out) * e;
    const yy = y + 92 + S4.length * rh + 10;
    c.fillStyle = SIG;
    c.beginPath();
    c.roundRect(x + 30, yy, w - 60, 58, 3);
    c.fill();
    text(
      c,
      "st-eq",
      "all six: an equal vote, and each a veto",
      x + 52,
      yy + 38,
      "500 25px PS",
      WHITE,
    );
    c.restore();
  }
  text(c, "st-s", "Age-sets and Gadaa-grades, pp. 46–48", x + 30, y + h - 22, "400 18px PM", DIMW);
  c.restore();
}

// what the record shows, and where it comes from (the whole table)
const SRC = [
  ["Demmeksa, Age-sets and Gadaa-grades (2020)", "doi 10.5281/zenodo.18642769"],
  ["Demmeksa, Gadaa System in Practice", "doi 10.2139/ssrn.6085427"],
  ["Demmeksa, Gadaa Constitution", "doi 10.5281/zenodo.18642900"],
  ["quoted there: Bruce 1790 · Lobo 1620s · Legesse 2006", "all chapters CC BY 4.0"],
];
function summary(c, t) {
  const t0 = T.n32 + 0.2;
  const k = eo(seg(t, t0, t0 + 0.6)),
    out = seg(t, OFF - 0.35, OFF);
  if (k <= 0 || out >= 1) return;
  const x = 470,
    y = 120,
    w = 980,
    h = 760;
  c.save();
  c.globalAlpha = 1 - out;
  wipe(c, x - 4, y - 4, w + 8, h + 8, k);
  plate(c, x, y, w, h, 1.15);
  c.fillStyle = SIG;
  c.fillRect(x, y, 4, h);
  text(c, "su-h", "PART 1 · WHAT THE RECORD SHOWS", x + 50, y + 66, "500 24px PM", "#a9b6ff");
  const ITEMS = [
    ["elected leaders", "elected"],
    ["fixed terms", "fixed"],
    ["assemblies that could say no", "assemblies"],
    ["power that always moved on", "power"],
  ];
  ITEMS.forEach(([s, w0], i) => {
    const ti = wt("n32", w0, 0.4 + 0.15 * i) - 0.1,
      a = eo(seg(t, ti, ti + 0.35));
    if (a <= 0) return;
    const yy = y + 140 + i * 66;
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
    text(c, `su-${i}`, s, x + 110, yy, "600 40px SF", WHITE);
    c.restore();
  });
  const sy = y + 440;
  line(c, [x + 50, sy - 30], [x + w - 50, sy - 30], 1.5, "rgba(250,250,247,0.25)");
  SRC.forEach(([a1, a2], i) => {
    const a = eo(seg(t, t0 + 1.0 + i * 0.25, t0 + 1.4 + i * 0.25));
    c.save();
    c.globalAlpha = (1 - out) * a;
    text(c, `src-${i}`, a1, x + 50, sy + 14 + i * 42, "500 23px PS", WHITE);
    text(c, `srci-${i}`, a2, x + w - 50, sy + 14 + i * 42, "400 19px PM", DIMW, { align: "right" });
    c.restore();
  });
  const nx = eo(seg(t, T.n33 + 0.1, T.n33 + 0.5));
  if (nx > 0) {
    c.save();
    c.globalAlpha = (1 - out) * nx;
    c.fillStyle = SIG;
    c.beginPath();
    c.roundRect(x + 50, y + h - 96, 470, 58, 3);
    c.fill();
    text(c, "su-next", "NEXT · PART 2 · THE LAW", x + 74, y + h - 57, "500 26px PM", WHITE);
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
  card(
    c,
    t,
    T.n01 + 1.6,
    T.n02 + 0.4,
    CX,
    74,
    CW,
    [
      ["QUOTED ON P. 47", 22, "500 22px PM", "#a9b6ff"],
      ["James Bruce, Scottish traveller", 34, "500 34px PS"],
      ["Travels to Discover the Source of the Nile, 1790", 24, "400 24px PS", DIMW],
    ],
    "Bruce, pp. 403–404 · via Demmeksa, Age-sets p. 47",
    "bru",
  );
  card(
    c,
    t,
    wt("n03", "elected", 0.35) - 0.1,
    E.n03 + 0.7,
    CX,
    600,
    CW,
    [
      ["NOT A KING", 22, "500 22px PM", "#a9b6ff"],
      ["an elected office", 48, "600 48px SF"],
      ["one term · eight years", 28, "400 28px PS", DIMW],
    ],
    null,
    "king",
  );
  card(
    c,
    t,
    T.n14 + 1.6,
    E.n14 + 0.7,
    CX + 40,
    74,
    CW - 40,
    [
      ["FIVE PARTIES", 22, "500 22px PM", "#a9b6ff"],
      ["born into your father's party", 34, "500 34px PS"],
      ["each holds about one fifth of the people", 24, "400 24px PS", DIMW],
    ],
    "Age-sets and Gadaa-grades, p. 2",
    "par",
  );
  card(
    c,
    t,
    T.n15 + 0.5,
    E.n15 + 0.8,
    CX + 40,
    74 + 250,
    CW - 40,
    [
      ["THE CYCLE", 22, "500 22px PM", "#a9b6ff"],
      ["5 parties × 8 years = 40", 46, "500 46px PM"],
    ],
    "p. 80 · Figure 1.9",
    "cyc",
  );
  card(
    c,
    t,
    T.n16 + 1.4,
    E.n16 + 0.8,
    CX + 40,
    74,
    CW - 40,
    [
      ["FATHERS AND SONS", 22, "500 22px PM", "#a9b6ff"],
      ["five grades apart", 40, "600 40px SF"],
      ["a son takes office forty years after his father", 24, "400 24px PS", DIMW],
    ],
    "p. 6 · Figure 1.2; p. 80",
    "fs",
  );
  card(
    c,
    t,
    T.n17 + 1.8,
    E.n17 + 0.8,
    1060,
    640,
    800,
    [
      ["BY DESIGN", 22, "500 22px PM", "#a9b6ff"],
      ["no family, no generation, twice in a row", 34, "500 34px PS"],
    ],
    null,
    "twice",
  );
  card(
    c,
    t,
    T.n24 + 1.8,
    E.n24 + 0.6,
    CX + 40,
    74,
    CW - 40,
    [
      ["THE HANDOVER · EVERY 8 YEARS", 22, "500 22px PM", "#a9b6ff"],
      ["a week of seclusion", 40, "600 40px SF"],
      ["outgoing and incoming councils, together", 24, "400 24px PS", DIMW],
    ],
    "Age-sets and Gadaa-grades, p. 52",
    "sec",
  );
  card(
    c,
    t,
    T.n26 + 1.6,
    E.n26 + 0.8,
    CX + 40,
    74,
    CW - 40,
    [
      ["STAGGERED SUCCESSION", 22, "500 22px PM", "#a9b6ff"],
      ["+4 years as senior Raaba", 40, "600 40px SF"],
      ["beside the government in office", 24, "400 24px PS", DIMW],
    ],
    "p. 55 · Figure 1.6",
    "stg",
  );
  card(
    c,
    t,
    D.lob.full + 0.5,
    D.lob.rise + 0.2,
    CX,
    74,
    CW,
    [
      ["EYEWITNESS · 1620s", 22, "500 22px PM", "#a9b6ff"],
      ["Jerónimo Lobo, Jesuit", 34, "500 34px PS"],
      ["a leader chosen every eight years", 24, "400 24px PS", DIMW],
    ],
    "quoted in Gadaa System in Practice, p. 221",
    "lob",
  );
  card(
    c,
    t,
    T.n28 + 1.8,
    E.n28 + 0.8,
    CX + 40,
    74,
    CW - 40,
    [
      ["THE BORANA CHRONOLOGY", 22, "500 22px PM", "#a9b6ff"],
      ["1424 + 74 × 8 = 2016", 46, "500 46px PM"],
      ["seventy-four elected Abbaa Gadaas, by the chapter's count", 22, "400 22px PS", DIMW],
    ],
    "Gadaa System in Practice, p. 240 (after Legesse 2006)",
    "chr",
  );
  card(
    c,
    t,
    T.n29 + 1.6,
    E.n29 + 0.8,
    CX + 40,
    74,
    CW - 40,
    [
      ["UNESCO · 2016", 22, "500 22px PM", "#a9b6ff"],
      ["Intangible Cultural Heritage", 36, "600 36px SF"],
      ["11th session, Addis Ababa, 28 Nov – 2 Dec 2016", 22, "400 22px PS", DIMW],
    ],
    "Gadaa System in Practice, p. 241",
    "un",
  );
  card(
    c,
    t,
    wt("n30", "office", 0.2) - 0.1,
    E.n30 + 0.8,
    CX + 40,
    74,
    CW - 40,
    [
      ["THE LIMITS", 22, "500 22px PM", "#a9b6ff"],
      ["office: men only", 38, "600 38px SF"],
      ["Siiqqee: married women's own assemblies", 24, "400 24px PS", DIMW],
    ],
    "Gadaa Constitution, p. 127",
    "lim",
  );
  card(
    c,
    t,
    T.n31 + 0.6,
    E.n31 + 0.7,
    1060,
    560,
    800,
    [
      ["ALSO", 22, "500 22px PM", "#a9b6ff"],
      ["practice varied from region to region", 28, "500 28px PS"],
      ["much of the detail comes from oral tradition", 28, "500 28px PS"],
      ["central Oromia: political role broken by conquest, late 1800s", 22, "400 22px PS", DIMW],
    ],
    "Gadaa System in Practice, §4.1",
    "also",
  );
  titleCard(c, t);
  gradeList(c, t);
  stagesCard(c, t);
  tracker(c, t);
  summary(c, t);
  subtitles(c, t);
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
