#!/usr/bin/env python3
"""Write index.html: scene hosts, word-timed captions (scripts/words.json), the audio mix and ledger.json.
Run scripts/build.py first, then this, then seam-stamp with ledger.json."""
import json, pathlib, re, subprocess

root = pathlib.Path(__file__).resolve().parent.parent
TOTAL = 158
SCENES = [("hook", 0, 13), ("captive", 13, 12), ("sea", 25, 10), ("exchange", 35, 10), ("temper", 45, 10),
          ("semien", 55, 9.5), ("purge", 64.5, 11), ("jesuits", 75.5, 11), ("revolt", 86.5, 12.5), ("tazkaro", 99, 11),
          ("turks", 110, 10), ("enderta", 120, 10.5), ("verdict", 130.5, 9.5), ("end", 140, 18)]
Z_SEAMS = {("hook", "captive"), ("verdict", "end")}
EMPH = {"MINAS", "BADLY", "PRISONER", "CAPTURED", "ISLAM", "CONVERT", "SWAPPED", "IRRITABLE", "IRASCIBLE", "NOTHING",
        "OBEDIENT", "FEAR", "BANISHED", "REBELLED", "TAZKARO", "RIVAL", "PARDONED", "KILLED", "ANYWAY", "ESCAPED", "DEBARWA",
        "MUSKETS", "CANNON", "APART", "FLED", "BAD", "NONE", "GOOD", "DIED", "SPLIT", "TURKS", "FOUR"}
SCENES = [s for s in SCENES if (root / "compositions" / f"{s[0]}.html").exists()]

def dur(p):
    out = subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(root / "assets" / p)])
    return int(float(out) * 100) / 100

groups = []
for line in json.loads((root / "scripts" / "words.json").read_text()):
    off, ws, cur = line["offset"], line["words"], []
    for i, (txt, s, e) in enumerate(ws):
        clean = re.sub(r"[^\w']", "", txt).upper()
        cur.append([clean, round(off + s, 3), clean in EMPH])
        last = i == len(ws) - 1
        if len(cur) == 4 or (re.search(r"[.,]$", txt) and len(cur) >= 2) or last:
            if len(cur) == 1 and groups and groups[-1]["line"] == line["vo"] and len(groups[-1]["w"]) < 5:
                groups[-1]["w"].append(cur[0])
                groups[-1]["end"] = round(off + e, 3)
            else:
                groups.append({"w": cur, "end": round(off + e, 3), "line": line["vo"]})
            cur = []
for i, g in enumerate(groups):
    nxt = groups[i + 1]["w"][0][1] if i + 1 < len(groups) else 9999
    g["out"] = round(min(nxt, g["end"] + 0.7), 3)
    del g["line"]
caps = json.dumps(groups, separators=(",", ":"))

VO = [(f"vo{i:02d}", f"vo/vo{i:02d}", s) for i, s in enumerate([0.5, 13.5, 25.5, 35.5, 45.5, 55.5, 65.0, 76.0, 87.0, 99.5, 110.5, 120.5, 131.0, 140.5], 1)]
A = [("music", "music/minas-theme", 0, 2, {"fade-in": 0.6, "fade-out": 2.5}, None)]
A += [(i, f, s, 3, {}, None) for i, f, s in VO]
F = {"fade-in": 0.6, "fade-out": 1.0}
A += [("amb-battle0", "sfx/battle", 0, 4, F, 6.5), ("amb-wind0", "sfx/wind", 6, 4, F, 7), ("amb-wind1", "sfx/wind", 13, 4, F, 10),
      ("amb-sea0", "sfx/sea", 25, 4, F, 10), ("amb-wind2", "sfx/wind", 35, 4, F, 10), ("amb-court0", "sfx/court", 45, 4, F, 10),
      ("amb-drums0", "sfx/drums", 55, 4, F, 8), ("amb-court1", "sfx/court", 64.5, 4, F, 7.2), ("amb-night0", "sfx/night", 71.4, 4, F, 4.1),
      ("amb-wind3", "sfx/wind", 75.5, 4, F, 10), ("amb-sea1", "sfx/sea", 86.5, 4, F, 7.5), ("amb-drums1", "sfx/drums", 93.5, 4, F, 5.5),
      ("amb-battle1", "sfx/battle", 99, 4, F, 4.2), ("amb-wind4", "sfx/wind", 103, 4, F, 7), ("amb-sea2", "sfx/sea", 110, 4, F, 5),
      ("amb-wind5", "sfx/wind", 115, 4, F, 5), ("amb-battle2", "sfx/battle", 120, 4, F, 10), ("amb-night1", "sfx/night", 130.5, 4, F, 9.5),
      ("amb-fire0", "sfx/fire", 140, 4, F, 9), ("amb-heart0", "sfx/heart", 141, 6, F, 4.6), ("amb-night2", "sfx/night", 148, 4, {"fade-in": 0.6}, 10)]
HITS = [("sfx-crown0", "sfx/crown", 5.9), ("sfx-whoosh1", "sfx/whoosh", 12.8), ("sfx-run", "sfx/run", 13.8), ("sfx-chains", "sfx/chains", 18.8),
        ("sfx-whoosh2", "sfx/whoosh", 24.8), ("sfx-whoosh3", "sfx/whoosh", 34.8), ("sfx-ululate0", "sfx/ululate", 41.4),
        ("sfx-whoosh4", "sfx/whoosh", 44.8), ("sfx-slam", "sfx/slam", 49.3), ("sfx-whoosh5", "sfx/whoosh", 54.8),
        ("sfx-whoosh6", "sfx/whoosh", 64.3), ("sfx-whoosh7", "sfx/whoosh", 75.3), ("sfx-whoosh8", "sfx/whoosh", 86.3),
        ("sfx-ululate1", "sfx/ululate", 93.1), ("sfx-whoosh9", "sfx/whoosh", 98.8), ("sfx-whoosh10", "sfx/whoosh", 109.8),
        ("sfx-whoosh11", "sfx/whoosh", 119.8), ("sfx-muskets", "sfx/muskets", 123.4), ("sfx-boom0", "sfx/boom", 124.55),
        ("sfx-whoosh12", "sfx/whoosh", 130.3), ("sfx-whoosh13", "sfx/whoosh", 139.8), ("sfx-boom1", "sfx/boom", 152.4)]
A += [(i, f, s, 5, {}, None) for i, f, s in HITS]
audio = []
for i, f, s, lane, fades, cap in A:
    d = min(dur(f + ".mp3"), round(TOTAL - s, 2), cap or 999)
    ex = "".join(f' data-{k}="{v}"' for k, v in fades.items())
    audio.append(f'      <audio id="{i}" class="clip" src="assets/{f}.mp3" data-start="{s}" data-duration="{d}" data-track-index="{lane}" data-volume="1"{ex}></audio>')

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
