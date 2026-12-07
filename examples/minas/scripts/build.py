#!/usr/bin/env python3
"""Build compositions/*.html from scenes/*.html by inlining scripts/common.js
at the /*@COMMON*/ marker (scene files cannot import shared code)."""
import pathlib
root = pathlib.Path(__file__).resolve().parent.parent
V = root / "scripts" / "vendor"
# vendored MIT libraries (see scripts/vendor/LICENSES.txt), wrapped so they stay local to each scene's closure
vendor = "\n".join([
    "const PF = (function () { var module = { exports: {} }, exports = module.exports;\n" + (V / "perfect-freehand-1.2.2.cjs.txt").read_text() + "\nreturn module.exports; })();",
    "const ROUGH = (function () {\n" + (V / "rough-4.6.6.iife.txt").read_text() + "\nreturn rough; })();",
    "const FLUBBER = (function () { var module = { exports: {} }, exports = module.exports;\n" + (V / "flubber-0.4.2.umd.txt").read_text() + "\nreturn module.exports; })();",
])
common = vendor + "\n" + "\n".join((root / "scripts" / f).read_text() for f in ("common.js", "human.js", "cast.js", "horror.js", "film.js", "ink.js"))
for src in sorted((root / "scenes").glob("*.html")):
    out = root / "compositions" / src.name
    out.write_text(src.read_text().replace("/*@COMMON*/", common))
    print("built", out.relative_to(root))
