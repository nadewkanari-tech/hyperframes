"""The Guest — score, sound design and mix. Writes audio/mix.wav (48 kHz stereo, DUR s) and audio/stems/*.wav.

Run from the library root:  cd "$LIB" && .venv/bin/python <project>/tools/mix.py <project>
Everything is synthesized here (krar by waveguide with core/audio/pluck.py, the masenqo-like drone, frame drum, foley)
except the narration and three ElevenLabs effects (whoop, giggle, creak) in audio/.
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
A = os.path.join(PROJ, 'audio')
TL = json.load(open(os.path.join(PROJ, 'timeline.json')))
DUR, VO, H = TL['DUR'], TL['VO'], TL['HIT']
rng = np.random.default_rng(1913)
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
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', os.path.join(A, name), '-ac', '1', '-ar', str(SR), '-f', 'f32le', '-'],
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


def pitch_shift(x, semis):
    """resample (changes duration too — fine for a dark slowed chuckle)"""
    r = 2 ** (semis / 12); n = int(len(x) / r)
    return np.interp(np.arange(n) * r, np.arange(len(x)), x).astype(np.float32)


# ———————————————————————————— build ————————————————————————————
mus, amb, fol, vo = buf(), buf(), buf(), buf()
whoop, giggle, ecreak = load('whoop.mp3'), load('giggle.mp3'), load('creak.mp3')
CALL = whoop[int(1.3 * SR):int(3.6 * SR)].copy(); CALL *= np.minimum(1, np.arange(len(CALL)) / (.05 * SR))

# —— narration ——
for k, at in VO.items():
    sr, x = wavfile.read(os.path.join(A, 'vo', f'{k}.wav')); x = x.astype(np.float32) / (32768 if x.dtype == np.int16 else 1)
    if x.ndim == 2: x = x.mean(1)
    add(vo, x, at, 1.0)
vo_env = lp(np.abs(vo[:, 0]), 6) * 3

# —— 1. Night 0–14.6: drone on D, sparse krar in D E F A Bb ——
add(mus, masenqo('D2', 15.2, .55), -.2, db(-12), -.1)
add(mus, masenqo('A2', 9.0, .35, vib=(4.6, .18)), 5.4, db(-17), .2)
phr = [(2.4, ['D4', 'F4', 'E4']), (5.3, ['A3', 'Bb3']), (7.9, ['D4', 'A4', 'F4', 'E4']), (11.0, ['Bb3', 'A3', 'D3'])]
for at, notes in phr:
    for i, n in enumerate(notes):
        add(mus, krar(n, .55 - .05 * i), at + .42 * i + .05 * rng.random(), db(-10), -.3 + .2 * i)
add(amb, wind(15.5, 1), 0, db(-24)); add(amb, crickets(15.5), 0, db(-33), .3)
add(fol, CALL, -.6, db(-7), -.35)                                     # the call as the eyes open (.6)
add(fol, lp(CALL, 2500), H['eyesShut'] + 1.6, db(-17), .6)            # a second, farther away
for at in (2.0, 3.4, 4.9):                                            # paper grass past the lens
    add(fol, rustle(.7), at, db(-27), rng.uniform(-.6, .6))
add(fol, rustle(1.4), H['push'][0] + .2, db(-29), .2)
add(fol, crackle(1.4, 6), H['dissolve'][0] - .8, db(-28))             # J-cut into the hut

# —— 2. Hut 14.4–20.7: warm drone on G, a lullaby, dead stop on the knock ——
K0 = H['knock'][0]
add(mus, masenqo('G2', K0 - 14.0 + .05, .5, vib=(4.8, .1), bright=.8), 14.0, db(-11))
lull = ['D4', 'F4', 'A4', 'F4', 'E4', 'D4', 'A3', 'D4', 'F4', 'E4']
for i, n in enumerate(lull):
    at = 15.0 + .6 * i
    if at > K0 - .2: break
    add(mus, krar(n, .45, d=min(1.4, K0 - at)), at, db(-12), -.15 + .03 * i)
add(amb, crackle(DUR - 14.4 - 1, 10), 14.4, db(-25))
add(amb, lp(crickets(DUR - 14.4), 1800), 14.4, db(-38), .4)
mus[int(K0 * SR):int((K0 + .02) * SR)] *= np.linspace(1, 0, int(.02 * SR))[:, None]
mus[int((K0 + .02) * SR):int(29.4 * SR)] = 0                           # silence under the knocks and the door
for i, k in enumerate(H['knock']): add(fol, knock(1 - .1 * i), k, db(-6), .15)
add(fol, ecreak[int(.4 * SR):int(3.4 * SR)] * np.minimum(1, np.arange(int(3.0 * SR)) / 2000), H['door'][0], db(-9), .15)
add(amb, wind(H['step'][1] - H['door'][0] + .8, .8, 200, 1400), H['door'][0], db(-24), .2)  # the night comes in
for k, at in enumerate(np.arange(H['step'][0], H['step'][1], .5)): add(fol, step_(), at, db(-20), .1 + .05 * k)
add(fol, rustle(.5), H['bow'][0] + .2, db(-26))
add(fol, X.thump(.6, 90), H['seated'], db(-18), .2)                    # he sits
# the lamp gutters as he passes
add(fol, snuff(.5), H['gutter'][0] + .1, db(-22)); add(fol, hiss(1.2), H['gutter'][0], db(-28))

# —— 3. Guest 29.4–34.5: frame-drum pulse tightening, detuned krar ——
beats, t, gap = [], 29.5, 2.0
while t < H['hush'] - .2: beats.append(t); t += gap; gap = max(1.45, gap - .18)
for i, b in enumerate(beats): add(mus, frame_drum(.9), b, db(-9 + .6 * i))
for i, n in enumerate(['D4', 'C#4', 'A3']):
    add(mus, krar(n, .5, bend=[(.3, 0), (1.4, -.7)]), 30.8 + 1.3 * i, db(-13), .25)
add(mus, masenqo('D2', H['hush'] - 29.4 + .3, .4, vib=(3.1, .25), bend=[(0, 0), (5, -.3)]), 29.4, db(-15))
add(fol, tear(), H['bread'], db(-18), .2)
for i in range(4): add(fol, X.click(.5 + .1 * i, .4), H['bread'] + .9 + .55 * i, db(-34), .2)   # chewing
chuckle = pitch_shift(giggle[int(.7 * SR):int(2.8 * SR)], -9)
add(fol, lp(chuckle, 2200), H['laugh'][0] + .25, db(-17), .25)        # "laughed like a man" — a laugh no man makes
# silence 1: everything drops but the lamp hiss
S1, S1e = H['hush'], H['morph'][0]
for b in (mus, fol):
    b[int(S1 * SR):int((S1 + .03) * SR)] *= np.linspace(1, 0, int(.03 * SR))[:, None]
    b[int((S1 + .03) * SR):int(S1e * SR)] = 0
add(fol, hiss(S1e - S1), S1, db(-27))

# —— 4. The shadow 36.2–40.4: drone a semitone flat, swelling to "did not", boom and scrape ——
J0 = H['jaws'][0]
BOOM = VO['L10'] + TL['VODUR']['L10'] + .08          # "did not." lands dry in a sucked-out hole; the boom answers it
sw_d = J0 - S1e + .2; sw_t = np.arange(int(round(sw_d * SR))) / SR
sw_env = (np.clip(sw_t / (sw_d - .3), 0, 1) ** 2 * np.clip((sw_d - .05 - sw_t) / .2, 0, 1)).astype(np.float32)
add(mus, masenqo('C#2', sw_d, .7, vib=(5.8, .22), bright=1.3)[:len(sw_env)] * sw_env, S1e, db(-6), -.1)
add(mus, masenqo('G#2', sw_d, .5, vib=(6.4, .3), bright=1.4)[:len(sw_env)] * sw_env ** 1.5, S1e, db(-13), .25)
add(fol, rustle(1.6), S1e + .3, db(-24), .3)                           # the paper shadow slides
add(mus, sub_boom(1), BOOM, db(-6)); add(mus, string_scrape('C#3', 3.6), BOOM, db(-8), .1)
add(fol, lp(CALL, 1800)[::-1].copy(), J0 - .1 - len(CALL) / SR, db(-20), -.3)  # a call breathed in, backwards, up to the line
add(mus, masenqo('C#2', 3.2, .4, vib=(3.0, .3), bend=[(0, 0), (3.2, -1.5)]), BOOM + 1.0, db(-14))
suck = curve([(0, 1), (J0 - .2, 1), (J0 - .02, 0), (BOOM - .02, 0), (BOOM, 1)])[:, None]

# —— 5. Dark 40.8–45.5: blow, silence 2, the giggle ——
add(fol, blow(), H['blow'] - .45, db(-10)); add(fol, snuff(), H['out'] - .05, db(-14))
S2, S2e = H['out'] + .02, H['eyes'][0]
for b in (mus, fol, amb):
    s = int(S2 * SR); f = int(.12 * SR)
    b[s:s + f] *= np.linspace(1, 0, f)[:, None]; b[s + f:int(S2e * SR)] = 0
gig = buf(); add(gig, giggle, S2e - .75, db(-8), -.45)                              # the first sound after the silence: a child's giggle, not the girl's

# —— 6. Light 45.5–51: click, shimmer, wind, the creak, a thin high drone ——
R = H['relight']
add(fol, X.click(1.4, 1), R - .05, db(-14)); add(fol, shimmer(2.6), R, db(-21))
add(fol, X.ignite(.4), R, db(-24))
add(amb, wind(7.5, 1, 250, 1600), R + .2, db(-22), .35)
add(fol, ecreak[int(.4 * SR):int(7.5 * SR)], R + .6, db(-14), .4)      # the door swings on nothing
add(mus, masenqo('A4', 12.0, .3, vib=(6.0, .1), bright=1.6), R + .4, db(-25), -.2)

# —— 7. Room 50.8–63.2: room tone, one long krar note, the sting, title, ring out ——
add(amb, lp(X.brown(DUR - 50.8), 400), 50.8, db(-36))
add(mus, krar('D3', .6, t60=9.0), 51.6, db(-9), -.1)
add(mus, krar('A2', .4, t60=9.0, bend=[(1.0, 0), (5.0, -.5)]), 55.0, db(-14), .1)
add(mus, masenqo('D2', DUR - 53.0, .45, vib=(3.6, .2)), 53.0, db(-14))
RE = H['roomEyes']
rev = (CALL[::-1] * np.linspace(0, 1, len(CALL)) ** 2).astype(np.float32)
add(fol, rev, RE - len(CALL) / SR + .04, db(-9), .2)                   # sting: the call reversed into the boom
add(mus, sub_boom(1, 5.0), RE, db(-5)); add(mus, string_scrape('D3', 4.5), RE, db(-10))
add(mus, frame_drum(1, 52), H['title'], db(-8))
add(mus, krar('D4', .5, t60=8.0, harmonic=True), H['title'] + .4, db(-12), .2)

# ———————————————————————————— mix ————————————————————————————
mus = room(mus, size=.75, mix=.32, damp=.6)
fol = room(fol, size=.45, mix=.18, damp=.5)
amb = room(amb, size=.6, mix=.25, damp=.6)
vo_r = room(vo, size=.35, mix=.08, damp=.6)
duck = 1 - .55 * np.clip(vo_env / (vo_env.max() * .25 + 1e-9), 0, 1)
duck = lp(duck, 3).astype(np.float32)[:, None]
fade = curve([(0, 0), (.15, 1), (H['fade'][0], 1), (DUR, 0)])[:, None]
gate = curve([(0, 1), (S2, 1), (S2 + .25, 0), (S2e - .1, 0), (S2e + .6, 1)])[:, None]   # silence 2 is true silence, reverb tails included
gig = room(gig, size=.8, mix=.35, damp=.4)
mix = ((mus * suck * duck * db(-3) + amb * (.5 + .5 * duck) + fol) * gate + gig + vo_r * db(5)) * fade


def lufs(x):
    tmp = os.path.join(A, 'stems', '_meas.wav'); wavfile.write(tmp, SR, np.clip(x, -1, 1).astype(np.float32))
    out = subprocess.run(['ffmpeg', '-nostats', '-i', tmp, '-af', 'ebur128', '-f', 'null', '-'], capture_output=True, text=True).stderr
    os.remove(tmp); return float(out.split('Summary:')[1].split('I:')[1].split('LUFS')[0])


os.makedirs(os.path.join(A, 'stems'), exist_ok=True)
for _ in range(3):   # to -14 LUFS integrated, peaks held under -1.5 dBFS by the limiter
    mix = mix * db(-14 - lufs(mix))
    mix = np.stack([X.limit(mix[:, c], ceil=.84) for c in range(2)], 1).astype(np.float32)
print('integrated', lufs(mix), 'LUFS')
for name, b in [('music', mus), ('amb', amb), ('foley', fol), ('vo', vo_r), ('mix', mix)]:
    path = os.path.join(A, 'stems' if name != 'mix' else '', f'{name}.wav')
    wavfile.write(path, SR, np.clip(b, -1, 1).astype(np.float32))
print('wrote', os.path.join(A, 'mix.wav'), f'{DUR}s', 'peak', float(np.abs(mix).max()))
