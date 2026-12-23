import json, soundfile as sf
from kokoro_onnx import Kokoro
k = Kokoro("/home/user/lemo-opuscar/core/tts/kokoro-v1.0.onnx", "/home/user/lemo-opuscar/core/tts/voices-v1.0.bin")
lines = json.load(open("scripts/lines.json")); dur = {}
fix = {"1945": "nineteen forty-five", "Presente": "Pray-zen-tay", "Morto": "Mor-toe", "Dur Amba": "Door Amba", "Gebre": "Geb-ray", "Dawit": "Dah-wit"}
for i, t in enumerate(lines, 1):
    s = t
    for a, b in fix.items(): s = s.replace(a, b)
    speed = 0.78 if "Presente." == t or t.startswith("Presente.") else (0.86 if len(t) < 30 else 0.9)
    a, sr = k.create(s, voice="bm_lewis", speed=speed, lang="en-gb")
    sf.write(f"voices/v{i}.wav", a, sr); dur[f"v{i}"] = round(len(a) / sr, 2); print(i, dur[f"v{i}"])
json.dump(dur, open("voices/dur.json", "w"), indent=1); print("total", round(sum(dur.values()), 1))
