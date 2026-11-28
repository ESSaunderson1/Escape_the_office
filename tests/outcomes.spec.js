const { test, expect } = require("@playwright/test");
const { expectNoViolations } = require("./helpers/axe");
const { startGame, choose } = require("./helpers/game");

test.describe("Step outcomes", () => {
  test.beforeEach(async ({ page }) => {
    await startGame(page);
  });

  test("a wrong answer opens the Oops screen, and Back returns to a fresh step", async ({ page }) => {
    await choose(page, /Post in the team chat/);
    await expect(page).toHaveURL(/#oops$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Oops");
    await expect(page.getByRole("heading", { level: 2, name: "What went wrong" })).toBeVisible();
    await expect(page.locator("#game .govuk-inset-text")).toContainText("creates noise");
    await expect(page.getByRole("radio")).toHaveCount(0);
    await expectNoViolations(page);

    await page.getByRole("button", { name: "Back" }).click();
    await expect(page).toHaveURL(/#step_1$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("The Targeted Laptop");
    await expect(page.getByRole("radio", { checked: true })).toHaveCount(0);
    await expect(page.getByRole("radio", { name: /Go forward/ })).toHaveCount(0);
  });

  test("advance moves to step 2, shows the feedback and focuses the heading", async ({ page }) => {
    await choose(page, /Inspect what triggered/);
    await expect(page).toHaveURL(/#step_2$/);
    await expect(page.locator("#step-title")).toBeFocused();
    await expect(page.getByRole("status")).toContainText("right call");
    await expectNoViolations(page);
  });

  test("game over explains what you did right and what went wrong", async ({ page }) => {
    await choose(page, /Inspect what triggered/);
    await choose(page, /Force or jam/);
    await expect(page).toHaveURL(/#step_game_over$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Game over");
    await expect(page.getByRole("heading", { level: 2, name: "What you did right" })).toBeVisible();
    await expect(page.locator("#game li").filter({ hasText: "You read the white-hat prompt" })).toBeVisible();
    await expect(page.locator("#game li").filter({ hasText: "unattended badge" })).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 2, name: "What went wrong" })).toBeVisible();
    await expect(page.locator("#game .govuk-inset-text")).toContainText("Forcing the lock");
    await expect(page.getByRole("radio")).toHaveCount(0);
    await expectNoViolations(page);

    await page.getByRole("button", { name: "Start from the beginning" }).click();
    await expect(page).toHaveURL(/#start$/);
    await expect(page.getByRole("button", { name: "Start" })).toBeVisible();
  });

  test("game over on the first step says no progress was made", async ({ page }) => {
    await choose(page, /Pull the power/);
    await expect(page.getByText("You didn't get past the first step")).toBeVisible();
    await expect(page.locator("#game .govuk-inset-text")).toContainText("Wiping the machine");
  });
});
