#!/usr/bin/env python3
"""Build compositions/*.html from scenes/*.html by inlining scripts/common.js
at the /*@COMMON*/ marker (scene files cannot import shared code)."""
import pathlib
root = pathlib.Path(__file__).resolve().parent.parent
common = (root / "scripts" / "common.js").read_text() + "\n" + (root / "scripts" / "human.js").read_text()
for src in sorted((root / "scenes").glob("*.html")):
    out = root / "compositions" / src.name
    out.write_text(src.read_text().replace("/*@COMMON*/", common))
    print("built", out.relative_to(root))
