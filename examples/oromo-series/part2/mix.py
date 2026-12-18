"""Score, foley, beds and voice for The Record, Part 2: The Law -> mix.wav (+ out/stems/*.wav).
Reads timeline.js (voice line starts, from tools/timeline.py), events.json (from the page: loupe, paper, pen, ticks)
and voices/*.wav. Usage: LIB=<library> python mix.py
Score: 66 BPM in 3/4, D minor. Upright piano (VSCO 2 CE), a string section (VSCO 2 CE), glass and bowed vibraphone (VCSL).
The music drops out for every lit quotation and comes back on the next bar; strings join for the symmetry section;
a bowed note for every grade the marker climbs, strings joining stage by stage through the election;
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
      'Gm': ('G2', ['D3', 'G3', 'Bb3']), 'A': ('A2', ['E3', 'A3', 'C#4']), 'Am': ('A2', ['E3', 'A3', 'C4'])}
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
TICKS = sorted(evs('tick'))
VERD = [x for x in TICKS if T['n18'] - 0.5 <= x <= E['n18'] + 0.5]          # the four verdicts
LIMS = [x for x in TICKS if T['n29'] - 0.5 <= x <= E['n31'] + 0.5]          # the author's weaknesses
PLATES = sorted(evs('plate'))
BRANCH = [x for x in PLATES if T['n22'] - 0.5 <= x <= E['n22'] + 0.5]       # three branches
CONF = [x for x in PLATES if T['n27'] - 0.5 <= x <= E['n27'] + 0.5]         # regions, halves, nation
TITLE = evs('title')[0]; INDEX = evs('index')[0]
OFF = [e for e in evs('switch') if e > 10][0]
# the light, then the maxim: piano alone
P(0.62, 'D5', 4.0, .34, .15); P(0.62, 'A5', 3.0, .3, .3, 'glass', .5)
bars(T['n01'] - 0.2, E['n04'] - 0.5, ['Dm', 'Bb', 'F', 'C'], .24)
# the title: a chord and the glass
for p in ['D3', 'A3', 'D4', 'F4']: P(TITLE, p, 4.5, .32, 0)
P(TITLE, 'D6', 3.0, .34, .25, 'glass', .55)
PAD(TITLE, 'cellos', 'D3', T['n05'] + 2 - TITLE, .2, -.3, attack=0.8, release=1.5)
# 1. an unwritten constitution
bars(T['n05'] - 0.2, E['n08'] + 0.6, ['Dm', 'Gm', 'Bb', 'A'], .25)
PAD(T['n07'], 'cellos', 'D2', E['n08'] + 1.0 - T['n07'], .18, -.25, attack=2.0, release=1.5)
# 2. above everyone: a low pedal, the strings hold
PAD(T['n09'], 'contrabass', 'D2', E['n10'] + 1.0 - T['n09'], .22, 0, attack=2.0, release=1.4)
PAD(T['n09'] + 1.5, 'violas', 'A3', E['n10'] + 0.8 - T['n09'] - 1.5, .18, -.1, attack=2.0, release=1.4)
bars(T['n10'] - 0.2, E['n10'] + 0.6, ['Dm', 'Bb', 'C', 'Dm'], .24)
# 3. the assembly: the theme in F, then darker for the cost
bars(T['n11'] - 0.3, E['n15'] + 0.4, ['F', 'C', 'Dm', 'Bb', 'F', 'C', 'Gm', 'A'], .26, up=True)
PAD(T['n16'], 'cellos', 'A2', E['n16'] + 1.2 - T['n16'], .22, -.25, attack=1.0, release=1.5)
for j, n in enumerate(['A3', 'G3', 'F3', 'E3']): P(T['n16'] + 0.4 + j * BAR, n, BAR * 1.3, .22, .2)
# 4. accountability: a note for each verdict, rising
bars(T['n17'] - 0.2, E['n19'] + 0.6, ['Dm', 'Bb', 'Gm', 'A'], .23)
for v, p in zip(VERD, ['A4', 'C5', 'D5', 'F5']): P(v, p, 2.2, .32, .2, 'vibraphone_bowed', .7)
# 5. separated powers: the strings join, one voice per branch
bars(T['n20'] - 0.3, E['n24'] + 0.8, ['Dm', 'C', 'Bb', 'A'], .24)
for s_, (inst, p, pan, v) in zip(BRANCH, [('cellos', 'D3', -.35, .24), ('violas', 'A3', -.1, .22), ('violins', 'F4', .25, .2)]):
    PAD(s_, inst, p, E['n23'] + 1.0 - s_, v, pan, attack=1.5, release=1.4)
# 6. a nation of assemblies: glass climbs the pyramid, the strings bloom for the confederation
bars(T['n25'] - 0.3, E['n28'] + 0.6, ['Gm', 'Dm', 'Bb', 'A'], .25)
for k, x in enumerate(sorted(evs('rtick'))): P(x, ['D5', 'E5', 'F5', 'G5', 'A5'][k % 5], 1.2, .2, .3, 'glass', .4)
for s_, (inst, p, pan, v) in zip(CONF, [('cellos', 'D3', -.3, .22), ('violas', 'F3', -.05, .2), ('violins', 'A4', .3, .2)]):
    PAD(s_, inst, p, E['n27'] + 0.8 - s_, v, pan, attack=1.2, release=1.4)
# 7. the author's limits: one voice, a soft note per weakness
for j, n in enumerate(['A4', 'F4', 'E4', 'D4', 'E4', 'C4', 'D4', 'A3']): P(T['n29'] + j * BAR * 1.5, n, BAR * 1.4, .23, .2)
for x, p in zip(LIMS, ['D4', 'E4', 'F4', 'E4', 'D4']): P(x, p, 1.8, .14, -.2, 'vibraphone_bowed', .5)
# the whole table: the chord, the theme, then the light goes off
for p in ['D2', 'A2', 'D3', 'F3', 'A3', 'D4']: P(INDEX, p, 5.0, .32, 0)
for inst, p, pan, v in [('cellos', 'D3', -.3, .28), ('violas', 'A3', -.1, .26), ('violins', 'F4', .25, .24), ('violins', 'A4', .4, .2)]:
    PAD(INDEX, inst, p, E['n33'] + 0.6 - INDEX, v, pan, attack=1.4, release=1.6)
for j, n in enumerate(['F4', 'A4', 'D5', 'C5', 'A4', 'G4', 'F4', 'E4', 'D4']): P(INDEX + 1.0 + j * BEAT * 1.5, n, BEAT * 2.4, .28, .15 * (j % 2 * 2 - 1))
P(OFF + 0.35, 'D2', 6.0, .4, 0); P(OFF + 0.35, 'A5', 5.0, .28, .2, 'vibraphone_bowed', .5)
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
def whip(v=1.0):
    d = .25; x = hp(noise(d), 1500) * env_exp(d, .012) + lp(noise(d), 200) * env_exp(d, .05) * .7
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
    elif k == 'whip': add(foley, whip(.9), t0, .3, .1)
    elif k == 'title': add(foley, glass_tap(.7, .8), t0, .3, 0)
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
