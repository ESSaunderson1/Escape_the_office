const { test, expect } = require("@playwright/test");
const { expectNoViolations } = require("./helpers/axe");
const { startGame } = require("./helpers/game");

test.describe("Start page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#step-title")).toBeVisible();
  });

  test("shows the game title in the heading, service bar and tab title", async ({ page }) => {
    const title = "Selected: Cyber & Accessibility Escape Room";
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
    await expect(page.locator("#service-name")).toHaveText(title);
    await expect(page).toHaveTitle(title);
  });

  test("shows the instructions before the story, then the challenge question and a Start button", async ({ page }) => {
    await expect(page.getByRole("heading", { level: 2, name: "How this works" })).toBeVisible();
    await expect(page.getByText("choose the option you think is best")).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "The scenario" })).toBeVisible();
    const order = await page.locator("#game").innerText();
    expect(order.indexOf("How this works")).toBeLessThan(order.indexOf("The scenario"));
    await expect(page.getByText("The office lights go out.")).toBeVisible();
    await expect(page.getByText("Are you up for the challenge?")).toBeVisible();
    await expect(page.getByRole("button", { name: "Start" })).toHaveClass(/govuk-button--start/);
    await expect(page.getByRole("radio")).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Back" })).toHaveCount(0);
    await expect(page.locator("#safety-note")).toBeHidden();
  });

  test("the Start button works by keyboard", async ({ page }) => {
    await page.getByRole("button", { name: "Start" }).focus();
    await page.keyboard.press("Enter");
    await expect(page).toHaveURL(/#step_1$/);
    await expect(page.locator("#step-title")).toBeFocused();
  });

  test("the footer gives an email address for feedback and accessibility problems", async ({ page }) => {
    const footer = page.getByRole("contentinfo");
    await expect(footer).toContainText("Feedback, or a problem with accessibility?");
    await expect(footer.getByRole("link", { name: "escapetheoffice@duck.com" })).toHaveAttribute("href", "mailto:escapetheoffice@duck.com");
  });

  test("has no WCAG 2.2 AA violations", async ({ page }) => {
    await expectNoViolations(page);
  });
});

test.describe("Step 1", () => {
  test.beforeEach(async ({ page }) => {
    await startGame(page);
  });

  test("shows the step with three radio options, Back link and the safety note", async ({ page }) => {
    await expect(page.getByText("Why me? You think to yourself")).toBeVisible();
    await expect(page.locator(".laptop-screen")).toContainText("You have been selected.");
    await expect(page.getByRole("heading", { level: 2, name: "Make a selection" })).toBeVisible();
    await expect(page.getByRole("radio")).toHaveCount(3);
    await expect(page.getByRole("link", { name: "Back" })).toBeVisible();
    await expect(page.locator("#safety-note")).toContainText(
      "building – including the security team downstairs – is safe"
    );
  });

  test("Continue with no selection shows the GOV.UK error summary", async ({ page }) => {
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByRole("alert")).toContainText("Select an option");
    await expect(page.locator("#option-error")).toContainText("Select an option");
    await expectNoViolations(page);
  });

  test("radios and Continue are reachable and usable by keyboard", async ({ page }) => {
    await page.getByRole("radio").first().focus();
    await page.keyboard.press("Space");
    await expect(page.getByRole("radio").first()).toBeChecked();
    await page.keyboard.press("Tab");
    await expect(page.getByRole("button", { name: "Continue" })).toBeFocused();
  });

  test("has no WCAG 2.2 AA violations", async ({ page }) => {
    await expectNoViolations(page);
  });
});
