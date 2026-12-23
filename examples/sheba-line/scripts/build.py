#!/usr/bin/env python3
"""Build the Sheba film: compositions/*.html from scenes/*.js, then index.html.

Each shot is a Blender plate (plates/<shot>.mp4, rendered by blender/render.py) on track 0, with a transparent
HyperFrames scene on track 1 that draws the 2D cast and effects over it. A scene names its plate in its first
line and gets that plate's camera track (anchor screen positions per frame) as TRACK:
    // @scene id=throne start=26 dur=6 plate=s05_throne_day
The vendored libraries (perfect-freehand, rough.js, flubber) and the drawing kit (kit.js, rig.js, cast.js) are inlined
into every scene, since scene files cannot import shared code."""
import json, pathlib, re, sys

root = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(root / "blender"))
from shots import SHOTS  # noqa: E402

V = root / "scripts" / "vendor"
vendor = "\n".join([
    "const PF = (function () { var module = { exports: {} }, exports = module.exports;\n" + (V / "perfect-freehand-1.2.2.cjs.txt").read_text() + "\nreturn module.exports; })();",
    # rough.js falls back to Math.random() when no seed is set; swap in a seeded generator so every render matches
    "const ROUGH = (function () { var __rs = 0x9e3779b9; function __rand() { __rs = (__rs + 0x6d2b79f5) | 0; var t = Math.imul(__rs ^ (__rs >>> 15), 1 | __rs); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }\n"
    + (V / "rough-4.6.6.iife.txt").read_text().replace("Math.random()", "__rand()")
    + "\nreturn rough; })();",
    "const FLUBBER = (function () { var module = { exports: {} }, exports = module.exports;\n" + (V / "flubber-0.4.2.umd.txt").read_text() + "\nreturn module.exports; })();",
])
kit = "\n".join((root / "scripts" / f).read_text() for f in ("kit.js", "rig.js", "sets.js", "cast.js"))
FONTS = """    @font-face { font-family: "EB Garamond"; src: url("assets/fonts/EBGaramond-400.woff2") format("woff2"); font-weight: 400; font-display: block; }
    @font-face { font-family: "EB Garamond"; src: url("assets/fonts/EBGaramond-700.woff2") format("woff2"); font-weight: 700; font-display: block; }"""
TPL = """<template>
  <style>
%(fonts)s
    #root { position: absolute; inset: 0; overflow: hidden; background: transparent; }
    #%(id)s-svg { position: absolute; left: 0; top: 0; }
  </style>
  <div id="root" data-composition-id="%(id)s" data-width="1080" data-height="1920">
    <svg id="%(id)s-svg" width="1080" height="1920" viewBox="0 0 1080 1920" data-layout-ignore></svg>
  </div>
  <script>
    (function () {
      const FX = "%(id)s";
      /*@KIT*/
      const TRACK = /*@TRACK*/;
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
    track = "null"
    if meta.get("plate"):
        tj = root / "plates" / meta["plate"] / "track.json"
        if tj.exists():
            T = json.loads(tj.read_text())
            # keep x, y, ppm, depth per frame
            T["anchors"] = {k: [p[:4] for p in v] for k, v in T["anchors"].items()}
            sj = root / "plates" / meta["plate"] / "skyline.json"
            if sj.exists():
                T["sky"] = json.loads(sj.read_text())
            track = json.dumps(T, separators=(",", ":"))
    html = (TPL % meta).replace("/*@KIT*/", vendor + "\n" + kit).replace("/*@TRACK*/", track).replace("/*@BODY*/", body)
    (root / "compositions" / f"{meta['id']}.html").write_text(html)
    scenes.append((meta["id"], float(meta["start"]), float(meta["dur"])))
    print("built", meta["id"])
scenes.sort(key=lambda s: s[1])
TOTAL = max(t[1] for t in (s["t"] for s in SHOTS.values()))

plates = "".join(
    f'''      <video id="pl-{k}" class="clip plate" src="plates/{k}.mp4" muted playsinline data-start="{v['t'][0]:g}" data-duration="{v['t'][1] - v['t'][0]:g}" data-track-index="0"></video>
''' for k, v in sorted(SHOTS.items(), key=lambda kv: kv[1]["t"][0]) if (root / "plates" / f"{k}.mp4").exists())
hosts = "".join(f'''      <div id="{i}" class="clip" data-composition-id="{i}" data-composition-src="compositions/{i}.html" data-start="{s:g}" data-duration="{d:g}" data-track-index="1" data-width="1080" data-height="1920"></div>
''' for i, s, d in scenes)
subs_p = root / "scripts" / "subs.json"
subs = json.loads(subs_p.read_text()) if subs_p.exists() else []
html = (root / "scripts" / "index.template.html").read_text()
html = (html.replace("/*@TOTAL*/", f"{TOTAL:g}").replace("<!--@HOSTS-->", plates + hosts)
        .replace("/*@CAPS*/[]", json.dumps(subs, ensure_ascii=False)).replace("/*@FONTS*/", FONTS))
(root / "index.html").write_text(html)
print("index.html", TOTAL, "s,", len(subs), "subtitles,", len(scenes), "scenes,", plates.count("<video"), "plates")
