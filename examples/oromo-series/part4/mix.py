"""Score, foley, beds and voice for The Record, Part 4: The Myths -> mix.wav (+ out/stems/*.wav).
Reads timeline.js (voice line starts, from tools/timeline.py), events.json (from the page: loupe, paper, pen, ticks)
and voices/*.wav. Usage: LIB=<library> python mix.py
Score: 66 BPM in 3/4, G minor. Upright piano (VSCO 2 CE), a string section (VSCO 2 CE), glass and bowed vibraphone (VCSL).
The music drops out for every lit quotation and comes back on the next bar; each verdict in the ledger gets a glass note,
the way in warms to B-flat, the limits darken, and the Mongol comparison is set row by row, glass for one column and
vibraphone for the other; the end is one low note after the light goes off."""
import sys, os, json, re
import numpy as np, soundfile as sf, soxr
HERE = os.path.dirname(os.path.abspath(__file__))
LIB = os.environ.get('LIB') or '/home/user/lemo-opuscar'
sys.path.insert(0, LIB)
from core.audio import sampler as S
from core.audio.sfx import SR, add, noise, bp, lp, hp, env_exp, t_, norm, compress, clack, whoosh, limit

import subprocess
TL = json.loads(subprocess.run(['node', '--input-type=module', '-e',
    'const m = await import(process.argv[1]); console.log(JSON.stringify({T: m.T, E: m.E, DUR: m.DUR, LINES: m.LINES}))',
    'file://' + os.path.join(HERE, 'timeline.js')], capture_output=True, text=True, check=True).stdout)
T, E, DUR, LINES = TL['T'], TL['E'], TL['DUR'], TL['LINES']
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
CH = {'Gm': ('G2', ['D3', 'G3', 'Bb3']), 'Eb': ('Eb2', ['Bb3', 'Eb4', 'G4']), 'Bb': ('Bb2', ['F3', 'Bb3', 'D4']),
      'F': ('F2', ['C4', 'F4', 'A4']), 'Cm': ('C3', ['G3', 'C4', 'Eb4']), 'D': ('D2', ['A3', 'D4', 'F#4']), 'Dm': ('D3', ['A3', 'D4', 'F4'])}
# quiet windows: the lit quotations (music out, hum alone)
LIT = sorted(evs('lit')); PENS = sorted(evs('pen'))
QUIET = []
for a in LIT:
    b = next((p for p in PENS if p > a), a + 4)
    QUIET.append((a - 0.5, b + 0.6))
def quiet(t): return any(a <= t <= b for a, b in QUIET)
def bars(t0, t1, prog, vel=.30, pan=-.1, up=False):
    i = 0; t = t0
    while t < t1 - 0.2:
        bass, up3 = CH[prog[i % len(prog)]]
        for k in range(3):
            tb = t + k * BEAT
            if tb >= t1 or quiet(tb): continue
            if k == 0: P(tb, bass, BAR * 1.1, vel * 1.05, pan - .1)
            else: P(tb, up3[(k + (1 if up and i % 2 else 0)) % 3], BEAT * 1.8, vel * (0.9 if k == 1 else 0.82), pan + .15 * (k - 1.5))
        i += 1; t += BAR
    return t
TITLE = evs('title')[0]; INDEX = evs('index')[0]
OFF = [e for e in evs('switch') if e > 10][0]
VERD = sorted(evs('verdict')); MONG = sorted(evs('rtick')); ORO = sorted(evs('plate'))
# the three stories: piano alone
bars(T['n01'] - 0.2, E['n04'] - 0.5, ['Gm', 'Eb', 'Cm', 'D'], .24)
# the title: a chord and the cellos
for p in ['G1', 'D2', 'G2', 'Bb2', 'D3']: P(TITLE, p, 4.0, .3, 0)
PAD(TITLE, 'cellos', 'G2', T['n05'] + 2 - TITLE, .2, -.3, attack=0.8, release=1.5)
# 1. before 1522: a walking theme over a pedal; the Adal war darker
bars(T['n05'] - 0.2, E['n10'] + 0.4, ['Gm', 'Eb', 'Bb', 'F'], .25, up=True)
PAD(T['n05'], 'contrabass', 'G1', E['n08'] + 1.0 - T['n05'], .18, 0, attack=2.0, release=1.4)
bars(T['n11'] - 0.3, E['n12'] + 0.4, ['Cm', 'Gm', 'D', 'Gm'], .25)
PAD(T['n11'], 'cellos', 'C3', E['n11'] + 1.0 - T['n11'], .2, -.3, attack=1.2, release=1.4)
# 2. a way in: warmer, to B-flat; strings for "equally Oromo" and for "both directions"
bars(T['n13'] - 0.3, E['n21'] + 0.4, ['Bb', 'F', 'Gm', 'Eb'], .25, up=True)
PAD(T['n18'], 'cellos', 'Bb2', E['n18'] + 1.0 - T['n18'], .2, -.3, attack=1.6, release=1.4)
PAD(T['n18'] + 0.8, 'violas', 'F3', E['n18'] + 0.6 - T['n18'], .17, .1, attack=1.6, release=1.4)
for inst, p, pan, v in [('cellos', 'Bb2', -.3, .22), ('violas', 'D3', -.05, .2), ('violins', 'F4', .3, .18)]:
    PAD(T['n22'], inst, p, E['n22'] + 1.2 - T['n22'], v, pan, attack=1.0, release=1.6)
# 3. the limits: darker, a pedal and a falling line
bars(T['n23'] - 0.3, E['n26'] + 0.4, ['Gm', 'Cm', 'D', 'Gm'], .24)
PAD(T['n23'], 'contrabass', 'D2', E['n26'] + 1.2 - T['n23'], .22, 0, attack=1.4, release=1.6)
for j, n in enumerate(['D4', 'C4', 'Bb3', 'A3', 'G3', 'F#3']): P(T['n26'] + 0.4 + j * BAR, n, BAR * 1.3, .2, .2)
# 4. the mirror: sparse; glass for the Mongols column, bowed vibraphone for the Oromo column
bars(T['n27'] - 0.3, E['n32'] + 0.4, ['Dm', 'Bb', 'Gm', 'D'], .2)
for x, p in zip(MONG, ['D5', 'F5', 'A5', 'D6', 'C6', 'A5', 'F5']): P(x, p, 1.2, .16, .3, 'glass', .35)
for x, p in zip(ORO, ['D4', 'F4', 'A4', 'D5', 'C5', 'A4', 'G4']): P(x, p, 1.8, .15, -.25, 'vibraphone_bowed', .5)
PAD(T['n32'], 'cellos', 'D3', E['n32'] + 1.0 - T['n32'], .2, -.3, attack=1.6, release=1.4)
# each verdict written into the ledger: one low note under the glass
for x in VERD: P(x, 'G2', BAR * 1.2, .26, 0)
# the whole table: the chord, the theme, then the light goes off
for p in ['G1', 'D2', 'G2', 'Bb2', 'D3', 'G3']: P(INDEX, p, 5.0, .32, 0)
for inst, p, pan, v in [('cellos', 'G2', -.3, .28), ('violas', 'D3', -.1, .26), ('violins', 'Bb3', .25, .24), ('violins', 'D4', .4, .2)]:
    PAD(INDEX, inst, p, E['n34'] + 0.6 - INDEX, v, pan, attack=1.4, release=1.6)
for j, n in enumerate(['Bb3', 'D4', 'G4', 'F4', 'D4', 'C4', 'Bb3', 'A3', 'G3']): P(INDEX + 1.0 + j * BEAT * 1.5, n, BEAT * 2.4, .28, .15 * (j % 2 * 2 - 1))
P(OFF + 0.35, 'G1', 6.0, .4, 0); P(OFF + 0.35, 'D5', 5.0, .28, .2, 'vibraphone_bowed', .5)
mus = S.render(EV, dur=DUR + 0.5, master=False)
mus = mus[:N] if len(mus) >= N else np.pad(mus, ((0, N - len(mus)), (0, 0)))
mus = S.room(mus, size=.55, mix=.22)
gate = np.ones(N)
for a, b in QUIET: gate *= 1 - 0.9 * (seg(tt, a, a + 0.4) * (1 - seg(tt, b - 0.1, b + 0.5)))
gate *= 1 - seg(tt, OFF - 0.05, OFF + 0.05) * (1 - seg(tt, OFF + 0.3, OFF + 0.35))   # cut with the switch, the last note after it
gate *= 1 - 0.4 * seg(tt, INDEX - 1, INDEX)   # the whole-table chord stays under the last lines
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
    elif k == 'verdict': add(foley, glass_tap(.6, .9), t0, .3, -.1); add(foley, pen(.3, .8), t0 + 0.05, .3, -.15)
    elif k == 'title': add(foley, glass_tap(.7, .8), t0, .3, 0)
    elif k == 'print': add(foley, paper(1.1, .9), t0, .3, .3); add(foley, paper(.5, .6), t0 + 0.55, .18, .25)
    elif k == 'unprint': add(foley, paper(.9, .8), t0, .22, .35)
    elif k == 'mark': add(foley, pen(.5, .9), t0, .26, -.1)
    elif k == 'join': add(foley, tick(.5, 1900), t0, .14, .2)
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
