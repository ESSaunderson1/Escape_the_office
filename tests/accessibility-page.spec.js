const fs = require("fs");
const path = require("path");
const { test, expect } = require("@playwright/test");
const { expectNoViolations } = require("./helpers/axe");
const { exclusions } = require("./helpers/exclusions");
const { renderPage } = require("../scripts/accessibility-page");

const sampleResults = {
  runDate: "2026-11-27T12:00:00.000Z",
  tool: "axe-core",
  toolVersion: "4.14.1",
  browser: "Chromium",
  tests: [
    { group: "Start screen", title: "has no WCAG 2.2 AA violations", status: "passed" },
    { group: "Step 4", title: "has no other violations", status: "failed" },
  ],
};

const sampleExclusion = {
  id: "sample-exclusion",
  step: "Sample step",
  selector: "#sample-element",
  reason: "Sample reason for the exclusion.",
  effect: "Sample effect on testing.",
  disabledInNarrowScan: ["color-contrast"],
};

// The pages are written under test-results, which the test server already serves,
// and basePath "../" lets their asset links still resolve from that folder.
function writePage(name, options) {
  const folder = path.join(__dirname, "..", "test-results");
  fs.mkdirSync(folder, { recursive: true });
  fs.writeFileSync(path.join(folder, name), renderPage({ basePath: "../", ...options }));
  return `/test-results/${name}`;
}

test.describe("Accessibility page", () => {
  test("shows results, failures and exclusions from sample data", async ({ page }) => {
    const pageErrors = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));
    await page.goto(writePage("accessibility-sample.html", { results: sampleResults, exclusions: [sampleExclusion] }));
    await page.waitForLoadState("networkidle");
    expect(pageErrors).toEqual([]);

    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Accessibility testing summary");
    await expect(page.getByText("This is NOT an accessibility statement.")).toBeVisible();
    await expect(page.getByText("1 of 2 checks failed")).toBeVisible();
    await expect(page.getByRole("row", { name: /Step 4.*Failed/ })).toBeVisible();

    const exclusion = page.locator("#exclusion-sample-exclusion");
    await expect(exclusion).toHaveText("Sample step");
    await expect(page.getByText("Sample reason for the exclusion.")).toBeVisible();
    await expect(page.getByText("Sample effect on testing.")).toBeVisible();
  });

  test("sample page has no WCAG 2.2 AA violations", async ({ page }) => {
    await page.goto(writePage("accessibility-sample.html", { results: sampleResults, exclusions: [sampleExclusion] }));
    await expectNoViolations(page);
  });

  test("page with no results yet is clear and has no violations", async ({ page }) => {
    const noResults = { runDate: null, tool: "axe-core", toolVersion: "", browser: "Chromium", tests: [] };
    await page.goto(writePage("accessibility-empty.html", { results: noResults, exclusions: [] }));

    await expect(page.getByText("Tests have not been run yet")).toBeVisible();
    await expect(page.getByText("No test results are available yet.")).toBeVisible();
    await expectNoViolations(page);
  });

  test("explains every entry in the real exclusions list", async ({ page }) => {
    await page.goto(writePage("accessibility-real.html", { results: sampleResults, exclusions }));

    if (exclusions.length === 0) {
      await expect(page.getByText("No elements are excluded from automated accessibility testing.")).toBeVisible();
    }
    for (const item of exclusions) {
      await expect(page.locator(`#exclusion-${item.id}`)).toBeVisible();
      await expect(page.getByText(item.reason)).toBeVisible();
      await expect(page.getByText(item.effect)).toBeVisible();
    }
  });
});
