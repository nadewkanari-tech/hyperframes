"""Room 303 — every sound the tape recorded → mix.wav (48 kHz stereo). No score.
100 Hz hum (50 Hz mains) gated by the light / tape hiss / keys / steps / knocks and the knocks from inside / PA (chime + voice through a ceiling
speaker, flat in the morning) / the operator's quiet speech and breathing / a krar tune on a radio through the wall of 302 / low drone /
camera mechanics (motor, lens cap, AF) / blackout ballasts / tracking tear / held breath (digital zero) / the drop / battery beeps.
All times from events.json (window.EV). Also writes voices_fx/<id>.wav for the whisper re-check."""
import sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__))
LIB = os.environ.get('LIB', '/home/user/lemo-opuscar')
sys.path.insert(0, LIB)
import numpy as np, soundfile as sf, soxr
from scipy.ndimage import uniform_filter1d, maximum_filter1d
from core.audio.sfx import SR, bp, lp, hp, add, limit, compress
from core.audio import sampler as S
from core.audio.pluck import pluck

rng = np.random.default_rng(303)
E = json.load(open(os.path.join(HERE, 'events.json'))); DUR = E['dur']; EV = E['ev']; N = int(DUR * SR) + SR
ev = lambda ty: [e for e in EV if e['type'] == ty]
one = lambda ty: ev(ty)[0]
tt = np.arange(N) / SR
def nz(n): return rng.standard_normal(n)
def sec(d): return int(round(d * SR))
def env_ar(n, a, r):
    x = np.ones(n); na = min(n, sec(a)); x[:na] = np.linspace(0, 1, na)
    nr = min(n, sec(r)); x[n - nr:] *= np.exp(-np.linspace(0, 5, nr)); return x
def fade(n, fi=.01, fo=.01):
    x = np.ones(n); a, b = min(n, sec(fi)), min(n, sec(fo)); x[:a] = np.linspace(0, 1, a); x[n - b:] *= np.linspace(1, 0, b); return x
def bus(): return np.zeros((N, 2))
def put(b, x, t, g=1., pan=0.):
    if x.ndim == 2:
        i = sec(t); j = min(N, i + len(x))
        if i < N and j > i: b[i:j] += x[:j - i] * g
    else: add(b, x.astype(np.float64), t, g, pan)

TOFF = one('recOff')['t']; TCAP = one('capOff')['t']; TEAR = one('tear'); HUSH = one('hush'); WAVE = one('wave')
TDROP = one('drop')['t']; TLAND = one('land')['t']; GAPOUT = one('gapOut')['t']; RADIO = one('radio'); TEMPTY = one('batEmpty')['t']
MORN = TEAR['t'] + .3
tH0, tH1 = HUSH['t'], HUSH['t'] + HUSH['d']
# light level heard by the hum: on, then the blackout wave reaches the camera, dark until the tear, morning bright
G = np.ones(N)
w0, w1 = WAVE['t'], WAVE['t'] + WAVE['d']
G = np.where((tt > w0) & (tt < MORN), np.clip(1 - (tt - w0) / (w1 - w0), .0, 1) ** 1.5, G)
alive = (tt < TOFF).astype(float)

# ———————— Voices ————————
def load_voice(i):
    y, sr = sf.read(os.path.join(HERE, 'voices', i + '.wav'))
    if y.ndim > 1: y = y.mean(1)
    return soxr.resample(y, sr, SR)
def tapewow(x, depth, rate=.55, flutter=.0015):
    n = len(x); t = np.arange(n) / SR
    sp = 1 + depth * np.sin(2 * np.pi * rate * t) + flutter * np.sin(2 * np.pi * 7.3 * t)
    pos = np.cumsum(sp); pos = pos - pos[0]
    return np.interp(np.clip(pos, 0, n - 1), np.arange(n), x)
def pitch(x, semis):   # resample: lower and slower, like a tape drifting flat
    r = 2 ** (semis / 12); return soxr.resample(x, SR, SR * r) if semis else x
def speaker(x, far=.5, wow=0.):
    y = bp(x, 300 + 80 * far, 3900 - 1200 * far, 2)
    y = y + .5 * bp(y, 1000, 1600, 2)
    y = np.tanh(2.2 * y / (np.abs(y).max() + 1e-9)) / np.tanh(2.2)
    if wow: y = tapewow(y, wow)
    st = np.stack([y, y], 1)
    wet = S.room(np.pad(st, ((0, sec(2.5)), (0, 0))).astype(np.float32), size=.5 + .3 * far, mix=1.0, damp=.6)
    dry = np.pad(st, ((0, sec(2.5)), (0, 0)))
    return dry * (1 - .4 * far) + wet * (.18 + .5 * far)
def murmur(x, quiet=False):
    x = x / (np.abs(x).max() + 1e-9)
    envl = uniform_filter1d(np.abs(x), sec(.03))
    air = bp(nz(len(x)), 1400, 6000, 2) * envl * (1.4 if quiet else .9)
    y = x * (.6 if quiet else .8) + lp(x, 260) * .9 + air * .35
    y = hp(y, 70)
    y = compress(y / (np.abs(y).max() + 1e-9), .25, 3.0)
    return y / (np.abs(y).max() + 1e-9)

os.makedirs(os.path.join(HERE, 'voices_fx'), exist_ok=True)
vo, pa = bus(), bus()
voice_act = np.zeros(N)
for e in ev('line'):
    i, t = e['id'], e['t']; x = load_voice(i)
    if e['who'] == 'PA':
        flat = t > TEAR['t']
        if flat: x = pitch(x, -.45)
        y = speaker(x, .38, .004 if flat else 0.)
        y = y / (np.abs(y).max() + 1e-9)
        put(pa, y, t, .6)
        sf.write(os.path.join(HERE, 'voices_fx', i + '.wav'), y[:, 0].astype(np.float32), SR)
    else:
        y = murmur(x, quiet=i == 'o4')
        put(vo, y, t, .42 if i == 'o4' else .52, -.05)
        sf.write(os.path.join(HERE, 'voices_fx', i + '.wav'), y.astype(np.float32), SR)
    a = sec(t); voice_act[a:a + len(x)] = 1
# Chime: three soft bell tones (original), through the same speaker; flat after the tear
def bell(f, d=1.6):
    k = sec(d); t = np.arange(k) / SR
    return sum(a * np.sin(2 * np.pi * f * m * t) * np.exp(-t / (d * .35 / m ** .5)) for m, a in [(1, 1), (2.0, .3), (3.01, .12), (4.2, .06)]) * fade(k, .004, .2)
for e in ev('chime'):
    det = 2 ** (-.55 / 12) if e['flat'] else 1.
    c = np.zeros(sec(2.4))
    for j, (f, dt) in enumerate([(659.3, 0), (523.3, .36), (784.0, .72)]):
        n = bell(f * det); a = sec(dt); c[a:a + len(n)] += n[:len(c) - a]
    sc = speaker(c, .42); put(pa, sc * .4 / (np.abs(sc).max() + 1e-9), e['t'])
    voice_act[sec(e['t']):sec(e['t'] + 1.2)] = np.maximum(voice_act[sec(e['t']):sec(e['t'] + 1.2)], .6)

# ———————— Hum: 100 Hz family, gated by the light ————————
wob = 1 + .004 * np.sin(2 * np.pi * .13 * tt) + .002 * np.sin(2 * np.pi * .71 * tt)
ph = 2 * np.pi * 100 * np.cumsum(wob) / SR
hum = sum(a * np.sin(k * ph + k * 1.3) for k, a in [(1, 1.), (2, .55), (3, .42), (4, .22), (5, .16), (7, .06)])
buzz = bp(np.sign(np.sin(ph)) * .3 + nz(N) * .05, 900, 3200, 2) * .5
whine = np.sin(2 * np.pi * 8700 * tt + .3 * np.sin(2 * np.pi * .2 * tt)) * .05
near = 1 + .35 * np.clip((tt - TCAP) / .5, 0, 1) * (tt < 13.5)          # closer at the start: by a wall
hum_bed = (hum * .1 + buzz * .05 + whine * .25) * G * near
for k in range(7):
    t0 = rng.uniform(5, 40); d = rng.uniform(.4, 1.0); n = sec(d)
    z = bp(nz(n), 1800, 4200, 2) * (rng.random(n // 480 + 1).repeat(480)[:n] > .5) * env_ar(n, .05, .2)
    a = sec(t0); hum_bed[a:a + n] += z * .016
morning = np.clip((tt - MORN) / .2, 0, 1)
hum_bed *= (1 + .25 * morning) * alive
hb = np.stack([hum_bed, np.roll(hum_bed, 37)], 1)

# ———————— Tape hiss (louder while the lens cap is on: AGC) ————————
hiss = hp(nz(N), 3500, 2) * .006 * (1 + 1.2 * (tt < TCAP))
hiss = hiss * (alive + .5 * (tt >= TOFF))
hs = np.stack([hiss, np.roll(hiss, 91)], 1)

# ———————— Foley ————————
fx = bus()
for e in ev('step'):
    n = sec(.2); t = np.arange(n) / SR; v = e['v'] * rng.uniform(.8, 1.1) * (.8 if e['back'] else 1)
    th = np.sin(2 * np.pi * rng.uniform(62, 84) * t) * np.exp(-t / .045) + lp(nz(n), 320) * np.exp(-t / .05) * 1.4
    sq = bp(nz(n), 1400, 3600, 2) * np.exp(-np.maximum(t - .02, 0) / .02) * (t > .015) * rng.uniform(.12, .22)
    put(fx, (th * .8 + sq) * v, e['t'], .3, rng.uniform(-.15, .15))
for e in ev('rustle'):
    d = rng.uniform(.35, .6); n = sec(d)
    x = bp(nz(n), 1500, 6500, 2) * env_ar(n, d * .3, d * .5) * (.5 + .5 * np.abs(uniform_filter1d(nz(n), 300)) * 8)
    put(fx, x * e['v'], e['t'], .07, rng.uniform(-.3, .3))
def knock(inside):
    k = sec(.35); t = np.arange(k) / SR
    body = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t / d) for f, a, d in [(140, 1, .07), (310, .6, .05), (620, .3, .03), (1150, .15, .02)])
    tick = hp(nz(k), 1500) * np.exp(-t / .004) * .6
    x = body + tick
    if inside: x = lp(body, 900) * 1.3 + lp(nz(k), 300) * np.exp(-t / .03) * .3     # through the door: duller, closer to the floor
    return x
for e in ev('knock'):
    put(fx, knock(e['inside']), e['t'], .5 if e['inside'] else .42, -.25 if e['inside'] else -.1)
# keys at the start, before the cap comes off
for j in range(9):
    k = sec(.09); t = np.arange(k) / SR
    f = rng.uniform(2800, 5200); x = (np.sin(2 * np.pi * f * t) + .5 * np.sin(2 * np.pi * f * 1.47 * t)) * np.exp(-t / .03)
    put(fx, x, .2 + j * rng.uniform(.08, .2), .05, rng.uniform(-.4, .4))
def clack(n=.08):
    k = sec(n); t = np.arange(k) / SR
    return (hp(nz(k), 1500) * np.exp(-t / .006) + np.sin(2 * np.pi * 180 * t) * np.exp(-t / .02) * .8)
def motor(d, f0, f1):
    k = sec(d); t = np.arange(k) / SR; f = np.linspace(f0, f1, k); p = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(p) + .4 * np.sin(2 * p) + .2 * np.sin(3 * p)) * env_ar(k, .05, d * .6) * .3 + bp(nz(k), 800, 3000) * .05 * env_ar(k, .05, d * .6)
put(fx, clack(), 0.02, .3); put(fx, motor(.8, 90, 230), .06, .1)
put(fx, clack(.05) * .6 + lp(nz(sec(.05)), 2000) * .3, TCAP, .25)                 # the lens cap pops off
put(fx, clack(), TOFF, .45); put(fx, motor(.7, 230, 60), TOFF + .03, .14)
for e in ev('af'):
    for j in range(rng.integers(3, 6)):
        k = sec(.012); c = hp(nz(k), 3000) * np.exp(-np.arange(k) / SR / .002); put(fx, c, e['t'] + j * rng.uniform(.04, .09), .08)
for e in ev('creak'):   # floorboards inside 303 under the feet
    k = sec(.5); t = np.arange(k) / SR
    f = 6 + 5 * np.sin(np.pi * t / t[-1])
    pulses = (np.diff(np.floor(np.cumsum(f * 50 / SR)), prepend=0) > 0).astype(float)
    cr = sum(bp(pulses, fc * .9, fc * 1.1, 2) for fc in (180, 330, 610)) * fade(k, .1, .2)
    put(fx, lp(cr, 900) / (np.abs(cr).max() + 1e-9), e['t'], .07, -.25)
# the blackout wave: each panel's ballast clicks off, far to near (louder as it nears)
for j in range(22):
    u = j / 21; t0 = w0 + u * (w1 - w0); k = sec(.1); t = np.arange(k) / SR
    tink = (np.sin(2 * np.pi * 3150 * t) + .6 * np.sin(2 * np.pi * 4720 * t)) * np.exp(-t / .025) + lp(nz(k), 900) * np.exp(-t / .015) * .6
    put(fx, tink, t0, .02 + .16 * u ** 2, rng.uniform(-.2, .2))
# the drop: plastic body hits the carpet, a rattle, the lens barrel settling
k = sec(.6); t = np.arange(k) / SR
hit = np.sin(2 * np.pi * 75 * t) * np.exp(-t / .06) + lp(nz(k), 1200) * np.exp(-t / .03) + hp(nz(k), 2500) * np.exp(-t / .01) * .5
put(fx, hit, TLAND, .55)
put(fx, hp(nz(sec(.25)), 1800) * np.exp(-np.arange(sec(.25)) / SR / .05) * .4, TLAND + .12, .2)
put(fx, bp(nz(sec(.35)), 900, 5000) * fade(sec(.35), .05, .2) * .5, TDROP, .12)              # the hand's cloth letting go
# battery warning beeps, then the motor dies when the picture freezes
for j, tb in enumerate(np.arange(one('batBlink')['t'], TEMPTY, 1.0)):
    k = sec(.12); t = np.arange(k) / SR; put(fx, np.sin(2 * np.pi * 2900 * t) * fade(k, .005, .02), tb, .06)
put(fx, motor(1.0, 220, 30), TEMPTY, .14)

# ———————— Breathing ————————
br = bus()
def breath(tin, d_in, d_out, g):
    n1, n2 = sec(d_in), sec(d_out)
    a = bp(nz(n1), 900, 2800, 2) * np.sin(np.linspace(0, np.pi, n1)) ** 1.5
    b = bp(nz(n2), 400, 1900, 2) * np.sin(np.linspace(0, np.pi, n2)) ** 2 * .7
    put(br, a, tin, g); put(br, b, tin + d_in + .08, g)
ans = [e['t'] for e in ev('knock') if e['inside']][0]
me_lines = [(e['t'], e['t'] + 1.6) for e in ev('line') if e['who'] == 'ME']
t = 1.6
while t < TEAR['t']:
    if t < ans: per, g = 3.6, .018
    elif t < tH0 - .5: per, g = 1.5, .045
    elif t < tH1 + .25: t = tH1 + .3; breath(t, .15, 1.4, .05); t += 2.0; continue
    else: per, g = 1.3, .05
    if not any(a - .6 < t < b for a, b in me_lines): breath(t, per * .3, per * .38, g * 1.5)
    t += per * rng.uniform(.92, 1.08)

# ———————— Radio through the wall of 302: an original krar tune in tizita (pentatonic major), stops dead at the answer ————————
r0, r1 = RADIO['t'], RADIO['t'] + RADIO['d']
rad = np.zeros(N)
beat = .52
scale = [57, 59, 61, 64, 66, 69, 71, 73]          # A B C# E F# A B C#
phr = [5, 4, 3, 4, 2, 3, 1, 0, 2, 3, 4, 3, 1, 2, 0, 0]
k = 0; tb = r0 - 6.0                               # the song is already playing
while tb < r1:
    p = scale[phr[k % len(phr)]] + (12 if (k // 16) % 2 else 0)
    n = pluck('harp', p, .9, vel=.6 + .2 * rng.random(), bright=.65, t60=1.6)
    a = sec(tb)
    if a >= 0: rad[a:a + len(n)] += n[:max(0, min(len(n), N - a))]
    if k % 2 == 0:
        n2 = pluck('harp', scale[0] - 12 + (5 if (k // 8) % 2 else 0), .9, vel=.55, t60=2.0); a2 = sec(tb)
        if a2 >= 0: rad[a2:a2 + len(n2)] += .7 * n2[:max(0, min(len(n2), N - a2))]
    # kebero-like hand drum on the beat, soft
    kk = sec(.25); td = np.arange(kk) / SR
    dr = np.sin(2 * np.pi * 95 * td) * np.exp(-td / .07) + lp(nz(kk), 700) * np.exp(-td / .02) * .5
    if a >= 0 and k % 2 == 0: rad[a:a + kk] += dr[:max(0, min(kk, N - a))] * .5
    tb += beat; k += 1
rad[:max(0, sec(r0))] = 0
rad = rad * np.clip((r1 - tt) / .02, 0, 1) * np.clip((tt - r0) / .8, 0, 1)
rad = lp(bp(rad, 180, 2600, 2), 900)                # a small radio, through a wall
rad = np.tanh(rad * 2) * .5
rw = S.room(np.stack([rad, rad], 1).astype(np.float32), size=.35, mix=.55, damp=.75)
rw[:, 0] *= .6                                     # 302 is on the east side: mostly in the right ear

# ———————— Low drone: rises from the answer to the silence, comes back under the retreat ————————
dr_env = (np.clip((tt - ans) / (tH0 - ans), 0, 1) ** 1.3 * (tt < tH0) + np.clip((tt - tH1) / 2, 0, 1) * np.clip((MORN - tt) / .3, 0, 1) * .8)
wv = np.cumsum(nz(N)); wv = hp(wv - uniform_filter1d(wv, SR), 18)
drone = (lp(wv, 70) / (np.abs(lp(wv, 70)).max() + 1e-9) * .6 + np.sin(2 * np.pi * 44 * tt) * .5 + np.sin(2 * np.pi * 46.5 * tt) * .4 + np.sin(2 * np.pi * 88.4 * tt) * .2) * dr_env
drn = np.stack([drone, drone], 1)

# ———————— Assembly ————————
duck = 1 - .6 * np.clip(uniform_filter1d(maximum_filter1d(voice_act, sec(.3)), sec(.25)), 0, 1)
D = duck[:, None]
mix = hb * .42 * D + hs + fx + br + rw * .8 * D + drn * .1 * D + pa + vo
# tracking tear: the mix chopped + a burst of noise
a, b = sec(TEAR['t']), sec(TEAR['t'] + TEAR['d'])
gate = uniform_filter1d(np.repeat((rng.random((b - a) // 960 + 1) > .45).astype(float), 960)[:b - a], 48)
mix[a:b] *= gate[:, None]
burst = bp(nz(b - a), 300, 7000) * .12 * np.sin(np.linspace(0, np.pi, b - a)) ** .5 + bp(nz(b - a), 60, 400) * .08
mix[a:b] += np.stack([burst, np.roll(burst, 13)], 1)
# held breath: digital silence, tails included
a, b = sec(tH0), sec(tH1); mix[a - sec(.004):a] *= np.linspace(1, 0, sec(.004))[:, None]; mix[a:b] = 0
k = sec(.5); t = np.arange(k) / SR
thunk = np.sin(2 * np.pi * 48 * t) * np.exp(-t / .12) + lp(nz(k), 500) * np.exp(-t / .05) * .6 + bp(np.sign(np.sin(2 * np.pi * 100 * t)), 1500, 4000) * np.exp(-t / .08) * .15
put(mix, thunk, tH1, .3)
# after the picture freezes the sound dies with the motor; after REC off only hiss
a = sec(TEMPTY + .9); mix[a:] *= np.clip(1 - (tt[a:] - TEMPTY - .9) / .3, 0, 1)[:, None]
a = sec(TOFF + .25); mix[a:] = hs[a:] * .8
mix = mix[:int(DUR * SR)]
for c in range(2): mix[:, c] = limit(mix[:, c], .95)
sf.write(os.path.join(HERE, 'mix.wav'), mix.astype(np.float32), SR)
def db(x): return 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-12)
print('mix peak %.3f  rms %.1f dB' % (np.abs(mix).max(), db(mix)))
for name, b_ in [('hum', hb * .42), ('hiss', hs), ('fx', fx), ('breath', br), ('radio', rw * .5), ('drone', drn * .1), ('pa', pa), ('vo', vo)]:
    print('  %-7s %6.1f dB' % (name, db(b_[:int(DUR * SR)])))
