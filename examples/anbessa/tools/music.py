"""Anbessa — the score for the test short. Writes assets/music/anbessa.wav (48 kHz stereo, DUR s).

Run from the lemo-opuscar library root:  cd "$LIB" && .venv/bin/python <project>/tools/music.py <project>
All synthesized: a slowed, half-time dark beat (808 sub, kick, clap, hats) carrying Ethiopian colour,
a bowed masenqo-like drone and a krar motif in the tizita-minor scale. Instruments from Still Water / The Guest.
"""
import json, subprocess, sys, os
import numpy as np
from scipy.signal import butter, sosfilt
from scipy.io import wavfile

sys.path.insert(0, os.getcwd())
from core.audio import sfx as X
from core.audio import pluck as P
from core.audio.sampler import room

SR = X.SR
PROJ = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else '.')
A = os.path.join(PROJ, 'assets')
DUR = 13.0
rng = np.random.default_rng(1896)
N = int(DUR * SR)
BPM = 90
B = 60 / BPM            # one beat, 0.667 s
OPEN, DROP, END = 2 * B, 8 * B, 16 * B   # eyes open 1.33 s, the drop 5.33 s, the last hit 10.67 s


def buf(): return np.zeros((N, 2), np.float32)
def tt(d): return np.arange(int(round(d * SR))) / SR
def hz(m): return 440 * 2 ** ((P.midi(m) - 69) / 12)
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def ss(a, b, x): u = np.clip((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u)
def db(v): return 10 ** (v / 20)


def load(name):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(A, 'sfx', name), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
                         capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


def add(b, x, at, g=1.0, pan=0.0):
    if x.ndim == 2:
        s = int(at * SR); x = x[max(0, -s):]; s = max(0, s); e = min(N, s + len(x))
        if e > s: b[s:e] += x[:e - s] * g
    else: X.add(b, x.astype(np.float32), at, g, pan)


def curve(keys):
    """piecewise-smooth gain curve over the whole film from [(t, gain), ...]"""
    t = np.arange(N) / SR; g = np.full(N, keys[0][1], np.float32)
    for (a, ga), (b, gb) in zip(keys, keys[1:]):
        m = (t >= a) & (t < b); g[m] = ga + (gb - ga) * ss(a, b, t[m])
    g[t >= keys[-1][0]] = keys[-1][1]
    return g


# ———————————————————————————— instruments ————————————————————————————
def masenqo(pitch, d, vel=.6, vib=(5.2, .12), bend=None, bright=1.0):
    """one-string bowed lute: band-limited saw with bow-pressure wobble, slow vibrato, rosin noise, skin-body formants"""
    t = tt(d); f0 = hz(pitch)
    cents = vib[1] * np.sin(2 * np.pi * vib[0] * t + rng.random() * 6) * np.minimum(1, t / 1.2)
    if bend is not None: cents = cents + np.interp(t, [p[0] for p in bend], [p[1] for p in bend])
    f = f0 * 2 ** ((cents + .06 * lp(rng.standard_normal(len(t)), 3)) / 12)
    ph = 2 * np.pi * np.cumsum(f) / SR
    y = sum(np.sin(k * ph) / k ** (1.15 / bright) for k in range(1, 28) if k * f0 < 9000)
    bow = 1 + .25 * lp(rng.standard_normal(len(t)), 6) * 6
    y = y * np.clip(bow, .4, 1.6)
    y = y + .22 * bp(rng.standard_normal(len(t)), 1500, 5000) * np.clip(bow, 0, 2)
    body = sum(g * bp(y, fc * .85, fc * 1.18) for fc, g in [(330, 1.0), (720, .8), (1450, .5), (2600, .3)]) + .25 * y
    env = np.minimum(1, t / .6) * np.minimum(1, (d - t) / .8)
    return (X.norm(body) * env * vel).astype(np.float32)


def krar(pitch, vel=.6, d=None, **kw):
    # a five-string lyre: brighter and buzzier than a harp, plucked near the bridge
    o = dict(t60=3.2, bright=.7, pos=.12, buzz=.18, thr=.3); o.update(kw)
    return P.pluck('koto', pitch, d, vel, **o)


def frame_drum(v=1.0, f=62):
    d = 1.4; t = tt(d)
    body = np.sin(2 * np.pi * np.cumsum(f * (1 + .5 * np.exp(-t / .03))) / SR) * np.exp(-t / .38)
    skin = bp(rng.standard_normal(len(t)), 120, 900) * np.exp(-t / .05)
    slap = bp(rng.standard_normal(len(t)), 1500, 4500) * np.exp(-t / .012) * .4
    return X.norm(body + .5 * skin + slap) * v


def sub_boom(v=1.0, d=4.0):
    t = tt(d)
    y = np.sin(2 * np.pi * np.cumsum(38 * (1 + .9 * np.exp(-t / .12))) / SR) * np.exp(-t / 1.3)
    y += lp(rng.standard_normal(len(t)), 160) * np.exp(-t / .25) * .6
    return X.norm(y) * v


def string_scrape(root, d=3.5, v=1.0):
    """scraped cluster: four bowed tones a semitone apart with heavy rosin, crescendo-decay"""
    y = sum(masenqo(P.midi(root) + k, d, .5, vib=(6.5 + k, .3), bend=[(0, 0), (d, -1.0 - .4 * k)], bright=1.6) for k in (0, 1, 2, 6))
    t = tt(d); y = y[:len(t)] + .5 * bp(rng.standard_normal(len(t)), 2000, 7000) * np.exp(-t / .5)
    return X.norm(y * np.exp(-t / 1.4)) * v


# ———————————————————————————— foley ————————————————————————————
def knock(v=1.0):
    d = .5; t = tt(d)
    y = np.sin(2 * np.pi * 140 * t) * np.exp(-t / .04) + .7 * np.sin(2 * np.pi * 310 * t) * np.exp(-t / .025)
    y += bp(rng.standard_normal(len(t)), 300, 2500) * np.exp(-t / .012) * 1.2
    return X.norm(y) * v


def crackle(d, density=9, v=1.0):
    y = np.zeros(int(round(d * SR)))
    for _ in range(int(d * density)):
        s = rng.integers(0, len(y) - 2000); L = rng.integers(60, 900)
        y[s:s + L] += rng.standard_normal(L) * np.exp(-np.arange(L) / (L / 5)) * rng.uniform(.2, 1)
    y = hp(y, 900) + .5 * lp(X.brown(d), 300) * .3
    return X.norm(y) * v


def hiss(d, v=1.0):
    t = tt(d); return X.norm(bp(rng.standard_normal(len(t)), 2500, 9000) * (1 + .3 * lp(rng.standard_normal(len(t)), 4) * 8)) * v


def wind(d, v=1.0, lo=150, hi=900):
    t = tt(d); g = np.clip(.6 + 4 * lp(rng.standard_normal(len(t)), .3), .1, 1.5)
    return X.norm(bp(X.brown(d), lo, hi) * g) * v


def crickets(d, v=1.0):
    y = np.zeros(int(round(d * SR)))
    for k, (f, rate, ph) in enumerate([(4400, 2.1, .0), (4950, 1.7, .4), (3900, 2.6, .8)]):
        t = tt(d); chirp = np.sin(2 * np.pi * f * t) * (np.sin(2 * np.pi * 38 * t) > .2)
        gate = ((t * rate + ph) % 1) < .22
        y += chirp * gate * (.6 + .4 * np.sin(2 * np.pi * .07 * t + k))
    return X.norm(lp(y, 7000)) * v


def blow(v=1.0):
    d = .9; t = tt(d); e = np.sin(np.pi * np.minimum(1, t / .7)) ** 1.5 * (t < .7)
    return X.norm(bp(rng.standard_normal(len(t)), 300, 2400) * e + .4 * lp(rng.standard_normal(len(t)), 200) * e) * v


def snuff(v=1.0):
    d = .4; t = tt(d); return X.norm(lp(rng.standard_normal(len(t)), 900) * np.exp(-t / .06)) * v


def shimmer(d=2.2, v=1.0):
    t = tt(d); y = sum(np.sin(2 * np.pi * f * t * (1 + .015 * t)) * np.exp(-t / (1 + .2 * i)) for i, f in enumerate([1870, 2490, 3120, 3740]))
    return X.norm(y * np.minimum(1, t / .5)) * v


def rustle(d=.6, v=1.0):
    t = tt(d); e = np.sin(np.pi * t / d) ** 2 * np.clip(.5 + 3 * lp(rng.standard_normal(len(t)), 25), 0, 1.5)
    return X.norm(bp(rng.standard_normal(len(t)), 1800, 7000) * e) * v


def tear(v=1.0):
    d = .5; t = tt(d); e = (np.sin(np.pi * t / d) ** 2) * (rng.random(len(t)) > .7)
    return X.norm(bp(rng.standard_normal(len(t)), 600, 3500) * e) * v


def step_(v=1.0):
    d = .35; t = tt(d)
    return X.norm(lp(rng.standard_normal(len(t)), 500) * np.exp(-t / .05) + .3 * bp(rng.standard_normal(len(t)), 1500, 4000) * np.exp(-t / .03)) * v


def creak_(v=1.0, d=.9, f=90):
    """a wooden creak: a slow stick-slip buzz through a woody band"""
    t = tt(d); rate = f * (1 + .35 * np.sin(2 * np.pi * .7 * t + rng.random() * 3))
    ph = np.cumsum(rate) / SR; y = (ph % 1 < .18).astype(float) * np.exp(-(ph % 1) * 9)
    y = bp(y, 300, 2400) * np.sin(np.pi * t / d) ** .6
    return X.norm(y) * v


# ———————————————————————————— the lake ————————————————————————————
def bell(v=1.0, f=196.0, d=7.0):
    """a church bell: inharmonic modal partials (hum, prime, tierce, quint, nominal...) each with its own decay, and a clapper strike"""
    t = tt(d)
    parts = [(.5, 1.0, 3.4), (1.0, .8, 2.6), (1.19, .55, 2.0), (1.5, .45, 1.6), (2.0, .7, 1.4), (2.51, .3, .9), (2.66, .25, .8), (3.01, .3, .7), (4.17, .15, .45)]
    y = sum(a * np.sin(2 * np.pi * f * r * t * (1 + .0008 * k) + k) * np.exp(-t / tau) * (1 + .15 * np.sin(2 * np.pi * (1.3 + .4 * k) * t))
            for k, (r, a, tau) in enumerate(parts))
    y = y + .4 * bp(rng.standard_normal(len(t)), 1200, 6000) * np.exp(-t / .02)
    return X.norm(y) * v


def lap(d, v=1.0):
    """water lapping against reeds and a hull: slow swells of low noise with small wet slaps"""
    t = tt(d); sw = np.clip(.5 + .5 * np.sin(2 * np.pi * .23 * t) + .3 * np.sin(2 * np.pi * .41 * t + 1), 0, 1.4)
    y = bp(X.brown(d), 120, 900) * sw
    for at in np.arange(.3, d - .3, .9):
        s = int((at + rng.uniform(-.3, .3)) * SR); L = int(.12 * SR)
        if s + L < len(y): y[s:s + L] += bp(rng.standard_normal(L), 400, 2400) * np.exp(-np.arange(L) / (L / 6)) * rng.uniform(.3, 1)
    return X.norm(y) * v


def plink(v=1.0, f=None):
    """one drop into still water: a rising sine bubble"""
    d = .14; t = tt(d); f = f or rng.uniform(1100, 2300)
    return X.norm(np.sin(2 * np.pi * np.cumsum(f * (1 + 2.2 * t / d)) / SR) * np.exp(-t / .03)) * v


def frogs(d, v=1.0):
    y = np.zeros(int(round(d * SR)))
    for k in range(3):
        t = tt(d); f = 520 + 130 * k
        croak = np.sin(2 * np.pi * f * t) * (np.sin(2 * np.pi * (24 + 5 * k) * t) > 0)
        gate = ((t * (.33 + .07 * k) + .3 * k) % 1) < .18
        y += bp(croak * gate, 300, 2000) * (.6 + .4 * np.sin(2 * np.pi * .05 * t + k))
    return X.norm(y) * v


def swell(d, v=1.0, f=60):
    """a reversed-cymbal-like swell of low noise and a rising sine, ending sharp"""
    t = tt(d); e = (t / d) ** 3
    y = bp(rng.standard_normal(len(t)), 300, 5000) * e + np.sin(2 * np.pi * np.cumsum(f * (1 + t / d)) / SR) * e * .6
    return X.norm(y) * v


def muffle(x): return lp(x, 380, 4)



def kick(v=1.0):
    d = .7; t = tt(d)
    y = np.sin(2 * np.pi * np.cumsum(48 * (1 + 2.5 * np.exp(-t / .035))) / SR) * np.exp(-t / .32)
    y += bp(rng.standard_normal(len(t)), 1800, 6000) * np.exp(-t / .006) * .3
    return X.norm(np.tanh(2.2 * y)) * v


def sub808(note, d, v=1.0, glide=None):
    """a long 808: sine with a little drive; optional glide [(t, semis)]"""
    t = tt(d); f0 = hz(note)
    semis = np.interp(t, [p[0] for p in glide], [p[1] for p in glide]) if glide else 0
    f = f0 * 2 ** (semis / 12)
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / (d * .7)) * np.minimum(1, t / .004)
    return X.norm(np.tanh(1.8 * y)) * v


def clap(v=1.0):
    d = .45; t = tt(d); n = rng.standard_normal(len(t))
    env = sum(np.exp(-np.clip(t - k * .011, 0, None) / .008) * (t >= k * .011) for k in range(3)) + .6 * np.exp(-t / .12)
    return X.norm(bp(n, 900, 5200) * env) * v


def hat(v=1.0, open_=False):
    d = .35 if open_ else .07; t = tt(d)
    return X.norm(hp(rng.standard_normal(len(t)), 7000) * np.exp(-t / (.09 if open_ else .015))) * v


mus, drm, fx = buf(), buf(), buf()
# — intro: a bowed drone on D and a reversed swell into the eyes opening —
add(mus, masenqo('D2', DROP + .3, .5, vib=(4.4, .2)), 0, db(-10))
add(mus, masenqo('A2', DROP - OPEN, .3, vib=(5.6, .25), bright=1.2), OPEN, db(-17), .25)
add(fx, swell(OPEN, 1, 45), 0, db(-12))
add(drm, sub_boom(1, 3.0), OPEN, db(-6)); add(fx, string_scrape('D3', 2.2, .7), OPEN, db(-16))
# the krar motif, slow, in D tizita minor (D E F A Bb)
motif = [(0, 'D5'), (1, 'A4'), (1.5, 'Bb4'), (2, 'A4'), (3, 'F4'), (3.5, 'E4'), (4, 'D4')]
for k, n in motif:
    add(mus, krar(n, .5, d=1.6), OPEN + .5 * B + k * B * .75, db(-11), -.25 + .08 * k)
# ticking hats and a riser into the drop, then half a beat of nothing
for i in range(8): add(drm, hat(.5), OPEN + 2 * B + i * B / 2, db(-26), .3)
add(fx, swell(2 * B, 1, 60), DROP - 2 * B, db(-12))
# — the drop: half-time 808 groove; the motif an octave down, driven —
bars = int((END - DROP) / (4 * B))
for bar in range(bars):
    t0 = DROP + bar * 4 * B
    add(drm, kick(1), t0, db(-4)); add(drm, kick(.8), t0 + 2.5 * B, db(-7))
    add(drm, clap(1), t0 + 2 * B, db(-8))
    for i in range(16):
        add(drm, hat(.6, open_=(i % 8 == 7)), t0 + i * B / 4, db(-22 if i % 2 else -19), .25)
    note = 'D1' if bar % 2 == 0 else 'Bb0'
    add(mus, sub808(note, 4 * B, 1, glide=[(0, 0), (3.4 * B, 0), (4 * B, -2)] if bar % 2 else None), t0, db(-5))
    for k, n in motif:
        add(mus, krar((n[:-1] + str(int(n[-1]) - 1)) if bar % 2 else n, .55, d=1.2, buzz=.35), t0 + k * B * .75, db(-12), -.2 + .07 * k)
add(mus, masenqo('D3', END - DROP, .45, vib=(6.2, .35), bright=1.5), DROP, db(-16), -.2)
add(drm, sub_boom(1, 2.0), DROP, db(-6))
# a heartbeat of nothing before the drop (half a beat), and before the last hit
for b_ in (mus, drm, fx):
    for s0 in (DROP - B / 2, END - B / 2):
        s = int(s0 * SR); f = int(.03 * SR); b_[s:s + f] *= np.linspace(1, 0, f)[:, None]; b_[s + f:int((s0 + B / 2) * SR)] = 0
    b_[int(END * SR):] = 0
# — the last hit: boom, scrape, the krar's top note left ringing under the title —
add(drm, sub_boom(1, 2.4), END, db(-4)); add(drm, kick(1), END, db(-5))
add(fx, string_scrape('D3', 1.4, .8), END, db(-12))
add(mus, krar('D5', .5, t60=6.0), END + .1, db(-12), .2)
add(mus, masenqo('D2', DUR - END, .35, vib=(3.0, .2)), END, db(-17))

mus = room(mus, size=.85, mix=.36, damp=.5)
fx = room(fx, size=.7, mix=.3, damp=.5)
drm = room(drm, size=.3, mix=.08, damp=.5)
fade = curve([(0, 0), (.4, 1), (DUR - .6, 1), (DUR, 0)])[:, None]
mix = (mus + drm + fx) * fade


def lufs(x):
    tmp = os.path.join(PROJ, 'tools', '_meas.wav'); wavfile.write(tmp, SR, np.clip(x, -1, 1).astype(np.float32))
    out = subprocess.run(['ffmpeg', '-nostats', '-i', tmp, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    os.remove(tmp); return float(out.split('Summary:')[1].split('I:')[1].split('LUFS')[0])


for _ in range(3):
    mix = mix * db(-14 - lufs(mix))
    mix = np.stack([X.limit(mix[:, c], ceil=.84) for c in range(2)], 1).astype(np.float32)
print('integrated', lufs(mix), 'LUFS')
os.makedirs(os.path.join(A, 'music'), exist_ok=True)
wavfile.write(os.path.join(A, 'music', 'anbessa.wav'), SR, np.clip(mix, -1, 1).astype(np.float32))
json.dump({'BPM': BPM, 'OPEN': OPEN, 'DROP': DROP, 'END': END, 'DUR': DUR}, open(os.path.join(PROJ, 'tools', 'beats.json'), 'w'))
print('wrote anbessa.wav')
