const fs = require("fs");
const path = require("path");

// Playwright custom reporter: records each test's result so the Accessibility
// page can be built from them. Only titles and statuses are saved, never
// violation details or screenshots.
class ResultsReporter {
  constructor() {
    this.tests = new Map();
  }

  onTestEnd(test, result) {
    // titlePath() is ["", project, file, ...describe blocks, test title]
    const titles = test.titlePath().filter(Boolean).slice(2);
    const title = titles[titles.length - 1];
    const group = titles.length > 1 ? titles.slice(0, -1).join(" › ") : "General";
    // A retried test is recorded once, using its final attempt
    this.tests.set(test.id, { group, title, status: result.status });
  }

  onEnd() {
    let toolVersion = "";
    try {
      toolVersion = require("axe-core/package.json").version;
    } catch {
      toolVersion = "";
    }

    const output = {
      runDate: new Date().toISOString(),
      standard: "WCAG 2.2 AA",
      tool: "axe-core",
      toolVersion,
      browser: "Chromium",
      tests: [...this.tests.values()],
    };

    const folder = path.join(process.cwd(), "test-results");
    fs.mkdirSync(folder, { recursive: true });
    fs.writeFileSync(path.join(folder, "a11y-results.json"), JSON.stringify(output, null, 2));
  }
}

module.exports = ResultsReporter;
