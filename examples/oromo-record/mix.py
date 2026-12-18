"""Score, foley, beds and voice for The Record -> mix.wav (+ out/stems/*.wav).
Reads timeline.js (voice line starts, from tools/timeline.py), events.json (from the page: loupe, paper, pen, ticks)
and voices/*.wav. Usage: LIB=<library> python mix.py
Score: 66 BPM in 3/4, D minor. Upright piano (VSCO 2 CE), a string section (VSCO 2 CE), glass and bowed vibraphone (VCSL).
The music drops out for every lit quotation and comes back on the next bar; strings join for the symmetry section;
the end is one low note after the light goes off."""
import sys, os, json, re
import numpy as np, soundfile as sf, soxr
HERE = os.path.dirname(os.path.abspath(__file__))
LIB = os.environ.get('LIB') or '/home/user/lemo-opuscar'
sys.path.insert(0, LIB)
from core.audio import sampler as S
from core.audio.sfx import SR, add, noise, bp, lp, hp, env_exp, t_, norm, compress, clack, whoosh, limit

src = open(os.path.join(HERE, 'timeline.js')).read()
def grab(name): return json.loads(re.search(rf'export const {name} = (.*?);\n', src, re.S).group(1))
T, E, DUR, LINES = grab('T'), grab('E'), grab('DUR'), grab('LINES')
EVJ = json.load(open(os.path.join(HERE, 'events.json')))['ev']
N = int((DUR + 0.5) * SR)
S.seed(7)
rng = np.random.default_rng(3)
st = lambda: np.zeros((N, 2), np.float32)
music, foley, beds, voice = st(), st(), st(), st()
tt = np.arange(N) / SR
def seg(t, a, c): return np.clip((t - a) / (c - a), 0, 1)
evs = lambda k: [e['t'] for e in EVJ if e['type'] == k]

# ---------------- score ----------------
BEAT = 60 / 66; BAR = 3 * BEAT
EV = []
def P(t, pitch, dur, vel, pan=0.0, inst='upright', gain=1.0): EV.append((t, inst, pitch, dur, vel, pan, gain))
def PAD(t, inst, pitch, dur, vel, pan=0.0, attack=1.2, release=1.0): EV.append(dict(t=t, inst=inst, pitch=pitch, dur=dur, vel=vel, pan=pan, attack=attack, release=release))
CH = {'Dm': ('D3', ['A3', 'D4', 'F4']), 'Bb': ('Bb2', ['F3', 'Bb3', 'D4']), 'F': ('F2', ['C4', 'F4', 'A4']), 'C': ('C3', ['G3', 'C4', 'E4']),
      'Gm': ('G2', ['D3', 'G3', 'Bb3']), 'A': ('A2', ['E3', 'A3', 'C#4']), 'Am': ('A2', ['E3', 'A3', 'C4']), 'Dsus': ('D3', ['A3', 'D4', 'E4'])}
# quiet windows: the lit quotations (music out, hum alone), from the page's lit events
LIT = sorted(evs('lit')); PENS = sorted(evs('pen'))
QUIET = []
for a in LIT:
    b = next((p for p in PENS if p > a), a + 4)
    QUIET.append((a - 0.5, b + 0.6))
def quiet(t): return any(a <= t <= b for a, b in QUIET)
def bars(t0, t1, prog, vel=.34, pan=-.1, pattern=(0, 1, 2), up=False):
    """3/4 broken chords: bass on 1, two upper notes on 2 and 3; skips notes inside the quiet windows"""
    i = 0; t = t0
    while t < t1 - 0.2:
        bass, up3 = CH[prog[i % len(prog)]]
        for k, nb in enumerate(pattern):
            tb = t + k * BEAT
            if tb >= t1 or quiet(tb): continue
            if k == 0: P(tb, bass, BAR * 1.1, vel * 1.05, pan - .1)
            else: P(tb, up3[(nb + (1 if up and i % 2 else 0)) % 3], BEAT * 1.8, vel * (0.9 if k == 1 else 0.82), pan + .15 * (k - 1.5))
        i += 1; t += BAR
    return t

# the first note, with the light
P(0.62, 'D5', 4.0, .36, .15); P(0.62, 'A5', 3.0, .32, .3, 'glass', .55)
# A. the map and the claims (Dm Bb F C), very soft
bars(T['n01'] - 0.2, T['n08'] - 1.0, ['Dm', 'Bb', 'F', 'C'], .26)
for k in ('n04', 'n05', 'n06'): P(T[k], 'D6', 2.0, .32, .3 * (1 if k != 'n05' else -1), 'glass', .45)
# B. claim 1: Gadaa, the squadrons, the kingdoms (Dm Gm Bb A), cello pad underneath
tB = bars(T['n08'] - 0.4, E['n15'] + 0.6, ['Dm', 'Gm', 'Bb', 'A', 'Dm', 'Gm', 'F', 'A'], .30, up=True)
for t0 in np.arange(T['n08'] - 0.4, E['n15'] - 2, BAR * 4):
    if not any(a - 3 < t0 < b for a, b in QUIET): PAD(t0, 'cellos', 'D3', BAR * 4, .24, -.3)
P(T['n09'] + 0.2, 'A5', 6.0, .34, .25, 'vibraphone_bowed', .6)          # the cycle turning
# C. claim 2: gabbaro, then the symmetry, strings swelling (Gm Dm Bb A)
bars(T['n16'] - 0.3, E['n23'] + 0.8, ['Gm', 'Dm', 'Bb', 'A'], .30)
for pitch, inst, pan, v in [('G3', 'cellos', -.35, .26), ('D4', 'violas', -.1, .24), ('Bb4', 'violins', .25, .22)]:
    PAD(T['n20'], inst, pitch, T['n21'] + 3 - T['n20'], v, pan, attack=2.0, release=.6)
for pitch, inst, pan, v in [('D3', 'cellos', -.35, .30), ('A3', 'violas', -.1, .28), ('F4', 'violins', .25, .26), ('D5', 'violins', .4, .22)]:
    PAD(T['n22'], inst, pitch, E['n23'] + 1.2 - T['n22'], v, pan, attack=1.6, release=1.4)
PAD(T['n22'], 'contrabass', 'D2', E['n23'] + 1.0 - T['n22'], .3, 0, attack=1.6, release=1.4)
# D. claim 3: the ruler, single notes on a D pedal, one per bar
t = T['n24'] - 0.2; i = 0
while t < E['n26'] + 0.5:
    if not quiet(t): P(t, ['D3', 'A3', 'F4', 'E4', 'D4', 'A3'][i % 6], BAR * 1.4, .28, .15 * (i % 2 * 2 - 1))
    t += BAR; i += 1
PAD(T['n24'], 'cellos', 'D2', E['n26'] - T['n24'], .2, -.2, attack=2.5, release=1.5)
# E. the source: one voice, sparse
for j, n in enumerate(['A4', 'F4', 'E4', 'D4', 'E4', 'C4']): P(T['n27'] + j * BAR * 1.5, n, BAR * 1.4, .24, .2)
# F. the whole table: the chord, the theme on the index, then the light goes off
for p in ['D2', 'A2', 'D3', 'F3', 'A3', 'D4']: P(T['n29'], p, 5.0, .34, 0)
for pitch, inst, pan, v in [('D3', 'cellos', -.3, .30), ('A3', 'violas', -.1, .28), ('F4', 'violins', .25, .26), ('A4', 'violins', .4, .22)]:
    PAD(T['n29'], inst, pitch, E['n31'] + 0.6 - T['n29'], v, pan, attack=1.4, release=1.6)
for j, n in enumerate(['F4', 'A4', 'D5', 'C5', 'A4', 'G4', 'F4', 'E4', 'D4']): P(T['n30'] - 0.4 + j * BEAT * 1.5, n, BEAT * 2.4, .3, .15 * (j % 2 * 2 - 1))
P(T['n30'] - 0.4, 'D6', 3.0, .36, .25, 'glass', .55)
OFF = [e for e in evs('switch') if e > 10][0]
P(OFF + 0.35, 'D2', 6.0, .42, 0); P(OFF + 0.35, 'A5', 5.0, .3, .2, 'vibraphone_bowed', .5)
mus = S.render(EV, dur=DUR + 0.5, master=False)
mus = mus[:N] if len(mus) >= N else np.pad(mus, ((0, N - len(mus)), (0, 0)))
mus = S.room(mus, size=.55, mix=.22)
gate = np.ones(N)
for a, b in QUIET: gate *= 1 - 0.9 * (seg(tt, a, a + 0.4) * (1 - seg(tt, b - 0.1, b + 0.5)))
gate *= 1 - seg(tt, OFF - 0.05, OFF + 0.05) * (1 - seg(tt, OFF + 0.3, OFF + 0.35))   # cut with the switch, the last note after it
gate *= 1 - 0.4 * seg(tt, T['n29'] - 1, T['n29'])   # the whole-table chord stays under the last lines
music += (mus * gate[:, None]).astype(np.float32)

# ---------------- foley ----------------
def glass_tap(v=1.0, pitch=1.0):
    d = .5; x = clack(1.6 * pitch, v); x = np.pad(x, (0, int(d * SR) - len(x)))
    ring_ = sum(a * np.sin(2 * np.pi * f * pitch * t_(d)) * env_exp(d, tau) for f, a, tau in [(3150, .25, .09), (5230, .15, .05), (1870, .12, .12)])
    return norm(x * .8 + ring_ * .5) * v
def paper(d=.45, v=1.0):
    x = bp(noise(d), 1800, 7000) * np.sin(np.pi * np.linspace(0, 1, int(round(d * SR)))) ** 1.5
    return norm(x) * v
def tick(v=1.0, f=2200):
    d = .05; x = bp(noise(d), 2500, 9000) * env_exp(d, .003) + np.sin(2 * np.pi * f * t_(d)) * env_exp(d, .006) * .4
    return norm(x) * v
def starter(v=1.0):
    d = .07; x = hp(noise(d), 800) * env_exp(d, .006) + np.sin(2 * np.pi * 900 * t_(d)) * env_exp(d, .01) * .5
    return norm(x) * v
def switch(v=1.0):
    d = .12; x = bp(noise(d), 600, 5000) * env_exp(d, .008) + lp(noise(d), 300) * env_exp(d, .03) * .6
    return norm(x) * v
def pen(d=.35, v=1.0):
    x = bp(noise(d), 2500, 6500) * (1 + .5 * np.sin(2 * np.pi * 37 * t_(d))) * np.sin(np.pi * np.linspace(0, 1, int(round(d * SR)))) ** .6
    return norm(x) * v

for e in EVJ:
    k, t0 = e['type'], e['t']
    if k == 'switch': add(foley, switch(.9), t0, .4, -.1)
    elif k == 'starter': add(foley, starter(.4), t0, .4, .3)
    elif k == 'loupe': add(foley, glass_tap(1.0), t0 - 0.02, .42, .1)
    elif k == 'push': add(foley, whoosh(1.2, .6), t0, .26, 0)
    elif k == 'lift': add(foley, glass_tap(.45, 1.2), t0, .22, .1); add(foley, whoosh(.5, .5), t0, .2, -.2)
    elif k == 'sweep': add(foley, paper(.9, .7), t0, .2, rng.uniform(-.4, .4))
    elif k == 'plate': add(foley, tick(.8, 1500), t0, .3, .25)
    elif k == 'pen': add(foley, pen(.35, 1.0), t0, .36, -.15)
    elif k == 'lit': add(foley, paper(1.3, .75), t0, .2, .25)
    elif k == 'tick': add(foley, tick(.7), t0, .22, .2)
    elif k == 'rtick': add(foley, tick(.55, 2600), t0, .16, -.1)
    elif k == 'index':
        for j in range(6): add(foley, paper(.35, .6), t0 + 0.6 + j * 0.3, .16, .3)

# ---------------- beds ----------------
hum = sum(a * np.sin(2 * np.pi * f * tt + p) for f, a, p in [(100, .5, 0), (200, .35, 1), (300, .2, 2), (400, .12, 3), (1200, .03, 0)])
hum = hum * (1 + .1 * np.sin(2 * np.pi * .7 * tt)) + bp(noise(DUR + .5)[:N], 3000, 8000) * .05
on = seg(tt, 0.55, 0.9) * (1 - seg(tt, OFF - 0.02, OFF + 0.02))
room = lp(noise(DUR + .5)[:N], 400) * 0.25
bedm = (hum * on * .05 + room * .02).astype(np.float32)
beds[:, 0] += bedm; beds[:, 1] += np.roll(bedm, 600)

# ---------------- voice ----------------
for ln in LINES:
    x, sr = sf.read(os.path.join(HERE, 'voices', ln['id'] + '.wav'), dtype='float32')
    if x.ndim > 1: x = x.mean(1)
    x = soxr.resample(x, sr, SR)
    x = compress(x / max(1e-6, np.abs(x).max()) * .9, thr=.22, ratio=3.0)
    x = hp(x, 70)
    add(voice, x.astype(np.float32), ln['t0'], 1.0, 0)

# ---------------- mix ----------------
def rms(x): return float(np.sqrt(np.mean(x ** 2)) + 1e-12)
vo = voice.mean(1); env = np.convolve(np.abs(vo) > .02, np.ones(int(.3 * SR)) / (.3 * SR), 'same'); env = np.clip(env * 3, 0, 1)
duck = 1 - 0.42 * env
vr = rms(voice[np.abs(voice).max(1) > .01])
mr = rms(music[np.abs(music).max(1) > .005])
music *= (vr / mr) * 10 ** (-10 / 20)
music *= duck[:, None].astype(np.float32)
foley *= (vr / max(rms(foley[np.abs(foley).max(1) > .01]), 1e-6)) * 10 ** (-13 / 20)
beds *= (vr / max(rms(beds[np.abs(beds).max(1) > .002]), 1e-6)) * 10 ** (-25 / 20)
from scipy.signal import butter, sosfilt
hpf = butter(4, 38, 'high', fs=SR, output='sos')
for x in (music, foley, beds): x[:] = sosfilt(hpf, x, axis=0)
mix = music + foley + beds + voice
pk0 = np.abs(mix).max(); lvl = rms(mix)
ceil = min(pk0, lvl * 10 ** (11.5 / 20))
mix = np.stack([limit(mix[:, 0], ceil), limit(mix[:, 1], ceil)], 1).astype(np.float32)
peak = np.abs(mix).max(); mix *= .89 / peak
os.makedirs(os.path.join(HERE, 'out', 'stems'), exist_ok=True)
for nm, x in (('music', music), ('foley', foley), ('beds', beds), ('voice', voice)): sf.write(os.path.join(HERE, 'out', 'stems', nm + '.wav'), (x / peak * .89).astype(np.float32), SR)
sf.write(os.path.join(HERE, 'mix.wav'), mix.astype(np.float32), SR)
print('mix written', round(len(mix) / SR, 2), 's; peak', round(float(peak), 3))
print('\n'.join(S.credits(sorted({e[1] if isinstance(e, tuple) else e['inst'] for e in EV}))))
