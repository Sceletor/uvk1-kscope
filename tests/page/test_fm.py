"""The page with its demo radio: fm."""

from common import block, check, linked, settled, URL


@block('fm')
async def fm_receiver_through_a_start(b):
    # the FM receiver plays through a Start (no silent measuring beside it); the warm-up's seconds left; the measured difference shown; Warm-up hidden
    # in Channels; the dead pieces gone
    m = await (await b.new_context(viewport=dict(width=1440, height=900))).new_page()
    await m.goto(URL)
    await m.click('#demoBtn')
    await linked(m)
    await m.click('#mode button[data-mode=range]')
    await m.click('#bands button[data-r="88,108"]')
    await m.click('#go')
    await m.wait_for_function("kscope.scan && !kscope.learning && !kscope.ruleHold", timeout=30000)
    await settled(m)
    if not await m.evaluate("kscope.state.fm"):
        await m.evaluate("document.querySelector('#fmBtns button, #fmStations button, .fmlist button')?.click()")
        await settled(m)
    fm0 = await m.evaluate("kscope.state.fm")
    await m.evaluate(
        "(() => { const d = kscope.demo, w = d.write.bind(d); window.__fr = []; d.write = (b) => { const a = Array.from(b); if (a[0] === 0xAB)"
        " window.__fr.push(a[2]); w(b); }; })()"
    )
    await m.click('#speed button[data-v="0"]')
    await settled(m)
    await m.wait_for_function("kscope.scan && !kscope.learning && !kscope.ruleHold", timeout=30000)
    await settled(m)
    fr = await m.evaluate("[window.__fr.includes(2), window.__fr.filter((t) => t === 8).length, kscope.state.fm]")
    check(
        'the FM receiver playing, a new speed: the scan starts again with no LISTEN sent (one would be a second of silence), the station still playing',
        fm0 and fr == [True, 0, fm0],
        f'{fm0} {fr}',
    )
    await m.close()
    m = await (await b.new_context(viewport=dict(width=1440, height=900))).new_page()
    await m.goto(URL)
    await m.click('#demoBtn')
    await linked(m)
    wr0 = await m.evaluate("document.getElementById('warmRow').classList.contains('hidden')")
    await m.click('#mode button[data-mode=channels]')
    wr1 = await m.evaluate("document.getElementById('warmRow').classList.contains('hidden')")
    await m.click('#go')
    await m.wait_for_timeout(1300)
    t1 = await m.evaluate("document.getElementById('ll').textContent")
    await m.wait_for_function("!kscope.learning && kscope.ruleHold", timeout=30000)
    await m.wait_for_timeout(600)
    t2 = await m.evaluate("document.getElementById('ll').textContent")
    await m.wait_for_function("!kscope.learning && !kscope.ruleHold", timeout=30000)
    await settled(m)
    nt = await m.evaluate("[document.getElementById('floorWrap').title, kscope.loff, !!document.getElementById('loffNote')]")
    import re as _re

    check(
        'the now card counts the warm-up down: "no stops yet: learning the noise · N s left", then "measuring the level · 1 s left"',
        bool(_re.search(r'no stops yet: learning the noise · [1-6] s left', t1)) and 'measuring the level · 1 s left' in t2,
        f'{t1} | {t2}',
    )
    check(
        'what the measuring found is in the hint of "noise" in the Threshold card (no line in the card)',
        nt[1] is not None and f'{nt[1]} dB more' in nt[0] and nt[2] is False,
        f'{nt}',
    )
    check('Warm-up shown for a range, hidden in Channels (their warm-up is by time)', wr0 is False and wr1 is True, f'{wr0} {wr1}')
    gone = await m.evaluate(
        "[!!document.getElementById('stat'), !!document.getElementById('lp'), !!document.getElementById('i-radio'), typeof KScopeProtocol !== 'undefined' &&"
        " !!KScopeProtocol.cmd.sqm]"
    )
    check('the unused pieces are gone (two ids, an icon, the old squelch-mode command)', gone[:3] == [False, False, False] and not gone[3], f'{gone}')
    ic = await m.evaluate("[...document.querySelectorAll('use')].map((u) => u.getAttribute('href')).filter((h) => !document.querySelector(h))")
    pz = await m.evaluate("document.querySelector('#go use').getAttribute('href')")
    check(
        'every icon on the page exists (the Pause button\'s too: icons are named in the script)',
        ic == [] and pz == '#i-pause',
        f'missing {ic}; Start / Pause shows {pz}',
    )
    await m.close()
