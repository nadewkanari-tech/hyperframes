// 2D overlay: chapter labels, subtitles, dialogue boxes, map labels, the title card, fades and flashes
import { VO, CHAPTERS, T } from "./story.js";

const cv = document.getElementById("ov"),
  g = cv.getContext("2d");
const W = 1920,
  H = 1080;
let DURS = {};
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ss = (x) => {
  x = clamp(x);
  return x * x * (3 - 2 * x);
};

export async function overlayReady() {
  await Promise.all(
    [
      "500 40px Cinzel",
      "700 40px Cinzel",
      'italic 500 40px "Cormorant Garamond"',
      '600 40px "Cormorant Garamond"',
      '500 40px "Cormorant Garamond"',
      '700 40px "Noto Serif Ethiopic"',
    ].map((f) => document.fonts.load(f, f.includes("Ethiopic") ? "ሞተለሚ" : "A")),
  );
  DURS = await (await fetch("voices/dur.json")).json();
}
const GOLD = "#e2c989";
function ornament(cx, y, w, a) {
  g.save();
  g.globalAlpha = a;
  g.fillStyle = GOLD;
  g.lineWidth = 1.5;
  for (const s of [-1, 1]) {
    const gr = g.createLinearGradient(cx, 0, cx + s * w, 0);
    gr.addColorStop(0, "rgba(226,201,137,1)");
    gr.addColorStop(1, "rgba(226,201,137,0)");
    g.strokeStyle = gr;
    g.beginPath();
    g.moveTo(cx + s * 16, y);
    g.lineTo(cx + s * w, y);
    g.stroke();
    g.beginPath();
    g.arc(cx + s * 26, y, 2.5, 0, 7);
    g.fill();
  }
  g.strokeStyle = GOLD;
  g.beginPath();
  g.moveTo(cx, y - 8);
  g.lineTo(cx + 8, y);
  g.lineTo(cx, y + 8);
  g.lineTo(cx - 8, y);
  g.closePath();
  g.stroke();
  g.beginPath();
  g.moveTo(cx, y - 3.5);
  g.lineTo(cx + 3.5, y);
  g.lineTo(cx, y + 3.5);
  g.lineTo(cx - 3.5, y);
  g.closePath();
  g.fill();
  g.restore();
}
function spaced(text, x, y, sp, align = "center") {
  const ws = [...text].map((c) => g.measureText(c).width),
    tot = ws.reduce((a, b) => a + b, 0) + sp * (ws.length - 1);
  let cx = align === "center" ? x - tot / 2 : x;
  const ta = g.textAlign;
  g.textAlign = "center";
  [...text].forEach((c, i) => {
    g.fillText(c, cx + ws[i] / 2, y);
    cx += ws[i] + sp;
  });
  g.textAlign = ta;
  return tot;
}
function glowText(fn, col, blur) {
  g.save();
  g.shadowColor = col;
  g.shadowBlur = blur;
  fn();
  g.restore();
  fn();
}

// —— Chapter label (top-left): numeral + name on a soft dark band ——
function chapter(t) {
  for (const c of CHAPTERS) {
    const a = ss(seg(t, c.t, c.t + 0.6)) * (1 - ss(seg(t, c.t + 4.4, c.t + 5.2)));
    if (a <= 0) continue;
    g.save();
    g.globalAlpha = a;
    const bg = g.createLinearGradient(0, 0, 900, 0);
    bg.addColorStop(0, "rgba(6,5,10,.62)");
    bg.addColorStop(1, "rgba(6,5,10,0)");
    g.fillStyle = bg;
    g.fillRect(0, 56, 900, 130);
    g.textBaseline = "middle";
    g.textAlign = "left";
    g.fillStyle = "#d8c28e";
    g.font = "500 30px Cinzel";
    spaced("CHAPTER " + c.n, 96, 92, 8, "left");
    const lw = 360 * ss(seg(t, c.t + 0.1, c.t + 0.9));
    const gr = g.createLinearGradient(96, 0, 96 + lw, 0);
    gr.addColorStop(0, GOLD);
    gr.addColorStop(1, "rgba(226,201,137,0)");
    g.fillStyle = gr;
    g.fillRect(96, 114, lw, 2);
    g.fillStyle = "#f4ecd8";
    g.font = 'italic 500 52px "Cormorant Garamond"';
    g.shadowColor = "rgba(0,0,0,.8)";
    g.shadowBlur = 8;
    g.fillText(c.name, 96 + (1 - a) * -12, 152);
    g.restore();
  }
}
// —— Dialogue box (navy, gold frame, name plate, typed text) ——
function wrap(text, maxW) {
  const words = text.split(" "),
    lines = [];
  let cur = "";
  for (const w of words) {
    const n = cur ? cur + " " + w : w;
    if (g.measureText(n).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else cur = n;
  }
  if (cur) lines.push(cur);
  return lines;
}
function dialog(t, v) {
  const d = DURS[v.id] || 2.5,
    a = ss(seg(t, v.t - 0.35, v.t)) * (1 - ss(seg(t, v.t + d + 0.5, v.t + d + 0.8)));
  if (a <= 0) return;
  const bw = 1180,
    bh = 190,
    x = (W - bw) / 2,
    y = H - bh - 64 + (1 - a) * 14;
  g.save();
  g.globalAlpha = a;
  const bgr = g.createLinearGradient(0, y, 0, y + bh);
  bgr.addColorStop(0, "rgba(14,18,34,.88)");
  bgr.addColorStop(1, "rgba(6,8,18,.92)");
  g.fillStyle = bgr;
  g.fillRect(x, y, bw, bh);
  g.strokeStyle = "rgba(214,190,130,.9)";
  g.lineWidth = 2;
  g.strokeRect(x + 0.5, y + 0.5, bw - 1, bh - 1);
  g.strokeStyle = "rgba(214,190,130,.35)";
  g.lineWidth = 1;
  g.strokeRect(x + 7.5, y + 7.5, bw - 15, bh - 15);
  for (const [cx, cy] of [
    [x, y],
    [x + bw, y],
    [x, y + bh],
    [x + bw, y + bh],
  ]) {
    g.fillStyle = GOLD;
    g.beginPath();
    g.moveTo(cx, cy - 7);
    g.lineTo(cx + 7, cy);
    g.lineTo(cx, cy + 7);
    g.lineTo(cx - 7, cy);
    g.fill();
  }
  g.font = "600 26px Cinzel";
  const who = v.who.toUpperCase(),
    nw = spacedW(who, 4) + 60;
  g.fillStyle = "rgba(10,12,24,.96)";
  g.fillRect(x + 36, y - 26, nw, 50);
  g.strokeStyle = "rgba(214,190,130,.9)";
  g.lineWidth = 1.5;
  g.strokeRect(x + 36.5, y - 25.5, nw - 1, 49);
  g.fillStyle = "#e8d5a4";
  g.textBaseline = "middle";
  g.textAlign = "left";
  spaced(who, x + 66, y, 4, "left");
  g.font = '500 50px "Cormorant Garamond"';
  g.fillStyle = "#f6f1e6";
  const n = v.sub.length,
    shown = Math.floor(n * clamp((t - v.t + 0.05) / (d * 0.9)));
  const lines = wrap(v.sub, bw - 150);
  let k = shown;
  lines.forEach((L, i) => {
    const s = L.slice(0, Math.max(0, k));
    k -= L.length + 1;
    g.fillText(s, x + 72, y + 84 + i * 60);
  });
  if (shown >= n && Math.floor(t * 2.5) % 2 === 0) {
    g.fillStyle = GOLD;
    const tx = x + bw - 56,
      ty = y + bh - 38;
    g.beginPath();
    g.moveTo(tx - 9, ty - 5);
    g.lineTo(tx + 9, ty - 5);
    g.lineTo(tx, ty + 6);
    g.fill();
  }
  g.restore();
}
function spacedW(text, sp) {
  return [...text].reduce((a, c) => a + g.measureText(c).width, 0) + sp * (text.length - 1);
}
// —— Subtitles ——
function subtitle(t, v) {
  const d = DURS[v.id] || 3,
    a = ss(seg(t, v.t - 0.15, v.t + 0.2)) * (1 - ss(seg(t, v.t + d + 0.35, v.t + d + 0.7)));
  if (a <= 0) return;
  g.save();
  g.globalAlpha = a;
  g.textAlign = "center";
  g.textBaseline = "alphabetic";
  g.font = 'italic 500 50px "Cormorant Garamond"';
  let lines = [v.sub];
  if (g.measureText(v.sub).width > 1500) lines = wrap(v.sub, 1300);
  const y0 = H - 86 - (lines.length - 1) * 58,
    tw = Math.max(...lines.map((l) => g.measureText(l).width));
  g.save();
  g.translate(W / 2, y0 + (lines.length - 1) * 29 - 14);
  g.scale((tw + 420) / 2, 120);
  const sh = g.createRadialGradient(0, 0, 0, 0, 0, 1);
  sh.addColorStop(0, "rgba(0,0,0,.55)");
  sh.addColorStop(0.6, "rgba(0,0,0,.35)");
  sh.addColorStop(1, "rgba(0,0,0,0)");
  g.fillStyle = sh;
  g.fillRect(-1, -1, 2, 2);
  g.restore();
  void tw;
  g.shadowColor = "rgba(0,0,0,.95)";
  g.shadowBlur = 10;
  g.shadowOffsetY = 2;
  g.fillStyle = "#f7f1e3";
  lines.forEach((l, i) => g.fillText(l, W / 2, y0 + i * 58));
  g.restore();
}
// —— Map labels: a parchment plate with a pin line down to the place ——
function labels(t, L) {
  for (const l of L) {
    if (!l.screen) continue;
    const a = ss(seg(t, l.a, l.a + 0.45)) * (1 - ss(seg(t, l.b - 0.4, l.b)));
    if (a <= 0 || l.screen.z > 1) continue;
    const pop = 1 + 0.25 * (1 - ss(seg(t, l.a, l.a + 0.35)));
    const x = l.screen.x,
      y = l.screen.y;
    g.save();
    g.globalAlpha = a;
    g.translate(x, y);
    g.scale(pop, pop);
    g.font = l.big
      ? "700 54px Cinzel"
      : l.small
        ? 'italic 600 38px "Cormorant Garamond"'
        : "700 42px Cinzel";
    const sp = l.small ? 1 : 10,
      tw = l.small ? g.measureText(l.text).width : spacedW(l.text, sp),
      bw = tw + 56,
      bh = l.big ? 76 : 62,
      by = -bh - 26;
    if (!l.river) {
      g.strokeStyle = "rgba(226,201,137,.85)";
      g.lineWidth = 2;
      g.beginPath();
      g.moveTo(0, by + bh);
      g.lineTo(0, -4);
      g.stroke();
      g.fillStyle = GOLD;
      g.fillRect(-3, -6, 6, 6);
    }
    const by2 = l.river ? -bh / 2 : by;
    g.fillStyle = l.river ? "rgba(10,20,28,.0)" : "rgba(16,12,10,.82)";
    g.fillRect(-bw / 2, by2, bw, bh);
    if (!l.river) {
      g.strokeStyle = "rgba(226,201,137,.9)";
      g.lineWidth = 2;
      g.strokeRect(-bw / 2 + 0.5, by2 + 0.5, bw - 1, bh - 1);
    }
    g.textBaseline = "middle";
    g.textAlign = "center";
    g.shadowColor = "rgba(0,0,0,.9)";
    g.shadowBlur = l.river ? 14 : 0;
    g.fillStyle = l.river ? "#e8f0f0" : "#f0dfb0";
    if (l.small) g.fillText(l.text, 0, by2 + bh / 2 + 2);
    else spaced(l.text, 0, by2 + bh / 2 + 3, sp);
    if (l.sub) {
      g.font = 'italic 500 32px "Cormorant Garamond"';
      g.fillStyle = "#e8e0cc";
      g.fillText(l.sub, 0, by2 + bh / 2 + 44);
    }
    g.restore();
  }
}
// —— Title card over the empty throne ——
function title(t) {
  const a = ss(seg(t, 88.2, 89.6)),
    out = 1 - ss(seg(t, 97.6, 98.8));
  if (a <= 0) return;
  g.save();
  g.textAlign = "center";
  g.textBaseline = "middle";
  const vg = g.createRadialGradient(W / 2, 430, 100, W / 2, 430, 900);
  vg.addColorStop(0, "rgba(0,0,0,.5)");
  vg.addColorStop(1, "rgba(0,0,0,.1)");
  g.globalAlpha = a * out;
  g.fillStyle = vg;
  g.fillRect(0, 0, W, H);
  g.globalAlpha = a * out;
  g.font = '700 64px "Noto Serif Ethiopic"';
  g.fillStyle = "#e8cf8e";
  glowText(() => g.fillText("ሞተለሚ", W / 2, 300), "rgba(255,190,110,.5)", 24);
  g.font = "700 126px Cinzel";
  const gr = g.createLinearGradient(0, 360, 0, 470);
  gr.addColorStop(0, "#fff3cf");
  gr.addColorStop(0.55, "#e2c27c");
  gr.addColorStop(1, "#a8803e");
  g.fillStyle = gr;
  glowText(() => spaced("MOTALAMI", W / 2, 418, 16), "rgba(255,200,120,.55)", 40);
  ornament(W / 2, 500, 340 * (0.3 + 0.7 * a), a * out);
  const b = ss(seg(t, 89.4, 90.4));
  g.globalAlpha = b * out;
  g.font = "500 46px Cinzel";
  g.fillStyle = "#f0e2c0";
  spaced("KING OF DAMOT", W / 2, 562, 10);
  const c = ss(seg(t, 91.2, 92.4));
  g.globalAlpha = c * out;
  g.font = 'italic 500 48px "Cormorant Garamond"';
  g.fillStyle = "#f3ead6";
  g.fillText("Half history, half legend.", W / 2, 644);
  const d = ss(seg(t, 93.2, 94.2));
  g.globalAlpha = d * out * 0.8;
  g.font = '500 28px "Cormorant Garamond"';
  g.fillStyle = "#d8cfba";
  g.fillText(
    "Damot, south of the Abay · 13th–15th century · after the Acts of Tekle Haymanot and the chronicles",
    W / 2,
    H - 92,
  );
  g.restore();
}
// —— Fades at the set changes, white flash for the angel ——
const FADES = [
  [18, 0.45, 0.5],
  [39, 0.45, 0.5],
  [75, 0.5, 0.6],
  [87, 0.5, 0.7],
];
function fades(t) {
  let a = 1 - ss(seg(t, 0, 0.9));
  for (const [c, o, i] of FADES) {
    if (t < c && t > c - o) a = Math.max(a, ss((t - (c - o)) / o));
    if (t >= c && t < c + i) a = Math.max(a, 1 - ss((t - c) / i));
  }
  a = Math.max(a, ss(seg(t, 98.2, 99)));
  if (a > 0) {
    g.fillStyle = `rgba(0,0,0,${a})`;
    g.fillRect(0, 0, W, H);
  }
  const f = t >= T.angel && t < T.angel + 0.9 ? Math.pow(1 - (t - T.angel) / 0.9, 2) : 0;
  if (f > 0) {
    g.fillStyle = `rgba(255,246,220,${f * 0.85})`;
    g.fillRect(0, 0, W, H);
  }
}
export function drawOverlay(t, shot, L = []) {
  g.clearRect(0, 0, W, H);
  labels(t, L);
  for (const v of VO) {
    if (v.title) continue;
    if (v.dlg) dialog(t, v);
    else subtitle(t, v);
  }
  chapter(t);
  title(t);
  fades(t);
}
