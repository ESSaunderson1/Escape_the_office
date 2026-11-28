const { test, expect } = require("@playwright/test");
const { expectNoViolations } = require("./helpers/axe");
const { startGame, choose } = require("./helpers/game");

async function reachStep5(page) {
  await startGame(page);
  await choose(page, /Inspect what triggered/);
  await choose(page, /Use the unattended ID badge/);
  await choose(page, { code: "101074" });
  await page.getByRole("switch").check();
  await choose(page, /Switch the display to high contrast/);
  await expect(page).toHaveURL(/#step_5$/);
}

test.describe("Step 5 risk reports", () => {
  test.beforeEach(async ({ page }) => {
    await reachStep5(page);
  });

  test("shows three report cards titled A, B and C from top to bottom, whatever the shuffle", async ({ page }) => {
    const titles = page.locator(".risk-report .govuk-summary-card__title");
    await expect(titles).toHaveText(["Report A", "Report B", "Report C"]);
    await expect(page.getByRole("radio")).toHaveCount(3);
    await expect(page.getByRole("radio", { name: "Submit Report A" })).toBeVisible();
    await expect(page.getByRole("radio", { name: "Submit Report C" })).toBeVisible();
  });

  test("each radio is described by its own report so screen readers read it together", async ({ page }) => {
    const radio = page.getByRole("radio", { name: "Submit Report B" });
    const reportText = await page.locator(".risk-report").nth(1).innerText();
    const describedBy = await radio.getAttribute("aria-describedby");
    expect(await page.locator(`#${describedBy}`).innerText()).toBe(reportText);
  });

  test("the accurate report lists the four findings from steps 1 to 4", async ({ page }) => {
    const accurate = page.locator(".risk-report", { hasText: "A lift override code was hardcoded" });
    await expect(accurate.locator(".govuk-summary-list__row")).toHaveCount(4);
  });

  test("no drink choice is offered", async ({ page }) => {
    await expect(page.locator("#game")).not.toContainText(/latte|black coffee/i);
  });

  test("the vague report opens Oops and Back keeps the same report order", async ({ page }) => {
    const before = await page.locator(".risk-report").allInnerTexts();
    await choose(page, { report: "Someone should probably take a look" });
    await expect(page).toHaveURL(/#oops$/);
    await expect(page.locator("#game .govuk-inset-text")).toContainText("one vague line");
    await page.getByRole("button", { name: "Back" }).click();
    expect(await page.locator(".risk-report").allInnerTexts()).toEqual(before);
  });

  test("the falsified report is a game over that lists the four earlier right choices", async ({ page }) => {
    await choose(page, { report: "No issues found" });
    await expect(page).toHaveURL(/#step_game_over$/);
    await expect(page.locator("#game li")).toHaveCount(4);
    await expect(page.locator("#game .govuk-inset-text")).toContainText("Falsifying a risk report");
  });

  test("the accurate report moves on to step 6", async ({ page }) => {
    await choose(page, { report: "A lift override code was hardcoded" });
    await expect(page).toHaveURL(/#step_6$/);
    await expect(page.getByRole("status")).toContainText("favourite drink");
  });

  test("has no WCAG 2.2 AA violations, on desktop and a small screen", async ({ page }) => {
    await expectNoViolations(page);
    await page.setViewportSize({ width: 320, height: 700 });
    await expectNoViolations(page);
    const overflows = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    expect(overflows).toBe(false);
  });
});
