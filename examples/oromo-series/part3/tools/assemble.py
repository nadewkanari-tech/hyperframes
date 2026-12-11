"""Build film.js: the shared light-table engine (from the first film) + this part's table, camera and overlay."""
import os, sys
P = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OLD = os.path.join(P, '..', '..', 'oromo-record', 'film.js')
L = open(OLD).read().split('\n')
rng = lambda a, b: '\n'.join(L[a - 1:b])
def find(s, start=0):
    for i in range(start, len(L)):
        if L[i].startswith(s): return i + 1
    sys.exit('not found: ' + s)
a_end = find('function wt(') + 4
gl0, ov0 = find('// ---------------- WebGL'), find('// ---------------- overlay')
sub_end = find('function subtitles(') ; sub_end = find('}', sub_end)
card0 = find('// a reading card'); card1 = find('}', find('function card('))
r0 = find('window.render = ')
A = rng(1, a_end).replace('// The Record — Archive Light Table. render(t) for the whole film.', '// The Record, Part 3: The Campaigns — Archive Light Table. render(t) for the whole film.')
B = rng(gl0, ov0 - 1)
for a, b in [('vec2 cd = (w - vec2(4500., 2400.)) / vec2(11500., 8000.);', 'vec2 cd = (w - vec2(3700., 3300.)) / vec2(11100., 9300.);'),
             ('vec2 lo = vec2(-3200., -2700.), hi = vec2(12300., 7500.);', 'vec2 lo = vec2(-3600., -2800.), hi = vec2(11000., 9400.);'),
             ('x -3200..12300, y -2700..7500', 'x -3600..11000, y -2800..9400')]:
    assert a in B, a; B = B.replace(a, b)
C = rng(ov0, sub_end)
w0 = C.index('function withWorld('); w1 = C.index('\n}\n', w0) + 3; C = C[:w0] + C[w1:]
D = rng(card0, card1)
E = rng(r0, len(L))
frag = lambda f: open(os.path.join(P, 'tools', f)).read().split('\n', 1)[1]  # drop the lint marker line
out = '\n'.join([A, frag('part.js'), B, C, D, frag('part_overlay.js'), 'let IMG = {};', E])
open(os.path.join(P, 'film.js'), 'w').write(out)
print('film.js', out.count('\n'), 'lines')
