"""The visible skyline of a plate, per frame: for every 12th pixel column, the first strong vertical colour jump
below the sky. Written to plates/<shot>/skyline.json as {"step": 12, "frames": [[y, y, ...], ...]} at 1080x1920."""
import json, sys, pathlib
import numpy as np
from PIL import Image

shot = sys.argv[1]
d = pathlib.Path(__file__).resolve().parent.parent / "plates" / shot
y0 = int(sys.argv[2]) if len(sys.argv) > 2 else 300
STEP = 12
out = []
for f in sorted(d.glob("f_*.jpg")):
    a = np.asarray(Image.open(f).convert("RGB").resize((1080, 1920)), dtype=np.int16)
    cols = a[:, ::STEP, :]
    diff = np.abs(np.diff(cols, axis=0)).sum(axis=2)  # (1919, ncols)
    ys = []
    for c in range(cols.shape[1]):
        hits = np.nonzero(diff[y0:, c] > 36)[0]
        ys.append(int(y0 + hits[0]) if len(hits) else 1919)
    # smooth out single-column spikes
    ys = [int(np.median(ys[max(0, i - 2):i + 3])) for i in range(len(ys))]
    out.append(ys)
json.dump({"step": STEP, "frames": out}, open(d / "skyline.json", "w"), separators=(",", ":"))
print(shot, len(out), "frames; first row:", out[0][::10])
