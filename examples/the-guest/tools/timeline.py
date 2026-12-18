"""The one timeline: narration starts, subtitle cues, every action's time and the shot list.
Writes timeline.json (read by the page and mix.py) and subtitles_en.srt (the subtitles are burned in).
python3 tools/timeline.py"""
import json, os

HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
DUR = 63.2

# narration: line id -> film start (s). Lengths come from audio/vo/dur.json.
VO = {'L01': 1.2, 'L02': 6.0, 'L03': 9.3, 'L04': 15.4, 'L05': 18.4, 'L06': 23.2, 'L07': 30.0,
      'L08': 32.4, 'L09': 36.2, 'L10': 38.5, 'L11': 46.6, 'L13': 55.2}

HIT = {
    'eyesOpen': 0.6, 'eyesShut': 6.4,
    'push': [7.0, 14.9], 'dissolve': [14.4, 15.3],
    'knock': [20.7, 21.15, 21.6],
    'door': [22.0, 23.0], 'rack': [23.0, 24.2], 'beckon': [24.3, 25.6],
    'bow': [25.8, 26.6], 'step': [26.6, 27.9],
    'gutter': [28.3, 29.4], 'seated': 28.85,
    'bread': 30.3, 'laugh': [32.4, 34.1], 'hush': 34.5,
    'morph': [36.2, 38.1], 'jaws': [38.5, 40.4],
    'toGirl': [40.8, 42.0], 'blow': 42.6, 'out': 43.0,
    'eyes': [44.2, 45.2], 'relight': 45.5, 'swing': [45.5, 51.0],
    'pull': [50.8, 55.6], 'rise': [55.4, 58.0], 'roomEyes': 58.2,
    'title': 58.8, 'fade': [62.2, 63.2],
}

# lines longer than ~42 characters split at the comma, at this offset into the line (from the narration's word timings)
SPLIT = {'L01': (1.85, "In my grandmother's village,", 'the hyenas called every night.'),
         'L03': (2.40, 'When a stranger knocks after dark,', 'you let him in.'),
         'L11': (1.60, 'When the light came back,', 'his seat was empty.')}

SHOTS = [['EXT', 0.0, 'cut'], ['HUT', 14.4, 'dissolve']]

def main():
    L = {l['id']: l for l in json.load(open(os.path.join(HERE, 'audio/vo/lines.json')))}
    D = json.load(open(os.path.join(HERE, 'audio/vo/dur.json')))
    ids = sorted(VO, key=VO.get)
    cues = []
    for i, k in enumerate(ids):
        t0 = VO[k] - .1
        t1 = max(VO[k] + D[k] + .6, VO[k] + 1.8)
        if i + 1 < len(ids): t1 = min(t1, VO[ids[i + 1]] - .15)
        if k in SPLIT:
            o, a, b = SPLIT[k]
            nxt = VO[ids[i + 1]] - .15 if i + 1 < len(ids) else DUR
            sp = max(VO[k] + o, t0 + 1.85)                     # each half held at least 1.8 s
            cues.append({'id': k + 'a', 't0': round(t0, 3), 't1': round(sp - .05, 3), 'en': a})
            cues.append({'id': k + 'b', 't0': round(sp, 3), 't1': round(min(nxt, max(t1, sp + 1.8)), 3), 'en': b})
        else:
            cues.append({'id': k, 't0': round(t0, 3), 't1': round(t1, 3), 'en': L[k]['text']})
    tl = {'DUR': DUR, 'VO': VO, 'VODUR': {k: D[k] for k in VO}, 'HIT': HIT, 'SHOTS': SHOTS, 'cues': cues}
    json.dump(tl, open(os.path.join(HERE, 'timeline.json'), 'w'), indent=1)
    def ts(t):
        h, r = divmod(t, 3600); m, s = divmod(r, 60)
        return f'{int(h):02d}:{int(m):02d}:{int(s):02d},{int(round((s % 1) * 1000)):03d}'
    with open(os.path.join(HERE, 'subtitles_en.srt'), 'w') as f:
        for i, c in enumerate(cues, 1):
            f.write(f"{i}\n{ts(c['t0'])} --> {ts(c['t1'])}\n{c['en']}\n\n")
    for c in cues: print(f"{c['t0']:6.2f}-{c['t1']:6.2f} {c['t1']-c['t0']:4.2f}s {c['en']}")

if __name__ == '__main__':
    main()
