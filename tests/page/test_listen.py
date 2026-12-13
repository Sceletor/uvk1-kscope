"""The page with its demo radio: listen."""

from common import block, check, errs, linked, settled, URL, warmed


@block('listen')
async def skipped_frequency_and_a_channels_play(b):
    # Skipped kept in this browser and under the now card's buttons; the Threshold and Activity's filter kept; Activity's live row
    zc = await b.new_context(viewport=dict(width=1440, height=900))
    z = await zc.new_page()
    z.on('pageerror', lambda e: errs.append(str(e)))
    await z.goto(URL)
    await z.click('#demoBtn')
    await linked(z)
    await z.click('#bands button[data-r="430,440"]')
    await z.click('#act button[data-v="0"]')
    await z.click('#go')
    await z.wait_for_function("kscope.state.mode === 'listen'", timeout=60000)
    f1 = await z.evaluate('kscope.state.freq')
    await settled(z)
    lv = await z.evaluate("[...document.querySelectorAll('.acttab tr.live')].map((r) => r.innerText)")
    await z.wait_for_timeout(2100)
    lv2 = await z.evaluate("[...document.querySelectorAll('.acttab tr.live .len')].map((r) => r.textContent)")
    check(
        'Activity: what plays now is the top row, "Listening now", its length counting',
        len(lv) == 1
        and 'Listening now' in lv[0]
        and await z.evaluate("document.querySelector('.acttab tbody tr').classList.contains('live')")
        and lv2
        and lv2[0] != lv[0].split('\t')[4],
        f'{lv} {lv2}',
    )
    await z.click('#skip')
    await z.wait_for_function(f"kscope.state.mode === 'listen' && kscope.state.freq !== {f1}", timeout=60000)
    await settled(z)
    rows = await z.evaluate("[...document.querySelectorAll('.acttab tbody tr')].slice(0, 2).map((r) => [r.className, r.innerText])")
    check(
        '... another station: a new live row on top, the one before a row under it with its length',
        rows[0][0] == 'live' and rows[1][0] == '' and 'Listened' in rows[1][1] and ' s' in rows[1][1],
        f'{rows}',
    )
    dot0 = await z.evaluate("document.querySelector('.acttab tr.live .tag.now i')")
    await z.evaluate("window.__lv = document.querySelector('.acttab tr.live')")
    await z.evaluate(
        "kscope.log.unshift({ t: new Date(), last: new Date(), times: 1, kind: 'hit', freq: 43100000, peak: -100, length: 0, logged: true, name: '' })"
    )
    await z.click('#actF button[data-v=all]')
    await z.wait_for_timeout(1300)
    same = await z.evaluate(
        "window.__lv === document.querySelector('.acttab tr.live') && document.querySelector('.acttab tr.live .tag.now i').getAnimations().length === 1 &&"
        " document.querySelector('.acttab tr.live .tag.now i').getAnimations()[0].currentTime > 1000"
    )
    check('... the live row is not drawn again when rows come under it (Note it: one a sweep): its dot keeps beating', same)
    await z.evaluate(
        "kscope.log.unshift({ t: new Date(), last: new Date(), times: 1, kind: 'hit', freq: 14550000, peak: -90, length: 4335, logged: false, name: '' }, { t:"
        " new Date(), last: new Date(), times: 1, kind: 'hit', freq: 14550000, peak: -90, length: 75.4, logged: false, name: '' })"
    )
    await z.click('#actF button[data-v=listened]')
    await settled(z)
    tx = await z.inner_text('#log')
    check('Activity: lengths in s, min and h (1 min 15 s, 1 h 12 min)', '1 min 15 s' in tx and '1 h 12 min' in tx, tx[:200])
    chip = await z.evaluate(
        "(() => { const c = document.querySelector('#skipList .rchip'); return c && [!!c.closest('#listenCard'), getComputedStyle(c.querySelector('button >"
        " span')).textBoxTrim, !!c.querySelector('.rx svg')]; })()"
    )
    check(
        'Skipped: chips right under the now card\'s buttons; the words trimmed to capitals, a drawn x (on one line in any font)',
        chip == [True, 'trim-both', True],
        f'{chip}',
    )
    await z.click('#thrMode button[data-v=manual]')
    await z.fill('#thr', '-115')
    await z.dispatch_event('#thr', 'change')
    await z.click('#act button[data-v="1"]')
    await settled(z)
    await z.reload()
    await settled(z)
    kept = [
        await z.evaluate('kscope.skips'),
        await z.input_value('#thr'),
        await z.inner_text('#thrMode button.on'),
        await z.inner_text('#act button.on'),
        await z.inner_text('#actF button.on'),
        await z.is_visible('#skipBox'),
    ]
    check(
        'a reload keeps Skipped, the Manual threshold, When over it and Activity\'s filter',
        len(kept[0]) == 1 and kept[0][0] == f1 and kept[1:] == ['-115', 'Manual', 'Note it', 'Listened', True],
        f'{kept}',
    )
    await z.click('#demoBtn')
    await linked(z)
    await z.click('#act button[data-v="0"]')
    await z.click('#go')
    t0 = await z.evaluate('Date.now()')
    try:
        await z.wait_for_function(f'(kscope.demo.skip || []).includes({f1})', timeout=45000)
    except Exception:
        pass
    await settled(z)
    dsk = await z.evaluate('kscope.demo.skip || []')
    on1 = await z.evaluate(
        f"kscope.log.filter((e) => Math.abs(e.freq - {f1}) < 125 && e.t >= {t0}).length + document.querySelectorAll('.acttab tr.live').length * 0"
    )
    thr2 = [await z.inner_text('#thrMode button.on'), await z.input_value('#thr')]
    check(
        '... the demo radio (started again: its list empty) stopped on the skipped one: skipped at once, nothing in Activity, the radio keeps it',
        f1 in dsk and on1 == 0 and await z.evaluate('kscope.state.freq') != f1,
        f'{dsk} {on1}',
    )
    check('... the first Start after a reload kept the Manual threshold', thr2 == ['Manual', '-115'], f'{thr2}')
    await z.click('#skipClear')
    await settled(z)
    await z.reload()
    await settled(z)
    check('Skipped: Clear empties it, also after a reload', await z.evaluate('kscope.skips.length') == 0 and not await z.is_visible('#skipBox'))
    await z.click('#demoBtn')
    await linked(z)
    await z.evaluate("kscope.skips = [43100000]")
    await z.click('#bands button[data-r="88,108"]')
    await z.click('#act button[data-v="0"]')
    await z.click('#go')
    await warmed(z)
    early = [await z.evaluate('kscope.state.fm'), await z.is_visible('#skipBox')]
    await z.wait_for_timeout(4400)
    check('Skipped hidden already while broadcast FM is swept for the FM chip (before it plays)', not early[0] and not early[1], f'{early}')
    await z.click('#actF button[data-v=all]')
    await settled(z)
    lt = await z.evaluate(
        "(() => { const t = document.querySelector('.acttab tr.live .tag.now'); return t && [t.innerText,"
        " getComputedStyle(t.querySelector('i')).backgroundColor]; })()"
    )
    check(
        'the live tag says which receiver: "Listening now · FM receiver", with a red light',
        lt and lt[0].strip() == 'Listening now · FM receiver' and lt[1] == 'rgb(229, 56, 59)',
        f'{lt}',
    )
    fmv = [await z.evaluate('kscope.state.fm'), await z.is_visible('#skipBox')]
    await z.click('#fmStop')
    await settled(z)
    check('Skipped hidden while the FM chip plays, back when it stops', fmv[0] and not fmv[1] and await z.is_visible('#skipBox'), f'{fmv}')
    await z.evaluate("kscope.skips = []")
    await z.click('#bands button[data-r="430,440"]')
    await z.wait_for_timeout(2500)
    await z.click('#demoBtn')
    await settled(z)
    check(
        'Stop demo while it sweeps: the Connect your radio panel stays (no sweep starts again by itself under it)',
        await z.is_visible('#picEmpty') and 'Connect your radio' in await z.inner_text('#peTitle') and await z.evaluate('kscope.scan') is None,
    )
    tabs = await z.evaluate(
        "(() => { const h = document.querySelector('#scanCard h3').getBoundingClientRect(), m = document.getElementById('mode').getBoundingClientRect(), t ="
        " document.querySelector('#scanCard h3 .htitle').getBoundingClientRect(); return [Math.round(h.right - m.right), Math.round(m.left - t.right)]; })()"
    )
    check('Range / Channels / Frequency fill from Scan to the arrow', tabs[0] <= 32 and tabs[1] <= 14, f'gap to the right {tabs[0]}, after Scan {tabs[1]}')
    check('BANDS over the band buttons', 'BANDS' in (await z.inner_text('#rangeBox')).upper() and await z.is_visible('.bcap'))
    await z.click('#menuBtn')
    await z.click('#pinNow')
    await settled(z)
    await z.reload()
    await settled(z)
    un = [
        await z.evaluate("document.getElementById('side').classList.contains('unpin')"),
        await z.evaluate("getComputedStyle(document.getElementById('side')).overflowY"),
        await z.is_checked('#pinNow'),
    ]
    check('⚙ the now card not pinned: the whole right column scrolls, kept after a reload', un == [True, 'auto', False], f'{un}')
    ctr = await z.evaluate(
        "(() => { const c = (e) => { const r = e.getBoundingClientRect(); return r.left + r.width / 2; }, p = c(document.getElementById('pic')); return"
        " [Math.round(c(document.getElementById('sub')) - p), Math.round(c(document.querySelector('.wfnote .hint')) - p)]; })()"
    )
    check(
        'the range over the picture and the mouse hints under it in the middle of the card',
        abs(ctr[0]) <= 2 and abs(ctr[1]) <= 2,
        f'off the middle by {ctr} px',
    )
    check('no FM chip in the top bar', await z.locator('#chipFm').count() == 0)
    # Frequency: the spectrum around the typed one; Range's Center ± width still right afterwards
    await z.click('#demoBtn')
    await linked(z)
    await z.click('#mode button[data-mode=freq]')
    await z.fill('#lsF', '145.500')
    await z.press('#lsF', 'Enter')
    await z.wait_for_timeout(2500)
    fq = await z.evaluate(
        "[kscope.state.mode, kscope.state.freq, kscope.state.stay, kscope.scan.kind, kscope.scan.first, kscope.scan.first + (kscope.scan.count - 1) *"
        " kscope.scan.step, document.getElementById('specTitle').textContent, document.querySelectorAll('#wf.hidden, #swSplit.hidden').length]"
    )
    w = await z.evaluate("Math.round(parseFloat(document.getElementById('span').value) * 100000)")
    check(
        'Frequency: the spectrum around it with Range\'s ± Width, the radio on it and staying, the waterfall still there',
        fq[0] == 'listen'
        and fq[1] == 14550000
        and fq[2]
        and fq[3] == 'range'
        and abs(fq[4] - (14550000 - w)) <= 2500
        and abs(fq[5] - (14550000 + w)) <= 2500
        and fq[6] == 'Spectrum'
        and fq[7] == 0,
        f'{fq} w {w}',
    )
    await z.click('#tuneUp')
    await settled(z)
    check(
        '+ inside the picture: only the listening moves (no new sweep)',
        await z.evaluate('kscope.state.freq') == 14552500 and await z.evaluate('kscope.scan.first') == fq[4],
    )
    await z.click('#go')
    await warmed(z)
    await z.click('#mode button[data-mode=range]')
    await z.click('#rmode button[data-v=cs]')
    await settled(z)
    cs1 = [await z.input_value('#ctr'), await z.input_value('#span')]
    await z.fill('#ctr', '446.00625')
    await z.dispatch_event('#ctr', 'change')
    await z.fill('#span', '5')
    await z.dispatch_event('#span', 'change')
    await settled(z)
    if 'Start' in await z.inner_text('#go'):
        await z.click('#go')
    await settled(z)
    sc = await z.evaluate("[kscope.scan.first, kscope.scan.first + (kscope.scan.count - 1) * kscope.scan.step, kscope.scan.center]")
    check(
        'then Range, Center ± width: shows the frequency it was on, and 446.00625 ± 5 sweeps 441.00625 - 451.00625',
        cs1[0].startswith('145.5') and abs(sc[0] - 44100625) <= 2500 and abs(sc[1] - 45100625) <= 2500 and sc[2] == 44600625,
        f'{cs1} {sc}',
    )
    await z.click('#rmode button[data-v=ft]')
    await settled(z)
    check(
        '... and back to From - To: the same range in the boxes',
        abs(float(await z.input_value('#from')) - 441.00625) < 0.003 and abs(float(await z.input_value('#to')) - 451.00625) < 0.003,
        f"{await z.input_value('#from')} {await z.input_value('#to')}",
    )
    tx = await z.evaluate("[...document.querySelectorAll('#log tr .tag')].map((t) => t.textContent)")
    check(
        'the history says on which receiver: Listened on Main / FM receiver, Noted',
        all(t in ('Listened on Main receiver', 'Listened on FM receiver', 'Noted') for t in tx) and tx,
        f'{tx[:4]}',
    )
    al = await z.evaluate("""
        [...document.querySelectorAll('.qm')]
          .filter((q) => q.offsetParent && !q.closest('.rcap, .subh, .skhead'))
          .map((q) => {
            const r = q.getBoundingClientRect(),
              t = document.createRange();
            t.selectNodeContents(q.parentElement.firstChild);
            const w = t.getBoundingClientRect();
            return Math.abs((r.top + r.bottom) / 2 - (w.top + w.bottom) / 2);
          })
        """)
    check('every ? on the middle of its words (Threshold was low)', al and max(al) <= 1, f'{al}')
    await z.click('#demoBtn') if not await z.evaluate('!!kscope.demo') else None
    await linked(z)
    await z.click('#mode button[data-mode=range]')
    await z.click('#bands button[data-r="430,440"]')
    await z.click('#act button[data-v="2"]')
    if 'Start' in await z.inner_text('#go'):
        await z.click('#go')
    await settled(z)
    geo = (
        "(() => { const b = document.getElementById('lsTitle').getBoundingClientRect(), f = document.getElementById('lf').getBoundingClientRect(), m ="
        " document.querySelector('.nc-main').getBoundingClientRect(); return [Math.round(m.height), Math.round(Math.abs((b.top + b.bottom) / 2 - (f.top +"
        " f.bottom) / 2)), b.left > f.right, b.bottom <= f.top + 1, document.getElementById('lsTitle').textContent]; })()"
    )
    g1 = await z.evaluate(geo)
    await z.reload()
    await settled(z)
    g2 = [
        await z.evaluate("document.getElementById('lsTitle').textContent"),
        await z.evaluate("getComputedStyle(document.getElementById('lsTitle')).display"),
        await z.locator('#compactNow').count(),
        await z.evaluate(geo),
    ]
    check(
        'the now card is always the compact one (no setting): the status right of the frequency, centred on its line, 93 px in every state (with the scale\'s'
        ' row); Not running on the right when idle',
        g1[0] == 93 and g2[3][0] == 93 and g1[2] and g1[1] <= 2 and g2[0] == 'Not running' and g2[1] != 'none' and g2[2] == 0 and g2[3][2],
        f'{g1} {g2}',
    )
    order = await z.evaluate("[...document.querySelectorAll('#menu .mrow input')].map((i) => i.id)")
    check(
        '⚙ Start on connect first (no Compact setting); the sound\'s two last, in their own section',
        order == ['autoStart', 'pinNow', 'wfAuto', 'smoothAnim', 'aClean', 'aFmPause'],
        f'{order}',
    )
    # a channel's ▶ (always there, outlined): the spectrum around it, the warm-up's whole sweeps with the green line only, then it listens
    await z.click('#demoBtn') if not await z.evaluate('!!kscope.demo') else None
    await linked(z)
    await z.select_option('#warm', '3')
    await z.click('#mode button[data-mode=channels]')
    await settled(z)
    pl = await z.evaluate(
        "(() => { const b = document.querySelector('#chl label .play'), c = getComputedStyle(b); return [c.opacity, c.borderTopWidth, Number(b.dataset.f)];"
        " })()"
    )
    await z.evaluate("window.__lg = []; window.__it = setInterval(() => window.__lg.push([kscope.sweeps, kscope.state.mode, !!kscope.pendingListen]), 40)")
    await z.click('#chl label .play')
    await settled(z)
    wt = [await z.evaluate('!!kscope.pendingListen'), await z.inner_text('#ll'), await z.evaluate("kscope.state.mode")]
    await z.wait_for_function("kscope.state.mode === 'listen'", timeout=20000)
    await settled(z)
    lg = await z.evaluate('clearInterval(window.__it) || window.__lg')
    first = next((x for x in lg if x[1] == 'listen'), None) or [-1]
    mid = await z.evaluate("kscope.scan.first + (kscope.scan.count - 1) * kscope.scan.step / 2")
    check(
        'channel ▶ outlined and always visible; it centres on the channel, waits for the warm-up\'s 3 sweeps (the card says so), then listens there',
        pl[0] == '1'
        and pl[1] == '1px'
        and wt[0]
        and 'after the warm-up' in wt[1]
        and wt[2] != 'listen'
        and first[0] >= 3
        and await z.evaluate('kscope.state.freq') == pl[2]
        and abs(mid - pl[2]) <= 2500,
        f'{pl} {wt} first listen {first}',
    )
    await z.click('#demoBtn')
    await settled(z)
    await z.click('#demoBtn')
    await linked(z)  # the demo afresh
    await z.click('#mode button[data-mode=range]')
    await z.click('#srcSeg button[data-v=chip]') if await z.is_visible('#srcSeg') else None
    await z.evaluate("document.querySelector('#fmSnd button[data-v=chip]').click()")
    await z.click('#bands button[data-r="88,108"]')
    await z.click('#act button[data-v="0"]')
    await z.click('#go')
    await z.wait_for_function("!!kscope.state.fm", timeout=30000)
    await settled(z)
    fs = [
        await z.is_visible('#fmStations'),
        await z.evaluate("!!document.getElementById('fmStations').closest('#listenCard')"),
        await z.evaluate("document.getElementById('fmBtns').compareDocumentPosition(document.getElementById('fmStations')) & 4"),
    ]
    await z.click('#srcSeg button[data-v=main]')
    await settled(z)
    fs2 = await z.is_visible('#fmStations')
    cq = await z.evaluate("""
        [...document.querySelectorAll('.rcap .qm, .skhead .qm, .subh .qm')]
          .filter((q) => q.offsetParent)
          .map((q) => {
            const t = q.parentElement.querySelector('.qt');
            return t && getComputedStyle(t).textBoxTrim;
          })
        """)
    gp = await z.evaluate("getComputedStyle(document.getElementById('fmList')).paddingRight")
    check(
        'the ? by FM STATIONS and every caption on the middle of its capitals (the words trimmed to them, any font); the stations\' scrollbar 6 px off them',
        cq and all(x == 'trim-both' for x in cq) and gp == '6px',
        f'{cq} {gp}',
    )
    check(
        'FM STATIONS in the now card under Prev / Stop / Next while the FM receiver plays; not with Main',
        fs[0] and fs[1] and fs[2] and not fs2,
        f'{fs} main {fs2}',
    )
    fmq = await z.evaluate("(() => { const s = document.querySelector('.skhead > span'); return [...s.childNodes].map((n) => n.id || n.className || 't'); })()")
    check(
        'FM STATIONS (n) then its ?; every ? drawn (no font glyph)',
        fmq[-1] == 'qm'
        and 'fmN' in fmq
        and await z.evaluate("[...document.querySelectorAll('.qm')].every((q) => q.querySelector('svg') && !q.textContent.trim())"),
        f'{fmq}',
    )
    await z.hover('#stopCard h3 .qm')
    await settled(z)
    check(
        'a ? by Threshold, Margin, Sweep, On a signal… shows its tip above everything',
        await z.is_visible('#qtip') and 'How strong' in await z.inner_text('#qtip') and await z.locator('.qm').count() >= 12,
        f"{await z.locator('.qm').count()} ?",
    )
    lv = await z.evaluate("(() => { const t = document.querySelector('.acttab tr.live .tag.now'); return t && t.innerText; })()")
    words = await z.evaluate("document.body.innerText.includes('FM chip')")
    check('no "FM chip" anywhere on the page (FM / FM receiver)', not words)
    await z.click('#menuBtn')
    await z.hover('#pinNow ~ .qm')
    await settled(z)
    tip = await z.inner_text('#qtip') if await z.is_visible('#qtip') else ''
    check(
        '⚙ short names, a ? that says what each does on hover',
        'Top card always visible' in await z.inner_text('#menu') and 'whole right column' in tip,
        tip[:60],
    )
    # ticked, an amber line round the top card says it is the one that stays; unticked, none - and the card does not move by a pixel
    RING = "[document.getElementById('pinNow').checked, getComputedStyle(document.getElementById('listenCard')).boxShadow]"
    ring_a = await z.evaluate(RING)
    await z.click('#pinNow')
    await settled(z)
    ring_b = await z.evaluate(RING)
    await z.click('#pinNow')
    await settled(z)
    on, off = (ring_a, ring_b) if ring_a[0] else (ring_b, ring_a)
    check(
        '⚙ Top card always visible: an amber line (1 px, #f0a0309e, a shadow so nothing moves) round the top card while it is ticked, none when not',
        on[0] and not off[0] and 'rgba(240, 160, 48, 0.62) 0px 0px 0px 1px' in on[1] and '240, 160, 48' not in off[1],
        f'{on} {off}',
    )
    mn = await z.evaluate(
        "(() => { const m = getComputedStyle(document.getElementById('menu')), r = document.getElementById('menu').getBoundingClientRect(), t ="
        " document.querySelector('.top').getBoundingClientRect(); return [m.borderTopLeftRadius, m.borderTopRightRadius, m.backgroundColor ==="
        " getComputedStyle(document.querySelector('.top')).backgroundColor, Math.round(r.top - t.bottom), Math.round(innerWidth - r.right)]; })()"
    )
    check('⚙ hangs from the top bar: square on top, the bar\'s colour, right under it, flush right', mn == ['0px', '0px', True, 0, 0], f'{mn}')
    await z.click('#menuBtn')
    await zc.close()
