const { test, expect } = require("@playwright/test");
const { expectNoViolations } = require("./helpers/axe");
const { startGame, choose } = require("./helpers/game");

async function reachStep3(page) {
  await startGame(page);
  await choose(page, /Message the security team/);
  await choose(page, /Use the badge found on the desk/);
  await expect(page).toHaveURL(/#step_3$/);
}

test.describe("Back and Forward", () => {
  test("step 1 has a Back link to the start page and no Forward option", async ({ page }) => {
    await startGame(page);
    await expect(page.getByRole("radio", { name: /Go forward/ })).toHaveCount(0);
    await page.getByRole("link", { name: "Back" }).click();
    await expect(page.getByRole("button", { name: "Start" })).toBeVisible();
    await expect(page.locator("#step-title")).toBeFocused();
    await expect(page.getByRole("link", { name: "Back" })).toHaveCount(0);
  });

  test("Back link goes back one step at a time, twice goes back two", async ({ page }) => {
    await reachStep3(page);
    await page.getByRole("link", { name: "Back" }).click();
    await expect(page).toHaveURL(/#step_2$/);
    await expect(page.locator("#step-title")).toBeFocused();
    await page.getByRole("link", { name: "Back" }).click();
    await expect(page).toHaveURL(/#step_1$/);
  });

  test("the browser Back button behaves the same as the Back link", async ({ page }) => {
    await reachStep3(page);
    await page.goBack();
    await expect(page).toHaveURL(/#step_2$/);
    await page.goBack();
    await expect(page).toHaveURL(/#step_1$/);
    await expect(page.locator("#step-title")).toHaveText("Why is mine the only laptop still working?");
  });

  test("Forward appears only as an option after going back and replays the path", async ({ page }) => {
    await reachStep3(page);
    await expect(page.getByRole("radio", { name: /Go forward/ })).toHaveCount(0);
    await page.getByRole("link", { name: "Back" }).click();
    const forward = page.getByRole("radio", { name: /Go forward to "/ });
    await expect(forward).toHaveCount(1);
    await expect(page.getByRole("radio")).toHaveCount(4);
    await expectNoViolations(page);

    await forward.check();
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page).toHaveURL(/#step_3$/);
    await expect(page.getByRole("radio", { name: /Go forward/ })).toHaveCount(0);
  });

  test("making a new choice after going back clears Forward", async ({ page }) => {
    await reachStep3(page);
    await page.getByRole("link", { name: "Back" }).click();
    await choose(page, /Use the badge found on the desk/);
    await expect(page).toHaveURL(/#step_3$/);
    await page.getByRole("link", { name: "Back" }).click();
    await page.getByRole("link", { name: "Back" }).click();
    await choose(page, /Message the security team/);
    await expect(page.getByRole("radio", { name: /Go forward/ })).toHaveCount(0);
  });

  test("a wrong answer adds an Oops history entry that Back steps out of", async ({ page }) => {
    await startGame(page);
    await choose(page, /Close the message/);
    await expect(page).toHaveURL(/#oops$/);
    await page.goBack();
    await expect(page).toHaveURL(/#step_1$/);
    await expect(page.locator("#step-title")).toHaveText("Why is mine the only laptop still working?");
    await expect(page.getByRole("radio", { name: /Go forward/ })).toHaveCount(0);
    await choose(page, /Message the security team/);
    await expect(page).toHaveURL(/#step_2$/);
  });

  test("game over hides the Back link", async ({ page }) => {
    await startGame(page);
    await choose(page, /Type your username/);
    await expect(page).toHaveURL(/#step_game_over$/);
    await expect(page.getByRole("link", { name: "Back" })).toHaveCount(0);
    await expect(page.getByRole("radio")).toHaveCount(0);
  });
});
