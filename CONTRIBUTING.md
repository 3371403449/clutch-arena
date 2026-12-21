# Contributing

## Run locally

This is a dependency free browser game. Open `index.html` directly in a current desktop or mobile browser, or serve the repository with any static file server. No build step or package installation is needed.

## Verify changes

Run `node test.mjs` for the pure logic checks. Check the inline JavaScript with:

```sh
node --check <(node -e "const fs=require('fs'); const s=fs.readFileSync('index.html','utf8').match(/<script>([\\s\\S]*?)<\\/script>/)[1]; process.stdout.write(s)")
```

Keep the game self contained, offline capable, and free of external runtime assets. Do not edit versioned `index-v*.html` backups.

## Submit changes

Use a short imperative commit subject, such as `Add share card export`. Keep unrelated work in separate commits, describe visible behavior changes, and include the checks you ran in the pull request.
