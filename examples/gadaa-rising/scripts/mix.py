"""Gadaa Rising: the soundtrack -> assets/audio/gadaa-rising-mix.wav (48 kHz stereo, 60 s).

Score in the Ethiopian ambassel mode (C Db F G Ab), in a 6/8 war feel: frame drum, toms and conga
for kebero-like drums, timpani and gran cassa for weight, spiccato cellos, horns, a plucked lyre.
Sound: highland wind, hooves, a musket volley, whooshes on the picture's cuts (scripts/cuts.json),
impacts on the block changes, the duel's clash. Narration (Kokoro, voices/*.wav) at scripts/vo.json.
Run: LIB=/home/user/lemo-opuscar $LIB/.venv/bin/python scripts/mix.py
"""

import json
import os
import sys

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIB = os.environ.get("LIB", "/home/user/lemo-opuscar")
sys.path.insert(0, LIB)
import numpy as np  # noqa: E402
import soundfile as sf  # noqa: E402
import soxr  # noqa: E402
from scipy.ndimage import maximum_filter1d, uniform_filter1d  # noqa: E402

from core.audio import sampler as S  # noqa: E402
from core.audio.sfx import SR, add, bp, crash, hp, limit, lp, thump, whoosh  # noqa: E402

DUR = 60.0
N = int(DUR * SR) + SR
rng = np.random.default_rng(1593)
tt = np.arange(N) / SR


def sec(d):
    return int(round(d * SR))


def bus():
    return np.zeros((N, 2))


def nrm(x):
    return x / (np.abs(x).max() + 1e-9)


def put(b, x, t, g=1.0, pan=0.0):
    x = np.asarray(x, np.float64)
    if x.ndim == 2:
        i = sec(t)
        j = min(N, i + len(x))
        if i < N and j > i:
            b[i:j] += x[: j - i] * g
    else:
        add(b, x, t, g, pan)


def span(t0, t1, a=0.05, r=0.05):
    return np.clip((tt - t0) / max(a, 1e-3), 0, 1) * np.clip((t1 - tt) / max(r, 1e-3), 0, 1)


def st(x, w=0.0):
    return np.stack([x * (1 - w), x * (1 + w)], 1)


# ---------------- narration ----------------
VO = json.load(open(os.path.join(HERE, "scripts", "vo.json")))
voice, act = bus(), np.zeros(N)
for vid, t0 in VO.items():
    y, sr = sf.read(os.path.join(HERE, "voices", vid + ".wav"))
    if y.ndim > 1:
        y = y.mean(1)
    y = nrm(soxr.resample(y, sr, SR)) * 0.55
    y = hp(y, 70) + lp(y, 200) * 0.3
    put(voice, S.room(y.astype(np.float32), size=0.3, mix=0.1, damp=0.6), t0)
    act[sec(t0) : sec(t0) + len(y)] = 1
duck = 1 - 0.5 * np.clip(uniform_filter1d(maximum_filter1d(act, sec(0.35)), sec(0.25)), 0, 1)

# ---------------- score ----------------
BEAT = 0.6  # quarter note at 100 bpm; 6/8 felt as two dotted beats per bar
E8 = BEAT / 2
music = bus()
AMB = ["C2", "Db2", "C2", "G1"]  # ambassel bass line


def ev(events):
    return S.render(events, master=False)


def drums(t0, t1, level=1.0, full=True):
    """6/8 kebero-like groove: frame drum on 1, conga fills, toms on the push."""
    out = []
    t = t0
    bar = 6 * E8
    k = 0
    while t < t1 - 1e-6:
        out.append(("frame_drum", None, t, 0.9 * level))
        out.append(("conga", None, t + 2 * E8, 0.55 * level))
        out.append(("conga", None, t + 3 * E8, 0.8 * level))
        out.append(("conga", None, t + 5 * E8, 0.5 * level))
        if full:
            out.append(("toms", None, t + 4 * E8, 0.7 * level))
            out.append(("gran_cassa", None, t, 0.8 * level))
            if k % 2 == 1:
                out.append(("toms", None, t + 5 * E8, 0.8 * level))
        t += bar
        k += 1
    return out


def hits(events):
    buf = bus()
    for inst, which, t, v in events:
        try:
            x = S.hit(inst, which, vel=v)
        except Exception:
            continue
        put(buf, x, t, 1.0, pan=rng.uniform(-0.25, 0.25))
    return buf


def notes(inst, seq, vel=0.7, pan=0.0):
    """seq: list of (pitch, t, dur)."""
    buf = bus()
    for p, t, d in seq:
        put(buf, S.note(inst, p, d, vel=vel), t, 1.0, pan)
    return buf


# block 1 (0-10): timpani swell and a horn call
music += notes("timpani", [("C2", 0.1 + i * 0.12, 0.2) for i in range(20)], vel=0.5)
music += notes("horn", [("C3", 2.6, 2.2), ("G3", 4.8, 1.2), ("Ab3", 6.0, 0.6), ("G3", 6.6, 2.6)], vel=0.75, pan=-0.2)
music += notes("cellos", [("C2", 0.2, 9.6)], vel=0.55)
music += hits([("gran_cassa", None, 0.05, 1.0), ("gong", None, 0.05, 0.6)])
music += hits(drums(5.0, 10.0, 0.6, full=False))

# block 2 (10-20): the empire, heavy and slow
music += hits([("gran_cassa", None, 10 + i * 1.2, 0.95) for i in range(8)])
music += notes("cellos_spic", [(AMB[(i // 4) % 4], 10 + i * E8, 0.25) for i in range(33)], vel=0.75)
music += notes("trombone", [("C2", 10.2, 3.4), ("Db2", 13.8, 2.2), ("C2", 16.2, 3.6)], vel=0.65)
music += hits(drums(10.0, 20.0, 0.55, full=False))

# block 3 (20-30): Gadaa, the lyre over soft drums
lyre = [("C4", 0), ("Db4", 0.6), ("F4", 1.2), ("G4", 1.8), ("Ab4", 2.4), ("G4", 3.0), ("F4", 3.9), ("C4", 4.8)]
music += notes("strumstick", [(p, 20.3 + t, 0.6) for p, t in lyre], vel=0.7, pan=0.25)
music += notes("strumstick", [(p, 25.5 + t, 0.6) for p, t in lyre[:6]], vel=0.6, pan=0.25)
music += notes("violas", [("C3", 20.2, 9.6)], vel=0.4)
music += notes("violins", [("G4", 24.8, 5.0)], vel=0.35)
music += hits(drums(20.0, 30.0, 0.5, full=False))

# block 4 (30-40): the cavalry, full war groove
music += hits(drums(30.0, 40.0, 1.0, full=True))
music += notes("cellos_spic", [(AMB[(i // 4) % 4], 30 + i * E8, 0.25) for i in range(33)], vel=0.85)
music += notes("horn", [("C4", 30.3, 1.2), ("Db4", 31.5, 0.6), ("C4", 32.1, 0.6), ("G3", 32.7, 2.0),
                        ("C4", 36.3, 1.2), ("F4", 37.5, 0.6), ("G4", 38.1, 1.8)], vel=0.85, pan=-0.2)
music += notes("trumpet", [("G4", 38.1, 1.8)], vel=0.6, pan=0.2)

# block 5 (40-50): the duel, the band drops out to a pulse
music += hits([("frame_drum", None, 40.0 + i * 1.2, 0.85) for i in range(8)])
music += notes("violins_trem", [("C5", 40.2, 6.0)], vel=0.4)
music += notes("cellos", [("C2", 40.1, 9.5)], vel=0.55)
music += hits([("timpani", None, 46.4, 1.0), ("crash", None, 46.45, 0.7), ("gran_cassa", None, 46.4, 1.0)])

# block 6 (50-60): the land, the theme resolves
music += notes("horn", [("C4", 50.4, 1.2), ("Db4", 51.6, 0.6), ("F4", 52.2, 1.2), ("G4", 53.4, 3.4)], vel=0.8, pan=-0.15)
music += notes("strumstick", [(p, 50.4 + t, 0.6) for p, t in lyre], vel=0.6, pan=0.25)
music += notes("violins", [("C5", 53.4, 4.6), ("G4", 53.4, 4.6)], vel=0.45)
music += notes("cellos", [("C2", 50.2, 9.0)], vel=0.6)
music += hits(drums(50.0, 56.0, 0.7, full=True))
music += hits([("gran_cassa", None, 57.0, 1.0), ("gong", None, 57.0, 0.9), ("timpani", None, 57.0, 0.9)])

music = music * 0.55 / (np.abs(music).max() + 1e-9)
music *= (duck * np.clip((DUR - 0.2 - tt) / 1.5, 0, 1))[:, None]

# ---------------- sound ----------------
fx = bus()
wind = np.cumsum(rng.standard_normal(N))
wind = nrm(lp(hp(wind - uniform_filter1d(wind, SR), 30), 600))
wind *= 0.6 + 0.4 * np.sin(2 * np.pi * 0.09 * tt) * np.sin(2 * np.pi * 0.031 * tt + 1)
fx += st(wind * 0.05 * (1 - 0.6 * span(30, 40)), 0.15)


def hooves(t0, t1, rate=7.5, g=0.35):
    t = t0
    while t < t1:
        put(fx, thump(0.5 + rng.random() * 0.5, f=60 + rng.random() * 40) * g, t, pan=rng.uniform(-0.6, 0.6))
        put(fx, bp(rng.standard_normal(sec(0.05)), 300, 2000) * np.hanning(sec(0.05)) * g * 0.3, t)
        t += 1 / rate * (0.6 + rng.random() * 0.8)


hooves(6.0, 8.2, 6, 0.25)
hooves(28.0, 30.0, 8, 0.3)
hooves(30.0, 34.0, 11, 0.4)
hooves(36.0, 36.9, 6, 0.4)
hooves(37.96, 40.0, 12, 0.45)
# musket volley at the smoke (block 4, shot 3)
for k in range(7):
    n = sec(0.35)
    crack = rng.standard_normal(n) * np.exp(-np.arange(n) / sec(0.04))
    put(fx, hp(crack, 600) * 0.6 + lp(crack, 200) * 0.8, 34.45 + k * 0.05 + rng.random() * 0.04, pan=rng.uniform(-0.7, 0.7))
# spear on hide shield (block 4 impact frame)
put(fx, crash(0.6) * 0.35, 36.96)
put(fx, thump(0.8, 70) * 0.8, 36.96)
# duel: the sword's sweep, the clash
put(fx, whoosh(0.45, 1.0) * 0.6, 44.0)
put(fx, whoosh(0.3, 1.0) * 0.5, 42.1)
put(fx, crash(1.0) * 0.5, 46.4)
put(fx, thump(1.0, 50) * 0.9, 46.4)

# whooshes on every cut inside the blocks, impacts on the block changes
cuts_file = os.path.join(HERE, "scripts", "cuts.json")
cuts = json.load(open(cuts_file)) if os.path.exists(cuts_file) else [b * 10 + c for b in range(6) for c in (2, 4, 6, 8)]
for c in cuts:
    if c % 10 < 0.3 or c % 10 > 9.7:
        continue
    put(fx, whoosh(0.22, 0.8) * 0.18, c - 0.18, pan=rng.uniform(-0.4, 0.4))
for b in (10, 20, 30, 40, 50):
    put(fx, thump(1.0, 45) * 0.7, b)
    put(fx, whoosh(0.35, 1.0) * 0.3, b - 0.35)

fx *= np.clip((DUR - 0.2 - tt) / 1.0, 0, 1)[:, None]
fx *= (0.6 + 0.4 * duck)[:, None]

mix = voice + music + fx
mix = mix[: int(DUR * SR)]
mix = np.stack([limit(mix[:, 0], 0.9), limit(mix[:, 1], 0.9)], 1)
os.makedirs(os.path.join(HERE, "assets", "audio"), exist_ok=True)
sf.write(os.path.join(HERE, "assets", "audio", "gadaa-rising-mix.wav"), mix.astype(np.float32), SR)
print("mix", mix.shape[0] / SR, "s, peak", float(np.abs(mix).max()))
