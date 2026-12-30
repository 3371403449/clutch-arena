# How AI helped build CLUTCH ARENA — and where a human said no

CLUTCH ARENA is a 90-second offline booth game for the Cloud9 x JetBrains
hackathon (Category 3, Event Mini Game): three 30-second stages — FLICK
(aim), REACTION (hit green, skip red fake-outs), and CLUTCH (pick the best
tactical route) — playable solo against a ghost pace or as a split-screen
duel, with a second-screen leaderboard and staff analytics, all in one
HTML file with no external dependencies.

Play it: https://3371403449.github.io/clutch-arena/
Demo video: https://youtu.be/hUHeR64yong
Devpost: https://devpost.com/software/clutch-arena-ou9ae6

This is the honest version of the AI workflow: what the tools did, what
they got wrong, and what we changed because of it.

## 1. Start from the judging criteria, not from a prompt

Before any code, we translated the event format and the five judging
criteria into a written spec: a complete booth loop (attract screen →
mode choice → countdown → 90 seconds of play → results → initials →
auto-reset), immediate controls with no tutorial, offline operation, and
a reason to watch or replay. The three-stage structure came from that
spec — aim, reaction, and tactical decision-making inside one visit —
not from asking a model what game to make.

AI assistance was then used against that written scope. When an early
AI draft simplified the experience in ways that dropped required stage
behavior and the complete booth flow, we rejected it and went back to
the specification. A plausible-looking shortcut is still a shortcut;
human review kept the implementation tied to the intended product.

## 2. The bug the unit tests could not see

The scoring logic had a Node test suite, and it passed. But unit tests
never execute the full interface and rendering path — and when we ran a
headless full playthrough of the real game script, it froze: a canvas
arc call with a negative radius, invisible to every scoring test.

We fixed the rendering bug, reran the full run, and kept the playthrough
suite as a permanent guard. The loop that mattered was: specify,
generate, inspect, exercise the whole experience, revise based on
observed behavior. Today three suites run without a browser —
`node test.mjs` (25 pure-logic checks), `node test-booth.mjs` (8 booth
checks), and `node test-playthrough.mjs` (5 headless full-run checks
driving the real script through solo and versus runs, idle reset,
storage-failure completion, and the second-screen leaderboard).

## 3. JetBrains tools, used for real (2026-12-25)

On 2026-12-25 we redeemed the hackathon JetBrains All Products Pack and
AI Ultimate licenses (valid through 2027-02-24), installed WebStorm
2025.3, opened the project in the IDE (the committed `.idea/` files are
from that session), and gave Junie CLI a bounded review task:

> Review index.html for the FLICK scoring and portrait layout, run
> node test.mjs and test-booth.mjs, and fix any failing test or obvious
> bug you find. Keep changes minimal and report what you changed.

Junie (4m21s) found and fixed two real bugs, each with a regression test,
in commit `c8ff4f8`:

- **Bomb penalty ignored the FLICK phase score.** Hitting a red bomb
  deducted 250 from the total but not from the FLICK phase score, so the
  phase bars and the total disagreed, and the floating label always
  showed −250 even when the score could not cover it. Junie's
  `flickPenalty()` deducts the same capped amount from both, and the
  floater shows the actual deduction.
- **Pointer coordinates were not scaled to the displayed canvas.** On
  portrait or scaled displays, taps landed offset from the visual
  target. Junie's `pointerPoint()` maps client coordinates through the
  canvas bounding-rect ratio before hit testing.

Human review re-ran both suites before pushing. The full evidence index,
with session captures, is in
[`submission/JUNIE-EVIDENCE.md`](submission/JUNIE-EVIDENCE.md), and the
demo video shows the Junie session at 2:48–2:56
(https://youtu.be/hUHeR64yong?t=168).

JetBrains Air was not used, and we do not claim it.

## 4. What we deliberately did not let AI claim

- Booth throughput (about 30–33 solo or 60–66 versus player-runs per
  hour) is a **model** derived from the fixed round length, not measured
  attendance. No field participation data has been collected yet, and
  the README and staff panel say so.
- The CLUTCH player cards (KDA, clutch rate, win odds) are fictional
  game data, labeled "ILLUSTRATIVE DATA · FICTIONAL" on every card —
  not real analytics dressed up for judges.
- The test suites cover logic, state machine, timing, input handlers,
  and persistence. They do not cover real browser rendering, touch
  hardware, or audio output; that still needs a check on the target
  booth device.

## The workflow in one line

Write the spec from the criteria, let AI build against it, reject the
drafts that cut corners, exercise the whole product headlessly, then
hand a bounded review to Junie and verify its fixes with regression
tests before they ship.
