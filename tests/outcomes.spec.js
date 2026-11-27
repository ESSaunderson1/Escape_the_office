const { test, expect } = require("@playwright/test");
const { expectNoViolations } = require("./helpers/axe");
const { startGame, choose } = require("./helpers/game");

test.describe("Step outcomes", () => {
  test.beforeEach(async ({ page }) => {
    await startGame(page);
  });

  test("retry shows feedback, clears the selection and stays on the step", async ({ page }) => {
    await choose(page, /Post in the team chat/);
    await expect(page.getByRole("status")).toContainText("Wrong option");
    await expect(page.getByRole("radio", { checked: true })).toHaveCount(0);
    await expect(page).toHaveURL(/#step_1$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("The Targeted Laptop");
    await expectNoViolations(page);
  });

  test("advance moves to step 2, shows the feedback and focuses the heading", async ({ page }) => {
    await choose(page, /Inspect what triggered/);
    await expect(page).toHaveURL(/#step_2$/);
    await expect(page.locator("#step-title")).toBeFocused();
    await expect(page.getByRole("status")).toContainText("white-hat prompt");
    await expectNoViolations(page);
  });

  test("terminal loss shows the ending with only Start from the beginning", async ({ page }) => {
    await choose(page, /Pull the power/);
    await expect(page).toHaveURL(/#step_terminal_loss$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "Exercise Ended: Start From the Beginning"
    );
    await expect(page.getByRole("radio")).toHaveCount(0);
    await expectNoViolations(page);

    await page.getByRole("button", { name: "Start from the beginning" }).click();
    await expect(page).toHaveURL(/#start$/);
    await expect(page.getByRole("button", { name: "Start" })).toBeVisible();
  });
});
