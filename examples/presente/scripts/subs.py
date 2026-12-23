"""Word times for every narration line (faster-whisper; cached in voices/words.json, pass --whisper to redo), then
subtitles on film time: at most ~40 characters a line and two lines a caption. Words come from the script, times from the
recogniser. A caption too brief to read (0.5 s + 0.3 s a word) is merged with its neighbour when the two still fit."""
import json, re, os, sys

lines = json.load(open("scripts/lines.json"))
vo = json.load(open("scripts/vo.json"))
LINE, CAP = 40, 78
CACHED = os.path.exists("voices/words.json") and "--whisper" not in sys.argv
words = json.load(open("voices/words.json")) if CACHED else {}
if not CACHED:
    from faster_whisper import WhisperModel

    m = WhisperModel("small.en", device="cpu", compute_type="int8")
    for i, text in enumerate(lines, 1):
        k = f"v{i}"
        if k not in vo:
            continue
        segs, _ = m.transcribe(f"voices/{k}.wav", word_timestamps=True, language="en")
        rec = [w for s in segs for w in s.words]
        toks = text.split()
        # map script words onto recognised words by order (counts usually match; otherwise spread evenly)
        if len(rec) >= len(toks):
            times = [(rec[j].start, rec[j].end) for j in range(len(toks))]
            if len(rec) > len(toks):
                times[-1] = (times[-1][0], rec[-1].end)
        else:
            d = rec[-1].end if rec else 3.0
            times = [(d * j / len(toks), d * (j + 1) / len(toks)) for j in range(len(toks))]
        words[k] = [[w, round(a, 2), round(b, 2)] for w, (a, b) in zip(toks, times)]
    json.dump(words, open("voices/words.json", "w"), indent=0)

txt = lambda ws: " ".join(w[0] for w in ws)


def best_cut(ws, target, cap=None):
    best, bi = 1e9, 1
    for j in range(1, len(ws)):
        if cap and max(len(txt(ws[:j])), len(txt(ws[j:]))) > cap:
            continue
        cost = abs(len(txt(ws[:j])) - target) - (10 if ws[j - 1][0].endswith(",") else 0) - (24 if re.search(r"[.!?]$", ws[j - 1][0]) else 0)
        if cost < best:
            best, bi = cost, j
    return bi


def split(ws):
    """a sentence into captions of at most CAP characters, cut at balanced points (a comma preferred)"""
    if len(txt(ws)) <= CAP:
        return [ws]
    n = -(-len(txt(ws)) // CAP)
    bi = best_cut(ws, len(txt(ws)) / n)
    return split(ws[:bi]) + split(ws[bi:])


def layout(ws):
    """one line when it fits, else two balanced lines"""
    if len(txt(ws)) <= LINE:
        return txt(ws)
    bi = best_cut(ws, len(txt(ws)) / 2, LINE)
    return txt(ws[:bi]) + "\n" + txt(ws[bi:])


caps = []
for i in range(1, len(lines) + 1):
    k = f"v{i}"
    if k not in vo:   # the dead's answers are the chorus, captioned by build.py
        continue
    sent = []
    for w in words[k]:
        sent.append(w)
        if re.search(r"[.!?]$", w[0]):
            caps += [(k, p) for p in split(sent)]
            sent = []
    if sent:
        caps += [(k, p) for p in split(sent)]
# merge captions that would flash by, while two lines still hold them
floor = lambda ws: 0.5 + 0.3 * len(ws)
merged = True
while merged:
    merged = False
    for j in range(len(caps)):
        k, ws = caps[j]
        if ws[-1][2] - ws[0][1] + 0.3 >= floor(ws):
            continue
        for nb in (j + 1, j - 1):
            if 0 <= nb < len(caps) and caps[nb][0] == k and len(txt(caps[min(j, nb)][1] + caps[max(j, nb)][1])) <= CAP:
                a, b = min(j, nb), max(j, nb)
                caps[a:b + 1] = [(k, caps[a][1] + caps[b][1])]
                merged = True
                break
        if merged:
            break
subs = [{"t": round(vo[k] + ws[0][1], 2), "e": round(vo[k] + ws[-1][2] + 0.6, 2), "s": layout(ws)} for k, ws in caps]
for a, b in zip(subs, subs[1:]):
    a["e"] = round(min(a["e"], b["t"] - 0.02), 2)
json.dump(subs, open("scripts/subs.json", "w"), indent=0, ensure_ascii=False)
print(len(subs), "captions")
for s in subs:
    print(f"{s['t']:6.2f}-{s['e']:6.2f}  {s['s']!r}")
