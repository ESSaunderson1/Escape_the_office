const { test, expect } = require("@playwright/test");
const { expectNoViolations } = require("./helpers/axe");
const { startGame, choose } = require("./helpers/game");

test.describe("Step outcomes", () => {
  test.beforeEach(async ({ page }) => {
    await startGame(page);
  });

  test("a wrong answer opens the Oops screen, and Back returns to a fresh step", async ({ page }) => {
    await choose(page, /Close the message/);
    await expect(page).toHaveURL(/#oops$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Oops");
    await expect(page.getByRole("heading", { level: 2, name: "What went wrong" })).toBeVisible();
    await expect(page.locator("#game .govuk-inset-text")).toContainText("Staying quiet gives an attacker more time");
    await expect(page.getByRole("radio")).toHaveCount(0);
    await expectNoViolations(page);

    await page.getByRole("button", { name: "Back" }).click();
    await expect(page).toHaveURL(/#step_1$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Why is mine the only laptop still working?");
    await expect(page.getByRole("radio", { checked: true })).toHaveCount(0);
    await expect(page.getByRole("radio", { name: /Go forward/ })).toHaveCount(0);
  });

  test("advance moves to step 2, shows the feedback and focuses the heading", async ({ page }) => {
    await choose(page, /Message the security team/);
    await expect(page).toHaveURL(/#step_2$/);
    await expect(page.locator("#step-title")).toBeFocused();
    await expect(page.getByRole("status")).toContainText("Your report has been received");
    await expect(page.locator("#feedback .laptop-screen")).toContainText("Reporting first was the right call");
    await expectNoViolations(page);
  });

  test("game over explains what you did right and what went wrong", async ({ page }) => {
    await choose(page, /Message the security team/);
    await choose(page, /Force or jam/);
    await expect(page).toHaveURL(/#step_game_over$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Game over");
    await expect(page.getByRole("heading", { level: 2, name: "What you did right" })).toBeVisible();
    await expect(page.locator("#game li").filter({ hasText: "You reported the link to security" })).toBeVisible();
    await expect(page.locator("#game li").filter({ hasText: "unattended badge" })).toHaveCount(0);
    await expect(page.getByRole("heading", { level: 2, name: "What went wrong" })).toBeVisible();
    await expect(page.locator("#game .govuk-inset-text")).toContainText("Forcing the lock");
    await expect(page.getByRole("radio")).toHaveCount(0);
    await expectNoViolations(page);

    await page.getByRole("button", { name: "Start from the beginning" }).click();
    await expect(page).toHaveURL(/#start$/);
    await expect(page.getByRole("button", { name: "Start" })).toBeVisible();
  });

  test("game over on the first step credits noticing the odd laptop", async ({ page }) => {
    await choose(page, /Type your username/);
    await expect(page.getByText("You noticed your laptop was behaving differently")).toBeVisible();
    await expect(page.locator("#game .govuk-inset-text")).toContainText("fake login page");
  });
});
