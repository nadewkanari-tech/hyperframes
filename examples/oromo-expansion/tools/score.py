"""The Oromo Expansion — score, foley, narration and final mix → music/score.wav (score alone) and mix.wav.

Run from the lemo-opuscar library root:  cd "$LIB" && .venv/bin/python <project>/tools/score.py <project>
Cue times come from tools/cues.json (tools/cues.mjs reads them from story.js), so narration, hits, shots and
footfalls land on their frames. Music in an Ethiopian manner, synthesized: a bowed masenqo-like line and a plucked
krar over drones in the tizita minor mode (D E F A Bb), kebero hand drums for the march and the fight, a deep
negarit-like drum in the imperial camp; the end lifts to the bati major mode (D E F# A B).
"""
import json, os, sys
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt

sys.path.insert(0, os.getcwd())
from core.audio import sfx as X
from core.audio import pluck as P
from core.audio.sampler import room

SR = X.SR
PROJ = os.path.abspath(sys.argv[1] if len(sys.argv) > 1 else '.')
CU = json.load(open(os.path.join(PROJ, 'tools', 'cues.json')))
DUR = CU['dur']; N = int(DUR * SR); TT = np.arange(N) / SR
rng = np.random.default_rng(1593)

def buf(): return np.zeros((N, 2), np.float32)
def tt(d): return np.arange(int(round(d * SR))) / SR
def hz(m): return 440 * 2 ** ((P.midi(m) - 69) / 12)
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def add(b, x, at, g=1.0, pan=0.0):
    if at >= DUR: return
    if at < 0: x = x[int(-at * SR):]; at = 0
    x = np.asarray(x, np.float32)
    room_left = N - int(at * SR)
    X.add(b, x[:max(0, room_left)], at, g, pan)
def curve(keys):
    k = np.array(keys, float); return np.interp(TT, k[:, 0], k[:, 1]).astype(np.float32)
def pan_of(who): return -.35 if who == 'A' else .35

# —————— instruments ——————
def masenqo(pitch, d, vel=.6, vib=(5.2, .12), bright=1.0, bend=None):
    t = tt(d); f0 = hz(pitch)
    cents = vib[1] * np.sin(2 * np.pi * vib[0] * t + rng.random() * 6) * np.minimum(1, t / 1.0)
    if bend is not None: cents = cents + np.interp(t, [p[0] for p in bend], [p[1] for p in bend])
    f = f0 * 2 ** (cents / 12); ph = 2 * np.pi * np.cumsum(f) / SR
    y = sum(np.sin(k * ph) / k ** (1.15 / bright) for k in range(1, 26) if k * f0 < 9000)
    bow = np.clip(1 + 1.5 * lp(rng.standard_normal(len(t)), 6), .4, 1.6); y = y * bow
    y = y + .2 * bp(rng.standard_normal(len(t)), 1500, 5000) * np.clip(bow, 0, 2)
    body = sum(g * bp(y, fc * .85, fc * 1.18) for fc, g in [(330, 1.0), (720, .8), (1450, .5), (2600, .3)]) + .25 * y
    return (X.norm(body) * np.minimum(1, t / .4) * np.minimum(1, (d - t) / .5) * vel).astype(np.float32)
def krar(pitch, vel=.6, **kw):
    o = dict(t60=2.6, bright=.75, pos=.12, buzz=.18, thr=.3); o.update(kw)
    return P.pluck('koto', pitch, None, vel, **o)
def drum(v=1.0, f=62, dec=.34):
    t = tt(1.2)
    body = np.sin(2 * np.pi * np.cumsum(f * (1 + .6 * np.exp(-t / .025))) / SR) * np.exp(-t / dec)
    skin = bp(rng.standard_normal(len(t)), 120, 900) * np.exp(-t / .045)
    slap = bp(rng.standard_normal(len(t)), 1500, 4500) * np.exp(-t / .01) * .45
    return X.norm(body + .5 * skin + slap) * v
def kebero_hi(v=1.0): t = tt(.35); return X.norm(np.sin(2 * np.pi * 190 * t) * np.exp(-t / .05) + .7 * bp(rng.standard_normal(len(t)), 900, 4000) * np.exp(-t / .018)) * v
def sub_boom(v=1.0, d=3.0):
    t = tt(d); y = np.sin(2 * np.pi * np.cumsum(36 * (1 + .9 * np.exp(-t / .1))) / SR) * np.exp(-t / 1.1)
    return X.norm(y + lp(rng.standard_normal(len(t)), 160) * np.exp(-t / .2) * .6) * v
def swell(d, v=1.0, f=60):
    t = tt(d); e = (t / d) ** 3
    return X.norm(bp(rng.standard_normal(len(t)), 300, 5000) * e + np.sin(2 * np.pi * np.cumsum(f * (1 + t / d)) / SR) * e * .6) * v
def bell(v=1.0, f=147.0, d=6.0):
    t = tt(d); parts = [(.5, 1.0, 3.0), (1.0, .8, 2.4), (1.19, .55, 1.8), (1.5, .45, 1.4), (2.0, .7, 1.2), (2.51, .3, .8), (3.01, .3, .6)]
    return X.norm(sum(a * np.sin(2 * np.pi * f * r * t + k) * np.exp(-t / tau) for k, (r, a, tau) in enumerate(parts))) * v

# —————— foley ——————
def clang(v=1.0, f=1.0, ring=1.0):
    """Iron on iron: inharmonic partials, a hard noise transient, a short metallic buzz"""
    d = 1.6 * ring; t = tt(d)
    parts = [(523, 1.0, .5), (1347, .8, .35), (2213, .6, .28), (3190, .45, .2), (4410, .35, .14), (887, .5, .42), (5870, .2, .08)]
    y = sum(a * np.sin(2 * np.pi * fr * f * t * (1 + .002 * k) + k) * np.exp(-t / (tau * ring)) for k, (fr, a, tau) in enumerate(parts))
    tr = hp(rng.standard_normal(len(t)), 2500) * np.exp(-t / .006) * 1.4
    body = np.sin(2 * np.pi * 140 * t) * np.exp(-t / .05) * .6
    return X.norm(y + tr + body) * v
def thud(v=1.0):
    """Blade into a hide shield: a dull low knock and leathery noise"""
    d = .5; t = tt(d)
    y = np.sin(2 * np.pi * 95 * t * (1 - .4 * t)) * np.exp(-t / .07) + bp(rng.standard_normal(len(t)), 250, 1800) * np.exp(-t / .03) * .8
    y += hp(rng.standard_normal(len(t)), 3000) * np.exp(-t / .004) * .5
    return X.norm(y) * v
def scrape(v=1.0, d=.28):
    t = tt(d); n = rng.standard_normal(len(t)); f = 1800 + 3000 * t / d
    y = np.zeros(len(t))
    for i in range(0, len(t), 240): y[i:i + 240] = bp(n[max(0, i - 1200):i + 240], f[i] * .8, f[i] * 1.25)[-len(y[i:i + 240]):]
    return X.norm(y * np.sin(np.pi * t / d) + .3 * clang(1, 1.6, .25)[:len(t)]) * v
def dirt(v=1.0):
    d = .7; t = tt(d)
    y = lp(X.brown(d), 900) * np.exp(-t / .12) + np.sin(2 * np.pi * 60 * t) * np.exp(-t / .1) * .8
    grit = np.zeros(len(t)); idx = rng.integers(int(.03 * SR), int(.5 * SR), 70); grit[idx] = rng.uniform(.2, 1, 70)
    return X.norm(y + bp(grit, 2000, 7000) * 1.5) * v
def knock(v=1.0, f=1.0):
    t = tt(.2); return X.norm(np.sin(2 * np.pi * 230 * f * t) * np.exp(-t / .03) + bp(rng.standard_normal(len(t)), 600, 2500) * np.exp(-t / .012)) * v
def ting(v=1.0):
    t = tt(2.0); y = sum(a * np.sin(2 * np.pi * fr * t) * np.exp(-t / tau) for fr, a, tau in [(2637, 1, .7), (4186, .5, .4), (6272, .3, .2), (3520, .3, .5)])
    return X.norm(y + hp(rng.standard_normal(len(t)), 4000) * np.exp(-t / .003)) * v
def whoosh(d=.28, v=1.0, slow=False):
    if slow:   # slowed down: longer, lower, wider
        y = X.whoosh(d * 4, 1.0); y = lp(y, 900) + .4 * lp(X.brown(d * 4), 300) * np.sin(np.pi * tt(d * 4) / (d * 4)) ** 2
        return X.norm(y) * v
    return X.whoosh(d, v)

def negarit(v=1.0):
    """the great kettle drum of the imperial camp: a slow, deep, booming stroke"""
    t = tt(2.4); y = np.sin(2 * np.pi * np.cumsum(48 * (1 + .5 * np.exp(-t / .05))) / SR) * np.exp(-t / .9)
    return X.norm(y + .4 * lp(rng.standard_normal(len(t)), 300) * np.exp(-t / .08)) * v
def gunshot(v=1.0):
    t = tt(1.6); crack = hp(rng.standard_normal(len(t)), 1200) * np.exp(-t / .012)
    boom = lp(rng.standard_normal(len(t)), 500) * np.exp(-t / .18) + np.sin(2 * np.pi * 70 * t) * np.exp(-t / .12)
    tail = lp(rng.standard_normal(len(t)), 1800) * np.exp(-t / .5) * .25
    return X.norm(crack * 1.2 + boom + tail) * v
def shout(d=1.6, v=1.0, n=10, f0=180):
    """a crowd of voices: band-passed noise vowels with a little pitch glide"""
    t = tt(d); y = np.zeros(len(t))
    for i in range(n):
        f = f0 * (0.8 + .5 * rng.random()); ph = 2 * np.pi * np.cumsum(f * (1 + .12 * np.sin(np.pi * t / d) + .02 * np.sin(2 * np.pi * 5 * t + i))) / SR
        src = sum(np.sin(k * ph) / k for k in range(1, 14))
        vow = bp(src, 500 + 300 * rng.random(), 1400 + 600 * rng.random())
        env = np.clip(np.minimum(t / (.08 + .1 * rng.random()), 1) * np.minimum((d - t) / .5, 1), 0, 1)
        y += np.roll(vow * env, int(rng.random() * .12 * SR))
    y += .5 * bp(rng.standard_normal(len(t)), 400, 3000) * np.minimum(t / .1, 1) * np.minimum((d - t) / .5, 1)
    return X.norm(y) * v

TIZ = ['D3', 'E3', 'F3', 'A3', 'Bb3', 'D4', 'E4', 'F4', 'A4', 'Bb4', 'D5']
BATI = ['D3', 'E3', 'F#3', 'A3', 'B3', 'D4', 'E4', 'F#4', 'A4', 'B4', 'D5']
mus, drm, fx, amb, fol = buf(), buf(), buf(), buf(), buf()
S = {s['id']: (s['a'], s['b']) for s in CU['shots']}
BEAT = .4  # 150 BPM
def kebero(a, b, v=1.0, half=True):
    k = 0; at = a
    while at < b - .02:
        ph = k % 8
        if ph in (0, 3, 6): add(drm, drum((.95 if ph == 0 else .7) * v, 58), at, .85, -.1)
        elif half: add(drm, kebero_hi((.42 + .15 * (ph in (2, 5))) * v), at, .55, .3 if k % 2 else -.3)
        k += 1; at = a + k * BEAT / 2
def phrase(notes, a, step, vel=.5, inst='krar', g=.6, pan=-.2, **kw):
    for i, n in enumerate(notes):
        if n is None: continue
        if inst == 'krar': add(mus, krar(n, vel, **kw), a + i * step, g, pan)

# —— 0–19.6 the map: title boom, drone, masenqo theme; a hand-drum march as the Oromo move ——
add(fx, sub_boom(.5), .3)
add(fx, bell(.5, 147, 5), .35, .4)
add(mus, masenqo('D2', 19.8, .3, bright=.7), 0.0, .55, -.15); add(mus, masenqo('A2', 19.8, .22, bright=.7), 0.0, .45, .15)
for at, n, d in [(1.0, 'A4', 1.6), (2.6, 'Bb4', .8), (3.4, 'A4', 1.0), (4.4, 'F4', 1.4), (5.8, 'E4', .8), (6.6, 'D4', 2.4),
                 (9.6, 'D4', .9), (10.5, 'F4', .9), (11.4, 'A4', 1.8), (13.4, 'Bb4', .8), (14.2, 'A4', 1.0), (15.2, 'F4', 1.0), (16.2, 'E4', .8), (17.0, 'D4', 2.4)]:
    add(mus, masenqo(n, d, .42, vib=(5.5, .2)), at, .42, .2)
for i in range(12): add(mus, krar(['D3', 'A3', 'F3', 'A3'][i % 4], .38, t60=1.8), 1.0 + i * .8, .45, -.3)
kebero(9.6, 19.4, .55, half=False)
for i in range(int((19.4 - 12.0) / BEAT)): add(drm, kebero_hi(.25), 12.0 + i * BEAT + BEAT / 2, .35, .25)
for i in range(24): add(amb, X.step(.18 * rng.uniform(.6, 1)), 10.2 + i * .38, .3, rng.uniform(-.4, .4))
# —— 19.6–27 the odaa: krar ostinato, a bell when the bokkuu rises, the age-set's shout ——
for i in range(18): add(mus, krar(['D3', 'F3', 'A3', 'F3', 'E3', 'A3'][i % 6], .45, t60=2.2), 19.7 + i * .4, .55, -.25)
add(mus, masenqo('D3', 7.4, .25, bright=.8), 19.6, .4)
for at, n, d in [(20.2, 'F4', 1.2), (21.6, 'A4', 2.0), (23.9, 'D5', 1.6), (25.5, 'Bb4', .8), (26.2, 'A4', .8)]: add(mus, masenqo(n, d, .45, vib=(5.5, .22)), at, .4, .2)
add(fx, bell(.6, 220, 4), CU['bokkuu'], .35)
add(fx, shout(1.8, 1.0, 14, 200), CU['spears'] - .05, .32, 0)
add(drm, drum(.9, 54), CU['spears'], .7)
# —— 27–32.2 the imperial camp: negarit strokes, a low masenqo ——
for j, at in enumerate(np.arange(27.1, 32.2, 1.25)): add(drm, negarit(.9 if j % 2 == 0 else .6), at, .7, 0)
add(mus, masenqo('A1', 5.4, .3, bright=.6), 27.0, .5); add(mus, masenqo('E2', 5.4, .2, bright=.6), 27.0, .35)
for at, n, d in [(27.6, 'Bb3', 1.4), (29.2, 'A3', 1.2), (30.6, 'F3', 1.6)]: add(mus, masenqo(n, d, .38, vib=(4.5, .15)), at, .4, -.2)
# —— 32.2–37.4 the ridge: kebero creeps in, the line raises its spears, a swell into the charge ——
kebero(32.4, 37.4, .5)
add(mus, masenqo('D2', 5.4, .3, bright=.8), 32.2, .5)
for at, n, d in [(32.6, 'D4', 1.0), (33.6, 'F4', 1.0), (34.6, 'A4', 2.6)]: add(mus, masenqo(n, d, .45, vib=(6, .25)), at, .45, .2)
add(fx, shout(1.6, 1.0, 16, 210), CU['ridgeRaise'], .3)
add(fx, swell(1.4, .55, 70), 37.4 - 1.4)
# —— 37.4–48 the charge and the melee: full drums, masenqo stabs ——
kebero(37.4, 48.0, 1.0)
for j in range(int((48.0 - 37.4) / BEAT)): add(mus, krar('D3' if j % 4 < 2 else 'C3', .5, t60=.9), 37.4 + j * BEAT, .6, -.25)
add(mus, masenqo('D2', 10.8, .32, bright=.9), 37.4, .55)
for at, n, d in [(37.5, 'D4', 1.1), (38.7, 'F4', .8), (39.5, 'E4', .6), (40.1, 'A4', 1.3), (41.6, 'Bb4', .7), (42.4, 'A4', .9), (43.4, 'F4', .7), (44.2, 'E4', 1.2), (45.6, 'D4', .7), (46.4, 'F4', .6), (47.0, 'A4', 1.0)]:
    add(mus, masenqo(n, d, .45, vib=(6, .25)), at, .45, .25)
add(fx, shout(2.4, 1.0, 20, 230), CU['warCry'], .42, -.2)
add(amb, X.roar(4.2, 1.0), 37.6, .22, -.3)
for i in range(70): add(amb, X.step(.3 * rng.uniform(.5, 1)), 37.6 + i * .06 + rng.uniform(0, .05), .35, rng.uniform(-.6, .6))
add(amb, X.roar(6.0, .8), 41.8, .16, .2)
# —— 48–62 the duel ——
d0, d1 = CU['duel']; r0, r1 = CU['duelRuns']; s0, s1 = CU['standoff']; slow0, slow1 = CU['slow']
fin = next(h for h in CU['hits'] if h['kind'] == 'final')
for j in range(3): add(drm, X.heartbeat(.8), d0 + .2 + j * .6, .6)
add(mus, masenqo('D2', r0 - d0 + .2, .3, bright=.6), d0, .5)
add(mus, masenqo('A4', r0 - d0, .22, vib=(4, .06)), d0, .3, .1)
add(fx, swell(.8, .5, 70), r0 - .8)
kebero(r0, s0, 1.0)
for j in range(int((s0 - r0) / BEAT)): add(mus, krar('D3' if j % 4 < 2 else 'C3', .5, t60=.9), r0 + j * BEAT, .6, -.25)
add(mus, masenqo('D2', s0 - r0 + .3, .32, bright=.9), r0, .55)
for at, n, d in [(r0 + .1, 'D4', 1.1), (r0 + 1.3, 'F4', .8), (r0 + 2.1, 'E4', .6), (r0 + 2.7, 'A4', 1.0)]: add(mus, masenqo(n, d, .45, vib=(6, .25)), at, .5, .25)
for j in range(2): add(drm, X.heartbeat(.8), s0 + .15 + j * .55, .7)
add(mus, masenqo('A4', s1 - s0, .2, vib=(4, .06)), s0, .35, .1)
add(fx, swell(1.0, .55, 70), s1 - 1.0)
k = 0; at = s1
while at < slow0:
    add(drm, drum(.5 + .5 * (at - s1) / (slow0 - s1), 60, .2), at, .8, .2 if k % 2 else -.2); k += 1; at += BEAT / 4
for j in range(2): add(drm, lp(X.heartbeat(1.0), 300), slow0 + .2 + j * .55, .9)
add(fx, swell(fin['t'] - slow0, .5, 40), slow0)
add(fx, sub_boom(1.0, 4), fin['t'])
add(fx, bell(.6, 98, 6), fin['t'], .5)
# after the cross: a lament on the masenqo while the two stand broken-armed; the rush of runners; the wash
for at, n, d in [(slow1 + 1.0, 'A3', 1.6), (slow1 + 2.6, 'Bb3', .9), (slow1 + 3.5, 'A3', 1.2), (slow1 + 4.7, 'F3', 1.0), (slow1 + 5.7, 'E3', 1.2)]: add(mus, masenqo(n, d, .4, vib=(5, .2)), at, .45, .15)
add(mus, masenqo('D2', d1 - slow1, .26, bright=.6), slow1, .45)
add(amb, X.roar(2.2, 1.0), CU['parters'], .2)
for i in range(30): add(amb, X.step(.35 * rng.uniform(.5, 1)), CU['parters'] + i * .06, .4, rng.uniform(-.7, .7))
add(fx, swell(1.6, .6, 60), d1 - 1.6)
add(fx, sub_boom(.8, 3), d1)
# —— 62–71 the map again: the theme returns, softer ——
add(mus, masenqo('D2', 9.2, .28, bright=.7), 62.0, .5)
for at, n, d in [(62.6, 'A4', 1.4), (64.0, 'F4', 1.0), (65.0, 'E4', .8), (65.8, 'D4', 1.6), (66.4, 'F4', 1.0), (67.4, 'A4', 1.4), (68.8, 'Bb4', .8), (69.6, 'A4', 1.4)]:
    add(mus, masenqo(n, d, .4, vib=(5.5, .2)), at, .4, .2)
for i in range(11): add(mus, krar(['D3', 'A3', 'F3', 'A3'][i % 4], .38, t60=1.8), 62.4 + i * .8, .45, -.3)
for j, s in enumerate(['63.4', '64.2', '65.0', '65.8', '66.6', '67.4', '68.2']): add(fx, krar(['D5', 'E5', 'F5', 'A5', 'Bb5', 'A5', 'D5'][j], .35, t60=1.2), float(s), .25, (j - 3) * .15)
# —— 71–86 the end: bati major — krar theme, masenqo, soft drums, a bell under the title ——
for i, (bt, n) in enumerate([(0, 'A3'), (1, 'B3'), (1.5, 'A3'), (2, 'F#3'), (3, 'E3'), (4, 'D3'), (6, 'F#3'), (6.5, 'A3'), (7, 'D4'),
                              (9, 'B3'), (10, 'A3'), (10.5, 'F#3'), (11, 'E3'), (12, 'D3'), (14, 'A3'), (15, 'D4')]):
    add(mus, krar(n, .5, t60=3.0), 71.3 + bt * .6, .65, -.2)
for at, n in [(71.0, 'D2'), (71.0, 'A2'), (71.1, 'D3')]: add(mus, masenqo(n, 15.0, .24, bright=.7), at, .42)
for at, n, d in [(74.0, 'F#4', 1.4), (75.6, 'A4', 2.0), (78.0, 'B4', 1.0), (79.2, 'A4', 1.6), (81.0, 'F#4', 1.2), (82.4, 'D4', 3.4)]: add(mus, masenqo(n, d, .4, vib=(5, .2)), at, .4, .2)
for j in range(8): add(drm, drum(.45, 56), 71.3 + j * 1.2, .55)
add(fx, bell(.8, 147, 4), 82.6, .55)

score = room(mus * .9 + drm * .62, size=.55, mix=.2) + fx * .7
duck = curve([(0, 1), (slow0, 1), (slow0 + .25, .55), (fin['t'] - .01, .55), (fin['t'], 1), (fin['t'] + .4, .5), (DUR, .5)])
score *= curve([(0, 0), (.3, 1), (DUR - .8, 1), (DUR, 0)])[:, None]
score *= np.maximum(duck, curve([(0, 0), (fin['t'] + 1.2, 0), (fin['t'] + 2.4, 1), (DUR, 1)]))[:, None]
os.makedirs(os.path.join(PROJ, 'music'), exist_ok=True)
sf.write(os.path.join(PROJ, 'music', 'score.wav'), np.stack([X.limit(score[:, c] * .5, .95) for c in (0, 1)], 1), SR)

# —————— foley ——————
for h in CU['hits']:
    t0, kd = h['t'], h['kind']
    if kd == 'clash': add(fol, clang(1.0, 1.0), t0, .95); add(fol, sub_boom(.5, 1.5), t0, .5)
    if kd == 'shield': add(fol, thud(1.0), t0, .9); add(fol, clang(.3, 1.4, .3), t0, .25)
    if kd == 'hook': add(fol, scrape(1.0), t0 - .04, .8); add(fol, clang(.5, 1.25, .4), t0, .5)
    if kd == 'ground': add(fol, dirt(1.0), t0, .95)
    if kd == 'final':
        big = clang(1.0, .82, 2.6); b2 = np.pad(clang(1.0, 1.21, 2.0), (int(.012 * SR), 0)); b2 = np.pad(b2, (0, max(0, len(big) - len(b2))))[:len(big)]; big = big + .5 * b2
        add(fol, big, t0, 1.0); add(fol, room(np.stack([big, big], 1), size=.9, mix=1)[:, 0] * .6, t0, .6)
for w in CU['whoosh']:
    d = .34 if w['pose'] in ('sweep', 'slash', 'upper', 'strike', 'overhead') else .24
    add(fol, whoosh(d, .55 if not w['slow'] else .8, w['slow']), w['t'] - (0 if not w['slow'] else .25), .7, pan_of(w['who']))
for s in CU['steps']: add(amb, X.step(.25 * rng.uniform(.6, 1)), s['t'], .6, pan_of(s['who']))
for d in CU['dust']: add(amb, X.thump(.5, 80), d['t'], .5, pan_of(d['who'])); add(amb, lp(X.brown(.3), 1500) * np.exp(-tt(.3) / .08) * .5, d['t'], .5)
add(fol, scrape(.7, .2), CU['disarm'], .5, -.3)
for j, at in enumerate(CU['shieldLand']): add(fol, knock(1.0, 1 + j * .1), at, .6 - j * .2, -.2)
add(fol, ting(1.0), CU['brk'] + .02, .5, -.3); add(fol, knock(.8, 2.2), CU['brk'] + .03, .4, -.3)
add(fol, knock(.5, 3), CU['propLand'][0], .35, .4); add(fol, dirt(.5), CU['propLand'][1], .35, -.5); add(fol, ting(.4), CU['propLand'][1], .15, -.5)
for at in CU['turn']: add(fol, X.step(.4), at, .5)
# the melee around: lighter clangs and thuds, thinned, panned by position, under the music
for i, e in enumerate(CU['melee']):
    if e['t'] >= d0 and rng.random() < .45: continue
    g = .3 if e['t'] < d0 else .14
    if e['kind'] == 'clash': add(fol, clang(1.0, rng.uniform(.9, 1.3), .5), e['t'], g, e['pan'])
    else: add(fol, thud(1.0), e['t'], g * 1.2, e['pan'])
for at in CU['arrivals']: add(fol, thud(.6), at, .22, rng.uniform(-.5, .5))
for at in CU['downs']: add(fol, X.thump(.8, 70), at + .25, .35, rng.uniform(-.4, .4))
for at in CU['guns']: add(fol, gunshot(1.0), at, .55, .45)
# ambience: wind on the plateau all the way; a fire in the camp
def crackle(d, dens=2600):
    y = np.zeros(int(d * SR)); i = rng.integers(0, len(y), int(dens * d / 10)); y[i] = rng.uniform(.1, 1, len(i)) ** 3; return X.norm(bp(y, 1500, 7000) + .3 * lp(X.brown(d), 400))
wind = X.norm(bp(X.brown(DUR), 150, 900) * (.6 + .4 * np.sin(2 * np.pi * .11 * TT) ** 2))
add(amb, wind * curve([(0, .12), (19.6, .12), (19.7, .2), (37.4, .2), (37.5, .1), (d0, .1), (s0, .22), (d1, .2), (62.1, .1), (71, .1), (71.1, .2), (DUR, .2)]), 0, 1)
add(amb, crackle(5.4) * .3, 27.0, 1, .2)
birds = np.zeros(N)
for at in [19.9, 20.7, 22.3, 25.0, 26.1, 71.5, 73.2, 76.0, 80.4]:
    t = tt(.5); ch = np.sin(2 * np.pi * np.cumsum(3200 + 900 * np.sin(2 * np.pi * 14 * t)) / SR) * np.exp(-t / .08) * (np.sin(2 * np.pi * 9 * t) > 0)
    add(amb, ch * .08, at, 1, rng.uniform(-.6, .6))

# —————— narration ——————
vox = buf()
for L in CU['lines']:
    y, sr = sf.read(os.path.join(PROJ, 'voices', L['id'] + '.wav'), dtype='float32')
    if y.ndim > 1: y = y.mean(1)
    if sr != SR: y = np.interp(np.arange(int(len(y) * SR / sr)) / SR, np.arange(len(y)) / sr, y).astype(np.float32)
    y = y / (np.abs(y).max() + 1e-9) * .9
    add(vox, y, L['at'], 1.0)
vroom = room(vox, size=.3, mix=.08)
# duck everything under the voice
env = np.zeros(N)
for L in CU['lines']: env[int(L['at'] * SR):int((L['at'] + L['dur']) * SR)] = 1
env = lp(env, 3.0, 1); env = np.clip(env / max(env.max(), 1e-9), 0, 1)
duckv = (1 - .45 * env).astype(np.float32)[:, None]
if os.environ.get('STEMS'):
    for nm, b in [('mus', mus), ('drm', drm), ('fx', fx), ('fol', fol), ('amb', amb), ('vox', vroom)]: sf.write(os.path.join(PROJ, 'out', 'stem_' + nm + '.wav'), b, SR)
mix = (score * .7 + fol * .9 + amb * .8) * duckv + vroom * 1.05
mix *= curve([(0, 0), (.3, 1), (DUR - .5, 1), (DUR, 0)])[:, None]
mix = np.stack([X.limit(mix[:, c], .95) for c in (0, 1)], 1)
sf.write(os.path.join(PROJ, 'mix.wav'), mix.astype(np.float32), SR)
print('wrote', os.path.join(PROJ, 'mix.wav'), 'peak', float(np.abs(mix).max()))
