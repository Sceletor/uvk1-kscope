// KScope page, part 4 of 11: starting a sweep: a range, a channel list; the rule sent to the radio.
// The parts are plain scripts that share the page's top-level names (no build step); index.html loads them in
// this order: core, link, frames, scan, draw, mouse, controls, audio, panes, store, start.
// ---- starting a sweep ----
function rangeInputs() {
  // from-to, or centre ± width: the two ends in 10 Hz
  if ($('rmode').querySelector('button.on').dataset.v === 'cs') {
    const c = MHz($('ctr').value),
      w = Math.round(Math.max(0.01, parseFloat(String($('span').value).replace(',', '.')) || 3.2) * 100000);
    return [c - w, c + w];
  }
  return [MHz($('from').value), MHz($('to').value)];
}
function stepFromPoints() {
  // Points sets the step from the width
  const [a, b] = rangeInputs(),
    n = Number(segVal('pts').v),
    want = (b - a) / Math.max(1, n - 1);
  /* 8.33k only by hand or with Air: elsewhere it is no raster */
  const opts = Array.from($('step').querySelectorAll('button'), (o) => Number(o.dataset.v)).filter((v) => v !== ST833),
    st = opts.find((v) => v >= want) || opts[opts.length - 1];
  setStep(st);
}
const stepV = () => Number(segVal('step').v) || 2500;
function setStep(v) {
  const b = $('step').querySelector(`button[data-v="${v}"]`);
  if (b) setSeg('step', b);
  stepInfo();
}
function stepInfo() {
  // what each step gives for this width; the one chosen in words
  const [a, b] = rangeInputs(),
    w = b - a,
    ok = a > 0 && w > 0;
  const b833 = $('step').querySelector(`button[data-v="${ST833}"]`);
  if (no833() && b833.classList.contains('on')) setSeg('step', $('step').querySelector('button[data-v="1250"]')); /* an older radio app sweeps 12.5k instead */
  for (const x of $('step').querySelectorAll('button')) {
    const n = nPts(w, Number(x.dataset.v));
    x.disabled = (ok && n > 9000 && !x.classList.contains('on')) || (x === b833 && no833());
    x.title =
      x === b833 && no833()
        ? `Needs Radio App 1.0.1 or newer on the radio (it has ${S.info.version})`
        : ok
          ? `${Math.min(n, 9000)} points across ${fmtW(w)}`
          : '';
  }
  const n = ok ? Math.min(9000, nPts(w, stepV())) : 0;
  $('stepInfo').textContent = ok ? `${n} points across ${fmtW(w)}${nPts(w, stepV()) > 9000 ? ' (cut at 9000)' : ''}` : 'Set the range first';
}
function fitStep() {
  // six in a row: where the rail is narrow (or the font wider than the page's own) the Step grid's words a size or two smaller
  const g = $('step');
  if (!g.offsetWidth) return;
  for (const z of ['', '12px', '11px', '10px']) {
    g.style.fontSize = z;
    if (![...g.children].some((x) => x.scrollWidth > x.clientWidth)) break;
  }
}
const fmtW = (w) => (w >= 100000 ? +(w / 100000).toFixed(3) + ' MHz' : +(w / 100).toFixed(2) + ' kHz');
function startRange() {
  S.pendingListen = null; /* a range of its own: no listening waits (centreOn sets it after) */
  let [a, b] = rangeInputs();
  S.freqPaused = 0;
  if (S.state.fm && (S.state.fm * 10000 < a || S.state.fm * 10000 > b))
    write(P.cmd.fm(0)); /* its station out of the new range: the FM chip off (a zoom around it keeps it) */
  S.expectRun = true;
  S.fmHold = false;
  const step = stepV();
  if (!(a > 0 && b > a)) {
    toast('Set the range: from a lower to a higher frequency, in MHz.');
    return;
  }
  if (S.info) {
    a = Math.max(a, S.info.lo);
    b = Math.min(b, S.info.hi);
  }
  const count = Math.min(9000, nPts(b - a, step));
  if (count < 2) {
    toast(`This range is outside what the radio can tune (${fmt(S.info.lo)} - ${fmt(S.info.hi)} MHz).`);
    return;
  }
  if (count === 9000) $('sweepInfo').textContent = 'at most 9000 points: the range is cut';
  S.scan = { kind: 'range', first: a, step, count, freqs: null, center: $('rmode').querySelector('button.on').dataset.v === 'cs' ? MHz($('ctr').value) : null };
  resetData();
  sendRule();
  sendRx();
  write(P.cmd.range(a, step, count, Number(segVal('speed').v)));
  showListen();
  setTimeout(fmContext, 0);
  $('sweepInfo').textContent = `${count} points`;
  $('sub').textContent = `${fmt(a)} - ${fmt(kF(count - 1, { first: a, step }))} MHz · step ${step === ST833 ? '8.33' : step / 100} kHz`;
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
function toast(msg) {
  // a message at the bottom (not a browser alert): it goes by itself, or on a click
  const t = $('toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  clearTimeout(S.toastT);
  S.toastT = setTimeout(() => t.classList.add('hidden'), Math.min(20000, 3500 + msg.length * 45));
  t.onclick = () => t.classList.add('hidden');
}
async function startList() {
  S.pendingListen = null;
  const ch = S.channels
    .filter((c) => S.sel.has(c.index) && inPath(c.freq))
    .sort((a, b) => (a.freq >= 28000000) - (b.freq >= 28000000) || a.index - b.index); /* the radio's order: every ticked channel (all 1024 if
    ticked), those on its VHF input (under 280 MHz) by number, then those on its UHF input by number */
  if (!ch.length) {
    toast('Select the channels to sweep.');
    return;
  }
  S.expectRun = true;
  S.freqPaused = 0;
  if (S.state.fm) {
    S.fmHold = true;
    await write(P.cmd.fm(0));
    await sleep(60);
  } /* the FM chip off: beside it the radio stops on nothing */
  S.scan = { kind: 'list', count: ch.length, freqs: ch.map((c) => c.freq), names: ch.map((c) => c.name), mems: ch.map((c) => c.index), group: groupName() };
  orderScan();
  S.base = new Array(ch.length).fill(null);
  S.npk = new Array(ch.length).fill(null);
  S.cthr = ch.map((c) => (skipped(c) ? 255 : 0));
  S.sentThr = S.cthr.slice(); /* as the frames below send them */
  resetData();
  const bits = new Uint8Array(128);
  for (const c of ch) bits[c.index >> 3] |= 1 << (c.index & 7);
  await write(P.cmd.pause());
  await sleep(60);
  sendRule();
  sendRx();
  for (let o = 0; o < ch.length; o += 64) {
    await write(P.cmd.thr(o, S.cthr.slice(o, o + 64)));
    await sleep(60);
  } /* each channel's threshold: the common one, or skipped */
  for (let o = 0; o < 128; o += 64) {
    await write(P.cmd.listSel(o, Array.from(bits.slice(o, o + 64))));
    await sleep(60);
  } /* one frame at a time: the radio's ring is 256 bytes */
  await write(P.cmd.listStart(Number(segVal('speedC').v), ch.length, true, S.scan.group));
  showListen();
  $('sweepInfo').textContent = `${ch.length} channels`;
  $('sub').textContent = `${ch.length} channels`;
}
function resetData() {
  S.lwant = null;
  S.lbar = null;
  S.ruleHold = false;
  S.calib = null;
  S.disp = [];
  S.slot = [];
  S.pkq = [];
  S.pkAge = [];
  S.view = [];
  S.lvView = null;
  S.cur = [];
  S.peak = [];
  S.sweepT = [];
  S.wfRows = 0;
  wfOff = null;
  wfData.length = 0;
  S.floorF = undefined;
  if (!S.keepThr) {
    $('auto').checked = true;
    setThrMode();
  }
  S.keepThr = false;
  S.learning = true;
  S.sweeps = 0;
  S.t0 = performance.now();
  {
    // the dBm scale is the spectrum's (Range, Frequency) or the channels': with one scale for both, a drag in one leaves the other's picture far up or
    // down
    const kk = S.scan && S.scan.kind === 'list' ? 'list' : 'spec';
    if (S.yKind && S.yKind !== kk) {
      S.ySave = S.ySave || {};
      S.ySave[S.yKind] = S.yManual ? { lo: S.ylo, hi: S.yhi } : null;
      const b = S.ySave[kk];
      S.yManual = !!b;
      if (b) {
        S.ylo = b.lo;
        S.yhi = b.hi;
      }
    }
    S.yKind = kk;
  }
  if (!S.yManual) {
    S.ylo = -130;
    S.yhi = -40;
  }
  drawSpec();
  drawWf();
  renderNow();
} /* every Start: Auto, and the first sweep only measures */
function showLvl() {
  const p = (d) => Math.max(0, Math.min(100, ((d - THR_MIN) / (THR_MAX - THR_MIN)) * 100));
  $('lvNoise').style.width = S.floor === undefined ? '0' : p(S.floor) + '%';
  $('thrR').value = thr();
}
function manualChannels() {
  // the common threshold for every channel (Manual, or the option off); the skipped stay skipped (a 0 for a skipped one would make the radio stop there
  // again)
  if (S.scan && S.scan.kind === 'list' && S.cthr) {
    for (let k = 0; k < S.cthr.length; k++) S.cthr[k] = skipped({ freq: S.scan.freqs[k] }) ? 255 : 0;
    sendThr(true);
  }
} /* Manual: no channel's own threshold */
function setThrMode() {
  const a = $('auto').checked;
  if (!a) manualChannels();
  setSeg('thrMode', $('thrMode').querySelector(`button[data-v="${a ? 'auto' : 'manual'}"]`));
  $('stopCard').classList.toggle('manual', !a);
}
function goAuto() {
  $('auto').checked = true;
  setThrMode();
  if (S.scan && S.scan.kind === 'list') learnChannels(true);
  if (S.floor !== undefined) {
    $('thr').value = Math.max(THR_MIN, Math.min(-30, S.floor + margin()));
    showLvl();
    sendRule();
    fitY();
    drawSpec();
  }
}
function groupName() {
  const inG = S.channels.filter((c) => inGroup(c) && inPath(c.freq)).map((c) => c.index),
    same = inG.length === S.sel.size && inG.every((i) => S.sel.has(i));
  if (!same) return 'MY CHOICE';
  return S.list === 'all'
    ? 'ALL CHANNELS'
    : S.list === 'marked'
      ? 'MARKED'
      : S.list === 'vhf'
        ? 'VHF'
        : S.list === 'uhf'
          ? 'UHF'
          : `LIST ${S.list}${S.listNames[S.list] ? '  ' + S.listNames[S.list] : ''}`;
}
const warmN = () => Number($('warm').value) || 2;
const margin = () => Number(segVal('marginS').v) || 10;
const THR_MIN = -128,
  THR_MAX = -20; /* the radio takes the threshold as one signed byte: -128 is the lowest it can be told */
const thr = () => Math.max(THR_MIN, Math.min(THR_MAX, Math.round(Number($('thr').value) || -100)));
const HOLDS = [0.2, 0.5, 1, 2, 3, 5, 10, 20, 'never'];
const holdS = () => HOLDS[Number($('holdR').value)] || 3;
const holdV = () => (holdS() === 'never' ? 255 : Math.round(holdS() * 10));
const fmRange = () => S.scan && S.scan.kind === 'range' && isFmBc(S.scan.first) && isFmBc(lastF()) && segVal('fmSnd').v === 'chip';
const LOFF = { 0: 25, 1: 17, 5: 6 }; /* measured on a UV-K1: Fast, Normal, Precise; the same on VHF and UHF */
const loffNow = () =>
  Math.max(
    0,
    Math.min(40, S.loff !== undefined ? S.loff : (LOFF[Number(segVal(S.scan && S.scan.kind === 'list' ? 'speedC' : 'speed').v)] ?? 17))
  ); /* as measured at this Start, or the usual one for the speed until then (and where nothing is measured: beside the FM receiver, Frequency) */
function sendRule() {
  const a = Number(segVal('act').v);
  write(P.cmd.rule(thr(), a === 0 && !S.learning && !fmRange() ? 0 : 2, holdV(), loffNow()));
  if (!$('auto').checked) save();
  // a Manual threshold, however set (typed, the line dragged, the arrow keys): kept
} /* FM band with the FM chip: the page decides */
