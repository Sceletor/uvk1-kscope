"""The page with its demo radio: waterfall."""

from common import block, check, linked, settled, URL


@block('waterfall')
async def more_points_than_pixels(b):
    # the waterfall a pixel a column when the points are more (their strongest: a narrow signal stays); a steady noise floor; a rise drawn at once, a
    # fall gliding
    m = await (await b.new_context(viewport=dict(width=390, height=900))).new_page()
    await m.goto(URL)
    await m.click('#demoBtn')
    await linked(m)
    await m.evaluate("document.querySelector('#mode button[data-mode=range]').click()")
    await m.evaluate("document.querySelector('#pts button[data-v=\\'1024\\']').click()")
    await m.evaluate("document.querySelector('#bands button[data-r=\\'430,440\\']').click()")
    await m.evaluate("document.getElementById('act').querySelector('button[data-v=\\'2\\']').click()")
    await m.evaluate("document.getElementById('go').click()")
    await m.wait_for_function("!kscope.learning && kscope.sweeps >= 3", timeout=60000)
    fl = []
    for i in range(8):
        fl.append(
            await m.evaluate(
                "[kscope.floor, (() => { const lv = kscope.cur.slice(0, kscope.scan.count).filter((v) => v !== null && v !== undefined).sort((a, b) => a - b);"
                " return lv[Math.floor(lv.length / 4)]; })()]"
            )
        )
        await settled(m)
    await m.evaluate("document.getElementById('go').click()")
    await settled(m)  # paused
    bn = await m.evaluate("""
        (() => {
          const n = kscope.scan.count,
            c = kscope.test.wfCols();
          for (let k = 0; k < n; k++) kscope.cur[k] = -124;
          kscope.cur[777] = -60;
          kscope.test.addRow(false);
          const o = kscope.test.wfOff(),
            d = o.getContext('2d').getImageData(0, 0, o.width, 1).data;
          let hot = 0;
          for (let x = 0; x < o.width; x++) if (d[x * 4] > 200) hot++;
          return [n, c, o.width, hot];
        })()
        """)
    check(
        'more points than pixels (1024 asked, a 390 px window): the waterfall a pixel a column, and a one-point signal still shows (its column the strongest of'
        ' its points)',
        bn[0] > bn[1] and bn[2] == bn[1] and bn[3] >= 1,
        f'{bn}',
    )
    steady = len(set(f[0] for f in fl)) <= 2 and max(f[0] for f in fl) - min(f[0] for f in fl) <= 2
    check('the noise floor steady from sweep to sweep (followed slowly, whole dB past 1.5 dB)', steady, f'{fl}')
    ga = await m.evaluate("""
        (async () => {
          const raf = () => new Promise((r) => requestAnimationFrame(() => r()));
          kscope.test.drawSpec();
          for (let i = 0; i < 40; i++) await raf();
          kscope.disp[100] = kscope.view[100] + 30;
          kscope.disp[200] = kscope.view[200] - 30;
          kscope.test.drawSpec();
          await raf();
          await raf();
          const up = kscope.view[100] === kscope.disp[100],
            mid = kscope.view[200] > kscope.disp[200];
          for (let i = 0; i < 60; i++) await raf();
          return [up, mid, kscope.view[200] === kscope.disp[200]];
        })()
        """)
    check('Smooth animation: a rise drawn at once, a fall gliding down to the reading', ga == [True, True, True], f'{ga}')
    await m.close()


@block('waterfall')
async def columns_under_the_points(b):
    # the waterfall's columns under the spectrum's points at any number of points (16 points: 40 px apart at the edges before)
    for w, pts, band in ((1440, '16', '144,146'), (390, '32', '430,440'), (390, '1024', '430,440')):
        m = await (await b.new_context(viewport=dict(width=w, height=900))).new_page()
        await m.goto(URL)
        await m.click('#demoBtn')
        await linked(m)
        await m.evaluate("document.querySelector('#mode button[data-mode=range]').click()")
        await m.evaluate("document.querySelector('#pts button[data-v=\\'%s\\']').click()" % pts)
        await m.evaluate("document.querySelector('#bands button[data-r=\\'%s\\']').click()" % band)
        await m.evaluate("document.getElementById('act').querySelector('button[data-v=\\'2\\']').click()")
        await m.evaluate("document.getElementById('go').click()")
        await m.wait_for_function("kscope.scan && !kscope.learning && !kscope.ruleHold", timeout=30000)
        await settled(m)
        await m.evaluate("document.getElementById('go').click()")
        await settled(m)  # paused after the warm-up and its silent measuring
        al = await m.evaluate("""
            (async () => {
              const n = kscope.scan.count,
                wf = document.getElementById('wf'),
                out = [];
              for (const k of [1, Math.floor(n / 3), n - 2]) {
                for (let i = 0; i < n; i++) kscope.cur[i] = -124;
                kscope.cur[k] = -60;
                for (let j = 0; j < 4; j++) kscope.test.addRow(false);
                await new Promise((r) => setTimeout(r, 300));
                kscope.test.drawWf();
                const d = wf.getContext('2d').getImageData(0, 0, wf.width, 1).data,
                  xs = [];
                for (let x = 0; x < wf.width; x++) if (d[x * 4] > 200 && d[x * 4 + 1] < 120) xs.push(x);
                out.push(xs.length ? Math.round((xs[0] + xs[xs.length - 1]) / 2 - kscope.test.X(k)) : null);
              }
              return out;
            })()
            """)
        check(
            f'{w} px, {pts} points: a one-point signal on the waterfall right under its point on the spectrum (left, middle, right)',
            all(a is not None and abs(a) <= 2 for a in al),
            f'{al}',
        )
        await m.close()
