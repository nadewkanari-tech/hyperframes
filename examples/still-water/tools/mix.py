"""Still Water — score, sound design and mix. Writes assets/music/still-water-mix.wav (48 kHz stereo, 120 s).

Run from the lemo-opuscar library root:  cd "$LIB" && .venv/bin/python <project>/tools/mix.py <project>
Synthesized here: the krar (waveguide, core/audio/pluck.py), the masenqo-like drone, frame drum, the island bell, water and foley.
From files: the narration (assets/vo/lines), two ElevenLabs effects (plunge, drowned) and five effects reused from The Fourth Cup.
The instrument and foley functions are The Guest's (examples/the-guest/tools/mix.py).
"""
import json, subprocess, sys, os
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve
from scipy.io import wavfile

sys.path.insert(0, os.getcwd())
from core.audio import sfx as X
from core.audio import pluck as P
from core.audio.sampler import room

SR = X.SR
PROJ = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else '.')
A = os.path.join(PROJ, 'assets')
DUR = 120
VO = json.load(open(os.path.join(PROJ, 'tools', 'vo_starts.json')))
rng = np.random.default_rng(1951)
N = int(DUR * SR)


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


mus, amb, fol, vo = buf(), buf(), buf(), buf()
plunge, drowned = load('plunge.mp3'), load('drowned.mp3')
creakF, heart, boomF, scareF, fireF = load('creak.mp3'), load('heart.mp3'), load('boom.mp3'), load('scare.mp3'), load('fire.mp3')

# —— narration ——
for k, at in VO.items():
    sr, x = wavfile.read(os.path.join(A, 'vo', 'lines', f'{k}.wav')); x = x.astype(np.float32) / (32768 if x.dtype == np.int16 else 1)
    if x.ndim == 2: x = x.mean(1)
    add(vo, x, at, 1.0)
vo_env = lp(np.abs(vo[:, 0]), 6) * 3
STRIKES = [6.45, 32.1, 33.85, 34.63, 36.1]

# —— 1. hook 0–12: the lake at night; a low drone on D, a few krar notes; the bell; the eyes open ——
add(mus, masenqo('D2', 12.4, .5), -.2, db(-12), -.1)
add(mus, masenqo('A2', 7.0, .3, vib=(4.6, .18)), 4.0, db(-18), .2)
for at, notes in [(1.6, ['D4', 'F4', 'E4']), (4.2, ['A3', 'Bb3']), (7.8, ['D4', 'A3'])]:
    for i, n in enumerate(notes): add(mus, krar(n, .5 - .05 * i), at + .45 * i, db(-12), -.3 + .2 * i)
add(amb, lap(26), 0, db(-22)); add(amb, wind(40, .8, 120, 700), 0, db(-28), -.2)
add(amb, frogs(26), 0, db(-36), .4)
add(mus, lp(bell(1), 2600), STRIKES[0], db(-14), -.4)                 # far off across the water
add(fol, swell(1.6, 1), 9.6 - 1.6, db(-18)); add(mus, sub_boom(.8), 9.6, db(-10))
add(mus, string_scrape('D3', 2.4), 9.65, db(-18), .1)

# —— 2. lake 12–26: dusk; warmer krar on A, the boat, the snag ——
SNAG = 21.13
add(mus, masenqo('A2', SNAG - 12 + .1, .45, vib=(4.8, .1), bright=.8), 12, db(-13))
mel = ['A3', 'C4', 'D4', 'E4', 'D4', 'C4', 'A3', 'E4', 'D4', 'C4', 'D4', 'A3', 'G3', 'A3']
for i, n in enumerate(mel):
    at = 12.4 + .62 * i
    if at > SNAG - .25: break
    add(mus, krar(n, .42, d=min(1.6, SNAG - at)), at, db(-13), -.2 + .03 * i)
for at in np.arange(12.6, SNAG, 2.35):                                   # the paddle
    add(fol, lp(bp(rng.standard_normal(int(.5 * SR)), 300, 2200) * np.sin(np.pi * np.arange(int(.5 * SR)) / (.5 * SR)) ** 2, 3000), at, db(-27), .1)
s = int(SNAG * SR); mus[s:s + int(.03 * SR)] *= np.linspace(1, 0, int(.03 * SR))[:, None]; mus[s + int(.03 * SR):int(26 * SR)] = 0
add(fol, X.thump(1, 55), SNAG, db(-8)); add(fol, creak_(1, 1.4, 70), SNAG + .05, db(-14), -.2)
add(fol, creak_(.7, 1.1, 55), SNAG + 1.4, db(-20), -.3)
add(mus, masenqo('C#2', 26 - SNAG, .4, vib=(3.4, .25), bend=[(0, 0), (4.8, -.4)]), SNAG + .3, db(-16))

# —— 3. fog 26–40: wind up, the shore goes; the bell three times, closer each time; a heart under it ——
add(mus, masenqo('D2', 14.2, .45, vib=(3.6, .2)), 26, db(-14))
add(mus, masenqo('G#2', 8.0, .3, vib=(5.8, .3), bright=1.2), 30, db(-20), .3)
add(amb, wind(14, 1, 200, 1300), 26, db(-23), .3)
for i, s0 in enumerate(STRIKES[1:]):
    add(mus, lp(bell(1, 196), 4000 + 1500 * i), s0, db(-9 + i * 1.2), .35)
    add(mus, sub_boom(.5, 2.5), s0, db(-18 + i))
add(fol, swell(1.4, 1), STRIKES[-1] - 1.4, db(-16), .3)
add(fol, heart[:int(4 * SR)] * np.linspace(0, 1, int(4 * SR)), 36.2, db(-14))

# —— 4. look 40–54: frame drum as he hauls; the look; the reflection smiles first; the water goes still ——
for i, b in enumerate(np.arange(40.0, 43.0, .62)): add(mus, frame_drum(.9, 58), b, db(-12 + i))
add(fol, bp(lap(3.2, 1), 600, 3000), 40, db(-20))                                  # the net coming up, dripping
for at in np.arange(40.2, 43.2, .23): add(fol, plink(.6), at + rng.uniform(0, .1), db(-28), rng.uniform(-.4, .4))
LOOK = 43.1
add(mus, string_scrape('A3', 2.6, .8), LOOK, db(-17), -.1)
add(mus, masenqo('A4', 6.0, .25, vib=(6.2, .12), bright=1.6), 44.0, db(-24), .2)
add(mus, masenqo('D2', 10.5, .4, vib=(3.0, .25)), 43.4, db(-15))
SMILE = 49.36
for b in (mus, amb, fol):                                                            # a breath of nothing before it smiles
    s = int((SMILE - .45) * SR); f = int(.1 * SR)
    b[s:s + f] *= np.linspace(1, 0, f)[:, None]; b[s + f:int(SMILE * SR)] = 0
add(mus, sub_boom(1, 4.5), SMILE, db(-6)); add(mus, string_scrape('C#3', 4.0), SMILE, db(-9), .1)
add(mus, masenqo('C#2', 5.0, .5, vib=(5.8, .35), bright=1.4), SMILE + .3, db(-12))

# —— 5. pull 54–64: hands; the grab; the plunge; then only the water and the empty boat ——
GRAB = 56.9
add(fol, swell(1.8, 1, 50), GRAB - 1.8, db(-14))
add(fol, X.thump(1, 80), GRAB, db(-9)); add(mus, sub_boom(1), GRAB, db(-8))
add(fol, plunge, 57.35 - .5, db(-4), -.1)
add(fol, muffle(drowned[int(.2 * SR):]) * 1.0, 57.9, db(-14))                   # a shout already under the water
add(amb, lap(6), 58, db(-24))
for k, at in enumerate([58.6, 59.9, 61.3, 62.8]): add(fol, creak_(.6, 1.0, 60 - 5 * k), at, db(-24 - 2 * k), .2)   # the empty boat rocking
add(mus, masenqo('D2', 6.5, .3, vib=(2.8, .2), bend=[(0, 0), (6, -.6)]), 58.5, db(-21))

# —— 6. door 64–80: frogs and night; wet steps; the door; the fire inside; he drips; he does not blink ——
add(amb, frogs(3.2), 64, db(-32), -.3); add(amb, wind(3.2, .6, 200, 900), 64, db(-27))
for k, at in enumerate(np.arange(64.2, 66.7, .3)):
    add(fol, step_(.7), at, db(-24), -.2 + .05 * k); add(fol, plink(.5, 900), at + .03, db(-30))
add(fol, creakF, 67.1 - .15, db(-8), .25)
for k in range(4): add(amb, fireF, 67.0 + 10 * k, db(-17))
add(amb, crackle(43, 8), 67, db(-28))
for at in np.arange(67.6, 110.0, .43): add(fol, plink(.5, rng.uniform(1300, 2100)), at + rng.uniform(0, .2), db(-31), .35)
add(mus, masenqo('C#2', 13.0, .4, vib=(3.2, .25)), 67.2, db(-15))
add(mus, masenqo('D2', 9.0, .3, vib=(5.4, .3), bright=1.3), 71.0, db(-20), .2)
add(fol, heart[:int(8 * SR)], 72.0, db(-15))
add(mus, string_scrape('D3', 3.0, .7), 75.6, db(-17), .2)                        # "he did not blink"

# —— 7. fire 80–92: a lullaby on the krar, out of tune; "too wide" ——
WIDE = 86.75
lull = ['D4', 'F4', 'A4', 'F4', 'E4', 'D4', 'A3', 'D4', 'F4']
for i, n in enumerate(lull):
    at = 80.3 + .62 * i
    add(mus, krar(n, .42, d=1.4, bend=[(.2, 0), (1.2, -.35 * (i % 3))]), at, db(-14), -.2 + .04 * i)
add(mus, masenqo('D2', WIDE - 80, .35, vib=(3.6, .2)), 80, db(-17))
for b in (mus, fol):
    s = int((WIDE - .5) * SR); f = int(.1 * SR)
    b[s:s + f] *= np.linspace(1, 0, f)[:, None]; b[s + f:int(WIDE * SR)] = 0
add(mus, sub_boom(1), WIDE + .15, db(-7)); add(mus, string_scrape('G#2', 4.0), WIDE + .15, db(-9))
add(fol, creak_(1, .9, 40), WIDE + .1, db(-16))                                   # the jaw
add(mus, masenqo('G#2', 5.0, .4, vib=(6.0, .35), bright=1.3), WIDE + .6, db(-14))

# —— 8. jar 92–110: her steps; the jar; the scream under the water; behind her he stands up; the scare; black ——
for k, at in enumerate(np.arange(92.3, 94.4, .42)): add(fol, step_(.5), at, db(-27), -.3)
add(fol, X.click(.8, .4), 94.3, db(-26))                                          # her cup on the jar
add(mus, masenqo('D2', 6.4, .3, vib=(3.0, .2)), 92, db(-18))
JAR = 98.4
add(fol, swell(1.0, .8), JAR - 1.0, db(-20))
add(amb, muffle(lap(5.4, 1)), JAR, db(-16))
add(fol, drowned, 101.3 - .65, db(-6), .05); add(fol, muffle(drowned), 101.35 - .65, db(-12), -.1)
add(mus, string_scrape('A2', 4.0), 100.6, db(-11))
add(fol, heart, 103.8, db(-12))
up_d = 108.4 - 103.8; up_t = tt(up_d); up_env = ((up_t / up_d) ** 2).astype(np.float32)
add(mus, masenqo('C#2', up_d, .7, vib=(6.0, .25), bright=1.3)[:len(up_env)] * up_env, 103.8, db(-7))
add(mus, masenqo('G2', up_d, .5, vib=(6.6, .3), bright=1.4)[:len(up_env)] * up_env ** 1.5, 103.8, db(-12), .3)
add(fol, creak_(1, 1.2, 50), 105.95, db(-12), .3)                                 # the stool, and then the floorboards of a man too tall
add(fol, creak_(.8, 1.6, 34), 106.9, db(-16), .35)
SCARE = 108.4
for b in (mus, fol, amb):
    s = int((SCARE - .5) * SR); f = int(.08 * SR)
    b[s:s + f] *= np.linspace(1, 0, f)[:, None]; b[s + f:int(SCARE * SR)] = 0
add(fol, scareF, SCARE, db(-3)); add(fol, boomF, SCARE + .05, db(-5)); add(mus, sub_boom(1, 3.0), SCARE, db(-6))
for b in (mus, fol, amb):                                                            # black: everything cut but the boom's own tail
    s = int((SCARE + 1.0) * SR); f = int(.6 * SR)
    b[s:s + f] *= np.linspace(1, 0, f)[:, None]; b[s + f:int(110 * SR)] = 0

# —— 9. end 110–120: the lake again; the bell once, far away; the rule; the eyes; the last scare ——
add(amb, lap(10), 110, db(-22)); add(amb, wind(10, .7, 120, 700), 110, db(-28))
add(mus, lp(bell(.8), 2000), 110.6, db(-17), -.4)
add(mus, masenqo('D2', 8.0, .4, vib=(3.4, .2)), 110.3, db(-15))
for i, n in enumerate(['D4', 'F4', 'E4', 'A3']): add(mus, krar(n, .4), 112.2 + .55 * i, db(-15), -.2 + .1 * i)
EYES = 117.45
add(fol, swell(1.0, 1), EYES - 1.0, db(-14))
add(mus, string_scrape('D3', 1.4, .7), EYES, db(-14))
RUSH = 118.45
for b in (mus, amb):
    s = int((RUSH - .35) * SR); f = int(.08 * SR)
    b[s:s + f] *= np.linspace(1, 0, f)[:, None]; b[s + f:int(RUSH * SR)] = 0
add(fol, scareF, RUSH + .1, db(-3)); add(fol, boomF, RUSH + .2, db(-5)); add(mus, sub_boom(1, 2.0), RUSH + .15, db(-6))

# ———————————————————————————— mix ————————————————————————————
mus = room(mus, size=.8, mix=.34, damp=.55)
fol = room(fol, size=.45, mix=.16, damp=.5)
amb = room(amb, size=.6, mix=.22, damp=.6)
vo_r = room(vo, size=.35, mix=.08, damp=.6)
duck = 1 - .5 * np.clip(vo_env / (vo_env.max() * .25 + 1e-9), 0, 1)
duck = lp(duck, 3).astype(np.float32)[:, None]
fade = curve([(0, 0), (.12, 1), (119.3, 1), (DUR, 0)])[:, None]
gate = curve([(0, 1), (SCARE + 1.0, 1), (SCARE + 1.4, 0), (109.95, 0), (110.3, 1)])[:, None]   # the black after the jar is true silence
mix = ((mus * duck * db(-2) + amb * (.5 + .5 * duck) + fol) * gate + vo_r * db(5)) * fade


def lufs(x):
    tmp = os.path.join(PROJ, 'tools', '_meas.wav'); wavfile.write(tmp, SR, np.clip(x, -1, 1).astype(np.float32))
    out = subprocess.run(['ffmpeg', '-nostats', '-i', tmp, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    os.remove(tmp); return float(out.split('Summary:')[1].split('I:')[1].split('LUFS')[0])


for _ in range(3):   # to -14 LUFS integrated, peaks held under the limiter's ceiling
    mix = mix * db(-14 - lufs(mix))
    mix = np.stack([X.limit(mix[:, c], ceil=.84) for c in range(2)], 1).astype(np.float32)
print('integrated', lufs(mix), 'LUFS')
os.makedirs(os.path.join(A, 'music'), exist_ok=True)
out = os.path.join(A, 'music', 'still-water-mix.wav')
wavfile.write(out, SR, np.clip(mix, -1, 1).astype(np.float32))
print('wrote', out, f'{DUR}s', 'peak', float(np.abs(mix).max()))
