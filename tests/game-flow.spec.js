const { test, expect } = require("@playwright/test");
const { expectNoViolations } = require("./helpers/axe");
const { startGame, choose } = require("./helpers/game");

const steps = [
  { good: /Message the security team/, bad: /Type your username/ },
  { good: /Use the badge found on the desk/, bad: /Force the lock/ },
  { good: { code: "101074" }, bad: /Pry open the lift/ },
  { good: /Switch the display to high contrast/, bad: /Let go of the handrail/ },
  { good: { report: "A test admin login was left in code" }, bad: { report: "No issues found" } },
  { good: /Ask them to turn their badge round/, bad: /Hand over the report and the drink/ },
];

test.describe("Whole game", () => {
  test("playing every correct answer reaches the win ending", async ({ page }) => {
    await startGame(page);
    for (const step of steps) {
      const toggle = page.getByRole("switch");
      if (await toggle.count()) await toggle.check();
      await expectNoViolations(page);
      await choose(page, step.good);
    }
    await expect(page).toHaveURL(/#step_win$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "You escaped the office"
    );
    await expect(page.getByRole("radio")).toHaveCount(0);
    await expect(page.getByText("You still have the old badge from the desk. Hand it in to security, so it can be switched off. In real life, you would hand it in as soon as you found it, you wouldn't use it.", { exact: true })).toBeVisible();
    await expect(page.getByRole("link", { name: "Back" })).toBeVisible();
    await expect(page.locator("#safety-note")).toBeHidden();
    await expectNoViolations(page);

    await page.getByRole("button", { name: "Start from the beginning" }).click();
    await expect(page).toHaveURL(/#start$/);
    await expect(page.getByRole("button", { name: "Start" })).toBeVisible();
  });

  for (const [index, step] of steps.entries()) {
    test(`a wrong choice on step ${index + 1} ends the game with no Back link`, async ({ page }) => {
      await startGame(page);
      for (const earlier of steps.slice(0, index)) await choose(page, earlier.good);
      await choose(page, step.bad);
      await expect(page).toHaveURL(/#step_game_over$/);
      await expect(page.getByRole("link", { name: "Back" })).toHaveCount(0);
      await expect(page.locator("#game li")).toHaveCount(index);
      await expect(page.locator("#safety-note")).toBeVisible();
    });
  }
});
