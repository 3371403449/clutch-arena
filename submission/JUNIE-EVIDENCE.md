# JetBrains / Junie evidence index — CLUTCH ARENA

One page so a judge can verify real JetBrains tool use in about a minute.

## Licenses and tools (2026-12-25)

- JetBrains **All Products Pack** and **AI Ultimate** hackathon licenses
  redeemed 2026-12-25, valid through **2027-02-24** (auto-renew cancelled;
  no charge).
- **WebStorm 2025.3** (build WS-253.28294.332) installed; project opened in
  the IDE, generating the committed `.idea/` project files.
  Capture: `jetbrains-evidence/ide-welcome.png`.
- **Junie CLI 26.12.2**, signed in with the AI Ultimate subscription, ran
  the review-and-fix task below (4m21s, 0.09 credits).
  Captures: `jetbrains-evidence/junie-session-2026-12-25.png` and
  `jetbrains-evidence/junie-session-2026-12-25.txt` (full session text).

## Junie task

> Review index.html for the FLICK scoring and portrait layout, run
> node test.mjs and test-booth.mjs, and fix any failing test or obvious
> bug you find. Keep changes minimal and report what you changed.

## Bug 1 — bomb penalty ignored the FLICK phase score

- **Symptom:** hitting a red bomb deducted 250 from the total score but
  not from the FLICK phase score, so phase bars and total disagreed; the
  floating label always showed −250 even when the score could not cover it.
- **Junie fix:** new `flickPenalty()` deducts the same capped amount from
  both total and FLICK phase score; the floater shows the actual deduction.
- **Commit:** `c8ff4f8` — "Junie review: fix bomb penalty phase scoring and
  scaled-canvas pointer coordinates, add regression checks"
  (https://github.com/3371403449/clutch-arena/commit/c8ff4f8dfc4081f4a1cf1a2daa3be6dae75e1b83)
- **Regression test:** `test.mjs` → "bomb penalty updates total and FLICK
  score without going negative" (normal and capped cases).

## Bug 2 — pointer coordinates not scaled to displayed canvas

- **Symptom:** on portrait/scaled displays, taps landed offset from the
  visual target because client coordinates were used as logical canvas
  coordinates.
- **Junie fix:** new `pointerPoint()` maps client coordinates through the
  canvas bounding-rect ratio before hit testing.
- **Commit:** same `c8ff4f8` (index.html + test.mjs).
- **Regression test:** `test.mjs` → "pointer coordinates map scaled and
  unscaled canvases".

## Verification

- At the time of the session: `node test.mjs` 14 checks PASS,
  `node test-booth.mjs` 8 checks PASS (independently re-run after Junie).
- Current suites after the 2026-12-25 audit fixes: 19 + 8 checks, all PASS.

## Where to see it

- Demo video **2:48–2:56**: Junie session evidence segment —
  https://youtu.be/hUHeR64yong?t=168
- Devpost submission (Category 3, submitted 2026-12-25):
  https://devpost.com/software/clutch-arena-ou9ae6
- Playable build: https://3371403449.github.io/clutch-arena/
