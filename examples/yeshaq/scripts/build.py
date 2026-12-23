"""Builds index.html from the template, the engine and the narration times; writes vo.json and cues.json for subs.py and mix.py."""
import json, pathlib
root = pathlib.Path(__file__).resolve().parent.parent
TOTAL = 127.5
VO = {"v1": 0.7, "v2": 9.7, "v3": 15.3, "v4": 23.0, "v5": 28.4, "v6": 35.0, "v7": 42.6, "v8": 51.7, "v9": 55.9, "v10": 62.2, "v11": 68.3,
      "v12": 77.8, "v13": 85.7, "v14": 91.9, "v15": 99.4, "v16": 106.3, "v17": 116.6}
dur = json.loads((root / "voices/dur.json").read_text())
ks = list(VO)
for a, b in zip(ks, ks[1:]):
    assert VO[a] + dur[a] < VO[b], (a, VO[a] + dur[a], b, VO[b])
LABELS = [[16.0, 19.0, "1541"], [19.6, 22.5, "Ahmad Gragn"], [23.6, 27.8, "Massawa"], [35.3, 38.6, "Wayna Daga", "1543"], [43.0, 46.6, "Massawa", "1557"], [47.4, 51.1, "Debarwa"],
          [56.4, 58.3, "Emperor Menas"], [68.4, 71.9, "Enderta", "April 1562"], [78.5, 82.0, "Emperor Sarsa Dengel"], [85.8, 89.0, "1578"], [102.4, 105.5, "26 December 1578"]]
SUBS = json.loads((root / "scripts/subs.json").read_text()) if (root / "scripts/subs.json").exists() else []
js = "\n".join((root / f"engine/{f}.js").read_text() for f in ["core", "horse", "human", "env", "scenes"])
page = (root / "scripts/index.template.html").read_text()
for k, v in {"/*@TOTAL*/": str(TOTAL), "/*@ENGINE*/": js, "/*@SUBS*/[]": json.dumps(SUBS, ensure_ascii=False), "/*@LABELS*/[]": json.dumps(LABELS)}.items():
    page = page.replace(k, v)
(root / "index.html").write_text(page)
json.dump(VO, open(root / "scripts/vo.json", "w"), indent=1)
json.dump({"total": TOTAL}, open(root / "scripts/cues.json", "w"))
print("index.html", TOTAL, "s,", len(SUBS), "subtitles", len(page) // 1024, "KB")
