// KScope page, part 10 of 11: what is kept: set-ups with a name, the settings as a file, the settings in the browser.
// The parts are plain scripts that share the page's top-level names (no build step); index.html loads them in
// this order: core, link, frames, scan, draw, mouse, controls, audio, panes, store, start.
const SEGS = [
  'trace',
  'chOrder',
  'mode',
  'rmode',
  'pts',
  'speed',
  'speedC',
  'act',
  'sqm3',
  'rxm',
  'rxf',
  'rxg',
  'fmSnd',
  'aPath',
  'aRate',
  'marginS',
  'tuneStep',
  'actF',
  'warm'
];
function cleanSaved(v, part) {
  // settings from outside (a file, a set-up): only what the page knows, in the shapes it expects
  const o = { segs: {} },
    word = (x, n) => {
      const s = String(x ?? '');
      return s.length && s.length <= n && /^[\w .,+-]*$/.test(s) ? s : undefined;
    },
    ints = (a, hi, n) => (Array.isArray(a) ? a.filter((i) => Number.isInteger(i) && i >= 0 && i <= hi).slice(0, n) : undefined);
  if (!v || typeof v !== 'object') return o;
  for (const id of SEGS) {
    const s = v.segs && word(v.segs[id], 12);
    if (s !== undefined) o.segs[id] = s;
  }
  for (const id of ['lsF', 'from', 'to', 'ctr', 'span', 'step', 'hold', 'thrMode', 'list', 'wfCon', 'aVol']) {
    const s = word(v[id], 16);
    if (s !== undefined) o[id] = s;
  }
  for (const id of ['showCthr', 'loudCh', 'autoStart', 'pinNow', 'smoothOn', 'wfAuto', 'aClean', 'aFmPause']) if (typeof v[id] === 'boolean') o[id] = v[id];
  if (Number.isFinite(Number(v.thr))) o.thr = Math.round(Number(v.thr));
  const sel = ints(v.sel, 1023, 1024);
  if (sel) o.sel = sel;
  if (part) return o;
  o.marks = ints(v.marks, 1023, 1024) || [];
  o.skips = ints(v.skips, 130000000, 64) || [];
  o.recent = ints(v.recent, 130000000, 6) || [];
  o.traceSet = 1;
  o.speedCSet = 1;
  o.fmStepSet = v.fmStepSet ? 1 : 0;
  o.setups = cleanSetups(v.setups);
  return o;
}
function cleanSetups(a) {
  return (Array.isArray(a) ? a : [])
    .filter((x) => x && typeof x.name === 'string' && x.name.trim())
    .slice(0, 12)
    .map((x) => ({
      name: x.name
        .replace(/[\u0000-\u001f]/g, '')
        .trim()
        .slice(0, 16),
      words: String(x.words || '')
        .replace(/[^\w .,+-]/g, '')
        .slice(0, 24),
      p: cleanSaved(x.p, true)
    }));
}
// ---- set-ups with a name: what is scanned and how, brought back in one click ----
function setupNow() {
  // the part of the settings that is a set-up
  const s = snapshot(),
    p = { segs: {} };
  for (const id of ['mode', 'rmode', 'pts', 'speed', 'speedC', 'act', 'rxm', 'rxf', 'rxg', 'marginS', 'warm'])
    if (s.segs[id] !== undefined) p.segs[id] = s.segs[id];
  for (const id of ['lsF', 'from', 'to', 'ctr', 'span', 'step', 'hold', 'thrMode', 'thr', 'list', 'showCthr', 'loudCh']) p[id] = s[id];
  p.sel = [...S.sel];
  const [a, b] = rangeInputs(),
    short = (f) => String(Number((f / 100000).toFixed(3)));
  return { p, words: S.mode === 'channels' ? 'channels' : S.mode === 'freq' ? String($('lsF').value).slice(0, 12) : `${short(a)} - ${short(b)}` };
}
function renderSetups() {
  const L = S.setups || (S.setups = []);
  $('suList').innerHTML = L.map(
    (x, i) =>
      `<span class="rchip"><button data-su="${i}" title="Bring this set-up back: what is scanned (the range or the channels chosen), Speed, Receiver, Threshold and On a signal. While scanning it starts at once"><span>${esc(x.name)}${x.words ? ` <small>${esc(x.words)}</small>` : ''}</span></button><button class="rx" data-sx="${i}" title="Take it out"><svg class="ic"><use href="#i-x"/></svg></button></span>`
  ).join('');
  $('suList').classList.toggle('hidden', !L.length);
}
function applySetup(x) {
  const p = cleanSaved(x.p, true),
    s = p.segs,
    sset = (id) => {
      const b = s[id] !== undefined && $(id).querySelector(`button[data-v="${s[id]}"]`);
      if (b) setSeg(id, b);
    };
  ['rmode', 'pts', 'speed', 'speedC', 'rxm', 'rxf', 'rxg', 'marginS', 'act'].forEach(sset);
  S.act = Number(segVal('act').v);
  carryRow();
  $('ftRow').classList.toggle('hidden', segVal('rmode').v === 'cs');
  $('csRow').classList.toggle('hidden', segVal('rmode').v !== 'cs');
  for (const id of ['from', 'to', 'ctr', 'span', 'lsF']) if (p[id] !== undefined) $(id).value = p[id];
  for (const id of ['from', 'to', 'ctr', 'span']) tidy(id);
  if (p.step) setStep(Number(p.step));
  else stepFromPoints();
  const mb = s.mode && $('mode').querySelector(`button[data-mode="${s.mode}"]`);
  if (mb && S.mode !== s.mode) mb.click();
  if (s.warm !== undefined) $('warm').value = s.warm;
  if (p.hold !== undefined) {
    $('holdR').value = p.hold;
    $('holdR').oninput();
  }
  $('showCthr').checked = !!p.showCthr;
  $('loudCh').checked = !!p.loudCh && !!p.showCthr;
  if (p.thrMode === 'manual' && p.thr !== undefined) {
    $('thr').value = p.thr;
    $('thr').value = thr(); /* one saved under -128 before 0.8.0's floor: shown as the radio takes it */
    $('auto').checked = false;
    S.keepThr = true;
  } else $('auto').checked = true;
  setThrMode();
  showLvl();
  if (S.channels.length && p.sel) {
    const have = new Set(S.channels.filter((c) => inPath(c.freq)).map((c) => c.index));
    S.sel = new Set(p.sel.filter((i) => have.has(i)));
  }
  if (p.list) S.list = p.list;
  renderChannels();
  markBand();
  stepInfo();
  renderNow();
  save();
  clearTimeout(S.applyT);
  if (running()) {
    S.manual = false;
    (S.mode === 'range' ? startRange : S.mode === 'channels' ? startList : listenTyped)();
  } else if (linked()) {
    sendRx();
    sendRule();
  }
}
const suAsk = (on) => {
  $('suName').classList.toggle('hidden', !on);
  $('suAdd').classList.toggle('hidden', on);
  if (on) {
    $('suIn').value = '';
    $('suIn').focus();
  }
};
$('suAdd').onclick = () => suAsk(true);
$('suNo').onclick = () => suAsk(false);
$('suOk').onclick = () => {
  const name = $('suIn')
    .value.replace(/[\u0000-\u001f]/g, '')
    .trim()
    .slice(0, 16);
  if (!name) {
    $('suIn').focus();
    return;
  }
  const L = S.setups || (S.setups = []),
    at = L.findIndex((x) => x.name.toLowerCase() === name.toLowerCase()),
    x = { name, ...setupNow() };
  if (at >= 0) L[at] = x;
  else if (L.length >= 12) {
    toast('Twelve set-ups are kept: take one out first.');
    return;
  } else L.push(x); /* the same name: the new one in its place */
  suAsk(false);
  renderSetups();
  save();
};
$('suIn').onkeydown = (e) => {
  e.stopPropagation();
  if (e.key === 'Enter') $('suOk').click();
  else if (e.key === 'Escape') suAsk(false);
};
$('suList').onclick = (e) => {
  const x = e.target.closest('[data-sx]'),
    b = e.target.closest('[data-su]');
  if (x) {
    S.setups.splice(Number(x.dataset.sx), 1);
    renderSetups();
    save();
  } else if (b && S.setups[Number(b.dataset.su)]) applySetup(S.setups[Number(b.dataset.su)]);
};
// ---- the settings as a file: to another browser or computer ----
$('setExp').onclick = () => {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify({ kscope: 'settings', page: PAGE, saved: snapshot() }, null, 1)], { type: 'application/json' }));
  a.download = 'kscope-settings-' + new Date().toISOString().slice(0, 10) + '.json';
  a.click();
};
$('setImp').onclick = () => {
  $('setFile').value = '';
  $('setFile').click();
};
$('setFile').onchange = async () => {
  const f = $('setFile').files[0];
  if (!f) return;
  let d = null;
  try {
    if (f.size > 400000) throw new Error('big');
    d = JSON.parse(await f.text());
  } catch (e) {
    d = null;
  }
  if (!d || d.kscope !== 'settings' || !d.saved || typeof d.saved !== 'object') {
    toast('This is not a KScope settings file.');
    return;
  }
  S.impData = cleanSaved(d.saved);
  const n = S.impData.setups.length,
    m = S.impData.marks.length;
  $('impText').textContent = `Replace this browser's settings with the file's (${n} set-up${n === 1 ? '' : 's'}, ${m} marked)? The page loads again.`;
  $('impAsk').classList.remove('hidden');
};
$('impNo').onclick = () => {
  S.impData = null;
  $('impAsk').classList.add('hidden');
};
$('impYes').onclick = () => {
  if (!S.impData) return;
  S.noSave = true;
  clearTimeout(S.saveT);
  try {
    localStorage.setItem(KEY, JSON.stringify(S.impData));
  } catch (e) {
    toast('This browser does not keep settings (private mode?).');
    S.noSave = false;
    return;
  }
  location.reload();
};
const KEY = 'kscope-settings-v1';
function loadSaved() {
  try {
    return JSON.parse(localStorage.getItem(KEY) || 'null');
  } catch (e) {
    return null;
  }
}
function snapshot() {
  // what you chose, as one object: kept in this browser, and the settings file
  const segs = {};
  segs.warm = $('warm').value;
  for (const id of [
    'trace',
    'chOrder',
    'mode',
    'rmode',
    'pts',
    'speed',
    'speedC',
    'act',
    'sqm3',
    'rxm',
    'rxf',
    'rxg',
    'fmSnd',
    'aPath',
    'aRate',
    'marginS',
    'tuneStep',
    'actF'
  ]) {
    const b = $(id).querySelector('button.on');
    if (b) segs[id] = b.dataset.mode || b.dataset.v;
  }
  return {
    segs,
    lsF: $('lsF').value,
    from: $('from').value,
    to: $('to').value,
    ctr: $('ctr').value,
    span: $('span').value,
    step: String(stepV()),
    hold: $('holdR').value,
    list: S.list,
    traceSet: 1,
    speedCSet: 1,
    showCthr: $('showCthr').checked,
    loudCh: $('loudCh').checked,
    autoStart: $('autoStart').checked,
    pinNow: $('pinNow').checked,
    lastListen: S.state.fm ? { fm: S.state.fm } : null,
    recent: S.recent || [],
    smoothOn: $('smoothAnim').checked,
    wfAuto: $('wfAuto').checked,
    marks: [...S.marks],
    skips: S.skips || [],
    thrMode: $('auto').checked ? 'auto' : 'manual',
    thr: thr(),
    sel: S.channels.length ? [...S.sel] : (loadSaved() || {}).sel,
    wfCon: $('wfCon').value,
    aVol: $('aVol').value,
    aClean: $('aClean').checked,
    aFmPause: $('aFmPause').checked,
    fmStepSet: 1,
    setups: S.setups || []
  };
}
function save() {
  // kept in this browser for the next time
  if (S.noSave) return;
  clearTimeout(S.saveT);
  S.saveT = setTimeout(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(snapshot()));
    } catch (e) {
      /* private mode: nothing kept */
    }
  }, 300);
}
(() => {
  const d = document.createElement('div');
  d.style.cssText = 'position:absolute;top:-99px;width:60px;height:40px;overflow-y:scroll;scrollbar-width:thin';
  document.body.appendChild(d);
  document.documentElement.style.setProperty('--sbw', d.offsetWidth - d.clientWidth + 'px');
  d.remove();
})(); /* the scrollbar's width here: the right column keeps it beside the cards, not on them */
const capWrap = (el) => {
  for (const n of [...el.childNodes])
    if (n.nodeType === 3 && n.textContent.trim()) {
      const t = document.createElement('span');
      t.className = 'qt';
      n.replaceWith(t);
      t.appendChild(n);
    }
}; /* the words into a span the stylesheet trims to their capitals */
const CAPS = 'button, .row > label, .chkrow, .mrow';
document.querySelectorAll(CAPS).forEach(capWrap);
new MutationObserver((ms) => {
  for (const m of ms) {
    if (m.target.nodeType === 1 && m.target.matches(CAPS)) capWrap(m.target);
    for (const n of m.addedNodes)
      if (n.nodeType === 1) {
        if (n.matches(CAPS)) capWrap(n);
        n.querySelectorAll(CAPS).forEach(capWrap);
      }
  }
}).observe(document.body, { childList: true, subtree: true }); /* and whatever the script writes later (a button's new words, the lists) */
document.querySelectorAll('.qm').forEach((q) => {
  q.innerHTML = '<svg><use href="#i-q"/></svg>';
  [...q.parentElement.childNodes].forEach((n) => {
    if (n.nodeType === 3 && n.textContent.trim()) {
      const t = document.createElement('span');
      t.className = 'qt';
      n.replaceWith(t);
      t.appendChild(n);
    }
  });
});
// the ? drawn; the words by it in a .qt (trimmed to capitals)
document.querySelectorAll('.qm').forEach((q) =>
  q.addEventListener('click', (e) => {
    e.preventDefault();
    e.stopPropagation();
  })
); /* the ? explains: it does not tick, fold or focus */
{
  const tip = document.createElement('div');
  tip.id = 'qtip';
  tip.className = 'hidden';
  document.body.appendChild(tip); /* one tip for every ?, above everything (a card that scrolls would clip its own) */
  document.addEventListener('mouseover', (e) => {
    const q = e.target.closest('.qm, .hastip[data-tip]'); /* .hastip: a control that says why it is off */
    if (!q) {
      tip.classList.add('hidden');
      return;
    }
    tip.textContent = q.dataset.tip;
    tip.classList.remove('hidden');
    const r = q.getBoundingClientRect(),
      w = tip.offsetWidth,
      h = tip.offsetHeight;
    const x = Math.max(8, Math.min(innerWidth - w - 8, r.left + r.width / 2 - w / 2)),
      y = r.bottom + 8 + h > innerHeight - 8 ? r.top - h - 8 : r.bottom + 8;
    tip.style.left = x + 'px';
    tip.style.top = y + 'px';
  });
}
function pinNow() {
  $('side').classList.toggle('unpin', !$('pinNow').checked);
} /* ⚙: the now card pinned, or scrolling with the rest */
$('pinNow').addEventListener('change', pinNow);
function restore() {
  const v = loadSaved();
  if (!v) return;
  for (const id of ['rxm', 'rxf', 'rxg', 'fmSnd', 'marginS']) {
    const val = (v.segs || {})[id];
    const b = val !== undefined && $(id).querySelector(`button[data-v="${val}"]`);
    if (b) setSeg(id, b);
  }
  for (const id of ['from', 'to', 'ctr', 'span', 'lsF']) if (v[id] !== undefined) $(id).value = v[id];
  for (const id of ['from', 'to', 'ctr', 'span']) tidy(id);
  S.recent = Array.isArray(v.recent) ? v.recent.filter((f) => f > 0).slice(0, 6) : [];
  renderRecent();
  if (v.margin && !(v.segs || {}).marginS) {
    const b = $('marginS').querySelector(`button[data-v="${v.margin}"]`);
    if (b) setSeg('marginS', b);
  } /* settings from a very old page: the margin as a select's value */
  if (v.segs && v.segs.warm) $('warm').value = v.segs.warm;
  if (v.hold !== undefined) {
    $('holdR').value = v.hold;
    $('holdR').oninput();
  }
  S.marks = new Set(Array.isArray(v.marks) ? v.marks.filter((i) => Number.isInteger(i)).slice(0, 1024) : []);
  S.skips = Array.isArray(v.skips) ? v.skips.filter((f) => f > 0).slice(0, 64) : [];
  renderSkips(); /* Skipped: the radio is told again when it stops on one (onState) */
  if (v.thrMode === 'manual' && v.thr) {
    $('thr').value = v.thr;
    $('thr').value = thr();
    $('auto').checked = false;
    S.keepThr = true;
    showLvl();
  } /* Manual as it was; the first Start after a reload keeps it (the same scan going on) */
  $('showCthr').checked = !!v.showCthr;
  $('loudCh').checked = !!v.loudCh && !!v.showCthr;
  $('autoStart').checked = !!v.autoStart;
  $('pinNow').checked = v.pinNow !== false;
  pinNow();
  $('wfAuto').checked = v.wfAuto !== false;
  // the key was renamed once, so that it came on again for everyone; since then as chosen
  $('smoothAnim').checked = v.smoothOn !== false;
  if (v.list) S.list = v.list;
  // settings saved by older pages: the traces Radio and Hold are F4HWN; an Average that was only the old default is Live; Normal for channels
  // that was only the old default is Precise; a trace value that is gone is Live
  if (v.segs && ['radio', 'hold'].includes(v.segs.trace)) v.segs.trace = 'f4hwn';
  if (v.segs && v.segs.trace === 'avg' && !v.traceSet) v.segs.trace = 'live';
  if (v.segs && String(v.segs.speedC) === '1' && !v.speedCSet) v.segs.speedC = '5';
  else if (v.segs && v.segs.trace === 'v041') v.segs.trace = 'live';
  for (const [id, val] of Object.entries(v.segs || {})) {
    if (id === 'warm' || ['rxm', 'rxf', 'rxg', 'fmSnd', 'marginS'].includes(id) || !$(id) || !/^[\w.,-]{1,12}$/.test(String(val))) continue;
    const b = $(id).querySelector(`button[data-${id === 'mode' ? 'mode' : 'v'}="${val}"]`);
    if (b) b.click();
  }
  $('ftRow').classList.toggle('hidden', segVal('rmode').v === 'cs');
  $('csRow').classList.toggle('hidden', segVal('rmode').v !== 'cs');
  if (v.step) {
    let st = Number(v.step);
    const [ra, rb] = rangeInputs();
    if (!v.fmStepSet && st === 25000 && Math.abs(ra - 8800000) < 50 && Math.abs(rb - 10800000) < 50)
      st = 10000; /* FM bc saved with the old 250 kHz: once to its 100 kHz */
    setStep(st);
    S.stepKept = true;
  } /* the step chosen is kept over a reload (set again from Points here, FM bc would come back at 250k and a step chosen by hand would be lost) */
  if (v.wfCon !== undefined && Number.isFinite(Number(v.wfCon))) $('wfCon').value = v.wfCon;
  if (v.aVol !== undefined && Number.isFinite(Number(v.aVol))) $('aVol').value = v.aVol;
  $('aClean').checked = v.aClean !== false;
  $('aFmPause').checked = v.aFmPause !== false;
  S.setups = cleanSetups(v.setups);
  renderSetups();
}
