#!/usr/bin/env python3
"""Build index.html from scripts/index.template.html + scripts/scene.js, with the vendored
libraries (scripts/vendor, MIT) inlined, so the composition has no imports and no network fetches
beyond GSAP. Beat times come from tools/beats.json (written by tools/music.py)."""
import json, pathlib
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
beats = json.loads((root / "tools" / "beats.json").read_text())
scene = (root / "scripts" / "scene.js").read_text()
tpl = (root / "scripts" / "index.template.html").read_text()
html = (tpl.replace("/*@VENDOR*/", vendor)
           .replace("/*@BEATS*/", "const BEATS = " + json.dumps(beats) + ";")
           .replace("/*@SCENE*/", scene))
(root / "index.html").write_text(html)
print("built index.html", len(html) // 1024, "KB")
