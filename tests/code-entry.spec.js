const { test, expect } = require("@playwright/test");
const { expectNoViolations } = require("./helpers/axe");
const { startGame, choose } = require("./helpers/game");

const CODE_RADIO = "Type a code into the lift keypad.";

test.describe("Step 3 code entry", () => {
  test.beforeEach(async ({ page }) => {
    await startGame(page);
    await choose(page, /Message the security team/);
    await choose(page, /Use the badge found on the desk/);
    await expect(page).toHaveURL(/#step_3$/);
  });

  test("has two options, and the code field only appears when the code option is chosen", async ({ page }) => {
    await expect(page.getByRole("radio")).toHaveCount(2);
    await expect(page.getByRole("radio").first()).toHaveAccessibleName(/Pry open the lift/);
    await expect(page.getByLabel("Lift keypad code")).toBeHidden();

    await page.getByRole("radio", { name: CODE_RADIO }).check();
    await expect(page.getByLabel("Lift keypad code")).toBeVisible();
    await expect(page.getByText("Enter numbers only.")).toBeVisible();

    await page.getByRole("radio", { name: /Pry open/ }).check();
    await expect(page.getByLabel("Lift keypad code")).toBeHidden();
  });

  test("the code 101074 opens the lift and moves on to step 4", async ({ page }) => {
    await choose(page, { code: "101074" });
    await expect(page).toHaveURL(/#step_4$/);
    await expect(page.getByRole("status")).toContainText("A secret left in public code is not a secret.");
  });

  for (const code of ["10-10-74", "10 10 74"]) {
    test(`the code "${code}" is rejected as not numbers only`, async ({ page }) => {
      await choose(page, { code });
      await expect(page.locator("#error-summary")).toContainText("Enter numbers only");
      await expect(page.locator("#code-error")).toContainText("Enter numbers only");
      await expect(page).toHaveURL(/#step_3$/);
    });
  }

  for (const code of ["1234", "0000", "10107", "1010741", "12345678901234"]) {
    test(`the wrong number "${code}" opens the Oops screen`, async ({ page }) => {
      await choose(page, { code });
      await expect(page).toHaveURL(/#oops$/);
      await expect(page.locator("#game .govuk-inset-text")).toContainText("keypad beeps and rejects that code");
    });
  }

  test("after a wrong number, Back returns to a fresh step 3 where you can succeed", async ({ page }) => {
    await choose(page, { code: "0000" });
    await page.getByRole("button", { name: "Back" }).click();
    await expect(page).toHaveURL(/#step_3$/);
    await expect(page.getByRole("radio", { name: CODE_RADIO })).not.toBeChecked();
    await expect(page.getByLabel("Lift keypad code")).toBeHidden();
    await choose(page, { code: "101074" });
    await expect(page).toHaveURL(/#step_4$/);
  });

  test("an empty field shows an error and the summary link focuses the field without leaving the step", async ({ page }) => {
    await page.getByRole("radio", { name: CODE_RADIO }).check();
    await page.getByRole("button", { name: "Continue" }).click();

    const summary = page.locator("#error-summary");
    await expect(summary).toContainText("Enter a code");
    await expect(page.locator("#code-error")).toContainText("Enter a code");
    await expect(page.getByLabel("Lift keypad code")).toHaveAttribute("aria-describedby", /code-error/);

    await summary.getByRole("link", { name: "Enter a code" }).click();
    await expect(page.getByLabel("Lift keypad code")).toBeFocused();
    await expect(page).toHaveURL(/#step_3$/);
  });

  test("letters show a numbers-only error rather than counting as a wrong guess", async ({ page }) => {
    await choose(page, { code: "abc123" });
    await expect(page.locator("#error-summary")).toContainText("Enter numbers only");
    await expect(page).toHaveURL(/#step_3$/);
  });

  test("the error clears once a number is entered", async ({ page }) => {
    await choose(page, { code: "" });
    await expect(page.locator("#error-summary")).toBeVisible();
    await page.getByLabel("Lift keypad code").fill("0000");
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.locator("#error-summary")).toHaveCount(0);
    await expect(page.locator("#game .govuk-error-message")).toHaveCount(0);
  });

  test("the no-selection error link focuses the first option without leaving the step", async ({ page }) => {
    await page.getByRole("button", { name: "Continue" }).click();
    await page.locator("#error-summary").getByRole("link", { name: "Select an option" }).click();
    await expect(page.getByRole("radio").first()).toBeFocused();
    await expect(page).toHaveURL(/#step_3$/);
  });

  test("prying open the panel is a game over", async ({ page }) => {
    await choose(page, /Pry open the lift/);
    await expect(page).toHaveURL(/#step_game_over$/);
  });

  test("works by keyboard: choose the option, tab to the field, type, press Enter", async ({ page }) => {
    await page.getByRole("radio", { name: CODE_RADIO }).focus();
    await page.keyboard.press("Space");
    await page.keyboard.press("Tab");
    await expect(page.getByLabel("Lift keypad code")).toBeFocused();
    await page.keyboard.type("101074");
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#step_4$/);
  });

  test("the open field has no WCAG 2.2 AA violations", async ({ page }) => {
    await page.getByRole("radio", { name: CODE_RADIO }).check();
    await expectNoViolations(page);
  });

  test("the field with an error has no WCAG 2.2 AA violations", async ({ page }) => {
    await choose(page, { code: "" });
    await expect(page.locator("#error-summary")).toBeVisible();
    await expectNoViolations(page);
  });
});
