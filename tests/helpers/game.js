const { expect } = require("@playwright/test");

// Opens the game and presses Start, leaving the player on step 1
async function startGame(page) {
  await page.goto("/");
  await page.getByRole("button", { name: "Start" }).click();
  await expect(page).toHaveURL(/#step_1$/);
  await expect(page.locator("#step-title")).toHaveText("Why is mine the only laptop still working?");
}

// `answer` is a label (text or regex) for a radio, { code } to type a code on Step 3,
// or { report } to pick the Step 5 report card containing that text
async function choose(page, answer) {
  if (answer && answer.code !== undefined) {
    await page.getByRole("radio", { name: "Type a code into the lift keypad." }).check();
    await page.getByLabel("Lift keypad code").fill(answer.code);
  } else if (answer && answer.report !== undefined) {
    const id = await page.locator(".issue-report", { hasText: answer.report }).getAttribute("id");
    await page.locator(`input[aria-describedby="${id}"]`).check();
  } else {
    // Step 4 only accepts the high contrast answer once the switch is on
    const switchControl = page.getByRole("switch");
    if (/Switch the display to high contrast/.test(String(answer)) && (await switchControl.count())) await switchControl.check();
    await page.getByRole("radio", { name: answer }).check();
  }
  await page.getByRole("button", { name: "Continue" }).click();
}

module.exports = { startGame, choose };
