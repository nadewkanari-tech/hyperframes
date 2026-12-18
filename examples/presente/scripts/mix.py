"""Score, sound and voices for Presente. Writes assets/audio/presente-mix.wav (48 kHz stereo); scripts/finish.sh sets it
to -14 LUFS and writes presente-mix.mp3. Run with the Lemo-Opuscar audio environment:
   /home/user/lemo-opuscar/.venv/bin/python scripts/mix.py
Music: no tune to lean on. Low strings and organ pedal hold a drone on D, a tremolo cluster rises under the fear, and a
far, slightly flat bugle call (muted trumpet) is the Italian roll call: it opens the film, comes back when the dead
stand in rows, and closes it. Sound: rain and thunder outside, the lantern and boots on rock, the iron gate, the
ledger's paper and pen, three knocks on a door, a heartbeat, and the dead answering in many voices.
Voice: Kokoro bm_lewis (voices/v*.wav) at the times in scripts/vo.json; the chorus from voices/g*.wav (scripts/ghosts.py)."""
import os, sys, json
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); LIB = os.environ.get('LIB') or '/home/user/lemo-opuscar'; sys.path.insert(0, LIB)
import numpy as np, soundfile as sf, soxr
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from core.audio import sampler as S, sfx as X
from core.audio.sfx import SR, add, limit, noise, bp, lp, hp, env_exp, t_, norm, whoosh, brown, compress

X._rng = np.random.default_rng(45); S.seed(45); R = np.random.default_rng(19)
CUE = json.load(open(os.path.join(HERE, 'scripts', 'cues.json')))
DUR = CUE['total']; N = int(round(DUR * SR)); PAD = SR * 8
mus = np.zeros((N + PAD, 2), np.float32); fx = np.zeros((N + PAD, 2), np.float32); amb = np.zeros((N + PAD, 2), np.float32)
USED = set()
def Sn(inst, note, t, dur, v, pan=0, g=1.0, buf=None, **kw): USED.add(inst); add(mus if buf is None else buf, S.note(inst, note, dur, v, **kw), t, g, pan)
def Hit(inst, var, t, v, pan=0, g=1.0, buf=None): USED.add(inst); add(mus if buf is None else buf, S.hit(inst, var, v), t, g, pan)
def fadeio(x, a=1.0, b=1.0):
    d = len(x) / SR; tm = t_(d)[:len(x)]; return x * np.minimum(1, tm / a) * np.minimum(1, (d - tm) / b)

# ---------------------------------------------------------------- sounds, all procedural
def rainbed(d, v=1.0):
    x = bp(noise(d), 900, 9000) * .6 + bp(brown(d), 120, 900) * .5
    for c in R.uniform(0, d, int(d * 90)):
        i = int(c * SR); k = np.exp(-np.arange(300) / 40) * R.uniform(.2, 1); x[i:i + 300] += (hp(noise(300 / SR), 2500) * k)[:len(x) - i] * 1.2
    return norm(fadeio(x, 1.5, 1.5)) * v
def thunder(v=1.0, d=5.0):
    tm = t_(d); x = lp(brown(d), 160) * np.exp(-tm / 1.6) * (1 + .8 * np.sin(2 * np.pi * 1.3 * tm) ** 2)
    crack = hp(noise(d), 1200) * np.exp(-tm / .09)
    return norm(x + crack * .35) * v
def wind(d, v=1.0, lo=150, hi=900):
    tm = t_(d); return norm(fadeio(bp(brown(d), lo, hi) * (.5 + .5 * np.sin(2 * np.pi * .11 * tm + 1) ** 2), 1.5, 1.5)) * v
def lantern(d, v=1.0):   # a kerosene flame: soft roar, a few ticks
    x = bp(brown(d), 90, 500)
    for c in R.uniform(0, d, int(d * 3)): i = int(c * SR); x[i:i + 400] += (hp(noise(400 / SR), 2000) * np.exp(-np.arange(400) / 50))[:len(x) - i] * 2
    return norm(fadeio(x, .5, .5)) * v
def rockstep(v=1.0):
    d = .16; return norm(lp(noise(d), 900) * env_exp(d, .025) + bp(noise(d), 1500, 5000) * env_exp(d, .008) * .5) * v
def gate(v=1.0):   # an iron gate dragged on its hinge
    d = 2.2; tm = t_(d); f = 210 + 90 * np.sin(np.pi * tm / d) + 25 * np.sin(2 * np.pi * 7 * tm)
    x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * .3 + np.sin(2 * np.pi * np.cumsum(f * 2.01) / SR) * .4
    return norm(bp(x, 300, 3000) * np.sin(np.pi * tm / d) ** .6 * (.6 + .4 * np.sin(2 * np.pi * 3.1 * tm) ** 2)) * v
def knock(v=1.0):   # a knuckle on heavy wood, in a stone hall
    d = .5; tm = t_(d)
    body = sum(np.sin(2 * np.pi * f * tm) * np.exp(-tm / dc) * a for f, dc, a in [(95, .09, 1), (180, .05, .6), (410, .025, .35)])
    return norm(body + lp(noise(d), 1400) * np.exp(-tm / .012) * .8) * v
def paper(v=1.0):
    d = .6; tm = t_(d); return norm(bp(noise(d), 700, 6500) * np.sin(np.pi * tm / d) ** 2 * (.5 + .5 * np.sin(tm * 55) ** 2)) * v
def pen(d=1.2, v=1.0):   # nib on paper
    tm = t_(d); return norm(bp(noise(d), 2500, 8000) * (.3 + .7 * (np.sin(tm * 2 * np.pi * 4.5) > 0)) * np.sin(np.pi * tm / d) ** .5) * v
def whisper(d, v=1.0):   # breath shaped like speech: noise through moving formants
    tm = t_(d); x = noise(d); out = np.zeros_like(x)
    for lo, hi, r in [(500, 1100, 3.1), (1300, 2600, 4.7), (2800, 5200, 6.3)]:
        out += bp(x, lo, hi) * (.4 + .6 * np.abs(np.sin(2 * np.pi * r * tm + R.random() * 6)))
    return norm(fadeio(out * (np.sin(2 * np.pi * 2.3 * tm) > -.3), .2, .3)) * v
def drone(d, v=1.0, f=36.7):
    tm = t_(d); x = sum(np.sin(2 * np.pi * f * r * tm + p) * a for r, a, p in [(1, 1, 0), (1.006, .8, 1), (2, .4, 2), (3.02, .2, 0)])
    return norm(fadeio(x * (.8 + .2 * np.sin(2 * np.pi * .07 * tm)), 3, 3)) * v
def riser(d, v=1.0):   # a reversed swell that ends on the cut
    tm = t_(d); return norm(bp(noise(d), 600, 7000) * (tm / d) ** 3) * v

# the roll call: a bugle "assembly" figure, muted, far and slightly flat
BUGLE = [('G4', 0, .3), ('C5', .35, .3), ('E5', .7, .3), ('G5', 1.05, .7), ('E5', 1.85, .3), ('G5', 2.2, 1.1)]
def bugle(t0, v=.32, g=.12, pan=.35, flat=-0.35):
    for n, s, l in BUGLE: Sn('trumpet_mute', S.midi(n) + flat if hasattr(S, 'midi') else n, t0 + s, l, v, pan, g)

# ---------------------------------------------------------------- whole-film beds
add(amb, rainbed(48.0, 1), 0, .07, 0)                 # storm: title to the gate
add(amb, rainbed(14.0, .6), 47.0, .03, 0)             # rain heard from inside
add(amb, wind(42, .8, 120, 700), 48.0, .03, -.2)      # wind round the fort at night
add(amb, wind(20, .5, 200, 1200), 89.6, .03, .2)      # dawn wind
add(mus, drone(88, 1, 36.7), 0, .06, 0)               # D1 drone until dawn
add(mus, drone(10, 1, 36.7), 108.0, .07, 0)

# ---------------------------------------------------------------- 0-10.6 title: storm on the amba, the far bugle
for L in CUE['lightning']: add(amb, thunder(1, 5.5), L + .25, .22, R.uniform(-.3, .3))
Sn('cellos', 'D2', 0.2, 10.2, .32, 0, .16, attack=3.0); Sn('contrabass', 'D1', 0.4, 10.0, .3, 0, .14, attack=3.0)
bugle(2.6)
Sn('violins_trem', 'Eb6', 3.6, 6.0, .2, .3, .04, attack=2.5)
# 10.6-23.4 village, herdboy: a held fifth, a lone harp harmonic
Sn('violas', 'A2', 10.4, 13.0, .24, -.1, .08, attack=2.0); Sn('cellos', 'D2', 10.6, 13.0, .26, 0, .12, attack=2.0)
for t in [12.0, 16.4, 19.8, 22.6]: Sn('harp', 'D5', t, 2.0, .26, .3, .1)
for t in [18.0, 20.6]: add(amb, X.ding(.3), t, .004, .5)   # a goat bell, far
# 23.4-35.4 Dawit, the climb: lantern, boots on rock, the strings start to lean
add(fx, lantern(12.0, 1), 23.4, .03, .1)
for k in range(int(5.6 / .55)): add(fx, rockstep(R.uniform(.7, 1)), 29.8 + k * .55 + R.uniform(-.04, .04), .05, (-1) ** k * .15)
Sn('cellos', 'Eb2', 29.6, 6.0, .28, 0, .12, attack=2.0)
Sn('violins_trem', 'D5', 30.4, 5.0, .18, .2, .04, attack=3.0); Sn('violins_trem', 'Eb5', 31.4, 4.0, .18, -.2, .04, attack=3.0)
# 35.4-48.8 Gebre at the gate: the gate, his warning over low organ
add(fx, gate(1), 35.6, .07, .3)
Sn('organ_pedal', 'D2', 36.0, 12.6, .3, 0, .05, attack=2.5); Sn('organ_soft', 'A2', 41.6, 7.0, .22, 0, .06, attack=2.0)
Sn('violin', 'Eb5', 44.6, 3.6, .22, -.2, .06, attack=1.5)
# 48.8-61 the office, the ledger
add(fx, X.creak(.8), 48.9, .05, -.3)
add(fx, paper(1), 54.7, .08, 0); add(fx, paper(.8), 55.4, .05, .1)
Sn('celesta' if False else 'glockenspiel', 'D6', 56.6, 1.6, .16, .2, .03)
Sn('contrabass', 'D1', 54.6, 6.0, .3, 0, .12, attack=1.5)
Hit('timpani', 0, 59.3, .32, 0, .12)                  # "Morto"
# 61-67.4 he reads the first name: everything thins out, a whisper
Sn('violins_trem', 'A5', 61.0, 6.4, .14, 0, .03, attack=2.5)
add(fx, whisper(1.4, 1), 66.2, .02, 0)
# 67.4 silence, then the knock
K = CUE['knocks']
add(fx, knock(1), K[0], .5, .05); add(fx, X.heartbeat(.8), K[0] + 1.0, .1, 0)
for j, k in enumerate(K[1:]): add(fx, knock(.95), k, .5, .05 - .05 * j)
add(fx, X.heartbeat(.9), K[2] + .9, .12, 0); add(fx, X.heartbeat(.9), K[2] + 1.8, .12, 0)
# 75-82.4 fog at the window; the men stand in rows. the bugle comes back, wrong
Sn('violins_trem', 'D5', 75.0, 7.6, .24, -.3, .06, attack=2.0); Sn('violins_trem', 'Eb5', 75.8, 6.8, .24, .3, .06, attack=2.0)
Sn('violins_trem', 'Ab5', 77.0, 5.6, .24, 0, .05, attack=1.5)
add(fx, riser(3.4, 1), 75.2, .05, 0)
Hit('gong2', 0, 78.6, .4, 0, .12); Sn('contrabass', 'D1', 78.6, 4.0, .5, 0, .2); add(fx, X.thump(1, 45), 78.6, .2, 0)
bugle(79.3, .3, .1, -.4, -.7)
# 82.4-89.9 he can't stop: heartbeat quickening, whispers, the answers
for k in range(8): add(fx, X.heartbeat(.9), 82.5 + k * .62, .11, 0)
for k in range(6): add(fx, whisper(R.uniform(.6, 1.2), 1), 82.8 + k * .7, .018, R.uniform(-.8, .8))
Sn('violins_trem', 'D6', 82.4, 7.0, .3, .2, .05, attack=1.0); Sn('cellos', 'Eb2', 82.4, 7.0, .4, 0, .12, attack=.5)
for t in CUE['chorus'][:2]: add(fx, X.thump(1, 50), t, .16, 0); Hit('sus_cymbal', 0, t - 1.0, .3, 0, .05)
# 89.9 dawn: everything stops but wind and a single bell
Sn('tubular_bells', 'D4', 90.2, 4.0, .3, -.3, .08)
Sn('organ_soft', 'D3', 91.0, 8.6, .18, 0, .05, attack=3.0); Sn('organ_soft', 'A3', 92.0, 7.6, .16, 0, .04, attack=3.0)
for k in range(5): add(fx, rockstep(.6), 90.6 + k * .7, .02, .3)
# 100.2-108.6 the last page: the pen writes his name by itself
add(fx, paper(.8), 100.4, .05, 0)
add(fx, pen(2.0, 1), 103.2, .05, 0); add(fx, pen(.9, 1), 107.0, .05, .05)
Sn('violin', 'Eb6', 102.6, 5.0, .2, .1, .05, attack=2.0); Sn('contrabass', 'D1', 102.0, 6.4, .3, 0, .1, attack=2.0)
Hit('gong2', 0, CUE['chorus'][2], .3, 0, .08)
# 108.6-119 the rows in the fog, Dawit among them; the bugle a last time; lightning to the end card
Sn('cellos', 'D2', 108.6, 10.4, .3, 0, .14, attack=3.0); Sn('violas', 'Eb3', 110.0, 9.0, .22, 0, .06, attack=3.0)
Sn('violins_trem', 'D6', 112.0, 7.0, .2, -.2, .04, attack=3.0)
bugle(113.6, .28, .09, .4, -.9)
add(fx, riser(2.2, 1), 116.8, .06, 0); add(fx, X.thump(1, 40), CUE['lightning'][-1], .3, 0)
Hit('gong', 0, CUE['lightning'][-1] + .05, .5, 0, .14)
Sn('contrabass', 'D1', 119.1, 4.6, .4, 0, .16)

# ---------------------------------------------------------------- the dead answering: many voices, pitched down, smeared, far
def ghost(path, semis, stretch=1.0):
    x, sr = sf.read(path, dtype='float32'); x = x.mean(1) if x.ndim > 1 else x
    x = soxr.resample(x, sr, int(SR * 2 ** (semis / 12) * stretch))   # played at SR: lower and slower
    return hp(lp(x, 4200), 120)
gv = np.zeros((N + PAD, 2), np.float32)
G = sorted(f for f in os.listdir(os.path.join(HERE, 'voices')) if f.startswith('g') and f.endswith('.wav') and f != 'g6.wav')
for ci, t in enumerate(CUE['chorus']):
    n = len(G) if ci < 2 else 3
    for j, f in enumerate(G[:n]):
        x = ghost(os.path.join(HERE, 'voices', f), R.uniform(-5, -2))
        add(gv, x, t + R.uniform(-.06, .18), .9 if j == 0 else .55, R.uniform(-.8, .8))
gv = S.room(gv, size=.9, mix=.55)

# ---------------------------------------------------------------- narration
VOT = json.load(open(os.path.join(HERE, 'scripts', 'vo.json')))
voice = np.zeros(N + PAD)
for k, at in VOT.items():
    x, sr = sf.read(os.path.join(HERE, 'voices', f'{k}.wav'), dtype='float32')
    if x.ndim > 1: x = x.mean(1)
    x = hp(soxr.resample(x, sr, SR), 80); s = int(at * SR); voice[s:s + len(x)] += x[:len(voice) - s]
voice = compress(voice, thr=.12, ratio=3.0, att=.003, rel=.12)
act = maximum_filter1d((np.abs(voice) > .01).astype(float), size=int(.25 * SR)); act = uniform_filter1d(act, size=int(.12 * SR))
vr = np.sqrt((voice[act > .5] ** 2).mean()); voice *= .12 / vr
gr = np.sqrt((gv[np.abs(gv).max(1) > .01] ** 2).mean()); gv *= .09 / gr
vs = S.room(np.stack([voice, voice], 1), size=.25, mix=.08)

# ---------------------------------------------------------------- mix
mus = S.room(mus, size=.8, mix=.35); fx = S.room(fx, size=.45, mix=.18)
for c_ in range(2):
    mid = bp(mus[:, c_], 300, 4000, 2); mus[:, c_] = (mus[:, c_] - .35 * mid * act) * (1 - .15 * act)
    amb[:, c_] *= 1 - .3 * act
mus *= 3.0; fx *= 2.6; amb *= 2.0
mrms = np.sqrt((mus[act > .5] ** 2).mean())
print('voice over music while speaking (dB):', round(20 * np.log10(.12 / mrms), 1))
mix = (mus + fx + amb + gv + vs)[:N]
for c_ in range(2): mix[:, c_] = hp(mix[:, c_], 30)
fade = np.clip((DUR - t_(DUR)[:N]) / 1.5, 0, 1) ** 1.3; mix *= fade[:, None]
mix[:int(.003 * SR)] *= np.linspace(0, 1, int(.003 * SR))[:, None]
mix = np.stack([compress(mix[:, 0], thr=.35, ratio=2.2), compress(mix[:, 1], thr=.35, ratio=2.2)], 1)
mix = np.stack([limit(mix[:, 0]), limit(mix[:, 1])], 1).astype(np.float32)
os.makedirs(os.path.join(HERE, 'assets', 'audio'), exist_ok=True)
sf.write(os.path.join(HERE, 'assets', 'audio', 'presente-mix.wav'), mix, SR)
open(os.path.join(HERE, 'assets', 'audio', 'instruments.txt'), 'w').write('\n'.join(S.credits(sorted(USED))))
print('mix.wav', round(len(mix) / SR, 3), 's  peak', round(float(np.abs(mix).max()), 3), ' instruments:', ', '.join(sorted(USED)))
