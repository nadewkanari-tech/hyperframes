import json, sys, soundfile as sf
from kokoro_onnx import Kokoro
k = Kokoro("/home/user/lemo-opuscar/core/tts/kokoro-v1.0.onnx", "/home/user/lemo-opuscar/core/tts/voices-v1.0.bin")
lines = json.load(open("scripts/lines.json")); dur = {}
for i, t in enumerate(lines, 1):
    a, sr = k.create(t.replace("1270", "twelve seventy").replace("1955", "nineteen fifty-five"), voice="bm_lewis", speed=0.95, lang="en-gb")
    sf.write(f"voices/v{i}.wav", a, sr); dur[f"v{i}"] = round(len(a) / sr, 2); print(i, dur[f"v{i}"])
json.dump(dur, open("voices/dur.json", "w"), indent=1); print("total", round(sum(dur.values()), 1))
