// Subtitles: tape-era closed captions (Line 21 / CEA-608): monospaced white on one black block per row, ≤ 32 characters.
// The clerk (holding the camera) is italic; her lines carry a speaker tag; sounds are described in brackets (SDH).
import { T, LINES } from "./story.js";

const COLS = 32;
function wrap(s) {
  const out = [];
  let cur = "";
  for (const w of s.split(" ")) {
    const t = cur ? cur + " " + w : w;
    if (t.length > COLS && cur) {
      out.push(cur);
      cur = w;
    } else cur = t;
  }
  if (cur) out.push(cur);
  return out;
}
export function buildCaps(dur, lines) {
  const SHOW = Object.fromEntries(lines.map((l) => [l.id, l.show || l.text]));
  const L = Object.fromEntries(LINES.map((l) => [l.id, l.t]));
  const end = (id, pad = 0.7, min = 1.9) => L[id] + Math.max(min, (dur[id] || 2) + pad);
  const C = [];
  const say = (id, pre = "") => {
    const her = id[0] === "w";
    C.push({ t0: L[id] - 0.05, t1: end(id), text: (her ? pre || "" : "") + SHOW[id], it: !her });
  };
  const sfx = (t0, d, text) => C.push({ t0, t1: t0 + d, text });
  sfx(0.2, 0.75, "[RAIN. RADIO PLAYING]");
  for (const l of LINES)
    say(l.id, l.id === "w5" ? "[ON THE PHONE] " : l.id === "w1" ? "OLD WOMAN: " : "");
  sfx(T.f1 - 0.05, 1.9, "[LIGHTS FLICKER]");
  sfx(T.f1 + 2.2, 1.9, "[RADIO WARBLES]");
  sfx(T.f2 - 0.05, 1.2, "[LIGHTS FLICKER]");
  sfx(T.f3 - 0.05, T.hush1[1] - T.f3 + 0.05, "[SILENCE]");
  sfx(T.pick2[1] - 0.3, 1.5, "[KEY SWINGING]");
  sfx(T.hush2[0], T.hush2[1] - T.hush2[0], "[SILENCE]");
  sfx(T.lift[0], 2.2, "[BARE FEET ON THE STAIRS]");
  sfx(T.jumps[2], 2.6, "[FOOTSTEPS KEEP CLIMBING]");
  sfx(T.hush3[0], T.hush3[1] - T.hush3[0], "[SILENCE]");
  sfx(T.buzz, 1.4, "[BUZZER]");
  sfx(T.rings[0][0], 1.9, "[PHONE RINGS]");
  sfx(T.rings[2][0], 1.5, "[PHONE RINGS]");
  sfx(T.handset[0], 1.9, "[RECEIVER LIFTS BY ITSELF]");
  sfx(T.dead, 0.6, "[DEAD LINE]");
  sfx(T.torch - 0.05, 1.9, "[CAMERA LIGHT ON]");
  sfx(T.push[0], 1.9, "[DOOR CREAKS OPEN]");
  sfx(T.torchOff1, T.torchOn2 - T.torchOff1, "[LIGHT DIES]");
  sfx(T.hush4[0], T.hush4[1] - T.hush4[0] + 0.05, "[SILENCE]");
  sfx(T.tear[0], 1.9, "[TAPE NOISE]");
  sfx(T.tear[1] + 0.5, 2.2, "[RADIO, FAR AWAY]");
  sfx(T.bell - 0.05, 1.5, "[DESK BELL RINGS]");
  C.sort((a, b) => a.t0 - b.t0);
  for (let k = 0; k < C.length - 1; k++) C[k].t1 = Math.min(C[k].t1, C[k + 1].t0);
  C.forEach((c) => (c.rows = wrap(c.text)));
  return C;
}

// Drawn on the 1920×1080 overlay, confined to the 4:3 frame (x ∈ [240, 1680])
export function drawCaps(x, caps, t) {
  const c = caps.find((c) => t >= c.t0 && t < c.t1);
  if (!c) return;
  const fs = 42,
    cw = fs * 0.6,
    rh = 54,
    cx = 960;
  x.font = `600 ${fs}px 'IBM Plex Mono'`;
  x.textBaseline = "middle";
  const n = c.rows.length,
    yb = 1080 - 222;
  c.rows.forEach((r, i) => {
    const y = yb - (n - 1 - i) * rh,
      w = (r.length + 2) * cw,
      x0 = Math.round(cx - w / 2);
    x.fillStyle = "#000";
    x.fillRect(x0, y - rh / 2, w, rh);
    x.fillStyle = "#f2f2f2";
    x.save();
    if (c.it && !r.startsWith("[")) {
      x.translate(x0 + cw, y);
      x.transform(1, 0, -0.2, 1, 0, 0);
      x.fillText(r, 0, 2);
    } else x.fillText(r, x0 + cw, y + 2);
    x.restore();
  });
}
