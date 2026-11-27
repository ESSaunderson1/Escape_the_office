const fs = require("fs");
const path = require("path");
const { renderPage } = require("./accessibility-page");
const { exclusions } = require("../tests/helpers/exclusions");

const resultsFile = path.join(__dirname, "..", "test-results", "a11y-results.json");
const outputFile = path.join(__dirname, "..", "accessibility.html");

// Before the tests have ever run there are no results, so the page says so
// instead of failing. This keeps the footer link working on a fresh clone.
const noResults = {
  runDate: null,
  tool: "axe-core",
  toolVersion: "",
  browser: "Chromium",
  tests: [],
};

const results = fs.existsSync(resultsFile)
  ? JSON.parse(fs.readFileSync(resultsFile, "utf8"))
  : noResults;

fs.writeFileSync(outputFile, renderPage({ results, exclusions }));
console.log(
  fs.existsSync(resultsFile)
    ? "Built accessibility.html from the last test run"
    : "Built accessibility.html with no results yet (run npm.cmd test to add them)"
);
