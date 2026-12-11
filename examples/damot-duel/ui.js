// 2D overlay: fade, place caption, anime impact bursts on the big hits, the white flash of the final cross,
// speed lines on the last charge, and the end title.
import { tOf } from "./story.js";

const cv = document.getElementById("ov"),
  g = cv.getContext("2d");
const W = 1920,
  H = 1080;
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
    ["700 40px Cinzel", "500 40px Cinzel", 'italic 500 40px "Cormorant Garamond"'].map((f) =>
      document.fonts.load(f, "A"),
    ),
  );
}
const GOLD = "#e2c989";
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
// radial impact lines, held through the hit-stop
function burst(h, t) {
  const k = t < h.t0 ? 0 : t < h.t0 + h.hold ? 1 : 1 - seg(t, h.t0 + h.hold, h.t0 + h.hold + 0.08);
  if (k <= 0 || !h.screen || h.screen.z > 1) return;
  const { x, y } = h.screen,
    n = h.kind === "final" ? 30 : 16,
    r0 = h.kind === "final" ? 90 : 50,
    r1 = h.kind === "final" ? 900 : 260 * h.p;
  g.save();
  g.globalAlpha = k * (h.kind === "final" ? 0.75 : 0.6);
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
function speedLines(t) {
  const a = tOf(8.0),
    b = tOf(8.62),
    k = ss(seg(t, a, a + 0.15)) * (1 - ss(seg(t, b - 0.05, b + 0.1)));
  if (k <= 0) return;
  g.save();
  g.globalAlpha = 0.35 * k;
  g.fillStyle = "#fff";
  for (let i = 0; i < 26; i++) {
    const y = h1(i) * H,
      len = 200 + h1(i + 40) * 500,
      sp = 3000 + h1(i + 80) * 3000,
      x = ((((h1(i + 9) * W * 2 - t * sp) % (W + len)) + W + len) % (W + len)) - len;
    if (Math.abs(y - H / 2) < 260) continue;
    g.fillRect(x, y, len, 2 + (i % 3));
  }
  g.restore();
}
export function drawOverlay(t, shot, hits = []) {
  g.clearRect(0, 0, W, H);
  speedLines(t);
  hits.forEach((h) => h.kind !== "whiff" && h.p >= 0.6 && burst(h, t));
  // the final flash
  const fin = hits.find((h) => h.kind === "final");
  if (fin) {
    const k =
      t < fin.t0 ? 0 : t < fin.t0 + 0.05 ? 0.72 : 0.72 * Math.exp(-(t - fin.t0 - 0.05) / 0.12);
    if (k > 0.01) {
      g.fillStyle = `rgba(255,248,235,${k})`;
      g.fillRect(0, 0, W, H);
    }
  }
  // place caption
  {
    const k = ss(seg(t, 0.5, 0.9)) * (1 - ss(seg(t, 1.9, 2.15)));
    if (k > 0) {
      g.save();
      g.globalAlpha = k;
      g.fillStyle = GOLD;
      g.font = "500 30px Cinzel";
      g.shadowColor = "rgba(0,0,0,.8)";
      g.shadowBlur = 12;
      spaced("THE DAMOT BORDER", W / 2, 948, 8);
      g.font = 'italic 500 30px "Cormorant Garamond"';
      g.fillStyle = "#efe4cc";
      spaced("thirteenth century", W / 2, 992, 2);
      g.restore();
    }
  }
  // title
  {
    const a = 14.0,
      k = ss(seg(t, a, a + 0.7)) * (1 - ss(seg(t, 16.8, 17.3)));
    if (k > 0) {
      g.save();
      g.globalAlpha = k;
      g.shadowColor = "rgba(0,0,0,.85)";
      g.shadowBlur = 20;
      g.fillStyle = GOLD;
      g.font = "700 92px Cinzel";
      spaced("BLADE OF DAMOT", W / 2, 470, 14);
      g.font = 'italic 500 38px "Cormorant Garamond"';
      g.fillStyle = "#efe4cc";
      spaced("a fight test in 2.5D pixel diorama", W / 2, 540, 2);
      g.restore();
    }
  }
  // fades
  const f = Math.max(1 - seg(t, 0, 0.6), seg(t, 17.0, 17.5));
  if (f > 0) {
    g.fillStyle = `rgba(0,0,0,${f})`;
    g.fillRect(0, 0, W, H);
  }
}
