"""The page with its demo radio: settings."""

from common import block, check, linked, settled, URL


@block('settings')
async def marked_contrast_set_ups_and_the_file(b):
    # the Marked group, the waterfall's contrast, set-ups with a name, the settings file, two fixes
    cx6 = await b.new_context(viewport=dict(width=1440, height=1000), accept_downloads=True)
    m = await cx6.new_page()
    e60 = []
    m.on('pageerror', lambda e: e60.append(str(e)))
    await m.goto(URL)
    await m.click('#demoBtn')
    await linked(m)  # the controls take clicks only with a radio
    await m.click('#mode button[data-mode=range]')
    await m.click('#pts button[data-v="128"]')
    await m.click('#bands button[data-r="88,108"]')
    await settled(m)
    await m.reload()
    await settled(m)
    fm1 = await m.evaluate("[document.querySelector('#step button.on').dataset.v, document.querySelector('#bands button.on').textContent]")
    await m.evaluate(
        "(() => { const k = 'kscope-settings-v1', v = JSON.parse(localStorage.getItem(k)); v.step = '25000'; delete v.fmStepSet; localStorage.setItem(k,"
        " JSON.stringify(v)); })()"
    )
    await m.reload()
    await settled(m)
    fm2 = await m.evaluate("document.querySelector('#step button.on').dataset.v")
    await m.click('#demoBtn')
    await linked(m)
    await m.click('#bands button[data-r="430,440"]')
    await m.click('#step button[data-v="1250"]')
    await settled(m)
    await m.reload()
    await settled(m)
    st3 = await m.evaluate("document.querySelector('#step button.on').dataset.v")
    check(
        'the step is kept over a reload: FM bc stays at 100 kHz (it came back at 250k), an FM bc kept at 250k from before goes to 100k once, a step chosen by'
        ' hand stays',
        fm1 == ['10000', 'FM bc'] and fm2 == '10000' and st3 == '1250',
        f'{fm1} {fm2} {st3}',
    )
    await m.click('#menuBtn')
    await settled(m)
    qm = await m.evaluate(
        "[...document.querySelectorAll('#menu .qm')].map((q) => { const a = q.getBoundingClientRect(), s = q.querySelector('svg').getBoundingClientRect();"
        " return [s.top - a.top, a.bottom - s.bottom, s.width]; })"
    )
    check(
        'the ? in the menu: its mark a whole number of pixels from the ring, the same over and under (it sat half a pixel low)',
        len(qm) >= 5 and all(q[0] == q[1] and q[0] == int(q[0]) and q[2] == 12 for q in qm),
        f'{qm[:2]}',
    )
    await m.keyboard.press('Escape')
    await m.click('#demoBtn')
    await linked(m)
    await m.click('#mode button[data-mode=channels]')
    await settled(m)
    g0 = await m.evaluate("[...document.querySelectorAll('#lists button')].map((b) => b.dataset.l).slice(0, 4)")
    await m.click('.chl label:nth-of-type(3) .flag')
    await m.click('.chl label:nth-of-type(8) .flag')
    await settled(m)
    g1 = await m.evaluate("[...document.querySelectorAll('#lists button')].map((b) => b.dataset.l).slice(0, 4)")
    await m.click('#lists button[data-l="marked"]')
    await settled(m)
    g2 = await m.evaluate(
        "[document.querySelectorAll('.chl label').length, document.querySelectorAll('.chl label .flag.on').length,"
        " document.getElementById('selCount').innerText, document.getElementById('selOnly').classList.contains('hidden')]"
    )
    await m.click('#selOnly')
    await settled(m)
    g3 = await m.evaluate("[kscope.sel.size, [...kscope.sel].every((i) => kscope.marks.has(i))]")
    await m.click('.chl label:nth-of-type(1) .flag')
    await m.click('.chl label:nth-of-type(1) .flag')
    await settled(m)
    g4 = await m.evaluate(
        "[kscope.marks.size, kscope.list, !!document.querySelector('#lists button[data-l=\"marked\"]'), document.querySelectorAll('.chl label').length]"
    )
    check(
        'a group "Marked" after UHF once a channel has a star: only the marked ones in it, "Only these" selects just them; with the last star gone the group'
        ' goes and the list is All again',
        g0 == ['all', 'vhf', 'uhf', '1']
        and g1 == ['all', 'vhf', 'uhf', 'marked']
        and g2 == [2, 2, '2 of 2 here · 12 selected in all', False]
        and g3 == [2, True]
        and g4 == [0, 'all', False, 12],
        f'{g0} {g1} {g2} {g3} {g4}',
    )
    await m.click('#selAll')
    await m.click('#lists button[data-l="uhf"]')
    await m.click('#selOnly')
    await m.click('#speedC button[data-v="1"]')
    await m.click('#suAdd')
    await m.fill('#suIn', 'UHF <b>')
    await m.keyboard.press('Enter')
    await m.click('#mode button[data-mode=range]')
    await m.click('#bands button[data-r="118,137"]')
    await m.click('#step button[data-v="2500"]')
    await m.click('#act button[data-v="1"]')
    await m.click('#suAdd')
    await m.fill('#suIn', 'Air')
    await m.click('#suOk')
    await m.click('#bands button[data-r="430,440"]')
    await m.click('#act button[data-v="2"]')
    await m.click('#suAdd')
    await m.fill('#suIn', 'air')
    await m.click('#suOk')
    await settled(m)
    su = await m.evaluate(
        "[kscope.setups.map((x) => [x.name, x.words]), document.querySelectorAll('#suList .rchip').length, document.querySelector('#suList .rchip button"
        " span').innerHTML.includes('&lt;b&gt;'), document.getElementById('suName').classList.contains('hidden')]"
    )
    check(
        'set-ups with a name: kept as chips with what they are; the same name (in any case) takes the old one\'s place; a name is written as text',
        su == [[['UHF <b>', 'channels'], ['air', '430 - 440']], 2, True, True],
        f'{su}',
    )
    await m.click('#suList [data-su="0"]')
    await settled(m)
    a1 = await m.evaluate("[kscope.mode, kscope.list, kscope.sel.size, document.querySelector('#speedC button.on').dataset.v, kscope.state.mode]")
    await m.click('#go')
    await m.wait_for_function("kscope.scan && kscope.scan.kind === 'list' && kscope.sweeps > 2", timeout=30000)
    await m.click('#suList [data-su="1"]')
    await settled(m)
    a2 = await m.evaluate(
        "[kscope.mode, kscope.scan.kind, document.getElementById('from').value, document.getElementById('to').value, document.querySelector('#act"
        " button.on').dataset.v, kscope.state.mode]"
    )
    check(
        'a click on a set-up brings it back (the kind of scan, the group, the channels chosen, Speed, On a signal); while scanning it starts at once',
        a1 == ['channels', 'uhf', 6, '1', 'idle'] and a2 == ['range', 'range', '430.000', '440.000', '2', 'range'],
        f'{a1} {a2}',
    )
    await m.wait_for_function("kscope.scan && kscope.scan.kind === 'range' && !kscope.learning && !kscope.ruleHold && kscope.wfRows > 6", timeout=60000)
    wf = (
        "(() => { const c = kscope.test.wfOff(), d = c.getContext('2d').getImageData(0, 0, c.width, 4).data; let s = 0; for (let i = 0; i < d.length; i += 4) s"
        " += d[i] + d[i + 1] + d[i + 2]; return Math.round(s / (d.length / 4)); })()"
    )
    w0 = await m.evaluate(wf)
    await m.evaluate(
        "(() => { const c = document.getElementById('wfCon'); c.value = 100; c.oninput(); c.dispatchEvent(new Event('change', { bubbles: true })); })()"
    )
    w1 = await m.evaluate(wf)
    await m.evaluate("(() => { const c = document.getElementById('wfCon'); c.value = 0; c.oninput(); })()")
    w2 = await m.evaluate(wf)
    cpos = await m.evaluate(
        "(() => { const a = document.querySelector('.wfc span').getBoundingClientRect(), c = document.getElementById('wfCon').getBoundingClientRect(); return"
        " [c.left > a.right, Math.abs((c.top + c.bottom) / 2 - (a.top + a.bottom) / 2) < 5, c.width]; })()"
    )
    await m.dblclick('#wfCon')
    await settled(m)
    w3 = await m.evaluate("[document.getElementById('wfCon').value, " + wf[:-2] + "()]")
    check(
        'Contrast under the waterfall: to the right the picture brighter (fewer dB over the colours), to the left darker; a double click puts it back',
        cpos[0] and cpos[1] and w1 > w0 + 8 and w2 < w0 - 3 and w3[0] == '50' and abs(w3[1] - w0) <= 6,
        f'{cpos} {w0} {w1} {w2} {w3}',
    )
    await m.click('#mode button[data-mode=channels]')
    await m.click('#lists button[data-l="all"]')
    await m.click('.chl label:nth-of-type(2) .flag')
    await settled(m)
    await m.click('#menuBtn')
    await m.click('#chOrder button[data-v="num"]')
    await settled(m)
    async with m.expect_download() as dl:
        await m.click('#setExp')
    fpath = await (await dl.value).path()
    import json as _j

    d = _j.load(open(fpath))
    check(
        '⚙ Export the settings: a file with the choices, the marked channels and the set-ups',
        d.get('kscope') == 'settings'
        and d.get('page') == await m.evaluate('PAGE')
        and len(d['saved']['setups']) == 2
        and len(d['saved']['marks']) == 1
        and d['saved']['segs']['chOrder'] == 'num',
        f"{list(d.keys())} {d['saved']['marks']}",
    )
    await m.close()
    m = await cx6.new_page()
    m.on('pageerror', lambda e: e60.append(str(e)))
    await m.goto(URL)
    await m.evaluate("localStorage.clear()")
    await m.reload()
    await settled(m)
    bad = '/tmp/kscope-bad.json'
    open(bad, 'w').write('{"hello": 1}')
    await m.click('#menuBtn')
    await m.set_input_files('#setFile', bad)
    await settled(m)
    tb = await m.evaluate("[document.getElementById('toast').textContent, document.getElementById('impAsk').classList.contains('hidden')]")
    d['saved']['segs']['nosuch'] = 'x'
    d['saved']['segs']['trace'] = '"]<img src=x onerror=alert(1)>'
    d['saved']['setups'].append({'name': '<i>x</i>', 'words': '<u>', 'p': {'segs': {'mode': '"]'}, 'sel': ['a', -1, 5]}})
    d['saved']['marks'].append('zz')
    good = '/tmp/kscope-good.json'
    open(good, 'w').write(_j.dumps(d))
    await m.set_input_files('#setFile', good)
    await settled(m)
    ask = await m.evaluate("[document.getElementById('impAsk').classList.contains('hidden'), document.getElementById('impText').textContent]")
    await m.click('#impYes')
    await settled(m)
    im = await m.evaluate(
        "[document.querySelector('#chOrder button.on').dataset.v, document.querySelector('#trace button.on').dataset.v, kscope.marks.size,"
        " kscope.setups.map((x) => x.name), kscope.setups[2].p.sel, document.querySelectorAll('#suList i, #suList img').length,"
        " document.querySelector('.mfoot').innerText]"
    )
    check(
        '⚙ Import settings: another file is refused in words; a settings file asks first, then the page loads again with the file\'s choices, marks and'
        ' set-ups; what the page does not know in the file is left out (the page still starts)',
        'not a KScope settings file' in tb[0]
        and tb[1]
        and ask[0] is False
        and '3 set-ups, 1 marked' in ask[1]
        and im[:3] == ['num', 'live', 1]
        and im[3] == ['UHF <b>', 'air', '<i>x</i>']
        and im[4] == [5]
        and im[5] == 0
        and im[6].startswith('KScope Page ')
        and e60 == [],
        f'{tb} {ask} {im} {e60[:2]}',
    )
    await m.click('#demoBtn')
    await linked(m)
    await m.click('#suList [data-su="0"]')
    await settled(m)
    a3 = await m.evaluate("[kscope.mode, kscope.list, kscope.sel.size]")
    await m.click('#suList [data-sx="2"]')
    await settled(m)
    await m.reload()
    await settled(m)
    a4 = await m.evaluate("kscope.setups.map((x) => x.name)")
    check(
        'a set-up from the file works on this radio\'s channels; the x takes one out; the set-ups are kept over a reload',
        a3 == ['channels', 'uhf', 6] and a4 == ['UHF <b>', 'air'] and e60 == [],
        f'{a3} {a4} {e60[:2]}',
    )
    await m.close()
    await cx6.close()
