"""Narration: Kokoro bm_lewis, one wav a line, plus voices/dur.json."""
import json, soundfile as sf
from kokoro_onnx import Kokoro
k = Kokoro("/home/user/lemo-opuscar/core/tts/kokoro-v1.0.onnx", "/home/user/lemo-opuscar/core/tts/voices-v1.0.bin")
fix = {"Yeshaq's": "Yis-hark's", "Yeshaq": "Yis-hark", "Bahr Negus": "Bar Negoose", "1541": "fifteen forty-one", "1557": "fifteen fifty-seven",
       "1562": "fifteen sixty-two", "1578": "fifteen seventy-eight", "26th": "twenty-sixth", "Gragn": "Grahn", "Wayna Daga": "Wayna Dahga",
       "Gelawdewos": "Gelaw-day-wos", "Massawa": "Massah-wa", "Debarwa": "Deh-bar-wa", "Menas": "Mennas", "Enderta": "Ender-tah",
       "Sarsa Dengel": "Sartsa Dengel"}
dur = {}
for i, t in enumerate(json.load(open("scripts/lines.json")), 1):
    for a, b in fix.items(): t = t.replace(a, b)
    a, sr = k.create(t, voice="bm_lewis", speed=0.84 if len(t) < 45 else 0.95, lang="en-gb")
    sf.write(f"voices/v{i}.wav", a, sr); dur[f"v{i}"] = round(len(a) / sr, 2); print(i, dur[f"v{i}"], t)
json.dump(dur, open("voices/dur.json", "w"), indent=1); print("total", round(sum(dur.values()), 1))
