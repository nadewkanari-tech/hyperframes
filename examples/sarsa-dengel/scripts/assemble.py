#!/usr/bin/env python3
"""Write index.html: scene hosts, word-timed captions (scripts/words.json), the audio mix and ledger.json.
Run scripts/build.py first, then this, then seam-stamp with ledger.json."""
import json, pathlib, re, subprocess

root = pathlib.Path(__file__).resolve().parent.parent
TOTAL = 156
SCENES = [("hook", 0, 10), ("landing", 10, 10), ("map", 20, 10), ("pashadies", 30, 10), ("betrayal", 40, 15),
          ("crown", 55, 11), ("cousins", 66, 12), ("webi", 78, 15), ("addiqarro", 93, 13), ("debarwa", 106, 9),
          ("oromo", 115, 10), ("peace", 125, 12), ("ending", 137, 19)]
Z_SEAMS = {("hook", "landing"), ("betrayal", "crown"), ("addiqarro", "debarwa"), ("peace", "ending")}
EMPH = {"OTTOMAN", "OTTOMANS", "EMPIRE", "ETHIOPIA", "BOY", "ÖZDEMIR", "PASHA", "MASSAWA", "ARQIQO", "DEBARWA", "HABESH",
        "BETRAYAL", "YESHAQ", "MENAS", "SARSA", "DENGEL", "DENGEL'S", "CROWNED", "13", "HAMALMAL", "FASIL", "MERCY",
        "HARAR", "SULTAN", "WEBI", "CRUSHED", "CAPTURED", "BROKEN", "AHMAD", "ADDI", "QARRO", "FELL", "TRAITOR",
        "TREASURE", "FORTRESS", "OROMO", "NORTH", "ISLAND", "GIFTS", "PEACE", "HELD", "GREAT", "1557", "1560", "1562",
        "1563", "1576", "1589", "1597", "1500S"}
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
    nxt = groups[i + 1]["w"][0][1] if i + 1 < len(groups) else 99
    g["out"] = round(min(nxt, g["end"] + 0.7), 3)
    del g["line"]
caps = json.dumps(groups, separators=(",", ":"))

VO = [(f"vo{i:02d}", f"vo/vo{i:02d}", s) for i, s in enumerate([0.6, 10.6, 20.6, 30.8, 40.8, 55.8, 66.8, 78.8, 93.6, 106.6, 115.6, 125.6, 137.8], 1)]
A = [("music", "music/sarsa-theme", 0, 2, {"fade-in": 0.6, "fade-out": 3.0}, None)]
A += [(i, f, s, 3, {}, None) for i, f, s in VO]
A += [("amb-harbour", "sfx/harbour", 10, 4, {"fade-in": 0.5, "fade-out": 1.0}, 10),
      ("amb-march", "sfx/march", 20, 4, {"fade-in": 0.4, "fade-out": 1.0}, 8),
      ("amb-night", "sfx/night", 30, 4, {"fade-in": 0.5, "fade-out": 1.0}, 9),
      ("amb-church", "sfx/church", 55, 4, {"fade-in": 0.6, "fade-out": 1.2}, 11),
      ("amb-march2", "sfx/march", 93, 4, {"fade-in": 0.4, "fade-out": 1.0}, 5.3),
      ("amb-harbour2", "sfx/harbour", 125, 4, {"fade-in": 0.5, "fade-out": 1.0}, 5.2)]
HITS = [("sfx-whoosh1", "sfx/whoosh", 9.8), ("sfx-cannon1", "sfx/cannon", 17.6), ("sfx-whoosh2", "sfx/whoosh", 19.8),
        ("sfx-whoosh3", "sfx/whoosh", 29.8), ("sfx-whoosh4", "sfx/whoosh", 39.8), ("sfx-whoosh5", "sfx/whoosh", 46.3),
        ("sfx-horn1", "sfx/horn", 47.0), ("sfx-musket1", "sfx/musket", 49.0), ("sfx-cannon2", "sfx/cannon", 49.35),
        ("sfx-battle1", "sfx/battle", 50.2), ("sfx-whoosh6", "sfx/whoosh", 54.8), ("sfx-whoosh7", "sfx/whoosh", 65.8),
        ("sfx-horn2", "sfx/horn", 70.4), ("sfx-battle2", "sfx/battle", 71.0), ("sfx-whoosh8", "sfx/whoosh", 77.8),
        ("sfx-march3", "sfx/march", 78.0), ("sfx-whoosh9", "sfx/whoosh", 83.3), ("sfx-horn3", "sfx/horn", 84.0),
        ("sfx-battle3", "sfx/battle", 85.0), ("sfx-cheer1", "sfx/cheer", 89.6), ("sfx-whoosh10", "sfx/whoosh", 92.8),
        ("sfx-whoosh11", "sfx/whoosh", 98.0), ("sfx-horn4", "sfx/horn", 98.6), ("sfx-battle4", "sfx/battle", 100.2),
        ("sfx-cheer2", "sfx/cheer", 104.4), ("sfx-whoosh12", "sfx/whoosh", 105.8), ("sfx-coins", "sfx/coins", 108.6),
        ("sfx-collapse", "sfx/collapse", 111.6), ("sfx-whoosh13", "sfx/whoosh", 114.8), ("sfx-battle5", "sfx/battle", 116.0),
        ("sfx-whoosh14", "sfx/whoosh", 119.2), ("sfx-whoosh15", "sfx/whoosh", 124.8), ("sfx-whoosh16", "sfx/whoosh", 129.7),
        ("sfx-whoosh17", "sfx/whoosh", 136.8)]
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
