"""Wayna Daga — score, foley, narration and final mix → music/score.wav (score alone) and mix.wav.

Run from the lemo-opuscar library root:  cd "$LIB" && .venv/bin/python <project>/tools/score.py <project>
Cue times come from tools/cues.json (tools/cues.mjs reads them from story.js), so narration, hits, shots and
footfalls land on their frames. Music synthesized in a Horn of Africa manner: a bowed masenqo-like line and a plucked
krar over drones in the tizita minor mode (D E F A Bb); Ahmad's camp in a darker mode with a raised third (D Eb F# G A);
kebero hand drums for the battles, the deep negarit for the imperial army, a snare-and-fife march for the Portuguese;
the end settles in the bati major mode (D E F# A B).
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
rng = np.random.default_rng(1543)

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

# —— helpers for this score ——
def melody(notes, g=.42, pan=.2, vel=.42, vib=(5.5, .2), **kw):
    for at, n, d in notes: add(mus, masenqo(n, d, vel, vib=vib, **kw), at, g, pan)
def krars(a, seq, step, n, vel=.4, g=.45, pan=-.3, t60=1.8):
    for i in range(n): add(mus, krar(seq[i % len(seq)], vel, t60=t60), a + i * step, g, pan)
def drone(a, b, notes=('D2', 'A2'), vel=(.3, .22), g=(.55, .45), bright=.7):
    for n, v, gg, p in zip(notes, vel, g, (-.15, .15)): add(mus, masenqo(n, b - a + .4, v, bright=bright), a, gg, p)
def fife(n, d, v=.5):
    """a reedy fife over the Portuguese march: the masenqo voice, brighter and higher, with no bow noise"""
    return masenqo(n, d, v, vib=(6.5, .08), bright=2.2)
def snare(v=1.0):
    t = tt(.3); return X.norm(bp(rng.standard_normal(len(t)), 1500, 7000) * np.exp(-t / .05) + np.sin(2 * np.pi * 200 * t) * np.exp(-t / .03) * .5) * v
def fight_drums(a, b, v=1.0, krar_seq=('D3', 'D3', 'C3', 'C3')):
    kebero(a, b, v)
    for j in range(int((b - a) / BEAT)): add(mus, krar(krar_seq[j % 4], .5, t60=.9), a + j * BEAT, .6, -.25)
def crowd(at, d, v=1.0, n=16, f0=210, g=.32, pan=0): add(fx, shout(d, v, n, f0), at, g, pan)
def footfalls(a, n, step=.06, g=.35, v=.3):
    for i in range(n): add(amb, X.step(v * rng.uniform(.5, 1)), a + i * step + rng.uniform(0, .05), g, rng.uniform(-.6, .6))
def crackle(d, dens=2600):
    y = np.zeros(int(d * SR)); i = rng.integers(0, len(y), int(dens * d / 10)); y[i] = rng.uniform(.1, 1, len(i)) ** 3; return X.norm(bp(y, 1500, 7000) + .3 * lp(X.brown(d), 400))

# —— 0–11 the map: title boom, drone, the masenqo theme ——
add(fx, sub_boom(.5), .3)
add(fx, bell(.5, 147, 5), .35, .4)
drone(0.0, 11.2)
melody([(1.0, 'A4', 1.6), (2.6, 'Bb4', .8), (3.4, 'A4', 1.0), (4.4, 'F4', 1.4), (5.8, 'E4', .8), (6.6, 'D4', 1.6), (8.0, 'F4', .8), (8.8, 'E4', .8), (9.6, 'D4', 1.6)])
krars(1.0, ['D3', 'A3', 'F3', 'A3'], .8, 13)
# —— 11–21.8 Ahmad's camp: a darker mode, frame drum, the crackle of the fires; a shout when he raises the sword ——
for n, v in [('D2', .3), ('A2', .2)]: add(mus, masenqo(n, 11.0, v, bright=.6), 11.0, .5)
melody([(11.8, 'D4', 1.0), (12.9, 'Eb4', .7), (13.6, 'F#4', 1.4), (15.2, 'G4', .8), (16.0, 'F#4', .8), (16.8, 'Eb4', .8), (17.6, 'D4', 1.8),
        (19.6, 'A4', .8), (20.4, 'G4', .6), (21.0, 'F#4', .8)], vib=(4.8, .3))
krars(11.2, ['D3', 'D3', 'Eb3', 'D3', 'F#3', 'D3'], .4, 26, vel=.34, g=.38)
for j, at in enumerate(np.arange(11.2, 21.7, .8)):
    add(drm, drum(.6 if j % 2 == 0 else .4, 72, .22), at, .55, -.1); add(drm, kebero_hi(.3), at + .4, .4, .25); add(drm, kebero_hi(.22), at + .6, .35, -.25)
add(amb, crackle(10.8) * .3, 11.0, 1, .2)
crowd(CU['ahmadRaise'] - .05, 1.6, 1.0, 14, 200, .3)
add(drm, drum(1.0, 54), CU['ahmadRaise'], .75)
# —— 21.8–36 Shimbra Kure: the ridge, the charge, the melee ——
kebero(22.0, 25.6, .5)
drone(21.8, 25.8, bright=.8)
melody([(22.2, 'D4', 1.0), (23.2, 'F4', .8), (24.0, 'A4', 1.6)], vib=(6, .25), g=.45)
crowd(CU['skRaise'], 1.6, 1.0, 16, 210, .3)
add(fx, swell(1.4, .55, 70), 25.6 - 1.4)
fight_drums(25.6, 36.0)
add(mus, masenqo('D2', 10.6, .32, bright=.9), 25.6, .55)
melody([(25.7, 'D4', 1.1), (26.9, 'F4', .8), (27.7, 'E4', .6), (28.3, 'A4', 1.3), (29.8, 'Bb4', .7), (30.6, 'A4', .9), (31.6, 'F4', .7), (32.4, 'E4', 1.2),
        (33.8, 'D4', .7), (34.6, 'F4', .6), (35.2, 'A4', .8)], vib=(6, .25), g=.45, pan=.25)
add(amb, X.roar(4.2, 1.0), 25.8, .22, -.3); add(amb, X.roar(6.0, .8), 29.6, .16, .2)
footfalls(25.8, 66)
add(fx, swell(1.2, .5, 60), 36.0 - 1.2); add(fx, sub_boom(.6, 2.5), 36.0)
# —— 36–46.8 the map: the conquest; slow negarit strokes, fires, a lament ——
drone(36.0, 46.9, notes=('D2', 'G2'), bright=.6)
for j, at in enumerate(np.arange(36.4, 46.6, 1.7)): add(drm, negarit(.75 if j % 2 == 0 else .5), at, .6, 0)
melody([(36.6, 'A3', 1.4), (38.2, 'Bb3', .8), (39.0, 'A3', 1.0), (40.2, 'F3', 1.6), (42.2, 'E3', 1.2), (43.6, 'D3', 1.0), (44.8, 'F3', .8), (45.6, 'E3', 1.2)], vib=(4.5, .2), pan=-.1)
add(amb, crackle(10.6) * .16, 36.2, 1, -.2)
add(fx, bell(.4, 110, 5), 43.7, .35)
# —— 46.8–55.4 the Portuguese march: snare, fife, booted steps ——
k = 0; at = 46.9
while at < 55.3:
    ph = k % 8
    add(drm, snare(.8 if ph in (0, 4) else .45), at, .45, .15)
    if ph in (6, 7): add(drm, snare(.3), at + BEAT / 4, .35, .15)
    if ph == 0: add(drm, drum(.55, 70, .25), at, .5, -.1)
    k += 1; at = 46.9 + k * BEAT / 2
fifeline = [(47.2, 'D5', .4), (47.6, 'A4', .4), (48.0, 'D5', .4), (48.4, 'F#5', .8), (49.2, 'E5', .4), (49.6, 'D5', .4), (50.0, 'E5', .4), (50.4, 'A4', .8),
            (51.2, 'B4', .4), (51.6, 'A4', .4), (52.0, 'F#4', .4), (52.4, 'A4', .8), (53.2, 'D5', .4), (53.6, 'E5', .4), (54.0, 'F#5', .4), (54.4, 'D5', 1.0)]
for at, n, d in fifeline: add(mus, fife(n, d + .05, .45), at, .3, .3)
add(mus, masenqo('D2', 8.8, .26, bright=.8), 46.8, .45); add(mus, masenqo('A2', 8.8, .18, bright=.8), 46.8, .35)
for i in range(int((55.3 - 46.9) / (BEAT))): add(amb, X.step(.3 * rng.uniform(.7, 1)), 46.9 + i * BEAT + rng.uniform(0, .03), .45, rng.uniform(-.3, .3))
# —— 55.4–64.2 Wofla: dusk, volleys, the rush of the Adal swordsmen ——
drone(55.4, 64.3, notes=('D2', 'Eb2'), bright=.7)
for j in range(int((59.4 - 55.4) / BEAT)): add(drm, drum(.35 + .25 * (j % 2 == 0), 60, .2), 55.4 + j * BEAT, .55, .15 if j % 2 else -.15)
melody([(55.8, 'D4', .8), (56.8, 'Eb4', .6), (57.6, 'F#4', 1.2), (59.0, 'G4', .8)], vib=(5.5, .3), g=.4)
add(fx, swell(1.0, .5, 70), 59.4 - 1.0)
fight_drums(59.4, 64.2, krar_seq=('D3', 'D3', 'Eb3', 'Eb3'))
melody([(59.6, 'A4', .8), (60.6, 'G4', .6), (61.4, 'F#4', .8), (62.4, 'Eb4', .6), (63.2, 'D4', 1.0)], vib=(6, .3), g=.42, pan=.25)
add(amb, X.roar(4.4, 1.0), 59.6, .22, .2)
footfalls(59.5, 40)
# —— 64.2–68.6 the capture: a heartbeat, a low drone, a single bell ——
for j in range(5): add(drm, lp(X.heartbeat(.8), 300), 64.4 + j * .85, .6)
add(mus, masenqo('D2', 4.6, .26, bright=.5), 64.2, .45); add(mus, masenqo('A3', 4.4, .18, vib=(4, .08)), 64.4, .3, .1)
add(fx, bell(.6, 98, 5), 66.6, .4)
# —— 68.6–76.4 the map: the theme returns, the armies converge ——
drone(68.6, 76.5)
melody([(69.2, 'A4', 1.4), (70.6, 'F4', 1.0), (71.6, 'E4', .8), (72.4, 'D4', 1.6), (73.6, 'F4', .8), (74.4, 'A4', 1.2), (75.6, 'Bb4', .8)])
krars(68.8, ['D3', 'A3', 'F3', 'A3'], .8, 10)
kebero(72.0, 76.4, .45, half=False)
add(fx, bell(.5, 147, 4), 73.5, .35)
# —— 76.4–89.6 Wayna Daga: negarit on the ridge, the charge, the melee ——
for j, at in enumerate(np.arange(76.5, 80.5, 1.0)): add(drm, negarit(.85 if j % 2 == 0 else .6), at, .65, 0)
drone(76.4, 80.8, bright=.8)
melody([(76.8, 'D4', 1.0), (77.8, 'F4', .8), (78.6, 'A4', 1.8)], vib=(6, .25), g=.45)
crowd(CU['wdRaise'], 1.8, 1.0, 18, 200, .32)
add(fx, swell(1.4, .6, 70), 80.6 - 1.4)
fight_drums(80.6, 89.6)
add(mus, masenqo('D2', 9.2, .32, bright=.9), 80.6, .55)
melody([(80.7, 'D4', 1.1), (81.9, 'F4', .8), (82.7, 'E4', .6), (83.3, 'A4', 1.3), (84.8, 'Bb4', .7), (85.6, 'A4', .9), (86.6, 'F4', .7), (87.4, 'E4', 1.2), (88.8, 'D4', .7)], vib=(6, .25), g=.45, pan=.25)
add(amb, X.roar(4.2, 1.0), 80.8, .22, -.3); add(amb, X.roar(5.4, .8), 84.4, .16, .2)
footfalls(80.8, 60)
for c in CU['warCry']: crowd(c, 2.4, 1.0, 20, 230, .4, -.2)
# —— the duel ——
d0, d1 = CU['duel']; r0, r1 = CU['duelRuns']; s0, s1 = CU['standoff']; l0, l1 = CU['lastRun']; slow0, slow1 = CU['slow']
shot_t = CU['shot']; musk = CU['musket']
for j in range(3): add(drm, X.heartbeat(.8), d0 + .2 + j * .6, .6)
add(mus, masenqo('D2', r0 - d0 + .2, .3, bright=.6), d0, .5)
add(mus, masenqo('A4', r0 - d0, .22, vib=(4, .06)), d0, .3, .1)
add(fx, swell(.8, .5, 70), r0 - .8)
fight_drums(r0, s0)
add(mus, masenqo('D2', s0 - r0 + .3, .32, bright=.9), r0, .55)
melody([(r0 + .1, 'D4', 1.1), (r0 + 1.3, 'F4', .8), (r0 + 2.1, 'E4', .6), (r0 + 2.7, 'A4', 1.0)], vib=(6, .25), g=.5, pan=.25)
for j in range(3): add(drm, X.heartbeat(.8), s0 + .15 + j * .55, .7)
add(mus, masenqo('A4', s1 - s0, .2, vib=(4, .06)), s0, .35, .1)
add(fx, swell(1.0, .55, 70), s1 - 1.0)
k = 0; at = l0
while at < slow0:
    add(drm, drum(.5 + .5 * (at - l0) / max(.1, slow0 - l0), 60, .2), at, .8, .2 if k % 2 else -.2); k += 1; at += BEAT / 4
# the musket: in slow motion a long, low report; the ball's whine; the strike
add(fx, swell(musk - slow0, .4, 40), slow0)
gs = gunshot(1.0); gs_slow = lp(np.interp(np.arange(len(gs) * 3) / 3, np.arange(len(gs)), gs), 1400)
add(fol, X.norm(gs_slow) * 1.0, musk, .75, -.35); add(fol, gunshot(1.0), musk, .3, -.35)
t_w = tt(shot_t - musk + .2); whine = np.sin(2 * np.pi * np.cumsum(2400 - 1400 * t_w / t_w[-1]) / SR) * np.sin(np.pi * t_w / t_w[-1]) ** 2
add(fx, whine * .08, musk, 1.0, 0)
add(fx, sub_boom(1.0, 4), shot_t)
add(fx, bell(.6, 82, 7), shot_t + .05, .45)
for j in range(3): add(drm, lp(X.heartbeat(1.0), 260), shot_t + .5 + j * .7, .8)
# after: a lament on the masenqo as the imam falls; the rout
melody([(slow1 + .2, 'A3', 1.6), (slow1 + 1.8, 'Bb3', .9), (slow1 + 2.7, 'A3', 1.2), (slow1 + 3.9, 'F3', 1.0), (slow1 + 4.9, 'E3', 1.2)], vib=(5, .2), g=.45, pan=.15)
add(mus, masenqo('D2', d1 - slow0, .26, bright=.6), slow0, .45)
add(amb, X.roar(3.2, 1.0), CU['rout'], .22); crowd(CU['rout'] + .2, 2.4, 1.0, 22, 240, .3, .3)
footfalls(CU['rout'], 50, .07, .4, .35)
add(fx, swell(1.6, .6, 60), d1 - 1.6)
add(fx, sub_boom(.8, 3), d1)
# —— the map: the conquest recedes; the Oromo move north (a callback to their krar figure) ——
drone(d1, d1 + 8.7)
melody([(d1 + .6, 'A4', 1.4), (d1 + 2.0, 'F4', 1.0), (d1 + 3.0, 'E4', .8), (d1 + 3.8, 'D4', 1.6)])
krars(d1 + 2.9, ['D3', 'F3', 'A3', 'F3', 'E3', 'A3'], .4, 14, vel=.42, g=.5, pan=-.25, t60=2.2)
kebero(d1 + 3.0, d1 + 8.6, .4, half=False)
# —— the end: bati major — krar theme, masenqo, soft drums, a bell under the title ——
e0 = d1 + 8.6
for i, (bt, n) in enumerate([(0, 'A3'), (1, 'B3'), (1.5, 'A3'), (2, 'F#3'), (3, 'E3'), (4, 'D3'), (6, 'F#3'), (6.5, 'A3'), (7, 'D4'),
                              (9, 'B3'), (10, 'A3'), (10.5, 'F#3'), (11, 'E3'), (12, 'D3'), (14, 'A3'), (15, 'D4'), (17, 'F#3'), (18, 'D3')]):
    add(mus, krar(n, .5, t60=3.0), e0 + .3 + bt * .65, .65, -.2)
for n in ['D2', 'A2', 'D3']: add(mus, masenqo(n, DUR - e0, .24, bright=.7), e0, .42)
melody([(e0 + 2.6, 'F#4', 1.4), (e0 + 4.2, 'A4', 2.0), (e0 + 6.6, 'B4', 1.0), (e0 + 7.8, 'A4', 1.6), (e0 + 9.6, 'F#4', 1.2), (e0 + 11.0, 'D4', 2.8)], vib=(5, .2), g=.4)
for j in range(10): add(drm, drum(.42, 56), e0 + .3 + j * 1.2, .5)
add(fx, bell(.8, 147, 4), DUR - 3.8, .55)

score = room(mus * .9 + drm * .62, size=.55, mix=.2) + fx * .7
duck = curve([(0, 1), (slow0, 1), (slow0 + .25, .55), (shot_t - .01, .55), (shot_t, 1), (shot_t + .4, .5), (DUR, .5)])
score *= curve([(0, 0), (.3, 1), (DUR - .8, 1), (DUR, 0)])[:, None]
score *= np.maximum(duck, curve([(0, 0), (shot_t + 1.2, 0), (shot_t + 2.4, 1), (DUR, 1)]))[:, None]
os.makedirs(os.path.join(PROJ, 'music'), exist_ok=True)
sf.write(os.path.join(PROJ, 'music', 'score.wav'), np.stack([X.limit(score[:, c] * .5, .95) for c in (0, 1)], 1), SR)

# —————— foley ——————
for h in CU['hits']:
    t0, kd = h['t'], h['kind']
    if kd == 'clash': add(fol, clang(1.0, 1.0), t0, .95); add(fol, sub_boom(.5, 1.5), t0, .5)
    if kd == 'shield': add(fol, thud(1.0), t0, .9); add(fol, clang(.3, 1.4, .3), t0, .25)
    if kd == 'hook': add(fol, scrape(1.0), t0 - .04, .8); add(fol, clang(.5, 1.25, .4), t0, .5)
    if kd == 'ground': add(fol, dirt(1.0), t0, .95)
    if kd == 'shot': add(fol, thud(1.0), t0, .9); add(fol, lp(X.thump(1.0, 60), 400), t0, .7)
for w in CU['whoosh']:
    d = .34 if w['pose'] in ('sweep', 'slash', 'upper', 'strike', 'overhead') else .24
    add(fol, whoosh(d, .55), w['t'], .7, pan_of(w['who']))
for s in CU['steps']: add(amb, X.step(.25 * rng.uniform(.6, 1)), s['t'], .6, pan_of(s['who']))
for d in CU['dust']: add(amb, X.thump(.5, 80), d['t'], .5, pan_of(d['who'])); add(amb, lp(X.brown(.3), 1500) * np.exp(-tt(.3) / .08) * .5, d['t'], .5)
add(fol, scrape(.7, .2), CU['disarm'], .5, -.3)
for j, at in enumerate(CU['shieldLand']): add(fol, knock(1.0, 1 + j * .1), at, .6 - j * .2, -.2)
add(fol, ting(.6), CU['swordLand'], .3, .3); add(fol, dirt(.4), CU['swordLand'], .3, .3)
add(fol, X.thump(.8, 70), CU['kneel'], .5, .3); add(fol, X.thump(1.0, 60), CU['fall'], .6, .3); add(fol, dirt(.6), CU['fall'] + .05, .4, .3)
# the battles around: lighter clangs and thuds, thinned, panned by position, under the music
for i, e in enumerate(CU['melee']):
    if d0 <= e['t'] < d1 and rng.random() < .45: continue
    g = .3 if not (d0 <= e['t'] < d1) else .14
    if e['kind'] == 'clash': add(fol, clang(1.0, rng.uniform(.9, 1.3), .5), e['t'], g, e['pan'])
    else: add(fol, thud(1.0), e['t'], g * 1.2, e['pan'])
for at in CU['arrivals']: add(fol, thud(.6), at, .22, rng.uniform(-.5, .5))
for at in CU['downs']: add(fol, X.thump(.8, 70), at + .25, .35, rng.uniform(-.4, .4))
for g in CU['guns']: add(fol, gunshot(1.0), g['t'], .55, g['pan'])
# ambience: wind on the plateau all the way
wind = X.norm(bp(X.brown(DUR), 150, 900) * (.6 + .4 * np.sin(2 * np.pi * .11 * TT) ** 2))
add(amb, wind * curve([(0, .12), (11, .12), (11.1, .18), (36, .2), (36.1, .1), (46.8, .1), (46.9, .2), (68.6, .2), (68.7, .1), (76.4, .1), (76.5, .2),
                       (d0, .12), (s0, .22), (d1, .2), (d1 + .1, .1), (d1 + 8.6, .1), (d1 + 8.7, .22), (DUR, .22)]), 0, 1)
birds = np.zeros(N)
for at in [47.4, 49.9, 53.0, 76.8, 78.0, d1 + 9.4, d1 + 12.0, d1 + 15.5]:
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
