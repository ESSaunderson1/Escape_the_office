const { test, expect } = require("@playwright/test");
const { expectNoViolations } = require("./helpers/axe");

test.describe("Start screen", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    // Wait for data/game.json to load and replace the "Loading…" heading
    await expect(page.locator("#game-title")).not.toHaveText("Loading…");
  });

  test("shows the game title from data/game.json", async ({ page }) => {
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Selected: Cyber & Accessibility Escape Room"
    );
  });

  test("has no WCAG 2.2 AA violations", async ({ page }) => {
    await expectNoViolations(page);
  });
});
