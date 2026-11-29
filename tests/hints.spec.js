const { test, expect } = require("@playwright/test");
const { expectNoViolations } = require("./helpers/axe");
const { startGame, choose } = require("./helpers/game");

test.describe("Hints", () => {
  test.beforeEach(async ({ page }) => {
    await startGame(page);
  });

  test("the hint starts collapsed and the heading keeps focus", async ({ page }) => {
    const hint = page.locator("details#hint");
    await expect(hint).toBeVisible();
    await expect(hint).not.toHaveAttribute("open", "");
    await expect(page.getByText("Your laptop is your only way")).toBeHidden();
    await choose(page, /Message the security team/);
    await expect(page.locator("#step-title")).toBeFocused();
    await expect(page.locator("details#hint")).not.toHaveAttribute("open", "");
  });

  test("Enter opens and Space closes the hint by keyboard", async ({ page }) => {
    const summary = page.locator("details#hint > summary");
    await page.locator("#step-title").focus();
    await page.keyboard.press("Tab");
    await expect(summary).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator("details#hint")).toHaveAttribute("open", "");
    await expect(page.getByText("Your laptop is your only way")).toBeVisible();
    await expectNoViolations(page);
    await page.keyboard.press("Space");
    await expect(page.locator("details#hint")).not.toHaveAttribute("open", "");
  });

  test("an open hint resets after a wrong answer and on the next step", async ({ page }) => {
    await page.getByText("Need a hint?").click();
    await choose(page, /Close the message/);
    await page.getByRole("button", { name: "Back" }).click();
    await expect(page.locator("details#hint")).not.toHaveAttribute("open", "");
    await choose(page, /Message the security team/);
    await expect(page.locator("details#hint")).not.toHaveAttribute("open", "");
  });

  test("a hint resets to collapsed when going back to a step", async ({ page }) => {
    await page.getByText("Need a hint?").click();
    await choose(page, /Message the security team/);
    await page.getByRole("link", { name: "Back" }).click();
    await expect(page.locator("details#hint")).not.toHaveAttribute("open", "");
  });

  test("steps with no hint text show no hint control", async ({ page }) => {
    await page.route("**/data/game.json", async (route) => {
      const response = await route.fetch();
      const game = await response.json();
      game.steps.step_1.hint = [];
      await route.fulfill({ response, json: game });
    });
    await page.goto("/?no-hint#step_1");
    await expect(page.locator("#step-title")).toBeVisible();
    await expect(page.locator("details")).toHaveCount(0);
  });

  test("the placeholder hint on every step has no axe violations when open", async ({ page }) => {
    const advance = [
      /Message the security team/,
      /Use the unattended ID badge/,
      { code: "101074" },
      /Switch the display to high contrast/,
      { report: "A lift override code was hardcoded" },
    ];
    for (const answer of advance) {
      await choose(page, answer);
      await page.getByText("Need a hint?").click();
      const hint = answer.code !== undefined ? "Does this meet WCAG 2.2 AA?" : "hint text";
      await expect(page.getByText(hint, { exact: true })).toBeVisible();
      const toggle = page.getByRole("switch");
      if (await toggle.count()) await toggle.check();
      await expectNoViolations(page);
    }
  });
});
