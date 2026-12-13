// Every screen of KScope-PC (the radio app), taken in the UV-K1 app bench with no browser: tools/doc/screens.json = { name: [1024 bytes] }.
// make_pics.py draws the documents' pictures from it. Run both when a screen changes.
//   WEB=../uvk1-app-bench/web node tools/doc/capture.js        (the app built first: bash app/build.sh)
const path = require('path'), fs = require('fs');
const REPO = path.join(__dirname, '..', '..'), WEB = process.env.WEB || path.join(REPO, '..', 'uvk1-app-bench', 'web');
const APP = process.env.APP || path.join(REPO, 'app', 'KScope-PC.app'), OUT = process.argv[2] || path.join(__dirname, 'screens.json');
for (const f of ['cpu.js', 'flash.js', 'emu.js', 'air.js']) require(path.join(WEB, f));
require(path.join(WEB, 'firmware.js'));
require(path.join(REPO, 'web', 'protocol.js'));
const { Radio, KEYS } = globalThis.RadioEmu, { Flash, parseApp } = globalThis.ExtFlash, { Air } = globalThis.VirtualAir, P = globalThis.KScopeProtocol;

// the timer, the ADC and the DMA of the sound over USB (the model of tests/test_audio.js)
const REG = { CR2: 0x40012408, CCR: 0x40020008, CNDTR: 0x4002000C, CMAR: 0x40020014, T_CR1: 0x40000400, T_ARR: 0x4000042C };
function dmaModel(r, sample) {
  const m = r.mem, st = { n: 0, pos: 0, next: 0, on: false, base: 0 };
  const live = () => (m.r32(REG.T_CR1) & 1) && (m.r32(REG.CCR) & 0x25A1) === 0x25A1 && (m.r32(REG.CR2) & 0x1E0100) === 0x180100;
  let busy = false;
  m.writeHooks.push([REG.T_CR1, REG.T_CR1 + 3, (adr, n, v) => { if (!(v & 1)) st.on = false; }]);
  m.readHooks.push([REG.CNDTR, REG.CNDTR + 3, () => {
    if (busy) return;
    if (!live()) { st.on = false; return; }
    if (!st.on) { busy = true; st.n = m.r32(REG.CNDTR); busy = false; st.on = true; st.pos = 0; st.next = r.T; st.base = m.r32(REG.CMAR); }
    const period = (m.r32(REG.T_ARR) + 1) / 48000;
    while (st.next <= r.T) { const v = Math.max(0, Math.min(4095, sample(st.next))); m.write(st.base + 2 * st.pos, Uint8Array.from([v & 255, v >> 8])); st.pos = (st.pos + 1) % st.n; st.next += period; }
    m.w32(REG.CNDTR, st.n - st.pos);
  }]);
  return st;
}

const CH = [[0, 14550000, 'SIMPLEX'], [1, 43350000, 'KARDZHALI'], [2, 43450000, 'KCHAT'], [3, 43887500, 'R82 PLOVDIV'], [5, 44600625, 'PMR 1'], [6, 44601875, 'PMR 2']];
function start(o = {}) {
  const flash = new Flash(); flash.install(parseApp(new Uint8Array(fs.readFileSync(APP))));
  const air = new Air(), sig = {};
  for (const [f, dbm] of [[43350000, -71], [43450000, -86], [43887500, -97]]) sig[f] = air.add({ freq: f, dbm, kind: 'carrier' });
  const inq = [], t = { states: [], sig };
  const parser = new P.Parser((type, p) => { const f = P.decode(type, p); if (f.kind === 'state') t.states.push(f); });
  parser.onAudio = () => {};
  const channels = Array.from({ length: 40 }, (_, i) => { const c = CH.find((x) => x[0] === i); return c ? { index: i, freq: c[1], name: c[2], list: 1 } : { index: i, freq: 43300000 + i * 2500, name: 'CH ' + (i + 1), list: 1 }; });
  const env = { flash, air, serial: { ctl: () => (o.host === false ? 1 : 3), read: (p, n) => new Uint8Array(inq.splice(0, n)), write: (p, b) => { if (o.host === false) return false; parser.push(b); return true; } },
    channels, listNames: ['ROAD', 'RPT'], timing: 'cycles', cycleMs: 0.002, vfo: { rx: 43450000, power: 2, modulation: 0, bandwidth: 0 }, model: 'k1', callsign: 'LZ1AA', txAllowed: () => true, log: () => {} };
  const r = new Radio(globalThis.FW, env); t.r = r; r.regs[0x30] = 0xBFF1;
  dmaModel(r, (T) => 2048 + Math.round(600 * Math.sin(2 * Math.PI * 1000 * T / 1000)));
  r.launch(0);
  t.send = (bytes) => inq.push(...bytes);
  t.wait = (ms) => { for (let d = 0; d < ms; d += 1000) { if (o.host !== false) t.send(P.frame(P.C.ALIVE)); const end = r.T + Math.min(1000, ms - d); while (r.T < end && !r.error) r.run(Math.min(end, r.T + 2), 1e7); } };
  t.key = (k) => { r.key = KEYS[k]; t.wait(120); r.key = 19; t.wait(300); };
  t.wait(300); if (o.host !== false) { t.send(P.cmd.hello()); t.wait(600); }
  return t;
}
const shots = {}, snap = (key, t) => { shots[key] = Array.from(t.r.lcd); if (t.r.error) throw new Error(key + ': ' + t.r.error); console.log(key.padEnd(16), t.states.length ? t.states.at(-1).mode + (t.states.at(-1).paused ? ' paused' : '') : '-'); };
const allChannels = (t, name) => { const bits = new Array(64).fill(0); for (let i = 0; i < 5; i++) bits[i] = 255; t.send(P.frame(P.C.LIST_CLEAR !== undefined ? P.C.LIST_CLEAR : 3)); t.send(P.cmd.listSel(0, bits)); t.send(P.cmd.listSel(64, new Array(64).fill(0))); t.send(P.cmd.listStart(1, 40, false, name)); };

{ const t = start({ host: false }); t.wait(1500); snap('waiting', t); }
{ const t = start(); snap('connected', t); }
{ // a range: 430 - 440 MHz, 25 kHz; nothing stops it (the rule: only show)
  const t = start(); t.send(P.cmd.rule(-120, 2, 20, 0)); t.send(P.cmd.range(43000000, 2500, 401, 1)); t.wait(3000); snap('range', t);
  t.key('MENU'); t.wait(400); snap('range_paused', t);
}
{ // the memory channels of a scan list
  const t = start(); t.send(P.cmd.rule(-120, 2, 20, 0)); allChannels(t, 'LIST 1 ROAD'); t.wait(2600); snap('channels', t);
  t.send(P.cmd.rule(-90, 0, 20, 0)); t.wait(2500); snap('listen', t);                      // it stops on KARDZHALI and listens
}
{ const t = start(); t.send(P.cmd.rule(-90, 0, 20, 0)); t.send(P.cmd.range(43000000, 2500, 401, 1)); t.wait(600); t.send(P.cmd.listen(43450000, false)); t.wait(1200); snap('stay', t); }
{ // listening, the sound to the computer
  const t = start(); allChannels(t, 'LIST 1 ROAD'); t.send(P.cmd.rule(-90, 0, 20, 0)); t.wait(2500); t.send(P.cmd.audio(2, true, false, true)); t.wait(1500); snap('listen_usb', t);
}
{ // the FM receiver beside a sweep of the FM band; then the sweep paused from the page (the Audio view does that)
  const t = start(); t.send(P.cmd.rule(-120, 2, 20, 0)); t.send(P.cmd.range(8750000, 10000, 206, 1)); t.wait(600); t.send(P.cmd.fm(1054)); t.wait(2500); snap('fm', t);
  t.send(P.cmd.pause()); t.wait(600); snap('fm_paused', t);
}
fs.writeFileSync(OUT, JSON.stringify(shots));
console.log(OUT);
