#!/usr/bin/env python3
"""Write index.html: scene hosts, word-timed captions (scripts/words.json), the audio mix and ledger.json.
Run scripts/build.py first, then this, then seam-stamp with ledger.json."""
import json, pathlib, re, subprocess

root = pathlib.Path(__file__).resolve().parent.parent
TOTAL = 96
SCENES = [("mecca", 0, 18), ("journey", 18, 10.5), ("aksum", 28.5, 9.5), ("envoys", 38, 8), ("court", 46, 10),
          ("twig", 56, 13), ("peace", 69, 8.5), ("ending", 77.5, 18.5)]
Z_SEAMS = {("mecca", "journey"), ("court", "twig"), ("peace", "ending")}
EMPH = {"MECCA", "MUSLIMS", "FAITH", "PROPHET", "KING", "WRONGED", "SEA", "AFRICA", "AKSUM", "CHRISTIAN", "NAJASHI",
        "PEACE", "ENVOYS", "GIFTS", "LEATHER", "JA'FAR", "MARY", "JESUS", "WEPT", "TWIG", "SAFE", "HIJRA", "KINDNESS"}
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

VO = [(f"vo{i}", f"vo/vo{i}", s) for i, s in enumerate([0.8, 9.5, 18.6, 29.0, 38.5, 46.5, 56.6, 69.6, 78.3], 1)]
A = [("music", "music/hijra-theme", 0, 2, {"fade-in": 0.8, "fade-out": 2.5}, None)]
A += [(i, f, s, 3, {}, None) for i, f, s in VO]
A += [("amb-mecca", "sfx/amb-mecca", 0, 4, {"fade-in": 0.6, "fade-out": 0.8}, 13),
      ("amb-journey", "sfx/amb-journey", 17.6, 4, {"fade-in": 0.5, "fade-out": 0.8}, 11),
      ("amb-court", "sfx/amb-court", 38, 4, {"fade-in": 0.6, "fade-out": 0.8}, 12),
      ("amb-court2", "sfx/amb-court", 56, 4, {"fade-in": 0.6, "fade-out": 0.8}, 12),
      ("amb-peace", "sfx/amb-peace", 77.5, 4, {"fade-in": 0.8, "fade-out": 2}, 12)]
HITS = [("sfx-whoosh1", "sfx/whoosh", 17.8), ("sfx-whoosh2", "sfx/whoosh", 28.3), ("sfx-whoosh3", "sfx/whoosh", 37.8),
        ("sfx-whoosh4", "sfx/whoosh", 45.8), ("sfx-whoosh5", "sfx/whoosh", 55.8), ("sfx-grace", "sfx/grace", 66.0),
        ("sfx-whoosh6", "sfx/whoosh", 68.8), ("sfx-whoosh7", "sfx/whoosh", 77.3), ("sfx-grace2", "sfx/grace", 89.0)]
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
    ax = {"axis": "z", "dir": 1} if z else {"axis": "x", "dir": 1}
    row = {"id": f"{a}→{b}", "cut": s, "technique": "zoom-through" if z else "cut-the-curve RIGHT",
           "exit": {"selector": f"#w-{a}", **ax}, "entry": {"selector": f"#w-{b}", **ax}}
    if z:
        row["entry"]["scanRoot"] = f"#w-{b}"
    ledger["seams"].append(row)
(root / "ledger.json").write_text(json.dumps(ledger, indent=1))
print(f"{len(SCENES)} scenes, {len(groups)} caption groups, {len(audio)} audio clips, {len(ledger['seams'])} seams")
