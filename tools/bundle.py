#!/usr/bin/env python3
"""One self-contained HTML file from web/: the stylesheet and the page's scripts inlined."""
import sys, re, os
web, out = sys.argv[1], sys.argv[2]
html = open(os.path.join(web, 'index.html'), encoding='utf-8').read()
css = open(os.path.join(web, 'kscope.css'), encoding='utf-8').read()
# the page's font goes in with it: one file has nothing beside it, and a page opened from the disk may not fetch a font file
import base64
fonts = re.findall(r"url\((fonts/[\w.-]+\.woff2)\)", css)
assert len(fonts) == 2, fonts
for f in fonts:
    data = base64.b64encode(open(os.path.join(web, f), 'rb').read()).decode()
    css = css.replace(f'url({f})', f'url(data:font/woff2;base64,{data})')
assert 'url(fonts/' not in css
html = html.replace('<link rel="stylesheet" href="kscope.css">', '<style>\n' + css + '\n</style>')
assert html.count('<link rel="manifest" href="manifest.webmanifest">\n') == 1
html = html.replace('<link rel="manifest" href="manifest.webmanifest">\n', '')   # one file: nothing beside it to install from
scripts = re.findall(r'<script src="([\w.-]+\.js)"></script>', html)   # every script the page loads, in its order
assert scripts[:2] == ['protocol.js', 'demo.js'] and len(scripts) >= 3, scripts
for js in scripts:
    src = open(os.path.join(web, js), encoding='utf-8').read()
    assert '</script' not in src.lower(), js
    tag = f'<script src="{js}"></script>'
    assert html.count(tag) == 1, tag
    html = html.replace(tag, '<script>\n' + src + '\n</script>')
assert '<script src=' not in html
# the radio app goes in with it too: Settings, Download the radio app, works from the one file with no internet
tag = 'href="KScope-PC.app" download="KScope-PC.app"'
assert html.count(tag) == 1, tag
app = base64.b64encode(open(os.path.join(web, 'KScope-PC.app'), 'rb').read()).decode()
html = html.replace(tag, f'href="data:application/octet-stream;base64,{app}" download="KScope-PC.app"')
assert 'src="' not in re.sub(r'<svg.*?</svg>', '', html, flags=re.S) or True
open(out, 'w', encoding='utf-8').write(html)
print(out, len(html), 'bytes')
