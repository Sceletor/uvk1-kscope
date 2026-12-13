"""The page as a new visitor gets it, and the page installed: first load, the service worker, no internet."""

import functools
import http.server
import json
import os
import re
import socket
import struct
import sys
import threading
import time

from common import URL, WEB, block, check, settled

REPO = 'https://github.com/dobrishinov/uvk1-kscope'

# Every character Selawik has (its cmap, both files the same). A sign the page shows that is not here would come from the system's own
# font - a different look on every system, on some a colour emoji. So the page shows none: its arrows, triangles and the like are drawn.
SELAWIK_RANGES = (
    '0xD, 0x20-0x7E, 0xA1-0xA9, 0xAB-0xB9, 0xBB-0x107, 0x10A-0x113, 0x116-0x11B, 0x11E-0x123, 0x126-0x127, 0x12A-0x12B, 0x12E-0x133, 0x136-0x137,'
    ' 0x139-0x148, 0x14A-0x14D, 0x150-0x15B, 0x15E-0x167, 0x16A-0x16B, 0x16E-0x17E, 0x192, 0x218-0x21B, 0x237, 0x2C6-0x2C7, 0x2D8-0x2DD, 0x300-0x304,'
    ' 0x306-0x308, 0x30A-0x30C, 0x312, 0x326-0x328, 0x335-0x336, 0x1E80-0x1E85, 0x1EF2-0x1EF3, 0x2013-0x2014, 0x2018-0x201A, 0x201C-0x201E,'
    ' 0x2020-0x2022, 0x2026, 0x2030, 0x2039-0x203A, 0x20AC, 0x2122'
)
SELAWIK = {c for part in SELAWIK_RANGES.split(',') for a, _, z in [part.strip().partition('-')] for c in range(int(a, 16), int(z or a, 16) + 1)}
SELAWIK |= {0x9, 0xA}  # a tab and a line's end are white space, never drawn


def _no_comments(src, kind):
    """The text of a script or a stylesheet without its comments: strings and code stay (a sign in a comment is never shown)."""
    out, i, n, q = [], 0, len(src), None
    while i < n:
        c = src[i]
        if q:
            out.append(c)
            if c == '\\':
                out.append(src[i + 1 : i + 2])
                i += 2
                continue
            if c == q:
                q = None
        elif src.startswith('/*', i):
            i = src.find('*/', i + 2)
            i = n if i < 0 else i + 2
            continue
        elif kind == 'js' and src.startswith('//', i) and (i == 0 or src[i - 1] in ' \t\n;{}(),'):
            i = src.find('\n', i)
            i = n if i < 0 else i
            continue
        else:
            out.append(c)
            if c in '\'"`':
                q = c
        i += 1
    return ''.join(out)


def signs_not_in_the_font(text):
    return sorted({f'U+{ord(ch):04X} {ch}' for ch in text if ord(ch) not in SELAWIK})


@block('install')
async def first_load_as_it_is(b):
    # nothing saved, and none of the tests' own defaults: what a new visitor sees (0.8.0 changed nine defaults)
    cx = await b.new_context(first_load=True, viewport=dict(width=1440, height=1000))
    # what the canvases write, kept from the start (the spectrum's names, scales, labels; the sound's picture)
    await cx.add_init_script(
        "(() => { const f = CanvasRenderingContext2D.prototype.fillText; window.__drawn = new Set();"
        " CanvasRenderingContext2D.prototype.fillText = function (s) { window.__drawn.add(String(s)); return f.apply(this, arguments); }; })()"
    )
    m = await cx.new_page()
    errs = []
    m.on('pageerror', lambda e: errs.append(str(e)))
    await m.goto(URL)
    await settled(m)
    d = await m.evaluate("""
        (() => {
          const $ = (id) => document.getElementById(id), on = (id) => $(id).querySelector('button.on').dataset.v;
          return { cthr: $('showCthr').checked, loud: $('loudCh').checked, hold: [$('holdR').value, $('holdV').textContent], margin: on('marginS'),
            speedC: on('speedC'), speed: on('speed'), rate: on('aRate'), path: on('aPath'), auto: $('autoStart').checked, saved: localStorage.length };
        })()
        """)
    check(
        'first load: a threshold per channel and Ignore noisy channels on, Carry on 2 s, Margin +15, Speed Fast for a range and for channels, USB audio'
        ' 38.4k RAW, Start on connect on',
        d == dict(cthr=True, loud=True, hold=['3', '2 s'], margin='15', speedC='0', speed='0', rate='2', path='1', auto=True, saved=0),
        f'{d}',
    )
    # the page's own font: both files there, the page and the canvases written in it, and no letter of its interface missing from it
    ft = await m.evaluate("""
        (async () => {
          await document.fonts.ready;
          await Promise.all([document.fonts.load(`11px ${FONT}`), document.fonts.load(`600 11px ${FONT}`)]).catch(() => {}); // a file not found: said below
          const c = document.createElement('canvas').getContext('2d'), w = (font, t) => { c.font = font; return c.measureText(t).width; };
          const words = Array.from(document.querySelectorAll('button, label, h3, .chip, .mhead, .qt')).map((e) => e.textContent).join(' ');
          const letters = Array.from(new Set(words.replace(/[^A-Za-z0-9.,:;()+%/-]/g, ''))).join('');
          return {
            faces: Array.from(document.fonts).map((f) => `${f.family} ${f.weight} ${f.status}`).sort(),
            body: getComputedStyle(document.body).fontFamily.split(',')[0].trim(),
            button: getComputedStyle(document.getElementById('go')).fontFamily.split(',')[0].trim(),
            input: getComputedStyle(document.getElementById('from')).fontFamily.split(',')[0].trim(),
            canvas: FONT.split(',')[0],
            // drawn in the font, a word is not as wide as in the next font of the list (were the font missing, the two would be one)
            differs: [
              w(`100px ${FONT}`, letters) !== w("100px 'Segoe UI',system-ui,sans-serif", letters),
              w(`600 100px ${FONT}`, letters) !== w(`100px ${FONT}`, letters)
            ],
            digits: new Set('0123456789'.split('').map((d) => Math.round(w(`100px ${FONT}`, d) * 100))).size
          };
        })()
        """)
    styles = open(os.path.join(WEB, 'kscope.css' if os.path.exists(os.path.join(WEB, 'kscope.css')) else 'index.html'), encoding='utf-8').read()
    heavy = re.findall(r'font-weight:\s*(?:bold|[7-9]00)|font:\s*(?:bold|[7-9]00)\b', styles)
    check(
        'the page carries its font: Selawik\'s two files are loaded (regular, semibold), the page, its buttons, its fields and the canvases are written'
        ' in it, its digits are all one width, and no rule asks for a weight the font has no file for',
        ft['faces'] == ['Selawik 100 549 loaded', 'Selawik 550 1000 loaded']
        and ft['body'] == ft['button'] == ft['input'] == ft['canvas'] == 'Selawik'
        and ft['differs'] == [True, True]
        and ft['digits'] == 1
        and heavy == [],
        f'{ft} {heavy[:3]}',
    )
    foot = await m.evaluate("""
        [document.getElementById('verText').textContent, Array.from(document.querySelectorAll('.mfoot a')).map((a) => [a.textContent, a.href, a.target]), PAGE]
        """)
    check(
        'the menu\'s foot: the page\'s version (three numbers), then Releases (the latest, each with its KScope-PC.app) and GitHub, each in a new tab',
        foot[0] == 'KScope Page ' + foot[2]
        and re.fullmatch(r'\d+\.\d+\.\d+', foot[2]) is not None
        and foot[1] == [['Releases', REPO + '/releases/latest', '_blank'], ['GitHub', REPO, '_blank']],
        f'{foot}',
    )
    # Start on connect: the demo radio scans by itself, at the Fast speed, with the rule of the defaults
    await m.click('#demoBtn')
    await m.wait_for_function("kscope.state.mode === 'range' && kscope.sweeps >= 2", timeout=15000)
    s = await m.evaluate("[kscope.demo.speed, kscope.scan.kind, document.getElementById('go').textContent.trim()]")
    check('Start on connect is on: the demo radio connected, the range scans by itself, at the Fast speed', s[0] == 0 and s[1] == 'range', f'{s}')
    lines = "Array.from(document.querySelectorAll('#aout .aout-g')).filter((g) => g.offsetParent !== null).map((g) => getComputedStyle(g, '::before').display)"
    radio = await m.evaluate(lines)
    await m.click('#snd button[data-v="pc"]')
    await m.wait_for_function("kscope.demo.acfg & 0x40", timeout=10000)
    pc, acfg = await m.evaluate(lines), await m.evaluate("kscope.demo.acfg")
    await m.click('#snd button[data-v="mute"]')
    await settled(m)
    mute = await m.evaluate(lines)
    check(
        'the lines in the top bar part REC, the volume and Audio Out (Computer); Audio Out alone (Radio, Mute) has none before it',
        radio == ['none'] and mute == ['none'] and len(pc) == 3 and all(v != 'none' for v in pc),
        f'Radio {radio}, Computer {pc}, Mute {mute}',
    )
    check('Audio Out: Computer with the defaults asks the radio for 38.4 kHz, RAW', acfg & 0x53 == 0x52, f'asked 0x{acfg:02x}')
    # every sign the page shows is in its font: its words (the hidden ones too: the help, the menu, the tips), its fields, what the
    # canvases wrote while it scanned and played; and, in its files, every sign outside a comment
    await m.click('#snd button[data-v="pc"]')
    await m.wait_for_function("!document.querySelector('#specView button[data-v=audio]').classList.contains('off')", timeout=10000)
    await m.click('#specView button[data-v="audio"]')
    await m.evaluate('listenAt(43350000)')
    await m.wait_for_timeout(2500)  # the sound's picture drawn for a while, with sound
    shown = await m.evaluate("""
        (() => {
          const out = [], w = document.createTreeWalker(document.documentElement, NodeFilter.SHOW_TEXT);
          while (w.nextNode()) if (!w.currentNode.parentElement.closest('script, style')) out.push(w.currentNode.nodeValue);
          for (const e of document.querySelectorAll('[title], [data-tip], [aria-label], [placeholder]'))
            for (const a of ['title', 'data-tip', 'aria-label', 'placeholder']) if (e.hasAttribute(a)) out.push(e.getAttribute(a));
          for (const e of document.querySelectorAll('input')) out.push(e.value);
          return [out.join(' '), Array.from(window.__drawn).join(' '), window.__drawn.size];
        })()
        """)
    files = {}
    for f in sorted(os.listdir(WEB)):
        if f.endswith(('.js', '.css', '.html')):
            src = open(os.path.join(WEB, f), encoding='utf-8').read()
            if f.endswith('.html'):
                src = re.sub(r'<!--.*?-->', '', src, flags=re.S)
                src = re.sub(
                    r'(<(script|style)>)(.*?)(</\2>)',
                    lambda x: x.group(1) + _no_comments(x.group(3), 'js' if x.group(2) == 'script' else 'css') + x.group(4),
                    src,
                    flags=re.S,
                )
            files[f] = signs_not_in_the_font(_no_comments(src, 'js' if f.endswith('.js') else 'css') if not f.endswith('.html') else src)
    files = {f: v for f, v in files.items() if v}
    check(
        'every sign the page shows is in its font - its words, the help, the menu, the tips, the fields, what the canvases write (no sign from the'
        ' system\'s font, no emoji) - and none outside a comment in its files',
        signs_not_in_the_font(shown[0]) == [] and signs_not_in_the_font(shown[1]) == [] and shown[2] > 20 and files == {},
        f'page {signs_not_in_the_font(shown[0])}, canvases {signs_not_in_the_font(shown[1])} ({shown[2]} strings), files {files}',
    )
    check('first load: no page errors', errs == [], f'{errs[:2]}')
    await m.close()


def _png_size(path):
    with open(path, 'rb') as f:
        head = f.read(24)
    return struct.unpack('>II', head[16:24]) if head[:8] == b'\x89PNG\r\n\x1a\n' else None


class _Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a):
        pass

    def end_headers(self):
        # the browser keeps no copy of its own (GitHub Pages lets it keep one for 10 minutes): each load asks the network, as after a while
        self.send_header('Cache-Control', 'no-store')
        super().end_headers()


@block('install')
async def installs_and_opens_with_no_internet(b):
    # the page from a web server: its manifest, its service worker, and the page again after the server is gone
    if not os.path.exists(os.path.join(WEB, 'sw.js')):
        one = open(os.path.join(WEB, 'index.html'), encoding='utf-8').read()
        check('the page as one file: nothing beside it to install from, the manifest link is not in it', 'rel="manifest"' not in one)
        check(
            'the page as one file carries its font inside it (two woff2 files as data), and asks for no font file beside it',
            one.count('url(data:font/woff2;base64,') == 2 and 'url(fonts/' not in one,
            f"{one.count('url(data:font/woff2;base64,')} inside",
        )
        return
    html, sw, core = (open(os.path.join(WEB, f), encoding='utf-8').read() for f in ('index.html', 'sw.js', 'core.js'))
    page = re.search(r"const PAGE = '([\d.]+)'", core).group(1)
    files = json.loads(re.search(r'const FILES = (\[.*?\]);', sw, re.S).group(1).replace("'", '"'))
    man = json.load(open(os.path.join(WEB, 'manifest.webmanifest'), encoding='utf-8'))
    icons = [i['src'] for i in man['icons']]
    css = open(os.path.join(WEB, 'kscope.css'), encoding='utf-8').read()
    fonts = re.findall(r'url\((fonts/[\w.-]+\.woff2)\)', css)
    loads = (
        ['./', 'index.html', 'kscope.css']
        + re.findall(r'<script src="([\w.-]+\.js)"></script>', html)
        + fonts
        + ['manifest.webmanifest', 'KScope-PC.app']
        + icons
    )
    check(
        'the service worker keeps every file the page loads (the stylesheet, each script, the manifest, the radio app, the icons), and carries the page\'s'
        ' version',
        files == loads and re.search(r"const VERSION = '([\d.]+)'", sw).group(1) == page and all(os.path.exists(os.path.join(WEB, f)) for f in files[1:]),
        f'{len(files)} files, version {page}; not the same: {sorted(set(files) ^ set(loads))}',
    )
    sizes = [(i['sizes'], _png_size(os.path.join(WEB, i['src']))) for i in man['icons']]
    check(
        'the manifest: a name, a short name, its own window, the page\'s folder as start and scope, icons of 192 and 512 px (one maskable), each of its size',
        man['short_name'] == 'KScope'
        and man['display'] == 'standalone'
        and man['start_url'] == './'
        and man['scope'] == './'
        and [s for s, _ in sizes] == ['192x192', '512x512', '512x512']
        and all(px == tuple(int(n) for n in s.split('x')) for s, px in sizes)
        and [i.get('purpose') for i in man['icons']] == [None, None, 'maskable'],
        f"{man['name']} | {sizes}",
    )
    # the repository as GitHub Pages serves it: the front door (index.html and its own small worker) and web/ under it
    root = os.path.dirname(WEB)
    door = os.path.basename(WEB) == 'web' and os.path.exists(os.path.join(root, 'sw.js')) and os.path.exists(os.path.join(root, 'index.html'))
    srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(_Quiet, directory=root if door else WEB))
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    front = f'http://127.0.0.1:{srv.server_address[1]}/'
    base = front + ('web/' if door else '')
    cx = await b.new_context(viewport=dict(width=1440, height=1000))
    m = await cx.new_page()
    errs = []
    m.on('pageerror', lambda e: errs.append(str(e)))
    try:
        await m.goto(front if door else base + 'index.html')
        await m.wait_for_url(base + '*', timeout=10000)
        await m.wait_for_function("typeof PAGE === 'string'", timeout=10000)
        kept = await m.evaluate("""
            (async () => {
              const reg = await Promise.race([navigator.serviceWorker.ready, new Promise((r) => setTimeout(() => r(null), 8000))]);
              if (!reg) return null; // no service worker took the page
              for (let i = 0; i < 100 && !navigator.serviceWorker.controller; i++) await new Promise((r) => setTimeout(r, 100));
              const want = (n) => /^kscope-\\d/.test(n);
              let names = [], keys = [];
              for (let i = 0; i < 100; i++) {
                names = await caches.keys();
                const mine = names.find(want);
                keys = mine ? (await (await caches.open(mine)).keys()).map((r) => new URL(r.url).pathname) : [];
                if (keys.length >= 20 && (names.length > 1 || !DOOR)) break;
                await new Promise((r) => setTimeout(r, 100));
              }
              const regs = (await navigator.serviceWorker.getRegistrations()).map((r) => new URL(r.scope).pathname).sort();
              return { scope: new URL(reg.scope).pathname, names: names.sort(), keys, regs, manifest: document.querySelector('link[rel=manifest]').href };
            })()
            """.replace('DOOR', 'true' if door else 'false'))
        kept = kept or dict(scope=None, names=[], keys=[], regs=[], manifest=None)
        check(
            'from a server: the page\'s service worker takes the page\'s folder and keeps its files under the page\'s version; the front door (the address on'
            ' the radio\'s screen) has its own small one',
            kept['scope'] == ('/web/' if door else '/')
            and kept['names'] == (['kscope-' + page, 'kscope-front-door'] if door else ['kscope-' + page])
            and kept['regs'] == (['/', '/web/'] if door else ['/'])
            and len(kept['keys']) >= len(files) - 1
            and kept['manifest'] == base + 'manifest.webmanifest',
            f"scopes {kept['regs']}, {kept['names']}, {len(kept['keys'])} files kept",
        )
    finally:
        srv.shutdown()
        srv.server_close()
    # the server is gone: the address opens from what was kept (through the front door), and the page works (the demo radio scans)
    await m.goto(front if door else base + 'index.html')
    await m.wait_for_url(base + '*', timeout=10000)
    await m.wait_for_function("typeof PAGE === 'string'", timeout=10000)
    await settled(m)
    await m.click('#demoBtn')
    await m.wait_for_function("document.getElementById('connText').textContent.includes('connected')", timeout=10000)
    await m.click('#go')
    await m.wait_for_function("kscope.state.mode === 'range' && kscope.sweeps >= 2", timeout=15000)
    off = await m.evaluate("[PAGE, getComputedStyle(document.querySelector('.top')).display, document.querySelectorAll('script[src]').length, kscope.sweeps]")
    check(
        'with the server gone the address opens again, the page whole (its styles, all its scripts), and the demo radio scans: it works with no internet',
        off[0] == page and off[1] != 'none' and off[2] >= 14 and off[3] >= 2 and errs == [],
        f'{off} {errs[:2]}',
    )
    app = await m.evaluate("fetch(document.getElementById('appRow').href).then((r) => r.arrayBuffer()).then((a) => a.byteLength).catch((e) => String(e))")
    check(
        'with the server gone the radio app downloads too (Settings, Download the radio app: kept with the page)',
        app == os.path.getsize(os.path.join(WEB, 'KScope-PC.app')),
        f'{app}',
    )
    # a network that takes the connection and never answers (a Wi-Fi with no internet behind it): the network is waited for 3 s, then what
    # was kept opens (it waited for the browser to give up)
    port = int(front.split(':')[2].strip('/'))
    hang = socket.socket()
    hang.setsockopt(socket.SOL_SOCKET, socket.SO_REUSEADDR, 1)
    held = []
    try:
        hang.bind(('127.0.0.1', port))
        hang.listen(64)

        def take():
            while True:
                try:
                    held.append(hang.accept()[0])
                except OSError:
                    return

        threading.Thread(target=take, daemon=True).start()
        t0 = time.monotonic()
        await m.goto(front if door else base + 'index.html', timeout=40000)
        await m.wait_for_url(base + '*', timeout=40000)
        await m.wait_for_function("typeof PAGE === 'string' && document.readyState === 'complete'", timeout=40000)
        took = time.monotonic() - t0
        ok = await m.evaluate("[PAGE, getComputedStyle(document.querySelector('.top')).display, document.querySelectorAll('script[src]').length]")
        check(
            'a network that never answers: the page opens from what was kept after a wait of 3 s for it (each of the two addresses), not when the'
            ' browser gives up',
            ok[0] == page and ok[1] != 'none' and ok[2] >= 14 and took < 12 and len(held) > 0,
            f'{took:.1f} s; {len(held)} connections held',
        )
    finally:
        hang.close()
        for c in held:
            c.close()
    await m.close()


@block('install')
async def the_radio_app_it_carries(b):
    # Settings, Download the radio app: KScope-PC.app beside the page (kept by the service worker), and inside the one-file page
    root = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
    built = os.path.join(root, 'app', 'KScope-PC.app')
    if not os.path.exists(os.path.join(WEB, 'sw.js')):  # the one-file page (tools/bundle.py) tested on its own: the app is inside it
        one = open(os.path.join(WEB, 'index.html'), encoding='utf-8').read()
        check('the page as one file carries the radio app inside it', one.count('href="data:application/octet-stream;base64,') == 1)
        return
    core = open(os.path.join(WEB, 'core.js'), encoding='utf-8').read()
    app_v = re.search(r"const APP = '([\d.]+)'", core).group(1)
    build_v = re.search(r'APP_VER="([\d.]+)"', open(os.path.join(root, 'app', 'build.sh'), encoding='utf-8').read()).group(1)
    carried = open(os.path.join(WEB, 'KScope-PC.app'), 'rb').read()
    same = os.path.exists(built) and open(built, 'rb').read() == carried
    check(
        "the radio app the page carries is app/build.sh's (byte for byte, its version the page's APP)",
        same and app_v == build_v and (app_v.encode() + b'\0') in carried[:64],
        f'APP {app_v}, build.sh {build_v}, ' + ('the same bytes' if same else 'not the same bytes, or not built: bash app/build.sh'),
    )
    import subprocess
    import tempfile

    tmp = tempfile.mkdtemp(prefix='kscope-one-')
    subprocess.run([sys.executable, os.path.join(root, 'tools', 'bundle.py'), WEB, os.path.join(tmp, 'index.html')], check=True, capture_output=True)
    for name, url in (('the page', URL), ('the page as one file', 'file://' + os.path.join(tmp, 'index.html'))):
        m = await (await b.new_context(viewport=dict(width=1280, height=900), accept_downloads=True)).new_page()
        await m.goto(url)
        await settled(m)
        await m.click('#menuBtn')
        row = await m.evaluate("[document.getElementById('appRow').textContent.trim(), document.getElementById('appRow').getAttribute('download')]")
        async with m.expect_download() as dl:
            await m.click('#appRow')
        d = await dl.value
        got = open(await d.path(), 'rb').read()
        check(
            f'{name}: Settings, "Download the radio app KScope-PC {app_v}" gives KScope-PC.app, the same bytes',
            row == [f'Download the radio appKScope-PC {app_v}', 'KScope-PC.app'] and d.suggested_filename == 'KScope-PC.app' and got == carried,
            f'{row}, {d.suggested_filename}, {len(got)} bytes',
        )
        await m.close()
