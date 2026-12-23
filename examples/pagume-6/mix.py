"""Pagume 6 — every sound the camcorder recorded → mix.wav (48 kHz stereo). No score.
Rain on the glass (lobby) and on the roof (upstairs) / 100 Hz hum gated by the fixtures / tape hiss / a krar tune on the desk radio that
warbles flat when she comes and stops dead / her bare feet (a shuffle, near and far) and the clerk's shoes by surface / paper, key,
the switchboard buzzer, the phone bell, the receiver, a dead line / the camera lamp / a door / the low drone / held silence (digital
zero) / tracking tear / morning: the city far off and the same radio, very far / the desk bell. Her voice: dry and close, through the
phone once. All times from events.json (window.EV). Also writes voices_fx/<id>.wav for the speech re-check."""
import sys, os, json
HERE = os.path.dirname(os.path.abspath(__file__))
LIB = os.environ.get('LIB', '/home/user/lemo-opuscar')
sys.path.insert(0, LIB)
import numpy as np, soundfile as sf, soxr
from scipy.ndimage import uniform_filter1d, maximum_filter1d
from core.audio.sfx import SR, bp, lp, hp, add, limit, compress
from core.audio import sampler as S
from core.audio.pluck import pluck

rng = np.random.default_rng(1987)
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
def nrm(x): return x / (np.abs(x).max() + 1e-9)
def span(t0, t1, a=.05, r=.05):
    return np.clip((tt - t0) / max(a, 1e-3), 0, 1) * np.clip((t1 - tt) / max(r, 1e-3), 0, 1)

C = one('curves'); fps = C['fps']
def curve(v): return np.interp(tt, np.arange(len(v)) / fps, v)
HUMC = curve(C['hum']); FEARC = curve(C['fear'])
OFFS = [e['t'] for e in ev('recOff')]; ONS = [e['t'] for e in ev('recOn')]
TOFF1, TOFF2 = OFFS[0], OFFS[1]; TON2 = ONS[1]
TEAR = one('tear'); MORN = one('morning')['t']
alive = ((tt < TOFF1) | ((tt >= TON2) & (tt < TOFF2))).astype(float)
HUSHES = [(e['t'], e['t'] + e['d']) for e in ev('hush')]

# ———————— Voices ————————
def load_voice(i):
    y, sr = sf.read(os.path.join(HERE, 'voices', i + '.wav'))
    if y.ndim > 1: y = y.mean(1)
    return soxr.resample(y, sr, SR)
def pitch(x, semis):
    r = 2 ** (semis / 12); return soxr.resample(x, SR, SR * r) if semis else x
def murmur(x, quiet=False):
    """the clerk behind the camera: very close, low, a little breath in it"""
    x = nrm(x)
    envl = uniform_filter1d(np.abs(x), sec(.03))
    air = bp(nz(len(x)), 1400, 6000, 2) * envl * (1.4 if quiet else .9)
    y = x * (.6 if quiet else .8) + lp(x, 260) * .9 + air * .35
    y = hp(y, 70)
    return nrm(compress(nrm(y), .25, 3.0))
def her(x, close=1.):
    """an old woman's voice, dry: a little lower, breath riding on it, a small hard room behind"""
    x = nrm(pitch(x, -.6))
    envl = uniform_filter1d(np.abs(x), sec(.025))
    air = bp(nz(len(x)), 2500, 7500, 2) * envl * 1.2
    y = x * .85 + air * .22 + lp(x, 220) * .35 * close
    y = hp(y, 90)
    y = nrm(compress(nrm(y), .2, 3.5))
    st = np.stack([y, y], 1)
    wet = S.room(np.pad(st, ((0, sec(1.2)), (0, 0))).astype(np.float32), size=.32, mix=1.0, damp=.7)
    return np.pad(st, ((0, sec(1.2)), (0, 0))) + wet * (.08 + .15 * (1 - close))
def phone(x):
    """her voice in the receiver, heard from the receiver a metre away"""
    x = nrm(pitch(x, -1.0))
    y = bp(x, 340, 3200, 4)
    y = np.tanh(3 * nrm(y)) / np.tanh(3)
    y = y + bp(nz(len(y)), 400, 3000) * .03
    st = np.stack([y, y], 1)
    wet = S.room(np.pad(st, ((0, sec(1.0)), (0, 0))).astype(np.float32), size=.4, mix=1.0, damp=.6)
    return np.pad(st, ((0, sec(1.0)), (0, 0))) * .7 + wet * .35

os.makedirs(os.path.join(HERE, 'voices_fx'), exist_ok=True)
vo = bus()
voice_act = np.zeros(N)
for e in ev('line'):
    i, t = e['id'], e['t']; x = load_voice(i)
    if e['who'] == 'HER':
        if i == 'w5': y = phone(x); g = .34
        elif i == 'w6': y = her(x, 1.0); g = .5           # beside the lens, in the dark
        else: y = her(x, .7); g = .42
        y = y / (np.abs(y).max() + 1e-9)
        put(vo, y, t, g)
        sf.write(os.path.join(HERE, 'voices_fx', i + '.wav'), y[:, 0].astype(np.float32), SR)
    else:
        q = i in ('d13', 'd15', 'd16', 'd11', 'd9')
        y = murmur(x, quiet=q)
        put(vo, y, t, .42 if q else .5, -.04)
        sf.write(os.path.join(HERE, 'voices_fx', i + '.wav'), y.astype(np.float32), SR)
    a = sec(t); voice_act[a:a + len(x)] = 1

# ———————— Hum: 100 Hz family, follows the fixtures near the camera ————————
G = uniform_filter1d(HUMC, sec(.01))
wob = 1 + .004 * np.sin(2 * np.pi * .13 * tt) + .002 * np.sin(2 * np.pi * .71 * tt)
ph = 2 * np.pi * 100 * np.cumsum(wob) / SR
hum = sum(a * np.sin(k * ph + k * 1.3) for k, a in [(1, 1.), (2, .55), (3, .42), (4, .22), (5, .16), (7, .06)])
buzz = bp(np.sign(np.sin(ph)) * .3 + nz(N) * .05, 900, 3200, 2) * .5
whine = np.sin(2 * np.pi * 8700 * tt + .3 * np.sin(2 * np.pi * .2 * tt)) * .04
hum_bed = (hum * .1 + buzz * .05 + whine * .25) * G * alive
hum_bed *= 1 + .5 * span(one('buzz')['t'], TOFF1, .5, .05)      # the switchboard's own transformer, once the lamp is lit
hb = np.stack([hum_bed, np.roll(hum_bed, 37)], 1)

# ———————— Tape hiss ————————
hiss = hp(nz(N), 3500, 2) * .006
hiss = hiss * (alive + .45 * (1 - alive))
hs = np.stack([hiss, np.roll(hiss, 91)], 1)

# ———————— Rain ————————
def rain_bed(n, bright):
    w = bp(nz(n), 300, 900 + 4000 * bright, 2) * .6 + lp(nz(n), 260) * .5
    drops = (rng.random(n) > .9985).astype(float) * rng.uniform(.3, 1, n)
    dr = bp(drops, 1500, 5000 * bright + 1200, 2) * 3
    return w * (.85 + .15 * np.sin(2 * np.pi * .07 * np.arange(n) / SR)) + dr
rn = bus()
for e in ev('rain'):
    n = sec(e['d'] + .2)
    if e['inside']:
        # lobby: rain on the glass doors and the street beyond; closer while the camera is by the entrance
        x = rain_bed(n, .55)
        put(rn, np.stack([x, np.roll(x, 211)], 1) * fade(n, .02, .02)[:, None], e['t'], .05)
    else:
        # upstairs: rain far off on the roof, very low; the room's window lets more in
        x = lp(rain_bed(n, .25), 700)
        t0 = e['t']; tl = t0 + np.arange(n) / SR
        wnd = 1 + 1.4 * np.clip(1 - np.abs(tl - 122.2) / 1.6, 0, 1)
        put(rn, np.stack([x, np.roll(x, 97)], 1) * (fade(n, .02, .02) * wnd)[:, None], t0, .045)
# stairs dampen the lobby rain the further up the camera goes
rn *= (1 - .6 * ((tt > 59.4) & (tt < 78.4)) * np.clip((tt - 59.4) / 4, 0, 1))[:, None]

# ———————— Radio on the desk: an original tune in tizita mode (krar-like pluck), warbles flat as she comes, stops dead ————————
def radio_song(t0, t1, warp=None, far=False):
    out = np.zeros(N)
    beat = .5
    scale = [57, 59, 61, 64, 66, 69, 71, 73]
    phr = [3, 2, 1, 2, 0, 1, 3, 4, 5, 4, 3, 2, 1, 2, 0, 0]
    k = 0; tb = t0 - 4.0
    while tb < t1:
        p = scale[phr[k % len(phr)]] + (12 if (k // 16) % 2 else 0)
        n = pluck('pipa', p, .8, vel=.55 + .2 * rng.random(), bright=.55, t60=1.2)
        a = sec(tb)
        if a >= 0: out[a:a + len(n)] += n[:max(0, min(len(n), N - a))]
        if k % 2 == 0:
            n2 = pluck('harp', scale[0] - 12 + (5 if (k // 8) % 2 else 0), .9, vel=.5, t60=1.6)
            if a >= 0: out[a:a + len(n2)] += .6 * n2[:max(0, min(len(n2), N - a))]
            kk = sec(.25); td = np.arange(kk) / SR
            dr = np.sin(2 * np.pi * 95 * td) * np.exp(-td / .07) + lp(nz(kk), 700) * np.exp(-td / .02) * .5
            if a >= 0: out[a:a + kk] += dr[:max(0, min(kk, N - a))] * .45
        tb += beat; k += 1
    out[:max(0, sec(t0))] = 0
    if warp is not None:
        # from the first flicker the tape-radio drifts: playback speed sags, wow deepens
        a, b = sec(warp), sec(t1)
        seg = out[a:b].copy(); n = len(seg); tl = np.arange(n) / SR
        depth = np.clip(tl / (n / SR), 0, 1)
        sp = 1 - .07 * depth ** 1.4 + (.004 + .03 * depth) * np.sin(2 * np.pi * .9 * tl)
        pos = np.cumsum(sp); pos -= pos[0]
        out[a:b] = np.interp(np.clip(pos, 0, n - 1), np.arange(n), seg)
        out[a:b] += bp(nz(n), 500, 3000) * .05 * depth                    # static creeping in
    out = out * np.clip((t1 - tt) / .015, 0, 1) * np.clip((tt - t0) / .05, 0, 1)
    out = bp(out, 220, 3000 if not far else 1600, 2)                       # a small transistor speaker
    out = np.tanh(nrm(out) * 2.2) * .5
    return out
rd = bus()
for e in ev('radio'):
    if e.get('far'):
        x = lp(radio_song(e['t'], e['t'] + e['d'], far=True), 900)
        w = S.room(np.stack([x, x], 1).astype(np.float32), size=.7, mix=.8, damp=.75)
        put(rd, w * np.array([.5, .3]), 0, .22)                           # another room in the hotel, its door open
    else:
        x = radio_song(e['t'], e['t'] + e['d'], warp=e.get('warp'))
        w = S.room(np.stack([x, x], 1).astype(np.float32), size=.3, mix=.25, damp=.7)
        put(rd, w * np.array([.75, .95]), 0, .32)                         # on the desk, right of the camera
# the radio is quieter once the camera is off the desk (stairs), it is cut at f3 anyway

# ———————— Foley ————————
fx = bus()
for e in ev('step'):
    n = sec(.22); t = np.arange(n) / SR; v = e['v'] * rng.uniform(.8, 1.1); s = e['surf']
    if s == 'carpet':
        x = lp(nz(n), 500) * np.exp(-t / .05) * 1.2 + np.sin(2 * np.pi * rng.uniform(60, 75) * t) * np.exp(-t / .04) * .6
        g = .16
    else:
        heel = np.sin(2 * np.pi * rng.uniform(70, 95) * t) * np.exp(-t / .035) + lp(nz(n), 900) * np.exp(-t / .03)
        click = hp(nz(n), 2200) * np.exp(-t / .006) * (.9 if s == 'terrazzo' else .6)
        sc = bp(nz(n), 1200, 4000) * np.exp(-np.maximum(t - .03, 0) / .03) * (t > .025) * .25
        x = heel * .8 + click + sc
        g = .26 if s == 'terrazzo' else .3
    if s == 'stair':
        x = x + lp(x, 300) * .5
    tl = e['t']
    room = .35 if s != 'carpet' else .15
    w = S.room(np.stack([x, x], 1).astype(np.float32), size=.55, mix=room, damp=.6)
    put(fx, w * v, tl, g)
# her feet: bare skin on stone, a slow uneven shuffle, the hem dragging after
for e in ev('shuffle'):
    d = rng.uniform(.45, .7); n = sec(d); t = np.arange(n) / SR
    pad = lp(nz(n), 450) * np.exp(-t / .06) * 1.2 + bp(nz(n), 700, 2200) * np.exp(-t / .03) * .3
    drag = bp(nz(n), 900, 4800) * np.sin(np.pi * np.clip((t - .05) / (d - .05), 0, 1)) ** 2 * .35
    x = pad + drag
    far = e.get('far', 0)
    if far: x = lp(x, 1400)
    w = S.room(np.stack([x, x], 1).astype(np.float32), size=.65, mix=.4 + .4 * far, damp=.65)
    put(fx, w, e['t'], (.13 if not far else .07) * (1.1 if e.get('alt') else 1))
for e in ev('rustle'):
    d = rng.uniform(.35, .6); n = sec(d)
    x = bp(nz(n), 1500, 6500, 2) * env_ar(n, d * .3, d * .5) * (.5 + .5 * np.abs(uniform_filter1d(nz(n), 300)) * 8)
    put(fx, x * e['v'], e['t'], .06, rng.uniform(-.3, .3))
def clack(n=.08):
    k = sec(n); t = np.arange(k) / SR
    return (hp(nz(k), 1500) * np.exp(-t / .006) + np.sin(2 * np.pi * 180 * t) * np.exp(-t / .02) * .8)
def motor(d, f0, f1):
    k = sec(d); t = np.arange(k) / SR; f = np.linspace(f0, f1, k); p = 2 * np.pi * np.cumsum(f) / SR
    return (np.sin(p) + .4 * np.sin(2 * p) + .2 * np.sin(3 * p)) * env_ar(k, .05, d * .6) * .3 + bp(nz(k), 800, 3000) * .05 * env_ar(k, .05, d * .6)
for t0 in ONS: put(fx, clack(), t0, .35); put(fx, motor(.7, 90, 230), t0 + .03, .1)
for t0 in OFFS: put(fx, clack(), t0 - .02, .4); put(fx, motor(.6, 230, 60), t0, .12)
for e in ev('af'):
    for j in range(rng.integers(3, 6)):
        k = sec(.012); c = hp(nz(k), 3000) * np.exp(-np.arange(k) / SR / .002); put(fx, c, e['t'] + j * rng.uniform(.04, .09), .07)
for e in ev('zoom'):
    k = sec(e['d']); t = np.arange(k) / SR
    z = np.sin(2 * np.pi * (1900 + 120 * np.sin(2 * np.pi * 3 * t)) * t) * .2 + bp(nz(k), 2500, 6000) * .2
    put(fx, z * fade(k, .05, .08), e['t'], .05)
for e in ev('whoosh'):
    k = sec(.45); t = np.arange(k) / SR
    w = lp(nz(k), 400) * np.sin(np.pi * t / t[-1]) ** 2 * 1.5 + bp(nz(k), 800, 3000) * np.sin(np.pi * t / t[-1]) ** 3 * .3
    put(fx, w, e['t'], .18)
# paper: the rule sheet picked up and put down; the key: lifted off its hook, swinging
def paper(d=.45):
    n = sec(d); x = bp(nz(n), 2000, 9000, 2) * env_ar(n, .03, d * .6)
    x *= .4 + .6 * (rng.random(n // 200 + 1).repeat(200)[:n] > .55)
    return x
put(fx, paper(.5), one('setdown')['t'], .1)
for e in ev('pickup'):
    put(fx, paper(.4), e['t'], .09)
def tink(f, d=.12):
    k = sec(d); t = np.arange(k) / SR
    return (np.sin(2 * np.pi * f * t) + .5 * np.sin(2 * np.pi * f * 2.76 * t)) * np.exp(-t / .03)
for e in ev('pickup')[1:]:
    put(fx, tink(3400) + tink(4100) * .6, e['t'] + .1, .07, .1)
ks = one('keyswing')['t']
for j in range(7):   # the brass tag knocks the key, slower and slower
    put(fx, tink(rng.uniform(3000, 4400), .09), ks + .62 * (1 - .82 ** j) / (1 - .82) * .82 + rng.uniform(0, .03), .055 * .75 ** j, .1)
# lights: each flicker clicks the ballasts and the hum drops out
for e in ev('flicker'):
    for j in range(3):
        k = sec(.1); t = np.arange(k) / SR
        tk = (np.sin(2 * np.pi * 3150 * t) + .6 * np.sin(2 * np.pi * 4720 * t)) * np.exp(-t / .025) + lp(nz(k), 900) * np.exp(-t / .015) * .6
        put(fx, tk, e['t'] + j * rng.uniform(.05, .18), .05, rng.uniform(-.3, .3))
# the switchboard: the 404 lamp's relay buzzer (a hard 50 Hz rasp), loud once, then a faint chatter under everything
b = one('buzz'); k = sec(1.3); t = np.arange(k) / SR
rasp = bp(np.sign(np.sin(2 * np.pi * 50 * t)) + .3 * nz(k), 150, 4000, 2) * fade(k, .005, .08)
put(fx, rasp, b['t'], .16, -.1)
k = sec(b['d']); t = np.arange(k) / SR
chat = bp(np.sign(np.sin(2 * np.pi * 50 * t)), 300, 2500) * (.5 + .5 * (np.sin(2 * np.pi * .4 * t) > .6)) * fade(k, 1.0, .02)
put(fx, chat, b['t'] + 1.3, .008, -.1)
# the telephone: an old bell set, two clappers at 20 Hz
for e in ev('ring'):
    k = sec(e['d']); t = np.arange(k) / SR
    gate = (np.sin(2 * np.pi * 20 * t) > 0).astype(float)
    gate = uniform_filter1d(gate, 40)
    bellt = sum(a * np.sin(2 * np.pi * f * t) for f, a in [(1180, 1), (1720, .7), (2410, .45), (3350, .3), (4600, .15)])
    x = bellt * gate * fade(k, .01, .15) + bp(nz(k), 2000, 6000) * gate * .1
    w = S.room(np.stack([x, x], 1).astype(np.float32), size=.5, mix=.35, damp=.6)
    put(fx, w, e['t'], .11)
h = one('handset')
put(fx, clack(.06) * .7, h['t'] + .05, .18, -.05)                                    # the cradle hook springs up
k = sec(h['d']); t = np.arange(k) / SR
put(fx, bp(nz(k), 600, 3000) * np.sin(np.pi * t / t[-1]) ** 2 * .12, h['t'], .5)     # plastic scraping on plastic
# the open line: a faint hiss from the receiver while she speaks; then dead — a click, nothing, a far off-hook whine
tl0, tl1 = h['t'] + h['d'], one('deadline')['t']
k = sec(tl1 - tl0); put(fx, bp(nz(k), 500, 3000) * .02 * fade(k, .2, .01), tl0, .5)
put(fx, clack(.04) * .5, tl1, .12)
k = sec(TOFF1 - tl1 - .5); t = np.arange(k) / SR
put(fx, (np.sin(2 * np.pi * 1400 * t) + np.sin(2 * np.pi * 2060 * t)) * (np.sin(2 * np.pi * 10 * t) > 0) * .006 * fade(k, .3, .05), tl1 + .5, 1.0)
# the camera lamp: a click and a thin whine while on; off: a click, a fizz
torch_on = np.zeros(N)
ons = [e['t'] for e in ev('torch')]; offs = [e['t'] for e in ev('torchOff')]
for e in ev('torch'):
    put(fx, clack(.03) * .5, e['t'], .2, .05)
for e in ev('torchOff'):
    put(fx, clack(.03) * .4, e['t'], .18, .05)
    k = sec(.25); put(fx, hp(nz(k), 3000) * np.exp(-np.arange(k) / SR / .05) * .3, e['t'] + .02, .06)
for a in ons:
    bnd = min([o for o in offs if o > a] + [TEAR['t']])
    torch_on += span(a, bnd, .02, .01)
lampw = np.sin(2 * np.pi * 11800 * tt) * .02 * torch_on + bp(nz(N), 6000, 9000) * .006 * torch_on
# the door of 404: a long hinge creak and the door brushing the carpet
e = one('door'); k = sec(e['d']); t = np.arange(k) / SR
f = 5 + 9 * np.sin(np.pi * t / t[-1]) ** .7
pulses = (np.diff(np.floor(np.cumsum(f * 40 / SR)), prepend=0) > 0).astype(float)
cr = sum(bp(pulses, fc * .9, fc * 1.1, 2) * a for fc, a in [(420, 1), (760, .7), (1230, .45), (2100, .2)]) * fade(k, .1, .25)
cr = nrm(cr) + bp(nz(k), 300, 1500) * .1 * np.sin(np.pi * t / t[-1])
w = S.room(np.stack([cr, cr], 1).astype(np.float32), size=.7, mix=.5, damp=.6)
put(fx, w, e['t'], .16, .1)
# desk bell in the morning: one strike, a long ring in the lobby
e = one('bell'); k = sec(2.8); t = np.arange(k) / SR
bl = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t / dd) for f, a, dd in [(2093, 1, 1.1), (2093 * 2.32, .4, .5), (2093 * 4.1, .2, .25), (2093 * .51, .15, .8)])
bl += hp(nz(k), 2000) * np.exp(-t / .004) * .4
w = S.room(np.stack([bl, bl], 1).astype(np.float32), size=.75, mix=.45, damp=.5)
put(fx, w, e['t'], .13)

# ———————— Breathing: the clerk; faster as the fear rises ————————
br = bus()
def breath(tin, d_in, d_out, g):
    n1, n2 = sec(d_in), sec(d_out)
    a = bp(nz(n1), 900, 2800, 2) * np.sin(np.linspace(0, np.pi, n1)) ** 1.5
    b = bp(nz(n2), 400, 1900, 2) * np.sin(np.linspace(0, np.pi, n2)) ** 2 * .7
    put(br, a, tin, g); put(br, b, tin + d_in + .08, g)
me = [(e['t'] - .5, e['t'] + 2.0) for e in ev('line')]
t = 6.0
while t < TEAR['t']:
    fr = FEARC[min(N - 1, sec(t))]
    per = 3.6 - 2.3 * fr; g = .012 + .04 * fr
    if any(a <= t < b for a, b in HUSHES): t = [b for a, b in HUSHES if a <= t < b][0] + .25; breath(t, .15, 1.2, g * 1.5); t += 1.8; continue
    on = TOFF1 > t or t >= TON2
    if on and not any(a < t < b for a, b in me): breath(t, per * .3, per * .38, g * 1.5)
    t += per * rng.uniform(.9, 1.1)

# ———————— Low drone: when she is at the counter, and the fourth floor ————————
wv = np.cumsum(nz(N)); wv = hp(wv - uniform_filter1d(wv, SR), 18)
wlp = nrm(lp(wv, 70))
dr_env = np.zeros(N)
for e in ev('drone'):
    a, b = e['t'], e['t'] + e['d']
    dr_env = np.maximum(dr_env, np.clip((tt - a) / (b - a), 0, 1) ** 1.2 * (tt < b) * .8 + .2 * span(a, b, 1.5, .3))
drone = (wlp * .6 + np.sin(2 * np.pi * 41 * tt) * .5 + np.sin(2 * np.pi * 43.3 * tt) * .4 + np.sin(2 * np.pi * 82.2 * tt) * .18) * dr_env
drn = np.stack([drone, drone], 1)

# ———————— Morning: the city through the windows, birds ————————
mo = one('morning'); mm = span(mo['t'], mo['t'] + mo['d'], .3, .02)
city = lp(nz(N), 350) * .5 + bp(nz(N), 400, 1600) * .12
for j in range(6):   # far horns and a minibus call
    t0 = mo['t'] + rng.uniform(.8, mo['d'] - 1); k = sec(rng.uniform(.25, .5)); t = np.arange(k) / SR
    hn = bp(np.sign(np.sin(2 * np.pi * rng.uniform(380, 470) * t)), 300, 1500) * fade(k, .02, .06)
    a = sec(t0); city[a:a + k] += lp(hn, 1200) * .25
for j in range(9):
    t0 = mo['t'] + rng.uniform(.5, mo['d'] - .5); k = sec(rng.uniform(.08, .16)); t = np.arange(k) / SR
    f0 = rng.uniform(3200, 4600); ch = np.sin(2 * np.pi * (f0 + 900 * np.sin(np.pi * t / t[-1])) * t) * np.sin(np.pi * t / t[-1])
    a = sec(t0); city[a:a + k] += ch * .08
city *= mm
cy = np.stack([city, np.roll(city, 120)], 1)

# ———————— Assembly ————————
duck = 1 - .55 * np.clip(uniform_filter1d(maximum_filter1d(voice_act, sec(.3)), sec(.25)), 0, 1)
D = duck[:, None]
mix = hb * .3 * D + hs + fx + br + rn * D + rd * D + drn * .12 * D + cy * .06 + np.stack([lampw, lampw], 1) * .25 + vo
# tracking tear: the mix chopped + a burst of noise
a, b = sec(TEAR['t']), sec(TEAR['t'] + TEAR['d'])
gate = uniform_filter1d(np.repeat((rng.random((b - a) // 960 + 1) > .45).astype(float), 960)[:b - a], 48)
mix[a:b] *= gate[:, None]
burst = bp(nz(b - a), 300, 7000) * .12 * np.sin(np.linspace(0, np.pi, b - a)) ** .5 + bp(nz(b - a), 60, 400) * .08
mix[a:b] += np.stack([burst, np.roll(burst, 13)], 1)
# held silence: digital zero, tails included; each ends on the room coming back with a soft thump
for h0, h1 in HUSHES:
    a, b = sec(h0), sec(h1); mix[a - sec(.004):a] *= np.linspace(1, 0, sec(.004))[:, None]; mix[a:b] = 0
    k = sec(.5); t = np.arange(k) / SR
    thunk = np.sin(2 * np.pi * 48 * t) * np.exp(-t / .12) + lp(nz(k), 500) * np.exp(-t / .05) * .6
    put(mix, thunk, h1, .2)
# REC off: nothing recorded (zero) between the first stop and the restart, and after the last stop
for a0, b0 in [(TOFF1 + .05, TON2), (TOFF2 + .05, DUR)]:
    a, b = sec(a0), min(N, sec(b0)); mix[a:b] = 0
mix = mix[:int(DUR * SR)]
for c in range(2): mix[:, c] = limit(mix[:, c], .95)
sf.write(os.path.join(HERE, 'mix.wav'), mix.astype(np.float32), SR)
def db(x): return 20 * np.log10(np.sqrt((x ** 2).mean()) + 1e-12)
print('mix peak %.3f  rms %.1f dB' % (np.abs(mix).max(), db(mix)))
for name, b_ in [('hum', hb * .42), ('hiss', hs), ('fx', fx), ('breath', br), ('rain', rn), ('radio', rd), ('drone', drn * .12), ('vo', vo)]:
    print('  %-7s %6.1f dB' % (name, db(b_[:int(DUR * SR)])))
