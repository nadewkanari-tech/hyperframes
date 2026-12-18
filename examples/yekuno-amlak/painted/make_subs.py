"""Subtitle cues from the captions in lines.json and the word timings in voices/words.json.
Writes subs.js (window.SUBS: [t0, t1, line1, line2]) and subtitles_en.srt. Voice start times: VO below (same as film.js)."""
import json, re, os
HERE = os.path.dirname(os.path.abspath(__file__))
VO = [3.0, 13.2, 23.2, 29.9, 39.3, 48.0, 56.0, 64.4, 73.6, 81.5, 92.4, 103.5]
L = json.load(open(f'{HERE}/lines.json')); WJ = json.load(open(f'{HERE}/voices/words.json')); DUR = json.load(open(f'{HERE}/voices/dur.json'))
MAXC, LINEC = 74, 38
def wrap(s):
    words = s.split(); best = None
    for k in range(1, len(words)):
        a, b = ' '.join(words[:k]), ' '.join(words[k:])
        sc = max(len(a), len(b))
        if best is None or sc < best[0]: best = (sc, a, b)
    return (best[1], best[2]) if best and len(s) > LINEC else (s, '')
cues = []
for i, ln in enumerate(L):
    cw = ln['caption'].split(); ww = WJ[ln['id']]; n = len(ww)
    tw = lambda j, end=False: VO[i] + (ww[min(n - 1, round(j * (n - 1) / max(1, len(cw) - 1)))][2 if end else 1])
    chunks, j = [], 0
    for cs in ln['cues']:
        k = len(cs.split()); chunks.append(list(range(j, j + k))); j += k
    for c in chunks:
        t0, t1 = tw(c[0]), tw(c[-1], True)
        a, b = wrap(' '.join(cw[k] for k in c)); cues.append([round(t0, 2), round(t1, 2), a, b])
for k in range(len(cues)):   # hold: at least 1.8 s and the reading time, never into the next cue
    t0, t1 = cues[k][0], cues[k][1]; txt = cues[k][2] + cues[k][3]
    need = max(1.8, len(txt) / 15 + 1.0)
    nxt = cues[k + 1][0] - .05 if k + 1 < len(cues) else t0 + 99
    cues[k][1] = round(min(max(t1 + .4, t0 + need), nxt), 2)
open(f'{HERE}/subs.js', 'w').write('window.SUBS = ' + json.dumps(cues, ensure_ascii=False, indent=0) + ';\nwindow.VO = ' + json.dumps(VO) + ';\n')
def ts(x): h = int(x // 3600); m = int(x % 3600 // 60); s = x % 60; return f'{h:02d}:{m:02d}:{int(s):02d},{int(round((s - int(s)) * 1000)):03d}'
with open(f'{HERE}/subtitles_en.srt', 'w') as f:
    for k, c in enumerate(cues): f.write(f'{k + 1}\n{ts(c[0])} --> {ts(c[1])}\n{c[2]}\n{c[3]}\n\n'.replace('\n\n\n', '\n\n'))
for c in cues: print(f'{c[0]:6.2f}-{c[1]:6.2f}  {c[2]} / {c[3]}')
