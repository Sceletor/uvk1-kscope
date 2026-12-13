"""Waiting for the page, not for the clock: what the two browser tests share."""

# Before the page's scripts: its one-shot timers of up to 1.5 s are counted while they wait (a restart half a second after a control changed, the
# settings written a moment later, a paced send). The page is not changed; the demo radio ticks on an interval, which is not counted.
TRACK = """
(() => {
  const pending = new Set(), st = window.setTimeout, ct = window.clearTimeout;
  window.setTimeout = (fn, ms, ...a) => {
    if (typeof fn !== 'function' || ms > 1500) return st(fn, ms, ...a);
    const id = st(() => {
      pending.delete(id);
      fn(...a);
    }, ms);
    pending.add(id);
    return id;
  };
  window.clearTimeout = (id) => {
    pending.delete(id);
    ct(id);
  };
  // true once nothing of the page's waits, three frames in a row (at most 5 s)
  window.__settled = () =>
    new Promise((done) => {
      const t0 = performance.now();
      let quiet = 0;
      const frame = () => {
        quiet = pending.size ? 0 : quiet + 1;
        if (quiet >= 3 || performance.now() - t0 > 5000) done(quiet >= 3);
        else requestAnimationFrame(frame);
      };
      requestAnimationFrame(frame);
    });
})()
"""

# The checks were written with the first defaults (up to 0.7.4); 0.8.0 changed nine of them. A page that opens with nothing saved gets the old nine
# back here, so each check starts from what it expects. The block first_load_as_it_is opens the page without this and looks at the real ones.
BASE = """
document.addEventListener('DOMContentLoaded', () => {
  const $ = (id) => document.getElementById(id);
  if (localStorage.getItem('kscope-settings-v1') || !$('showCthr')) return;
  const seg = (id, v) => $(id).querySelectorAll('button').forEach((b) => b.classList.toggle('on', b.dataset.v === v));
  $('showCthr').checked = false;
  $('loudCh').checked = false;
  $('autoStart').checked = false;
  $('holdR').value = 4;
  $('holdV').textContent = '3 s';
  seg('marginS', '10');
  seg('speedC', '5');
  seg('speed', '1');
  seg('aRate', '1');
  seg('aPath', '0');
});
"""


async def settled(page):
    """The page has done what the last action set going: none of its short timers waits, three frames in a row."""
    await page.evaluate('window.__settled()')


async def warmed(page):
    """A scan is on and its warm-up is over: the noise is learned, the thresholds are sent, it may stop."""
    await page.wait_for_function('kscope.scan && !kscope.learning && !kscope.ruleHold', timeout=30000)
    await settled(page)


async def linked(page):
    """The radio (the demo) answers and its channels have all come."""
    await page.wait_for_function('(kscope.demo || kscope.port) && kscope.info && kscope.listed', timeout=15000)
    await settled(page)
