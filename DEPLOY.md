# Deploy and run CLUTCH ARENA

## GitHub Pages

1. Push the repository to GitHub.
2. Open **Settings → Pages** for the repository.
3. Under **Build and deployment**, choose **Deploy from a branch**, select the branch and `/ (root)`, then save.
4. Open the Pages URL shown on that screen. The game is a static single file and needs no build command.

## Second display

Open the same Pages URL with `?leaderboard` on a second display using the same browser profile/storage origin. It reads local leaderboard updates and refreshes periodically. Browser local storage is scoped to that browser and origin, so separate devices do not share scores automatically.

## Offline booth use

Keep `index.html` and open it in a modern browser; the game and artwork are bundled locally. For a kiosk, use full screen mode and connect the second display to the same browser profile. The game has no external runtime requests.
