"""The controls at their narrowest (340 px) with a wide font: nothing may run out of its card."""
import asyncio, os, sys
from playwright.async_api import async_playwright
WEB, OUT, FONT = sys.argv[1], sys.argv[2], sys.argv[3] if len(sys.argv) > 3 else 'DejaVu Sans'
URL = 'file://' + os.path.abspath(os.path.join(WEB, 'index.html')); os.makedirs(OUT, exist_ok=True)
CHECK = """() => { const out = [];
  for (const card of document.querySelectorAll('.side .card')) { if (card.offsetParent === null) continue; const cr = card.getBoundingClientRect();
    for (const e of card.querySelectorAll('*')) { if (e.offsetParent === null) continue; const r = e.getBoundingClientRect(); if (!r.width) continue;
      if (e.closest('.chl, .groups, .fmrows, .sklist')) continue;
      if (r.right > cr.right - 2 || r.left < cr.left + 2) out.push((card.id || card.className) + ' > ' + e.tagName + '#' + e.id + '.' + (e.className.baseVal !== undefined ? e.className.baseVal : e.className) + ' ' + Math.round(r.right - cr.right)); } }
  return out.slice(0, 12); }"""
async def clk(pg, s): await pg.evaluate('(s) => document.querySelector(s).click()', s)
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=['--no-sandbox'])
        pg = await (await b.new_context(viewport=dict(width=1280, height=900))).new_page()
        await pg.goto(URL); await pg.add_style_tag(content=f"body, button, input, select {{ font-family: '{FONT}' !important; }}")
        await pg.evaluate("document.documentElement.style.setProperty('--rw', '340px'); window.dispatchEvent(new Event('resize'))")
        bad = {}
        await pg.evaluate("document.getElementById('autoStart').checked = false")   # 0.8.0: on by default; this script starts each scan itself
        await clk(pg, '#demoBtn'); await pg.wait_for_timeout(600)
        await clk(pg, '#bands button[data-r="88,108"]'); await clk(pg, '#act button[data-v="0"]'); await clk(pg, '#go'); await pg.wait_for_timeout(6000)
        bad['fm'] = await pg.evaluate(CHECK); await pg.screenshot(path=f'{OUT}/n1-fm.png')
        await clk(pg, '#fmStop'); await pg.wait_for_timeout(300); await clk(pg, '#srcSeg button[data-v=main]')
        await pg.evaluate("document.getElementById('sideScroll').scrollTop = 0")
        sb = await pg.locator('#spec').bounding_box(); await pg.mouse.click(sb['x'] + 44 + (100 - 88) / 20 * (sb['width'] - 52), sb['y'] + 120); await pg.wait_for_timeout(1500)
        bad['fm-main'] = await pg.evaluate(CHECK); await pg.screenshot(path=f'{OUT}/n2-fm-main.png')
        await clk(pg, '#bands button[data-r="430,440"]'); await pg.wait_for_timeout(8000)
        bad['range'] = await pg.evaluate(CHECK); await pg.screenshot(path=f'{OUT}/n3-range.png')
        await pg.evaluate("document.getElementById('sideScroll').scrollTop = 600"); await pg.wait_for_timeout(200); await pg.screenshot(path=f'{OUT}/n4-range-scrolled.png')
        await clk(pg, '#mode button[data-mode=channels]'); await pg.wait_for_timeout(300); bad['channels'] = await pg.evaluate(CHECK)
        await clk(pg, '#mode button[data-mode=freq]'); await pg.fill('#lsF', '446.00625'); await pg.press('#lsF', 'Enter'); await pg.wait_for_timeout(1500)
        bad['freq'] = await pg.evaluate(CHECK); await pg.evaluate("document.getElementById('sideScroll').scrollTop = 0"); await pg.screenshot(path=f'{OUT}/n5-freq.png')
        for k, v in bad.items(): print(k, 'OK' if not v else v)
        await b.close()
asyncio.run(main())
