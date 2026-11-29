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

test.describe("Winner congratulations and certificate", () => {
  test("the win page congratulates and links to the certificate; no other ending does", async ({ page }) => {
    await startGame(page);
    for (const answer of winningAnswers) {
      await expect(page.locator("#certificate-link")).toHaveCount(0);
      await choose(page, answer);
    }
    await expect(page.getByRole("heading", { level: 2, name: "Congratulations, you saved the building" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Get your certificate" })).toBeVisible();

    await page.goto("/#step_game_over");
    await expect(page.locator("#certificate-link")).toHaveCount(0);
  });

  test("opens in the same tab, and Back returns to the win", async ({ page }) => {
    await page.goto("/certificate.html");
    await expect(page).toHaveTitle(/Your certificate/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Your certificate");
    await page.getByRole("link", { name: "Back to the end of the game" }).click();
    await expect(page).toHaveURL(/#step_win$/);
  });

  test("shows the default recipient, then the typed name, and signs it Mixie Pabranch", async ({ page }) => {
    await page.goto("/certificate.html");
    const certificate = page.getByRole("region", { name: "Certificate of Completion" });
    await expect(certificate.locator("#certificate-name")).toHaveText("an Escape Room graduate");
    await expect(certificate).toContainText("Mixie Pabranch");
    await expect(certificate).toContainText("Chief Digital & Technology Officer");
    await expect(certificate.getByRole("img", { name: "Department for Education" })).toBeVisible();
    await expect(certificate).toContainText("Selected: Cyber & Accessibility Escape Room");
    await expect(certificate.getByRole("listitem")).toHaveCount(6);

    await page.getByLabel("Name to print on the certificate").fill("Alex Example");
    await expect(certificate.locator("#certificate-name")).toHaveText("Alex Example");
    await page.getByLabel("Name to print on the certificate").fill("   ");
    await expect(certificate.locator("#certificate-name")).toHaveText("an Escape Room graduate");
  });

  test("the name field has a label and a hint that screen readers read", async ({ page }) => {
    await page.goto("/certificate.html");
    const input = page.getByLabel("Name to print on the certificate");
    await expect(input).toHaveAccessibleDescription("This is optional");
    await expect(input).toHaveAttribute("autocomplete", "name");
  });

  test("print view shows only the certificate and fits on one page", async ({ page, browserName }) => {
    test.skip(browserName !== "chromium", "page.pdf() only works in Chromium");
    await page.goto("/certificate.html");
    await page.getByLabel("Name to print on the certificate").fill("Alex Example");
    await page.emulateMedia({ media: "print" });
    await expect(page.locator(".govuk-header")).toBeHidden();
    await expect(page.locator(".govuk-footer")).toBeHidden();
    await expect(page.locator(".certificate-controls")).toBeHidden();
    await expect(page.locator(".govuk-back-link")).toBeHidden();
    await expect(page.locator(".certificate")).toBeVisible();
    await expect(page.locator(".certificate__banner")).toHaveCSS("print-color-adjust", "exact");

    const pdf = await page.pdf();
    const pages = (pdf.toString("latin1").match(/\/Type\s*\/Page\b/g) || []).length;
    expect(pages).toBe(1);
  });

  test("has no WCAG 2.2 AA violations, on desktop and a small screen", async ({ page, browserName }) => {
    await page.goto("/certificate.html");
    const nameField = page.getByLabel("Name to print on the certificate");
    // Firefox crashes when axe runs after a name has been entered, so it scans the default name instead
    if (browserName !== "firefox") {
      await nameField.fill("Alex Example");
    }
    await expectNoViolations(page);
    await page.setViewportSize({ width: 320, height: 700 });
    await expectNoViolations(page);
    const overflows = await page.evaluate(() => document.documentElement.scrollWidth > document.documentElement.clientWidth);
    expect(overflows).toBe(false);
  });
});
