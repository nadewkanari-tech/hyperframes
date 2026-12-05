#!/usr/bin/env python3
"""Build compositions/*.html from scenes/*.html by inlining scripts/common.js
at the /*@COMMON*/ marker (scene files cannot import shared code)."""
import pathlib
root = pathlib.Path(__file__).resolve().parent.parent
common = "\n".join((root / "scripts" / f).read_text() for f in ("common.js", "human.js", "cast.js", "horror.js", "film.js"))
for src in sorted((root / "scenes").glob("*.html")):
    out = root / "compositions" / src.name
    out.write_text(src.read_text().replace("/*@COMMON*/", common))
    print("built", out.relative_to(root))
