"""Fonts the page uses, from Google Fonts (SIL OFL 1.1): IBM Plex Sans 400/500/600, IBM Plex Mono 400/500,
Source Serif 4 600, Latin subset. usage: python -I tools/fonts.py <project_dir>"""
import sys, os, re, urllib.request, urllib.parse
D = sys.argv[1]
latin = ''.join(chr(c) for c in range(32, 127)) + '·×→←↔−–—‘’“”≈…éèñ'
UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120 Safari/537.36'
get = lambda u: urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': UA}), timeout=60).read()
for fam, w, out in (('IBM Plex Sans', 400, 'PlexSans-400.woff2'), ('IBM Plex Sans', 500, 'PlexSans-500.woff2'), ('IBM Plex Sans', 600, 'PlexSans-600.woff2'),
                    ('IBM Plex Mono', 400, 'PlexMono-400.woff2'), ('IBM Plex Mono', 500, 'PlexMono-500.woff2'),
                    ('Source Serif 4', 600, 'SourceSerif4-600.woff2')):
    css = get('https://fonts.googleapis.com/css2?family=' + urllib.parse.quote(fam) + f':wght@{w}&text=' + urllib.parse.quote(latin)).decode()
    urls = re.findall(r'url\((https://[^)]+)\)', css)
    assert len(urls) == 1, css[:400]
    data = get(urls[0]); open(os.path.join(D, 'fonts', out), 'wb').write(data); print(out, len(data))
for fam in ('ibmplexsans', 'ibmplexmono', 'sourceserif4'):
    open(os.path.join(D, 'fonts', f'OFL-{fam}.txt'), 'wb').write(get(f'https://raw.githubusercontent.com/google/fonts/main/ofl/{fam}/OFL.txt'))
print('ok')
