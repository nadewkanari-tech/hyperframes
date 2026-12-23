"""Score, sound and voice for Lord of the Sea -> assets/audio/yeshaq-mix.wav (48 kHz stereo); scripts/finish.sh sets -14 LUFS.
Run: /home/user/lemo-opuscar/.venv/bin/python scripts/mix.py
Music: D tizita minor (D E F A Bb). His theme (D A Bb A F E D) is a solo bowed line at the cliff, horns in the battles, broken at the
campfires, and whole again over the sea at the end. Bowed line: erhu standing in for the masenqo; plucks: harp and strumstick for the
begena and krar; recorder for the washint; a loping 6/8 kebero under every ride. Sounds are synthesised: hooves, guns, steel, sea, rain, fire."""
import os, sys, json
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); LIB = os.environ.get('LIB') or '/home/user/lemo-opuscar'; sys.path.insert(0, LIB)
import numpy as np, soundfile as sf, soxr
from scipy.ndimage import maximum_filter1d, uniform_filter1d
from core.audio import sampler as S, sfx as X
from core.audio.sfx import SR, add, limit, noise, bp, lp, hp, env_exp, t_, norm, brown, compress
X._rng = np.random.default_rng(1578); S.seed(1578); R = np.random.default_rng(1541)
DUR = json.load(open(os.path.join(HERE, 'scripts', 'cues.json')))['total']; N = int(round(DUR * SR)); PAD = SR * 8
B = lambda: np.zeros((N + PAD, 2), np.float32)
mus, drm, fx, amb = B(), B(), B(), B(); USED = set()
def Sn(inst, note, t, dur, v, pan=0, g=1.0, **kw): USED.add(inst); add(mus, S.note(inst, note, dur, v, **kw), t, g, pan)
def Hit(inst, var, t, v, pan=0, g=1.0): USED.add(inst); add(drm, S.hit(inst, var, v), t, g, pan)
def fio(x, a=1., b=1.): d = len(x) / SR; tm = t_(d)[:len(x)]; return x * np.minimum(1, tm / a) * np.minimum(1, np.maximum(0, d - tm) / b)
# ---- sounds
def drum(v=1., f=60, dec=.34): t = t_(1.2); return norm(np.sin(2*np.pi*np.cumsum(f*(1+.6*np.exp(-t/.025)))/SR)*np.exp(-t/dec) + .5*bp(noise(1.2),120,900)*np.exp(-t/.045) + .45*bp(noise(1.2),1500,4500)*np.exp(-t/.01)) * v
def hi(v=1.): t = t_(.35); return norm(np.sin(2*np.pi*190*t)*np.exp(-t/.05) + .7*bp(noise(.35),900,4000)*np.exp(-t/.018)) * v
def negarit(v=1.): t = t_(2.4); return norm(np.sin(2*np.pi*np.cumsum(48*(1+.5*np.exp(-t/.05)))/SR)*np.exp(-t/.9) + .4*lp(noise(2.4),300)*np.exp(-t/.08)) * v
def boom(v=1., d=3.): t = t_(d); return norm(np.sin(2*np.pi*np.cumsum(36*(1+.9*np.exp(-t/.1)))/SR)*np.exp(-t/1.1) + lp(noise(d),160)*np.exp(-t/.2)*.6) * v
def gun(v=1.): t = t_(1.6); return norm(hp(noise(1.6),1200)*np.exp(-t/.012)*1.2 + lp(noise(1.6),500)*np.exp(-t/.18) + np.sin(2*np.pi*70*t)*np.exp(-t/.12) + lp(noise(1.6),1800)*np.exp(-t/.5)*.25) * v
def hoof(v=1.): d = .13; return norm(lp(noise(d),600)*env_exp(d,.018) + bp(noise(d),1500,4000)*env_exp(d,.004)*.4) * v
def shout(d=1.6, v=1., n=12, f0=180):
    t = t_(d); y = np.zeros(len(t))
    for i in range(n):
        f = f0*(.8+.5*R.random()); ph = 2*np.pi*np.cumsum(f*(1+.12*np.sin(np.pi*t/d)+.02*np.sin(2*np.pi*5*t+i)))/SR
        s = bp(sum(np.sin(k*ph)/k for k in range(1, 14)), 500+300*R.random(), 1400+600*R.random())
        y += np.roll(s*np.clip(np.minimum(t/(.08+.1*R.random()),1)*np.minimum((d-t)/.5,1),0,1), int(R.random()*.12*SR))
    return norm(y + .5*bp(noise(d),400,3000)*np.minimum(t/.1,1)*np.minimum((d-t)/.5,1)) * v
def metal(f, tau): d = tau*4; t = t_(d); return norm(sum(np.sin(2*np.pi*f*r*t)*np.exp(-t/(tau/r**.5))*a for r, a in [(1,1),(2.76,.5),(5.4,.25),(8.9,.12)]))
def clash(v=1.): m = metal(R.uniform(1300,2400), .12); d = len(m)/SR; return norm(m*.8 + bp(noise(d),800,6000)*env_exp(d,.02)) * v
def shing(v=1.): d = .7; t = t_(d); o = norm(bp(noise(d),2500,9000)*np.sin(np.pi*np.minimum(1,t/.5))**2*(t<.5))*.6; m = metal(2300,.15); o[:len(m)] += m[:len(o)]*.6; return norm(o) * v
def sea(d, v=1.): t = t_(d); return norm(fio(bp(brown(d),150,1400)*(.35+.65*np.sin(2*np.pi*.12*t)**4) + bp(noise(d),1500,6000)*.25*np.sin(2*np.pi*.12*t-.4)**8, 1.5, 1.5)) * v
def wind(d, v=1., lo=150, hi_=900): t = t_(d); return norm(fio(bp(brown(d),lo,hi_)*(.5+.5*np.sin(2*np.pi*.11*t+1)**2),1,1)) * v
def rain(d, v=1.): return norm(fio(bp(noise(d),900,9000)*.6 + bp(brown(d),120,900)*.5, .4, .4)) * v
def fire(d, v=1.):
    x = bp(brown(d),80,600)
    for c in R.uniform(0, d, int(d*16)): i = int(c*SR); k = hp(noise(400/SR),1800)*np.exp(-np.arange(400)/R.uniform(20,80))*R.uniform(.5,2.5); x[i:i+400] += k[:len(x)-i]
    return norm(fio(x,.6,.6)) * v
def thunder(v=1., d=4.): t = t_(d); return norm(lp(brown(d),160)*np.exp(-t/1.4)*(1+.8*np.sin(2*np.pi*1.3*t)**2) + hp(noise(d),1200)*np.exp(-t/.09)*.35) * v
def whoosh(d=.9, v=1.): t = t_(d); return norm(bp(noise(d),300,3500)*np.sin(np.pi*t/d)**3) * v
def riser(d, v=1.): t = t_(d); return norm(bp(noise(d),500,6000)*(t/d)**3) * v
def step(v=1.): d = .12; return norm(lp(noise(d),900)*env_exp(d,.02) + bp(noise(d),2000,6000)*env_exp(d,.005)*.3) * v
# ---- patterns
def gallop(a, b, g=.2, pan=0, rate=2.05, herd=True):   # one near horse in four beats, and a herd behind it
    t = a
    while t < b:
        for o, v in [(0,1),(.13,.75),(.42,.9),(.55,.7)]: add(fx, hoof(v*R.uniform(.85,1)), t+o/rate, g, pan)
        t += 1/rate
    if herd:
        for c in np.arange(a, b, .032): add(fx, hoof(R.uniform(.2,.6)), c+R.uniform(0,.03), g*.42, R.uniform(-.8,.8))
        d = b-a; add(fx, fio(lp(brown(d),130),.3,.4)*.05, a, g*3, 0)
def walk(a, b, step_, g=.07, f=step):
    for i, c in enumerate(np.arange(a, b, step_)): add(fx, f(R.uniform(.7,1)), c+R.uniform(-.02,.02), g, .12*(-1)**i)
Q = .2                                                # one sixth of a 6/8 bar: 100 bars a minute
def kebero(a, b, v=1.):
    k = 0
    while a+k*Q < b-.03:
        p = k % 6
        if p in (0, 3): add(drm, drum((1 if p == 0 else .7)*v, 58), a+k*Q, .30, -.1)
        elif p in (2, 5): add(drm, hi(.6*v), a+k*Q, .16, .3)
        elif k % 12 in (4, 10): add(drm, hi(.35*v), a+k*Q, .14, -.3)
        k += 1
TH = [('D4',0,1.5),('A4',1.5,1.5),('Bb4',3,.75),('A4',3.75,1.25),('F4',5,.75),('E4',5.75,.75),('D4',6.5,2.5)]
def theme(inst, t, sp=1., v=.5, g=.16, pan=0, tr=0, upto=9, **kw):
    for n, s, d in TH[:upto]: Sn(inst, S.midi(n)+tr, t+s*sp, d*sp*1.05, v, pan, g, **kw)
def pad(notes, t, d, v=.3, g=.09, att=1.6):
    for i, n in enumerate(notes): Sn(['contrabass','cellos','violas','violins'][min(i,3)], n, t, d, v, [-.1,.1,-.3,.3][i%4], g, attack=att)
def ost(a, b, seq, g=.12, v=.6):                       # driving low strings
    for k, t in enumerate(np.arange(a, b-.05, Q)): Sn('cellos_spic', seq[k % len(seq)], t, .18, v*(1 if k % 3 == 0 else .72), .15, g)
def plucks(a, seq, st, inst='harp', v=.4, g=.11, pan=-.25):
    for i, n in enumerate(seq):
        if n: Sn(inst, n, a+i*st, 2.2, v, pan, g)

# ================= 0-9.2 the cliff
add(amb, sea(10.5), 0, .10); add(amb, wind(10), 0, .035, -.3); pad(['D2','A2','D3'], 0, 10, .34); theme('erhu', .9, .95, .5, .13)
walk(.2, 5.2, .42, .06, hoof); plucks(.4, ['D3','A3',None,'D4',None,'E4','A3',None], 1.05)
# 9.2-15.1 Debarwa: title
add(drm, negarit(1), 9.9, .32); Hit('sus_cymbal', 0, 9.0, .3, 0, .07); pad(['D2','A2','F3','D4'], 9.4, 6, .42, .1, .6); theme('recorder', 9.9, .55, .5, .12, .25, 12)
plucks(9.9, ['D3','F3','A3','D4','E4','D4','A3','F3','D3','F3','A3','Bb3','A3','F3','E3','D3'], .32, 'strumstick', .45, .10); walk(9.4, 15, .51, .05); add(amb, shout(5, .3, 14, 150), 9.8, .02, .3)
# 15.1-22.8 the empire burning
add(fx, whoosh(.9), 14.8, .16); add(fx, boom(), 15.1, .34); add(amb, fire(8), 15.1, .11); gallop(15.2, 19.3, .15); kebero(15.1, 19.2, .8); ost(15.1, 22.5, ['D2','D2','D2','Eb2','D2','C2']); pad(['D2','Ab2','D3'], 15.1, 7.6, .4, .08, .4); add(fx, shout(2.4, .8), 16.6, .06, -.4)
for c in (17.2, 18.4): add(fx, shing(.6), c, .05, .3)
add(drm, negarit(1), 19.3, .38); add(fx, shout(2.2, 1, 16, 150), 20.2, .11); add(fx, shing(1), 20.0, .10, .1); add(drm, negarit(.9), 21.1, .32); Sn('horn', 'Eb3', 19.4, 3, .6, .2, .10); Sn('trombone', 'D2', 19.4, 3, .6, -.2, .10)
# 22.8-28.1 the fleet: the air clears
add(amb, sea(6.5), 22.4, .15); add(fx, X.creak(.8), 23.6, .05, -.3); add(fx, X.creak(.6), 26.2, .05, .3); pad(['D2','A2','F3','A3'], 22.8, 5.8, .42, .10, .9); Sn('horn', 'D4', 23.2, 1.4, .5, .2, .11); Sn('horn', 'A3', 24.6, .9, .5, .2, .11); Sn('horn', 'D4', 25.5, 2.4, .55, .2, .11); Hit('sus_cymbal', 0, 22.4, .35, 0, .08)
plucks(23, ['D4','F4','A4','D5','A4','F4']*2, .4, 'harp', .4, .09)
# 28.1-34.8 the bargain
add(amb, wind(7), 28, .03); walk(28.2, 34.6, .31, .035); walk(28.3, 30.4, .55, .07); pad(['D2','A2','D3'], 28.2, 6.6, .32); theme('violas', 28.6, .66, .5, .13, -.2); add(fx, step(1), 31.0, .10); add(fx, X.thump(.8, 90), 31.0, .10); Hit('frame_drum', 0, 31.0, .5, 0, .14); add(fx, riser(1.6), 33.2, .09)
# 34.8-42.3 Wayna Daga
add(drm, negarit(1), 34.8, .42); kebero(34.8, 42.0, 1.15); ost(34.8, 40.0, ['D2','D3','D2','F2','D2','A2'], .13, .75); gallop(34.8, 42.2, .20); theme('horn', 35.0, .50, .75, .15, .2); theme('trumpet', 35.0, .50, .5, .06, -.2, 12); add(fx, shout(2.6, 1, 18, 170), 34.9, .11, -.2); add(fx, shout(2.2, .8, 14, 200), 37.2, .08, .4)
for c in (36.1, 37.0, 38.2, 38.7): add(fx, clash(R.uniform(.5,.9)), c, .06, R.uniform(-.6,.6))
for i, c in enumerate((39.32, 39.41, 39.50, 39.59)): add(fx, gun(1), c, .22, -.6+i*.2)
add(fx, boom(1), 39.65, .3); Hit('gong2', 0, 39.65, .45, 0, .10); add(fx, X.thump(1, 55), 41.1, .30); add(fx, shout(1.8, .8, 14, 230), 40.6, .09, .4); pad(['D2','A2','D3','F4'], 39.7, 3.0, .55, .10, .1)
# 42.3-51.4 the Ottomans
add(amb, sea(5.6), 42.2, .13); add(amb, wind(9, 1, 90, 500), 42.4, .05); pad(['D1','D2','Eb3'], 42.4, 9, .42, .10, 1.2)
for c in np.arange(42.9, 51.2, 1.2): add(drm, negarit(.8), c, .26); add(drm, drum(.6, 70), c+.6, .15, .3); add(drm, hi(.5), c+.9, .12, -.3)
for n, s, d in [('D4',0,1.1),('Eb4',1.1,.5),('F#4',1.6,.7),('Eb4',2.3,.5),('D4',2.8,1.4),('A4',4.4,1.),('Bb4',5.4,.5),('A4',5.9,.6),('F#4',6.5,.5),('Eb4',7.,.6),('D4',7.6,1.1)]: Sn('oboe', n, 43.2+s, d, .55, .3, .085)
for c in np.arange(42.6, 46.8, 1.5): add(fx, whoosh(.8, .5), c, .05, .2)
walk(47, 51.4, .3, .09); walk(47.03, 51.4, .3, .07); walk(47.06, 51.4, .3, .06)
# 51.4-55.4 he throws them back
add(fx, boom(), 51.4, .3); kebero(51.4, 55.2, 1.15); ost(51.4, 55.2, ['D2','D3','D2','F2','D2','A2'], .13, .75); gallop(51.4, 55.3, .20); theme('horn', 51.5, .40, .8, .15, .2); add(fx, shout(2.4, 1, 18, 170), 51.6, .11, -.3); add(fx, shout(1.8, .7, 12, 240), 53.2, .07, .5)
for c in (52.5, 53.4, 54.3): add(fx, clash(.8), c, .07, .2)
# 55.4-62 the crown, the refusal, the defeat
Sn('tubular_bells', 'D4', 55.6, 4, .45, -.3, .09); Sn('tubular_bells', 'A3', 57.0, 4, .4, .3, .08); pad(['D2','A2','D3'], 55.5, 4.6, .3, .09, 1); Sn('organ_soft', 'D3', 55.6, 4.2, .35, 0, .06); Sn('organ_soft', 'F3', 55.6, 4.2, .35, 0, .05)
Sn('violins_trem', 'Eb5', 58.4, 1.7, .4, .2, .07, attack=.5); add(fx, X.heartbeat(1), 58.6, .15); add(fx, X.heartbeat(1), 59.4, .15); add(fx, thunder(), 60.1, .30); add(amb, rain(2.7), 59.95, .10); walk(60.1, 62, .45, .07, hoof); theme('erhu', 60.2, .3, .4, .09, 0, -5)
# 62-68 the tent
add(amb, fire(6.2, .5), 62, .035); walk(62.2, 63.5, .52, .07); pad(['D2','A2','Eb3'], 62, 6, .32, .09, 1.2); plucks(62.6, ['D3',None,'Eb3','F#3',None,'Eb3','D3',None,'A2'], .48, 'strumstick', .4, .10); add(fx, clash(.35), 66.1, .07); add(fx, X.thump(1, 80), 66.12, .16); add(fx, whoosh(.8, .8), 66.3, .08, .4); add(fx, X.clack(.6), 67.1, .10, .2); add(fx, riser(1.4), 66.7, .07)
# 68-77.4 Enderta
for v in range(3):
    for q in range(2):
        for r in range(13): add(fx, gun(R.uniform(.7,1)), 68.55+v*1.45+r*.045+q*.62, .19*np.exp(-r*.13), -.3+r*.05)
kebero(68.0, 77.0, .85); ost(68.0, 77.0, ['D2','D2','Eb2','D2','C2','D2'], .12, .7); pad(['D1','D2','Ab2'], 68, 9.2, .45, .09, .2); add(fx, shout(2.4, .9, 16, 190), 69.0, .08, .5); add(fx, shout(2.6, 1, 16, 240), 71.8, .10, .3); gallop(72.2, 77.4, .17)
for c in (73.2, 75.0): add(fx, whoosh(1., .8), c, .09, -.4)
for n, s, d in [('A4',0,.9),('F4',.9,.6),('E4',1.5,.6),('D4',2.1,1.3),('Bb3',3.4,1.),('A3',4.4,1.2)]: Sn('violins', n, 72.4+s, d, .6, .2, .10)
# 77.4-85.4 the boy, the oath
Sn('tubular_bells', 'D4', 77.6, 4, .35, .3, .07); Sn('organ_soft', 'D3', 77.6, 5, .3, 0, .06); Sn('organ_soft', 'A3', 77.6, 5, .3, 0, .05); plucks(78, ['D4','E4','F4','A4','F4','E4','D4','A3'], .5, 'harp', .4, .11); Sn('recorder', 'A4', 79.2, 1.4, .4, .2, .07); Sn('recorder', 'F4', 80.6, .8, .4, .2, .07); Sn('recorder', 'D4', 81.4, 1.2, .4, .2, .07); walk(77.8, 79.2, .5, .06)
add(fx, X.heartbeat(1), 82.5, .14); add(fx, X.heartbeat(1), 83.4, .15); Sn('violins_trem', 'Eb5', 82.6, 2.8, .45, .2, .08, attack=1.2); Sn('cellos', 'D2', 82.2, 3.2, .5, 0, .13, attack=1); add(fx, riser(1.6), 83.8, .13)
# 85.4-91.6 the first battle, won
add(drm, negarit(1), 85.4, .42); kebero(85.4, 89.0, 1.15); ost(85.4, 89.0, ['D2','D3','D2','F2','D2','A2'], .13, .75); gallop(85.4, 89.0, .20); theme('horn', 85.5, .40, .8, .15, .2); add(fx, shout(2.6, 1, 18, 175), 85.5, .10)
for c in (86.2, 86.9, 87.8, 88.2, 88.6): add(fx, clash(R.uniform(.6,1)), c, .08, R.uniform(-.5,.5))
add(fx, shing(1), 89.0, .10); add(fx, boom(), 89.0, .3); Hit('sus_cymbal', 0, 89.0, .5, 0, .10); add(fx, shout(2.6, 1, 24, 190), 89.05, .14, -.2); add(fx, shout(1.8, .8, 20, 230), 90.2, .09, .3); pad(['D2','A2','F3','D4'], 89.0, 3, .6, .11, .1)
# 91.6-99.1 fire by fire
add(amb, fire(6.5, .7), 91.6, .06); add(amb, wind(8.2), 91.4, .05); pad(['D2','A2'], 91.8, 7.4, .28, .09, 1.6); theme('erhu', 92.6, .72, .42, .13, 0, 0, 6)
for i in range(18): add(fx, whoosh(.5, .5), 92.4+i*.3+R.uniform(0,.2), .03, R.uniform(-.7,.7))
walk(92.6, 98.8, .4, .03); plucks(92.2, ['D3',None,None,'A2',None,None,'F3',None,None,'E3'], .6, 'harp', .32, .10)
# 99.1-105.8 the line breaks
add(fx, boom(), 99.2, .26); gallop(99.2, 101.6, .08); add(fx, shout(2.6, .8, 18, 230), 99.2, .09, .2); add(fx, whoosh(.4, 1), 99.85, .16, .4); add(fx, X.thump(1, 110), 100.2, .32); Sn('violins_trem', 'Eb5', 99.2, 3, .4, .2, .07); pad(['D1','D2','Ab2'], 99.2, 3, .5, .10, .1)
add(amb, wind(6), 101.8, .07); walk(102, 105.7, .47, .06, hoof); Sn('cellos', 'D2', 101.9, 4.4, .3, 0, .12, attack=1.5); theme('erhu', 102.2, .42, .36, .10, 0, -5)
# 105.8-115.8 he turns; the last ride
for c in (105.9, 106.8, 107.6): add(fx, X.heartbeat(1), c, .18)
add(fx, shout(.9, .5, 3, 320), 108.2, .05, .1); add(fx, whoosh(.9, 1), 108.2, .16); add(fx, X.thump(1, 60), 109.35, .28); add(fx, shing(1), 109.0, .11)
add(drm, negarit(1), 109.9, .42); [add(drm, negarit(.9), c, .34) for c in (111.1, 112.3, 113.5, 114.4, 115.0)]
for c in np.arange(110.0, 115.6, .97): [add(fx, hoof(v), c+o*.97, .26, 0) for o, v in [(0,1),(.13,.8),(.42,.9),(.55,.75)]]
pad(['D2','A2','F3','D4'], 109.8, 6, .62, .11, .6); theme('horn', 110.0, .60, .8, .16, .2); theme('violins', 110.0, .60, .7, .10, -.2, 12); theme('trumpet', 110.0, .60, .5, .06, 0, 12); add(fx, shout(3, .7, 24, 150), 112.8, .09, -.6); add(fx, riser(2.8), 112.9, .20)
# 115.8-127.5 the sea
Hit('gong', 0, 115.75, .4, 0, .07); add(amb, sea(12), 115.6, .14); add(amb, wind(12), 115.6, .035); pad(['D2','A2','D3'], 116.2, 10.6, .3, .09, 2); theme('erhu', 117.4, .92, .45, .13); plucks(117.0, ['D3','A3','D4',None,'E4','A3',None,'D4'], 1.1, 'harp', .36, .11); Sn('tubular_bells', 'D4', 121.6, 5, .35, .2, .08)
for c in (117.8, 120.4): add(fx, whoosh(.8, .4), c, .03, .3)

# ---- narration
VOT = json.load(open(os.path.join(HERE, 'scripts', 'vo.json'))); voice = np.zeros(N + PAD)
for k, at in VOT.items():
    x, sr = sf.read(os.path.join(HERE, 'voices', f'{k}.wav'), dtype='float32'); x = hp(soxr.resample(x, sr, SR), 80); s = int(at*SR); voice[s:s+len(x)] += x
voice = compress(voice, thr=.12, ratio=3., att=.003, rel=.12)
act = maximum_filter1d((np.abs(voice) > .01).astype(float), size=int(.3*SR)); act = uniform_filter1d(act, size=int(.18*SR)); voice *= .13/np.sqrt((voice[act > .5]**2).mean()); vs = S.room(np.stack([voice, voice], 1), size=.25, mix=.07)
mus = S.room(mus, size=.8, mix=.32); fx = S.room(fx, size=.5, mix=.16); drm = S.room(drm, size=.6, mix=.18)
rms = lambda b: np.sqrt((b[act > .5]**2).mean())
# set the bed by measurement: music and effects sit a fixed distance under the voice while it speaks
LV = lambda b, db, cap: b*min(cap, .13*10**(-db/20)/max(rms(b), 1e-6))
mus, fx, drm, amb = LV(mus, 13, 20), LV(fx, 13, 20), LV(drm, 15, 20), LV(amb, 23, 20)
for b, k in ((mus, .34), (fx, .55), (drm, .45), (amb, .3)): b *= (1 - k*act)[:, None]
bed = mus+fx+drm+amb; print('voice over bed while speaking (dB):', round(20*np.log10(.13/rms(bed)), 1))
mix = (bed+vs)[:N]
for c in range(2): mix[:, c] = hp(mix[:, c], 30)
mix *= (np.clip((DUR-t_(DUR)[:N])/2., 0, 1)**1.3)[:, None]; mix = np.stack([limit(compress(mix[:, c], thr=.35, ratio=2.4)) for c in range(2)], 1).astype(np.float32)
sf.write(os.path.join(HERE, 'assets/audio/yeshaq-mix.wav'), mix, SR); open(os.path.join(HERE, 'assets/audio/instruments.txt'), 'w').write('\n'.join(S.credits(sorted(USED))))
sec = [round(20*np.log10(np.sqrt((mix[i*SR*4:(i+1)*SR*4]**2).mean())+1e-9), 1) for i in range(int(DUR//4))]; print('4 s levels:', sec); print('peak', round(float(np.abs(mix).max()), 3))
