// KScope page, part 8 of 11: the radio's sound on this computer (USB audio, radio app 0.19): Audio Out in the top bar, its settings in the menu,
// what came, and recording it.
// The parts are plain scripts that share the page's top-level names (no build step); index.html loads them in
// this order: core, link, frames, scan, draw, mouse, controls, audio, panes, store, start.
const UA = globalThis.KScopeAudio;
const REC_MAX = 3600; /* seconds: a recording ends and is saved by itself after an hour */
const SQ_TIP = $('lsActs').querySelector('.qm').dataset.tip;
const SQ_PC =
  "Audio Out is Computer: the radio's speaker is closed and this page is the squelch. Auto: the sound plays only on a signal over the threshold. Open: always (noise too). Off: never.";
const SQ_HANG = 400; /* ms the computer's squelch stays open after the level fell under the threshold: the radio tells the level 5 times a second */
const audioOk = () => !!S.demo || (!!S.info && !oldApp()); /* every radio app the page works with (APP_MIN on) sends its sound */
// the squelch the radio gets: its speaker is closed while the sound goes to the computer, or nowhere
const sqNow = () => (S.snd === 'radio' ? Number(segVal('sqm3').v) : 2);
const volNow = () => {
  const v = Number($('aVol').value) / 100;
  return v * v * 4; /* the slider's middle is 1: the radio's level as it comes; the end four times that */
};
function listenThr() {
  // what the radio's own squelch goes by while it listens: the threshold (a channel's own, where it has one) and what listening reads more
  const k = listK();
  const own = k >= 0 && $('auto').checked && $('showCthr').checked && S.cthr && S.cthr[k] > 0 && S.cthr[k] < 255;
  return (own ? S.cthr[k] - 160 : thr()) + loffNow();
}
function audioGate() {
  // The squelch for the sound on this computer, from the level the radio tells: Auto lets it through only on a signal, Open always, Off
  // never. The FM radio always plays. What waits in the player (0.15 s) is older than the level that just came, so a word's start is whole.
  const st = S.state,
    now = performance.now(),
    sq = Number(segVal('sqm3').v);
  let open = S.snd !== 'pc'; /* with Computer it is open only for something to hear: closed between stops, or what waits in the player (0.15 s
     of the noise it kept out) is heard the moment the radio carries on */
  if (S.snd === 'pc' && st.fm) open = true;
  else if (S.snd === 'pc' && st.mode === 'listen') {
    if (sq === 0 && (st.level === null || st.level >= listenThr())) S.gateT = now;
    open = sq === 1 || (sq === 0 && now - (S.gateT || 0) < SQ_HANG);
  }
  S.gate = open;
  if (S.player) {
    S.player.setGate(open);
    S.player.setClean($('aClean').checked && !st.fm); /* the voice filter is for the main receiver: the FM radio has music. It changes at the splice */
  }
}
function soundApply() {
  // what the radio is told: the squelch, and (0.19) the stream - rate, RAW, the FM receiver on its speaker too, on
  S.audAsk = performance.now();
  write(P.cmd.sq(sqNow()));
  if (audioOk()) write(P.cmd.audio(Number(segVal('aRate').v), segVal('aPath').v === '1', S.snd === 'radio', S.snd === 'pc'));
  audioUi();
}
function audioUi() {
  // Computer needs an app that sends the sound; the stream's settings are live only with Computer
  const ok = audioOk() || !(S.port || S.demo),
    pc = S.snd === 'pc',
    radio = S.snd === 'radio';
  $('snd').querySelector('button[data-v="pc"]').disabled = !ok;
  $('aout').title = ok
    ? "Audio Out: where what the radio hears is played - the radio's speaker, this computer (over the USB cable), or nowhere"
    : `Audio Out: Computer needs Radio App ${APP_MIN} or newer on the radio (it has ${S.info ? S.info.version : 'an older one'})`;
  $('aout').classList.toggle('pc', pc);
  $('audSect').classList.toggle('off', !pc);
  for (const id of ['aPath', 'aRate']) $(id).inert = !pc;
  $('aClean').disabled = $('aFmPause').disabled = !pc;
  $('audNeed').classList.toggle('hidden', ok);
  // the squelch: the radio's with Radio, this page's with Computer (audioGate), nobody's with Mute
  const mute = !pc && !radio,
    why = "Audio Out is Mute: the radio's speaker is closed, so the squelch cannot be chosen.";
  $('lsActs').classList.toggle('sqoff', mute);
  $('sqm3').inert = mute;
  $('lsActs').title = mute ? why : '';
  $('lsActs').querySelector('.qm').dataset.tip = mute ? why : pc ? SQ_PC : SQ_TIP;
  audioGate();
  avUi();
  avSweep();
}
function audioReset() {
  S.aud = { clock: new UA.SampleClock(), t0: 0, tLast: 0, win: [], rate: 0, last: 0, first: 0, raw: false };
}
function onAudio(f) {
  // a frame of the radio's sound: count it, fill what was lost before it, play it, record it
  const a = S.aud || (audioReset(), S.aud),
    now = performance.now(),
    rate = UA.rateOf(f.cfg);
  if (rate !== a.rate || (a.tLast && now - a.tLast > 1500)) {
    // another rate, or the sound was away for a while (the radio was gone, its app started again): a new count, nothing "lost" between
    if (S.rec && rate !== S.rec.rate) recStop();
    if (rate !== a.rate) {
      S.av.rows = []; /* the Audio view's waterfall: another rate is another scale, so it starts again */
      if (S.av.off) avBuild();
    }
    audioReset();
    S.aud.rate = rate;
    S.av.got = 0;
    S.av.db = null;
    if (S.player) S.player.setRate(rate);
    return onAudio(f);
  }
  if (!a.t0) {
    a.t0 = now;
    a.first = f.n;
  }
  a.tLast = now;
  a.raw = !!(f.cfg & 0x10);
  const gap = a.clock.feed(f);
  a.win.push([now, 8 + (f.n / 2) * 3]);
  while (a.win.length && now - a.win[0][0] > 2000) a.win.shift();
  if (S.calib) return; /* the page's own silent measuring (a second on the quietest point) is not for the ears, nor for a recording */
  const fill = gap ? UA.bridge(a.last, f.samples[0], gap, 2400) : null;
  a.last = f.samples[f.n - 1];
  if (S.player && S.player.on) {
    if (fill) S.player.push(fill);
    S.player.push(f.samples, f.start); /* the radio started its stream again here: faded out and in, not joined */
  }
  if (fill) avFeed(fill); /* the Audio view's: also while RF is shown, so its waterfall is there when it is chosen */
  avFeed(f.samples);
  if (S.rec) {
    if (fill) S.rec.put(fill);
    S.rec.put(f.samples);
    if (S.rec.n >= REC_MAX * S.rec.rate) recStop();
  }
}
const num = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ' ');
function audioStats() {
  // twice a second: the chip in the top bar, the numbers in the settings, the recording's time
  const a = S.aud,
    now = performance.now(),
    pc = S.snd === 'pc';
  const live = !!a && !!a.tLast && now - a.tLast < 700;
  if (S.rec) $('aRecT').textContent = `${Math.floor(S.rec.n / S.rec.rate / 60)}:${String(Math.floor(S.rec.n / S.rec.rate) % 60).padStart(2, '0')}`;
  if (!pc) return;
  const rows = (list) => ($('aStats').innerHTML = list.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join(''));
  if (!live) {
    $('audTxt').textContent = S.port || S.demo ? 'no sound now' : 'no radio';
    $('audChip').className = 'chip';
    rows([['Data', 'none: the radio sends while it listens or its FM radio plays']]);
    return;
  }
  const c = a.clock,
    span = a.win.length > 1 ? (a.win[a.win.length - 1][0] - a.win[0][0]) / 1000 : 0,
    kbs = span >= 1 ? a.win.slice(1).reduce((s, w) => s + w[1], 0) / span / 1000 : 0,
    all = (a.tLast - a.t0) / 1000,
    hz = all >= 5 ? (c.taken + c.lost - a.first) / all : 0 /* the rate the radio really samples at, once 5 s have told it */,
    total = c.taken + c.lost,
    bad = c.lost > 0 || c.overruns > 0,
    p = S.player;
  // a second of frames before the first number: less is not a rate yet
  // short: the bar is narrow. Green is "nothing lost"; amber says how many
  $('audTxt').textContent = kbs ? `${kbs.toFixed(1)} kB/s${c.lost ? ' · ' + num(c.lost) + ' lost' : ''}` : 'starting';
  $('audChip').className = 'chip' + (kbs ? (bad ? ' bad' : ' good') : '');
  rows([
    ['Sound', `${a.rate / 1000} kHz · ${a.raw ? 'RAW' : 'STD'}`],
    ['Data', kbs ? kbs.toFixed(1) + ' kB/s' : 'starting'],
    ['Rate', hz ? num(hz) + ' Hz' : 'measuring'],
    ['Lost', `${num(c.lost)} of ${num(total)} (${total ? ((c.lost / total) * 100).toFixed(2) : '0.00'} %)`],
    ['Radio buffer', `${c.ringMax} / ${UA.RING}${c.overruns ? ', over ' + c.overruns + '×' : ''}`],
    ['PC buffer', p && p.on ? `${Math.round(p.fill * 1000)} ms${p.under ? ', dry ' + p.under + '×' : ''}` : 'not playing']
  ]);
}
// ---- recording: what came from the radio, as a WAV file
function recStart() {
  if (S.snd !== 'pc' || !S.aud || !S.aud.rate) {
    toast('Nothing to record yet: choose Audio Out: Computer and listen to something.');
    return;
  }
  const f = S.state.fm ? 'FM' + (S.state.fm / 10).toFixed(1) : S.state.freq ? fmt(S.state.freq) : 'kscope';
  S.rec = Object.assign(new UA.Recorder(S.aud.rate), { name: f });
  $('aRec').classList.add('on');
  $('aRecT').textContent = '0:00';
}
function recStop() {
  const r = S.rec;
  S.rec = null;
  $('aRec').classList.remove('on');
  $('aRecT').textContent = '';
  if (!r || !r.n) return;
  const d = new Date(),
    p2 = (v) => String(v).padStart(2, '0'),
    stamp = `${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}-${p2(d.getHours())}${p2(d.getMinutes())}${p2(d.getSeconds())}`;
  const url = URL.createObjectURL(new Blob(r.parts(), { type: 'audio/wav' })),
    a = document.createElement('a');
  a.href = url;
  a.download = `kscope-${r.name}-${stamp}.wav`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10000);
}
$('aRec').onclick = () => (S.rec ? recStop() : recStart());
$('snd').onclick = (e) => {
  const b = e.target.closest('button');
  if (!b || b.disabled) return;
  setSeg('snd', b);
  S.snd = b.dataset.v;
  if (S.snd === 'pc') {
    // from this click: browsers start audio only then
    S.player = S.player || new UA.Player();
    S.player.setGain(volNow());
    S.player.start().catch((err) => toast('This browser did not start the sound: ' + err.message));
    audioReset();
  } else {
    if (S.rec) recStop();
    if (S.player) S.player.stop();
  }
  soundApply();
  audioStats();
};
for (const id of ['aPath', 'aRate'])
  $(id).onclick = (e) => {
    const b = e.target.closest('button');
    if (!b) return;
    setSeg(id, b);
    if (S.snd === 'pc') soundApply();
    save();
  };
$('aVol').oninput = () => {
  if (S.player) S.player.setGain(volNow());
  save();
};
$('aClean').onchange = () => {
  audioUi();
  save();
};
$('aFmPause').onchange = () => {
  avSweep();
  save();
};
parser.onAudio = onAudio;
S.audT = setInterval(() => {
  const now = performance.now(),
    here = !!(S.port || S.demo) && audioOk(),
    hear = S.state.mode === 'listen' || !!S.state.fm,
    coming = !!S.aud && !!S.aud.tLast && now - S.aud.tLast < 1500;
  if (!hear) S.audSince = 0;
  else if (!S.audSince) S.audSince = now;
  // The radio is told where the sound goes at Connect and at a click. This looks whether it did as told, and tells it again if not (at
  // most every 3 s): the sound should come and does not (a command lost on the way, the radio's app started again), or comes unasked
  // (the page was loaded again while the radio streamed). And a FM station started while Mute: its sound is the FM receiver's own.
  const quiet = now - (S.audAsk || 0) > 3000;
  if (here && quiet && !S.calib) {
    if (S.snd === 'pc' && hear && !coming && now - S.audSince > 1500) soundApply();
    else if (S.snd !== 'pc' && coming) soundApply();
  }
  if (S.snd === 'mute' && S.state.fm && S.state.fm !== S.audFm) soundApply();
  S.audFm = S.state.fm || 0;
  audioUi();
  audioStats();
}, 500);
// ---- the Audio view: in the Spectrum card, the spectrum and the waterfall of the sound itself instead of the band's (RF | Audio).
// Two canvases of its own lie over the band's two, so the band's picture and its mouse are untouched. The sound is shown as it comes
// from the radio (before the volume, the voice filter and the squelch), 1024 samples at a time, twenty times a second.
const AV_N = 1024,
  AV_ROWS = 180 /* waterfall rows, a tenth of a second each */,
  AV_TOP = -40 /* dB: the waterfall's brightest colour; Contrast sets how far down the colours go */,
  AV_LO = -110,
  AV_HI = -20;
const aspec = $('aspec'),
  awf = $('awf');
const AV_HANN = Float32Array.from({ length: AV_N }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / AV_N));
S.av = {
  on: false,
  buf: new Float32Array(AV_N),
  pos: 0,
  got: 0,
  db: null,
  acc: new Float64Array(AV_N / 2 + 1),
  accN: 0,
  rows: [],
  off: null,
  lo: AV_LO,
  hi: AV_HI,
  tick: 0
};
function avFeed(samples) {
  const v = S.av;
  for (let i = 0; i < samples.length; i++) v.buf[v.pos++ & (AV_N - 1)] = samples[i];
  v.got += samples.length;
}
function avFft(re, im) {
  // in place, radix 2
  const n = re.length;
  for (let i = 1, j = 0; i < n; i++) {
    let bit = n >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      const a = re[i];
      re[i] = re[j];
      re[j] = a;
    }
  }
  for (let len = 2; len <= n; len <<= 1) {
    const ang = (-2 * Math.PI) / len,
      wr = Math.cos(ang),
      wi = Math.sin(ang);
    for (let i = 0; i < n; i += len) {
      let cr = 1,
        ci = 0;
      for (let k = 0; k < len / 2; k++) {
        const a = i + k,
          b = a + len / 2,
          xr = re[b] * cr - im[b] * ci,
          xi = re[b] * ci + im[b] * cr;
        re[b] = re[a] - xr;
        im[b] = im[a] - xi;
        re[a] += xr;
        im[a] += xi;
        const t = cr * wr - ci * wi;
        ci = cr * wi + ci * wr;
        cr = t;
      }
    }
  }
}
const AV_QUIET = 200; /* ms with no sound frame: the sound has stopped (a live stream's frames come every few ms); at 700 it is gone (avLive) */
const avQuiet = () => (S.aud && S.aud.tLast ? performance.now() - S.aud.tLast : Infinity);
const avCan = () => S.snd === 'pc' && audioOk();
const avLive = () => S.snd === 'pc' && !!S.aud && !!S.aud.tLast && performance.now() - S.aud.tLast < 700;
const avNyq = () => ((S.aud && S.aud.rate) || 19200) / 2;
const avY = (d) => (T + (1 - (d - S.av.lo) / (S.av.hi - S.av.lo)) * (aspec.height / dpr - B - T)) * dpr;
const avX = (hz) => (L + (hz / avNyq()) * (aspec.width / dpr - L - RM)) * dpr;
function avSize() {
  // the two canvases take the place and the size of the band's two (the pane's splitter moves those)
  for (const [c, o] of [
    [aspec, spec],
    [awf, wf]
  ])
    if (c.width !== o.width || c.height !== o.height) {
      c.style.width = o.style.width;
      c.style.height = o.style.height;
      c.width = o.width;
      c.height = o.height;
    }
  awf.style.top = spec.style.height;
}
function avPaint(g, y, row) {
  const n = AV_N / 2 + 1,
    img = g.createImageData(n, 1),
    span = wfSpan();
  if (!row) {
    // a tenth of a second with no sound: an empty row, the colour of the picture's ground
    g.fillStyle = '#1b2427';
    g.fillRect(0, y, n, 1);
    return;
  }
  for (let k = 0; k < n; k++) {
    const c = cmap((row[k] - (AV_TOP - span)) / span);
    img.data.set([c[0], c[1], c[2], 255], k * 4);
  }
  g.putImageData(img, 0, y);
}
function avBuild() {
  // the waterfall's picture again from its rows (a new Contrast)
  const v = S.av;
  v.off = v.off || Object.assign(document.createElement('canvas'), { width: AV_N / 2 + 1, height: AV_ROWS });
  const g = v.off.getContext('2d');
  g.fillStyle = '#1b2427';
  g.fillRect(0, 0, v.off.width, v.off.height);
  v.rows.forEach((r, y) => avPaint(g, y, r));
}
function avTick() {
  // runs while the sound can come to this computer, whichever of RF and Audio is shown; draws only when it is Audio
  const v = S.av,
    sound = avLive() && v.got >= AV_N && !S.calib;
  if (v.on) avSize();
  if (sound && !S.frozen && avQuiet() > AV_QUIET) {
    // the sound has just stopped: nothing new to measure. With Smooth animation the last line glides down (avDraw fades it meanwhile)
    if (v.db && smooth()) for (let k = 0; k < v.db.length; k++) v.db[k] -= 3;
  } else if (sound && !S.frozen) {
    const re = new Float32Array(AV_N),
      im = new Float32Array(AV_N),
      n = AV_N / 2 + 1,
      ref = (AV_N / 4) * 2048; /* a full-scale tone reads 0 dB */
    for (let i = 0; i < AV_N; i++) re[i] = v.buf[(v.pos + i) & (AV_N - 1)] * AV_HANN[i];
    avFft(re, im);
    const db = new Float32Array(n);
    for (let k = 0; k < n; k++) {
      const p = (re[k] * re[k] + im[k] * im[k]) / (ref * ref);
      v.acc[k] += p;
      db[k] = 10 * Math.log10(p + 1e-14);
    }
    v.accN++;
    // Smooth animation as on the band's picture: a rise at once, a fall gliding down
    if (v.db && smooth()) for (let k = 0; k < n; k++) db[k] = Math.max(db[k], v.db[k] - 3);
    v.db = db;
  }
  // The waterfall is the last 18 s of time, not of sound: a row every tenth of a second. With no sound (the sweep goes on, the squelch of
  // the radio's stream is shut, the silent measuring) the row is empty, so what was heard slides down and is gone in its time. A picture
  // paused by the owner stands. Nothing but empty rows left: nothing to move.
  if (!S.frozen && ++v.tick % 2 === 0) {
    const n = AV_N / 2 + 1,
      row = sound && v.accN ? Float32Array.from(v.acc.subarray(0, n), (p) => 10 * Math.log10(p / v.accN + 1e-14)) : null;
    v.acc.fill(0);
    v.accN = 0;
    if (row || v.rows.some((r) => r)) {
      v.rows.unshift(row);
      if (v.rows.length > AV_ROWS) v.rows.length = AV_ROWS;
      if (!v.off) avBuild();
      else {
        const g = v.off.getContext('2d');
        g.drawImage(v.off, 0, 1);
        avPaint(g, 0, row);
      }
    } else if (v.rows.length) v.rows = [];
  }
  if (v.on) avDraw();
}
function avDraw() {
  const v = S.av,
    g = aspec.getContext('2d'),
    W2 = aspec.width,
    H2 = aspec.height,
    nyq = avNyq(),
    live = avLive(),
    quiet = avQuiet(),
    fade = smooth() && !S.frozen && S.snd === 'pc';
  // Smooth animation: when the sound stops the line fades while it glides down (gone at 0.7 s), then the words come up in 0.3 s
  v.lineA = S.frozen ? 1 : !live ? 0 : fade ? 1 - Math.max(0, Math.min(1, (quiet - AV_QUIET) / (700 - AV_QUIET))) : 1;
  v.msgA = fade ? Math.max(0, Math.min(1, (quiet - 700) / 300)) : 1;
  $('subA').textContent =
    S.aud && S.aud.rate ? `the radio's sound · 0 - ${nyq / 1000} kHz · ${S.aud.rate / 1000} kHz ${S.aud.raw ? 'RAW' : 'STD'}` : "the radio's sound";
  g.clearRect(0, 0, W2, H2);
  g.font = `${11 * dpr}px ${FONT}`;
  g.lineWidth = dpr;
  if (!TOUCH) {
    // the same faint hatch as the dBm scale's: it can be dragged up and down
    g.save();
    g.beginPath();
    g.rect(2 * dpr, T * dpr, (L - 5) * dpr, H2 - (T + B) * dpr);
    g.clip();
    g.strokeStyle = 'rgba(255,255,255,.05)';
    g.beginPath();
    const hh = H2 - (T + B) * dpr;
    for (let x = -hh; x < L * dpr; x += 6 * dpr) {
      g.moveTo(x, H2 - B * dpr);
      g.lineTo(x + hh, T * dpr);
    }
    g.stroke();
    g.restore();
  }
  g.strokeStyle = 'rgba(255,255,255,.08)';
  g.fillStyle = '#9fb3b8';
  g.textAlign = 'right';
  const gs = v.hi - v.lo > 80 ? 20 : v.hi - v.lo < 30 ? 5 : 10;
  for (let d = Math.ceil(v.lo / gs) * gs; d <= v.hi; d += gs) {
    g.beginPath();
    g.moveTo(L * dpr, avY(d));
    g.lineTo(W2, avY(d));
    g.stroke();
    g.fillText(String(d), (L - 7) * dpr, avY(d) + 4 * dpr);
  }
  g.textAlign = 'center';
  g.fillText('dB', ((L - 7) / 2) * dpr + 2 * dpr, H2 - 12 * dpr);
  yArrows(g);
  const tick = [250, 500, 1000, 2000, 5000].find((t) => nyq / t <= 10) || 5000,
    lab = (hz) => String(hz / 1000);
  for (let f = tick; f < nyq; f += tick) {
    const x = avX(f);
    g.beginPath();
    g.moveTo(x, T * dpr);
    g.lineTo(x, H2 - B * dpr);
    g.stroke();
    if (x > (L + 40) * dpr && x < W2 - 70 * dpr) g.fillText(lab(f), x, H2 - 12 * dpr);
  }
  g.textAlign = 'start';
  g.fillText('0', (L + 4) * dpr, H2 - 12 * dpr);
  const e1 = lab(nyq) + ' kHz';
  g.fillText(e1, W2 - g.measureText(e1).width - 6 * dpr, H2 - 12 * dpr);
  if (v.db && v.lineA > 0) {
    const n = AV_N / 2 + 1,
      y0 = H2 - B * dpr;
    g.save();
    g.globalAlpha = v.lineA;
    g.beginPath();
    g.rect(L * dpr, T * dpr, W2 - L * dpr, y0 - T * dpr);
    g.clip();
    g.beginPath();
    for (let k = 0; k < n; k++) {
      const x = avX((k / (n - 1)) * nyq),
        y = avY(Math.max(v.lo, Math.min(v.hi, v.db[k])));
      if (k) g.lineTo(x, y);
      else g.moveTo(x, y);
    }
    g.strokeStyle = '#eef3f4';
    g.lineWidth = 1.2 * dpr;
    g.lineJoin = 'round';
    g.stroke();
    g.lineTo(avX(nyq), y0);
    g.lineTo(avX(0), y0);
    g.closePath();
    g.fillStyle = 'rgba(238,243,244,.07)';
    g.fill();
    g.restore();
  } else {
    g.fillStyle = '#9fb3b8';
    g.textAlign = 'center';
    g.globalAlpha = v.msgA;
    g.fillText(
      S.snd === 'pc' ? 'no sound now: the radio sends it while it listens or its FM radio plays' : 'Audio Out: Computer shows the sound here',
      (L * dpr + W2) / 2,
      (T * dpr + H2 - B * dpr) / 2
    );
    g.globalAlpha = 1;
    g.textAlign = 'start';
  }
  if (v.hov !== undefined && v.hov !== null) {
    g.strokeStyle = 'rgba(240,160,48,.8)';
    g.lineWidth = dpr;
    g.beginPath();
    g.moveTo(v.hov * dpr, T * dpr);
    g.lineTo(v.hov * dpr, H2 - B * dpr);
    g.stroke();
  }
  // the waterfall: its 180 rows over the height, newest on top; the time in the margin
  const w = awf.getContext('2d'),
    WH2 = awf.height;
  w.fillStyle = '#1b2427';
  w.fillRect(0, 0, awf.width, WH2);
  if (v.off) {
    w.imageSmoothingEnabled = false;
    w.drawImage(v.off, 0, 0, v.off.width, AV_ROWS, L * dpr, 0, awf.width - (L + RM) * dpr, WH2);
  }
  w.fillStyle = '#9fb3b8';
  w.font = `${11 * dpr}px ${FONT}`;
  w.textAlign = 'center';
  w.fillText('now', ((L - 7) / 2) * dpr + 2 * dpr, 12 * dpr);
  w.textAlign = 'right';
  for (let s = 5; s < AV_ROWS / 10; s += 5) {
    const y = (s * 10 * WH2) / AV_ROWS;
    if (y > 24 * dpr && y < WH2 - 6 * dpr) w.fillText(`-${s}s`, (L - 7) * dpr, y + 4 * dpr);
  }
  w.textAlign = 'start';
}
function avSet(on) {
  // RF | Audio: Audio only while the sound comes to this computer
  const v = S.av;
  on = !!on && avCan();
  if (on === v.on) return;
  v.on = on;
  $('pic').closest('.card').classList.toggle('aview', on);
  setSeg('specView', $('specView').querySelector(`button[data-v="${on ? 'audio' : 'rf'}"]`));
  $('tip').style.display = 'none';
  if (on) {
    avSize();
    avDraw();
  } else {
    v.hov = null;
    drawSpec();
    drawWf();
  }
  avSweep();
}
function avSweep() {
  // ⚙ Pause sweep for FM in Audio: while the card shows Audio and the FM radio plays to this computer, the sweep stands (the main receiver's
  // sweeping is heard as a faint pulsing noise under the FM radio: 4 dB of the noise floor on the owner's radio). RF, the FM radio off or
  // Audio Out away from Computer start it again. A pause of the user's own is left alone; so is a Resume pressed while it stands.
  const st = S.state,
    sweeping = st.mode === 'range' || st.mode === 'list',
    want = $('aFmPause').checked && S.av.on && S.snd === 'pc' && !!st.fm && sweeping,
    now = performance.now();
  if (!want) S.avKeep = false;
  if (want && !st.paused && !S.avKeep && (!S.avPaused || now - S.avPauseT > 1500)) {
    if (!S.avPaused) S.avChip = $('sweepInfo').textContent;
    S.avPaused = true;
    S.avPauseT = now;
    write(P.cmd.pause());
    $('sweepInfo').textContent = 'sweep paused · Audio view';
  } else if (!want && S.avPaused) {
    S.avPaused = false;
    if (sweeping && st.paused) write(P.cmd.resume());
    if ($('sweepInfo').textContent === 'sweep paused · Audio view') $('sweepInfo').textContent = S.avChip || '';
  }
}
function avUi() {
  const can = avCan(),
    b = $('specView').querySelector('button[data-v="audio"]');
  b.classList.toggle('off', !can);
  b.setAttribute('aria-disabled', String(!can));
  b.title = can ? 'The sound itself: its spectrum and waterfall, as it comes from the radio' : '';
  if (can) delete b.dataset.tip;
  else b.dataset.tip = 'Audio: disabled. It shows the sound that comes to this computer: choose Audio Out: Computer first.';
  $('specView').classList.toggle('can', can);
  if (S.av.on && !can) avSet(false);
  // the sound is taken for the view while it can come (20 times a second), shown or not; with no sound to come, the old picture goes
  if (can && !S.av.timer) S.av.timer = setInterval(avTick, 50);
  if (!can && S.av.timer) {
    clearInterval(S.av.timer);
    S.av.timer = 0;
    S.av.rows = [];
    S.av.db = null;
    S.av.got = 0;
    if (S.av.off) avBuild();
  }
}
$('specView').onclick = (e) => {
  const b = e.target.closest('button');
  if (b && !b.classList.contains('off')) avSet(b.dataset.v === 'audio');
};
$('wfCon').addEventListener('input', () => {
  if (S.av.off) avBuild();
});
$('clearPic').addEventListener('click', () => {
  if (!S.av.on) return;
  S.av.rows = [];
  avBuild();
});
const AV_TIP = '<b>The dB scale</b> (0 dB: the loudest the radio can send)<br>drag: move it · wheel: stretch it<br>double click: as it was';
aspec.addEventListener('mousemove', (ev) => {
  if (TOUCH || S.av.ydrag) return;
  const r = aspec.getBoundingClientRect(),
    x = ev.clientX - r.left,
    v = S.av;
  aspec.style.cursor = x < L ? 'ns-resize' : 'crosshair';
  if (x < L) {
    v.hov = null;
    showTip(ev, AV_TIP);
    return;
  }
  const hz = Math.max(0, Math.min(1, (x - L) / (r.width - L - RM))) * avNyq(),
    k = Math.round((hz / avNyq()) * (AV_N / 2));
  v.hov = x;
  showTip(ev, `<b>${num(hz)} Hz</b>${v.db && avLive() ? ' · ' + Math.round(v.db[k]) + ' dB' : ''}`);
});
aspec.addEventListener('mouseleave', () => {
  S.av.hov = null;
  $('tip').style.display = 'none';
});
aspec.addEventListener('mousedown', (ev) => {
  const r = aspec.getBoundingClientRect();
  if (ev.button !== 0 || TOUCH || ev.clientX - r.left >= L) return;
  S.av.ydrag = { y: ev.clientY, lo: S.av.lo, hi: S.av.hi, h: r.height - B - T };
  $('tip').style.display = 'none';
  ev.preventDefault();
});
window.addEventListener('mousemove', (ev) => {
  const d = S.av.ydrag;
  if (!d) return;
  const by = Math.round(((ev.clientY - d.y) / d.h) * (d.hi - d.lo));
  S.av.lo = d.lo + by;
  S.av.hi = d.hi + by;
  avDraw();
});
window.addEventListener('mouseup', () => {
  S.av.ydrag = null;
});
aspec.addEventListener(
  'wheel',
  (ev) => {
    const r = aspec.getBoundingClientRect();
    if (TOUCH || ev.clientX - r.left >= L) return;
    ev.preventDefault();
    S.av.lo = Math.max(-160, Math.min(S.av.hi - 20, S.av.lo - (ev.deltaY < 0 ? -10 : 10)));
    avDraw();
  },
  { passive: false }
);
aspec.addEventListener('dblclick', (ev) => {
  if (TOUCH || ev.clientX - aspec.getBoundingClientRect().left >= L) return;
  S.av.lo = AV_LO;
  S.av.hi = AV_HI;
  avDraw();
});
audioUi(); /* the first look: after everything above is there */
