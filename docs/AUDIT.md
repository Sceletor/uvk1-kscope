# KScope audit

2 December 2026, written at page 0.53 and radio app 0.17. **State at page 0.8.0 and app KScope-PC 0.2.1, the first public version** (the app's audit of 10 December: `handoff/03-RADIO-APP.md`) (three numbers from here: page 0.74 is 0.7.4, app 0.20 is 0.2.0; the owner tried app 0.2.0 on the radio with page 0.7.4; pages 0.7.2 - 0.8.0 are his lists since, not tried on a radio yet)
**Before that, at page 0.67 and app 0.18** (0.56 - 0.64: the owner's UI lists; 0.65 - 0.67: the code and the tests tidied, see CHANGELOG.md):

- Done: A1 (0.54), A2 (app 0.18: the radio ends a stop itself, with the offset from the page; the page's two
  rules are removed in 0.57), B3, B5, and a first part of D1 (the demo radio can read low in a sweep).
- A3 is explained: the level is still rising when the sweep reads it. Measured: listening reads 25 dB more than a
  Fast sweep, 17 more than Normal, 5 - 6 more than Precise, the same on VHF and UHF; the same with Gain Max and
  Gain Auto. The drawn levels are still the sweep's (not corrected).
- Closed by the owner: B1 and B2 (the two ticks stay, the common line stays the default).
- New, found by the new test and fixed: a threshold under -128 dBm wrapped in RULE and nothing stopped.
- The second pass (P1 - P9, below) is done in 0.57. P3 as words in the card under the pointer ("about N while
  listening"); the drawn levels are still the sweep's. P4: the page needs app 0.18 and carries no older path.
- Steps 1 - 3 of the plan are done; step 4 is dropped; step 5 (the code tidy-up) is next, after the owner tried
  0.64 with app 0.18 on the radio.
- C1 is done in 0.65 (ten scripts, lines to 160, proved to mean the same as 0.64, which is kept as version 2).
- C2 and C3 are done in 0.66 (the state listed in `core.js`; the history out of the comments). D2 is done in 0.67: the
  page's tests are a file a theme and wait for the page, not for the clock. D3: the workflow runs the browser tests (not yet run on
  GitHub). D4: one release checklist. B4 (a new settings key) is left: no gain for the user now, and a risk
  to what he has saved. D1 is open for the emulator; the demo radio reads low in a sweep since 0.55.
- P3, decided by the owner at 0.58: no corrected drawing now. Instead the now card shows the level over the
  noise while listening (a mark and a scale in dB); an S-meter was dropped (an empty channel reads S8).

## Second pass, before the first public version (at page 0.56 and app 0.18)

Asked by the owner on 2 December 2026: the radio app for leftovers, the whole page for critical faults,
weak sides and improvements.

**The radio app: clean.** All 37 fields of its state are used; no function is unused; no warning with
`-Wall -Wextra`; nothing is left of the 0.13 and 0.16 experiments. Three enum names keep old frame numbers free
(`C_AMP_UNUSED`, `C_SQM_UNUSED`, `R_HIT_UNUSED`): they cost no byte. One unused constant (`BINS`) was removed;
the built app did not change. 32 bytes are free.

**The page: nothing critical found.** No external resource is loaded (no font, no script: it works offline and
sends nothing anywhere). Names from the radio are escaped where they go into markup (one place was not: scan
list names, at most 4 characters, fixed in 0.56). The app never transmits.

To fix before the public version (**all nine done in page 0.57**):

| # | Finding | Weight |
|---|---|---|
| P1 | An error in the page's own code while it handles a frame is caught by the read loop as "unplugged": the page says the radio was disconnected. The loop should catch only the port's errors. | high |
| P2 | No error handler for the page as a whole: after an error it stops reacting with nothing said. A toast "KScope hit an error" and the error in the console. | medium |
| P3 | The spectrum's dBm are the sweep's, 6 - 25 dB under what the radio reads while listening (and under an S-meter), by Speed. A public user will compare. Either draw the levels corrected by the measured difference, or say it in the page. The owner's choice. | medium |
| P4 | Old radio apps: the page still carries paths for apps before 0.18 (its own end rules), before 0.17 (the filter), before 0.6 (INFO) and 0.3. For 1.0: require app 0.18, say "update the radio's KScope" for an older one, remove the paths. | medium |
| P5 | Versions are compared as text ('0.9' >= '0.18' is true). Right for every app that exists; wrong from 0.100. One number-wise compare. | low |
| P6 | The page cannot be zoomed, on a computer either (asked for on the phone in 0.39). Keep it for touch screens only. | low |
| P7 | No description, icon or theme colour in the page's head: needed for a public link. | low |
| P8 | The CSV export quotes its cells; a channel name that starts with = + or @ is still a formula for a spreadsheet. Prefix such a cell with an apostrophe. | low |
| P9 | README: say that the app never transmits, that the page sends nothing to the internet, and that listening is regulated by law in many places. | low |

Weak sides that stay for now: every change of speed, filter, gain or mode costs a warm-up of 3 - 6 s; the
emulator cannot show the radio's level timing (D1); `kscope.js` is one long file (C1); the picture is a canvas
with no text alternative (a screen reader gets the now card and Activity, not the spectrum).

## Verdict

KScope works and is close to a finished product, but it is not one yet. The radio app is small, stable
and nearly full. The page has grown fast: 16 versions in two days, most of them driven by what the
radio showed and the emulator did not. Three things stand between today and a 1.0:

1. **The stop logic lives in three places** because the sweep reads a lower level than listening
   does. It should live in one place, the radio.
2. **The tests pass while the radio fails** in the two areas where the emulator differs from the chip.
3. **The page's code and its tests need one tidy-up pass** before more features go in.

## What is solid

- The radio app: 4036 of 4096 bytes, 45 bench checks, a fuzz run with no fault, 372 bytes of stack left.
- The protocol: unchanged since 0.10 except one added filter value; old and new pages and apps mix.
- The page's dead code: none found. Every function and every `S` field is used. One CSS class is unused.
- Layouts: desktop, 900 px, 520 px, 380 px, 340 px with a wide font, touch.
- The demo radio: the whole page can be tried with no radio.

## Findings

### A. Behaviour

| # | Finding | Weight | Proposal |
|---|---|---|---|
| A1 | **Confirmed bug.** The silent measuring at the warm-up's end sends LISTEN while the FM receiver plays. The radio turns the FM receiver off and the page turns it on again: about a second of silence at every Start, speed, filter or gain change in the FM band. Frame order seen: RANGE, SQ off, LISTEN, SQ, RESUME, FM. | high | Skip the measuring while the FM receiver plays (the radio stops on nothing there anyway). |
| A2 | **The end of a stop is decided in three places.** The radio ends listening under the stop threshold (learned from the sweep). The page ends it 12 dB under the station's peak (0.50). The page ends it at the channel's noise plus a measured difference (0.51, 0.52). All three exist because of A3. | high | One rule, in the radio: its listening threshold = the stop threshold + an offset the page sends. Then both page rules go. About 10 - 20 of the 60 free bytes. |
| A3 | **The sweep reads low.** On the owner's radio a quiet channel reads -90 .. -94 dBm while listening (speaker on or off), -98 in a Precise sweep, -115 in a Normal one. So every dBm number on the spectrum depends on Speed, and a channel's noise looks 5 - 25 dB lower than the radio hears it. | high | First find the cause on the radio (see "Questions only the radio can answer", Q1). Then either correct the drawn levels by the measured difference or say so in the page. |
| A4 | Every change of speed, filter, gain or mode starts the scan again: a warm-up of 2 - 5 s and a 1 s measuring, in which nothing stops. Since 0.53 the now card says so. | medium | Keep. Later: remember each channel's noise per speed and filter, so a change back needs no new warm-up. |
| A5 | "Ignore channels noisy from the start": a station on air through the warm-up is learned as noise (kept at most 25 dB over the channel's noise since 0.53). | low | Keep; it is the price of that option. Said in its ? text. |
| A6 | The FM receiver drops each sweep when the range goes past 840 MHz. Parked by the owner. | medium | Test 18 - 850 MHz; then skip 840 - 1300 while it plays (app, a few bytes) or limit the range in the page. |
| A7 | The dBm correction is the RX VFO's band for every point (the firmware's `rssi_dbm`). F4HWN's default table differs by up to 15 dB between bands. | low | Check the table on the owner's radio first; then correct per point in the page (no app bytes). |
| A8 | "With 512 points the step goes back to 50k": reported once, not reproduced in the demo (it stays 25k, 521 points). | low | Ask the owner to repeat it and send a picture. |

### B. What to simplify

| # | Finding | Proposal |
|---|---|---|
| B1 | 35 controls: 7 ticks, 18 switches, 8 fields, 2 sliders. Most earn their place. The Threshold card for channels has grown: Auto / Manual, Margin, two ticks that depend on each other, On a signal, Carry on, Warm-up. | One choice instead of the two ticks: "Channel thresholds: One line / Each its own / Each its own, ignore noisy". |
| B2 | The owner decided earlier: one common line by default. His real list (123 channels, VHF and UHF mixed) needs each channel's own threshold. | Ask him whether "Each its own" becomes the default. His decision. |
| B3 | Warm-up (1 / 2 / 3 / 5 sweeps) no longer means much for channels: their warm-up is by time (2 s and 10 sweeps, or 5 s). | Hide Warm-up in Channels. |
| B4 | `restore()` carries five one-time migrations of saved settings (Hold, Radio, Trace 0.41, the old Average default, the old Normal default). | At 1.0 a new settings key (`kscope-settings-v2`), read the old one once, drop the migrations. |
| B5 | Dead protocol pieces in the page: `sqm`, the HIT frame and `onHit`, AMP. In `index.html` 8 ids nothing in the page refers to (`fmPart`, `helpT`, `i-pause`, `i-radio`, `lp`, `nowWrap`, `stat`, `wrap`; `stat` is read by a test). One unused CSS class (`capt`). | Remove after checking each against the tests. |

### C. Code

| # | Finding | Proposal |
|---|---|---|
| C1 | `web/kscope.js` is one closure: 1029 lines, 121 KB, 90 functions, 63 arrow constants. 47 lines are longer than 300 characters; the longest has 787. | Split by the sections it already has (the link, frames and scan logic, starting a sweep, drawing, the mouse, the controls and storage) into plain scripts under one namespace; no build step. Lines to 160 characters. `tools/bundle.py` follows. |
| C2 | The state is 95 fields on `S`, each created where it is first written. | One initial-state object with a line of comment a field. |
| C3 | Comments carry the history ("0.49: ...", "0.52: not ...") next to the reason. | Keep the reason; the history is in CHANGELOG.md. |
| C4 | The app's struct order matters for size: a new byte in the first line of `st_t` cost 36 bytes more than the same byte at the end (0.16). | Written down in the handoff (part 3). |
| C5 | Two helper scripts lived outside the repository. | Done now: `tools/bundle.py`, `tools/narrow.py`. |

### D. Tests

| # | Finding | Proposal |
|---|---|---|
| D1 | **The emulator let two radio faults through.** (a) The chip's squelch bit (REG_0C bit 1) is set in the emulator for any station; on the radio it is never set during KScope's sweep, so app 0.16 never stopped. (b) In the emulator the sweep reads what listening reads; on the radio it reads 5 - 25 dB less, so 0.50 - 0.52 chased a fault no test could show. | In uvk1-app-bench: a level that rises after tuning, and the squelch bit as measured on the radio. In the demo radio: a "sweep reads low" option, used by the page tests. |
| D2 | `tests/e2e_page.py`: 110 checks in 472 very long lines, ordered by version, with 119 fixed waits. It runs for several minutes; one check (0.43) failed once and passed on the next run, and was then made to wait for the warm-up. | Order by feature; wait for conditions, not for time. |
| D3 | The GitHub workflow builds the app and runs the bench and fuzz tests. It does not run the two browser tests. | Add them (Playwright and Chromium in the workflow). |
| D4 | `docs/TESTING.md` is 141 rows by version. | One current checklist for a release: about 15 steps on the radio. |

### E. Documents

- Done now: the handoff is split into parts (`docs/handoff/`), each readable alone; the old file is kept
  as `90-HISTORY.md`; `docs/HANDOFF.md` is the index.
- Corrected now: PROTOCOL.md did not list RX filter 5 (app 0.17); README.md did not list Filter Auto; the
  old handoff named functions that 0.47 removed.
- CHANGELOG.md (788 lines) is complete and stays as it is.

## Questions only the radio can answer

| # | Question | How |
|---|---|---|
| Q1 | Why does the sweep read low: the level still rising after tuning, or the gain (the sweep has the AGC off at a fixed step, listening has it on)? | Receiver Gain Max (fixed): click a quiet channel and read the level; compare with Gain Auto. The same: the settling time. Different: the gain. |
| Q2 | Is the difference the same on every channel and band? | Click three quiet channels: 145, 433, 446 MHz; note sweep and listening level each. |
| Q3 | Does page 0.53 stop and go on correctly at Fast, Normal and Precise? | The 0.53 row of TESTING.md. |
| Q4 | The 0.42 and 0.43 waterfall changes on the radio. | A wide range, 512 points, on the phone: a weak narrow station a line in every row; its line under its peak. |
| Q5 | A6 and A8 above. | As written there. |

## Plan to 1.0

One step at a time, the radio tried after each. Version 1 (page 0.41) and every later zip are kept.

| Step | What | Changes | Done when |
|---|---|---|---|
| 1 | The owner answers Q1 - Q3 on the radio. | none | The cause of A3 is known. |
| 2 | Page 0.54: A1; B3; B5. | page | The FM receiver plays through a Start; tests green. |
| 3 | App 0.18 and page 0.55: A2 (the listening threshold in the radio; the page's two end rules go; the measuring stays or becomes a table by speed, by Q1 and Q2). | app, page | On the radio: strong and weak stations stop and go on at every speed. |
| 4 | Page: B1, B2 as the owner chooses; A3's display. | page | The Threshold card has one choice for channels. |
| 5 | Code only: C1 - C3, B4. No behaviour changes. | page | The same tests green before and after; the bundled page works. |
| 6 | Tests: D1 - D3. | tests, bench, demo | A page test fails if the end-of-stop rule is broken with a low-reading sweep. |
| 7 | Release: D4, README pictures, push to GitHub, Pages for `web/`, a Release with the app. | docs | 1.0. |

After 1.0, ideas already discussed: a view "dB over each point's noise"; waterfall contrast; a tone
filter per channel; a priority channel; centring on a station in a range; a second reading near the
threshold; the level corrected by band.

## Done for 1.0 means

- The radio checklist passes on the owner's radio at Fast, Normal and Precise.
- One rule decides a stop and its end, in the radio.
- A test fails for each of the two faults the emulator hid.
- `kscope.js` is split, with no line over 160 characters and one state object.
- README, PROTOCOL, the checklist and the handoff describe what is shipped.
