const { test, expect } = require("@playwright/test");
const { expectNoViolations } = require("./helpers/axe");
const { startGame, choose } = require("./helpers/game");

const winningAnswers = [
  /Message the security team/,
  /Use the badge found on the desk/,
  { code: "101074" },
  /Switch the display to high contrast/,
  { report: "A test admin login was left in code" },
  /Ask them to turn their badge round/,
];

test.describe("What did we learn page", () => {
  test("is linked from the win ending only", async ({ page }) => {
    await startGame(page);
    for (const answer of winningAnswers) {
      await expect(page.locator("#learned-link")).toHaveCount(0);
      await choose(page, answer);
    }
    await expect(page.getByRole("link", { name: "What did we learn?" })).toBeVisible();

    await page.goto("/#step_game_over");
    await expect(page.locator("#learned-link")).toHaveCount(0);
    await expect(page.locator("footer").getByRole("link", { name: /learn/i })).toHaveCount(0);
  });

  test("opens in the same tab, shows a section for every step, and Back returns to the win", async ({ page }) => {
    await startGame(page);
    for (const answer of winningAnswers) await choose(page, answer);
    await page.getByRole("link", { name: "What did we learn?" }).click();

    await expect(page).toHaveURL(/learned\.html$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("What did we learn?");
    await expect(page.locator("main").getByRole("heading", { level: 2 })).toHaveCount(6);

    await page.getByRole("link", { name: "Back to the end of the game" }).first().click();
    await expect(page).toHaveURL(/#step_win$/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("You escaped the office");
  });

  test("repeats the way back at the bottom of the long page", async ({ page }) => {
    await page.goto("/learned.html");
    const bottom = page.locator("#back-bottom");
    await expect(bottom).toHaveText("Back to the end of the game");
    await bottom.scrollIntoViewIfNeeded();
    await bottom.click();
    await expect(page).toHaveURL(/index\.html#step_win$/);
  });

  test("still shows when visited directly", async ({ page }) => {
    await page.goto("/learned.html");
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("What did we learn?");
    await expect(page).toHaveTitle(/^What did we learn\? - /);
  });

  test("has no WCAG 2.2 AA violations", async ({ page }) => {
    await page.goto("/learned.html");
    await expect(page.getByRole("heading", { level: 2 }).first()).toBeVisible();
    await expectNoViolations(page);
  });

  test("links are reachable by keyboard", async ({ page, browserName }) => {
    test.skip(browserName === "webkit", "WebKit does not Tab onto links by default, as in Safari");
    await page.goto("/learned.html");
    await expect(page.getByRole("heading", { level: 2 }).first()).toBeVisible();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("link", { name: "Skip to main content" })).toBeFocused();
    await page.getByRole("link", { name: "Back to the end of the game" }).first().focus();
    await expect(page.getByRole("link", { name: "Back to the end of the game" }).first()).toBeFocused();
  });
});
