// Procedural textures (Canvas2D): terrazzo, carpet, tube fixtures, the rule sheet, key rack, switchboard, ledger, street, signs
// All deterministic (mulberry seed), no external images
import * as THREE from "three";
import { mulberry } from "/core/lib.js";

const cv = (w, h) => {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
};
function tex(c, { srgb = true, repeat = true, aniso = 8 } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = aniso;
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  return t;
}
// Paper/cloth texture base noise: lots of small translucent dots
function grain(x, w, h, n, a, R, cols) {
  for (let i = 0; i < n; i++) {
    x.fillStyle = cols[Math.floor(R() * cols.length)];
    x.globalAlpha = a * (0.3 + R() * 0.7);
    const s = 1 + R() * 2;
    x.fillRect(R() * w, R() * h, s, s);
  }
  x.globalAlpha = 1;
}

// Carpet: low-pile industrial carpet, mustard brown + mottled; R/G/B texture + a separate greyscale "pile relief" map as the source for roughness/normals
export function carpet() {
  const S = 512,
    c = cv(S, S),
    x = c.getContext("2d"),
    R = mulberry(23);
  x.fillStyle = "#727148";
  x.fillRect(0, 0, S, S);
  // Hotel carpet: a darker lattice of small diamonds, worn soft
  x.strokeStyle = "rgba(52,54,28,.55)";
  x.lineWidth = 7;
  for (let k = -4; k <= 4; k++) {
    x.beginPath();
    x.moveTo(k * 128, 0);
    x.lineTo(k * 128 + S, S);
    x.stroke();
    x.beginPath();
    x.moveTo(k * 128 + S, 0);
    x.lineTo(k * 128, S);
    x.stroke();
  }
  x.fillStyle = "rgba(150,146,96,.35)";
  for (let i = 0; i < 4; i++)
    for (let j = 0; j < 4; j++) {
      const cx = i * 128 + 64,
        cy = j * 128;
      x.beginPath();
      x.moveTo(cx, cy - 18);
      x.lineTo(cx + 14, cy);
      x.lineTo(cx, cy + 18);
      x.lineTo(cx - 14, cy);
      x.fill();
    }
  grain(x, S, S, 90000, 0.22, R, ["#56552f", "#8d8b5c", "#666540", "#9c9a68", "#4a4927"]);
  for (let j = 0; j < S; j += 3) {
    x.fillStyle = `rgba(40,42,20,${0.05 + R() * 0.05})`;
    x.fillRect(0, j, S, 1);
  }
  return tex(c);
}

// Mineral-fibre ceiling tiles: 0.6 × 1.2 m each, the texture covers 1.2 × 1.2 (two tiles); the T-bar grid is drawn on the edges
// Text layout
function wrap(x, text, maxW) {
  const words = text.split(" "),
    lines = [];
  let cur = "";
  for (const w of words) {
    const t = cur ? cur + " " + w : w;
    if (x.measureText(t).width > maxW && cur) {
      lines.push(cur);
      cur = w;
    } else cur = t;
  }
  if (cur) lines.push(cur);
  return lines;
}
// Brass room plate on the door (0.16 × 0.08 m)
export function plate(num) {
  const W = 320,
    H = 160,
    c = cv(W, H),
    x = c.getContext("2d"),
    R = mulberry(num);
  const g = x.createLinearGradient(0, 0, W, H);
  g.addColorStop(0, "#b89a5a");
  g.addColorStop(0.5, "#8f7440");
  g.addColorStop(1, "#a88a4e");
  x.fillStyle = g;
  x.fillRect(0, 0, W, H);
  grain(x, W, H, 4000, 0.12, R, ["#5c4a26", "#d8c08a"]);
  x.strokeStyle = "rgba(40,30,12,.8)";
  x.lineWidth = 6;
  x.strokeRect(10, 10, W - 20, H - 20);
  x.fillStyle = "#1e170c";
  x.font = "700 104px 'IBM Plex Sans Condensed'";
  x.textAlign = "center";
  x.textBaseline = "middle";
  x.fillText(String(num), W / 2, H / 2 + 6);
  for (const [px, py] of [
    [24, H / 2],
    [W - 24, H / 2],
  ]) {
    x.fillStyle = "#3a2d14";
    x.beginPath();
    x.arc(px, py, 6, 0, 7);
    x.fill();
  }
  return tex(c, { repeat: false, aniso: 16 });
}
// Painted panel door (0.9 × 2.1 m), olive-brown gloss paint over wood
export function door() {
  const W = 256,
    H = 600,
    c = cv(W, H),
    x = c.getContext("2d"),
    R = mulberry(61);
  x.fillStyle = "#4c4a2e";
  x.fillRect(0, 0, W, H);
  for (let i = 0; i < W; i += 2) {
    x.fillStyle = `rgba(30,28,14,${0.04 + 0.05 * R()})`;
    x.fillRect(i, 0, 1, H);
  }
  for (const [y0, y1] of [
    [40, 280],
    [320, 560],
  ]) {
    x.strokeStyle = "rgba(20,20,8,.55)";
    x.lineWidth = 5;
    x.strokeRect(36, y0, W - 72, y1 - y0);
    x.strokeStyle = "rgba(160,156,110,.22)";
    x.lineWidth = 3;
    x.strokeRect(42, y0 + 6, W - 84, y1 - y0 - 12);
  }
  grain(x, W, H, 5000, 0.08, R, ["#2c2a16", "#77744c"]);
  return tex(c, { repeat: false });
}

// Terrazzo floor: cream cement with marble chips, laid in 0.4 m tiles (texture = 0.8 m, four tiles)
export function terrazzo() {
  const S = 1024,
    c = cv(S, S),
    x = c.getContext("2d"),
    R = mulberry(77);
  x.fillStyle = "#c9c0a6";
  x.fillRect(0, 0, S, S);
  grain(x, S, S, 60000, 0.25, R, ["#b3a98d", "#ddd5bd", "#a79d82"]);
  const chips = ["#4b4a44", "#6f6a5f", "#e9e4d6", "#8f8676", "#5d6f5a", "#9a6b4e", "#2f2e2b"];
  for (let i = 0; i < 9000; i++) {
    const px = R() * S,
      py = R() * S,
      r = 1.5 + R() * R() * 9;
    x.fillStyle = chips[Math.floor(R() * chips.length)];
    x.globalAlpha = 0.55 + R() * 0.45;
    x.beginPath();
    const n = 5 + Math.floor(R() * 3);
    for (let k = 0; k < n; k++) {
      const a = (k / n) * 6.283 + R() * 0.6,
        rr = r * (0.6 + R() * 0.6);
      if (k) x.lineTo(px + Math.cos(a) * rr, py + Math.sin(a) * rr);
      else x.moveTo(px + Math.cos(a) * rr, py + Math.sin(a) * rr);
    }
    x.fill();
  }
  x.globalAlpha = 1;
  // tile joints (dark cement lines) and a slight difference in tone between tiles
  for (let i = 0; i < 2; i++)
    for (let j = 0; j < 2; j++) {
      x.fillStyle = `rgba(${R() < 0.5 ? "255,250,230" : "60,55,40"},${0.03 + R() * 0.04})`;
      x.fillRect(i * 512, j * 512, 512, 512);
    }
  x.fillStyle = "rgba(55,50,38,.55)";
  for (const p of [0, 512]) {
    x.fillRect(p, 0, 3, S);
    x.fillRect(0, p, S, 3);
  }
  return tex(c);
}

// A bare fluorescent batten: a white metal channel with one tube (0.12 × 1.2 m). Bright where the tube is
export function batten() {
  const W = 64,
    H = 512,
    c = cv(W, H),
    x = c.getContext("2d");
  x.fillStyle = "#8d8a7c";
  x.fillRect(0, 0, W, H);
  x.fillStyle = "#b9b5a4";
  x.fillRect(4, 0, W - 8, H);
  const g = x.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0, "rgba(255,255,250,0)");
  g.addColorStop(0.3, "rgba(255,255,250,.6)");
  g.addColorStop(0.5, "rgba(255,255,252,1)");
  g.addColorStop(0.7, "rgba(255,255,250,.6)");
  g.addColorStop(1, "rgba(255,255,250,0)");
  x.fillStyle = g;
  x.fillRect(10, 22, W - 20, H - 44);
  x.fillStyle = "#6e6a5c"; // end caps
  x.fillRect(8, 0, W - 16, 22);
  x.fillRect(8, H - 22, W - 16, 22);
  x.fillStyle = "rgba(90,80,60,.5)"; // blackened tube ends
  x.fillRect(12, 22, W - 24, 14);
  x.fillRect(12, H - 36, W - 24, 14);
  return tex(c, { repeat: false });
}

function paperBase(x, W, H, R, age = 0.6) {
  x.fillStyle = "#ece5c8";
  x.fillRect(0, 0, W, H);
  const eg = x.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, H * 0.75);
  eg.addColorStop(0, "rgba(0,0,0,0)");
  eg.addColorStop(1, `rgba(150,120,50,${0.18 + age * 0.2})`);
  x.fillStyle = eg;
  x.fillRect(0, 0, W, H);
  grain(x, W, H, (W * H) / 40, 0.06, R, ["#8c7c55", "#fff9e6"]);
}
export const RULES = [
  "Film every guest who arrives after midnight.",
  "This hotel has three floors: rooms 101 to 312.",
  "On Pagume 6, if she asks for 404, give her the key.",
  "Do not go up with her. Do not answer 404.",
  "Never write your own name in the ledger.",
];
// The rule sheet behind the desk: portrait 0.32 × 0.44 m, typed, laminated with yellowed tape
export function rules() {
  const W = 960,
    H = 1320,
    c = cv(W, H),
    x = c.getContext("2d"),
    R = mulberry(9);
  paperBase(x, W, H, R, 0.7);
  const ink = "#1d1b17",
    M = 70;
  x.fillStyle = ink;
  x.textBaseline = "alphabetic";
  x.font = "700 28px 'IBM Plex Sans Condensed'";
  x.fillText("FRONT DESK — NIGHT", M, 104);
  const f = "FORM ND-4 · REV. 9";
  x.fillText(f, W - M - x.measureText(f).width, 104);
  x.fillRect(M, 122, W - 2 * M, 5);
  x.font = "700 84px 'IBM Plex Sans Condensed'";
  x.fillText("NIGHT DESK RULES", M, 226);
  x.font = "700 50px 'Noto Sans Ethiopic'";
  x.fillText("የሌሊት ተረኛ መመሪያ", M, 300);
  x.fillRect(M, 330, W - 2 * M, 2);
  let y = 430;
  RULES.forEach((r, i) => {
    x.font = "700 50px 'IBM Plex Sans'";
    x.fillText(`${i + 1}.`, M, y);
    x.font = "600 50px 'IBM Plex Sans'";
    for (const ln of wrap(x, r, W - 2 * M - 70)) {
      x.fillText(ln, M + 70, y);
      y += 60;
    }
    y += 34;
  });
  x.fillRect(M, H - 150, W - 2 * M, 2);
  x.font = "400 32px 'IBM Plex Sans'";
  x.fillStyle = "#3a362d";
  x.fillText("The Management thanks you.", M, H - 96);
  for (let i = 0; i < 80; i++) {
    x.fillStyle = `rgba(30,30,30,${R() * 0.25})`;
    x.fillRect(R() * W, R() * H, 1 + R() * 3, 1 + R() * 2);
  }
  // a fold and a coffee ring
  x.fillStyle = "rgba(0,0,0,.05)";
  x.fillRect(0, H * 0.5, W, 3);
  x.strokeStyle = "rgba(110,70,30,.18)";
  x.lineWidth = 9;
  x.beginPath();
  x.arc(W - 170, H - 260, 62, 0.3, 5.6);
  x.stroke();
  return tex(c, { repeat: false, aniso: 16 });
}

function keyShape(x, cx, top, s, col, tag, tagCol = "#d8cfb4") {
  // hook
  x.fillStyle = "#3c3526";
  x.fillRect(cx - 3 * s, top - 4 * s, 6 * s, 10 * s);
  // ring
  x.strokeStyle = "#9b8450";
  x.lineWidth = 2.5 * s;
  x.beginPath();
  x.arc(cx, top + 10 * s, 6 * s, 0, 7);
  x.stroke();
  // key: bow, shaft, bit
  x.fillStyle = col;
  x.beginPath();
  x.arc(cx, top + 22 * s, 6 * s, 0, 7);
  x.fill();
  x.fillRect(cx - 1.6 * s, top + 26 * s, 3.2 * s, 26 * s);
  x.fillRect(cx, top + 44 * s, 6 * s, 3 * s);
  x.fillRect(cx, top + 49 * s, 5 * s, 3 * s);
  // teardrop tag
  if (tag) {
    x.fillStyle = tagCol;
    x.beginPath();
    x.ellipse(cx + 10 * s, top + 44 * s, 9 * s, 15 * s, -0.25, 0, 7);
    x.fill();
    x.strokeStyle = "rgba(40,30,15,.5)";
    x.lineWidth = s;
    x.stroke();
    x.fillStyle = "#2a2417";
    x.font = `700 ${9 * s}px 'IBM Plex Sans Condensed'`;
    x.textAlign = "center";
    x.save();
    x.translate(cx + 10 * s, top + 46 * s);
    x.rotate(-0.25);
    x.fillText(tag, 0, 0);
    x.restore();
    x.textAlign = "left";
  }
}
// Key rack: a varnished board 1.4 × 0.7 m, three rows of hooks (floors 1 to 3), twelve rooms each. Some keys are out
export function keyRack() {
  const W = 1400,
    H = 700,
    c = cv(W, H),
    x = c.getContext("2d"),
    R = mulberry(404);
  x.fillStyle = "#5a3d22";
  x.fillRect(0, 0, W, H);
  for (let i = 0; i < H; i += 3) {
    x.fillStyle = `rgba(30,18,8,${0.08 + 0.1 * Math.abs(Math.sin(i * 0.031 + Math.sin(i * 0.007) * 3))})`;
    x.fillRect(0, i, W, 2);
  }
  grain(x, W, H, 20000, 0.1, R, ["#2e1d0e", "#7a5631"]);
  x.strokeStyle = "rgba(20,12,4,.8)";
  x.lineWidth = 10;
  x.strokeRect(5, 5, W - 10, H - 10);
  // brass title plate
  x.fillStyle = "#a88a4e";
  x.fillRect(W / 2 - 170, 18, 340, 56);
  x.fillStyle = "#231a0c";
  x.font = "700 34px 'Noto Sans Ethiopic'";
  x.textAlign = "center";
  x.fillText("ቁልፍ · KEYS", W / 2, 58);
  x.textAlign = "left";
  const out = new Set([104, 107, 111, 203, 206, 209, 302, 305, 310]);
  for (let f = 1; f <= 3; f++) {
    const y0 = 100 + (f - 1) * 196;
    for (let k = 1; k <= 12; k++) {
      const n = f * 100 + k,
        cx = 70 + (k - 1) * 114;
      x.fillStyle = "#e6dcc0";
      x.fillRect(cx - 26, y0, 52, 24);
      x.fillStyle = "#221a10";
      x.font = "700 20px 'IBM Plex Sans Condensed'";
      x.textAlign = "center";
      x.fillText(String(n), cx, y0 + 19);
      x.textAlign = "left";
      keyShape(x, cx, y0 + 36, 2, "#b59a5c", out.has(n) ? null : String(n));
      if (out.has(n)) {
        x.fillStyle = "#3c3526";
        x.fillRect(cx - 6, y0 + 28, 12, 20);
      }
    }
  }
  return tex(c, { repeat: false, aniso: 16 });
}
// The key that was not there: an old iron hook + a heavy key with a brass tag "404" (0.14 × 0.26 m)
export function key404() {
  const W = 280,
    H = 520,
    c = cv(W, H),
    x = c.getContext("2d");
  x.clearRect(0, 0, W, H);
  x.fillStyle = "#1e1a14";
  x.fillRect(W / 2 - 12, 0, 24, 40);
  x.beginPath();
  x.arc(W / 2, 46, 14, 0, Math.PI);
  x.lineWidth = 8;
  x.strokeStyle = "#1e1a14";
  x.stroke();
  x.strokeStyle = "#5c4a2a";
  x.lineWidth = 7;
  x.beginPath();
  x.arc(W / 2, 74, 22, 0, 7);
  x.stroke();
  x.fillStyle = "#4a3b26";
  x.beginPath();
  x.arc(W / 2, 120, 26, 0, 7);
  x.fill();
  x.fillStyle = "#1a140c";
  x.beginPath();
  x.arc(W / 2, 120, 11, 0, 7);
  x.fill();
  x.fillStyle = "#4a3b26";
  x.fillRect(W / 2 - 8, 140, 16, 190);
  x.fillRect(W / 2, 290, 40, 14);
  x.fillRect(W / 2, 312, 32, 14);
  // tag on a short chain
  x.strokeStyle = "#5c4a2a";
  x.lineWidth = 4;
  x.beginPath();
  x.moveTo(W / 2 + 20, 92);
  x.lineTo(W / 2 + 60, 330);
  x.stroke();
  x.fillStyle = "#8a6d36";
  x.beginPath();
  x.ellipse(W / 2 + 64, 410, 56, 86, 0.08, 0, 7);
  x.fill();
  x.strokeStyle = "#3b2c12";
  x.lineWidth = 5;
  x.stroke();
  x.fillStyle = "#1d150a";
  x.font = "700 52px 'IBM Plex Sans Condensed'";
  x.textAlign = "center";
  x.fillText("404", W / 2 + 64, 426);
  const t = tex(c, { repeat: false, aniso: 16 });
  return t;
}
// Switchboard (annunciator) on the back wall: 0.7 × 0.5 m. One lamp per room; a 404 lamp under old tape at the bottom right
export const LAMP404 = { u: 0.86, v: 0.84 };
export function switchboard() {
  const W = 1050,
    H = 750,
    c = cv(W, H),
    x = c.getContext("2d"),
    R = mulberry(13);
  x.fillStyle = "#3b2a19";
  x.fillRect(0, 0, W, H);
  grain(x, W, H, 16000, 0.1, R, ["#20160b", "#6a4b2c"]);
  x.fillStyle = "#1d1b18";
  x.fillRect(40, 40, W - 80, H - 80);
  x.fillStyle = "#c8bc98";
  x.font = "700 34px 'Noto Sans Ethiopic'";
  x.textAlign = "center";
  x.fillText("ስልክ · TELEPHONE", W / 2, 96);
  for (let f = 1; f <= 3; f++)
    for (let k = 1; k <= 12; k++) {
      const cx = 104 + (k - 1) * 76,
        cy = 170 + (f - 1) * 150;
      x.fillStyle = "#5b1a14";
      x.beginPath();
      x.arc(cx, cy, 20, 0, 7);
      x.fill();
      x.fillStyle = "rgba(255,255,255,.15)";
      x.beginPath();
      x.arc(cx - 6, cy - 6, 6, 0, 7);
      x.fill();
      x.fillStyle = "#c8bc98";
      x.font = "600 20px 'IBM Plex Sans Condensed'";
      x.fillText(String(f * 100 + k), cx, cy + 50);
    }
  // the extra lamp, taped over
  const lx = LAMP404.u * W,
    ly = LAMP404.v * H;
  x.fillStyle = "#5b1a14";
  x.beginPath();
  x.arc(lx, ly, 20, 0, 7);
  x.fill();
  x.fillStyle = "#c8bc98";
  x.font = "600 20px 'IBM Plex Sans Condensed'";
  x.fillText("404", lx, ly + 50);
  x.save();
  x.translate(lx, ly + 22);
  x.rotate(-0.18);
  x.fillStyle = "rgba(214,196,130,.82)";
  x.fillRect(-70, -18, 140, 36);
  x.strokeStyle = "rgba(60,20,10,.75)";
  x.lineWidth = 5;
  x.beginPath();
  x.moveTo(-30, -12);
  x.lineTo(30, 12);
  x.moveTo(30, -12);
  x.lineTo(-30, 12);
  x.stroke();
  x.restore();
  x.textAlign = "left";
  return tex(c, { repeat: false, aniso: 16 });
}

// The ledger, open: 0.6 × 0.42 m. Left page = the Pagume 6 page. name = tonight's guest (null = blank)
export const LEDGER = [
  ["1967", "Mulugeta Haile", -0.04, "#24304a", 1.0],
  ["1971", "Bekele Desta", 0.1, "#1d1d1d", 0.95],
  ["1975", "Girma Wolde", -0.12, "#2b2a50", 1.05],
  ["1979", "Solomon Abate", 0.04, "#1f2a22", 1.0],
  ["1983", "Tesfaye Kebede", -0.06, "#232323", 1.0],
];
export function ledger(name = null) {
  const W = 1500,
    H = 1050,
    c = cv(W, H),
    x = c.getContext("2d"),
    R = mulberry(87);
  x.fillStyle = "#2a1a10"; // cover edge
  x.fillRect(0, 0, W, H);
  for (const [px, flip] of [
    [24, 0],
    [W / 2 + 6, 1],
  ]) {
    const pw = W / 2 - 30;
    x.fillStyle = "#e7ddbf";
    x.fillRect(px, 22, pw, H - 44);
    const g = x.createLinearGradient(px, 0, px + pw, 0);
    g.addColorStop(flip ? 0 : 0.85, "rgba(90,70,30,0)");
    g.addColorStop(flip ? 0.08 : 1, "rgba(90,70,30,.35)");
    if (flip) {
      g.addColorStop(0, "rgba(90,70,30,.35)");
      g.addColorStop(0.08, "rgba(90,70,30,0)");
    }
    x.fillStyle = g;
    x.fillRect(px, 22, pw, H - 44);
  }
  grain(x, W, H, 40000, 0.06, R, ["#8c7c55", "#fff9e6"]);
  // printed ruling
  const L = 60,
    Rr = W / 2 - 30;
  x.strokeStyle = "rgba(120,40,40,.55)";
  x.lineWidth = 2;
  const colX = [L + 30, L + 170, L + 560];
  const top = 300,
    rh = 104;
  for (const cxp of colX.slice(1)) {
    x.beginPath();
    x.moveTo(cxp, top - 70);
    x.lineTo(cxp, H - 60);
    x.stroke();
  }
  x.strokeStyle = "rgba(60,80,140,.35)";
  for (let r = 0; r <= 7; r++) {
    x.beginPath();
    x.moveTo(L, top + r * rh);
    x.lineTo(Rr, top + r * rh);
    x.stroke();
  }
  // headers
  x.fillStyle = "#1c1c1c";
  x.font = "700 86px 'Noto Sans Ethiopic'";
  x.fillText("ጳጉሜ ፮", L + 30, 140);
  x.font = "700 40px 'IBM Plex Sans Condensed'";
  x.fillText("PAGUME 6", L + 360, 134);
  x.font = "600 28px 'Noto Sans Ethiopic'";
  x.fillStyle = "#6a2a24";
  x.fillText("ዓ.ም. YEAR", colX[0] - 4, top - 24);
  x.fillText("እንግዳ GUEST", colX[1] + 14, top - 24);
  x.fillText("ክፍል ROOM", colX[2] + 14, top - 24);
  // the rows: years and rooms in one old hand (hers), the guests each in another
  const hand = (s, px, py, size, col, slant = 0, a = 1) => {
    x.save();
    x.translate(px, py);
    x.transform(1, 0, slant, 1, 0, 0);
    x.globalAlpha = a;
    x.fillStyle = col;
    x.font = `600 ${size}px 'Caveat'`;
    x.fillText(s, 0, 0);
    x.restore();
  };
  const rows = [...LEDGER, ["1987", name, -0.18, "#1a2440", 1.0]];
  rows.forEach(([yr, g, sl, ink, sz], i) => {
    const y = top + (i + 1) * rh - 26;
    const fade = 0.55 + 0.45 * (i / rows.length);
    hand(yr, colX[0], y, 64, "#3a1c12", -0.2, fade);
    hand("404", colX[2] + 30, y, 64, "#3a1c12", -0.2, fade);
    if (g) hand(g, colX[1] + 20, y + (i === 5 ? 4 : 0), 62 * sz, ink, sl, i === 5 ? 0.92 : fade);
  });
  // right page: ordinary nights, in the clerks' neat hands, too small to matter
  x.fillStyle = "#1c1c1c";
  x.font = "700 44px 'Noto Sans Ethiopic'";
  x.fillText("ጳጉሜ ፭", W / 2 + 60, 120);
  x.strokeStyle = "rgba(60,80,140,.3)";
  for (let r = 0; r < 14; r++) {
    const y = 190 + r * 60;
    x.beginPath();
    x.moveTo(W / 2 + 50, y);
    x.lineTo(W - 70, y);
    x.stroke();
    if (r < 9) {
      x.fillStyle = "rgba(25,30,50,.75)";
      x.font = "500 34px 'Caveat'";
      x.fillText(
        [
          "Abebe T.",
          "Hanna G.",
          "Yonas M.",
          "Sara K.",
          "Dereje A.",
          "Meron B.",
          "Fikru W.",
          "Selam H.",
          "Kidist L.",
        ][r],
        W / 2 + 80,
        y - 14,
      );
      x.fillText(String([104, 206, 111, 209, 302, 203, 305, 107, 310][r]), W - 200, y - 14);
    }
  }
  // gutter shadow
  const gg = x.createLinearGradient(W / 2 - 60, 0, W / 2 + 60, 0);
  gg.addColorStop(0, "rgba(40,25,10,0)");
  gg.addColorStop(0.5, "rgba(40,25,10,.55)");
  gg.addColorStop(1, "rgba(40,25,10,0)");
  x.fillStyle = gg;
  x.fillRect(W / 2 - 60, 22, 120, H - 44);
  return tex(c, { repeat: false, aniso: 16 });
}

// Night street seen through the glass door: an arcade across the road, a shuttered café, a street lamp, wet asphalt.
// Emissive (it is light coming in), 16 × 8 m
export function street() {
  const W = 1024,
    H = 512,
    c = cv(W, H),
    x = c.getContext("2d"),
    R = mulberry(5);
  const sky = x.createLinearGradient(0, 0, 0, H * 0.45);
  sky.addColorStop(0, "#07080a");
  sky.addColorStop(1, "#1a1a18");
  x.fillStyle = sky;
  x.fillRect(0, 0, W, H);
  // building across the road: arcade with columns, shutters
  x.fillStyle = "#1d1c19";
  x.fillRect(0, H * 0.12, W, H * 0.5);
  for (let i = 0; i < 9; i++) {
    const ax = 40 + i * 120;
    x.fillStyle = "#0d0d0c";
    x.beginPath();
    x.moveTo(ax, H * 0.62);
    x.lineTo(ax, H * 0.4);
    x.arc(ax + 40, H * 0.4, 40, Math.PI, 0);
    x.lineTo(ax + 80, H * 0.62);
    x.fill();
    // shutter lines
    x.fillStyle = "rgba(70,68,60,.35)";
    for (let k = 0; k < 10; k++) x.fillRect(ax + 6, H * 0.45 + k * 7, 68, 2);
  }
  // upper windows, one lit faintly
  for (let i = 0; i < 12; i++) {
    x.fillStyle = i === 7 ? "#4a3a22" : "#0f0f0e";
    x.fillRect(30 + i * 84, H * 0.17, 34, 46);
  }
  // café sign (unlit)
  x.fillStyle = "#2b2a24";
  x.fillRect(W * 0.55, H * 0.33, 230, 40);
  x.fillStyle = "#4a473c";
  x.font = "700 30px 'Noto Sans Ethiopic'";
  x.fillText("ሻይ ቡና", W * 0.55 + 70, H * 0.33 + 30);
  // road + reflections
  const road = x.createLinearGradient(0, H * 0.62, 0, H);
  road.addColorStop(0, "#151515");
  road.addColorStop(1, "#090909");
  x.fillStyle = road;
  x.fillRect(0, H * 0.62, W, H * 0.38);
  // street lamp (left of centre), its pool on the wet road
  const lx = W * 0.3;
  x.fillStyle = "#121212";
  x.fillRect(lx - 3, H * 0.1, 6, H * 0.6);
  const glow = x.createRadialGradient(lx, H * 0.1, 2, lx, H * 0.1, 120);
  glow.addColorStop(0, "rgba(255,226,170,1)");
  glow.addColorStop(0.08, "rgba(230,190,120,.8)");
  glow.addColorStop(1, "rgba(120,90,50,0)");
  x.fillStyle = glow;
  x.fillRect(lx - 130, H * 0.1 - 130, 260, 260);
  const pool = x.createRadialGradient(lx, H * 0.8, 4, lx, H * 0.8, 260);
  pool.addColorStop(0, "rgba(150,120,80,.55)");
  pool.addColorStop(1, "rgba(60,50,30,0)");
  x.fillStyle = pool;
  x.save();
  x.scale(1, 0.4);
  x.fillRect(lx - 280, (H * 0.8 - 280) / 0.4, 560, 560 / 0.4);
  x.restore();
  for (let i = 0; i < 60; i++) {
    x.fillStyle = `rgba(200,170,120,${R() * 0.12})`;
    x.fillRect(lx - 20 + (R() - 0.5) * 30, H * 0.64 + R() * H * 0.34, 2, 4 + R() * 20);
  }
  grain(x, W, H, 20000, 0.05, R, ["#000", "#333"]);
  return tex(c, { repeat: false });
}

// Enamel floor plate on a landing: "1" … and the roof door's sign
export function floorSign(label, am) {
  const W = 400,
    H = 260,
    c = cv(W, H),
    x = c.getContext("2d"),
    R = mulberry(label.length * 31 + 3);
  x.fillStyle = "#e4dfc6";
  x.fillRect(0, 0, W, H);
  grain(x, W, H, 3000, 0.08, R, ["#8a8466", "#fffbe8"]);
  x.strokeStyle = "#2e3b2a";
  x.lineWidth = 12;
  x.strokeRect(8, 8, W - 16, H - 16);
  x.fillStyle = "#1f281c";
  x.textAlign = "center";
  x.font = "700 60px 'Noto Sans Ethiopic'";
  x.fillText(am, W / 2, 90);
  x.font = `700 ${label.length > 2 ? 84 : 130}px 'IBM Plex Sans Condensed'`;
  x.fillText(label, W / 2, label.length > 2 ? 200 : 222);
  // chips in the enamel
  for (let i = 0; i < 5; i++) {
    x.fillStyle = "#3b3226";
    x.beginPath();
    x.arc(R() * W, R() * H, 3 + R() * 7, 0, 7);
    x.fill();
  }
  return tex(c, { repeat: false, aniso: 16 });
}
// A big 4 brushed on the plaster of the fourth landing, long ago (alpha)
export function painted4() {
  const W = 512,
    H = 640,
    c = cv(W, H),
    x = c.getContext("2d"),
    R = mulberry(4);
  x.clearRect(0, 0, W, H);
  x.strokeStyle = "rgba(58,30,18,.9)";
  x.lineCap = "round";
  x.lineJoin = "round";
  const stroke = (pts, w) => {
    for (let k = 0; k < 3; k++) {
      x.lineWidth = w * (0.85 + R() * 0.3);
      x.globalAlpha = 0.5 + R() * 0.4;
      x.beginPath();
      pts.forEach(([px, py], i) =>
        i ? x.lineTo(px + R() * 6, py + R() * 6) : x.moveTo(px + R() * 6, py + R() * 6),
      );
      x.stroke();
    }
  };
  stroke(
    [
      [330, 60],
      [90, 400],
      [440, 400],
    ],
    56,
  );
  stroke(
    [
      [330, 60],
      [330, 590],
    ],
    60,
  );
  // drips
  for (let i = 0; i < 7; i++) {
    const dx = 80 + R() * 380,
      dy = 400 + R() * 40;
    x.globalAlpha = 0.6;
    x.lineWidth = 6 + R() * 6;
    x.beginPath();
    x.moveTo(dx, dy);
    x.lineTo(dx + R() * 3, dy + 30 + R() * 120);
    x.stroke();
  }
  x.globalAlpha = 1;
  return tex(c, { repeat: false });
}
// Netela border (the folded shawl on the bed), white cotton with a faded tibeb band
export function cloth(seed = 3, tibeb = true) {
  const W = 256,
    H = 256,
    c = cv(W, H),
    x = c.getContext("2d"),
    R = mulberry(seed);
  x.fillStyle = "#e9e5d8";
  x.fillRect(0, 0, W, H);
  for (let i = 0; i < W; i += 2) {
    x.fillStyle = `rgba(150,140,110,${0.04 + R() * 0.05})`;
    x.fillRect(i, 0, 1, H);
    x.fillRect(0, i, W, 1);
  }
  if (tibeb) {
    x.fillStyle = "rgba(120,110,60,.6)";
    x.fillRect(0, H - 40, W, 10);
    x.fillStyle = "rgba(70,90,70,.5)";
    x.fillRect(0, H - 26, W, 6);
  }
  return tex(c);
}
// A grey wool blanket with stripes
export function blanket() {
  const W = 256,
    H = 256,
    c = cv(W, H),
    x = c.getContext("2d"),
    R = mulberry(19);
  x.fillStyle = "#56544c";
  x.fillRect(0, 0, W, H);
  grain(x, W, H, 12000, 0.25, R, ["#3c3a34", "#77746a"]);
  x.fillStyle = "rgba(120,40,30,.45)";
  x.fillRect(0, 30, W, 8);
  x.fillRect(0, 46, W, 4);
  return tex(c);
}
