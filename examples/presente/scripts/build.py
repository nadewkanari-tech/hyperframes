"""Build Presente: index.html from the shot list below, scripts/plate.js, scripts/subs.json and the voice timings.
Every shot is a still of the Blender world in plates/ (with its depth map and anchors), a camera move and the code-drawn cast; the page draws them live in WebGL."""
import json, os, pathlib

root = pathlib.Path(__file__).resolve().parent.parent
PL = os.environ.get("PLATES", "plates")   # PLATES=plates/draft builds a test page from the draft renders
TOTAL = 124.0

# narration line -> film time (lines 11 and 14 are the dead answering, voiced by the chorus in mix.py)
VO = {"v1": 5.0, "v2": 14.8, "v3": 23.4, "v4": 35.4, "v5": 41.7, "v6": 49.6, "v7": 61.0, "v8": 68.9, "v9": 71.8,
      "v10": 81.6, "v12": 90.6, "v13": 100.2, "v15": 110.4}
CHORUS = [86.7, 87.9, 107.7]  # "Presente" answers
KNOCKS = [68.0, 74.0, 74.55]
LIGHTNING = [1.3, 7.2, 31.6, 119.0]

# id, start, crossfade-in (0 = cut), zoom [from, to], pan [[x,y] from, to], parallax [[x,y] from, to], look
S = lambda img, t, xin, z, pan, par, **k: dict(img=img, t=t, xin=xin, z=z, pan=pan, par=par, **k)
SHOTS = [
    S("w01_amba", 0.0, 0, [1.02, 1.14], [[0, 0.03], [0, -0.01]], [[-0.012, 0], [0.012, 0.004]], fog=0.25, rain=1, exp=1.0, sat=0.7),
    S("v02_village", 10.6, 1.2, [1.1, 1.03], [[-0.02, 0.01], [0.02, 0.0]], [[0.016, 0], [-0.01, 0]], fog=0.25, rain=1, sat=0.75),
    S("w03_field", 17.6, 1.0, [1.04, 1.14], [[0, 0.02], [0, -0.02]], [[0, 0.01], [0, -0.006]], fog=0.3, rain=0.4, sat=0.75),
    S("v04_dawit", 23.4, 1.0, [1.05, 1.16], [[0, 0.02], [0.0, -0.02]], [[-0.012, 0], [0.01, 0]], fog=0.1, rain=0.9, flick=0.07),
    S("w05_path", 29.6, 0.9, [1.08, 1.12], [[0, 0.04], [0, -0.03]], [[0, 0.016], [0, -0.012]], fog=0.25, rain=1, sat=0.75),
    S("w06_gate", 35.4, 1.0, [1.03, 1.12], [[0.0, 0.0], [0.0, -0.01]], [[0.012, 0], [-0.008, 0]], fog=0.15, rain=0.7, flick=0.04),
    S("w06_gate_b", 41.6, 0.5, [1.04, 1.12], [[0.0, -0.01], [0.0, -0.02]], [[-0.008, 0], [0.008, 0]], fog=0.1, rain=0.6, flick=0.05),
    S("i07_office", 48.8, 1.0, [1.02, 1.12], [[0, 0.0], [0, 0.02]], [[0.01, 0.004], [-0.004, 0]], warm=0.1, flick=0.05, sat=0.8),
    S("i08_ledger", 54.6, 0.8, [1.04, 1.12], [[0, 0], [0, 0.01]], [[0, 0], [0, 0]], warm=0.1, flick=0.05, ledger="names"),
    S("i09_reading", 61.0, 0.9, [1.03, 1.14], [[0, 0.0], [0, -0.02]], [[0.008, 0], [-0.006, 0]], warm=0.1, flick=0.08),
    S("i10_door", 67.4, 0, [1.04, 1.14], [[0, 0], [0, 0.01]], [[0, 0.004], [0, -0.004]], exp=1.0, sat=0.6, flick=0.05),
    S("i09_reading", 71.8, 0, [1.16, 1.3], [[0.04, -0.03], [0.05, -0.05]], [[-0.006, 0], [0.006, 0]], warm=0.1, flick=0.12, scene="i09_reading_b"),
    S("i11_window", 75.0, 0.6, [1.02, 1.16], [[0, 0], [0, -0.02]], [[0, 0], [0, 0]], fog=0.2, sat=0.55, flick=0.05),
    S("w12_yard", 78.6, 0, [1.04, 1.12], [[0, 0.01], [0, -0.01]], [[-0.008, 0], [0.008, 0]], fog=0.35, sat=0.5, exp=1.0),
    S("i13_terror", 82.4, 0, [1.06, 1.18], [[0, -0.01], [0, -0.03]], [[0.01, 0], [-0.01, 0]], warm=0.1, flick=0.16, sat=0.8),
    S("w12_yard_b", 86.4, 0, [1.08, 1.2], [[0, 0], [0, -0.01]], [[0.008, 0], [-0.008, 0]], fog=0.3, sat=0.45),
    S("w14_dawn", 89.9, 1.4, [1.03, 1.12], [[0, 0.02], [0, -0.01]], [[0, 0.01], [0, -0.006]], fog=0.35, sat=0.5, exp=1.0),
    S("i15_empty", 95.0, 1.2, [1.03, 1.14], [[0, 0.0], [0, 0.02]], [[0.008, 0], [-0.006, 0]], sat=0.55, exp=1.0),
    S("i08_ledger_dawn", 100.2, 1.0, [1.06, 1.16], [[0, 0], [0, 0.01]], [[0, 0], [0, 0]], sat=0.6, exp=1.0, ledger="last"),
    S("w17_final", 108.6, 1.4, [1.02, 1.16], [[0, 0.02], [0, -0.02]], [[-0.008, 0], [0.008, 0]], fog=0.3, rain=0.8, sat=0.45),
    S("end", 119.2, 0, [1, 1], [[0, 0], [0, 0]], [[0, 0], [0, 0]]),
]
for a, b in zip(SHOTS, SHOTS[1:]):
    a["e"] = b["t"] + b["xin"]
    a["o"] = b["t"]
SHOTS[-1]["e"] = TOTAL

NAMES = ["Tesfaye Alemu", "Bekele Woldu", "Girma Tadesse", "Mulugeta Ayele", "Abebe Kassa", "Haile Desta", "Tadesse Mekonnen",
         "Alemayehu Gobeze", "Kebede Abera", "Worku Fanta", "Desta Bezabih", "Lemma Tolosa", "Getachew Hailu", "Asfaw Gebru"]
DATES = ["3.IV.37", "11.IV.37", "11.IV.37", "2.V.37", "19.V.37", "19.V.37", "8.VI.37", "8.VI.37", "30.VI.37", "4.VII.37", "4.VII.37",
         "22.VII.37", "9.VIII.37", "9.VIII.37"]

# where things stand in each plate: [u, v, pixels per metre, depth], from the Blender render's anchors and depth map
from PIL import Image
ANCH = {}
for s in SHOTS:
    i = s["img"]
    if i == "end" or i in ANCH:
        continue
    meta = json.loads((root / f"{PL}/{i}.json").read_text())
    dep = Image.open(root / f"{PL}/{i}_d.png").convert("L")
    ANCH[i] = {"H": dep.height, "W": dep.width}
    for k_, (u, v, ppm) in meta["anchors"].items():
        x, y = min(dep.width - 1, max(0, int(u * dep.width))), min(dep.height - 1, max(0, int(v * dep.height)))
        ANCH[i][k_] = [u, v, ppm, round(dep.getpixel((x, y)) / 255, 3)]
# figures that stand where the Blender camera cannot see the ground: placed by hand on the frame instead
# [u, v (feet, may be below the frame), px per metre, depth]
ANCH["w03_field"]["boy"] = [0.3, 1.04, 580, 0.97]
ANCH["w06_gate"]["dawit"] = [0.84, 1.0, 450, 0.97]
imgs = sorted({s["img"] for s in SHOTS if s["img"] != "end"} | {s["alt"] for s in SHOTS if s.get("alt")})
tags = "\n".join(f'        <img id="i-{i}" src="{PL}/{i}.jpg" alt="" /><img id="i-{i}_d" src="{PL}/{i}_d.png" alt="" />'
                 + (f'<img id="i-{i}_fg" src="{PL}/{i}_fg.png" alt="" />' if (root / f"{PL}/{i}_fg.png").exists() else "") for i in imgs)
subs = json.loads((root / "scripts/subs.json").read_text()) if (root / "scripts/subs.json").exists() else []
for t in CHORUS:
    subs.append({"t": t, "e": t + 1.1, "s": "Presente.", "i": 1})
subs.sort(key=lambda s: s["t"])
page = (root / "scripts/index.template.html").read_text()
page = (page.replace("/*@TOTAL*/", str(TOTAL)).replace("<!--@IMGS-->", tags).replace("/*@PLATEJS*/", (root / "scripts/plate.js").read_text())
        .replace("/*@CASTJS*/", (root / "scripts/cast.js").read_text()).replace("/*@SCENESJS*/", (root / "scripts/scenes.js").read_text())
        .replace("/*@ANCH*/{}", json.dumps(ANCH))
        .replace("/*@SHOTS*/[]", json.dumps(SHOTS)).replace("/*@CAPS*/[]", json.dumps(subs, ensure_ascii=False))
        .replace("/*@FX*/{}", json.dumps({"knocks": KNOCKS, "lightning": LIGHTNING, "chorus": CHORUS, "names": NAMES, "dates": DATES})))
(root / "index.html").write_text(page)
json.dump(VO, open(root / "scripts/vo.json", "w"), indent=1)
json.dump({"knocks": KNOCKS, "lightning": LIGHTNING, "chorus": CHORUS, "total": TOTAL}, open(root / "scripts/cues.json", "w"), indent=1)
print("index.html", TOTAL, "s,", len(SHOTS), "shots,", len(imgs), "plates,", len(subs), "subtitles")
