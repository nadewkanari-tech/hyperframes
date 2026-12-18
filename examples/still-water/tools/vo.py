"""Cut the narration take into lines at the quietest point between them; write assets/vo/lines/Lnn.wav and tools/lines.json
(per line: source cut a..b and its words with times relative to the line start)."""
import json, pathlib, subprocess, re
import numpy as np
from scipy.io import wavfile

P = pathlib.Path(__file__).resolve().parent.parent
LINES = ["On Lake Tana, the fishermen keep one rule.",
         "When the island bell rings for the last time, you do not look down at the water.",
         "Tesfaye had fished the lake for twenty years.", "He laughed at rules.",
         "One evening, his net caught on something heavy.", "The mist came in and the shore was gone.",
         "Then the bell rang.", "Once, twice, the last time.", "He pulled the net and he looked down.",
         "His face looked back up at him, but it smiled first.", "Something took his hand and the water closed.",
         "Near midnight, his wife Almaz heard the door.", "Tesfaye stood there, dripping.", "He did not speak. He did not blink.",
         "He sat by the fire and smiled at their daughter.", "Too wide.",
         "Little Hiwot went to the water jar to bring her father a drink.", "In the water, her father's face was screaming.",
         "Behind her, the man by the fire stood up.", "On Lake Tana, they keep the rule.", "Do not look down."]
W = json.load(open(P / "tools" / "asr_words.json"))
SR = 48000
raw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(P / "assets/vo/vo-take.mp3"), "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"], capture_output=True, check=True).stdout
x = np.frombuffer(raw, np.float32)
env = np.sqrt(np.convolve(x ** 2, np.ones(480) / 480, "same"))
norm = lambda s: re.sub(r"[^a-z']", "", s.lower())
i, spans = 0, []
for line in LINES:
    n = len(line.split())
    ws = W[i:i + n]
    assert [norm(w[0]) for w in ws] == [norm(t) for t in line.split()], (line, ws)
    spans.append(ws); i += n
def quiet(a, b):   # quietest 10 ms between a and b (seconds)
    s, e = int(a * SR), int(b * SR)
    if e - s < 960: return (a + b) / 2
    return (s + int(np.argmin(env[s:e]))) / SR
cuts = [0.0] + [quiet(spans[k][-1][2], spans[k + 1][0][1]) for k in range(len(spans) - 1)] + [len(x) / SR]
out = []
for k, ws in enumerate(spans):
    a, b = cuts[k], cuts[k + 1]
    a = max(a, ws[0][1] - .25); b = min(b, ws[-1][2] + .45)
    seg = x[int(a * SR):int(b * SR)].copy()
    f = int(.012 * SR); seg[:f] *= np.linspace(0, 1, f); seg[-f:] *= np.linspace(1, 0, f)
    name = f"L{k + 1:02d}"
    wavfile.write(P / "assets/vo/lines" / f"{name}.wav", SR, (np.clip(seg, -1, 1) * 32767).astype(np.int16))
    out.append({"id": name, "text": LINES[k], "a": round(a, 3), "b": round(b, 3), "dur": round(b - a, 3),
                "words": [[w[0], round(w[1] - a, 3), round(w[2] - a, 3)] for w in ws]})
json.dump(out, open(P / "tools" / "lines.json", "w"), indent=1)
for o in out: print(o["id"], f'{o["dur"]:5.2f}', o["text"])
