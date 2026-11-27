const { test, expect } = require("@playwright/test");
const { expectNoViolations } = require("./helpers/axe");

test.describe("Start screen", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("#step-title")).toBeVisible();
  });

  test("shows the game title in the service bar and tab title", async ({ page }) => {
    const title = "Selected: Cyber & Accessibility Escape Room";
    await expect(page.locator("#service-name")).toHaveText(title);
    await expect(page).toHaveTitle(title);
  });

  test("shows step 1 with three radio options and the safety note", async ({ page }) => {
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "The Targeted Laptop & White-Hat Clue"
    );
    await expect(page.getByRole("heading", { level: 2, name: "Make a selection" })).toBeVisible();
    await expect(page.getByRole("radio")).toHaveCount(3);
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
