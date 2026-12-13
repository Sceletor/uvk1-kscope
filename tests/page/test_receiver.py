"""The page with its demo radio: receiver."""

from common import block, check, linked, settled, URL


@block('receiver')
async def filter_auto_and_noisy_channels(b):
    # Filter Auto (as F4HWN: a range step of 15 kHz or more its spectrum's wide filter, channels 25k, else the VFO's); Ignore channels noisy from the
    # start (no cap, over the loudest of its noise + 4 dB)
    m = await (await b.new_context(viewport=dict(width=1440, height=900))).new_page()
    await m.goto(URL)
    await m.click('#demoBtn')
    await linked(m)
    af = await m.evaluate("""
        (() => {
          const T = kscope.test,
            out = [document.querySelector('#rxf button.on').dataset.v];
          kscope.scan = { kind: 'range', step: 10000, count: 10, first: 43000000 };
          out.push(T.autoFilter()[0]);
          kscope.scan.step = 1250;
          out.push(T.autoFilter()[0]);
          kscope.scan = { kind: 'list', count: 3, freqs: [1, 2, 3] };
          out.push(T.autoFilter()[0]);
          return out;
        })()
        """)
    check(
        'Filter Auto by default; a 100 kHz step the spectrum\'s wide filter (5), 12.5 kHz the VFO\'s, channels the VFO\'s (not 25k)',
        af == ['a', 5, 0, 0],
        f'{af}',
    )
    await m.click('#mode button[data-mode=channels]')
    await settled(m)
    vis = await m.evaluate("[!document.getElementById('chThr').classList.contains('hidden'), document.getElementById('loudCh').checked]")
    ld = await m.evaluate("""
        (() => {
          const T = kscope.test,
            run = (loud) => {
              document.getElementById('auto').checked = true;
              document.getElementById('showCthr').checked = true;
              document.getElementById('loudCh').checked = loud;
              kscope.scan = { kind: 'list', count: 3, freqs: [14550000, 43350000, 44600625] };
              kscope.base = [null, null, null];
              kscope.npk = [null, null, null];
              kscope.cthr = [0, 0, 0];
              kscope.sweeps = 0;
              kscope.floor = -120;
              kscope.learning = true;
              for (let s = 0; s < 6; s++) {
                kscope.cur = [-92 + (s % 2) * 6, -121, -120];
                if (s === 3) kscope.learning = false;
                T.learnChannels();
              }
              return kscope.cthr.slice();
            };
          return [run(false), run(true)];
        })()
        """)
    check(
        'Ignore channels noisy from the start: a channel noisy at -92..-86 gets its threshold over -86 (off: capped near -98, it would stop); the quiet ones as'
        ' before; the option shown with channels',
        vis == [True, False] and ld[0][0] - 160 < -86 and ld[1][0] - 160 >= -86 + 3 and ld[1][1] == ld[0][1],
        f'{vis} {ld}',
    )
    await m.evaluate("document.getElementById('loudCh').checked = false; document.getElementById('showCthr').checked = false;")
    await m.click('#loudCh')
    await settled(m)
    tk = await m.evaluate("[document.getElementById('showCthr').checked, JSON.parse(localStorage.getItem('kscope-settings-v1')).loudCh]")
    check('ticking it ticks Each channel its own threshold too, and it is saved', tk == [True, True], f'{tk}')
    await m.close()
