const { expect } = require("@playwright/test");

// Opens the game and presses Start, leaving the player on step 1
async function startGame(page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page).toHaveURL(/#step_1$/);
  await expect(page.locator("#step-title")).toHaveText("The Targeted Laptop");
}

async function choose(page, text) {
  await page.getByRole("radio", { name: text }).check();
  await page.getByRole("button", { name: "Continue" }).click();
}

module.exports = { startGame, choose };
