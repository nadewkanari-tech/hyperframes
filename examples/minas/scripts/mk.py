#!/usr/bin/env python3
"""Wrap a scene body (src/<id>.js) into scenes/<id>.html. Header lines:
// scene <id> <FX> <DUR> <bg>
// layers: a b c ...
"""
import sys, pathlib, re
src = pathlib.Path(sys.argv[1]); proj = pathlib.Path(sys.argv[2])
txt = src.read_text()
m = re.match(r"// scene (\S+) (\S+) (\S+) (\S+)\n// layers: ([^\n]*)\n", txt)
sid, fx, dur, bg, layers = m.groups()
body = txt[m.end():]
lay = ", ".join(f'"{x}"' for x in layers.split())
ind = lambda s, n: "\n".join((" " * n + l) if l.strip() else "" for l in s.splitlines())
html = f'''<template>
  <style>
    #root {{ position: absolute; inset: 0; overflow: hidden; background: {bg}; }}
    #{fx}-svg {{ position: absolute; left: 0; top: 0; }}
  </style>
  <div id="root" data-composition-id="{sid}" data-width="1080" data-height="1920">
    <svg id="{fx}-svg" width="1080" height="1920" viewBox="0 0 1080 1920" data-layout-ignore>
      <g id="{fx}-world" filter="url(#{fx}-boil)"></g>
      <g id="{fx}-ui"></g>
    </svg>
  </div>
  <script>
    (function () {{
      const FX = "{fx}";
      /*@COMMON*/
      const DUR = {dur};
      const tl = gsap.timeline({{ paused: true }});
      const svg = document.getElementById("{fx}-svg");
      stdDefs(svg);
      const world = document.getElementById("{fx}-world");
      const UI = document.getElementById("{fx}-ui");
      const L = {{}};
      [{lay}].forEach((k) => (L[k] = el("g", {{}}, world)));
{ind(body.rstrip(), 6)}
      const clock = {{ t: 0 }};
      render(0);
      const inkSync = typeof INK !== "undefined" && INK ? inkPass(world) : null;
      tl.fromTo(clock, {{ t: 0 }}, {{ t: DUR, duration: DUR, ease: "none", onUpdate: () => {{ render(clock.t); if (inkSync) inkSync(); }} }}, 0);
      window.__timelines["{sid}"] = tl;
    }})();
  </script>
</template>
'''
(proj / "scenes" / f"{sid}.html").write_text(html)
print("wrote", sid)
