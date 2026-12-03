#!/usr/bin/env python3
"""Write index.html: scene hosts, word-timed captions (scripts/words.json), the audio mix and ledger.json.
Run scripts/build.py first, then this, then seam-stamp with ledger.json."""
import json, pathlib, re, subprocess

root = pathlib.Path(__file__).resolve().parent.parent
TOTAL = 129
SCENES = [("hook", 0, 11.5), ("road", 11.5, 9.5), ("hut", 21, 11), ("ceremony", 32, 29), ("fourth", 61, 13),
          ("thing", 74, 10), ("dawn", 84, 13), ("ashes", 97, 8), ("home", 105, 24)]
Z_SEAMS = {("hut", "ceremony"), ("ashes", "home")}
EMPH = {"THREE", "ABOL", "TONA", "BARAKA", "NEVER", "FOUR", "FOURTH", "FOG", "MULE", "REFUSED", "LIGHT", "ALONE", "SMILED",
        "LAUGHED", "SHADOW", "COLD", "DOOR", "RAN", "DAWN", "BURNED", "FORTY", "ASHES", "WARM", "COFFEE", "CUP", "DRANK",
        "DRINK", "GUEST", "NOT", "DEAD", "NOBODY", "BEHIND", "EYES", "KNOCK", "KNOCKED", "NIGHT", "STILL", "FOUND"}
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
    g["out"] = round(min(nxt, g["end"] + 0.7, 124.2), 3)
    del g["line"]
caps = json.dumps(groups, separators=(",", ":"))

VO = [(f"vo{i:02d}", f"vo/vo{i:02d}", s) for i, s in enumerate([0.5, 12.0, 21.5, 32.6, 41.2, 48.6, 62.0, 74.6, 85.0, 98.0, 106.0, 117.5], 1)]
A = [("music", "music/fourth-theme", 0, 2, {"fade-in": 0.6, "fade-out": 2.5}, None)]
A += [(i, f, s, 3, {}, None) for i, f, s in VO]
F = {"fade-in": 0.6, "fade-out": 1.0}
A += [("amb-fire0", "sfx/fire", 0, 4, F, 11.4), ("amb-night1", "sfx/night", 11.5, 4, F, 9.5), ("amb-night2", "sfx/night", 21, 4, F, 11),
      ("amb-fire1", "sfx/fire", 32, 4, F, 10), ("amb-fire2", "sfx/fire", 42, 4, F, 10), ("amb-fire3", "sfx/fire", 52, 4, F, 9),
      ("amb-fire4", "sfx/fire", 61, 4, F, 10), ("amb-fire5", "sfx/fire", 71, 4, F, 8.8), ("amb-night3", "sfx/night", 80, 4, F, 4),
      ("amb-dawn1", "sfx/dawn", 84, 4, F, 13), ("amb-dawn2", "sfx/dawn", 97, 4, F, 8), ("amb-night4", "sfx/night", 105, 4, F, 13.5),
      ("amb-heart1", "sfx/heart", 55.5, 6, F, 5.5), ("amb-heart2", "sfx/heart", 68.8, 6, F, 5), ("amb-heart3", "sfx/heart", 117.5, 6, {"fade-in": 0.6}, 6.8)]
HITS = [("sfx-pour1", "sfx/pour", 5.2), ("sfx-boom1", "sfx/boom", 9.4), ("sfx-whoosh1", "sfx/whoosh", 11.3), ("sfx-mule", "sfx/mule", 17.0),
        ("sfx-whoosh2", "sfx/whoosh", 20.8), ("sfx-creak0", "sfx/creak", 28.0), ("sfx-whoosh3", "sfx/whoosh", 31.8),
        ("sfx-pour2", "sfx/pour", 35.7), ("sfx-pour3", "sfx/pour", 41.8), ("sfx-laugh", "sfx/laugh", 44.1), ("sfx-pour4", "sfx/pour", 49.3),
        ("sfx-whoosh4", "sfx/whoosh", 60.8), ("sfx-pour5", "sfx/pour", 62.0), ("sfx-whoosh5", "sfx/whoosh", 67.0),
        ("sfx-whoosh6", "sfx/whoosh", 69.1), ("sfx-creak1", "sfx/creak", 70.8), ("sfx-creature1", "sfx/creature", 74.2),
        ("sfx-whoosh7", "sfx/whoosh", 79.7), ("sfx-run", "sfx/run", 79.9), ("sfx-whoosh8", "sfx/whoosh", 96.8),
        ("sfx-boom2", "sfx/boom", 101.6), ("sfx-whoosh9", "sfx/whoosh", 104.8), ("sfx-creature2", "sfx/creature", 118.5),
        ("sfx-scare", "sfx/scare", 124.35), ("sfx-boom3", "sfx/boom", 125.7)]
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
