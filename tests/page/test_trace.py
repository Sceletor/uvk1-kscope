"""The page with its demo radio: trace."""

from common import block, check, linked, settled, URL


@block('trace')
async def live_average_f4hwn(b):
    # ⚙ Trace: Live (each sweep), Average (the noise steadier), F4HWN (up at once, down by half a sweep, neighbours smoothed); saved
    m = await (await b.new_context(viewport=dict(width=1440, height=900))).new_page()
    await m.goto(URL)
    await m.click('#demoBtn')
    await linked(m)
    tr0 = await m.evaluate("document.querySelector('#trace button.on').dataset.v")
    await m.evaluate("document.querySelector('#trace button[data-v=avg]').click()")
    await m.click('#mode button[data-mode=range]')
    await m.click('#bands button[data-r="430,440"]')
    await m.evaluate("document.getElementById('act').querySelector('button[data-v=\\'2\\']').click()")
    await m.click('#go')
    await m.wait_for_function("!kscope.learning && kscope.sweeps >= 8", timeout=90000)
    sd = await m.evaluate("""
        (() => {
          const n = kscope.scan.count,
            c = kscope.cur.slice(0, n),
            d = kscope.disp.slice(0, n),
            sd = (a) => {
              const v = a
                .filter((x) => x !== null && x !== undefined)
                .sort((p, q) => p - q)
                .slice(0, Math.floor(a.length * 0.8));
              const m = v.reduce((s, x) => s + x, 0) / v.length;
              return Math.sqrt(v.reduce((s, x) => s + (x - m) * (x - m), 0) / v.length);
            };
          return [sd(c), sd(d)];
        })()
        """)
    f = await m.evaluate("""
        (() => {
          const T = kscope.test,
            out = [],
            set = (v) => document.querySelector(`#trace button[data-v="${v}"]`).click();
          set('live');
          kscope.disp[5] = -120;
          T.feed(5, -100);
          out.push(kscope.disp[5]);
          set('avg');
          kscope.disp[5] = -120;
          T.feed(5, -60);
          out.push(Math.round(kscope.disp[5]));
          set('f4hwn');
          kscope.disp[5] = -120;
          T.feed(5, -60);
          out.push(kscope.disp[5]);
          T.feed(5, -120);
          out.push(kscope.disp[5]);
          T.feed(5, -120);
          out.push(kscope.disp[5]);
          out.push(T.target().length === kscope.scan.count);
          return out;
        })()
        """)
    await settled(m)
    await m.reload()
    await settled(m)
    tr1 = await m.evaluate("document.querySelector('#trace button.on').dataset.v")
    check(
        "⚙ Trace: Live by default, Average: the noise of the line steadier than a sweep's; Live = the reading; Average = 3/10 of a new one;"
        " F4HWN up at once, down by half a sweep, a point with its neighbours; kept after a reload",
        tr0 == 'live' and sd[1] < sd[0] * 0.75 and f == [-100, -102, -60, -90, -105, True] and tr1 == 'f4hwn',
        f'{tr0} {sd} {f} {tr1}',
    )
    await m.close()


@block('trace')
async def f4hwn_scale_columns_and_peaks(b):
    # Trace F4HWN (armel's spectrum.c): the scale from the weakest reading to 5 dB over the strongest, the bottom stretched, 128 columns each with its
    # neighbours, the line filled, the dotted peak line held ~1.5 s then falling 2/32 of the height a frame
    m = await (await b.new_context(viewport=dict(width=1440, height=900))).new_page()
    await m.goto(URL)
    await m.click('#demoBtn')
    await linked(m)
    await m.evaluate(
        "localStorage.setItem('kscope-settings-v1', JSON.stringify(Object.assign(JSON.parse(localStorage.getItem('kscope-settings-v1') || '{}'), { segs: {"
        " trace: 'radio' } })))"
    )
    await m.reload()
    await settled(m)
    mig = await m.evaluate("document.querySelector('#trace button.on').dataset.v")
    await m.click('#demoBtn')
    await linked(m)
    await m.click('#mode button[data-mode=range]')
    await m.click('#bands button[data-r="430,440"]')
    await m.evaluate("document.getElementById('act').querySelector('button[data-v=\\'2\\']').click()")
    await m.evaluate("document.querySelector('#pts button[data-v=\\'1024\\']').click()")
    await m.click('#go')
    await m.wait_for_function("!kscope.learning && kscope.sweeps >= 3", timeout=90000)
    await settled(m)
    rd = await m.evaluate("""
        (() => {
          kscope.test.f4Y();
          const r = kscope.cur.slice(0, kscope.scan.count).filter((v) => v !== null && v !== undefined),
            lo = Math.min(...r);
          return [
            kscope.scan.count > 128,
            kscope.slot.filter((v) => v !== null && v !== undefined).length === 128,
            kscope.ylo === lo,
            kscope.yhi === Math.min(10, Math.max(Math.max(...r) + 5, lo + 10)),
            kscope.f4col.length === 128,
            kscope.pkq.filter((v) => v !== null && v !== undefined).length === 128
          ];
        })()
        """)
    pk = await m.evaluate("""
        (() => {
          const T = kscope.test,
            hi = new Array(128).fill(kscope.yhi),
            lo = new Array(128).fill(kscope.ylo);
          kscope.pkq = [];
          kscope.pkAge = [];
          kscope.pkT = 0;
          T.f4peak(hi);
          const a = kscope.pkq[5];
          kscope.pkT = performance.now() - 1000;
          T.f4peak(lo);
          const b = kscope.pkq[5];
          kscope.pkT = performance.now() - 1000;
          T.f4peak(lo);
          const c = kscope.pkq[5];
          return [a === 1, b === 1, Math.abs(c - (1 - ((1000 / 100) * 2) / 32)) < 0.01];
        })()
        """)
    inv = await m.evaluate(
        "(() => { const T = kscope.test, lo = kscope.ylo, hi = kscope.yhi, out = []; for (const f of [.1, .3, .5, .8]) { const d = lo + f * (hi - lo);"
        " out.push(Math.abs(T.dbAtY(T.Y(d)) - d) < .01); } const q = (T.Y(lo) - T.Y(lo + (hi - lo) * .25)) / (T.Y(lo) - T.Y(hi)); return [out.every(Boolean), q"
        " > .3, T.Y(lo - 20) === T.Y(lo), T.Y(hi + 20) === T.Y(hi)]; })()"
    )
    check(
        'Trace F4HWN: a saved Radio is F4HWN; over 128 points 128 slots; the scale only from the readings (min .. max + 5); 128 columns; a dotted peak a'
        ' column',
        mig == 'f4hwn' and rd == [True] * 6,
        f'{mig} {rd}',
    )
    check('Trace F4HWN: the peak line held 1.5 s, then down 2/32 of the height each 0.1 s', pk == [True, True, True], f'{pk}')
    check(
        'Trace F4HWN: the bottom stretched; outside the scale drawn on its edge (the threshold too); a point back to its dBm exactly',
        inv == [True] * 4,
        f'{inv}',
    )
    await m.close()
