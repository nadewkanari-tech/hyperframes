"""Embabo: the soundtrack -> assets/audio/embabo-mix.wav (48 kHz stereo).

Score in the Ethiopian anchihoye mode (C Db F Gb A), 4/4 at 72 bpm, one block = 12 beats:
a masenqo-like viola line and krar-like plucks for the land, two answering brass calls for the
two kings, a loping kebero groove for Gobena's horsemen, a full war ostinato for the battle, a
rising charge that stops dead at the capture, and a lament that ends on an open, unresolved chord.
Sound: the clips' own sound (Seedance, when generated) under recorded effects from the Epidemic
Sound catalog placed by scripts/sfx.json (rifle volleys, cannon, hooves, clashes, battle crowd),
plus wind and soft whooshes on the cuts (scripts/cuts.json).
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
from core.audio.sfx import SR, add, hp, limit, lp, thump, whoosh  # noqa: E402

DUR = 62.0
N = int(DUR * SR) + SR
rng = np.random.default_rng(1882)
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


def load(path):
    """Any audio file -> stereo float at SR."""
    y, sr = sf.read(path, always_2d=True)
    if y.shape[1] == 1:
        y = np.repeat(y, 2, 1)
    y = y[:, :2]
    if sr != SR:
        y = np.stack([soxr.resample(y[:, c], sr, SR) for c in range(2)], 1)
    return y


# ---------------- narration ----------------
VO = json.load(open(os.path.join(HERE, "scripts", "vo.json")))
voice, act = bus(), np.zeros(N)
for vid, t0 in VO.items():
    y, sr = sf.read(os.path.join(HERE, "voices", vid + ".wav"))
    if y.ndim > 1:
        y = y.mean(1)
    y = nrm(soxr.resample(y, sr, SR)) * 0.55
    y = hp(y, 70) + lp(y, 200) * 0.3
    put(voice, S.room(y.astype(np.float32), size=0.25, mix=0.08, damp=0.6), t0)
    act[sec(t0) : sec(t0) + len(y)] = 1
speech = np.clip(uniform_filter1d(maximum_filter1d(act, sec(0.35)), sec(0.25)), 0, 1)
duck = 1 - 0.5 * speech

# ---------------- score ----------------
B = 60 / 72  # one beat
music = bus()


def notes(inst, seq, vel=0.7, pan=0.0):
    """seq: (pitch, t, dur)."""
    buf = bus()
    for p, t, d in seq:
        put(buf, S.note(inst, p, d, vel=vel), t, 1.0, pan)
    return buf


def hits(events):
    buf = bus()
    for inst, t, v in events:
        try:
            x = S.hit(inst, None, vel=v)
        except Exception:
            continue
        put(buf, x, t, 1.0, pan=rng.uniform(-0.25, 0.25))
    return buf


def kebero(t0, t1, level=1.0, full=False):
    """4/4 lope: the horse rhythm (long-short-short) on frame drum and conga."""
    out = []
    t = t0
    k = 0
    while t < t1 - 1e-6:
        out += [("frame_drum", t, 0.9 * level), ("conga", t + 0.75 * B, 0.5 * level), ("conga", t + B, 0.7 * level)]
        out += [("frame_drum", t + 2 * B, 0.7 * level), ("conga", t + 2.75 * B, 0.5 * level), ("conga", t + 3 * B, 0.75 * level)]
        if full:
            out += [("gran_cassa", t, 0.85 * level), ("toms", t + 3.5 * B, 0.7 * level)]
            if k % 2:
                out += [("toms", t + 3.25 * B, 0.6 * level), ("timpani", t + 2 * B, 0.6 * level)]
        t += 4 * B
        k += 1
    return hits(out)


# masenqo-like line in anchihoye (C Db F Gb A)
MAS = [("C4", 0, 1.5), ("Db4", 1.5, 0.5), ("F4", 2, 1), ("Gb4", 3, 1), ("F4", 4, 0.5), ("Db4", 4.5, 0.5),
       ("C4", 5, 2), ("A3", 7, 1), ("C4", 8, 3)]
KRAR = ["C4", "F4", "A4", "Gb4", "F4", "Db4"]

# block 1 (0-10): the land. Drone, masenqo, krar
music += notes("cellos", [("C2", 0.0, 10.0)], vel=0.45)
music += notes("violas", [(p, 0.8 + t * B, d * B) for p, t, d in MAS], vel=0.6, pan=-0.15)
music += notes("strumstick", [(KRAR[i % 6], 0.4 + i * B / 2, 0.45) for i in range(22)], vel=0.45, pan=0.3)
music += hits([("gong", 0.05, 0.35)])

# block 2 (10-20): two kings. Shewa's horn (left) answered by Gojjam's trombone (right)
music += notes("horn", [("C3", 10.3, 2 * B), ("F3", 10.3 + 2 * B, B), ("Gb3", 10.3 + 3 * B, 2 * B)], vel=0.75, pan=-0.45)
music += notes("trombone", [("C3", 14.6, 2 * B), ("Db3", 14.6 + 2 * B, B), ("C3", 14.6 + 3 * B, 2 * B)], vel=0.7, pan=0.45)
music += notes("cellos", [("C2", 10.0, 10.0)], vel=0.5)
music += notes("violins_trem", [("Gb4", 16.0, 4.0)], vel=0.3)
music += hits([("timpani", 10 + i * 2 * B, 0.7) for i in range(6)])

# block 3 (20-30): the general. The horse lope comes in, krar ostinato
music += kebero(20.0, 30.0, 0.65)
music += notes("strumstick", [(KRAR[i % 6], 20.0 + i * B / 2, 0.4) for i in range(24)], vel=0.55, pan=0.3)
music += notes("horn", [("C4", 22.5, 2 * B), ("A3", 22.5 + 2 * B, B), ("C4", 22.5 + 3 * B, 3 * B)], vel=0.7, pan=-0.2)
music += notes("cellos_spic", [(("C2", "C2", "Db2", "C2")[i % 4], 20 + i * B / 2, 0.25) for i in range(24)], vel=0.6)

# block 4 (30-40): Embabo. Full war ostinato, kept low so the guns speak
OST = ["C2", "Db2", "C2", "Gb1"]
music += kebero(30.0, 40.0, 0.9, full=True)
music += notes("cellos_spic", [(OST[(i // 2) % 4], 30 + i * B / 2, 0.22) for i in range(24)], vel=0.85)
music += notes("trombone", [("C2", 30.1, 4 * B), ("Gb1", 30.1 + 4 * B, 4 * B), ("C2", 30.1 + 8 * B, 4 * B)], vel=0.6)
music += notes("horn", [("C4", 33.4, B), ("Gb4", 33.4 + B, 2 * B), ("F4", 37.5, B), ("Db4", 37.5 + B, 2 * B)], vel=0.75, pan=-0.2)

# block 5 (40-50): the charge. Strings rise, the theme peaks, the gong lands with the king's fall (47.0), then silence at the capture
music += kebero(40.0, 46.7, 1.0, full=True)
rise = ["C4", "Db4", "F4", "Gb4", "A4", "C5", "Db5", "F5"]
music += notes("violins_trem", [(p, 40.0 + i * 0.7, 0.75) for i, p in enumerate(rise)], vel=0.45)
music += notes("horn", [("C4", 44.0, B), ("F4", 44.0 + B, B), ("A4", 44.0 + 2 * B, 2 * B)], vel=0.9, pan=-0.2)
music += notes("trumpet", [("C5", 44.0 + 2 * B, 2 * B)], vel=0.7, pan=0.2)
music += hits([("toms", 46.1 + i * 0.09, 0.5 + i * 0.04) for i in range(10)])
music += hits([("gran_cassa", 47.02, 1.0), ("gong", 47.02, 0.8), ("crash", 47.04, 0.6)])
music += notes("cellos", [("C2", 47.02, 2.9)], vel=0.4)

# block 6 (50-60): the cost. Masenqo lament, a lone drum like a heartbeat, an open ending
music += notes("violas", [(p, 50.4 + t * B, d * B) for p, t, d in MAS[:7]], vel=0.6, pan=-0.15)
music += notes("cellos", [("C2", 50.0, 11.6), ("Gb2", 54.0, 7.6)], vel=0.45)
music += hits([("frame_drum", 50.0 + i * 2 * B, 0.45) for i in range(5)])
music += notes("violins", [("A4", 56.0, 5.6), ("Db5", 56.0, 5.6)], vel=0.35)
music += notes("strumstick", [("A4", 56.0, 2.0), ("C5", 56.4, 2.0)], vel=0.5, pan=0.3)

music = music * 0.5 / (np.abs(music).max() + 1e-9)
music *= (duck * np.clip((DUR - 0.1 - tt) / 2.0, 0, 1))[:, None]

# ---------------- sound ----------------
fx = bus()
# the clips' own sound, if they were generated with it
for b in range(6):
    p = os.path.join(HERE, "clips", f"b{b + 1}.wav")
    if os.path.exists(p):
        y = load(p)[: sec(10.0)]
        y = y / (np.sqrt((y**2).mean()) + 1e-9) * 0.06  # level the clips against each other
        y *= np.clip(np.arange(len(y)) / sec(0.04), 0, 1)[:, None] * np.clip((len(y) - np.arange(len(y))) / sec(0.06), 0, 1)[:, None]
        put(fx, y, b * 10.0, 0.55)

# recorded effects
SFX = json.load(open(os.path.join(HERE, "scripts", "sfx.json")))
for it in SFX:
    path = os.path.join(HERE, "assets", "sfx", it["file"])
    if not os.path.exists(path):
        continue
    y = load(path)
    a = sec(it.get("from", 0.0))
    y = y[a : a + sec(it.get("len", 30.0))]
    y = y / (np.abs(y).max() + 1e-9)  # library files differ a lot in level; gains are relative to peak
    fi, fo = sec(it.get("fade_in", 0.02)), sec(it.get("fade_out", 0.3))
    env = np.ones(len(y))
    env[:fi] = np.linspace(0, 1, fi)[: len(env)]
    if fo:
        env[-fo:] *= np.linspace(1, 0, min(fo, len(env)))
    pan = it.get("pan", 0.0)
    y = y * env[:, None] * np.array([min(1, 1 - pan), min(1, 1 + pan)])
    put(fx, y, it["t"], it.get("g", 0.5))

# wind across the open country
wind = np.cumsum(rng.standard_normal(N))
wind = nrm(lp(hp(wind - uniform_filter1d(wind, SR), 30), 700))
wind *= 0.6 + 0.4 * np.sin(2 * np.pi * 0.08 * tt)
fx += np.stack([wind, np.roll(wind, 900)], 1) * 0.04

# soft whooshes on the cuts, a low thump on each block change
cuts_file = os.path.join(HERE, "scripts", "cuts.json")
cuts = json.load(open(cuts_file)) if os.path.exists(cuts_file) else []
for c in cuts:
    if c % 10 < 0.3 or c % 10 > 9.7:
        continue
    put(fx, whoosh(0.2, 0.8) * 0.12, c - 0.16, pan=rng.uniform(-0.4, 0.4))
for b in (10, 20, 30, 40, 50):
    put(fx, thump(1.0, 45) * 0.5, b)

fx *= np.clip((DUR - 0.1 - tt) / 1.5, 0, 1)[:, None]
fx *= (0.55 + 0.45 * duck)[:, None]

mix = voice + music + fx
mix = mix[: int(DUR * SR)]
mix = np.stack([limit(mix[:, 0], 0.9), limit(mix[:, 1], 0.9)], 1)
os.makedirs(os.path.join(HERE, "assets", "audio"), exist_ok=True)
sf.write(os.path.join(HERE, "assets", "audio", "embabo-mix.wav"), mix.astype(np.float32), SR)
print("mix", mix.shape[0] / SR, "s, peak", float(np.abs(mix).max()))
