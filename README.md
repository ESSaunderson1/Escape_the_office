# Escape the Office

A DfE-themed cyber security and accessibility escape room, built with plain HTML, CSS and JavaScript (no frameworks) using:

- GOV.UK Frontend and the DfE rebrand
- Playwright and axe-core for automated WCAG 2.2 AA testing
- Github Copilot

## About

Players work through a branching interactive adventure focused on cyber security, physical security and accessibility.

## Run it locally

The game loads `data/game.json`, so it needs a web server (opening the file directly will not work).

```
npm install
npx http-server . -p 8080
```

Then open http://localhost:8080. All the game content lives in `data/game.json`.

## Test and build

- `npm test` runs the Playwright and axe-core tests (Chromium) and records the results.
- `npm run page` builds `accessibility.html` from the last test run.
- `npm run build` creates `dist/`, the folder that gets deployed.

## Deployment

A GitHub Actions workflow (`.github/workflows/deploy.yml`) runs the tests on every push and pull request. When the tests pass on `main`, it deploys `dist/` to GitHub Pages at https://essaunderson1.github.io/Escape_the_office/. The Playwright report is attached to each run as a downloadable artifact.

GitHub Pages must be set to deploy from GitHub Actions (repository Settings, then Pages, then Source).