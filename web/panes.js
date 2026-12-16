// KScope page, part 9 of 11: cards that fold and the panes' sizes, remembered.
// The parts are plain scripts that share the page's top-level names (no build step); index.html loads them in
// this order: core, link, frames, scan, draw, mouse, controls, audio, panes, store, start.
// ---- cards that fold, remembered ----
const FOLD = 'kscope-folds-v1';
const folds = (() => {
  try {
    return JSON.parse(localStorage.getItem(FOLD) || '{}');
  } catch (e) {
    return {};
  }
})();
document.querySelectorAll('.fold').forEach((c) => {
  if (folds[c.dataset.fold]) c.classList.add('collapsed');
  c.querySelector('h3').addEventListener('click', (e) => {
    if (e.target.closest('button, input, select, a, label, .seg, .lvlwrap, .thrval, .mg, .qm')) return; /* the controls in a title stay controls */
    c.classList.toggle('collapsed');
    folds[c.dataset.fold] = c.classList.contains('collapsed');
    try {
      localStorage.setItem(FOLD, JSON.stringify(folds));
    } catch (er) {
      /* */
    }
    if (c.dataset.fold === 'spec' && !folds.spec) size();
  });
});
// ---- the panes: drag the splitters; remembered ----
const LAY = 'kscope-layout-v1';
const AH0 = () => Math.round(Math.max(90, Math.min(220, (window.innerHeight - 56) * 0.15))); /* Activity's height: a share of the window, unless dragged */
dragSplit($('swSplit'), (dx, dy, st) => {
  const ph = $('pic').clientHeight;
  S.ratio = Math.max(0.2, Math.min(0.88, (st.sh + dy) / ph));
  size();
});
$('swSplit').ondblclick = () => {
  S.ratio = 0;
  size();
  saveLay();
};
$('resetPanes').onclick = () => {
  S.ratio = 0;
  S.ahSet = false;
  setAh(AH0());
  document.documentElement.style.setProperty('--rw', '370px');
  saveLay();
  size();
  $('menu').classList.add('hidden');
};
const RW_MIN = 370; /* the side rail's narrowest (1.0.1, it was 340): Step's six columns and Frequency's six steps at their full size */
const setAh = (h) => {
  S.actH = Math.round(h);
  document.documentElement.style.setProperty('--ah', S.actH + 'px');
};
(() => {
  try {
    const v = JSON.parse(localStorage.getItem(LAY) || '{}');
    if (v.rw) document.documentElement.style.setProperty('--rw', Math.max(RW_MIN, Math.min(560, v.rw)) + 'px'); /* a narrower one saved before 1.0.1: 370 */
    if (v.sr) S.ratio = v.sr;
    S.ahSet = !!v.ah;
    setAh(v.ah || AH0());
  } catch (e) {
    setAh(AH0());
  }
})();
const saveLay = () => {
  try {
    localStorage.setItem(
      LAY,
      JSON.stringify({
        rw: parseInt(getComputedStyle(document.documentElement).getPropertyValue('--rw')) || 370,
        ah: S.ahSet ? S.actH : undefined,
        sr: S.ratio || undefined
      })
    );
  } catch (e) {
    /* */
  }
};
function dragSplit(el, onMove) {
  el.addEventListener('mousedown', (e) => {
    e.preventDefault();
    el.classList.add('on');
    const x0 = e.clientX,
      y0 = e.clientY,
      st = {
        rw: parseInt(getComputedStyle(document.documentElement).getPropertyValue('--rw')) || 370,
        ah: S.actH || AH0(),
        sh: parseFloat(spec.style.height) || 0
      };
    const mv = (ev) => onMove(ev.clientX - x0, ev.clientY - y0, st),
      up = () => {
        el.classList.remove('on');
        window.removeEventListener('mousemove', mv);
        window.removeEventListener('mouseup', up);
        saveLay();
      };
    window.addEventListener('mousemove', mv);
    window.addEventListener('mouseup', up);
  });
}
dragSplit($('vsplit'), (dx, dy, st) => {
  document.documentElement.style.setProperty('--rw', Math.max(RW_MIN, Math.min(560, st.rw - dx)) + 'px');
  size();
});
dragSplit($('hsplit'), (dx, dy, st) => {
  S.ahSet = true;
  setAh(Math.max(80, Math.min(window.innerHeight - 420, st.ah - dy)));
});
$('vsplit').ondblclick = () => {
  document.documentElement.style.setProperty('--rw', '370px');
  size();
  saveLay();
};
$('hsplit').ondblclick = () => {
  S.ahSet = false;
  setAh(AH0());
  saveLay();
};
window.addEventListener('resize', () => {
  if (!S.ahSet) setAh(AH0());
});
document.addEventListener('keydown', (e) => {
  if (document.querySelector('.kg-back')) return; /* the guide is open: its keys are its own (Esc closes it; Space and the arrows read it) */
  if (e.key === 'Escape') {
    help(false);
    $('menu').classList.add('hidden');
    return;
  }
  if (e.target.closest('input, select, textarea') || e.ctrlKey || e.metaKey || e.altKey) return;
  if (e.key === ' ' && !e.target.closest('button, a, summary') && !$('go').disabled) {
    e.preventDefault();
    $('go').click();
    return;
  }
  if ((e.key === 'ArrowUp' || e.key === 'ArrowDown') && S.scan) {
    e.preventDefault();
    const d = (e.key === 'ArrowUp' ? 1 : -1) * (e.shiftKey ? 5 : 1);
    $('thr').value = Math.max(THR_MIN, Math.min(THR_MAX, thr() + d));
    $('auto').checked = false;
    setThrMode();
    showLvl();
    fitY();
    drawSpec();
    clearTimeout(S.keyT);
    S.keyT = setTimeout(sendRule, 250);
  }
  if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && S.mode === 'freq') {
    e.preventDefault();
    tune(e.key === 'ArrowLeft' ? -1 : 1);
    return;
  }
  if ((e.key === 'ArrowLeft' || e.key === 'ArrowRight') && S.scan && S.scan.kind === 'range') {
    e.preventDefault();
    const [a, b] = rangeInputs(),
      sh = Math.round((b - a) / 4) * (e.key === 'ArrowLeft' ? -1 : 1);
    setRange(a + sh, b + sh, false);
  } /* a quarter of the view */
});
