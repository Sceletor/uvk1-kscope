// random commands and keys at KScope: no fault, the stack holds
const path = require('path'), fs = require('fs'), WEB = process.env.WEB || '../uvk1-app-bench/web';
for (const f of ['cpu.js', 'flash.js', 'emu.js', 'air.js']) require(path.join(WEB, f));
require(path.join(WEB, 'firmware.js'));
const { Radio, KEYS } = globalThis.RadioEmu, { Flash, parseApp } = globalThis.ExtFlash, { Air } = globalThis.VirtualAir;
let minStack = 1e9, faults = 0;
for (let run = 0; run < 6; run++) {
  const flash = new Flash(); flash.install(parseApp(new Uint8Array(fs.readFileSync('app/KScope-PC.app'))));
  const air = new Air(); for (let i = 0; i < 6; i++) air.add({ freq: 43000000 + Math.floor(Math.random() * 1000000), dbm: -60 - Math.random() * 50, kind: 'carrier' });
  const inq = []; let open = true;
  const env = { flash, air, serial: { ctl: () => 1 | (open ? 2 : 0), read: (p, n) => new Uint8Array(inq.splice(0, n)), write: () => open },
    channels: Array.from({ length: 20 }, (_, i) => ({ index: i * 3, freq: 43000000 + i * 25000, name: 'CH' + i, list: i % 3 })), listNames: [], timing: 'cycles',
    vfo: { rx: 43450000, power: 2, modulation: 0, bandwidth: 0 }, model: 'k1', callsign: 'LZ1AA', txAllowed: () => true, log: () => {} };
  const R = new Radio(globalThis.FW, env); R.launch(0);
  const frame = (t, p) => { let s = (t + p.length) & 255; for (const x of p) s = (s + x) & 255; inq.push(0xAB, 0xCD, t, p.length, ...p, s); };
  for (let k = 0; k < 120 && !R.error && R.mode === 'app'; k++) {
    const r = Math.random();
    if (r < 0.6) { const t = 1 + Math.floor(Math.random() * 24), n = Math.floor(Math.random() * 20); frame(t, Array.from({ length: n }, () => Math.floor(Math.random() * 256))); }
    else if (r < 0.7) inq.push(...Array.from({ length: 30 }, () => Math.floor(Math.random() * 256)));     // garbage
    else if (r < 0.8) open = !open;
    else if (r < 0.9) { const keys = ['MENU', 'STAR', 'UP', 'DOWN', '1']; R.key = KEYS[keys[Math.floor(Math.random() * keys.length)]]; R.run(R.T + 100, 1e9); R.key = 19; }
    R.run(R.T + 50 + Math.random() * 400, 1e9);
  }
  if (R.error) faults++;
  minStack = Math.min(minStack, R.minSp - R.ramEnd);
}
console.log(`6 runs of random commands, garbage, plugging and keys: faults ${faults}; least stack left ${minStack} bytes`);
