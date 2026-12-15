"""Recolour a sash inside one shot of a clip (a box, a time window and a hue band), feathered.

Seedance sometimes dresses a soldier in the other army's colour. Regenerating is slow on the free
queue, and the art is flat anime colour, so a narrow, local recolour is the cleaner fix.

Run:  LIB-free; needs numpy and Pillow.
  python scripts/recolor.py clips/b2_src.mp4 clips/b2.mp4 scripts/recolor.json b2
"""

import json
import subprocess
import sys

import numpy as np
from PIL import Image, ImageFilter

W, H, FPS = 720, 1280, 24


def hsv(frame):
    return np.asarray(Image.fromarray(frame).convert("HSV")).astype(np.float32) / 255.0


def fix(frame, rule):
    x0, y0, x1, y1 = rule["box"]
    region = frame[y0:y1, x0:x1]
    h, s, v = np.moveaxis(hsv(region), -1, 0)
    hue = h * 360
    lo, hi = rule["hue"]
    band = ((hue >= lo) & (hue <= hi)) if lo <= hi else ((hue >= lo) | (hue <= hi))
    m = band & (s >= rule.get("min_sat", 0.45)) & (v >= rule.get("min_val", 0.2))
    mask = Image.fromarray((m * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(3))
    mask = np.asarray(mask.filter(ImageFilter.GaussianBlur(1.2))).astype(np.float32)[..., None] / 255.0
    th, ts = rule["to_hue"] / 360, rule["to_sat"]
    nh = np.full_like(h, th)
    ns = np.clip(s * 0 + ts, 0, 1) if rule.get("flat_sat") else np.clip(s * ts, 0, 1)
    nv = np.clip(v * rule.get("val_gain", 1.0) + rule.get("val_add", 0.0), 0, 1)
    new = np.stack([nh, ns, nv], -1)
    rgb = np.asarray(Image.fromarray((new * 255).astype(np.uint8), "HSV").convert("RGB")).astype(np.float32)
    out = frame.copy()
    out[y0:y1, x0:x1] = (region * (1 - mask) + rgb * mask).astype(np.uint8)
    return out


def main(src, dst, spec_path, key):
    rules = json.load(open(spec_path))[key]
    dec = subprocess.Popen(
        ["ffmpeg", "-v", "error", "-i", src, "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE
    )
    enc = subprocess.Popen(
        ["ffmpeg", "-v", "error", "-y", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", f"{W}x{H}", "-r", str(FPS),
         "-i", "-", "-c:v", "libx264", "-crf", "14", "-preset", "medium", "-pix_fmt", "yuv420p", dst],
        stdin=subprocess.PIPE,
    )
    n = 0
    while True:
        buf = dec.stdout.read(W * H * 3)
        if len(buf) < W * H * 3:
            break
        f = np.frombuffer(buf, np.uint8).reshape(H, W, 3)
        t = n / FPS
        for r in rules:
            if r["t"][0] <= t < r["t"][1]:
                f = fix(f, r)
        enc.stdin.write(f.tobytes())
        n += 1
    enc.stdin.close()
    enc.wait()
    dec.wait()
    print(f"{dst}: {n} frames, {len(rules)} rule(s)")


if __name__ == "__main__":
    main(*sys.argv[1:5])
