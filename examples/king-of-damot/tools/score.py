"""King of Damot — score and final mix. Writes music/score.wav (the score alone) and mix.wav (score + ambience + foley + voices).

Run from the lemo-opuscar library root:  cd "$LIB" && .venv/bin/python <project>/tools/score.py <project>
All synthesized at 80 BPM (one bar = 3.0 s, the picture cuts on bar lines): a bowed masenqo-like drone, a krar
motif in D tizita (major for the kingdom, minor for the raid), kebero-style frame drums, sub booms. Signature: when
the sacred fire dies the music stops dead, and each candle that lights plays one krar note.
"""
import json, os, sys
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt, resample_poly

sys.path.insert(0, os.getcwd())
from core.audio import sfx as X
from core.audio import pluck as P
from core.audio.sampler import room

SR = X.SR
PROJ = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else '.')
DUR = 99.0; N = int(DUR * SR); TT = np.arange(N) / SR
rng = np.random.default_rng(1270)
BEAT = .75

def buf(): return np.zeros((N, 2), np.float32)
def tt(d): return np.arange(int(round(d * SR))) / SR
def hz(m): return 440 * 2 ** ((P.midi(m) - 69) / 12)
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def sst(a, b, x): u = np.clip((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u)
def add(b, x, at, g=1.0, pan=0.0):
    if x.ndim == 2:
        s = int(at * SR); e = min(N, s + len(x))
        if e > s: b[s:e] += x[:e - s] * g
    else: X.add(b, x.astype(np.float32), at, g, pan)
def curve(keys):
    k = np.array(keys, float); return np.interp(TT, k[:, 0], k[:, 1]).astype(np.float32)

# —————— instruments (from the Motalami reel) ——————
def masenqo(pitch, d, vel=.6, vib=(5.2, .12), bend=None, bright=1.0):
    t = tt(d); f0 = hz(pitch)
    cents = vib[1] * np.sin(2 * np.pi * vib[0] * t + rng.random() * 6) * np.minimum(1, t / 1.2)
    if bend is not None: cents = cents + np.interp(t, [p[0] for p in bend], [p[1] for p in bend])
    f = f0 * 2 ** ((cents + .06 * lp(rng.standard_normal(len(t)), 3)) / 12)
    ph = 2 * np.pi * np.cumsum(f) / SR
    y = sum(np.sin(k * ph) / k ** (1.15 / bright) for k in range(1, 28) if k * f0 < 9000)
    bow = np.clip(1 + 1.5 * lp(rng.standard_normal(len(t)), 6), .4, 1.6); y = y * bow
    y = y + .22 * bp(rng.standard_normal(len(t)), 1500, 5000) * np.clip(bow, 0, 2)
    body = sum(g * bp(y, fc * .85, fc * 1.18) for fc, g in [(330, 1.0), (720, .8), (1450, .5), (2600, .3)]) + .25 * y
    env = np.minimum(1, t / .6) * np.minimum(1, (d - t) / .8)
    return (X.norm(body) * env * vel).astype(np.float32)
def krar(pitch, vel=.6, d=None, **kw):
    o = dict(t60=3.2, bright=.7, pos=.12, buzz=.18, thr=.3); o.update(kw)
    return P.pluck('koto', pitch, d, vel, **o)
def frame_drum(v=1.0, f=62):
    t = tt(1.4)
    body = np.sin(2 * np.pi * np.cumsum(f * (1 + .5 * np.exp(-t / .03))) / SR) * np.exp(-t / .38)
    skin = bp(rng.standard_normal(len(t)), 120, 900) * np.exp(-t / .05)
    slap = bp(rng.standard_normal(len(t)), 1500, 4500) * np.exp(-t / .012) * .4
    return X.norm(body + .5 * skin + slap) * v
def kebero_hi(v=1.0): t = tt(.4); return X.norm(np.sin(2 * np.pi * 180 * t) * np.exp(-t / .06) + .6 * bp(rng.standard_normal(len(t)), 800, 3500) * np.exp(-t / .02)) * v
def sub_boom(v=1.0, d=4.0):
    t = tt(d); y = np.sin(2 * np.pi * np.cumsum(38 * (1 + .9 * np.exp(-t / .12))) / SR) * np.exp(-t / 1.3)
    y += lp(rng.standard_normal(len(t)), 160) * np.exp(-t / .25) * .6
    return X.norm(y) * v
def string_scrape(root, d=3.5, v=1.0):
    y = sum(masenqo(P.midi(root) + k, d, .5, vib=(6.5 + k, .3), bend=[(0, 0), (d, -1.0 - .4 * k)], bright=1.6) for k in (0, 1, 2, 6))
    t = tt(d); y = y[:len(t)] + .5 * bp(rng.standard_normal(len(t)), 2000, 7000) * np.exp(-t / .5)
    return X.norm(y * np.exp(-t / 1.4)) * v
def bell(v=1.0, f=196.0, d=7.0):
    t = tt(d); parts = [(.5, 1.0, 3.4), (1.0, .8, 2.6), (1.19, .55, 2.0), (1.5, .45, 1.6), (2.0, .7, 1.4), (2.51, .3, .9), (2.66, .25, .8), (3.01, .3, .7), (4.17, .15, .45)]
    y = sum(a * np.sin(2 * np.pi * f * r * t * (1 + .0008 * k) + k) * np.exp(-t / tau) * (1 + .15 * np.sin(2 * np.pi * (1.3 + .4 * k) * t)) for k, (r, a, tau) in enumerate(parts))
    return X.norm(y + .4 * bp(rng.standard_normal(len(t)), 1200, 6000) * np.exp(-t / .02)) * v
def swell(d, v=1.0, f=60):
    t = tt(d); e = (t / d) ** 3
    return X.norm(bp(rng.standard_normal(len(t)), 300, 5000) * e + np.sin(2 * np.pi * np.cumsum(f * (1 + t / d)) / SR) * e * .6) * v
def shimmer(d=4.0, v=1.0, notes=('D6', 'F#6', 'A6', 'D7')):
    t = tt(d); y = sum(np.sin(2 * np.pi * hz(n) * t + i) * (.6 + .4 * np.sin(2 * np.pi * (3 + i) * t)) for i, n in enumerate(notes))
    return X.norm(y * np.minimum(1, t / .3) * np.exp(-t / (d * .45))) * v

MAJ = ['D4', 'E4', 'F#4', 'A4', 'B4', 'D5', 'E5', 'F#5', 'A5', 'B5', 'D6']
MOTIF_MAJ = [(0, 'A4'), (1, 'B4'), (1.5, 'A4'), (2, 'F#4'), (3, 'E4'), (4, 'D4'), (6, 'F#4'), (6.5, 'A4'), (7, 'E4')]
MOTIF_MIN = [(0, 'A4'), (1, 'Bb4'), (1.5, 'A4'), (2, 'F4'), (3, 'E4'), (4, 'D4'), (6, 'F4'), (6.5, 'E4'), (7, 'D4')]
def motif(b, at, notes, vel=.5, pan=-.2, oct_=0):
    for bt, n in notes: add(b, krar(P.midi(n) + 12 * oct_, vel * (.8 + .2 * rng.random())), at + bt * BEAT, 1.0, pan)

mus, drm, fx = buf(), buf(), buf()
# I — the map (0–18): stately, major
for at, n, d in [(.3, 'D2', 6.4), (.3, 'A2', 6.4), (6.2, 'D2', 6.2), (6.2, 'A2', 6.2), (12.2, 'D2', 6.2), (12.2, 'A2', 6.2)]: add(mus, masenqo(n, d, .32, bright=.7), at, .55, -.3 if n[0] == 'D' else .3)
motif(mus, 3.0, MOTIF_MAJ, .5); motif(mus, 9.0, MOTIF_MAJ, .5, .2); motif(mus, 15.0, MOTIF_MAJ[:6], .55)
for bar in range(2, 6):
    a = bar * 3.0
    for bt, v in [(0, .5), (1.5, .3), (2, .4)] + ([(3, .3), (3.5, .25)] if bar >= 4 else []): add(drm, frame_drum(v * (1.3 if bar >= 4 else 1)), a + bt * BEAT, .7)
add(fx, sub_boom(.8), 12.0); add(fx, sub_boom(.7), 15.0); add(fx, swell(1.8, .5), 16.2)
add(mus, masenqo('F#4', 2.8, .35), 12.4, .5, .2); add(mus, masenqo('A4', 2.4, .35), 15.3, .5, .2)
# II — the raid (18–28.5): minor, driving
for k in range(int((28.5 - 18) / (BEAT / 2))):
    at = 18 + k * BEAT / 2; ph = k % 6
    if ph in (0, 3): add(drm, frame_drum(.9 if ph == 0 else .6, 58), at, .8)
    else: add(drm, kebero_hi(.35 + .15 * (ph == 4)), at, .6, .3 * (1 if k % 2 else -1))
for k in range(int((28.5 - 18) / BEAT)): add(mus, krar('D3' if k % 4 < 2 else 'A2', .45, t60=1.2), 18 + k * BEAT, .7, -.2)
for at, n, d in [(19.5, 'D4', 2.4), (22.3, 'F4', 1.6), (24.0, 'E4', 1.2), (25.5, 'Bb3', 2.8)]: add(mus, masenqo(n, d, .45, vib=(5.8, .2)), at, .55, .25)
add(mus, masenqo('D2', 10.5, .3, bright=.8), 18.0, .55)
for at in (18.0, 21.0, 24.0): add(fx, sub_boom(.85), at)
add(fx, string_scrape('D4', 3.2, .5), 24.4, .7)
# hush (28.5–30): one high thin note, a swell into the downbeat
add(mus, masenqo('A5', 1.6, .18, vib=(4, .05)), 28.5, .35); add(fx, swell(1.45, .6, 80), 28.55)
# the angel (30–39): bell, shimmer, a slow major line
add(fx, bell(1.0, 147, 8), 30.0, .9); add(fx, sub_boom(1.0, 5), 30.0); add(mus, shimmer(6, .5), 30.0, .5)
for i, n in enumerate(['D4', 'F#4', 'A4', 'D5', 'F#5']): add(mus, krar(n, .55), 30.0 + i * .035, .8, -.4 + i * .2)
for at, n, d in [(30.2, 'D3', 8.4), (30.2, 'A3', 8.4)]: add(mus, masenqo(n, d, .25, bright=.6), at, .45)
for at, n, d in [(31.6, 'A4', 2.2), (33.9, 'B4', 1.4), (35.3, 'A4', 1.3), (36.6, 'F#4', 2.2)]: add(mus, masenqo(n, d, .4, vib=(5, .1)), at, .5, .2)
# III — the monk (39–48): a heartbeat, the minor motif sparse
for k in range(6): add(drm, frame_drum(.55 + k * .05, 54), 39.0 + k * 1.5, .7); add(drm, frame_drum(.3, 54), 39.0 + k * 1.5 + .25, .5)
add(mus, masenqo('D2', 9.4, .3, bright=.8), 38.8, .55)
motif(mus, 40.5, MOTIF_MIN[:6], .4); motif(mus, 44.4, MOTIF_MIN, .45, .2)
for k in range(4): add(drm, kebero_hi(.3), 45.0 + k * .75, .5, .3)
# the dialogue (48–54): drone, one hit under each line
add(mus, masenqo('D2', 6.4, .28, bright=.6), 47.8, .5); add(mus, masenqo('A2', 6.4, .22, bright=.6), 47.8, .4)
add(fx, sub_boom(.75), 48.0); add(drm, frame_drum(.8, 50), 48.0, .8); add(drm, frame_drum(.6, 56), 51.4, .7)
# the captives freed (54–60.75)
add(mus, masenqo('D3', 6.8, .26, bright=.7), 54.0, .5); motif(mus, 54.6, MOTIF_MAJ[:6], .42, -.2); motif(mus, 57.6, MOTIF_MAJ, .45, .2)
add(mus, masenqo('A4', 2.6, .35), 57.8, .45, .25)
# IV — the fire dies at 60.75: everything stops
add(fx, sub_boom(1.0, 5), T_OUT := 60.75); add(fx, swell(.9, .35, 70), 59.85)
mus[int(T_OUT * SR):int(62 * SR)] *= np.linspace(1, 0, int(62 * SR) - int(T_OUT * SR))[:, None] ** 8
drm[int(T_OUT * SR):] *= 0
# candles: one krar note per flame, rising (ordering matches court.js: 20 candles from 62.0, 0.2 s apart)
for k in range(20): add(mus, krar(MAJ[min(len(MAJ) - 1, 2 + (k * 3) % 9)], .32 + .01 * k, t60=4), 62.0 + k * .2, .6, -.5 + (k % 5) * .25)
add(fx, bell(.8, 98, 9), 64.4, .7)
# dawn (66–75): the theme in full, major
add(fx, sub_boom(.7), 66.0)
for at, n, d in [(66.0, 'D3', 9.2), (66.0, 'A3', 9.2), (66.0, 'D2', 9.2)]: add(mus, masenqo(n, d, .3, bright=.7), at, .5)
for at, n, d in [(66.4, 'A4', 2.0), (68.4, 'B4', 1.2), (69.6, 'A4', 1.2), (70.8, 'F#4', 1.8), (72.6, 'E4', 1.2), (73.8, 'D4', 1.5)]: add(mus, masenqo(n, d, .45, vib=(5, .1), bright=1.1), at, .55, .2)
for k in range(int((75 - 67.5) / (BEAT / 2))): add(mus, krar(['D4', 'A4', 'F#4', 'A4', 'B4', 'A4'][k % 6], .3, t60=1.6), 67.5 + k * BEAT / 2, .55, -.3)
for bar in range(23, 25):
    for bt, v in [(0, .45), (2, .35), (3, .25)]: add(drm, frame_drum(v), bar * 3.0 + bt * BEAT, .55)
# V — after (75–87): the emperor's march
for bar in range(25, 29):
    a = bar * 3.0
    for bt, v in [(0, .8), (1, .4), (1.5, .45), (2, .6), (3, .4)]: add(drm, frame_drum(v, 60), a + bt * BEAT, .75)
    for bt in (.5, 2.5, 3.5): add(drm, kebero_hi(.3), a + bt * BEAT, .5, .3)
add(mus, masenqo('D2', 12, .3, bright=.8), 75.0, .55); add(mus, masenqo('F3', 6, .3), 75.6, .4, .3)
for at in (75.0, 78.0): add(fx, sub_boom(.7), at)
motif(mus, 81.8, MOTIF_MAJ, .45); add(mus, masenqo('A4', 3.0, .35), 82.0, .45, .2)
add(fx, swell(1.6, .4), 85.4)
# title (87–99)
add(fx, bell(.9, 147, 10), 87.0, .8); add(fx, sub_boom(.6), 87.0)
for at, n, d in [(87.0, 'D2', 11.5), (87.0, 'A2', 11.5), (87.0, 'D3', 11.5)]: add(mus, masenqo(n, d, .26, bright=.6), at, .5)
motif(mus, 88.2, MOTIF_MAJ, .48); motif(mus, 92.4, MOTIF_MAJ[:6], .42, .2)
for i, n in enumerate(['D3', 'A3', 'D4', 'F#4', 'A4', 'D5']): add(mus, krar(n, .5, t60=5), 96.0 + i * .04, .7, -.4 + i * .16)
add(mus, shimmer(3, .25), 96.0, .35)
score = room(mus * .9 + drm * .8, size=.6, mix=.22) + fx * .8
score *= curve([(0, 0), (.5, 1), (97.4, 1), (99, 0)])[:, None]
os.makedirs(os.path.join(PROJ, 'music'), exist_ok=True)
sf.write(os.path.join(PROJ, 'music', 'score.wav'), X.limit(score * .5, .95), SR)

# —————— ambience and foley ——————
amb = buf()
def crickets(d):
    t = tt(d); y = np.zeros(len(t))
    for k in range(4):
        f = 4200 + 500 * k; gate = (np.sin(2 * np.pi * (14 + 3 * k) * t) > .2) * (((t * (.6 + .1 * k) + .27 * k) % 1) < .45)
        y += np.sin(2 * np.pi * f * t) * gate * (.6 + .4 * np.sin(2 * np.pi * .07 * t + k))
    return X.norm(lp(y, 7000)) 
def wind(d, lo=150, hi=900): t = tt(d); return X.norm(bp(X.brown(d), lo, hi) * (.6 + .4 * np.sin(2 * np.pi * .09 * t) ** 2))
def crackle(d, dens=2600):
    y = np.zeros(int(d * SR)); i = rng.integers(0, len(y), int(dens * d / 10)); y[i] = rng.uniform(.1, 1, len(i)) ** 3; return X.norm(bp(y, 1500, 7000) + .3 * lp(X.brown(d), 400))
def birds(d):
    y = np.zeros(int(d * SR))
    for at in np.sort(rng.uniform(0, d - .5, int(d * 1.3))):
        L = int(rng.uniform(.06, .18) * SR); t = np.arange(L) / SR; f = rng.uniform(2600, 4800); s = int(at * SR)
        y[s:s + L] += np.sin(2 * np.pi * np.cumsum(f * (1 + .25 * np.sin(2 * np.pi * rng.uniform(15, 40) * t))) / SR) * np.sin(np.pi * t / t[-1]) * rng.uniform(.3, 1)
    return X.norm(y)
W = wind(DUR); add(amb, W * curve([(0, .0), (.6, .22), (17.5, .22), (18, .12), (39, .12), (75, .14), (75.4, .25), (86.6, .25), (87, .12), (99, .1)]), 0, 1)
add(amb, crickets(DUR) * curve([(0, 0), (17.9, 0), (18.3, .08), (28.4, .08), (29.6, .0), (31, .06), (38.8, .06), (39.3, .07), (66, .07), (72, 0), (99, 0)]), 0, 1, .2)
add(amb, birds(DUR) * curve([(0, .05), (17.8, .05), (18, 0), (67, 0), (72, .09), (75, .09), (86.8, .08), (87, .06), (99, .05)]), 0, 1, -.3)
FIRE = crackle(DUR)
add(amb, FIRE * curve([(0, 0), (21.2, 0), (22.5, .35), (28.4, .3), (29.6, .08), (31, .15), (38.8, .12), (39, .0), (39.2, .25), (60.7, .3), (61.0, 0), (99, 0)]), 0, 1, .4)
add(amb, lp(X.brown(DUR), 300) * curve([(0, 0), (39.0, 0), (39.2, .25), (60.7, .3), (61.0, 0), (99, 0)]), 0, 1, .4)
for at in (18.55, 18.85, 19.7): add(amb, X.whoosh(.5, .35), at, 1, -.6)
add(amb, X.ignite(.6), 21.3, .6, -.3)
for k in range(60):
    at = 18.4 + k * .17
    if at < 24.2: add(amb, X.step(.22 * rng.uniform(.6, 1)), at, .7, -.5 + (at - 18) / 8)
add(amb, X.thump(.6, 90), 24.4, .7, .3); add(amb, X.whoosh(.8, .6), 29.9, .8); add(amb, shimmer(5, .3, ('A6', 'D7', 'F#7')), 30.0, .35)
for k in range(30): add(amb, X.step(.18), 31.4 + k * .11, .6, -.3 - k * .02)
for k in range(17): add(amb, X.step(.16 * rng.uniform(.7, 1)), 39.0 + k * .5, .7, -.6 + k * .06)
add(amb, X.creak(.4), 55.0, .5, -.5)
for k in range(16): add(amb, X.step(.12), 55.7 + k * .18, .6, -.5)
t = tt(1.4); add(amb, X.norm(bp(rng.standard_normal(len(t)), 1500, 9000) * np.exp(-t / .35)) * .5, T_OUT, .8, .3)
for k in range(20): add(amb, X.pop(.12), 62.0 + k * .2, .5, -.5 + (k % 5) * .25)
add(amb, lp(X.brown(14), 600) * .08, 61.0, .6)
add(amb, X.whoosh(.4, .25), 87.0, .5)

# —————— voices, ducking ——————
VO = [('n1', 1.6), ('n2', 7.4), ('n3', 11.8), ('n4', 19.4), ('n5', 25.0), ('n6', 31.0), ('n7', 40.0), ('n8', 43.6), ('k1', 48.6), ('k2', 51.6), ('n9', 54.6), ('n10', 61.4), ('n11', 67.6), ('n12', 75.8), ('n13', 81.8), ('n14', 88.6)]
vox = buf(); env = np.zeros(N, np.float32)
for vid, at in VO:
    x, sr = sf.read(os.path.join(PROJ, 'voices', vid + '.wav'), dtype='float32')
    if x.ndim > 1: x = x.mean(1)
    x = resample_poly(x, SR, sr).astype(np.float32); x = hp(x, 80)
    if vid.startswith('k'): x = lp(x, 7000) * 1.0; x = x + .25 * room(np.stack([x, x], 1), size=.4, mix=1)[:len(x), 0]
    x = X.norm(x, .9) * (1.0 if vid.startswith('n') else .95)
    add(vox, x, at, 1.0, -.08 if vid == 'k1' else .08 if vid == 'k2' else 0)
    s = int(at * SR); env[s:s + len(x)] = 1
from scipy.ndimage import uniform_filter1d
env = uniform_filter1d(env, int(.25 * SR))
duck = (1 - .55 * np.clip(env, 0, 1))[:, None]
clear = curve([(0, 1), (75.6, 1), (75.8, .45), (77.6, .45), (78.0, 1), (99, 1)])[:, None]   # the date (1317) must read clearly over the march
mix = score * duck * clear + amb * (1 - .3 * np.clip(env, 0, 1))[:, None] * .9 + vox * .62
mix = X.limit(mix, .95)
sf.write(os.path.join(PROJ, 'mix.wav'), mix.astype(np.float32), SR)
print('wrote', os.path.join(PROJ, 'mix.wav'), 'peak', float(np.abs(mix).max()))
