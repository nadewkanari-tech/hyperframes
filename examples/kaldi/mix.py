"""Kaldi — mix: paper / wood / fire / goat foley (all synthesised) + narration + original score (ducked under the voice) + ambience → mix.wav
Run from the library root after events.mjs, tts.py and music/score.py: .venv/bin/python <project>/mix.py"""
import sys, os, json, numpy as np, soundfile as sf
HERE = os.path.dirname(os.path.abspath(__file__))
LIB = os.environ.get('LIB', '/home/user/lemo-opuscar'); sys.path.insert(0, os.path.join(LIB, 'core/audio'))
from sfx import SR, t_, env_exp, bp, lp, hp, norm, compress, limit, add
from scipy.signal import resample_poly
from scipy.ndimage import uniform_filter1d
T = json.load(open(os.path.join(HERE, 'music/story.json')))

E = json.load(open(os.path.join(HERE, 'events.json'))); DUR = E['dur']; N = int(DUR * SR)
rng = np.random.default_rng(17)
def nz(d): return rng.standard_normal(int(round(d * SR)))
def brown(d):
    w = np.cumsum(nz(d)); w -= np.linspace(w[0], w[-1], len(w)); return norm(hp(w, 20))
def fade(x, a=.005, r=.02):
    n = len(x); x = x.copy(); A, R = min(n, int(a * SR)), min(n, int(r * SR))
    if A: x[:A] *= np.linspace(0, 1, A)
    if R: x[n - R:] *= np.linspace(1, 0, R)
    return x
def sines(fs, d, taus, amps):
    tt = t_(d); return sum(a * np.sin(2 * np.pi * f * tt) * np.exp(-tt / tau) for f, tau, a in zip(fs, taus, amps))
def slow(d, rate, depth, seed=0):   # slowly undulating envelope
    k = max(2, int(d * rate) + 3); r = np.random.default_rng(seed).random(k)
    return 1 - depth + depth * np.interp(np.linspace(0, k - 1, int(round(d * SR))), np.arange(k), r)

# —— Paper ——
def baren(d=.36, v=1):   # baren (馬連, hand rubbing pad) circling on the back of the paper: band-passed noise + roughly 9 Hz circular modulation
    tt = t_(d); m = .55 + .45 * np.abs(np.sin(2 * np.pi * 4.6 * tt)); e = np.sin(np.pi * tt / d) ** .7
    return norm(bp(nz(d), 700, 5200) * m * e + lp(nz(d), 500) * e * .3) * v
def slip(v=1):   # paper slip dropping / peeling off
    d = .28; tt = t_(d); return norm(hp(nz(d), 1800) * np.sin(np.pi * tt / d) ** 2 * (1 - tt / d * .5)) * v
def seal(v=1):   # vermilion seal pressed on paper: dull thud + fine tack of the seal paste pulling away
    d = .35; x = sines([88, 180], d, [.07, .03], [1, .4]); x[:int(.012 * SR)] += bp(nz(.012), 200, 1500) * .9
    y = np.zeros(int(.45 * SR)); y[:len(x)] += x; k = int(.22 * SR); c = hp(nz(.08), 3000) * env_exp(.08, .02) * .15; y[k:k + len(c)] += c
    return norm(lp(y, 2500)) * v
def scroll(d, v=1):   # handscroll pan: long paper slide + small crinkles
    tt = t_(d); e = np.sin(np.pi * np.minimum(tt / d, 1)) ** 1.2
    f = np.interp(tt, [0, d], [1200, 3200]); x = np.zeros_like(tt); blk = 2400
    src = nz(d)
    for i in range(0, len(tt), blk): x[i:i + blk] = bp(src[max(0, i - 4800):i + blk], f[i] * .6, f[i] * 1.6)[-len(x[i:i + blk]):]
    cr = hp(nz(d), 4000) * (rng.random(len(tt)) > .9985) * 3
    return norm(x * e + lp(cr, 9000) * e * .4) * v
# —— Wood ——
def block(v=1):   # woodblock set down on the bench
    d = .2; x = sines([180, 410, 960], d, [.05, .03, .015], [1, .6, .3]); x[:int(.004 * SR)] += nz(.004) * .5; return norm(lp(x, 3000)) * v
def step(m='dirt', v=1):
    if m == 'wood':
        d = .18; x = sines([170, 390, 720], d, [.06, .03, .012], [1, .5, .25]); x[:int(.01 * SR)] += bp(nz(.01), 300, 2500) * .6; return norm(lp(x, 2200)) * v
    d = .11; tt = t_(d); return norm(bp(nz(d), 300, 2600) * np.exp(-tt / .03) * (1 + .5 * np.sin(2 * np.pi * 60 * tt))) * v * .7
def cup(v=1):
    d = .5; x = sines([2780, 4120, 6400, 180], d, [.25, .15, .08, .03], [.6, .4, .2, .8]); x[:int(.003 * SR)] += nz(.003) * .4; return norm(x) * v
# —— Wind and water ——
def wind(d, v=1, lo=150, hi=900, seed=1):
    return norm(bp(brown(d) + nz(d) * .02, lo, hi) * slow(d, .6, .6, seed)) * v

def lift(d=.5, v=1):   # a block lifting off the paper: a soft peel
    tt = t_(d); return norm(hp(nz(d), 2200) * np.sin(np.pi * tt / d) ** 3 * (.5 + .5 * (rng.random(len(tt)) > .7))) * v
# —— Goats ——
def gbell(v=1):   # small iron goat bell: a few clangs
    out = np.zeros(int(.9 * SR))
    for k in range(1 + int(rng.random() * 3)):
        d = .5; x = sines([1730, 2950, 4480, 6100], d, [.22, .12, .07, .04], [1, .6, .35, .2]); x[:int(.002 * SR)] += nz(.002) * .4
        o = int((k * .09 + rng.random() * .03) * SR); out[o:o + len(x)] += x * (1 - k * .25)
    return norm(out) * v
def bleat(v=1):   # a goat: buzzy pulse train with a fast wobble, through two formants
    d = .55 + rng.random() * .25; tt = t_(d); f0 = (380 + rng.random() * 80) * (1 + .06 * np.sin(2 * np.pi * 7.5 * tt)) * np.interp(tt, [0, d * .3, d], [1, 1.08, .9])
    ph = np.cumsum(f0) / SR; s = (2 * (ph % 1) - 1) * np.sin(np.pi * tt / d) ** .6
    return norm(bp(s, 600, 1200) * .8 + bp(s, 1800, 3000) * .5) * v
def hoof(v=1):
    d = .09; tt = t_(d); return norm(lp(nz(d), 900) * np.exp(-tt / .018) + sines([140], d, [.03], [.6])) * v
def crunch(v=1):
    d = .16; tt = t_(d); return norm(bp(nz(d), 1500, 7000) * np.exp(-tt / .04) * (rng.random(len(tt)) > .55)) * v
def whoosh(v=1, d=.45):
    tt = t_(d); f = np.interp(tt, [0, d], [500, 2400]); x = np.zeros_like(tt); src = nz(d)
    for i in range(0, len(tt), 2400): x[i:i + 2400] = bp(src[max(0, i - 4800):i + 2400], f[i] * .7, f[i] * 1.5)[-len(x[i:i + 2400]):]
    return norm(x * np.sin(np.pi * tt / d) ** 2) * v
def thump(v=1):
    d = .3; return norm(sines([70, 120], d, [.12, .05], [1, .5]) + lp(nz(d), 400) * env_exp(d, .03) * .6) * v
def creak(v=1):   # the basket's straw
    d = .4; tt = t_(d); f = 180 + 40 * np.sin(2 * np.pi * 3 * tt); ph = np.cumsum(f) / SR
    return norm(bp((ph % 1 < .08).astype(float), 800, 4000) * np.sin(np.pi * tt / d)) * v
def stone(v=1):   # the stone bell (dawel) struck with a stone
    d = 2.0; x = sines([612, 1418, 2305, 3390], d, [.7, .45, .25, .12], [1, .7, .4, .2]); x[:int(.006 * SR)] += bp(nz(.006), 800, 6000) * .8
    return norm(x) * v
# —— Fire ——
def crackle_bed(d, density=30, v=1):
    out = np.zeros(int(round(d * SR)))
    for i in rng.integers(0, len(out) - 900, int(d * density)):
        c = bp(nz(.012), 1500, 8000) * env_exp(.012, .002) * (rng.random() * 1.5); out[i:i + len(c)] += c
    return norm(lp(brown(d), 300) * .5 + out) * v
def pop(v=1):   # a bean cracking in the fire (the "first crack")
    d = .05; x = bp(nz(d), 900, 6000) * env_exp(d, .006); x[:int(.002 * SR)] += nz(.002); return norm(x) * v
def sizzle(v=1):
    d = 1.4; tt = t_(d); return norm(hp(nz(d), 3000) * np.exp(-tt / .45) + crackle_bed(d, 60) * .6) * v
def airy(d, v=1):   # smoke rising: a slow soft breath
    tt = t_(d); return norm(bp(brown(d) + nz(d) * .05, 300, 1400) * np.sin(np.pi * tt / d) ** 1.5) * v
# —— Night ——
def pour(d, v=1):
    tt = t_(d); bub = bp(nz(d), 500, 2500) * (.5 + .5 * np.sin(2 * np.pi * (9 + 3 * np.sin(2 * np.pi * .7 * tt)) * tt))
    return norm(bub * np.sin(np.pi * tt / d) ** .5 + bp(nz(d), 2000, 6000) * .2) * v
def cup(v=1):   # a small clay cup set down on wood
    d = .3; x = sines([980, 2140, 3300, 160], d, [.06, .04, .02, .03], [.6, .4, .2, .8]); x[:int(.003 * SR)] += nz(.003) * .4; return norm(x) * v
def chant(d):   # monks' prayer, very far: a low hummed drone on D with a slow vowel
    tt = t_(d); f = 73.4 * (1 + .004 * np.sin(2 * np.pi * .3 * tt)); ph = np.cumsum(f) / SR
    s = sum(np.sin(2 * np.pi * k * ph) / k for k in range(1, 12)); vow = .5 + .5 * np.sin(2 * np.pi * .18 * tt)
    return norm(bp(s, 200, 700) * (.6 + .4 * vow) + bp(s, 700, 1200) * vow * .5) * slow(d, .25, .5, 5)
def insects(d, f=4300, rate=18, seed=3):
    tt = t_(d); m = (np.sin(2 * np.pi * rate * tt) > .3) * (np.sin(2 * np.pi * .4 * tt + seed) > -.2)
    return norm(np.sin(2 * np.pi * f * tt) * uniform_filter1d(m.astype(float), 200) + bp(nz(d), f * .9, f * 1.1) * .2)
def birds(d):
    out = np.zeros(int(round(d * SR)))
    for t0 in np.arange(.5, d - 1, 2.3 + rng.random()):
        for i in range(5):
            dd = .07; tt = t_(dd); fr = np.interp(tt, [0, dd], [2600 + 600 * rng.random(), 3600]); s = np.sin(2 * np.pi * np.cumsum(fr) / SR) * np.sin(np.pi * tt / dd)
            k = int((t0 + i * .11) * SR); out[k:k + len(s)] += s * .6
    return norm(out)
def amb(w, d):
    if w == 'highland': return wind(d, .45, 120, 700, 3) + birds(d) * .08
    if w == 'evening': return wind(d, .3, 120, 600, 4) + insects(d, 4300, 18, 1) * .05 + insects(d, 5200, 23, 2) * .03
    if w == 'wind': return wind(d, .5, 300, 1500, 9) + wind(d, .3, 90, 300, 10)
    if w == 'fire': return crackle_bed(d, 22) * .7 + wind(d, .15, 100, 400, 11)
    if w == 'night': return insects(d, 4700, 14, 4) * .08 + chant(d) * .35 + crackle_bed(d, 6) * .2
    return np.zeros(int(round(d * SR)))

fx, ab, vo = np.zeros((N, 2)), np.zeros((N, 2)), np.zeros((N, 2))
VOICE = {}
for e in E['ev']:
    t, ty, v = e['t'], e['type'], e.get('v', 1)
    if ty == 'vo':
        y, sr = sf.read(os.path.join(HERE, 'voices', e['id'] + '.wav'))
        if y.ndim > 1: y = y.mean(1)
        y = resample_poly(y, SR, sr); VOICE[e['id']] = (t, len(y) / SR); add(vo, y, t, 1.0, 0)
    elif ty == 'baren': add(fx, baren(e['d'], v), t, .3, .1)
    elif ty == 'block': add(fx, block(v), t, .28, -.1)
    elif ty == 'lift': add(fx, lift(e['d'], v), t, .2, .1)
    elif ty == 'slip': add(fx, slip(v), t, .16, .2)
    elif ty == 'seal': add(fx, seal(v), t, .5, 0)
    elif ty == 'scroll': add(fx, scroll(e['d'], v), t, .2, 0)
    elif ty == 'bell': add(fx, gbell(v), t, .05, (rng.random() - .5) * .8)
    elif ty == 'bleat': add(fx, bleat(v), t, .07, (rng.random() - .5) * .8)
    elif ty == 'hoof': add(fx, hoof(v), t, .1, (rng.random() - .5) * .7)
    elif ty == 'crunch': add(fx, crunch(v), t, .12, 0)
    elif ty == 'whoosh': add(fx, whoosh(v), t, .2, 0)
    elif ty == 'thump': add(fx, thump(v), t, .35, 0)
    elif ty == 'step': add(fx, step('dirt', v), t, .14, .1)
    elif ty == 'creak': add(fx, creak(), t, .05, -.2)
    elif ty == 'stone': add(fx, stone(v), t, .12, -.3)
    elif ty == 'sizzle': add(fx, sizzle(v), t, .35, 0)
    elif ty == 'crackle': add(fx, crackle_bed(1.5, 40, v), t, .3, 0)
    elif ty == 'pop': add(fx, pop(v), t, .1, (rng.random() - .5) * .4)
    elif ty == 'rise': add(ab, airy(e['d'], .9), t, .25, 0)
    elif ty == 'pour': add(fx, pour(e['d'], .8), t, .12, .15)
    elif ty == 'cup': add(fx, cup(v), t, .12, -.1)
    elif ty == 'amb': a = fade(amb(e['w'], e['d']), .4, .4); add(ab, a, t, .2, 0)

vm = compress(vo[:, 0] * 1.414, .2, 3, .004, .1); vo = np.stack([vm, vm], 1) / 1.414
room = np.zeros_like(vo); dl = int(.023 * SR); room[dl:] = vo[:-dl] * .12; vo = vo + lp(room, 3000)
mu, _ = sf.read(os.path.join(HERE, 'music/score.wav'))
if mu.ndim == 1: mu = np.stack([mu, mu], 1)
mu = np.pad(mu[:N], ((0, max(0, N - len(mu[:N]))), (0, 0)))
duck = np.ones(N)
for id_, (t0, d) in VOICE.items():
    a, b = int((t0 - .25) * SR), int((t0 + d + .3) * SR); duck[a:b] = np.minimum(duck[a:b], .3 if id_ == 'k10' else .4)
duck = uniform_filter1d(duck, int(.25 * SR))
mu *= duck[:, None]; ab *= np.sqrt(duck)[:, None]
MIX = mu * 1.0 + vo * 1.3 + fx * 1.0 + ab * 1.0
# ma: 60 ms out, then nothing at all until the first crackle
MA0, MA1 = T['ma']; a, b, c = int(MA0 * SR), int((MA0 + .06) * SR), int(MA1 * SR)
MIX[a:b] *= np.linspace(1, 0, b - a)[:, None]; MIX[b:c] = 0
k = int((DUR - 1.2) * SR); MIX[k:] *= np.linspace(1, 0, N - k)[:, None]
MIX = limit(MIX, .92)
sf.write(os.path.join(HERE, 'mix.wav'), MIX.astype(np.float32), SR)
def db(x): return 20 * np.log10(np.sqrt(np.mean(x ** 2)) + 1e-9)
for name, (a, b) in {'pasture': (0, 9.3), 'dance': (9.3, 27), 'climb': (27, 35.8), 'fire': (35.8, 40.4), 'ma': (40.47, 42.2), 'smoke': (42.2, 48), 'night': (48, 56.2), 'seal': (56.2, DUR)}.items():
    s = slice(int(a * SR), int(b * SR)); print(f'{name:8s} mix {db(MIX[s]):6.1f}  vo {db(vo[s] * 1.3):6.1f}  mu {db(mu[s]):6.1f}  fx {db(fx[s]):6.1f}  amb {db(ab[s]):6.1f}')
print('peak', np.abs(MIX).max())
for id_, (t0, d) in VOICE.items():
    s = slice(int(t0 * SR), int((t0 + d) * SR)); print(id_, f'vo {db(vo[s] * 1.3):6.1f}  bed {db((mu + fx + ab)[s]):6.1f}')
