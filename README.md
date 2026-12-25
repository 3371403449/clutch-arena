# CLUTCH ARENA

CLUTCH ARENA is an offline, single file booth game built around a 90 second esports triathlon. Every run has three 30 second stages: **FLICK**, **REACTION**, and **CLUTCH**.

## Play loop

- **FLICK**: click or touch moving targets. Target patterns progress from one drifting target to simultaneous double targets. Gold `★` targets award a bonus, red `✕` bombs remove points and break the combo. Hit streaks move through HOT (5), BURNING (10), and OVERDRIVE (15) combo tiers; a miss shows `MISS · COMBO RESET`.
- **REACTION**: respond to several rounds in one stage. Green signals score from the measured milliseconds; red fake outs must be ignored. The HUD keeps the last response and round count.
- **CLUTCH**: read a tactical situation, then click one of three marked locations on the map. Each of the 12 templates shows a visible tactical cue (side, kit, watched routes) and has a best, next-best, and wrong route; the 500/180/0 score and the causal feedback always match the route actually picked. A selected route immediately creates a follow up target to finish the play.

The finish screen draws a trophy, grade, animated phase bars, and each phase score. Solo runs race a ghost pace derived from the best previous **solo** run's three phase scores (piecewise pace checkpoints at 30/60/90s; the first solo run sets the ghost). Versus splits the arena: P1 uses the left mouse/touch half, while P2 uses the right touch half or arrow keys plus `Enter`, `.`, or space. A versus finish announces the winner and score gap before both players enter three initials.

## Booth throughput (modeled, not measured)

CLUTCH ARENA is designed for repeatable booth sessions. A round includes a
3.2-second countdown and 90 seconds of play. Assuming 15–25 seconds for
results, name entry, and handoff, modeled capacity is approximately 30–33
solo player-runs per hour, or 60–66 in two-player mode. These are capacity
estimates derived from the fixed round length, not measured attendance or
unique-player counts, and they exclude idle gaps between sessions. Idle
result screens return to attract mode after 10 seconds without input, and a
run abandoned mid-play finishes and resets itself, so normal operation needs
no staff reset. Local staff statistics distinguish sessions from player-runs
and count sessions started, reached results, saved, and idle resets, so an
organizer can compare actual throughput against the model after an event and
export the data as JSON. No field participation data has been collected yet.

## Booth operation

Open `index.html` in a modern browser. It has no network dependency and includes the arena and tactical map as data URIs. The attract screen uses the arena image, slow lighting, rotating local top scores, a `TOUCH TO PLAY` prompt, and the three stage preview. Tap or press a key to choose SOLO or VERSUS. The attract screen gives the core actions up front: hit targets, respond to green signals while skipping red fakes, then choose the best tactical route. `R` returns to the attract screen from results for a fast reset; on the initials screen `Escape` exits instead, because `R` is a valid initial. Results and initials return to attract after 10 seconds without input.

Add `?leaderboard` to the URL for a dedicated second display. It listens for `storage` events and polls local storage every two seconds, so the top ten follows the play screen on the same browser profile, and shows how long ago it last synced. Single-screen play works offline from `file://`; for two screens use the same http(s) origin (GitHub Pages or a local static server), because `file://` storage origins vary by browser and two file windows are not guaranteed to share storage.

Press `O`, or hold the top right corner for 1.1 seconds, to open the staff panel. It reports today's sessions and player-runs (a versus session is one session but two player-runs), average and best score, SOLO/VERSUS session share, phase averages, operations counters (sessions started / reached results / saved / idle resets), and storage health. The panel can export JSON, reset the leaderboard, or reset today's statistics. Daily data clears automatically when the ISO date changes.

## Controls and accessibility

Mouse and touch activate screens, hit targets, and select map points. `O` opens staff mode, `R` resets eligible screens, and letters edit initials. Audio is synthesized with WebAudio (hit, combo, stage, countdown, heartbeat, bomb, and fanfare layers); tap the top right corner during play or press `M` to mute; the current `SOUND ON/OFF` state is always shown during play and on the attract screen, and the preference persists. The canvas uses large labels, symbols in addition to color, reduced-motion handling, and a storage fallback: if a local-storage write fails, the new value is read back from memory for the rest of the session and the staff panel flags `STORAGE SESSION-ONLY` so staff can export before closing. Solo keyboard play is complete: arrows or W/A/S/D move the visible crosshair, and Space or Enter shoots or selects. This works in FLICK, REACTION, and CLUTCH route picking. The attract guide shows these controls. Versus P2 uses arrows and Enter, `.`, or Space to shoot. Screen starts, mode selection, and initials entry also support keyboard.

## Technical notes

This is a responsive Canvas 2D application with an explicit attract → mode → countdown → play → results → initials state machine. It has no external fonts, scripts, images, or CDN references. The pure scoring logic is marked in `index.html` so it can be extracted without a browser. Run the checks with:

```bash
node test.mjs            # 25 pure-logic checks (scoring, ghost, storage, CLUTCH mapping)
node test-booth.mjs      # 8 booth-page checks
node test-playthrough.mjs # 5 headless full-run checks (solo/versus/idle/storage-failure/second screen)
```

The playthrough suite drives the real `index.html` script in a Node `vm` with DOM/Canvas/storage stubs from attract through a full 90-second run to initials save. It covers the state machine, phase timing, input handlers, persistence, and operations counters; it does not cover real browser rendering, touch hardware, or audio output.

## AI-assisted workflow

The project uses an AI-assisted workflow to iterate on a booth-ready implementation. Project prompts and review notes live alongside the source so the implementation and judging criteria can be reviewed together.

## Polish features

During CLUTCH, compact fictional player cards show KDA, headshot rate, clutch rate, win odds, and economy; every card displays a prominent “ILLUSTRATIVE DATA · FICTIONAL” banner so the numbers cannot be mistaken for real analytics. The attract screen cycles a three-stage highlight demo — a moving FLICK target, green/red REACTION signals, and a CLUTCH route map with the best line — while keeping the touch prompt and rotating scores visible. Results include a SHARE CARD export sized for social sharing, with a PNG download fallback and a winner card in versus mode.

See [DEPLOY.md](DEPLOY.md) for GitHub Pages setup, second display use, and offline booth operation. Contribution and screenshot guidance is in [CONTRIBUTING.md](CONTRIBUTING.md) and [SCREENSHOTS.md](SCREENSHOTS.md).

## License

Released under the [MIT License](LICENSE).

## Repository status

Submitted to the Cloud9 x JetBrains Sky's the Limit Hackathon (Category 3
Event Mini Game): https://devpost.com/software/clutch-arena-ou9ae6 ·
Demo video: https://youtu.be/hUHeR64yong ·
Play: https://3371403449.github.io/clutch-arena/

JetBrains All Products Pack and AI Ultimate licenses were redeemed on
2026-12-25 (valid through 2027-02-24). WebStorm 2025.3 was installed and
the project opened in it; Junie CLI then reviewed the FLICK scoring and
portrait layout, fixed two real bugs, and added regression tests
(commit `c8ff4f8`). See
[submission/JUNIE-EVIDENCE.md](submission/JUNIE-EVIDENCE.md) for the
traceable evidence index. Test suites: `node test.mjs` (25 checks), `node test-booth.mjs`
(8 checks), and `node test-playthrough.mjs` (5 checks), all passing.
