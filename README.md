# Escape the Office

A DfE-themed cyber security and accessibility escape room, built with plain HTML, CSS and JavaScript (no frameworks) using:

- GOV.UK Frontend and the DfE rebrand
- Playwright and axe-core for automated WCAG 2.2 AA testing

## About

Players work through a branching interactive adventure focused on cyber security, physical security and accessibility.

Six steps: a phishing link, an unattended badge, a leaked secret in public code, low-contrast text, an issue report, and checking who you are talking to. Each step has a hint, a way to try again and a way to lose.

## Editing the content

All text lives in `data/game.json`: the Start page, each step with its options and feedback, the Game Over and win pages, the certificate and the learned page. Change the wording there and run the tests. Some tests check exact wording, so update them to match.

## Accessibility

Every page is tested with axe-core against WCAG 2.2 AA. A summary is built into `accessibility.html` from the last test run.

This is automated testing only. The game has not had screen reader, keyboard-only or user testing, so there is no accessibility statement and no claim of full compliance. To report a problem or give feedback, use the email address in the footer of every page (replies may be slow).

## Run it locally

The game loads `data/game.json`, so it needs a web server (opening the file directly will not work).

```
npm install
npx http-server . -p 8080
```

Then open http://localhost:8080. All the game content lives in `data/game.json`.

## Test and build

- `npx playwright install chromium firefox webkit` downloads the test browsers (once).
- `npm test` runs the Playwright and axe-core tests (Chromium, Firefox and WebKit) and records the results. Three tests are skipped in some browsers, with the reason in the test.
- `npm run page` builds `accessibility.html` from the last test run.
- `npm run build` creates `dist/`, the folder that gets deployed.

## Deployment

A GitHub Actions workflow (`.github/workflows/deploy.yml`) runs the tests on every push and pull request. When the tests pass on `main`, it deploys `dist/` to GitHub Pages at https://essaunderson1.github.io/Escape_the_office/. The Playwright report is attached to each run as a downloadable artifact.

GitHub Pages must be set to deploy from GitHub Actions (repository Settings, then Pages, then Source).