#!/usr/bin/env python3
"""Build compositions/*.html from scenes/*.js: each scene body is wrapped in the composition boilerplate,
with the vendored libraries and the drawing kit inlined (scene files cannot import shared code).
A scene's first line declares it:  // @scene id=hook fx=h dur=12 bg=#05080f"""
import pathlib, re
root = pathlib.Path(__file__).resolve().parent.parent
V = root / "scripts" / "vendor"
# vendored MIT libraries (see scripts/vendor/LICENSES.txt), wrapped so they stay local to each scene's closure
vendor = "\n".join([
    "const PF = (function () { var module = { exports: {} }, exports = module.exports;\n" + (V / "perfect-freehand-1.2.2.cjs.txt").read_text() + "\nreturn module.exports; })();",
    # Rough falls back to Math.random() when no seed is set; swap in a seeded mulberry32 so every render matches.
    "const ROUGH = (function () { var __rs = 0x9e3779b9; function __rand() { __rs = (__rs + 0x6d2b79f5) | 0; var t = Math.imul(__rs ^ (__rs >>> 15), 1 | __rs); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }\n"
    + (V / "rough-4.6.6.iife.txt").read_text().replace("Math.random()", "__rand()")
    + "\nreturn rough; })();",
    "const FLUBBER = (function () { var module = { exports: {} }, exports = module.exports;\n" + (V / "flubber-0.4.2.umd.txt").read_text() + "\nreturn module.exports; })();",
])
kit = "\n".join((root / "scripts" / f).read_text() for f in ("common.js", "human.js", "cast.js", "horror.js", "ink.js", "camera.js", "lake.js"))
TPL = """<template>
  <style>
    @font-face { font-family: "Noto Serif Ethiopic"; src: url("assets/fonts/noto-serif-ethiopic-700.woff2") format("woff2"); font-weight: 700; font-display: block; }
    #root { position: absolute; inset: 0; overflow: hidden; background: %(bg)s; }
    #%(fx)s-svg { position: absolute; left: 0; top: 0; }
  </style>
  <div id="root" data-composition-id="%(id)s" data-width="1080" data-height="1920">
    <svg id="%(fx)s-svg" width="1080" height="1920" viewBox="0 0 1080 1920" data-layout-ignore>
      <g id="%(fx)s-world" filter="url(#%(fx)s-boil)"></g>
      <g id="%(fx)s-ui"></g>
    </svg>
  </div>
  <script>
    (function () {
      const FX = "%(fx)s";
      /*@KIT*/
      const DUR = %(dur)s;
      const tl = gsap.timeline({ paused: true });
      const svg = document.getElementById("%(fx)s-svg");
      const defs = stdDefs(svg);
      const world = document.getElementById("%(fx)s-world");
      const UI = document.getElementById("%(fx)s-ui");
      /*@BODY*/
      const clock = { t: 0 };
      render(0);
      const inkSync = inkPass(world);
      tl.fromTo(clock, { t: 0 }, { t: DUR, duration: DUR, ease: "none", onUpdate: () => { render(clock.t); inkSync(); } }, 0);
      window.__timelines["%(id)s"] = tl;
    })();
  </script>
</template>
"""
(root / "compositions").mkdir(exist_ok=True)
for src in sorted((root / "scenes").glob("*.js")):
    body = src.read_text()
    meta = dict(re.findall(r"(\w+)=(\S+)", body.splitlines()[0].split("@scene", 1)[1]))
    html = (TPL % meta).replace("/*@KIT*/", vendor + "\n" + kit).replace("/*@BODY*/", body)
    out = root / "compositions" / f"{meta['id']}.html"
    out.write_text(html)
    print("built", out.relative_to(root))
