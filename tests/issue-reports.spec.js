const { test, expect } = require("@playwright/test");
const { expectNoViolations } = require("./helpers/axe");
const { startGame, choose } = require("./helpers/game");

async function reachStep5(page) {
  await startGame(page);
  await choose(page, /Message the security team/);
  await choose(page, /Use the badge found on the desk/);
  await choose(page, { code: "101074" });
  await page.getByRole("switch").check();
  await choose(page, /Switch the display to high contrast/);
  await expect(page).toHaveURL(/#step_5$/);
}

test.describe("Step 5 issue reports", () => {
  test.beforeEach(async ({ page }) => {
    await reachStep5(page);
  });

  test("shows three report cards titled A, B and C from top to bottom, whatever the shuffle", async ({ page }) => {
    const titles = page.locator(".issue-report .govuk-summary-card__title");
    await expect(titles).toHaveText(["Report A", "Report B", "Report C"]);
    await expect(page.getByRole("radio")).toHaveCount(3);
    await expect(page.getByRole("radio", { name: "Submit Report A" })).toBeVisible();
    await expect(page.getByRole("radio", { name: "Submit Report C" })).toBeVisible();
  });

  test("the page and prompt say issue report, not risk report", async ({ page }) => {
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Which report would you submit?");
    await expect(page.locator("#game")).not.toContainText(/risk report/i);
  });

  test("each radio sits inside the same group as its report", async ({ page }) => {
    const groups = page.locator(".issue-report-group");
    await expect(groups).toHaveCount(3);
    for (let i = 0; i < 3; i++) {
      await expect(groups.nth(i).locator(".issue-report")).toHaveCount(1);
      await expect(groups.nth(i).getByRole("radio")).toHaveCount(1);
    }
  });

  test("each radio is described by its own report so screen readers read it together", async ({ page }) => {
    const radio = page.getByRole("radio", { name: "Submit Report B" });
    const reportText = await page.locator(".issue-report").nth(1).innerText();
    const describedBy = await radio.getAttribute("aria-describedby");
    expect(await page.locator(`#${describedBy}`).innerText()).toBe(reportText);
  });

  test("the accurate report rates its four findings Amber, Red, Red, Amber, with the word shown", async ({ page }) => {
    const accurate = page.locator(".issue-report", {     hasText: "A test admin login was left in code" });
    const rows = accurate.locator(".govuk-summary-list__row");
    await expect(rows).toHaveCount(4);
    await expect(rows.locator(".govuk-tag")).toHaveText(["Rating: Amber", "Rating: Red", "Rating: Red", "Rating: Amber"]);
    await expect(rows.nth(1).locator(".govuk-tag")).toHaveClass(/govuk-tag--red/);
    await expect(rows.nth(0).locator(".govuk-tag")).toHaveClass(/govuk-tag--orange/);
  });

  test("the vague report has no ratings and the falsified report rates everything Green", async ({ page }) => {
    const vague = page.locator(".issue-report", { hasText: "Someone should probably take a look" });
    await expect(vague.locator(".govuk-tag")).toHaveCount(0);
    const falsified = page.locator(".issue-report", { hasText: "No issues found" });
    await expect(falsified.locator(".govuk-tag")).toHaveText(["Rating: Green", "Rating: Green", "Rating: Green", "Rating: Green"]);
  });

  test("no drink choice is offered", async ({ page }) => {
    await expect(page.locator("#game")).not.toContainText(/latte|black coffee/i);
  });

  test("the vague report opens Oops and Back keeps the same report order", async ({ page }) => {
    const before = await page.locator(".issue-report").allInnerTexts();
    await choose(page, { report: "Someone should probably take a look" });
    await expect(page).toHaveURL(/#oops$/);
    await expect(page.locator("#game .govuk-inset-text")).toContainText("one vague line");
    await page.getByRole("button", { name: "Back" }).click();
    expect(await page.locator(".issue-report").allInnerTexts()).toEqual(before);
  });

  test("the falsified report is a game over that lists the four earlier right choices", async ({ page }) => {
    await choose(page, { report: "No issues found" });
    await expect(page).toHaveURL(/#step_game_over$/);
    await expect(page.locator("#game li")).toHaveCount(4);
    await expect(page.locator("#game .govuk-inset-text")).toContainText("Falsifying an issue report");
  });

  test("the accurate report moves on to step 6", async ({ page }) => {
    await choose(page, { report: "A test admin login was left in code" });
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

test("the learned page links to the Orange Book and opens it in a new tab", async ({ page }) => {
  await page.goto("/learned.html");
  const link = page.getByRole("link", { name: /The Orange Book/ });
  await expect(link).toHaveAttribute("href", "https://www.gov.uk/government/publications/orange-book");
  await expect(link).toHaveAttribute("target", "_blank");
  await expect(link).toHaveAttribute("rel", /noopener/);
  await expect(page.getByRole("heading", { level: 2 }).nth(4)).toContainText("Which report would you submit?");
});
