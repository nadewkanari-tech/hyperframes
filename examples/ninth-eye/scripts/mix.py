"""The Ninth Eye: the whole soundtrack → assets/audio/ninth-eye-mix.wav (48 kHz stereo).
Score: an original motif in anchihoye (the eerie Ethiopian pentatonic: C Db F Gb Ab), on a krar-like plucked lyre,
a music box at the end, low drones. Sound: highland wind, insects, distant hyenas (whoops and laughter) that go silent,
the reed pen on parchment, the candle, the girl's breathing, wet ink, the eyes, the stings, a heartbeat, morning birds.
Narration (Kokoro, voices/*.wav) at scripts/vo.json, with a little room. All times are seconds on the film.
Run from the Lemo-Opuscar library: LIB=... $LIB/.venv/bin/python scripts/mix.py"""
import sys, os, json
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
LIB = os.environ.get("LIB", "/home/user/lemo-opuscar")
sys.path.insert(0, LIB)
import numpy as np, soundfile as sf, soxr
from scipy.ndimage import uniform_filter1d, maximum_filter1d
from core.audio.sfx import SR, bp, lp, hp, add, limit, heartbeat
from core.audio import sampler as S
from core.audio.pluck import pluck

DUR = 124.0
N = int(DUR * SR) + SR
rng = np.random.default_rng(909)
tt = np.arange(N) / SR
def nz(n): return rng.standard_normal(n)
def sec(d): return int(round(d * SR))
def bus(): return np.zeros((N, 2))
def put(b, x, t, g=1.0, pan=0.0):
    x = np.asarray(x, np.float64)
    if x.ndim == 2:
        i = sec(t); j = min(N, i + len(x))
        if i < N and j > i: b[i:j] += x[: j - i] * g
    else: add(b, x, t, g, pan)
def nrm(x): return x / (np.abs(x).max() + 1e-9)
def span(t0, t1, a=0.05, r=0.05):
    return np.clip((tt - t0) / max(a, 1e-3), 0, 1) * np.clip((t1 - tt) / max(r, 1e-3), 0, 1)
def env(n, a, r):
    x = np.ones(n); na = min(n, sec(a)); x[:na] = np.linspace(0, 1, na)
    nr = min(n, sec(r)); x[n - nr:] *= np.linspace(1, 0, nr); return x
def st(x, w=0.0): return np.stack([x * (1 - w), x * (1 + w)], 1)

VO = json.load(open(os.path.join(HERE, "scripts", "vo.json")))
voice_bus, act = bus(), np.zeros(N)
for i, t0 in VO.items():
    y, sr = sf.read(os.path.join(HERE, "voices", i + ".wav"))
    if y.ndim > 1: y = y.mean(1)
    y = soxr.resample(y, sr, SR)
    y = nrm(y) * 0.5
    y = hp(y, 70) + lp(y, 220) * 0.25       # a little chest
    w = S.room(y.astype(np.float32), size=0.28, mix=0.14, damp=0.6)
    put(voice_bus, w, t0)
    act[sec(t0): sec(t0) + len(y)] = 1
duck = 1 - 0.55 * np.clip(uniform_filter1d(maximum_filter1d(act, sec(0.4)), sec(0.3)), 0, 1)

# ---------------- ambience ----------------
amb = bus()
# wind: brown noise, gusting; outdoors loud, indoors through the wall
def wind(level):
    w = np.cumsum(nz(N)); w = hp(w - uniform_filter1d(w, SR), 30)
    w = nrm(lp(w, 500)) * 0.7 + nrm(bp(nz(N), 300, 1400)) * 0.15
    gust = 0.6 + 0.4 * np.sin(2 * np.pi * 0.07 * tt + 1) * np.sin(2 * np.pi * 0.023 * tt)
    return w * gust * level
outdoor = span(7, 20, 1.5, 0.3) + span(68, 82, 0.4, 0.3) * 1.4 + span(100, 103.6, 0.3, 0.3) * 0.5
indoor = span(20, 32, 0.3, 0.3) + span(47, 56, 0.3, 0.3) * np.where(tt > 49.8, 0.25, 1) + span(82, 92.2, 0.3, 0.05) * 0.6 + span(103.6, 108, 0.3, 0.5) * 0.4
W = wind(1.0)
amb += st(W * outdoor * 0.22, 0.1) + st(lp(W, 300) * indoor * 0.12)
# insects at night (stop with the hyenas), birds at dawn
ins = np.zeros(N)
for k in range(5):
    f = 3800 + k * 520; rate = 18 + k * 3
    ins += np.sin(2 * np.pi * f * tt) * (np.sin(2 * np.pi * rate * tt) > 0.6) * (0.5 + 0.5 * np.sin(2 * np.pi * (0.3 + k * 0.07) * tt + k))
ins = lp(ins, 6000) * (span(7, 20, 1.5, 0.3) + span(20, 32, 0.3, 0.3) * 0.3 + span(47, 49.8, 0.3, 0.05) * 0.3)
amb += st(ins * 0.012, 0.3)
for k in range(14):
    t0 = 100.3 + rng.random() * 7.4 * (1 if k < 9 else 0.4)
    n = sec(0.08 + rng.random() * 0.1); tn = np.arange(n) / SR
    f0 = 2600 + rng.random() * 1800
    ch = np.sin(2 * np.pi * (f0 * tn + (rng.random() - 0.5) * 9000 * tn * tn)) * np.sin(np.pi * tn / tn[-1]) ** 2
    for r in range(int(1 + rng.random() * 3)): put(amb, ch * (0.03 if t0 < 103.6 else 0.012), t0 + r * 0.14, pan=rng.random() * 1.4 - 0.7)

# hyenas: a rising whoop and the laugh (giggle), far off and reverberant
def whoop(d=1.1):
    n = sec(d); t = np.arange(n) / SR
    f = 280 + 700 * (t / d) ** 1.6
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = np.sin(ph) + 0.3 * np.sin(2 * ph) + 0.15 * np.sin(3 * ph)
    return bp(x, 250, 2200) * np.sin(np.pi * t / d) ** 0.7
def giggle(d=1.6, f0=520):
    n = sec(d); t = np.arange(n) / SR
    pulses = (np.sin(2 * np.pi * 7.5 * t) > 0.1).astype(float); pulses = uniform_filter1d(pulses, sec(0.012))
    f = f0 * (1 + 0.15 * np.sin(2 * np.pi * 7.5 * t) - 0.2 * t / d)
    x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.4 + np.sin(2 * np.pi * np.cumsum(f * 2) / SR) * 0.3
    return bp(x, 400, 2500) * pulses * np.sin(np.pi * t / d) ** 0.5
hy = bus()
for t0, kind, g, pan in [(9.2, "w", 0.5, -0.6), (12.6, "g", 0.4, 0.5), (14.2, "w", 0.35, 0.3), (17.0, "g", 0.5, -0.4),
                         (23.5, "g", 0.25, -0.5), (28.4, "w", 0.2, 0.6), (47.2, "g", 0.4, -0.5), (48.3, "g", 0.35, 0.4)]:
    x = whoop() if kind == "w" else giggle(1.4 + rng.random() * 0.6, 480 + rng.random() * 120)
    if 20 <= t0 < 32: x = lp(x, 900)
    put(hy, x, t0, g, pan)
# the laughter is cut off: everything stops at 49.7 (the eyes go out)
hy[sec(49.6):] *= np.exp(-np.arange(N - sec(49.6)) / (0.02 * SR))[:, None]
hyw = S.room(hy.astype(np.float32), size=0.75, mix=0.5, damp=0.6)

# ---------------- foley ----------------
fx = bus()
def scratch(d, g=1.0):
    n = sec(d); t = np.arange(n) / SR
    x = bp(nz(n), 2200, 7500) * (0.4 + 0.6 * (np.sin(2 * np.pi * 9 * t + rng.random() * 6) > 0)) * env(n, 0.01, 0.04)
    return uniform_filter1d(x, 2) * g
# pen in the scribe scene
for k in range(14): put(fx, scratch(0.25 + rng.random() * 0.3, 0.05), 20.4 + k * 0.82 + rng.random() * 0.2, pan=0.1)
# the eight eyes, each outline ~0.52 s from 32.5 + i*1.05
for i in range(8): put(fx, scratch(0.52, 0.12), 32.5 + i * 1.05, pan=-0.15 + i * 0.04); put(fx, scratch(0.12, 0.08), 32.5 + i * 1.05 + 0.75)
# the candle: soft crackle wherever it burns
crack = np.zeros(N)
for t0 in np.sort(rng.random(260) * 124):
    if (20 < t0 < 32) or (47 < t0 < 56) or (82 < t0 < 92): crack[sec(t0)] = rng.random() * 0.8 + 0.2
crack = bp(np.convolve(crack, np.exp(-np.arange(sec(0.004)) / 30), "same") * nz(N), 1500, 6000)
fx += st(crack * 0.05)
# the girl breathing (feverish), close in the scribe/hush scenes
br = np.zeros(N)
for t0 in np.arange(20.3, 56, 2.42):
    if 32 < t0 < 47: continue
    n = sec(1.0); t = np.arange(n) / SR
    br[sec(t0): sec(t0) + n] += bp(nz(n), 500, 2400) * np.sin(np.pi * t / 1.0) ** 2 * 0.5
fx += st(br * 0.035, 0.4)
# wet ink crawling (57–62), the eye peeling open (62.6), its glances
def squelch(d):
    n = sec(d); x = np.zeros(n)
    for _ in range(int(d * 26)):
        a = rng.integers(0, n - sec(0.05)); m = sec(0.02 + rng.random() * 0.03); tm = np.arange(m) / SR
        x[a:a + m] += np.sin(2 * np.pi * (300 + rng.random() * 500) * tm * (1 - tm * 8)) * np.exp(-tm / 0.01)
    return lp(x, 1800)
put(fx, squelch(5.0) * env(sec(5.0), 1.2, 0.8), 57.0, 0.12)
n = sec(1.6); t = np.arange(n) / SR
peel = lp(nz(n), 900) * (np.sin(2 * np.pi * 30 * t) > 0) * np.sin(np.pi * t / 1.6) * 0.6 + np.sin(2 * np.pi * 50 * t * (1 - t * 0.2)) * np.exp(-t / 0.7)
put(fx, peel, 62.6, 0.4)
def swish(d=0.3): n = sec(d); t = np.arange(n) / SR; return bp(nz(n), 600, 3000) * np.sin(np.pi * t / d) ** 2
for t0, p in [(64.2, -0.5), (65.0, 0.5), (65.8, 0)]: put(fx, swish(), t0, 0.08, p)
# the fog-eyes opening one by one (70–76.2): small wet clicks
for j in range(18): put(fx, squelch(0.12), 70.0 + j * 0.36, 0.25, pan=rng.random() - 0.5)
# candle guttering and dying (88.5–92.15)
n = sec(3.4); t = np.arange(n) / SR
flut = bp(nz(n), 150, 900) * (0.5 + 0.5 * np.sin(2 * np.pi * (6 + t * 4) * t)) * np.linspace(0.2, 1, n)
put(fx, flut, 88.6, 0.12)
n = sec(0.5); t = np.arange(n) / SR
put(fx, bp(nz(n), 300, 3000) * np.exp(-t / 0.12), 91.85, 0.35)
# heartbeat: under the shadow, alone in the dark
hb = heartbeat(1.0); hb = hb.mean(1) if hb.ndim > 1 else hb
t0, rate = 84.0, 1.0
while t0 < 99.0:
    g = 0.5 if t0 < 92 else 0.9 * (1 - max(0, t0 - 97) / 2)
    put(fx, hb, t0, g)
    rate = min(1.75, rate + 0.035) if t0 < 92.2 else max(1.0, rate - 0.05)
    t0 += 1 / rate

# ---------------- score ----------------
mus = bus()
ANCH = [60, 61, 65, 66, 68]                 # C Db F Gb Ab — anchihoye
def a_note(i): return ANCH[i % 5] + 12 * (i // 5)
def krar(p, vel=0.7, t60=2.2): return pluck("harp", p, None, vel=vel, bright=0.7, t60=t60, buzz=0.25)
MOTIF = [(0, 4), (0.5, 3), (1.0, 2), (1.5, 3), (2.5, 1), (3.0, 0), (4.0, -1)]
def motif(t0, oct_=0, g=1.0, inst="krar"):
    for dt, i in MOTIF:
        p = a_note(i + 5) + 12 * oct_ - 12
        x = krar(p, 0.6 + 0.2 * rng.random()) if inst == "krar" else pluck("music_box", p + 12, None, vel=0.7)
        put(mus, x, t0 + dt, g * 0.9, pan=-0.2 + 0.1 * dt)
motif(0.6, 0, 0.8)
motif(9.0, 0, 0.6); motif(14.5, 0, 0.5)
motif(22.5, 0, 0.45)
# a note as each eye is finished (32.5+i*1.05+0.95)
for i in range(8): put(mus, krar(a_note(i + 3), 0.6, 2.8), 32.5 + i * 1.05 + 0.95, 0.7, pan=-0.3 + i * 0.08)
# the end: music box, slower, in the morning light
for k, (dt, i) in enumerate(MOTIF): put(mus, pluck("music_box", a_note(i + 10), None, vel=0.6), 108.6 + dt * 1.4, 0.55)
put(mus, krar(48, 0.8, 5.0), 118.4, 0.9)
# drones: low beating sines + filtered brown noise, shaped by a tension curve
ten = np.interp(tt, [0, 2, 6.5, 7, 20, 30, 32, 41, 44, 47, 49.8, 55, 56, 62, 68, 70, 78.4, 78.8, 82, 88, 92.1, 92.2, 93, 99, 100, 108, 114, 118, 124],
                    [0.3, 0.6, 0.6, 0.2, 0.25, 0.3, 0.2, 0.3, 0.8, 0.6, 0.5, 0.8, 0.6, 1.0, 0.8, 0.6, 0.95, 0.0, 0.7, 1.0, 1.0, 0.0, 0.0, 0.0, 0.05, 0.1, 0.9, 0.6, 0.0])
dw = np.cumsum(nz(N)); dw = hp(dw - uniform_filter1d(dw, SR), 18)
drone = nrm(lp(dw, 80)) * 0.5 + np.sin(2 * np.pi * 43.65 * tt) * 0.6 + np.sin(2 * np.pi * 46.25 * tt) * 0.45 + np.sin(2 * np.pi * 87.3 * tt) * 0.25 + np.sin(2 * np.pi * 92.5 * tt) * 0.15
# a high glassy tone in the silence after the hyenas stop (tinnitus)
tin = np.sin(2 * np.pi * 3520 * tt) * span(49.9, 56, 2.5, 0.2) * 0.012 + np.sin(2 * np.pi * 3530 * tt) * span(93, 99, 1.5, 1.5) * 0.008
mus += st(drone * ten * 0.16) + st(tin)
# stings
def sting(t0, g=1.0, low=36):
    n = sec(2.6); t = np.arange(n) / SR
    x = np.zeros(n)
    for p in [low, low + 1, low + 6, low + 13, low + 18]:
        f = 440 * 2 ** ((p - 69) / 12); x += np.sin(2 * np.pi * f * t) * np.exp(-t / 1.0) * (0.6 if p == low else 0.3)
    x += lp(nz(n), 300) * np.exp(-t / 0.15) * 0.8
    put(mus, np.tanh(x * 1.5) * 0.5, t0, g)
sting(55.0, 0.6)            # red eyes in the door
sting(62.7, 0.8, 34)        # the ninth eye opens
sting(67.65, 0.7)           # the cut to the fog
sting(78.82, 1.2, 31)       # it is nearer
sting(92.25, 0.9, 33)       # the eyes on the wall
sting(114.2, 0.7, 36)       # the face is his
# creature breath near (79–82): slow, wet, huge
for t0 in [79.4, 81.0]:
    n = sec(1.3); t = np.arange(n) / SR
    put(fx, lp(nz(n), 400) * np.sin(np.pi * t / 1.3) ** 2 * (1 + 0.5 * np.sin(2 * np.pi * 23 * t)), t0, 0.35)
# rising groan as the second shadow stands up (83.2–88.2)
n = sec(5.0); t = np.arange(n) / SR
f = 40 + 30 * (t / 5) ** 2
gr = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.6 + bp(nz(n), 60, 400) * 0.4
put(mus, gr * np.sin(np.pi * t / 5.0) * 0.5, 83.2, 1.0)

# ---------------- assembly ----------------
D = duck[:, None]
mix = amb * D + hyw * 0.9 + fx + mus * D + voice_bus * 1.0
# hard silences: the blink in the fog, the candle's death into the dark (the heartbeat stays)
for a, b in [(78.48, 78.80)]:
    i, j = sec(a), sec(b); mix[i:j] = 0
mix[sec(124) - sec(1.5):] *= np.linspace(1, 0, len(mix[sec(124) - sec(1.5):]))[:, None]
mix = mix[: sec(DUR)]
mix = mix / (np.abs(mix).max() + 1e-9) * 0.9
out = os.path.join(HERE, "assets", "audio", "ninth-eye-mix.wav")
os.makedirs(os.path.dirname(out), exist_ok=True)
sf.write(out, mix.astype(np.float32), SR)
print("wrote", out, mix.shape[0] / SR, "s")
