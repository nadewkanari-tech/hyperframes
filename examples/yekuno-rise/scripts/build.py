#!/usr/bin/env python3
"""Build Yekuno Amlak (the cartoon): compositions/*.html from scenes/*.js, then index.html with the scene hosts,
the subtitles and the mixed soundtrack. The vendored libraries (perfect-freehand, rough.js, flubber) and the drawing kit
(kit.js, rig.js, sets.js) are inlined into each scene, since scene files cannot import shared code.
A scene's first line declares it:  // @scene id=roha start=4.6 dur=8.4 bg=#000"""
import json, pathlib, re

root = pathlib.Path(__file__).resolve().parent.parent
V = root / "scripts" / "vendor"
vendor = "\n".join([
    "const PF = (function () { var module = { exports: {} }, exports = module.exports;\n" + (V / "perfect-freehand-1.2.2.cjs.txt").read_text() + "\nreturn module.exports; })();",
    # rough.js falls back to Math.random() when no seed is set; swap in a seeded generator so every render matches
    "const ROUGH = (function () { var __rs = 0x9e3779b9; function __rand() { __rs = (__rs + 0x6d2b79f5) | 0; var t = Math.imul(__rs ^ (__rs >>> 15), 1 | __rs); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }\n"
    + (V / "rough-4.6.6.iife.txt").read_text().replace("Math.random()", "__rand()")
    + "\nreturn rough; })();",
    "const FLUBBER = (function () { var module = { exports: {} }, exports = module.exports;\n" + (V / "flubber-0.4.2.umd.txt").read_text() + "\nreturn module.exports; })();",
])
kit = "\n".join((root / "scripts" / f).read_text() for f in ("kit.js", "rig.js", "sets.js"))
FONTS = """    @font-face { font-family: "Noto Serif Ethiopic"; src: url("assets/fonts/noto-serif-ethiopic-700.woff2") format("woff2"); font-weight: 700; font-display: block; }
    @font-face { font-family: "EB Garamond"; src: url("assets/fonts/EBGaramond-400.woff2") format("woff2"); font-weight: 400; font-display: block; }
    @font-face { font-family: "EB Garamond"; src: url("assets/fonts/EBGaramond-700.woff2") format("woff2"); font-weight: 700; font-display: block; }"""
TPL = """<template>
  <style>
%(fonts)s
    #root { position: absolute; inset: 0; overflow: hidden; background: %(bg)s; }
    #%(id)s-svg { position: absolute; left: 0; top: 0; }
  </style>
  <div id="root" data-composition-id="%(id)s" data-width="1080" data-height="1920">
    <svg id="%(id)s-svg" width="1080" height="1920" viewBox="0 0 1080 1920" data-layout-ignore></svg>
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
TOTAL = 120

S = json.loads((root / "scripts" / "subs.json").read_text())
subs = [{"t": a, "e": b, "s": l1 + ("\n" + l2 if l2 else "")} for a, b, l1, l2 in S["subs"]]
caps = json.dumps(subs, ensure_ascii=False)
hosts = "".join(f'''      <div id="{i}" class="clip" data-composition-id="{i}" data-composition-src="compositions/{i}.html" data-start="{s:g}" data-duration="{d:g}" data-track-index="1" data-width="1080" data-height="1920"></div>
''' for i, s, d in scenes)
html = (root / "scripts" / "index.template.html").read_text()
html = html.replace("/*@TOTAL*/", f"{TOTAL:g}").replace("<!--@HOSTS-->", hosts).replace("/*@CAPS*/[]", caps).replace("/*@FONTS*/", FONTS)
(root / "index.html").write_text(html)
print("index.html", TOTAL, "s,", len(subs), "subtitles,", len(scenes), "scenes")
