#!/usr/bin/env python3
"""Build The Ninth Eye: compositions/*.html from scenes/*.js (the vendored libraries and the drawing kit are inlined
into each scene, since scene files cannot import shared code), then index.html with the scene hosts, the subtitles
(narration lines at their start times, from voices/dur.json) and the mixed soundtrack.
A scene's first line declares it:  // @scene id=night dur=13 bg=#04060f"""
import json, pathlib, re

root = pathlib.Path(__file__).resolve().parent.parent
V = root / "scripts" / "vendor"
vendor = "\n".join([
    "const PF = (function () { var module = { exports: {} }, exports = module.exports;\n" + (V / "perfect-freehand-1.2.2.cjs.txt").read_text() + "\nreturn module.exports; })();",
    # Rough falls back to Math.random() when no seed is set; swap in a seeded mulberry32 so every render matches.
    "const ROUGH = (function () { var __rs = 0x9e3779b9; function __rand() { __rs = (__rs + 0x6d2b79f5) | 0; var t = Math.imul(__rs ^ (__rs >>> 15), 1 | __rs); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }\n"
    + (V / "rough-4.6.6.iife.txt").read_text().replace("Math.random()", "__rand()")
    + "\nreturn rough; })();",
    "const FLUBBER = (function () { var module = { exports: {} }, exports = module.exports;\n" + (V / "flubber-0.4.2.umd.txt").read_text() + "\nreturn module.exports; })();",
])
kit = "\n".join((root / "scripts" / f).read_text() for f in ("kit.js", "cast.js", "sets.js"))
FONTS = """    @font-face { font-family: "Noto Serif Ethiopic"; src: url("assets/fonts/noto-serif-ethiopic-700.woff2") format("woff2"); font-weight: 700; font-display: block; }
    @font-face { font-family: "EB Garamond"; src: url("assets/fonts/EBGaramond-400.woff2") format("woff2"); font-weight: 400; font-display: block; }
    @font-face { font-family: "EB Garamond"; src: url("assets/fonts/EBGaramond-700.woff2") format("woff2"); font-weight: 700; font-display: block; }"""
TPL = """<template>
  <style>
%(fonts)s
    #root { position: absolute; inset: 0; overflow: hidden; background: %(bg)s; }
    #%(id)s-svg { position: absolute; left: 0; top: 0; }
  </style>
  <div id="root" data-composition-id="%(id)s" data-width="1920" data-height="1080">
    <svg id="%(id)s-svg" width="1920" height="1080" viewBox="0 0 1920 1080" data-layout-ignore></svg>
  </div>
  <script>
    (function () {
      const FX = "%(id)s";
      /*@KIT*/
      const DUR = %(dur)s;
      const tl = gsap.timeline({ paused: true });
      const svg = document.getElementById("%(id)s-svg");
      stdDefs(svg);
      const defs = defsOf(svg);
      /*@BODY*/
      const clock = { t: 0 };
      render(0);
      tl.fromTo(clock, { t: 0 }, { t: DUR, duration: DUR, ease: "none", onUpdate: () => render(clock.t) }, 0);
      window.__timelines["%(id)s"] = tl;
    })();
  </script>
</template>
"""
(root / "compositions").mkdir(exist_ok=True)
scenes = []
for src in sorted((root / "scenes").glob("*.js")):
    body = src.read_text()
    meta = dict(re.findall(r"(\w+)=(\S+)", body.splitlines()[0].split("@scene", 1)[1]))
    meta["fonts"] = FONTS
    html = (TPL % meta).replace("/*@KIT*/", vendor + "\n" + kit).replace("/*@BODY*/", body)
    (root / "compositions" / f"{meta['id']}.html").write_text(html)
    scenes.append((meta["id"], float(meta["start"]), float(meta["dur"])))
    print("built", meta["id"])
scenes.sort(key=lambda s: s[1])
TOTAL = scenes[-1][1] + scenes[-1][2]

# narration start times (seconds on the film) and the subtitles
VO = json.loads((root / "scripts" / "vo.json").read_text())
lines = {l["id"]: l for l in json.loads((root / "lines.json").read_text())}
dur = json.loads((root / "voices" / "dur.json").read_text())
subs = []
for i, t0 in VO.items():
    text = lines[i].get("show", lines[i]["text"])
    # split a line into sentences shown one after another, timed by their share of characters
    parts = [p.strip() for p in re.split(r"(?<=[.?!])\s+", text) if p.strip()]
    total = sum(len(p) for p in parts); t = t0
    for k, p in enumerate(parts):
        d = dur[i] * len(p) / total
        tail = 0.7 if k == len(parts) - 1 else 0.0  # the last sentence of a line stays a little after it is spoken
        subs.append({"t": round(t, 2), "e": round(t + d + tail, 2), "s": p}); t += d
caps = json.dumps(subs, ensure_ascii=False)

hosts = "".join(f'''      <div id="{i}" class="clip" data-composition-id="{i}" data-composition-src="compositions/{i}.html" data-start="{s:g}" data-duration="{d:g}" data-track-index="1" data-width="1920" data-height="1080"></div>
''' for i, s, d in scenes)
html = (root / "scripts" / "index.template.html").read_text()
html = html.replace("/*@TOTAL*/", f"{TOTAL:g}").replace("<!--@HOSTS-->", hosts).replace("/*@CAPS*/[]", caps).replace("/*@FONTS*/", FONTS)
(root / "index.html").write_text(html)
print("index.html", TOTAL, "s,", len(subs), "subtitles")
