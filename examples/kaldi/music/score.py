"""Kaldi and the Dancing Goats — original score. One scale for both worlds: D Eb G A Bb (the Japanese in scale, close to the
Ethiopian anchihoye mode). Shakuhachi, koto, shamisen, taiko, shime-daiko, hyoshigi. 96 BPM in the dance.
Run from the library root: .venv/bin/python <project>/music/score.py → music/score.wav, music/score.json
"""
import sys, os, json
LIB = os.environ.get('LIB', '/home/user/lemo-opuscar'); sys.path.insert(0, LIB)
import numpy as np, soundfile as sf
from scipy.signal import butter, sosfilt
from core.audio import sampler as S, pluck as P
from core.audio.sfx import SR, add

HERE = os.path.dirname(os.path.abspath(__file__))
EV = json.load(open(os.path.join(HERE, '..', 'events.json')))
DUR = EV['dur']; N = int(DUR * SR)
rng = np.random.default_rng(1671)
S.seed(1671)
def bpf(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], 'band', fs=SR, output='sos'), x)
def lpf(x, f, o=2): return sosfilt(butter(o, f, 'low', fs=SR, output='sos'), x)
def hpf(x, f, o=2): return sosfilt(butter(o, f, 'high', fs=SR, output='sos'), x)
def st(): return np.zeros((N, 2), np.float32)
stems = {k: st() for k in ['shamisen', 'shakuhachi', 'koto', 'taiko', 'hyoshigi']}
EVENTS = []
def mark(t, k, d): EVENTS.append((round(t, 3), k, d))

# ——————————————— hyoshigi (two hardwood sticks struck together) ———————————————
def hyoshigi(v=1.0):
    L = int(.5 * SR); t = np.arange(L) / SR
    y = np.zeros(L)
    for f, a, tau in [(1180, 1., .05), (2460, .7, .035), (3870, .45, .022), (5300, .25, .012), (760, .35, .07)]:
        y += a * np.sin(2 * np.pi * f * t + rng.random() * 6) * np.exp(-t / tau)
    cl = rng.standard_normal(L) * np.exp(-t / .0018); y += 1.6 * bpf(cl, 1500, 9000)
    y /= np.abs(y).max()
    s1 = S.hit('world_perc', 'claves', .9); s2 = S.hit('woodblock', 'a', .9)
    out = np.zeros(L); out[:min(L, len(s1))] += s1[:L] / (np.abs(s1).max() + 1e-9) * .8; out[:min(L, len(s2))] += s2[:L] / (np.abs(s2).max() + 1e-9) * .45
    out += y * .9
    # the two pieces hit almost together: a second transient 3 ms later
    d = int(.003 * SR); out[d:] += .35 * out[:-d]
    return (out / np.abs(out).max() * .85 * v).astype(np.float32)

# ——————————————— taiko ———————————————
def odaiko(v=1.0, big=False):
    L = int(2.4 * SR); t = np.arange(L) / SR
    f = 58 + 62 * np.exp(-t / .045)                       # pitch drops after the head is struck
    ph = 2 * np.pi * np.cumsum(f) / SR
    body = np.sin(ph) * np.exp(-t / (.55 if big else .42)) + .35 * np.sin(1.59 * ph + 1) * np.exp(-t / .22) + .18 * np.sin(2.14 * ph) * np.exp(-t / .12)
    don = bpf(rng.standard_normal(L), 90, 900) * np.exp(-t / .02) * .8   # the "don" of the struck head
    stick = bpf(rng.standard_normal(L), 1200, 5000) * np.exp(-t / .004) * .25  # stick
    syn = body + don + stick
    syn /= np.abs(syn).max()
    out = syn * .85
    for inst, var, g in [('gran_cassa', 'hit', .55), ('toms', 'low_mallet', .35), ('frame_drum', 'large', .3)]:
        s = S.hit(inst, var, min(1, .55 + .45 * v)); s = s[:L] / (np.abs(s).max() + 1e-9)
        out[:len(s)] += s * g
    out = lpf(out, 3500)
    return (out / np.abs(out).max() * v).astype(np.float32)
def cut(x, d):
    n = int(d * SR)
    if n >= len(x): return x
    x = x[:n].copy(); k = min(n, int(.08 * SR)); x[-k:] *= np.linspace(1, 0, k); return x
def shime(v=.6):
    L = int(.6 * SR); t = np.arange(L) / SR
    f = 390 + 140 * np.exp(-t / .01); ph = 2 * np.pi * np.cumsum(f) / SR
    y = np.sin(ph) * np.exp(-t / .07) + .5 * bpf(rng.standard_normal(L), 800, 4000) * np.exp(-t / .006)
    s = S.hit('frame_drum', 'small_muted', .7); s = s[:L] / (np.abs(s).max() + 1e-9)
    y = y / np.abs(y).max() * .7; y[:len(s)] += s * .5
    return (y / np.abs(y).max() * v).astype(np.float32)

# ——————————————— shamisen ———————————————
def sam(p, v=.7, dur=None, **kw):
    kw.setdefault('buzz', .7)
    return P.pluck('shamisen', p, dur, v, **kw)

# ——————————————— shakuhachi (recorder+flute samples → vibrato removed, slides, breath noise) ———————————————
def _f0track(y, f):
    hop, Nw = 480, 2048; out = []
    for s in range(0, max(1, len(y) - Nw), hop):
        fr = y[s:s + Nw] * np.hanning(Nw); sp = np.abs(np.fft.rfft(fr, 8 * Nw)); fq = np.fft.rfftfreq(8 * Nw, 1 / SR)
        m = (fq > f * .85) & (fq < f * 1.18); out.append(fq[m][np.argmax(sp[m])] if sp[m].max() > 1e-6 else f)
    return np.array(out), hop
def shaku(p, dur, v=.7, slide=-1.5, fall=0.0, kari=0.0, swell=.5, breath=1.0, rel=.35):
    """p: actual pitch; slide: attack slides in from this many semitones below (0 = no slide); fall: meri drop in semitones at the phrase end (negative); kari: upward lift at the phrase end (positive)
    swell: amount of crescendo in the middle of the note; breath: proportion of breath noise"""
    m = S.midi(p); f = 440 * 2 ** ((m - 69) / 12)
    ext = dur + rel + .8
    a = S.note('recorder', max(m, S.midi('F4') - 3), ext, .7, release=.2)
    b = S.note('flute', max(m, S.midi('C4')), ext, .6, release=.2)
    n = min(len(a), len(b)); y = .62 * a[:n] / (np.abs(a).max() + 1e-9) + .38 * b[:n] / (np.abs(b).max() + 1e-9)
    y = y.astype(np.float64)
    # 1) remove amplitude tremolo: divide by the smoothed envelope
    w = int(.06 * SR); e = np.sqrt(np.convolve(y ** 2, np.ones(w) / w, 'same')) + 1e-4
    e = np.convolve(e, np.ones(w) / w, 'same'); y = y / e
    y[:int(.03 * SR)] *= np.linspace(0, 1, int(.03 * SR))
    # 2) remove pitch vibrato + apply slides: variable-rate resampling
    tr, hop = _f0track(y, f); dev = 12 * np.log2(tr / np.median(tr[3:]))  # semitones
    dev = np.clip(dev, -.6, .6)
    tt = np.arange(n) / SR; devs = np.interp(tt, np.arange(len(dev)) * hop / SR + 1024 / SR, dev)
    L = int((dur + rel) * SR); to = np.arange(L) / SR
    bend = np.zeros(L)
    if slide: sl = .16; bend += np.where(to < sl, slide * (1 - np.sin(np.clip(to / sl, 0, 1) * np.pi / 2)), 0)
    if fall: k = np.clip((to - (dur - .45)) / .5, 0, 1); bend += fall * k * k
    if kari: k = np.clip((to - (dur - .3)) / .3, 0, 1); bend += kari * np.sin(k * np.pi / 2)
    dv = np.interp(to + .05, tt, devs)
    phase = .05 * SR + np.concatenate([[0], np.cumsum(2 ** ((bend[:-1] - dv[:-1]) / 12))])
    phase = np.minimum(phase, n - 2)
    z = np.interp(phase, np.arange(n), y)
    # 3) our own envelope: breath first, tone after; swells in the middle then falls back (shakuhachi-style breathing)
    at = .12; envl = np.clip(to / at, 0, 1) ** 1.6
    mid = 1 + swell * np.sin(np.clip(to / max(dur, .1), 0, 1) * np.pi) ** 1.5 * .8
    relk = np.clip((to - dur) / rel, 0, 1); envl = envl * mid * (1 - relk) ** 2
    z = z * envl
    # a bit darker, a bit hollower
    z = lpf(z, 3200) * .8 + bpf(z, 900, 1600) * .5
    # 4) breath noise: 1–4 kHz band-passed noise, stronger at the attack (muraiki, the forced breathy attack)
    nz = bpf(rng.standard_normal(L), 1000, 4000, 3)
    be = .22 * envl + .9 * np.exp(-np.clip(to, 0, None) / .07) * np.clip(to / .012, 0, 1)
    z = z / (np.abs(z).max() + 1e-9) + breath * .5 * nz / (np.abs(nz).max() + 1e-9) * be
    z[-min(len(z), 480):] *= np.linspace(1, 0, min(len(z), 480))
    return (z / (np.abs(z).max() + 1e-9) * v).astype(np.float32)

def put(k, x, t, g=1.0, pan=0.0, note=None):
    add(stems[k], x, t, g, pan)
    if note: mark(t, k, note)

T = json.load(open(os.path.join(HERE, 'story.json')))

def put(k, x, t, g=1.0, pan=0.0, note=None):
    add(stems[k], x, t, g, pan)
    if note: mark(t, k, note)
def koto(p, v=.6, **kw): kw.setdefault('t60', 2.2); return P.pluck('koto', p, None, v, **kw)
SC = ['D3', 'Eb3', 'G3', 'A3', 'Bb3', 'D4', 'Eb4', 'G4', 'A4', 'Bb4', 'D5', 'Eb5', 'G5', 'A5']
bt = 60 / 96; e8 = bt / 2

# ——— printing the first view: one clap per block (in the order the blocks land) ———
for i, t in enumerate(sorted([.30, .85, 1.40, 1.95])): put('hyoshigi', hyoshigi(.7 + .06 * i), t, 1, (-.2, .15, -.1, .2)[i], 'clap per printed block' if i == 0 else None)
put('koto', koto('D5', .55), 1.95, 1, .2, 'red block lands: koto')

# ——— 1 pasture: shakuhachi in free rhythm, one koto note per bar, low held tone under the voice ———
put('shakuhachi', shaku('G4', 1.1, .6, slide=-2, swell=.5), 2.35, 1, .1, 'shakuhachi: G4 slid in')
put('shakuhachi', shaku('D4', 3.6, .36, slide=-1, swell=.7, breath=.8, rel=.6), 3.7, 1, .1)
for t, p in [(2.9, 'D4'), (5.4, 'A3'), (7.9, 'G3')]: put('koto', koto(p, .5), t, 1, -.25)
put('shakuhachi', shaku('A4', .9, .55, slide=-1.5, swell=.3), 7.45, 1, .1)
put('shakuhachi', shaku('Bb4', 1.2, .55, slide=0, kari=.6, swell=.5), 8.3, 1, .1)
put('shamisen', sam('D5', .7, t60=.8, buzz=.5), T['cart']['v1'][1], .8, .15, 'seal: shamisen chin')

# ——— 2 the dance: shamisen ostinato in eighths, shime-daiko on 2 and 4 ———
for k, p in enumerate(['D3', 'G3', 'A3', 'D4', 'Eb4', 'G4', 'A4', 'D5']): put('shamisen', sam(p, .45 + k * .03, buzz=.6), T['pan12'][0] + .1 + k * .07, .7, -.3 + k * .08, 'scroll: rising run' if k == 0 else None)
pat = ['D4', 'A3', 'D4', 'Eb4', 'D4', 'A3', 'G3', 'A3', 'D4', 'A3', 'D4', 'G4', 'A4', 'G4', 'Eb4', 'A3']
t = T['danceGo']; i = 0
while t < T['pan23'][1]:
    v = .5 * (1.0 if i % 2 == 0 else .72)
    put('shamisen', sam(pat[i % 16], v, buzz=.55), t, .8, -.1 + .2 * (i % 2), 'shamisen ostinato 96 BPM' if i == 0 else None)
    if i % 4 == 2: put('taiko', shime(.5), t, .9, .3, 'shime-daiko' if i == 2 else None)
    if i % 16 == 15: put('taiko', shime(.35), t + e8 / 2, .9, .3)
    if i % 8 == 0: put('koto', koto(['D3', 'G3', 'A3', 'D3'][(i // 8) % 4], .45), t, .9, -.3)
    t += e8; i += 1
put('shamisen', sam('Eb5', .7, t60=.8, buzz=.5), T['cart']['v2'][1], .8, .15)
# ——— 3 Kaldi tastes: sparse, then the clappers speed up into the jump ———
for t, p in [(20.4, 'A3'), (21.0, 'G3'), (21.9, 'D4')]: put('koto', koto(p, .45), t, 1, -.2)
put('shamisen', P.pluck('shamisen', 'D3', .9, .7, buzz=1.0, t60=1.2, bend=[(0, 0), (.45, 12)]), T['startle'][0], .7, 0, 'startle: sawari bend up')
ts = []; t = T['startle'][0] + .1; gap = .32
while t < T['jump'][0] - .04: ts.append(t); gap = max(.05, gap * .8); t += gap
for j, t in enumerate(ts): put('hyoshigi', hyoshigi(.45 + .45 * j / len(ts)), t, .8, (-.2, .2)[j % 2], 'hyoshigi accelerate into the jump' if j == 0 else None)
J0, J1 = T['jump']
put('taiko', odaiko(.95, big=True), J0, .9, 0, 'jump: taiko + chord')
put('shamisen', P.strum('shamisen', ['D3', 'A3', 'D4', 'A4'], .3, .9, spread=.008, buzz=1.0), J0, .8, 0)
tr = P.pluck('shamisen', 'A4', J1 - J0, .6, trem=14, buzz=.7, t60=1.0); put('shamisen', tr, J0 + .05, .45, .2, 'in the air: tremolo')
put('shakuhachi', shaku('D5', J1 - J0, .7, slide=-3, kari=.6, swell=.4, breath=1.6, rel=.1), J0 + .05, .6, .1)
put('taiko', odaiko(.8), J1, .8, 0, 'landing')
t = J1 + .15; i = 0
while t < T['pan34'][0] - .1:
    put('shamisen', sam(pat[(i + 8) % 16], .55 * (1 if i % 2 == 0 else .75), buzz=.6), t, .85, -.1 + .2 * (i % 2))
    if i % 2 == 1: put('taiko', shime(.45), t, .85, .3)
    t += e8; i += 1
put('shamisen', sam('D5', .7, t60=.8, buzz=.5), T['cart']['v3'][1], .8, .15)

# ——— 4 the climb: long shakuhachi tones, a slow koto ———
put('shakuhachi', shaku('D4', 2.6, .5, slide=-1.5, swell=.6, rel=.5), 27.3, 1, .1, 'climb: long tones')
put('shakuhachi', shaku('G4', 1.6, .42, slide=-1, swell=.5), 30.2, .8, .1)
put('shakuhachi', shaku('A4', 1.3, .5, slide=-2, swell=.5), 32.1, 1, .1)
put('shakuhachi', shaku('Bb4', .5, .45, slide=0, swell=.2), 33.4, 1, .1)
put('shakuhachi', shaku('A4', 1.0, .5, slide=0, fall=-1.1, swell=.3), 33.9, 1, .1)
for k, t in enumerate(np.arange(27.6, 35.0, 1.25)): put('koto', koto(['D3', 'A3', 'G3', 'D4', 'Eb4', 'D4'][k % 6], .4), t, .9, -.3)
put('shamisen', sam('D5', .7, t60=.8, buzz=.5), T['cart']['v4'][1], .8, .15)

# ——— 5 the fire: a taiko heartbeat tightening into a roll, the throw, absolute silence, then the smoke ———
ts = []; t = 35.9; gap = .95
while t < T['throw'][0]: ts.append(t); gap = max(.09, gap * .88); t += gap
for j, t in enumerate(ts):
    v = .45 + .45 * (t - 35.9) / (T['throw'][0] - 35.9)
    nxt = ts[j + 1] if j + 1 < len(ts) else t + .1
    put('taiko', cut(odaiko(min(1, v)), max(.25, 3 * (nxt - t))), t, .7 + .2 * v, (rng.random() - .5) * .3, 'heartbeat tightening' if j == 0 else None)
put('hyoshigi', hyoshigi(.8), T['throw'][0], .8, .1)
put('taiko', odaiko(1.0, big=True), T['sparks'][0], 1.1, 0, 'cherries hit the fire: big hit')
put('shamisen', P.strum('shamisen', ['D3', 'A3', 'D4', 'A4'], .3, 1.0, spread=.008, buzz=1.0), T['sparks'][0], .9, 0)
MA0, MA1 = T['ma']
put('shakuhachi', shaku('D4', 3.2, .42, slide=-2, swell=.8, breath=1.2, rel=.8), MA1 + .5, .9, .1, 'smoke: low shakuhachi')
for t, p, d, kw in [(44.2, 'A4', 1.4, dict(slide=-2, swell=.5)), (45.8, 'Bb4', .5, dict(slide=0, swell=.1)), (46.3, 'A4', .8, dict(slide=0, fall=-1.0, swell=.3)), (47.2, 'G4', 1.0, dict(slide=0, swell=.3))]:
    put('shakuhachi', shaku(p, d, .42, **kw), t, .75, .1)
for k in range(9): put('koto', koto(SC[3 + k], .35 + k * .02), 45.0 + k * .11, .7, -.4 + k * .1, 'aroma crosses the border: koto rising' if k == 0 else None)
put('shamisen', sam('Eb5', .7, t60=.8, buzz=.5), T['cart']['v5'][1], .8, .15)

# ——— 6 night prayer: koto glissando at the reprint, a slower shamisen ———
for k, p in enumerate(SC[:12]): put('koto', koto(p, .42 + k * .015, t60=2.6), T['print6'][0] - .05 + k * .045, .8, -.4 + k * .07, 'night: koto glissando' if k == 0 else None)
for k, t in enumerate(np.arange(50.0, 55.9, 60 / 72)):
    put('shamisen', sam(['D3', 'A3', 'G3', 'A3'][k % 4], .42, buzz=.5), t, .7, -.1, 'slow shamisen 72 BPM' if k == 0 else None)
    if k % 2 == 1: put('koto', koto(['D4', 'Eb4', 'A3', 'G3'][(k // 2) % 4], .35), t + .4, .7, .3)
put('shamisen', sam('D5', .7, t60=.8, buzz=.5), T['cart']['v6'][1], .8, .15)

# ——— 7 the seal: the print washes away, one note rings ———
for k, t in enumerate(T['wash']): put('koto', koto(['A4', 'G4', 'Eb4', 'D4'][k], .4, t60=2.8), t, .8, .2 - k * .1, 'wash: koto descending' if k == 0 else None)
put('shakuhachi', shaku('D5', 3.2, .4, slide=-2, fall=-1.0, swell=.6, breath=1.0, rel=1.0), 57.9, .8, .1)
put('taiko', odaiko(.55, big=True), T['seal'], .7, 0, 'seal: soft taiko + one sawari note')
put('shamisen', sam('D3', .7, t60=4.5, buzz=.9), T['seal'], 1.0, -.1)

# ——— reverb, the silence, sum ———
wet = {'shamisen': (.45, .2), 'shakuhachi': (.6, .3), 'koto': (.55, .25), 'taiko': (.65, .22), 'hyoshigi': (.35, .12)}
for k, (sz, mx) in wet.items():
    if np.abs(stems[k]).max() > 0: stems[k] = S.room(stems[k], size=sz, mix=mx).astype(np.float32)
GAIN = {'shamisen': 1.0, 'shakuhachi': .8, 'koto': .85, 'taiko': .95, 'hyoshigi': .8}
fade = int(.06 * SR); a0 = int(MA0 * SR); a1 = int(MA1 * SR); tail = N - int(1.2 * SR)
for k in stems:
    x = stems[k] * GAIN[k]
    x[a0:a0 + fade] *= np.linspace(1, 0, fade)[:, None]; x[a0 + fade:a1] = 0
    x[tail:] *= np.linspace(1, 0, N - tail)[:, None]
    stems[k] = x.astype(np.float32)
mix = sum(stems.values()); sc = .89 / np.abs(mix).max(); mix *= sc
for k in stems: stems[k] *= sc
sf.write(os.path.join(HERE, 'score.wav'), mix.astype(np.float32), SR, subtype='FLOAT')
json.dump(dict(dur=DUR, peak=float(np.abs(mix).max()), ma_silent=bool(np.all(mix[a0 + fade + 1:a1] == 0)), events=EVENTS), open(os.path.join(HERE, 'score.json'), 'w'), indent=1)
print('score', round(len(mix) / SR, 2), 's, silent ma:', bool(np.all(mix[a0 + fade + 1:a1] == 0)), ', events', len(EVENTS))
