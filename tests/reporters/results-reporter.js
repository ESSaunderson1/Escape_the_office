const fs = require("fs");
const path = require("path");

// Playwright custom reporter: records each test's result so the Accessibility
// page can be built from them. Only titles and statuses are saved, never
// violation details or screenshots.
class ResultsReporter {
  constructor() {
    this.tests = new Map();
    this.browsers = new Set();
  }

  onTestEnd(test, result) {
    // titlePath() is ["", project, file, ...describe blocks, test title]
    const titles = test.titlePath().filter(Boolean).slice(2);
    const title = titles[titles.length - 1];
    const group = titles.length > 1 ? titles.slice(0, -1).join(" › ") : "General";
    const project = test.parent.project().name;
    this.browsers.add(project === "webkit" ? "WebKit" : project.charAt(0).toUpperCase() + project.slice(1));

    // One row per check, combining every browser: any failure fails the row, and
    // a check skipped in one browser counts as passed if it passed in the others.
    // A retried test is recorded once, using its final attempt.
    const key = `${test.location.file}:${group}:${title}`;
    const runs = this.tests.get(key) || { group, title, runs: new Map() };
    runs.runs.set(test.id, result.status);
    this.tests.set(key, runs);
  }

  onEnd() {
    let toolVersion = "";
    try {
      toolVersion = require("axe-core/package.json").version;
    } catch {
      toolVersion = "";
    }

    const tests = [...this.tests.values()].map(({ group, title, runs }) => {
      const statuses = [...runs.values()];
      const ran = statuses.filter((status) => status !== "skipped");
      const status = ran.length === 0 ? "skipped" : ran.every((s) => s === "passed") ? "passed" : ran.find((s) => s !== "passed");
      return { group, title, status };
    });

    const browsers = [...this.browsers];
    const output = {
      runDate: new Date().toISOString(),
      standard: "WCAG 2.2 AA",
      tool: "axe-core",
      toolVersion,
      browser: browsers.length > 1 ? `${browsers.slice(0, -1).join(", ")} and ${browsers[browsers.length - 1]}` : browsers[0] || "Chromium",
      tests,
    };

    const folder = path.join(process.cwd(), "test-results");
    fs.mkdirSync(folder, { recursive: true });
    fs.writeFileSync(path.join(folder, "a11y-results.json"), JSON.stringify(output, null, 2));
  }
}

module.exports = ResultsReporter;
