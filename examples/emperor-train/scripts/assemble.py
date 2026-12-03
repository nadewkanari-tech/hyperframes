#!/usr/bin/env python3
"""Write index.html: scene hosts, word-timed captions (scripts/words.json), the audio mix and ledger.json.
Run scripts/build.py first, then this, then seam-stamp with ledger.json."""
import json, pathlib, re, subprocess

root = pathlib.Path(__file__).resolve().parent.parent
TOTAL = 169.5
SCENES = [("hook", 0, 13.5), ("walwal", 13.5, 12), ("league", 25.5, 14), ("invasion", 39.5, 13), ("rases", 52.5, 13.5),
          ("aradom", 66, 10.5), ("maychew", 76.5, 15), ("verdict", 91.5, 11.5), ("council", 103, 13), ("flight", 116, 11),
          ("bath", 127, 13), ("return", 140, 13.5), ("takkala", 153.5, 16)]
Z_SEAMS = {("hook", "walwal"), ("verdict", "council"), ("return", "takkala")}
EMPH = {"1936", "EMPEROR", "TRAIN", "DESERTION", "BAHRU", "ZEWDE", "1934", "WALWAL", "MUSSOLINI", "LEAGUE", "NATIONS", "METHOD",
        "ENERGY", "LESS", "SACRIFICE", "1935", "MAREB", "THREE", "HUNDRED", "ELEVEN", "MUSTARD", "GAS", "IMRU", "KASSA", "SEYUM",
        "MULUGETA", "BARELY", "ARADOM", "SHATTERED", "KILLED", "MAYCHEW", "POSTPONES", "AGAIN", "SURPRISE", "ROUTED", "VERDICT",
        "BURDEN", "UNEASILY", "ILLUSION", "COLLECTIVE", "SECURITY", "TAKKALA", "STAY", "FIGHT", "EXILE", "TAKES", "BURNS", "LOOTS",
        "ITALIANS", "BATH", "ENGLAND", "PATRIOTS", "UNITE", "GAP", "1941", "BRITISH", "COLLABORATORS", "HONOURS", "BELAY", "ZELEKE",
        "HANGED", "THIRTY", "1969", "NEVER", "FORGAVE"}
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

ST = [x[1] for x in SCENES]
VO = [(f"vo{i:02d}", f"vo/vo{i:02d}", round(st + 0.5, 2)) for i, st in enumerate(ST, 1)]
A = [("music", "music/train-theme", 0, 2, {"fade-in": 0.6, "fade-out": 3.0}, None)]
A += [(i, f, s, 3, {}, None) for i, f, s in VO]
F = {"fade-in": 0.5, "fade-out": 0.9}
AMB = [("wind", 0, 6.4), ("train", 6.4, 7), ("wind", 20.5, 4.8), ("hall", 25.7, 3.6), ("march", 30.0, 5.2), ("march", 39.6, 5.0),
       ("planes", 44.6, 6.0), ("gas", 50.0, 2.4), ("wind", 52.5, 9), ("wind", 61.5, 4.4), ("planes", 66.2, 5.2), ("battle", 68.2, 5.2),
       ("wind", 73.6, 2.8), ("wind", 76.5, 9), ("battle", 87.7, 3.7), ("train", 116.1, 3.4), ("riot", 118.8, 5.2), ("march", 122.8, 4.1),
       ("rain", 127.0, 4.4), ("wind", 131.4, 8.4), ("march", 140.1, 5.2), ("hall", 145.6, 3.8), ("wind", 149.8, 3.6),
       ("shots", 160.55, 3), ("shots", 161.75, 3), ("wind", 163.6, 5.6)]
A += [(f"amb{k}-{n}", f"sfx/{n}", s, 4 + (k % 2), F if n != "shots" else {}, c) for k, (n, s, c) in enumerate(AMB)]
WH = [13.3, 25.3, 29.3, 35.0, 39.3, 52.3, 57.9, 60.6, 65.8, 73.6, 76.3, 81.6, 86.0, 91.3, 102.8, 115.8, 126.8, 131.0, 139.8, 145.0,
      149.4, 153.3, 159.6, 163.3]
A += [(f"whoosh{k}", "sfx/whoosh", s, 6, {}, None) for k, s in enumerate(WH)]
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
