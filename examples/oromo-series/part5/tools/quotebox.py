"""Word-accurate line boxes for a quoted passage, from the PDF's text layer.
usage: python3 quotebox.py <pdf> <page> <side L|R> "<first words>" "<last words>"
Prints the passage's line boxes in texture px of the single-page crop (200 dpi; left page x 100-1300, right page x 1456-2656, y 100-1900;
side S: a single 576x720 pt page, x 190-1410, y 100-1900)."""
import sys, re, subprocess, html, json

pdf, page, side, first, last = sys.argv[1], int(sys.argv[2]), sys.argv[3], sys.argv[4], sys.argv[5]
out = subprocess.run(['pdftotext', '-f', str(page), '-l', str(page), '-bbox', pdf, '-'], capture_output=True, text=True).stdout
K = 200 / 72
X0 = {'L': 100, 'R': 1456, 'S': 190}[side]
words = []
for m in re.finditer(r'<word xMin="([\d.]+)" yMin="([\d.]+)" xMax="([\d.]+)" yMax="([\d.]+)">(.*?)</word>', out):
    x0, y0, x1, y1 = (float(m.group(i)) * K for i in range(1, 5))
    cx = (x0 + x1) / 2
    if side != 'S' and (side == 'L') != (cx < 1378): continue
    words.append((x0 - X0, y0 - 100, x1 - X0, y1 - 100, html.unescape(m.group(5))))
norm = lambda s: re.sub(r'[^a-z0-9]', '', s.lower())
toks = [norm(w[4]) for w in words]
def find(phrase, start=0):
    ph = [norm(p) for p in phrase.split()]
    for i in range(start, len(toks) - len(ph) + 1):
        if all(toks[i + j].startswith(ph[j]) if j == len(ph) - 1 else toks[i + j] == ph[j] for j in range(len(ph))): return i
    raise SystemExit(f'not found: {phrase}')
a = find(first); b = find(last, a) + len(last.split()) - 1
lines = []
for w in words[a:b + 1]:
    if lines and abs(w[1] - lines[-1][1]) < 8: L = lines[-1]; lines[-1] = [min(L[0], w[0]), min(L[1], w[1]), max(L[2], w[2]), max(L[3], w[3])]
    else: lines.append(list(w[:4]))
print(json.dumps([[round(v) for v in l] for l in lines]))
print(' '.join(w[4] for w in words[a:b + 1]))
