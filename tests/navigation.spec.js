const { test, expect } = require("@playwright/test");
const { expectNoViolations } = require("./helpers/axe");

async function choose(page, text) {
  await page.getByRole("radio", { name: text }).check();
  await page.getByRole("button", { name: "Continue" }).click();
}

async function reachStep3(page) {
  await page.goto("/");
  await choose(page, /Inspect what triggered/);
  await choose(page, /Use the unattended ID badge/);
  await expect(page).toHaveURL(/#step_3$/);
}

test.describe("Back and Forward", () => {
  test("no Back link or Forward option on the first step", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("link", { name: "Back" })).toHaveCount(0);
    await expect(page.getByRole("radio", { name: /Go forward/ })).toHaveCount(0);
  });

  test("Back link goes back one step at a time, twice goes back two", async ({ page }) => {
    await reachStep3(page);
    await page.getByRole("link", { name: "Back" }).click();
    await expect(page).toHaveURL(/#step_2$/);
    await expect(page.locator("#step-title")).toBeFocused();
    await page.getByRole("link", { name: "Back" }).click();
    await expect(page).toHaveURL(/localhost:8765\/$/);
    await expect(page.getByRole("link", { name: "Back" })).toHaveCount(0);
  });

  test("the browser Back button behaves the same as the Back link", async ({ page }) => {
    await reachStep3(page);
    await page.goBack();
    await expect(page).toHaveURL(/#step_2$/);
    await page.goBack();
    await expect(page).toHaveURL(/localhost:8765\/$/);
    await expect(page.locator("#step-title")).toHaveText("The Targeted Laptop & White-Hat Clue");
  });

  test("Forward appears only as an option after going back and replays the path", async ({ page }) => {
    await reachStep3(page);
    await expect(page.getByRole("radio", { name: /Go forward/ })).toHaveCount(0);
    await page.getByRole("link", { name: "Back" }).click();
    const forward = page.getByRole("radio", { name: /Go forward to "The Targeted Laptop|Go forward to "/ });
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
    await choose(page, /Use the unattended ID badge/);
    await expect(page).toHaveURL(/#step_3$/);
    await page.getByRole("link", { name: "Back" }).click();
    await page.getByRole("link", { name: "Back" }).click();
    await choose(page, /Inspect what triggered/);
    await expect(page.getByRole("radio", { name: /Go forward/ })).toHaveCount(0);
  });

  test("a retry does not add a history entry", async ({ page }) => {
    await page.goto("/");
    await choose(page, /Post in the team chat/);
    await choose(page, /Inspect what triggered/);
    await page.goBack();
    await expect(page).toHaveURL(/\/#?step_1$|\/$/);
    await expect(page.locator("#step-title")).toHaveText("The Targeted Laptop & White-Hat Clue");
  });

  test("terminal loss hides the Back link", async ({ page }) => {
    await page.goto("/");
    await choose(page, /Pull the power/);
    await expect(page).toHaveURL(/#step_terminal_loss$/);
    await expect(page.getByRole("link", { name: "Back" })).toHaveCount(0);
    await expect(page.getByRole("radio")).toHaveCount(0);
  });
});
