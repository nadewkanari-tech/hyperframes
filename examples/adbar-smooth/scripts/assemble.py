#!/usr/bin/env python3
"""Write index.html: scene hosts, word-timed captions (scripts/words.json) and the audio mix.
Run scripts/build.py first, then this, then seam-stamp with ledger.json."""
import json, pathlib, re, subprocess

root = pathlib.Path(__file__).resolve().parent.parent
TOTAL = 92
SCENES = [("village", 0, 8), ("eyes", 8, 8), ("lore", 16, 14), ("offering", 30, 13), ("feast", 43, 10),
          ("warning", 53, 11), ("fever", 64, 7.5), ("apology", 71.5, 9.5), ("reveal", 81, 11)]
EMPH = {"ADBAR", "NEVER", "GUARDIAN", "OLDEST", "SLEEPS", "WATCHING", "BUTTER", "HONEY", "CLOTH", "SICKNESS",
        "HUNGER", "ETHIOPIA", "GRANDMOTHERS", "PEACE", "FEASTS", "RAINS", "FEVER", "FORGIVE", "FORGAVE"}

def dur(p):
    out = subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", str(root / "assets" / p)])
    return int(float(out) * 100) / 100

# ---- captions: up to 3 words a group, never a lone trailing word
groups = []
for line in json.loads((root / "scripts" / "words.json").read_text()):
    off, ws, cur = line["offset"], line["words"], []
    for i, (txt, s, e) in enumerate(ws):
        clean = re.sub(r"[^\w']", "", txt).upper()
        cur.append([txt, round(off + s, 3), clean.rstrip("S") in EMPH or clean in EMPH])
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

# ---- audio: (id, file, start, lane, fades, max duration)
VO = [("vo1", "vo/vo1", 0.8), ("vo2", "vo/vo2", 8.5), ("vo-lore", "vo/vo-lore", 16.6), ("vo3", "vo/vo3", 30.6),
      ("vo-feast", "vo/vo-feast", 43.8), ("vo4", "vo/vo4", 53.4), ("vo-fever", "vo/vo-fever", 64.6),
      ("vo-apology", "vo/vo-apology", 72.2), ("vo-end", "vo/vo-end", 82.0)]
A = [("music", "music/adbar-theme-long", 0, 2, {"fade-in": 0.8, "fade-out": 2}, None)]
A += [(i, f, s, 3, {}, None) for i, f, s in VO]
A += [("amb-night1", "sfx/amb-night", 0, 4, {"fade-in": 0.5, "fade-out": 0.6}, 8),
      ("amb-night2", "sfx/amb-night", 8, 4, {"fade-in": 0.4, "fade-out": 0.6}, 8),
      ("amb-time", "sfx/amb-time", 16, 4, {"fade-in": 0.5, "fade-out": 0.8}, 13),
      ("amb-dawn", "sfx/amb-dawn", 30, 4, {"fade-in": 0.5, "fade-out": 0.6}, 11),
      ("amb-feast", "sfx/feast", 43, 4, {"fade-in": 0.4, "fade-out": 0.6}, 10),
      ("amb-night3", "sfx/amb-night", 53, 4, {"fade-in": 0.5, "fade-out": 0.6}, 8),
      ("amb-fever", "sfx/fever", 64, 4, {"fade-in": 0.3, "fade-out": 0.5}, 7.5),
      ("amb-dawn2", "sfx/amb-dawn", 71.5, 4, {"fade-in": 0.5, "fade-out": 0.6}, 9.5)]
HITS = [("sfx-whoosh1", "sfx/whoosh", 7.8), ("sfx-eyes", "sfx/eyes-open", 9.35), ("sfx-whoosh2", "sfx/whoosh", 15.8),
        ("sfx-whoosh3", "sfx/whoosh", 29.8), ("sfx-chime", "sfx/chime", 38.85), ("sfx-whoosh4", "sfx/whoosh", 42.8),
        ("sfx-whoosh5", "sfx/whoosh", 52.8), ("sfx-axe", "sfx/axe", 59.45), ("sfx-whoosh6", "sfx/whoosh", 63.8),
        ("sfx-whoosh7", "sfx/whoosh", 71.3), ("sfx-forgive", "sfx/forgive", 78.6), ("sfx-boom", "sfx/boom", 80.15),
        ("sfx-sting", "sfx/sting", 87.25)]
A += [(i, f, s, 5, {}, None) for i, f, s in HITS]
A += [("sfx-whispers", "sfx/whispers", 11.0, 6, {}, None), ("sfx-roots", "sfx/roots", 59.6, 6, {}, None),
      ("sfx-run", "sfx/run", 60.0, 7, {}, None)]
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
html = html.replace("/*@TOTAL*/", str(TOTAL)).replace("<!--@HOSTS-->", hosts).replace("<!--@AUDIO-->", "\n".join(audio)).replace("/*@CAPS*/[]", caps).replace("/*@CUTS*/[]", json.dumps([s for _, s, _ in SCENES[1:]]))
(root / "index.html").write_text(html)

ledger = {"fps": 30, "seams": []}
for (a, _, _), (b, s, _) in zip(SCENES, SCENES[1:]):
    z = (a, b) in {("village", "eyes"), ("apology", "reveal")}
    ax = {"axis": "z", "dir": 1} if z else {"axis": "x", "dir": -1}
    row = {"id": f"{a}→{b}", "cut": s, "technique": "zoom-through" if z else "cut-the-curve LEFT",
           "exit": {"selector": f"#w-{a}", **ax}, "entry": {"selector": f"#w-{b}", **ax}}
    if z:
        row["entry"]["scanRoot"] = f"#w-{b}"
    ledger["seams"].append(row)
(root / "ledger.json").write_text(json.dumps(ledger, indent=1))
print(f"{len(groups)} caption groups, {len(audio)} audio clips, {len(ledger['seams'])} seams")
