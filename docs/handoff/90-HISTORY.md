# KScope history notes, pages 0.22 - 0.53 (the old single handoff file)

Kept for the detail and the owner's decisions. The current state is in the numbered parts beside this file;
where the two differ, the parts win. Names in the 0.44 - 0.46 notes below (`radioY`, `S.rpk`, Hold, Trace 0.41)
no longer exist: 0.47 replaced them (`f4Y`, `S.pkq`, Trace F4HWN).

Written at the end of the build session on 30 November 2026, updated for pages 0.22 - 0.53 and app 0.17 on 1 December 2026, to carry the work into a new session.
Conversation with the owner (Georgi, LZ, Plovdiv) is in Bulgarian; all code, product text, documents and
posts are in English. He wants: analysis and pictures before changes, a plan agreed before building,
short direct answers, everything tested before delivery, versioned deliverables, and a clear report of
what was and was not done. "давай" = go ahead.

## What KScope is

A scanner for the Quansheng UV-K1 on the F4HWN Fusion firmware (v7.0.0, app API level 4): a small app on
the radio (`app/`) that sweeps frequencies or memory channels with the BK4819 and plays broadcast FM on the
BK1080, and a web page (`web/`) that talks to it over USB serial (Web Serial, Chrome / Edge) and draws a
spectrum, a waterfall and an activity list. Apache-2.0. Repository: `dobrishinov/uvk1-kscope` (not yet
pushed; GitHub Pages for `web/`, a Release with the .app, Actions build + test).

## Versions now

- Radio app **0.17**: `KScope-0.17.app`, 4036 of 4096 bytes of code (**60 free**), 3420 bytes of assets. 0.17 =
  0.15 + RX filter 5 (0x3628, F4HWN's spectrum for steps of 15 kHz and more). 0.16 (a stop waiting for REG_0C bit 1,
  the chip's squelch) was taken back: on the radio the bit is not set during the sweep, nothing stopped. 0.15 =
  0.14 + Skip in a channel scan skips every channel on that frequency (the stored channel index went). 0.14 =
  0.12 + LIST_START turns the FM chip off + STOP shortened. (0.13 was an experiment - PAUSE with a byte turned
  the main receiver off beside the FM chip - which made no difference on the radio and was taken out.)
  The four screens and a small library are code blobs in the assets, copied to the stack and run there
  (as KChat does). Anything more on the radio needs code moved into assets first.
- Page **0.53** (no build step; open `web/index.html` or serve the folder). 0.22 is a new layout, 0.23 one control height, 0.24 Skipped kept
  and Activity's live row, 0.25 skipped channels stay skipped (with app 0.15), Disconnect keeps its panel, 0.26 waits for KScope to
  answer before Ready and loads the channels then (the radio switched on later), Disconnect really closes, 0.27 the owner's look list (Clear chip, ⚙ unpin the now card, BANDS, ▲ ▼ by
  the dBm scale, a red light for the FM chip), 0.28 small fixes, 0.29 one live tag, no "chip" on screen, short settings with ?, the scrollbar off the cards,
  0.30 type proposal C, ? tips, Frequency without the Signal view, the history by receiver, 0.31 the settings panel from the bar and the
  ? audit, 0.32 the ? drawn and a phone's top bar on one row (CHANGELOG). 0.33 / 0.34 the compact now card
  (always), a channel's ▶ like Frequency (the warm-up's sweeps, then it listens), FM STATIONS in the now card. 0.35 - 0.38 narrow screens and a phone; 0.39 no page zoom on a phone, one green
  line where it listens, the listened bar follows its level, ⚙ Smooth animation (`S.view` glides to `S.cur`;
  the numbers drawn are the readings, whole). 0.40: nothing green on the waterfall, a phone's Activity taller; 0.41 its arrow
  on the right when closed, Smooth animation saved as `smoothOn` (on). 0.42 (from armel): the waterfall a pixel a column, the
  strongest of its points (`wfData` keeps 180 rows of readings, `wfBuild` on a new width); the floor followed
  slowly (`S.floorF`); a rise drawn at once, a fall gliding. 0.41 is kept as "version 1" to go back to.
  0.43: the waterfall's columns centred on the spectrum's points (X(k)), the ends clipped. 0.44: ⚙ Trace
  (`feed` keeps `S.disp` per point: live / avg / hold; `target()` adds Hold's 3-point smoothing; the glide follows it). 0.45: Hold became Radio (F4HWN's picture:
  `radioY()` the scale each sweep, `squeeze` / `unsqueeze` in `Y` / `dbAtY`, the fill, `S.rpk` the falling peak line). 0.46 added Trace 0.41; 0.47 took it out again
  and renamed Radio to F4HWN, closer to spectrum.c: `S.slot` (over 128 points), `target()` builds `S.f4col` (128
  columns, smoothed), `f4Y()` the scale from the readings, `Y` clamps, `f4peak()` the peak line by time (`S.pkq`). 0.48: Filter Auto (`autoFilter()`, sent by `sendRx()` at
  every start) and Ignore channels noisy from the start (`loudCh`: no cap, `S.npk` the loudest of a channel's noise). 0.49: channels' Auto filter = VFO's,
  a receiver change restarts the scan, a channel warm-up of 10 sweeps and 2 s with the thresholds sent first, bars clamped. 0.50: Trace Live by default;
  `onState` sends Continue when a stop's level stays 12 dB under its peak for Carry on (`S.lpk`, `S.lowT`). 0.51:
  `calibrate()` at the warm-up's end (`S.loff` = listening - sweep level), the stop also ends at its noise as heard listening (0.52: base or floor + `S.loff` + 4 dB);
  channels Precise by default; `S.ruleHold` keeps the rule back until the thresholds and the calibration are done.
  The protocol's frames did not change; SKIP in a channel scan now covers every channel on the frequency.

## Layout

- `app/`: `kscope_app.c` (main loop, commands, sweeps, listening, FM player), `kscope.h` (state, enums),
  `scr_idle.c`, `scr_range.c`, `scr_list.c`, `scr_listen.c` (screen blobs), `blob_lib.*`,
  `gen_assets.py` (texts and blobs into assets), `build.sh`, `sdk/` (from uvk1-thermo), `screens/`.
- `web/`: `index.html`, `kscope.css`, `kscope.js` (the page), `protocol.js` (frames), `demo.js` (a made-up
  radio answering the protocol). `kscope.css` was written anew in 0.22 (tokens on top, then by area: buttons,
  top bar, shell, now bar, picture, Activity, controls, help; the small-window rules last): add to its area,
  not as a new layer at the end (the 0.4 - 0.21 layers overrode the mobile rule and broke it).
- `tests/`: `test_kscope.js` (the app in the uvk1-app-bench emulator over serial), `fuzz_kscope.js`
  (random commands, garbage, cable in / out, keys: no fault, stack checked), `e2e_radio.py` (the page and
  the real app in one browser through a Web Serial stand-in with a 256-byte ring), `e2e_page.py` (the page
  with the demo).
- `docs/`: `PROTOCOL.md` (every frame), `TESTING.md` (what to try on a real radio, by version),
  `HANDOFF.md` (this), `images/`. `CHANGELOG.md` has every version.

## Build and test

```
bash app/build.sh                                   # arm-none-eabi-gcc, prints code / asset bytes
WEB=../uvk1-app-bench/web node tests/test_kscope.js
WEB=../uvk1-app-bench/web node tests/fuzz_kscope.js
python3 tests/e2e_radio.py --bench ../uvk1-app-bench/web --chrome <chrome> [--shots <dir>]
python3 tests/e2e_page.py --chrome <chrome>
```

The e2e tests need Playwright. A clean unzip builds the identical .app (checked at every delivery).

## Protocol in short (docs/PROTOCOL.md has it all)

Frames `AB CD type len payload sum`. Page → radio: HELLO 01 (answered by STATE; sent every 2 s, it also
keeps the link), RANGE 02, LIST_ADD 04, LIST_START 05, CHANNELS 06, RULE 07 (threshold, action 0 listen /
else no stop, carry on in 0.1 s, 255 never), LISTEN 08, RESUME 09, SKIP 0A, PAUSE 0B, SQ 0D (0 auto, 1 open,
2 off), ALIVE 0E, THR 0F (per-channel thresholds), UNSKIP 11, STOP 12, RX 14 (mode, filter, gain), FM 15
(the FM chip plays a station beside the sweep, 0 = off), FMCH 16 (the radio's 48 saved FM stations: read /
write and save). Radio → page: POINTS 82, CHANNEL 83, STATE 84 (mode, paused, frequency, level, stay,
version 12, the tone detector's REG_68/69/6A, the FM station), END 86, LISTNAME 87, SKIPPED 88, FMCH 89.
Unused now: 03, 0C, 10, 13 (kept for old pages), 81, 85.

## What the radio app does

Sweeps a range (up to 9000 points, four interlaced passes past 128) or up to 1024 memory channels (read
once, sorted by frequency); 18-630 and 840-1300 MHz with the VHF / UHF input switched like the firmware.
Stops on a signal over the threshold and listens (the amplifier opens and closes the audio: the
click-free way on the radio), squelch auto / open / off, skips (channels without limit, 32 range
frequencies), receiver mode FM / AM / USB, filter VFO / 25 / 12.5 / 6.25 kHz, fixed gain steps (all put
back at exit), the CTCSS / DCS detector read while listening. The FM chip plays beside the sweep (no stops
while it plays), muted while it retunes, off when the computer goes away or at STOP. Keys: M pause /
continue, F skip, EXIT stop. Screens: waiting, connected, range (with the FM station on the TO line),
channels, listening.

## What the page does (0.53)

The page fills the window on a computer (no page scroll); under 900 px it is one column that scrolls: the
spectrum first, then the now card, Scan, Receiver, Threshold, Activity (0.37). Touch (0.38, `TOUCH`, class
`touch` on html): a tap listens; no zoom, no scale or line dragging, no long-press centring, no hover cards.

- Top bar: KScope, the connection, Connect radio / Disconnect, Try without a radio / Stop demo (Connect is
  hidden during the demo), the FM station (green, while the chip plays), the sweep's points and speed, the
  noise, ⚙ (Start the latest scan when connected,
  waterfall colours from the noise floor, Smooth animation, Export the activity, Reset the pane sizes, GitHub).
- Left: the **picture** (spectrum over waterfall, a splitter between them; the toolbar: range, undo, redo,
  freeze, clear, ?; "Connect your radio" / "Ready" on a dark panel over it before a scan; the mouse hints
  under it), **Activity** (its height by the splitter under the picture).
- Right: the **now card**, which stays while the cards under it scroll in their own area: one height in every
  state (the state as a badge and the tone; the frequency large and the name; a level bar; one line of text;
  the FM chip shown the same way; then Squelch or, where broadcast FM is, "Receiver: Main | FM chip";
  Continue / Skip or, for the FM chip, Prev / Stop / Next; under them **Skipped** (only when something is:
  chips, a click listens there, × stops skipping it, Clear; kept in the browser); under a line Start / Pause /
  Resume, or Listen / Pause / Resume in Frequency). Under it, scrolling: **Scan** (Range: the range first in two tall boxes, "From - To |
  Center ± width" as a small switch, 12 bands between two lines, Points, Step as buttons with "N points across
  W" and the ones over 9000 points greyed, Speed; Channels: groups, a search with ✕, ticks, the list, Speed;
  Frequency: a large entry with − / + and a tuning step, the last 6 frequencies used, × / Clear),
  **Receiver** (mode, filter, gain; the radio's FM stations in the FM band), **Threshold** (Auto | Manual,
  the value, the slider with the noise, Over noise +6 - +20 dB, for Channels each its own; When a signal is
  over it: Listen / Note it / Ignore, Carry on, Warm-up). At 340 px with a wide font nothing runs out of a card
  (every segment in a row fills it and shrinks).
- Picture: dBm numbers in the margin and "dBm" once; peak hold; the threshold line (drag); drag across to
  zoom, wheel zoom, right click centers, undo / redo, freeze, clear; band brackets (FM 64-108 in orange); the
  channel names light; the card under the pointer turns at the edges; the waterfall with a pointer line, a
  click listens, time marks in its margin. Frequency (0.30): no Signal view any more - the spectrum around the typed
  frequency (Range's ± Width, From / To and Center both filled), LISTEN with stay; − / + inside it only move the listening.
- Keys: Space Start / Pause / Resume; ← → the view a quarter (Frequency: tune a step); ↑ ↓ the threshold
  (Shift 5 dB); Esc closes the help or the menu.
- A Manual threshold stays when the view zooms or moves; Start goes back to Auto.
- The FM chip plays only beside a range: a channel scan turns it off (the page first, and the app 0.14 at
  LIST_START; beside the FM chip the app stops on nothing); in a channel scan broadcast channels go to the main
  receiver; after a restart the FM station comes back only into a range that holds it.
- The link: Connect (or the cable back) sends HELLO only; KScope's first STATE brings the rest (channels once,
  the rule, squelch, receiver, FM stations: appUp). Three HELLOs unanswered (6 s): KScope is not running
  (appGone): "Start KScope on the radio", Start greyed; back: a running scan carries on. Disconnect cancels the
  reader before close() (Web Serial refuses to close a locked port).
- Type (0.30): card title 15 bold; a caption over a block 11 px, 600, CAPITALS, .08em, faint (RANGE, BANDS,
  SWEEP, ON A SIGNAL, RECENT, FM STATIONS, the table's head), 1 - 2 words; a row's label 13 px, Sentence case,
  one line (78 px); a field's own name (From, To) 11.5 px Sentence case; buttons 13 px; notes 12 - 12.5 px.
  A ? (.qm, data-tip) shows one floating tip (#qtip) above everything. Rule: descriptions go into a ?, live
  values stay as a card's subtitle; a ? only where the word does not say it and no block ? covers it.
- Remembered in the browser: every choice (also the Threshold's Auto / Manual and value, Activity's filter),
  folded cards, the pane sizes (`kscope-layout-v1`: rw, ah, sr), the recent frequencies and Skipped
  (`kscope-settings-v1`). Not kept: Activity's rows, the spectrum's zoom.
- Skipped and the radio: the radio's list (32 range frequencies, exact; channels 255) goes when its KScope
  starts again; the page skips a stop on one of its own at once (one SKIP a stop) and leaves Noted ones there
  out. SKIP with a frequency would fit only with the app's last 32 bytes: not done. The connection comes back by itself (the radio's KScope
  restarted, or the cable back in a port allowed before).

## Decisions the owner made (keep them)

- Audio: the amplifier switches the audio (tested click-free on the radio); no "keep amplifier on".
- One common threshold line on channels by default; per-channel thresholds only as an option.
- No automatic station "preview" for FM; Prev / Next only, greyed when no other station is over the threshold.
- FM band drawn 64-108 MHz (he hears the chip at 64), pale orange.
- "Center" spelling in this app. English product text, capitals on labels and buttons.
- Turbo mode and FM station maps stay ideas for later (README "Ideas for later").
- 0.22 (this session): the window-filling layout; left: Spectrum, Activity; right: the now card (pinned,
  Start / Pause at its bottom under a line), Scan, Receiver, Threshold, Skipped (the Threshold was tried wide
  under the spectrum and went back); the FM chip shown like listening (not green digits); "Receiver: Main |
  FM chip" (a switch, in Squelch's place) only where broadcast FM is; Stop stays beside Main (Stop: the chip
  off and the sweep goes on; Main: the station on the main receiver, it stops there); the green FM chip in the
  top bar (removed, then wanted back); "Try without a radio"; Continue green (amber only for Start / Pause);
  Frequency: Pause / Resume, not Stop; a gear for the menu; Range: the range first in tall boxes as Frequency's
  entry (option B of two shown), the small From - To | Center switch, the bands under it with a line before and
  after; Skipped under the now card with Recent's chips; 0.23: one height for the controls (32: segments, fields, Step,
  bands, the groups bar; 28 small / icon buttons in a title; 36 the now card's buttons; 46 the big ones; `--ctl`);
  ± Width a plain box (no pick-list arrow); 0.24: Skipped under the now card's buttons and kept, the Manual
  threshold kept, Activity's live top row ("Listening now") and lengths in s / min / h; 0.25: Skip goes by frequency in a channel scan
  (app 0.15), skipped channels kept at 255 in every threshold frame, Skipped three rows with Clear under its word; the FM chip's bubble "… MHz · FM chip" / the level (no "(main receiver)"); the main-receiver-off experiment made no difference
  and went (page and app); the controls under the now card scroll in their
  own rounded area (the now card outside it); Prev / Next with drawn arrows
  (not "Prev Ch"); Step as buttons; a Manual threshold kept on zoom and move (the open question from 0.21);
  the spectrum / waterfall splitter and the waterfall's time marks; no FM chip in the top bar; the demo as a
  top-bar button; one "?" (over the picture). Offered and not chosen: the peak hold in another colour (it
  stays amber).

## Open items / next steps

1. The owner tests page 0.53 + app 0.17 on the radio (docs/TESTING.md, the 0.16 - 0.53 rows).
   Open: the FM receiver drops each sweep when the range goes past 840 MHz (not up to 717): test 18 - 850 MHz;
   if so, skip 840 - 1300 while it plays (in the app, a few bytes; or limit the range in the page).: the window
   and the now card, FM then channels (his bug), the splitters, the FM button, Step, Threshold, Frequency − / +.
2. The narrow layout was checked in Chromium at 390 / 800 / 1024 px, not on a real phone or tablet.
3. GitHub: push the repository, Pages for `web/`, a Release with the .app (0.17), check Actions; README
   screenshots from docs/images (updated for 0.22).
4. Radio code is nearly full (60 bytes free): bigger radio features need more code moved into asset blobs first
   (as the screens were).
5. Related projects in the same workspace: uvk1-app-bench (emulator, v29 published), uvk1-kchat-suite,
   uvk1-thermo, fusion-community catalog.
