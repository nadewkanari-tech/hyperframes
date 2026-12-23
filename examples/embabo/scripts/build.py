"""Build index.html for Embabo: six 10 s Seedance blocks, narration captions, cards.

Run:  python3 scripts/build.py
Needs voices/words.json (word timings from the narration) and lines.json.
"""

import difflib
import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BLOCK = 10.0
VO_START = {"v1": 0.2, "v2": 10.35, "v3": 20.5, "v4": 30.6, "v5": 40.6, "v6": 50.3}  # where each line starts
DUR = 62.0  # 60 s of clips + 2 s hold on the last frame of b6 (see TREATMENT.md)

CHAPTERS = ["THE PRIZE", "TWO KINGS", "THE GENERAL", "EMBABO", "THE CHARGE", "THE COST"]
HOT = {"oromo", "1882.", "menelik", "shewa.", "tekle", "haymanot", "gojjam.", "gojjam", "gobena", "dachi,", "embabo,", "smoke.", "taken.", "collaborator?", "general,", "gobena's", "menelik's"}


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
    # never leave one word alone: fold it into the caption before it
    k = 1
    while k < len(out):
        if len(out[k]) == 1:
            out[k - 1:k + 1] = [out[k - 1] + out[k]]
        else:
            k += 1
    return out


def main():
    lines = json.loads((ROOT / "lines.json").read_text())
    heard = json.loads((ROOT / "voices/words.json").read_text())
    caps = []
    for i, ln in enumerate(lines):
        base = VO_START[ln["id"]]
        cs = chunks(timed_words(ln.get("caption", ln["text"]), heard[ln["id"]]))
        # merge a chunk into the next while it would leave before it can be read
        k = 0
        while k < len(cs) - 1:
            on = cs[k + 1][0][1][0] - cs[k][0][1][0]
            if on < 0.5 + 0.3 * len(cs[k]) and len(cs[k]) + len(cs[k + 1]) <= 8:
                cs[k:k + 2] = [cs[k] + cs[k + 1]]
            else:
                k += 1
        for c in cs:
            s = base + c[0][1][0]
            e = base + c[-1][1][1]
            words = [(w, base + tm[0]) for w, tm in c]
            caps.append({"s": round(s, 3), "e": round(e, 3), "w": words})
    # a caption that would leave before it can be read pushes the next one back a little (max 0.4 s)
    for a, b in zip(caps, caps[1:]):
        need = a["s"] + 0.8 * (0.5 + 0.3 * len(a["w"]))  # the check wants 75% of the full hold
        if b["s"] < need <= b["s"] + 0.4:
            b["s"] = round(need, 3)
            b["w"] = [(w, max(t, b["s"])) for w, t in b["w"]]
            b["e"] = max(b["e"], b["s"] + 0.3)
    # each caption holds until the next one starts (max +1.2 s); the last holds to the end
    for a, b in zip(caps, caps[1:]):
        a["e"] = round(min(b["s"], a["e"] + 1.2), 3)
    caps[-1]["e"] = round(DUR - 0.15, 3)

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
        f'data-start="{i * BLOCK:g}" data-duration="{(DUR - 5 * BLOCK) if i == 5 else BLOCK:g}" data-track-index="0"></video>'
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
        {ln["id"]: VO_START[ln["id"]] for ln in lines},
        open(ROOT / "scripts/vo.json", "w"),
    )
    print(f"index.html {DUR:g} s, {len(caps)} captions")


if __name__ == "__main__":
    main()
