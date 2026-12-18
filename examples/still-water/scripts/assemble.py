#!/usr/bin/env python3
"""Write index.html: scene hosts, word-timed captions (from tools/lines.json + tools/vo_starts.json),
the score, the narration lines and ledger.json. Run scripts/build.py first, then this, then seam-stamp."""
import json, pathlib, re, subprocess

root = pathlib.Path(__file__).resolve().parent.parent
TOTAL = 120
SCENES = [("hook", 0, 12), ("lake", 12, 14), ("fog", 26, 14), ("look", 40, 14), ("pull", 54, 10),
          ("door", 64, 16), ("fire", 80, 12), ("jar", 92, 18), ("end", 110, 10)]
Z_SEAMS = {("fog", "look"), ("jar", "end")}
EMPH = {"RULE", "BELL", "WATER", "DOWN", "LOOK", "LOOKED", "NOT", "SMILED", "FIRST", "HAND", "CLOSED", "DOOR", "DRIPPING",
        "BLINK", "WIDE", "JAR", "SCREAMING", "BEHIND", "STOOD", "MIST", "GONE", "LAST", "NET", "HEAVY", "LAUGHED", "MIDNIGHT"}
SCENES = [s for s in SCENES if (root / "compositions" / f"{s[0]}.html").exists()]
lines = json.loads((root / "tools" / "lines.json").read_text())
starts = json.loads((root / "tools" / "vo_starts.json").read_text())

def dur(p):
    out = subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(root / "assets" / p)])
    return int(float(out) * 100) / 100

groups = []
for line in lines:
    off, ws, cur = starts[line["id"]], line["words"], []
    for i, (txt, s, e) in enumerate(ws):
        clean = re.sub(r"[^\w']", "", txt).upper()
        cur.append([clean, round(off + s, 3), clean in EMPH])
        last = i == len(ws) - 1
        if len(cur) == 4 or (re.search(r"[.,]$", txt) and len(cur) >= 2) or last:
            if len(cur) == 1 and groups and groups[-1]["line"] == line["id"] and len(groups[-1]["w"]) < 5:
                groups[-1]["w"].append(cur[0])
                groups[-1]["end"] = round(off + e, 3)
            else:
                groups.append({"w": cur, "end": round(off + e, 3), "line": line["id"]})
            cur = []
for i, g in enumerate(groups):
    nxt = groups[i + 1]["w"][0][1] if i + 1 < len(groups) else 9999
    g["out"] = round(min(nxt, g["end"] + 0.7, 118.4), 3) if i + 1 < len(groups) else 118.4  # the last line holds to the end
    del g["line"]
caps = json.dumps(groups, separators=(",", ":"))

# one mixed track (tools/mix.py): score, foley, the narration at tools/vo_starts.json, at -14 LUFS
A = [("mix", "music/still-water-mix", 0, 2)]
audio = []
for i, f, s, lane in A:
    d = min(dur(f + ".mp3"), round(TOTAL - s, 2))
    audio.append(f'      <audio id="{i}" class="clip" src="assets/{f}.mp3" data-start="{s}" data-duration="{d}" data-track-index="{lane}" data-volume="1"></audio>')

hosts = "".join(f'''      <div id="w-{i}" class="swrap">
        <div id="{i}" class="clip" data-composition-id="{i}" data-composition-src="compositions/{i}.html" data-start="{s}" data-duration="{d}" data-track-index="1" data-track-kind="graphics" data-width="1080" data-height="1920"></div>
      </div>
''' for i, s, d in SCENES)
html = (root / "scripts" / "index.template.html").read_text()
html = html.replace("/*@TOTAL*/", str(TOTAL)).replace("<!--@HOSTS-->", hosts).replace("<!--@AUDIO-->", "\n".join(audio)).replace("/*@CAPS*/[]", caps)
(root / "index.html").write_text(html)

ledger = {"fps": 30, "seams": []}
for (a, _, _), (b, s, _) in zip(SCENES, SCENES[1:]):
    z = (a, b) in Z_SEAMS
    ax = {"axis": "z", "dir": 1} if z else {"axis": "x", "dir": -1}
    row = {"id": f"{a}→{b}", "cut": s, "technique": "zoom-through" if z else "cut-the-curve LEFT",
           "exit": {"selector": f"#w-{a}", **ax}, "entry": {"selector": f"#w-{b}", **ax}}
    if z:
        row["entry"]["scanRoot"] = f"#w-{b}"
    ledger["seams"].append(row)
(root / "ledger.json").write_text(json.dumps(ledger, indent=1))
print(f"{len(SCENES)} scenes, {len(groups)} caption groups, {len(audio)} audio clips, {len(ledger['seams'])} seams")
