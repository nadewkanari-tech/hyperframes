"""Score, foley and voice for The Queen, the King and the Ark. Writes assets/audio/sheba-mix.wav (48 kHz stereo, 100 s);
scripts/finish.sh then sets it to -14 LUFS and writes sheba-mix.mp3. Run with the Lemo-Opuscar audio environment:
   /home/user/lemo-opuscar/.venv/bin/python scripts/mix.py
Music: 66 bpm, D dorian. Harp plucks for the begena, recorder for the washint, a fiddle (violin) for the masenqo, frame
drums for the kebero, strings and organ underneath. Each place has its sound: torch fire on the terrace, wind on the
dunes, the lamp-lit hall, the hum of the Ark, the censer at Zion, a slow processional through the crowns. The end
stays bare until the last chord. Voice: Kokoro bm_lewis (voices/v1..v11.wav) at the times in scripts/vo.json."""
import os, sys, json
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); LIB = os.environ.get('LIB') or '/home/user/lemo-opuscar'; sys.path.insert(0, LIB)
import numpy as np, soundfile as sf, soxr
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from core.audio import sampler as S, sfx as X
from core.audio.sfx import SR, add, limit, noise, bp, lp, hp, env_exp, t_, norm, whoosh, brown, compress

X._rng = np.random.default_rng(31); S.seed(31); R = np.random.default_rng(13)
DUR = 100.0; N = int(round(DUR * SR)); PAD = SR * 6; BT = 60 / 66
mus = np.zeros((N + PAD, 2), np.float32); fx = np.zeros((N + PAD, 2), np.float32); amb = np.zeros((N + PAD, 2), np.float32)
USED = set()
def Sn(inst, note, t, dur, v, pan=0, g=1.0, buf=None, **kw): USED.add(inst); add(mus if buf is None else buf, S.note(inst, note, dur, v, **kw), t, g, pan)
def Hit(inst, var, t, v, pan=0, g=1.0, buf=None): USED.add(inst); add(mus if buf is None else buf, S.hit(inst, var, v), t, g, pan)
def phrase(inst, notes, t0, v, pan, g, k=BT, **kw):
    for n, s, l in notes: Sn(inst, n, t0 + s * k, l * k * 1.02, v, pan, g, **kw)
def harp_bed(t0, t1, notes, v=.3, g=.22, step=BT, pan=.25):
    for k in range(int((t1 - t0) / step)): Sn('harp', notes[k % len(notes)], t0 + k * step, 1.4, v + .05 * (k % 4 == 0), pan, g)

# ---------------------------------------------------------------- foley, all procedural
def wind(d, v=1.0, lo=160, hi=1200):
    tm = t_(d); return norm(bp(brown(d), lo, hi) * (.55 + .45 * np.sin(2 * np.pi * .17 * tm + 1) ** 2) * np.minimum(1, tm / 1.2) * np.minimum(1, (d - tm) / 1.2)) * v
def fire(d, v=1.0):   # torch: a breathy roar with pops
    tm = t_(d); x = bp(brown(d), 80, 600) * (.7 + .3 * np.sin(2 * np.pi * 1.3 * tm) ** 2)
    for c in R.uniform(0, d, int(d * 7)): i = int(c * SR); k = np.exp(-np.arange(600) / 70) * R.uniform(.4, 1); x[i:i + 600] += (hp(noise(600 / SR), 1500) * k)[:len(x) - i] * 3
    return norm(x * np.minimum(1, tm / .6) * np.minimum(1, (d - tm) / .6)) * v
def bird(v=1.0):
    d = .18 + R.random() * .1; tm = t_(d); f0 = R.uniform(2600, 3800); f = f0 + 900 * np.sin(np.pi * tm / d) * R.choice([-1, 1])
    return norm(np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tm / d) ** 2) * v
def cricket(d, v=1.0):
    tm = t_(d); ch = (np.sin(2 * np.pi * 4.2 * tm) > .55).astype(float) * (np.sin(2 * np.pi * .6 * tm) > -.2)
    return norm(np.sin(2 * np.pi * 4300 * tm) * uniform_filter1d(ch, 60) * np.minimum(1, tm / .8) * np.minimum(1, (d - tm) / .8)) * v
def bell_small(v=1.0, f=2400):   # a camel bell: a dull clank with a short ring
    d = .7; tm = t_(d); return norm(sum(np.sin(2 * np.pi * f * r * tm) * np.exp(-tm / (.18 / r ** .5)) * a for r, a in [(1, 1), (1.47, .6), (2.09, .4), (2.9, .2)]) + bp(noise(d), 1200, 5000) * env_exp(d, .01) * .4) * v
def step_sand(v=1.0):
    d = .14; return norm(bp(noise(d), 600, 3500) * env_exp(d, .03) + lp(noise(d), 300) * env_exp(d, .02) * .6) * v
def stepstone(v=1.0):
    d = .09; return norm(lp(noise(d), 1300) * env_exp(d, .012) + bp(noise(d), 2000, 6000) * env_exp(d, .004) * .35) * v
def hoof(v=1.0):
    d = .12; return norm(lp(noise(d), 600) * env_exp(d, .02) + bp(noise(d), 900, 2500) * env_exp(d, .006) * .4) * v
def quill(d=.5, v=1.0):
    tm = t_(d); return norm(bp(noise(d), 2500, 8000) * np.sin(np.pi * tm / d) ** 1.2 * (.6 + .4 * np.sin(tm * 140))) * v
def shimmer(d=1.2, v=1.0):
    tm = t_(d); return norm(bp(noise(d), 5000, 11000) * np.sin(np.pi * tm / d) ** 2) * v
def paper(v=1.0):   # a sheet laid down
    d = .5; tm = t_(d); return norm(bp(noise(d), 800, 6000) * np.sin(np.pi * tm / d) ** 2 * (.5 + .5 * np.sin(tm * 60) ** 2)) * v
def chain(v=1.0):   # censer chain clinks
    d = .3; x = np.zeros(int(d * SR))
    for c in np.sort(R.uniform(0, .1, 4)): i = int(c * SR); k = np.exp(-np.arange(len(x) - i) / (SR * .02)); x[i:] += sum(np.sin(2 * np.pi * f * np.arange(len(x) - i) / SR) for f in R.uniform(3500, 7000, 2)) * k * .4
    return norm(x) * v
def hum(d, v=1.0, f=55):   # the Ark: a low choir-like hum with slow beating
    tm = t_(d); x = sum(np.sin(2 * np.pi * f * r * tm + p) * a for r, a, p in [(1, 1, 0), (1.004, .8, 1), (2, .5, 2), (3.01, .25, 0), (4, .15, 1)])
    return norm(x * np.minimum(1, tm / 1.5) * np.minimum(1, (d - tm) / 1.5)) * v
def crackle(d=1.2, v=1.0):
    x = np.zeros(int(d * SR))
    for c in np.sort(R.uniform(0, d, int(d * 40))): i = int(c * SR); k = np.exp(-np.arange(400) / 40) * R.uniform(.3, 1); x[i:i + 400] += (hp(noise(400 / SR), 1800) * k)[:len(x) - i]
    return norm(x) * v

room = hp(lp(brown(DUR + 6), 300), 60) * .25
add(amb, norm(room)[:N + PAD], 0, .025, 0)
THEME = [('D5', 0, 1), ('E5', 1, .5), ('F5', 1.5, .5), ('A5', 2, 1.5), ('G5', 3.5, .5), ('F5', 4, 1), ('E5', 5, .5), ('D5', 5.5, .5), ('C5', 6, 1), ('D5', 7, 1.6)]
LOW = ['D3', 'A2', 'D3', 'F3', 'E3', 'D3', 'C3', 'A2']

# ---------------------------------------------------------------- 0-9.6 title: Aksum at dawn. a bell, then the theme on the fiddle
Sn('tubular_bells', 'D4', .6, 5.0, .45, 0, .24); Sn('glockenspiel', 'A6', 1.2, 1.6, .28, .3, .08)
Sn('cellos', 'D2', .2, 9.6, .3, 0, .14, attack=2.0); Sn('violas', 'A2', .5, 9.2, .26, -.1, .1, attack=1.6)
harp_bed(.8, 9.4, LOW, .34, .26)
phrase('violin', THEME, 3.0, .4, -.15, .22, attack=.08)
for j, n in enumerate(['D5', 'F5', 'A5']): Sn('hand_chimes', n, 5.5 + j * .25, 2.0, .3, -.2 + .2 * j, .1)   # the Ge'ez title
add(amb, wind(9.6, .6), 0, .03, -.1)
for tt in [1.8, 2.6, 4.1, 6.9]: add(amb, bird(), tt, .015, R.uniform(-.6, .6))

# ---------------------------------------------------------------- 9.6-17 the terrace by torchlight: Tamrin's tale. fire, harp, the city sketched (quills), recorder
add(amb, fire(7.6), 9.5, .06, -.3)
harp_bed(9.8, 16.8, ['D3', 'A3', 'F3', 'A3', 'C3', 'G3', 'E3', 'G3'], .28, .2, BT / 2)
Sn('violas', 'D3', 9.6, 7.4, .26, 0, .1, attack=1.0)
for k in range(10): add(fx, quill(.35 + .1 * R.random(), .8), 11.0 + k * .32, .02, R.uniform(-.3, .3))
phrase('recorder', [('A4', 0, .5), ('D5', .5, 1), ('E5', 1.5, .5), ('F5', 2, 1.5), ('E5', 3.5, .5), ('D5', 4, 1), ('C5', 5, 1), ('A4', 6, 1.6)], 10.8, .38, -.2, .2, attack=.04)
Sn('glockenspiel', 'A5', 14.4, 1.4, .3, .1, .08)   # the sketched crown

# ---------------------------------------------------------------- 17-22.8 the caravan at sunset. wind, sand steps, camel bells, a frame-drum walk
add(amb, wind(6.2, 1, 120, 900), 16.8, .08, .1)
for k in range(int(5.6 / (BT / 2))): add(fx, step_sand(), 17.1 + k * BT / 2 + R.uniform(-.03, .03), .018, R.uniform(-.4, .4))
for k in range(9): add(fx, bell_small(1, R.uniform(1900, 2600)), 17.3 + k * .62 + R.uniform(-.05, .05), .02, R.uniform(-.5, .5))
for k in range(int(5.8 / BT)): Hit('frame_drum', 'large' if k % 2 == 0 else 'small', 17.0 + k * BT, .24, -.05, .1)
Sn('cellos', 'D2', 17.0, 5.8, .3, 0, .14, attack=.8)
phrase('recorder', [('D5', 0, 1), ('F5', 1, .5), ('G5', 1.5, .5), ('A5', 2, 2), ('G5', 4, .5), ('F5', 4.5, .5), ('E5', 5, 1)], 17.4, .4, -.2, .2, attack=.04)

# ---------------------------------------------------------------- 22.8-26 Jerusalem at dusk: a far bell, swallows, the star glint
Sn('tubular_bells', 'A3', 22.9, 3.5, .35, .3, .14); Sn('organ_soft', 'D3', 22.8, 3.4, .26, 0, .1, attack=.6); Sn('organ_soft', 'A3', 23.0, 3.2, .22, 0, .08, attack=.6)
for tt in [23.3, 23.9, 24.7, 25.2]: add(amb, bird(.8), tt, .012, R.uniform(-.6, .6))
for j, n in enumerate(['A5', 'D6']): Sn('glockenspiel', n, 23.7 + j * .2, 1.4, .3, .2, .1)

# ---------------------------------------------------------------- 26-32 the riddles: three questions, each turned into a star
Sn('violas', 'D3', 26.0, 6.0, .26, 0, .1, attack=.8); Sn('cellos', 'D2', 26.0, 6.0, .28, 0, .12, attack=.8)
harp_bed(26.1, 31.8, ['D4', 'A3', 'F3', 'A3'], .26, .16, BT / 2, -.2)
for i in range(3):
    add(fx, whoosh(.6), 26 + .4 + i * .75, .025, -.3 + .3 * i)
    for j, n in enumerate([['D6', 'A6'], ['F6', 'C7'], ['A6', 'D7']][i]): Sn('glockenspiel', n, 26 + 2.2 + i * .35 + .5 + j * .08, 1.4, .34, -.3 + .3 * i, .12)
for j, n in enumerate(['D4', 'F4', 'A4', 'D5']): Sn('harp', n, 29.6 + j * .22, 2.2, .34, .1, .2)   # she bows
Sn('hand_chimes', 'A5', 30.0, 2.0, .3, 0, .1)

# ---------------------------------------------------------------- 32-35.4 the ring, by night
add(amb, cricket(3.6), 32.0, .012, .4); add(amb, cricket(3.4), 32.2, .01, -.5)
Sn('organ_soft', 'D3', 32.0, 3.4, .24, 0, .1, attack=.8); Sn('organ_soft', 'F3', 32.2, 3.2, .2, 0, .08, attack=.8)
Sn('violin', 'A4', 32.4, 1.5, .3, -.1, .14, attack=.2); Sn('violin', 'D5', 33.4, 2.0, .32, -.1, .15, attack=.2)
for j, n in enumerate(['A6', 'D7']): Sn('glockenspiel', n, 33.9 + j * .12, 1.6, .36, .2, .12)
add(fx, shimmer(1.4), 33.8, .02, .2)

# ---------------------------------------------------------------- 35.4-38.6 dawn: Menelik is born. birds, warm harp, the theme's first bar
for tt in [35.6, 36.2, 36.9, 37.6, 38.1]: add(amb, bird(), tt, .016, R.uniform(-.6, .6))
for j, n in enumerate(['D3', 'A3', 'D4', 'F4', 'A4', 'D5']): Sn('harp', n, 35.5 + j * .09, 3.0, .4, -.3 + .1 * j, .24)
phrase('recorder', THEME[:4], 35.9, .38, -.2, .2, attack=.05)
Sn('cellos', 'D2', 35.4, 3.2, .26, 0, .12, attack=.6)

# ---------------------------------------------------------------- 38.6-44.2 the son meets his father: steps on stone, then the recognition chord
for k in range(int(2.2 / .42)): add(fx, stepstone(), 38.7 + k * .42, .04, -.3 + .05 * k)
Sn('violas', 'A2', 38.6, 3.4, .24, 0, .1, attack=.8); Sn('organ_soft', 'D3', 38.6, 3.4, .22, 0, .08, attack=.8)
Sn('violin', 'E5', 40.9, 1.0, .3, -.1, .14, attack=.15)   # the ring held up
Sn('glockenspiel', 'A6', 41.0, 1.4, .3, -.2, .08)
for j, n in enumerate(['D3', 'A3', 'D4', 'F#4', 'A4']): Sn('organ_soft', n, 42.0, 2.4, .32, -.2 + .1 * j, .16, attack=.4)
for j, n in enumerate(['D4', 'F#4', 'A4', 'D5', 'F#5']): Sn('harp', n, 42.0 + j * .07, 2.4, .42, -.2 + .1 * j, .26)
phrase('violin', [('A5', 0, 1), ('F#5', 1, .5), ('E5', 1.5, .5), ('D5', 2, 1.6)], 42.2, .42, -.1, .24, attack=.06)

# ---------------------------------------------------------------- 44.2-47.4 the procession by night: wind, torches, hooves and bells, a low drum
add(amb, wind(3.4, 1, 100, 700), 44.1, .06, 0); add(amb, fire(3.2, .7), 44.2, .025, -.4)
for k in range(int(3.2 / .45)): add(fx, hoof(), 44.3 + k * .45 + R.uniform(-.03, .03), .025, -.1)
for k in range(5): add(fx, bell_small(1, R.uniform(1800, 2300)), 44.4 + k * .64, .014, R.uniform(-.2, .6))
for k in range(int(3.2 / BT)): Hit('frame_drum', 'large', 44.2 + k * BT, .3, 0, .14)
Sn('cellos', 'D2', 44.2, 3.4, .32, 0, .16, attack=.5); Sn('violas', 'A2', 44.4, 3.2, .26, 0, .1, attack=.5)

# ---------------------------------------------------------------- 47.4-52.6 the Ark: a hum under everything, the lift as a swell of bells
add(fx, hum(5.4, 1, 55), 47.3, .06, 0); add(fx, hum(5.4, 1, 82.5), 47.4, .025, .1)
Sn('cellos', 'D2', 47.4, 5.2, .3, 0, .14, attack=1.2); Sn('organ_pedal', 'D2', 47.4, 5.2, .3, 0, .05, attack=1.0)
for k in range(int(2.2 / .45)): add(fx, stepstone(.8), 47.5 + k * .45, .025, (-1) ** k * .5)
Hit('sus_cymbal', 'cresc', 48.4, .4, .1, .12)
LF = 49.9
Sn('tubular_bells', 'D4', LF, 4.0, .55, 0, .3); Sn('tubular_bells', 'A4', LF + .02, 3.6, .4, .2, .16); Sn('timpani', 'D2', LF, 2.0, .6, 0, .3)
for j, n in enumerate(['D3', 'A3', 'D4', 'E4', 'A4']): Sn('organ_soft', n, LF, 2.8, .34, -.2 + .1 * j, .16, attack=.3)
for j, n in enumerate(['D5', 'E5', 'A5', 'D6', 'E6', 'A6']): Sn('glockenspiel', n, LF + .1 + j * .12, 1.4, .34, -.3 + .12 * j, .1)
add(fx, shimmer(2.4), LF, .025, 0)
for k in range(int(1.6 / .5)): add(fx, stepstone(.9), 51.0 + k * .5, .03, (-1) ** k * .4)

# ---------------------------------------------------------------- 52.6-62.4 Mary of Zion today: dusk wind, the censer, a held drone. the monk's stop
add(amb, wind(9.8, 1, 140, 1000), 52.5, .05, -.1)
for k in range(int(9.0 / (BT * 2))): add(fx, chain(), 53.0 + k * BT * 2 + R.uniform(-.05, .05), .016, .3)
Sn('cellos', 'D2', 52.6, 9.8, .28, 0, .13, attack=1.5); Sn('violas', 'A2', 53.0, 9.2, .22, 0, .08, attack=1.5)
Sn('organ_soft', 'D3', 54.2, 5.0, .22, 0, .08, attack=1.2)
harp_bed(53.2, 59.4, ['D3', 'A3', 'C4', 'A3'], .22, .14, BT, .3)
for j, n in enumerate(['A5', 'D6']): Sn('hand_chimes', n, 53.4 + j * .3, 2.0, .28, -.2, .08)   # the caption
Sn('violin', 'Eb5', 56.6, 2.4, .24, -.1, .1, attack=.6)   # the door's light: a flat second
ST = 59.7
Sn('timpani', 'D2', ST, 2.0, .6, 0, .3); Hit('frame_drum', 'large', ST, .6, 0, .26)
Sn('violas', 'D3', ST, 2.6, .3, 0, .12, attack=.1); Sn('cellos', 'D2', ST, 2.6, .3, 0, .14, attack=.1)

# ---------------------------------------------------------------- 62.4-84.6 the crowns: a slow processional. organ chords step down a line; a drum on each crown passed
PR0 = 62.4
for j, c in enumerate([['D3', 'A3', 'D4'], ['C3', 'G3', 'E4'], ['Bb2', 'F3', 'D4'], ['A2', 'E3', 'C#4'], ['D3', 'A3', 'F4'], ['C3', 'G3', 'E4'], ['Bb2', 'F3', 'D4'], ['A2', 'E3', 'C#4']]):
    for n in c: Sn('organ_soft', n, PR0 + j * 4 * BT, 4 * BT + .1, .26, 0, .1, attack=.4)
for k in range(int(12.0 / (BT * 2))): Hit('frame_drum', 'large', PR0 + k * BT * 2, .3, 0, .12)
phrase('violin', THEME, PR0 + 1.0, .38, -.15, .2, attack=.08)
for k in range(int(12.0 / .55)): add(fx, stepstone(.7), PR0 + .2 + k * .55, .012, (-1) ** k * .2)
CL = 68.6   # CLAIMED
Hit('frame_drum', 'large', CL, .7, 0, .3); Sn('timpani', 'A1', CL, 1.6, .6, 0, .28); add(fx, X.thump(1, 70), CL, .14, 0)
Sn('glockenspiel', 'A5', 71.0, 1.4, .3, .2, .08)   # the Kebra Nagast written down
add(fx, quill(.6), 71.2, .02, .1)
# 74.4-84.6: the last crowns, the constitution, the last lamp
Sn('cellos', 'D2', 74.4, 9.4, .3, 0, .14, attack=1.0); Sn('violas', 'A2', 74.6, 9.0, .24, 0, .09, attack=1.0)
for k in range(int(3.2 / BT)): Hit('frame_drum', 'large', 74.4 + k * BT * 2, .26, 0, .1)
add(fx, paper(), 77.8, .05, 0); add(fx, whoosh(.5), 77.7, .02, 0)
for k in range(2): add(fx, quill(.7, .9), 79.0 + k * .7, .03, -.1 + .2 * k)
for j, n in enumerate(['D4', 'F4', 'A4']): Sn('organ_soft', n, 78.0, 3.6, .26, 0, .1, attack=.6)
for j, n in enumerate(['A4', 'D5', 'F5', 'E5', 'D5']): Sn('harp', n, 81.6 + j * BT * .5, 1.6, .32, .2, .18)   # Haile Selassie
Sn('violin', 'D5', 82.0, 2.4, .32, -.1, .16, attack=.3)
Sn('hand_chimes', 'D5', 83.6, 2.2, .3, 0, .1)   # the last lamp goes down

# ---------------------------------------------------------------- 84.6-100 the legend. almost bare: wind, the line breaking, the stamp; then the theme and D major on the end card
add(amb, wind(15.4, .8), 84.6, .05, -.2)
Sn('cellos', 'D2', 84.6, 8.0, .26, 0, .12, attack=1.5)
for k in range(6): add(fx, quill(.3, .7), 84.8 + k * .22, .015, 0)   # the gold line drawn
add(fx, crackle(1.0), 86.5, .05, 0)
for k in range(7): add(fx, X.click(R.uniform(.8, 1.4), .5), 86.6 + k * .12 + R.uniform(0, .05), .015, R.uniform(-.5, .5))
Sn('violin', 'Eb5', 86.6, 2.0, .26, 0, .12, attack=.4)
add(fx, paper(.8), 87.4, .04, 0)
for k in range(5): add(fx, quill(.3, .8), 89.3 + k * .35, .02, -.3 + .15 * k)   # the timeline, stroke by stroke
Sn('glockenspiel', 'A5', 90.6, 1.4, .28, .1, .07)
LG = 92.9   # LEGEND
add(fx, X.thump(1, 60), LG, .26, 0); Sn('timpani', 'D2', LG, 2.0, .7, 0, .34); Hit('frame_drum', 'large', LG, .7, 0, .3)
YR = 94.3   # 1270 - 1974
for j, n in enumerate(['D3', 'A3', 'D4', 'F4', 'A4']): Sn('organ_soft', n, YR, 3.0, .3, -.2 + .1 * j, .14, attack=.5)
harp_bed(YR, 97.0, LOW, .32, .22)
EC = 97.0   # the end card: the theme's close, and D major
for j, n in enumerate(['D3', 'A3', 'D4', 'F#4', 'A4']): Sn('organ_soft', n, EC, DUR - EC + 2, .38, -.25 + .12 * j, .2, attack=.5)
Sn('organ_pedal', 'D2', EC, DUR - EC + 2, .3, 0, .05, attack=.6)
for j, n in enumerate(['D3', 'A3', 'D4', 'F#4', 'A4', 'D5', 'F#5', 'A5']): Sn('harp', n, EC + .1 + j * .07, 3.0, .46, -.3 + .08 * j, .3)
Sn('violin', 'F#5', EC + .3, 1.4, .44, -.1, .26, attack=.1); Sn('violin', 'D5', EC + 1.6, 1.6, .42, -.1, .24, attack=.12)
Sn('tubular_bells', 'D4', EC + .05, 3.0, .38, .3, .18)

# ---------------------------------------------------------------- voice
VOT = json.load(open(os.path.join(HERE, 'scripts', 'vo.json')))
voice = np.zeros(N + PAD)
for i in range(1, 12):
    x, sr = sf.read(os.path.join(HERE, 'voices', f'v{i}.wav'), dtype='float32')
    if x.ndim > 1: x = x.mean(1)
    x = hp(soxr.resample(x, sr, SR), 80); s = int(VOT[f'v{i}'] * SR); voice[s:s + len(x)] += x[:len(voice) - s]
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
sf.write(os.path.join(HERE, 'assets', 'audio', 'sheba-mix.wav'), mix, SR)
open(os.path.join(HERE, 'assets', 'audio', 'instruments.txt'), 'w').write('\n'.join(S.credits(sorted(USED))))
print('mix.wav', round(len(mix) / SR, 3), 's  peak', round(float(np.abs(mix).max()), 3), ' instruments:', ', '.join(sorted(USED)))
