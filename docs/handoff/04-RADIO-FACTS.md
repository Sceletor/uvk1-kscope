# KScope handoff, part 4: what the radio and the firmware showed

Facts that cost a version each to learn. "Measured" means the owner saw it on his UV-K1; "read" means read
in the firmware's source.

## Measured on the owner's radio

| What | Result |
|---|---|
| A quiet channel while listening (speaker on or off) | -90 .. -94 dBm |
| The same channel in a sweep, Speed Normal | about -115 dBm |
| The same channel in a sweep, Speed Precise | about -98 dBm |
| Listening minus sweep, as the page measures it (VHF and UHF lists alike) | Fast 25 dB, Normal 17 dB, Precise 5 - 6 dB |
| After a station at -31 dBm ends, while still listening | -93 dBm, and it stayed (19 s, once 54 s) |
| A range of 131 points, step 100 kHz, Fast | 0.5 s a sweep |
| A range of 261 points, Precise | 3.2 s a sweep |
| 123 channels, Normal | 0.6 s a sweep |
| 123 channels, Fast, 1.0.0 (the VHF input's channels, then the UHF input's; 13 Dec 2026) | 0.5 s a sweep, 2.1 sweeps a second: about 250 channels a second |
| 123 channels in channel order alone, Fast, a memory pairing VHF and UHF channels (13 Dec 2026, the first build of 1.0.0) | the empty VHF channels about -85 .. -90 dBm, UHF -100 .. -105, jumpy; stops of 0.4 - 2 s on nothing, again after Continue. VHF alone or UHF alone: none. A band change at every step: the level is read before the receiver settles. Since then the VHF input's channels are swept first, then the UHF input's |
| Filter 25k on 435 - 448 MHz, noise | -98 dBm (about -109 with the VFO's filter) |
| Filter 25k in a channel scan | every channel's level up; noisy channels stop the scan; a PMR station stops it on the channels beside it first (12.5 kHz apart) |
| The chip's squelch bit (REG_0C bit 1) during KScope's sweep | never set, also with the radio's Squelch at 0 |
| The FM receiver beside a range that goes past 840 MHz | drops at each sweep (not up to 717 MHz); not looked into yet |
| The radio's own spectrum, 128 points, 100 kHz, 435 - 448 MHz | three humps the page's Live trace drew as flat noise |

**The sweep reads low** because the level is still rising when it reads, soon after tuning. The speaker is
not the cause (the same with squelch Off) and the gain is not (the listening level is the same, about -97 dBm,
with Gain Max and with Gain Auto). So Fast reads lowest and Precise closest.

What follows from it:

- A threshold learned from the sweep is under the noise the radio hears while listening: a stop does not
  end by itself. Pages 0.50 - 0.52 worked around it; app 0.18 adds the difference to the threshold while it
  listens.
- The dBm numbers on the spectrum depend on Speed.
- Weak stations are harder to catch at Fast.

## Read in the F4HWN firmware (the fork for the UV-K1)

- **Reading the level** (its spectrum): wait for the glitch indicator under 200 (at most 50 polls), throw one
  RSSI read away, keep the next. KScope does the same.
- **Its spectrum sweeps with no wait on a point**, both ways in turn, and draws: up at once and down by half
  a sweep; over 128 points 128 slots, down by a quarter; 128 columns, each with its two neighbours; the scale
  from the weakest reading to 5 dB over the strongest, half linear and half square root; a dotted peak line
  held 15 redraws. The page's Trace F4HWN follows this.
- **Filters** (REG_43) on the UV-K1: 25k 0x3028, 12.5k 0x4048, 6.25k 0x2058, AM 0x345C. KScope's are the
  same. Its spectrum writes 0x3628 for steps of 15 kHz and more (RX filter 5 in app 0.17).
- **Its channel scanner** takes the level only as a first look (a common noise floor that falls at once and
  rises by 1/8; 8 dB over it; a second read 350 µs later near the limit). Then the radio's squelch decides:
  the level, the noise and the glitches, with calibrated thresholds, one set under 174 MHz and one over, by
  the Squelch setting. A real FM signal quietens the noise; noise does not. That is why it can scan channels
  on the 25k filter and KScope cannot.
- **The dBm correction** is a table by band (default -15, -16, -10, -4, -7, -6, -1 dB), kept in the radio's
  settings; `rssi_dbm()` uses the RX VFO's band.
- `set_agc(false)` fixes the gain at table step 3.

## Read in another firmware's spectrum

- In its channel mode it adds 20 dB to every channel from 350 MHz up, so one threshold fits VHF and UHF.
- Its automatic threshold is the strongest reading of the first sweep + 4 dB: what is loud from the start
  never stops the scan. The page's "Ignore channels noisy from the start" is this idea, a channel at a time.
- A key flattens the spectrum: each point raised to the strongest. The idea "dB over each point's noise"
  (AUDIT.md, after 1.0) is this, automatic.

## What did not work, and why

| Tried | Result |
|---|---|
| App 0.16: stop only if the chip's squelch opens within 40 ms | Nothing stopped: the bit is not set during the sweep |
| Page 0.48: Filter Auto = 25k for channels | Noisy channels and neighbours stopped the scan |
| Page 0.44: Trace Average by default | A new station looked weaker, then "jumped" when listening; now Live |
| Page 0.46: a Trace choice that drew as 0.41 | No use beside Live; removed in 0.47 |
| Page 0.51: a stop ends under threshold + the measured difference | With Fast and a big Margin it cut real stations; 0.52 uses the channel's own noise |
| A channel warm-up of 2 sweeps | A tenth of a second: a noisy channel still stopped on the first pass; now 2 s and 10 sweeps |
