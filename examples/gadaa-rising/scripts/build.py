"""Build index.html for Gadaa Rising: six 10 s Seedance blocks, narration captions, cards.

Run:  python3 scripts/build.py
Needs voices/words.json (word timings from the narration) and lines.json.
"""

import difflib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BLOCK = 10.0
VO_OFFSET = 0.6  # each line starts this far into its block
DUR = 60.0

CHAPTERS = ["THE RISE", "THE EMPIRE", "GADAA", "SPEED", "MAN TO MAN", "THE SYSTEM"]
HOT = {"oromo", "gadaa", "bahrey", "abyssinia", "warrior.", "horseback.", "speed", "system.", "1593,"}


def norm(w):
    return re.sub(r"[^a-z0-9]", "", w.lower())


def timed_words(script, heard):
    """Give each script word a time, using the heard words where they line up."""
    sw = script.split()
    hw = [h[0] for h in heard]
    sm = difflib.SequenceMatcher(a=[norm(w) for w in sw], b=[norm(w) for w in hw])
    t = [None] * len(sw)
    for a, b, n in sm.get_matching_blocks():
        for k in range(n):
            t[a + k] = (heard[b + k][1], heard[b + k][2])
    # fill gaps by interpolation between known neighbours
    known = [i for i, x in enumerate(t) if x]
    for i in range(len(sw)):
        if t[i]:
            continue
        lo = max([k for k in known if k < i], default=None)
        hi = min([k for k in known if k > i], default=None)
        s = t[lo][1] if lo is not None else heard[0][1]
        e = t[hi][0] if hi is not None else heard[-1][2]
        span = (hi if hi is not None else len(sw)) - (lo if lo is not None else -1)
        pos = i - (lo if lo is not None else -1)
        a = s + (e - s) * (pos - 1) / span
        t[i] = (a, a + (e - s) / span)
    return list(zip(sw, t))


def chunks(words):
    """2-4 words per caption, breaking after punctuation."""
    out, cur = [], []
    for w, tm in words:
        cur.append((w, tm))
        if len(cur) >= 4 or (len(cur) >= 2 and w[-1] in ",.?:!") or w[-1] in ".?":
            out.append(cur)
            cur = []
    if cur:
        out.append(cur)
    return out


def main():
    lines = json.loads((ROOT / "lines.json").read_text())
    heard = json.loads((ROOT / "voices/words.json").read_text())
    caps = []
    for i, ln in enumerate(lines):
        base = i * BLOCK + VO_OFFSET
        cs = chunks(timed_words(ln["text"], heard[ln["id"]]))
        # merge a chunk into the next while it would leave before it can be read
        k = 0
        while k < len(cs) - 1:
            on = cs[k + 1][0][1][0] - cs[k][0][1][0]
            if on < 0.5 + 0.3 * len(cs[k]) and len(cs[k]) + len(cs[k + 1]) <= 6:
                cs[k:k + 2] = [cs[k] + cs[k + 1]]
            else:
                k += 1
        for c in cs:
            s = base + c[0][1][0]
            e = base + c[-1][1][1]
            words = [(w, base + tm[0]) for w, tm in c]
            caps.append({"s": round(s, 3), "e": round(e, 3), "w": words})
    # each caption holds until the next one starts (max +0.5 s)
    for a, b in zip(caps, caps[1:]):
        a["e"] = round(min(b["s"], a["e"] + 0.5), 3)
    caps[-1]["e"] = round(caps[-1]["e"] + 0.5, 3)

    cap_html = []
    cap_js = []
    for k, c in enumerate(caps):
        spans = []
        for j, (w, t) in enumerate(c["w"]):
            cls = "w hot" if norm(w) in {norm(h) for h in HOT} else "w"
            spans.append(f'<span class="{cls}" id="c{k}w{j}">{w}</span>')
            cap_js.append(f"pop('#c{k}w{j}',{t:.3f});")
        cap_html.append(f'<div class="cap" id="cap{k}">{" ".join(spans)}</div>')
        cap_js.append(f"show('#cap{k}',{c['s']:.3f},{c['e']:.3f});")

    videos = "\n".join(
        f'    <video id="b{i + 1}" class="clip vid" src="clips/b{i + 1}.mp4" muted playsinline '
        f'data-start="{i * BLOCK:g}" data-duration="{BLOCK:g}" data-track-index="0"></video>'
        for i in range(6)
    )
    chapters = "\n".join(
        f'    <div class="chap" id="ch{i + 1}"><b>{i + 1:02d}</b><span>{name}</span></div>'
        for i, name in enumerate(CHAPTERS)
    )
    chap_js = "".join(f"chap('#ch{i + 1}',{(2.6 if i == 0 else i * BLOCK + 0.25):.2f});" for i in range(6))

    tpl = (ROOT / "scripts/index.template.html").read_text()
    html = (
        tpl.replace("%%VIDEOS%%", videos)
        .replace("%%CHAPTERS%%", chapters)
        .replace("%%CAPS%%", "\n".join("    " + c for c in cap_html))
        .replace("%%CAPJS%%", "\n      ".join(cap_js))
        .replace("%%CHAPJS%%", chap_js)
        .replace("%%DUR%%", f"{DUR:g}")
    )
    (ROOT / "index.html").write_text(html)
    json.dump(
        {ln["id"]: i * BLOCK + VO_OFFSET for i, ln in enumerate(lines)},
        open(ROOT / "scripts/vo.json", "w"),
    )
    print(f"index.html {DUR:g} s, {len(caps)} captions")


if __name__ == "__main__":
    main()
