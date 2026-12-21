# CLUTCH ARENA booth operations

## Setup checklist

- **Hardware:** connect the play display and, if used, a second display to the same computer. Provide a mouse or touch display and a keyboard for the full solo keyboard path. Keep the computer ventilated and the controls within reach.
- **Display:** set the play display to a readable resolution, then use the browser’s full-screen mode. For the leaderboard, open the same site origin in the same browser profile on the second display and add `?leaderboard`.
- **Audio:** test the booth speakers at a comfortable level. The game creates WebAudio sounds after interaction; during play tap the speaker area at the top right to mute.
- **Power:** connect mains power where possible, disable sleep, and secure display and input cables so visitors cannot pull them loose.
- **Privacy and storage:** runs are stored in this browser’s localStorage. Avoid private browsing and do not clear site data during the event.

## Launch

1. For an offline booth, open `index.html` in a modern browser. The game and artwork are bundled in the file. For a hosted booth, open the GitHub Pages URL.
2. Confirm the attract screen, then start a short run and check touch/mouse, keyboard, audio, and the results screen.
3. If using a second display, open the matching origin with `?leaderboard` in the same browser profile. LocalStorage does not sync across origins or devices.
4. Press `O` to open staff operations. Close it by pressing `O` again or tapping the lower area shown on screen.

## Daily routine

At opening, check the display, input, sound, attract screen, second display, and date. Daily statistics reset automatically when the ISO date changes; the all-time top-ten leaderboard remains. For a deliberate manual clear, open staff operations and choose **RESET STATS** to clear today’s rows or **RESET BOARD** to clear the leaderboard. These are separate actions. Export first if the records matter.

At closing, export JSON from staff operations, verify the downloaded file, then leave the game on the attract screen. The export contains the leaderboard and current daily stats. Store or transfer it according to the event’s normal data handling practice.

## Staff operations and records

Press `O` in any safe state, or hold the top-right corner for about 1.1 seconds. The panel shows today’s play count, average and best score, mode split, and phase averages. Choose **EXPORT JSON**, **RESET BOARD**, or **RESET STATS**. The game keeps a memory fallback if localStorage is unavailable, but that fallback is lost when the page closes.

The dashboard is a separate static page. Open `dashboard.html` from the same origin as the game to inspect its stored data. It polls every five seconds and responds to storage events. Its demo button uses in-memory sample data only.

## Troubleshooting

| Problem | Action |
|---|---|
| Frozen screen | Wait briefly, then reload the page. The game loop catches rendering errors; saved rows remain in localStorage across reloads. Unsaved initials or an unfinished run may be lost. |
| No sound | Tap/click the game to enable audio, check system output and volume, and tap the top-right speaker area during play to unmute. Browsers can block audio until interaction. |
| Leaderboard not syncing | Confirm both pages use the exact same scheme, host, and port, and the same browser profile. The second screen reads same-origin localStorage; another device will not receive updates. |
| Wrong scores | Check whether the run was solo or versus and review the phase scores. Export JSON before making changes. Staff reset actions clear records; there is no score editing UI. |
| Browser crash | Reopen the same origin. Previously saved rows persist in localStorage; the current unsaved run may not. |
| Storage full or blocked | Export any available data, close unused tabs, and check browser site-storage settings. The game falls back to memory for writes when storage fails, so subsequent runs may not survive reload. |
| Display scaling | Use browser zoom at 100%, set the display to its recommended resolution, and reload. The canvas scales to the viewport; avoid OS magnification that hides controls. |

## Fault recovery

Reloading is safe for saved leaderboard and daily rows because they are written to localStorage. It does not preserve an active run or initials that have not yet been saved. Keep the same browser profile and origin after recovery. If data is important, export before resetting site data or changing browser profiles.

## 30-second invitation

“Want to try a 90-second esports challenge? Pick solo or versus. First flick the targets, then react to green signals and ignore the red fakes, then choose the best route on the map. You can use touch or mouse, or the keyboard: arrows or WASD to move, Space or Enter to select. Your score and phase breakdown appear at the end. Ready?”

## Accessibility for operators

Offer the keyboard path and explain it before the run; solo play uses arrows or WASD to move and Space or Enter to act. Touch and mouse are also supported. Keep the play area reachable from a seated position, allow visitors to mute audio, and avoid relying on sound for instructions. The game has reduced-motion handling and uses symbols alongside color, though the canvas has accessibility gaps documented in `ACCESSIBILITY-AUDIT.md`. Give visitors extra time to read the instructions before starting; the three play stages themselves are timed.
