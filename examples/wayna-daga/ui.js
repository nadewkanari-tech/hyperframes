// 2D overlay for the vertical reel: subtitles, map labels, name plates, impact bursts and the white flash of the
// musket shot, speed lines on the charges, the title and end card, and the dips between sets.
import { W, H, CARDS, DUR, DUEL_T1 } from "./story.js";

const cv = document.getElementById("ov"),
  g = cv.getContext("2d");
const clamp = (x, a = 0, b = 1) => Math.max(a, Math.min(b, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const ss = (x) => {
  x = clamp(x);
  return x * x * (3 - 2 * x);
};
const h1 = (n) => {
  n = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return n - Math.floor(n);
};
export async function overlayReady() {
  await Promise.all(
    [
      "700 40px Cinzel",
      "500 40px Cinzel",
      'italic 500 40px "Cormorant Garamond"',
      '600 40px "Cormorant Garamond"',
    ].map((f) => document.fonts.load(f, "A")),
  );
}
const GOLD = "#e2c989",
  CREAM = "#f3ead6",
  ORO = "#f2a46a";
function spaced(text, x, y, sp) {
  const ws = [...text].map((c) => g.measureText(c).width),
    tot = ws.reduce((a, b) => a + b, 0) + sp * (ws.length - 1);
  let cx = x - tot / 2;
  g.textAlign = "center";
  [...text].forEach((c, i) => {
    g.fillText(c, cx + ws[i] / 2, y);
    cx += ws[i] + sp;
  });
  return tot;
}
function wrap(text, maxW) {
  const words = text.split(" "),
    lines = [];
  let cur = "";
  for (const w of words) {
    const nx = cur ? cur + " " + w : w;
    if (g.measureText(nx).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else cur = nx;
  }
  if (cur) lines.push(cur);
  // balance two lines
  if (lines.length === 2) {
    const all = text.split(" ");
    let best = null;
    for (let i = 1; i < all.length; i++) {
      const a = all.slice(0, i).join(" "),
        b = all.slice(i).join(" "),
        m = Math.max(g.measureText(a).width, g.measureText(b).width);
      if (m <= maxW && (!best || m < best[0])) best = [m, a, b];
    }
    if (best) return [best[1], best[2]];
  }
  return lines;
}
function subtitles(t) {
  for (const [a, b, text] of CARDS) {
    if (t < a || t > b) continue;
    const k = ss(seg(t, a, a + 0.12)) * (1 - ss(seg(t, b - 0.12, b)));
    g.save();
    g.globalAlpha = k;
    g.font = '600 54px "Cormorant Garamond"';
    g.textAlign = "center";
    const lines = wrap(text, 920),
      lh = 62,
      y0 = 1480 - ((lines.length - 1) * lh) / 2;
    g.lineJoin = "round";
    lines.forEach((l, i) => {
      g.strokeStyle = "rgba(8,5,4,.85)";
      g.lineWidth = 9;
      g.shadowColor = "rgba(0,0,0,.7)";
      g.shadowBlur = 18;
      g.strokeText(l, W / 2, y0 + i * lh);
      g.shadowBlur = 0;
      g.fillStyle = CREAM;
      g.fillText(l, W / 2, y0 + i * lh);
    });
    g.restore();
  }
}
function labels(L) {
  for (const l of L) {
    if (!l.screen || l.screen.z > 1) continue;
    const { y } = l.screen,
      x = clamp(l.screen.x, l.style === "small" ? 110 : 190, W - (l.style === "small" ? 110 : 190));
    g.save();
    g.globalAlpha = l.k;
    g.shadowColor = "rgba(0,0,0,.9)";
    g.shadowBlur = 14;
    if (l.style === "small") {
      g.font = 'italic 500 34px "Cormorant Garamond"';
      g.fillStyle = CREAM;
      spaced(l.text, x, y - (1 - l.k) * 12, 1);
    } else {
      g.font = "700 38px Cinzel";
      g.fillStyle = l.style === "oromo" ? ORO : GOLD;
      spaced(l.text, x, y - (1 - l.k) * 16, 6);
    }
    g.restore();
  }
}
// name plates: a thin leader line from above the head to a two-line plate
function tags(T) {
  for (const l of T) {
    if (!l.screen || l.screen.z > 1 || l.k <= 0.01) continue;
    const { x, y } = l.screen,
      ty = l.ty ?? y - 150,
      tx = clamp(l.tx ?? x, 200, W - 200);
    g.save();
    g.globalAlpha = l.k;
    g.strokeStyle = "rgba(243,234,214,.7)";
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(x, y - 6);
    g.lineTo(x, lerp(y - 6, ty + 18, ss(l.k)));
    g.lineTo(tx, ty + 18);
    g.stroke();
    g.shadowColor = "rgba(0,0,0,.9)";
    g.shadowBlur = 14;
    g.fillStyle = l.col || GOLD;
    g.font = "700 40px Cinzel";
    spaced(l.text, tx, ty - 22, 5);
    if (l.sub) {
      g.font = 'italic 500 34px "Cormorant Garamond"';
      g.fillStyle = CREAM;
      spaced(l.sub, tx, ty + 6 - 22 + 40, 1);
    }
    g.restore();
  }
}
const lerp = (a, b, u) => a + (b - a) * u;
// radial impact lines, held through the hit-stop
function burst(h, t) {
  const k = t < h.t0 ? 0 : t < h.t0 + h.hold ? 1 : 1 - seg(t, h.t0 + h.hold, h.t0 + h.hold + 0.08);
  if (k <= 0 || !h.screen || h.screen.z > 1) return;
  const { x, y } = h.screen,
    fin = h.kind === "shot",
    n = fin ? 30 : 16,
    r0 = fin ? 90 : 50,
    r1 = fin ? 1100 : 280 * h.p;
  g.save();
  g.globalAlpha = k * (fin ? 0.75 : 0.6);
  g.fillStyle = "#fff6e6";
  const seed = Math.floor(h.tau * 100);
  for (let i = 0; i < n; i++) {
    const a = (i / n) * Math.PI * 2 + h1(seed + i) * 0.3,
      w = 0.012 + h1(seed + i * 3) * 0.02,
      ra = r0 * (0.8 + h1(seed + i * 7) * 0.6),
      rb = r1 * (0.6 + h1(seed + i * 5) * 0.5);
    g.beginPath();
    g.moveTo(x + Math.cos(a - w) * ra, y + Math.sin(a - w) * ra);
    g.lineTo(x + Math.cos(a) * rb, y + Math.sin(a) * rb);
    g.lineTo(x + Math.cos(a + w) * ra, y + Math.sin(a + w) * ra);
    g.fill();
  }
  g.restore();
}
function speedLines(t, a, b, k0 = 0.3) {
  const k = ss(seg(t, a, a + 0.15)) * (1 - ss(seg(t, b - 0.1, b)));
  if (k <= 0) return;
  g.save();
  g.globalAlpha = k0 * k;
  g.fillStyle = "#fff";
  for (let i = 0; i < 30; i++) {
    const y = h1(i) * H,
      len = 160 + h1(i + 40) * 420,
      sp = 2400 + h1(i + 80) * 2600,
      x = ((((h1(i + 9) * W * 2 - t * sp) % (W + len)) + W + len) % (W + len)) - len;
    if (Math.abs(y - H * 0.5) < 380) continue;
    g.fillRect(x, y, len, 2 + (i % 3));
  }
  g.restore();
}
function title(t, a, b, big, sub, y) {
  const k = ss(seg(t, a, a + 0.8)) * (1 - ss(seg(t, b - 0.6, b)));
  if (k <= 0) return;
  g.save();
  g.globalAlpha = k;
  g.shadowColor = "rgba(0,0,0,.9)";
  g.shadowBlur = 22;
  g.fillStyle = GOLD;
  g.font = "700 76px Cinzel";
  big.forEach((line, i) => spaced(line, W / 2, y + i * 88 - (1 - k) * 10, 10));
  g.font = 'italic 500 42px "Cormorant Garamond"';
  g.fillStyle = CREAM;
  spaced(sub, W / 2, y + big.length * 88 + 6, 2);
  g.restore();
}
// dips to black where the reel changes set
const DIPS = [
  [11.0, 0.24],
  [21.8, 0.16],
  [36.0, 0.26],
  [46.8, 0.24],
  [55.4, 0.16],
  [57.8, 0.1],
  [64.2, 0.22],
  [68.6, 0.26],
  [76.4, 0.26],
  [DUEL_T1 + 8.6, 0.3],
];
export function drawOverlay(t, shot, { hits = [], labels: L = [], tags: T = [] } = {}) {
  g.clearRect(0, 0, W, H);
  if (shot.id === "skCharge" || shot.id === "wdCharge")
    speedLines(t, shot.a + 0.1, shot.b - 0.1, 0.22);
  if (shot.id === "dRun") speedLines(t, shot.a, shot.b, 0.3);
  hits.forEach((h) => h.kind !== "whiff" && h.p >= 0.6 && burst(h, t));
  const fin = hits.find((h) => h.kind === "shot");
  if (fin) {
    const k =
      t < fin.t0 ? 0 : t < fin.t0 + 0.05 ? 0.55 : 0.55 * Math.exp(-(t - fin.t0 - 0.05) / 0.12);
    if (k > 0.01) {
      g.fillStyle = `rgba(255,248,235,${k})`;
      g.fillRect(0, 0, W, H);
    }
  }
  labels(L);
  tags(T);
  title(t, 0.4, 4.0, ["WAYNA DAGA"], "Ethiopia and Adal, 1529 – 1543", 330);
  title(t, DUR - 3.8, DUR, ["WAYNA DAGA"], "February 1543", 330);
  subtitles(t);
  // dips and fades
  let f = Math.max(1 - seg(t, 0, 0.6), seg(t, DUR - 0.9, DUR));
  for (const [c, w] of DIPS) f = Math.max(f, 1 - ss(Math.abs(t - c) / w));
  // a white wash out of the duel into the map
  const wsh = 1 - ss(Math.abs(t - DUEL_T1) / 0.3);
  if (wsh > 0) {
    g.fillStyle = `rgba(250,240,222,${wsh * 0.9})`;
    g.fillRect(0, 0, W, H);
  }
  if (f > 0) {
    g.fillStyle = `rgba(0,0,0,${f})`;
    g.fillRect(0, 0, W, H);
  }
}
