// KScope page, part 11 of 11: the start: the settings come back, the first drawing, what the tests reach.
// The parts are plain scripts that share the page's top-level names (no build step); index.html loads them in
// this order: core, link, frames, scan, draw, mouse, controls, audio, panes, store, start.
document.addEventListener('change', save);
document.addEventListener('click', (e) => {
  if (e.target.closest('.seg, .acts, .bands, #lists')) save();
});
try {
  restore();
} catch (e) {
  console.error(e);
} /* settings that cannot be read (a file brought in by hand): the page still starts */
renderSetups();
if ('ResizeObserver' in window) new ResizeObserver(() => size()).observe($('pic'));
if ('ResizeObserver' in window) new ResizeObserver(fitStep).observe($('step'));
if (document.fonts) document.fonts.ready.then(fitStep);
else window.addEventListener('resize', size);
setConn(false, 'not connected'); /* the top bar as it is meant from the start (a phone: Demo, no status pill) */
size();
// A canvas does not wait for the page's font: what it wrote before the font came is in a fallback. Both files asked for, then drawn again.
if (document.fonts && document.fonts.load)
  Promise.all([document.fonts.load(`11px ${FONT}`), document.fonts.load(`600 11px ${FONT}`)])
    .then(() => {
      size();
      if (S.av && S.av.on) avDraw();
    })
    .catch(() => {});
if (S.stepKept) stepInfo();
else stepFromPoints();
setThrMode();
showListen();
carryRow();
markBand();
window.kscope = S; // for tests
S.test = {
  oldApp,
  newApp,
  linked,
  verAtLeast,
  appUp,
  hover,
  hoverEnd,
  hoverTip,
  pageError,
  calibrate,
  onState,
  learnChannels,
  autoFilter,
  addRow,
  drawSpec,
  drawWf,
  wfCols,
  X,
  Y,
  dbAtY,
  feed,
  target,
  f4Y,
  f4peak,
  wfOff: () => wfOff
}; // for tests
// 0.8.0: the page can be installed and opens with no internet: sw.js keeps its files in the browser. Only where a page may have a service
// worker (https, or this computer's own address); the page as one file from the disk has none, and needs none.
if ('serviceWorker' in navigator && (location.protocol === 'https:' || ['localhost', '127.0.0.1'].includes(location.hostname)))
  navigator.serviceWorker.register('sw.js').catch(() => {}); /* no sw.js beside the page (the one-file page on a server): it works as before */
