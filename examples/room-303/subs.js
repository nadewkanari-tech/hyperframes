// Subtitles: imitate tape-era closed captions (Line 21 / CEA-608) — monospaced white text, one black block per line, at most 32 characters per line
// PA = "[PA]" prefix; the camera operator's whispers = italic; ambient sounds described in square brackets (SDH convention), including the quietest second of the film, "[SILENCE]"
import { T, LINES, radio as RADIO } from "./story.js";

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
// dur = voices/dur.json; words = voices/words.json (for splitting long lines)
export function buildCaps(dur, words) {
  const L = Object.fromEntries(LINES.map((l) => [l.id, l.t]));
  const end = (id, pad = 0.65, min = 1.9) => L[id] + Math.max(min, (dur[id] || 2) + pad);
  // Find the moment splitWord starts from the word timestamps
  const at = (id, word, fallback) => {
    const w = (words && words[id]) || [];
    const k = w.findIndex((x) => x[0].toLowerCase().replace(/[^a-z]/g, "") === word);
    return k >= 0 ? L[id] + w[k][1] - 0.05 : L[id] + fallback;
  };
  const C = [{ t0: 0.3, t1: end("o1", 0.6), text: "[KEYS JINGLE] Is it on? Okay." }];
  const s1 = at("p1", "please", 2.6);
  C.push({ t0: L.p1, t1: s1, text: "[PA] Night staff. The third floor is closed." });
  C.push({ t0: s1, t1: end("p1"), text: "Please confirm that every room is empty." });
  C.push({ t0: T.knock1[0] - 0.05, t1: T.knock1[0] + 1.2, text: "[KNOCK KNOCK]" });
  C.push({ t0: L.o2, t1: end("o2", 0.7), text: "301. Empty.", it: true });
  C.push({ t0: RADIO[0] + 1.2, t1: RADIO[0] + 3.2, text: "[RADIO THROUGH WALL]" });
  C.push({ t0: L.o3, t1: end("o3", 0.7), text: "302.", it: true });
  C.push({ t0: T.knock3[0] - 0.05, t1: T.answer[0] - 0.05, text: "[KNOCK KNOCK]" });
  C.push({ t0: T.answer[0] - 0.05, t1: T.answer[0] + 2.0, text: "[KNOCKING FROM INSIDE]" });
  C.push({ t0: T.hush[0], t1: T.hush[1] + 0.05, text: "[SILENCE]" });
  C.push({ t0: L.p2, t1: end("p2", 0.8), text: "[PA] Thank you. Room 303 is empty." });
  C.push({ t0: L.o4, t1: end("o4", 0.8), text: "(whispering) No, it isn't.", it: true });
  C.push({ t0: T.wave[0], t1: T.wave[0] + 1.9, text: "[LIGHTS SHUT OFF]" });
  C.push({ t0: T.tear[0], t1: T.tear[0] + 1.9, text: "[TAPE NOISE]" });
  C.push({ t0: T.drop[0], t1: T.drop[0] + 1.9, text: "[CAMERA FALLS]" });
  const s3 = at("p3", "please", 2.8);
  C.push({ t0: L.p3, t1: s3, text: "[PA] Good morning. Your round is complete." });
  C.push({ t0: s3, t1: end("p3", 0.8), text: "Please leave the camera where it is." });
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
