"""Damot Duel — score, foley and final mix → music/score.wav (score alone) and mix.wav.

Run from the lemo-opuscar library root:  cd "$LIB" && .venv/bin/python <project>/tools/score.py <project>
Cue times come from tools/cues.json (written by tools/cues.mjs from the choreography), so every clang, thud and
whoosh lands on its frame. Music: a low masenqo-like drone and a kebero-style frame-drum pattern at 150 BPM for
the fight; the drums drop out for the standoff; in the slow-motion pass everything sinks to a heartbeat and a
slowed whoosh; the final cross rings out over silence; a krar figure plays the end title.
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
rng = np.random.default_rng(1290)

def buf(): return np.zeros((N, 2), np.float32)
def tt(d): return np.arange(int(round(d * SR))) / SR
def hz(m): return 440 * 2 ** ((P.midi(m) - 69) / 12)
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)
def lp(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def add(b, x, at, g=1.0, pan=0.0):
    if at < 0: x = x[int(-at * SR):]; at = 0
    X.add(b, np.asarray(x, np.float32), at, g, pan)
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

# —————— music ——————
mus, drm, fx, amb = buf(), buf(), buf(), buf()
S = {s['id']: (s['a'], s['b']) for s in CU['shots']}
BEAT = .4  # 150 BPM
fight0, fight1 = S['charge'][0], S['standoff'][0]
slow0, slow1 = CU['slow']
fin = next(h for h in CU['hits'] if h['kind'] == 'final')
# opening: drone, two heavy drums, a tense krar figure
add(mus, masenqo('D2', 2.6, .34, bright=.7), 0.0, .6, -.2); add(mus, masenqo('A2', 2.6, .26, bright=.7), 0.0, .5, .2)
add(fx, sub_boom(.45), .25)
for at, v in [(.9, .7), (1.5, .55), (1.9, .8)]: add(drm, drum(v, 54), at, .8)
for i, n in enumerate(['D3', 'F3', 'E3', 'D3']): add(mus, krar(n, .45, t60=1.6), .6 + i * .4, .6, -.3)
add(fx, swell(.9, .5, 70), fight0 - .9)
# the fight: driving kebero pattern, masenqo stabs, a boom on every big hit
k = 0; at = fight0
while at < fight1 - .02:
    ph = k % 8
    if ph in (0, 3, 6): add(drm, drum(.95 if ph == 0 else .7, 58), at, .85, -.1)
    else: add(drm, kebero_hi(.42 + .15 * (ph in (2, 5))), at, .55, .3 if k % 2 else -.3)
    k += 1; at = fight0 + k * BEAT / 2
for j in range(int((fight1 - fight0) / BEAT)): add(mus, krar('D3' if j % 4 < 2 else 'C3', .5, t60=.9), fight0 + j * BEAT, .65, -.25)
add(mus, masenqo('D2', fight1 - fight0 + .3, .32, bright=.9), fight0, .55)
for at, n, d in [(fight0 + .1, 'D4', 1.1), (fight0 + 1.3, 'F4', .8), (fight0 + 2.1, 'E4', .6), (fight0 + 2.7, 'A4', 1.3)]: add(mus, masenqo(n, d, .45, vib=(6, .25)), at, .5, .25)
# standoff: drums out; heartbeat; a thin high note; the swell into the charge
for j in range(4): add(drm, X.heartbeat(.8), fight1 + .15 + j * .55, .7)
add(mus, masenqo('A4', CU['charge2'] - fight1, .2, vib=(4, .06)), fight1, .35, .1)
add(mus, masenqo('D2', CU['charge2'] - fight1 + .2, .28, bright=.6), fight1, .5)
add(fx, swell(1.0, .55, 70), CU['charge2'] - 1.0)
# the charge: a drum roll that builds to the slow-motion
k = 0; at = CU['charge2']
while at < slow0:
    add(drm, drum(.5 + .5 * (at - CU['charge2']) / (slow0 - CU['charge2']), 60, .2), at, .8, .2 if k % 2 else -.2); k += 1; at += BEAT / 4
# slow motion: everything sinks — a slowed heartbeat, a deep swell to the clash
for j in range(2): add(drm, lp(X.heartbeat(1.0), 300), slow0 + .2 + j * .55, .9)
add(fx, swell(fin['t'] - slow0, .5, 40), slow0)
# the cross: a huge ring, then silence until the shotel breaks
add(fx, sub_boom(1.0, 4), fin['t'])
add(fx, bell(.6, 98, 6), fin['t'], .5)
# the end: krar theme, soft drums, a bell under the title
end0 = CU['victory']
for i, (bt, n) in enumerate([(0, 'A3'), (1, 'B3'), (1.5, 'A3'), (2, 'F#3'), (3, 'E3'), (4, 'D3'), (6, 'F#3'), (6.5, 'A3'), (7, 'D4')]): add(mus, krar(n, .5, t60=3.0), end0 + .2 + bt * .45, .7, -.2)
for at, n in [(end0, 'D2'), (end0, 'A2'), (end0 + .1, 'D3')]: add(mus, masenqo(n, DUR - end0, .26, bright=.7), at, .45)
for j in range(4): add(drm, drum(.5, 56), end0 + .2 + j * 0.9, .6)
add(fx, bell(.8, 147, 4), 14.0, .6)
score = room(mus * .9 + drm * .62, size=.55, mix=.2) + fx * .7
score *= curve([(0, 0), (.3, 1), (slow0, 1), (slow0 + .25, .55), (fin['t'] - .01, .55), (fin['t'], 1), (fin['t'] + .4, .35), (end0 - .3, .3), (end0, 1), (DUR - .6, 1), (DUR, 0)])[:, None]
# the fight drums cut dead in the standoff and under the final hold
os.makedirs(os.path.join(PROJ, 'music'), exist_ok=True)
sf.write(os.path.join(PROJ, 'music', 'score.wav'), np.stack([X.limit(score[:, c] * .5, .95) for c in (0, 1)], 1), SR)

# —————— foley from the cues ——————
fol = buf()
for h in CU['hits']:
    t0, pw, kd, pn = h['t'], h['p'], h['kind'], 0
    if kd == 'clash': add(fol, clang(1.0, 1.0), t0, .95, pn); add(fol, sub_boom(.5, 1.5), t0, .5)
    if kd == 'shield': add(fol, thud(1.0), t0, .9, pn); add(fol, clang(.3, 1.4, .3), t0, .25, pn)
    if kd == 'hook': add(fol, scrape(1.0), t0 - .04, .8, pn); add(fol, clang(.5, 1.25, .4), t0, .5)
    if kd == 'ground': add(fol, dirt(1.0), t0, .95)
    if kd == 'final':
        big = clang(1.0, .82, 2.6); b2 = np.pad(clang(1.0, 1.21, 2.0), (int(.012 * SR), 0)); b2 = np.pad(b2, (0, max(0, len(big) - len(b2))))[:len(big)]; big = big + .5 * b2
        add(fol, big, t0, 1.0); add(fol, room(np.stack([big, big], 1), size=.9, mix=1)[:, 0] * .6, t0, .6)
for w in CU['whoosh']:
    pose = w['pose']; d = .34 if pose in ('sweep', 'slash', 'upper', 'strike', 'overhead') else .24
    add(fol, whoosh(d, .55 if not w['slow'] else .8, w['slow']), w['t'] - (.0 if not w['slow'] else .25), .7, pan_of(w['who']))
for s in CU['steps']: add(amb, X.step(.25 * rng.uniform(.6, 1)), s['t'], .6, pan_of(s['who']))
for d in CU['dust']: add(amb, X.thump(.5, 80), d['t'], .5, pan_of(d['who'])); add(amb, lp(X.brown(.3), 1500) * np.exp(-tt(.3) / .08) * .5, d['t'], .5)
add(fol, scrape(.7, .2), CU['disarm'], .5, .3)
for j, at in enumerate(CU['shieldLand']): add(fol, knock(1.0, 1 + j * .1), at, .6 - j * .2, .4)
add(fol, knock(.6, 1.3), CU['shieldLand'][1] + .12, .3, .4)
add(fol, ting(1.0), CU['snap'], .55, -.3); add(fol, knock(.4, 3), CU['shardLand'], .35, -.4); add(fol, ting(.4), CU['shardLand'], .2, -.4)
add(fol, X.thump(.8, 70), CU['kneel'], .7, -.3)
add(fol, X.whoosh(.5, .3), CU['victory'], .4, .3)
# crowd: a short roar from the Damot side after the cross
add(amb, X.roar(2.6, 1.0), fin['t'] + 1.6, .2, -.5)
# ambience: wind, fire crackle all the way through
def crackle(d, dens=2600):
    y = np.zeros(int(d * SR)); i = rng.integers(0, len(y), int(dens * d / 10)); y[i] = rng.uniform(.1, 1, len(i)) ** 3; return X.norm(bp(y, 1500, 7000) + .3 * lp(X.brown(d), 400))
wind = X.norm(bp(X.brown(DUR), 150, 900) * (.6 + .4 * np.sin(2 * np.pi * .11 * TT) ** 2))
add(amb, wind * curve([(0, .2), (fight0, .1), (fight1, .25), (CU['charge2'], .15), (slow0, .3), (end0, .25), (DUR, .2)]), 0, 1)
add(amb, crackle(DUR) * curve([(0, .3), (DUR, .3)]), 0, 1, .2)
if os.environ.get('STEMS'):
    for nm, b in [('mus', mus), ('drm', drm), ('fx', fx), ('fol', fol), ('amb', amb)]: sf.write(os.path.join(PROJ, 'out', 'stem_' + nm + '.wav'), b, SR)
mix = score * .7 + fol * .95 * curve([(0, 1), (slow0, 1), (slow0 + .2, .8), (DUR, .8)])[:, None] + amb * .8
mix *= curve([(0, 0), (.3, 1), (DUR - .5, 1), (DUR, 0)])[:, None]
mix = np.stack([X.limit(mix[:, c], .95) for c in (0, 1)], 1)
sf.write(os.path.join(PROJ, 'mix.wav'), mix.astype(np.float32), SR)
print('wrote', os.path.join(PROJ, 'mix.wav'), 'peak', float(np.abs(mix).max()))
