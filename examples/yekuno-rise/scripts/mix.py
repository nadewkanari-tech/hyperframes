"""Score, foley and voice for Yekuno Amlak (the cartoon). Writes assets/audio/yekuno-mix.wav (48 kHz stereo, 120 s).
The cue times are in scripts/events.json, taken from the scene timings. Run with the Lemo-Opuscar audio environment:
   $LIB/.venv/bin/python scripts/mix.py
Music: 72 bpm, D aeolian. Low harp plucks (begena-like), a held fiddle drone, recorder for the washint, frame drums for the kebero,
bells only for real gold. A Picardy third (F#) arrives once, on the end plaque. Voice: Kokoro bm_lewis (voices/v1..v12.wav),
compressed, about 10 dB over the music while it speaks. Loudness is finished by core/render/mux.sh (-14 LUFS)."""
import os, sys, json
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); LIB = os.environ.get('LIB') or '/home/user/lemo-opuscar'; sys.path.insert(0, LIB)
import numpy as np, soundfile as sf, soxr
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from core.audio import sampler as S, sfx as X
from core.audio.sfx import SR, add, limit, noise, bp, lp, hp, env_exp, t_, norm, whoosh, brown, compress

X._rng = np.random.default_rng(21); S.seed(21); R = np.random.default_rng(8)
EV = json.load(open(os.path.join(HERE, 'scripts', 'events.json')))
DUR = float(EV['dur']); N = int(round(DUR * SR)); ev = EV['ev']
at = lambda typ: [e['t'] for e in ev if e['type'] == typ]
one = lambda typ: at(typ)[0]
PAD = SR * 6; BT = 60 / 72
mus = np.zeros((N + PAD, 2), np.float32); fx = np.zeros((N + PAD, 2), np.float32); amb = np.zeros((N + PAD, 2), np.float32)
USED = set()
def Sn(inst, note, t, dur, v, pan=0, g=1.0, buf=None, **kw): USED.add(inst); add(mus if buf is None else buf, S.note(inst, note, dur, v, **kw), t, g, pan)
def Hit(inst, var, t, v, pan=0, g=1.0, buf=None): USED.add(inst); add(mus if buf is None else buf, S.hit(inst, var, v), t, g, pan)
def phrase(inst, notes, t0, v, pan, g, k=BT, **kw):
    for n, s, l in notes: Sn(inst, n, t0 + s * k, l * k * 1.02, v, pan, g, **kw)

# ---------------------------------------------------------------- foley, all procedural
def wind(d, v=1.0):
    tm = t_(d); return norm(bp(brown(d), 160, 1200) * (.55 + .45 * np.sin(2 * np.pi * .19 * tm + 1) ** 2) * np.minimum(1, tm / 1.2) * np.minimum(1, (d - tm) / 1.2)) * v
def water(d, v=1.0):   # lake lapping on a shore
    tm = t_(d); lap = (.5 + .5 * np.sin(2 * np.pi * .4 * tm)) ** 3 + .4 * (.5 + .5 * np.sin(2 * np.pi * .67 * tm + 2)) ** 4
    return norm(bp(noise(d), 300, 2400) * lap * np.minimum(1, tm / 1.0) * np.minimum(1, (d - tm) / 1.0)) * v
def bird(v=1.0):
    d = .18 + R.random() * .1; tm = t_(d); f0 = R.uniform(2600, 3800); f = f0 + 900 * np.sin(np.pi * tm / d) * R.choice([-1, 1])
    return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tm / d) ** 2) * v
def chisel(v=1.0):   # iron on basalt: a bright tick with a short ring
    d = .22; tm = t_(d); ring = sum(np.sin(2 * np.pi * f * tm) * np.exp(-tm / .05) * a for f, a in [(3150, 1), (4720, .6), (6890, .35)])
    return norm(bp(noise(d), 1500, 9000) * env_exp(d, .006) * 1.4 + ring * .5 + lp(noise(d), 300) * env_exp(d, .02)) * v
def sistrum(v=1.0):
    d = .35; tm = t_(d); x = np.zeros(len(tm))
    for c in np.sort(R.uniform(0, .12, 7)): i = int(c * SR); k = np.exp(-np.arange(len(x) - i) / (SR * .03)); x[i:] += sum(np.sin(2 * np.pi * f * np.arange(len(x) - i) / SR) for f in R.uniform(4000, 8000, 3)) * k * .3
    return norm(x + bp(noise(d), 5000, 11000) * env_exp(d, .05) * .4) * v
def metal(v=1.0, f=1800, tau=.25):   # a blade ring
    d = tau * 4; tm = t_(d); return norm(sum(np.sin(2 * np.pi * f * r * tm) * np.exp(-tm / (tau / r ** .5)) * a for r, a in [(1, 1), (2.76, .5), (5.4, .25), (8.9, .12)])) * v
def shing(v=1.0):   # a sword drawn and raised
    d = .7; tm = t_(d); sweep = bp(noise(d), 2500, 9000) * np.sin(np.pi * np.minimum(1, tm / .5)) ** 2 * (tm < .5)
    out = norm(sweep) * .6; m = metal(1, 2300, .3); out[:len(m)] += m[:len(out)] * .7; return norm(out) * v
def clashhit(v=1.0):
    out = metal(1, R.uniform(1300, 2400), .12) * .8; d = len(out) / SR
    return norm(out + bp(noise(d), 800, 6000) * env_exp(d, .02)) * v
def hoof(v=1.0):
    d = .12; return norm(lp(noise(d), 700) * env_exp(d, .015) + bp(noise(d), 1500, 4000) * env_exp(d, .004) * .5) * v
def crowd(d, v=1.0):   # many men shouting, far off
    tm = t_(d); x = np.zeros(len(tm))
    for f in R.uniform(250, 900, 10): x += bp(noise(d), f, f * 1.6) * (.5 + .5 * np.sin(2 * np.pi * R.uniform(1.5, 4) * tm + R.random() * 6)) ** 2
    return norm(x * np.minimum(1, tm / .4) * np.minimum(1, (d - tm) / .8)) * v
def stepstone(v=1.0):
    d = .09; return norm(lp(noise(d), 1300) * env_exp(d, .012) + bp(noise(d), 2000, 6000) * env_exp(d, .004) * .35) * v
def shimmer(d=1.2, v=1.0):
    tm = t_(d); return norm(bp(noise(d), 5000, 11000) * np.sin(np.pi * tm / d) ** 2) * v
def crackle(d=1.2, v=1.0):   # dry paint cracking
    x = np.zeros(int(d * SR))
    for c in np.sort(R.uniform(0, d, int(d * 40))): i = int(c * SR); k = np.exp(-np.arange(400) / 40) * R.uniform(.3, 1); x[i:i + 400] += (hp(noise(400 / SR), 1800) * k)[:len(x) - i]
    return norm(x) * v
def quill(d=.5, v=1.0):
    tm = t_(d); return norm(bp(noise(d), 2500, 8000) * np.sin(np.pi * tm / d) ** 1.2 * (.6 + .4 * np.sin(tm * 140))) * v

room = hp(lp(brown(DUR + 6), 300), 60) * .25
add(amb, norm(room)[:N + PAD], 0, .03, 0)
CUT = at('cut')

# ---------------------------------------------------------------- A (0-22.3): title, Roha, the king. low harp plucks and a fiddle drone, one bell on the title
ti = one('title')
Sn('tubular_bells', 'D4', ti, 5.0, .45, 0, .26); Sn('glockenspiel', 'A6', ti + .6, 1.6, .28, .3, .08)
Sn('violas', 'D3', .2, 13.0, .3, -.1, .16, attack=1.5); Sn('cellos', 'D2', .4, 22.0, .3, 0, .14, attack=2.0)
LOW = ['D3', 'A2', 'D3', 'F3', 'E3', 'D3', 'C3', 'A2']
for k in range(int(21.8 / BT)): Sn('harp', LOW[k % 8], .6 + k * BT, 1.6, .36 + .06 * (k % 4 == 0), .2, .3)
THEME = [('D5', 0, 1), ('F5', 1, .5), ('G5', 1.5, .5), ('A5', 2, 1.5), ('G5', 3.5, .5), ('F5', 4, 1), ('E5', 5, .5), ('D5', 5.5, .5), ('C5', 6, 1), ('D5', 7, 1.6)]
phrase('violin', THEME, 4.6, .4, -.15, .22, attack=.08)
Sn('violas', 'A3', 13.0, 9.0, .3, .1, .14, attack=1.0)
phrase('violin', [('A4', 0, 1), ('C5', 1, 1), ('D5', 2, 2), ('F5', 4, 1), ('E5', 5, 1), ('D5', 6, 2.4)], 14.2, .38, -.15, .2, attack=.08)
add(amb, wind(13.4), 0, .045, -.2)
Sn('glockenspiel', 'D6', one('crossglint'), 1.6, .4, .1, .14); Sn('hand_chimes', 'A5', one('crossglint') + .02, 2.0, .35, .1, .1)
for k in range(int(5.0 / (BT / 2))):   # the priests' sistrums at the Zagwe court, shaken on the half beat
    add(fx, sistrum(), 13.2 + k * BT / 2 + R.uniform(-.03, .03), .035, .4 * (1 if k % 2 else -1))
for e in [e for e in ev if e['type'] == 'chisel']:   # each mason's mallet on the chisel, as the picture strikes
    add(fx, chisel(), e['t'], .06 - .012 * e['m'], [-.5, .45, -.2][e['m']])
add(fx, X.rumble(1.6), 8.6, .025, 0)   # down into the trench
add(amb, wind(4.4, .6), 8.6, .03, 0)
wp = one('wipe')
Sn('organ_soft', 'D3', wp, 4.6, .3, 0, .14, attack=.6); Sn('organ_soft', 'A3', wp + .4, 4.2, .26, 0, .1, attack=.6)
add(fx, quill(.7), one('strike'), .05, 0)
Sn('hand_chimes', 'D5', wp + 2.4, 2.4, .35, -.2, .1)

# ---------------------------------------------------------------- B (22.3-47.6): Hayq, the abbot, the parents. recorder melody over harp, sparse frame drum
add(fx, whoosh(1.1), one('lake') - .5, .05, 0)
add(amb, water(16.0), 22.8, .05, .2)
for tt in [24.1, 25.3, 25.6, 27.9, 31.0, 33.2, 34.0]: add(amb, bird(), tt, .02, R.uniform(-.6, .6))
LOW2 = ['D3', 'A3', 'F3', 'A3', 'C3', 'G3', 'E3', 'G3', 'B2', 'F3', 'D3', 'F3', 'A2', 'E3', 'C3', 'E3']
B1 = 23.0
for k in range(int((47.4 - B1) / (BT / 2))): Sn('harp', LOW2[k % 16], B1 + k * BT / 2, 1.0, .3 + .05 * (k % 4 == 0), .25, .22)
for k in range(int((47.4 - B1) / (BT * 2))): Hit('frame_drum', 'large' if k % 2 == 0 else 'small', B1 + k * BT * 2, .26, -.05, .12)
WASH = [('A4', 0, .5), ('D5', .5, 1), ('E5', 1.5, .5), ('F5', 2, 1.5), ('E5', 3.5, .5), ('D5', 4, 1), ('C5', 5, 1), ('A4', 6, 2)]
phrase('recorder', WASH, 23.6, .4, -.2, .22, attack=.04)
phrase('recorder', [('D5', 0, 1), ('F5', 1, .5), ('G5', 1.5, .5), ('A5', 2, 2), ('G5', 4, .5), ('F5', 4.5, .5), ('E5', 5, 1), ('D5', 6, 2)], 30.4, .4, -.2, .22, attack=.04)
for k in range(6): add(fx, quill(.4 + .1 * R.random()), one('pen') + k * .55, .025, .1)   # the abbot's pen
for k in range(6): add(fx, quill(.4 + .1 * R.random()), one('scribe') + k * .55, .03, -.1)   # the later scribe
add(amb, X.crackle(3.8) if hasattr(X, 'crackle') else crackle(3.8, .5), 38.9, .02, 0)   # the fire
for c, s_ in [(['D3', 'A3'], 29.6), (['C3', 'G3'], 32.9), (['Bb2', 'F3'], 36.3), (['A2', 'E3'], 39.6), (['D3', 'A3'], 43.0)]:
    for n in c: Sn('organ_soft', n, s_, 3.4, .24, 0, .09, attack=.6)
# the parents: two empty roundels. the melody stops; harp asks a question that is not answered
for j, n in enumerate(['D5', 'F5', 'A5', 'G5']): Sn('harp', n, 40.0 + j * BT, 2.0, .34, .3 - .2 * j, .2)
for j, n in enumerate(['D5', 'F5', 'A5', 'C6']): Sn('harp', n, 43.6 + j * BT, 2.4, .32, -.3 + .2 * j, .2)
Sn('violin', 'E5', 46.8, 1.4, .3, 0, .14, attack=.3)

# ---------------------------------------------------------------- C (47.6-55.6): Malot. drone only, night wind, the rope
Sn('cellos', 'D2', 47.6, 8.2, .32, 0, .18, attack=1.0); Sn('violas', 'A2', 47.9, 7.8, .26, 0, .1, attack=1.2)
Sn('organ_pedal', 'D2', 47.6, 8.2, .3, 0, .06, attack=1.0)
add(amb, wind(8.6), 47.4, .1, -.1)
add(fx, X.creak(1), one('rope'), .05, .2)
for tt in np.arange(one('rope') + .5, one('drop') - .2, .62): add(fx, X.creak(.7), tt + R.uniform(-.05, .05), .03, .2)
add(fx, whoosh(.5), one('drop'), .03, 0)
add(fx, X.thump(.8, 60), one('land'), .08, 0); add(fx, stepstone(1), one('land') + .04, .05, 0)
for k, tt in enumerate(np.arange(one('runaway'), 56.0, .2)): add(fx, stepstone(), tt, .04 * (1 - k / 12), -.1 * (k % 2) - .02 * k)

# ---------------------------------------------------------------- D (55.6-73.4): allies and Ansata. kebero build to the clash
add(amb, crowd(8.6, 1), 55.6, .02, 0)
for k in range(5): add(fx, quill(.6, .8), one('plan') + k * .65, .03, -.2)   # the sword point in the dirt
for tt in np.arange(one('riders'), 64.4, .12): add(fx, hoof(), tt + R.uniform(-.03, .03), .03 + .02 * (tt - 60) / 4, .4 - .2 * (tt - 60) / 4)
su = one('swordup'); add(fx, shing(1), su, .07, .1)
K0, KC = 55.6, one('clash')
nb = int((KC - K0) / BT)
for b in range(nb):
    t0 = K0 + b * BT; dens = b / max(1, nb - 1)
    Hit('frame_drum', 'large', t0, .3 + .35 * dens, -.05, .14 + .2 * dens)
    if dens > .25: Hit('frame_drum', 'small', t0 + BT / 2, .25 + .3 * dens, .1, .1 + .14 * dens)
    if dens > .6: Hit('frame_drum', 'small', t0 + BT * .75, .22 + .2 * dens, .15, .08 + .1 * dens)
    if b % 4 == 3: Hit('tambourine', None, t0 + BT / 2, .2, .3, .06)
Sn('cellos', 'D2', K0, KC - K0, .34, 0, .16, attack=.8)
for c, s_ in [(['D3', 'A3', 'D4'], K0), (['Bb2', 'F3', 'D4'], K0 + 4 * BT), (['C3', 'G3', 'E4'], K0 + 8 * BT), (['A2', 'E3', 'C#4'], K0 + 11 * BT)]:
    for n in c: Sn('violas', n, s_, 4 * BT, .3, 0, .1, attack=.3)
phrase('recorder', [('D5', 0, 1), ('D5', 1, .5), ('F5', 1.5, .5), ('A5', 2, 1), ('G5', 3, 1), ('F5', 4, .5), ('E5', 4.5, .5), ('D5', 5, 1), ('E5', 6, 2)], 57.4, .45, -.2, .2, attack=.03)
Hit('sus_cymbal', 'cresc', KC - 1.6, .4, .1, .14)
ch = one('charge'); add(amb, crowd(KC - ch + 1.4, 1), ch, .07, 0); add(fx, whoosh(1.2), ch + .4, .04, 0)
for tt in np.arange(ch + .1, KC, .15): add(fx, stepstone(), tt + R.uniform(-.02, .02), .05, R.uniform(-.5, .5))
add(fx, X.thump(1, 50), KC, .32, 0); add(fx, X.crash(1), KC, .12, 0); Hit('clash', None, KC, .8, 0, .34); Sn('timpani', 'D2', KC, 2.5, .9, 0, .5); Hit('frame_drum', 'large', KC, .8, 0, .4)
for k in range(14): add(fx, clashhit(), KC + .02 + k * .17 + R.uniform(0, .08), .06 * (1 - k / 20), R.uniform(-.7, .7))
c2 = one('clash2'); add(fx, clashhit(1), c2, .2, .1); add(fx, X.thump(.7, 70), c2, .1, 0)
for tt in np.arange(KC + .4, 70.2, .9): add(fx, clashhit(.8), tt + R.uniform(0, .2), .025, R.uniform(-.8, .8))
add(amb, crowd(5.0), KC + .1, .05, 0)
for b in range(int((72.2 - KC) / BT)):   # after the clash the drum thins to a pulse while the king runs for the church
    Hit('frame_drum', 'large', KC + BT + b * BT, .4 - .03 * b, 0, .16)
Sn('cellos', 'D2', KC + .5, 72.3 - KC, .3, 0, .14, attack=.4); Sn('violas', 'Eb3', 69.0, 3.3, .26, 0, .1, attack=1.0)   # a flat second: the church
dt = one('door'); add(fx, X.creak(1), dt, .05, .3); add(fx, X.thump(1, 55), dt + .5, .16, .3); Sn('timpani', 'A1', dt + .5, 1.6, .6, 0, .3)
add(fx, metal(1, 2100, .2), one('crownfall'), .04, -.1)
for j, e in enumerate([e for e in ev if e['type'] == 'crownbounce']): add(fx, metal(1, 2100 + 140 * j, .15), e['t'], .05 * (1 - .25 * j), -.2)
for tt in np.arange(71.0, 73.1, .17): add(fx, stepstone(), tt + R.uniform(-.02, .02), .04, R.uniform(-.4, .1))

# ---------------------------------------------------------------- E (73.4-81.2): the crown. church room; bells only on the crown's gold
add(amb, hp(lp(brown(8.0), 400), 60), 73.4, .03, 0)
Sn('organ_soft', 'D3', 73.4, 7.8, .28, 0, .14, attack=.8); Sn('organ_soft', 'A3', 73.8, 7.4, .24, 0, .1, attack=.8)
for k in range(8): add(fx, sistrum(), 73.6 + k * BT, .025, .5 * (1 if k % 2 else -1))
for j, n in enumerate(['D4', 'F4', 'A4', 'D5']): Sn('harp', n, one('crownlift') + j * .3, 2.0, .3, -.2, .16)
tc = one('touch')
Sn('tubular_bells', 'D4', tc, 5.0, .65, 0, .4); Sn('tubular_bells', 'A4', tc + .02, 4.0, .45, .2, .2)
add(fx, metal(1, 2600, .4), tc, .03, 0)
for j, n in enumerate(['D5', 'F5', 'A5', 'D6', 'F6', 'A6']): Sn('glockenspiel', n, tc + .12 + j * .15, 1.3, .36, -.3 + .12 * j, .12)
for j, n in enumerate(['D3', 'A3', 'D4', 'F4', 'A4', 'D5', 'F5', 'A5']): Sn('harp', n, tc + .05 + j * .06, 3.2, .46, -.3 + .08 * j, .3)
Sn('timpani', 'D2', tc, 2.0, .6, 0, .3)
ri = one('rise'); phrase('violin', [('A4', 0, 1), ('D5', 1, 1), ('F5', 2, 1), ('E5', 3, .5), ('D5', 3.5, 1.5)], ri, .45, -.15, .26, attack=.06)
for c, s_ in [(['D3', 'A3', 'F4'], ri), (['Bb2', 'F3', 'D4'], ri + 2 * BT), (['A2', 'E3', 'C#4'], ri + 4 * BT)]:
    for n in c: Sn('violas', n, s_, 2 * BT + .1, .3, 0, .12, attack=.2)

# ---------------------------------------------------------------- F (81.2-92.2): the vine grows: a held organ chord, rising a step every bar
vn = one('vine')
for j, c in enumerate([['D3', 'A3', 'D4'], ['D3', 'A3', 'E4'], ['D3', 'Bb3', 'F4'], ['D3', 'C4', 'G4'], ['D3', 'A3', 'A4']]):
    for n in c: Sn('organ_soft', n, 81.2 + j * 2.2, 2.4, .28 + .02 * j, 0, .12, attack=.5)
add(fx, shimmer(8.0), vn, .02, 0)
for k in range(9): add(fx, quill(.5, .7), vn + k * .58, .022, 0)
for j, n in enumerate(['A5', 'D6']): Sn('glockenspiel', n, one('aksum') + j * .2, 1.4, .3, -.2 + .4 * j, .1)
for j, n in enumerate(['D6', 'F6', 'A6']): Sn('glockenspiel', n, one('solomon') + j * .18, 1.6, .3, -.3 + .3 * j, .1)
Sn('tubular_bells', 'D4', one('solomon'), 4.0, .4, 0, .16)
for k in range(int(10.6 / BT)): Sn('harp', ['D3', 'A3', 'D4', 'A3'][k % 4], 81.4 + k * BT, 1.2, .28, .25, .16)

# ---------------------------------------------------------------- G (92.2-102.8): the test. one held note; bells only where real leaf takes the light; nothing on the paint
Sn('cellos', 'D3', 92.2, 10.6, .3, 0, .16, attack=1.5); Sn('violas', 'A3', 92.6, 7.0, .22, 0, .07, attack=1.5)
Sn('hand_chimes', 'D5', 92.8, 2.4, .32, 0, .1)
Sn('glockenspiel', 'A5', one('kebradate'), 1.4, .34, .2, .1)
ck = one('crack'); add(fx, crackle(1.4), ck, .05, 0); add(fx, crackle(1.6, .7), one('flakes'), .03, .1)
for tt in np.sort(R.uniform(one('flakes'), one('flakes') + 1.6, 18)): add(fx, X.click(R.uniform(.8, 1.4), .5), tt, .012, R.uniform(-.4, .4))
Sn('violin', 'Eb5', ck + .4, 2.6, .3, 0, .14, attack=.5)
st = one('stamp'); add(fx, X.thump(1, 65), st, .22, 0); Sn('timpani', 'D2', st, 1.8, .7, 0, .34); Hit('frame_drum', 'large', st, .7, 0, .3)

# ---------------------------------------------------------------- H (102.8-120): the end. water and wind, the opening theme on harp and violin, D major on the plaque
add(amb, wind(6.6, .7), 103.4, .03, -.2); add(amb, water(10.4), 109.8, .05, .2); add(amb, wind(10.4), 109.8, .04, -.2)
for tt in [111.2, 112.0, 113.4]: add(amb, bird(), tt, .015, R.uniform(-.6, .6))
for k in range(int((114.4 - 103.3) / BT)): Sn('harp', LOW[k % 8], 103.3 + k * BT, 1.6, .34, .2, .26)
for k in range(int(6.0 / BT)): Hit('frame_drum', 'small', one('dynasty') + k * BT, .2, .1, .08)
Sn('cellos', 'D2', 102.8, 11.8, .3, 0, .14, attack=1.5)
phrase('violin', THEME, 104.0, .42, -.15, .24, attack=.08)
phrase('recorder', [('A4', 0, 1), ('D5', 1, 1), ('C5', 2, 1), ('A4', 3, 2)], 110.8, .34, -.2, .16, attack=.05)
pq = one('plaque'); pr = one('plaquerake')
for j, n in enumerate(['D3', 'A3', 'D4', 'F#4', 'A4']): Sn('organ_soft', n, pq, DUR - pq + 2, .4, -.25 + .12 * j, .22, attack=.6)
Sn('organ_pedal', 'D2', pq, DUR - pq + 2, .3, 0, .05, attack=.8)
for j, n in enumerate(['D3', 'A3', 'D4', 'F#4', 'A4', 'D5', 'F#5', 'A5']): Sn('harp', n, pq + .1 + j * .07, 3.4, .48, -.3 + .08 * j, .34)
for j, n in enumerate(['D5', 'F#5', 'A5', 'D6']): Sn('glockenspiel', n, pr + j * .1, 1.8, .36, -.15 + .1 * j, .12)
Sn('violin', 'F#5', pq + .3, 1.8, .46, -.1, .3, attack=.1); Sn('violin', 'D5', pq + 2.1, 2.8, .44, -.1, .28, attack=.12)
Sn('tubular_bells', 'D4', DUR - 3.2, 3.4, .36, .3, .18)

# ---------------------------------------------------------------- voice
L = json.load(open(os.path.join(HERE, 'lines.json')))
VO = at('vo')
voice = np.zeros(N + PAD)
for i, l in enumerate(L):
    x, sr = sf.read(os.path.join(HERE, 'voices', l['id'] + '.wav'), dtype='float32')
    if x.ndim > 1: x = x.mean(1)
    x = hp(soxr.resample(x, sr, SR), 80); s = int(VO[i] * SR); voice[s:s + len(x)] += x[:len(voice) - s]
voice = compress(voice, thr=.12, ratio=3.0, att=.003, rel=.12)
act = maximum_filter1d((np.abs(voice) > .01).astype(float), size=int(.25 * SR)); act = uniform_filter1d(act, size=int(.12 * SR))
vr = np.sqrt((voice[act > .5] ** 2).mean()); voice *= .12 / vr

# ---------------------------------------------------------------- mix
mus = S.room(mus, size=.6, mix=.26); fx = S.room(fx, size=.3, mix=.1)
for c_ in range(2):
    mid = bp(mus[:, c_], 300, 4000, 2); mus[:, c_] = (mus[:, c_] - .35 * mid * act) * (1 - .2 * act)
    fx[:, c_] *= 1 - .15 * act
mus *= 5.2; fx *= 2.4; amb *= 1.8
mrms = np.sqrt((mus[act > .5] ** 2).mean())
print('voice over music while speaking (dB):', round(20 * np.log10(.12 / mrms), 1))
mix = (mus + fx + amb + np.stack([voice, voice], 1))[:N]
for c_ in range(2): mix[:, c_] = hp(mix[:, c_], 40)
fade = np.clip((DUR - t_(DUR)[:N]) / 1.4, 0, 1) ** 1.3; mix *= fade[:, None]
mix[:int(.003 * SR)] *= np.linspace(0, 1, int(.003 * SR))[:, None]
mix = np.stack([compress(mix[:, 0], thr=.35, ratio=2.2), compress(mix[:, 1], thr=.35, ratio=2.2)], 1)
mix = np.stack([limit(mix[:, 0]), limit(mix[:, 1])], 1).astype(np.float32)
os.makedirs(os.path.join(HERE, 'assets', 'audio'), exist_ok=True)
sf.write(os.path.join(HERE, 'assets', 'audio', 'yekuno-mix.wav'), mix, SR)
open(os.path.join(HERE, 'assets', 'audio', 'instruments.txt'), 'w').write('\n'.join(S.credits(sorted(USED))))
print('mix.wav', round(len(mix) / SR, 3), 's  peak', round(float(np.abs(mix).max()), 3), ' instruments:', ', '.join(sorted(USED)))
