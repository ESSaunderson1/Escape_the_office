const { test, expect } = require("@playwright/test");
const { scan, expectNoViolations } = require("./helpers/axe");
const { startGame, choose } = require("./helpers/game");

const EXCLUDE = ["step-4-low-contrast-message"];

async function reachStep4(page) {
  await startGame(page);
  await choose(page, /Message the security team/);
  await choose(page, /Use the badge found on the desk/);
  await choose(page, { code: "101074" });
  await expect(page).toHaveURL(/#step_4$/);
}

function luminance([r, g, b]) {
  const [R, G, B] = [r, g, b].map((v) => {
    const c = v / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  });
  return 0.2126 * R + 0.7152 * G + 0.0722 * B;
}

async function contrastRatio(page) {
  const [fg, bg] = await page.evaluate(() => {
    const style = getComputedStyle(document.getElementById("low-contrast-message"));
    const parse = (value) => value.match(/\d+/g).slice(0, 3).map(Number);
    return [parse(style.color), parse(style.backgroundColor)];
  });
  const [lighter, darker] = [luminance(fg), luminance(bg)].sort((a, b) => b - a);
  return (lighter + 0.05) / (darker + 0.05);
}

test.describe("Step 4 low-contrast challenge", () => {
  test.beforeEach(async ({ page }) => {
    await reachStep4(page);
  });

  test("shows the faint message and a switch that starts off", async ({ page }) => {
    await expect(page.locator("#low-contrast-message")).toContainText("Follow the handrail");
    const toggle = page.getByRole("switch", { name: "Switch display to high contrast" });
    await expect(toggle).not.toBeChecked();
  });

  test("before: the faint message is excluded from the contrast rule only, and the rest passes", async ({ page }) => {
    await expectNoViolations(page, { excludeIds: EXCLUDE });
  });

  test("honesty check: without the exclusion the message fails colour contrast", async ({ page }) => {
    const violations = await scan(page);
    expect(violations.map((v) => v.id)).toEqual(["color-contrast"]);
    expect(violations[0].nodes.map((n) => n.target.join(" "))).toEqual(["#low-contrast-message"]);
  });

  test("guard: the faint text stays below 3:1, and high contrast passes 4.5:1", async ({ page }) => {
    expect(await contrastRatio(page)).toBeLessThan(3);
    await page.getByRole("switch").check();
    expect(await contrastRatio(page)).toBeGreaterThanOrEqual(4.5);
  });

  test("the switch works by keyboard and shows a visible focus ring", async ({ page }) => {
    await page.locator("#step-title").focus();
    await page.keyboard.press("Tab");
    const toggle = page.getByRole("switch");
    await expect(toggle).toBeFocused();
    await expect(page.locator(".contrast-switch__track")).toHaveCSS("outline-style", "solid");
    await page.keyboard.press("Space");
    await expect(toggle).toBeChecked();
    await page.keyboard.press("Space");
    await expect(toggle).not.toBeChecked();
  });

  test("after: with high contrast on, the whole page passes with no exclusion", async ({ page }) => {
    await page.getByRole("switch").check();
    await expectNoViolations(page);
  });

  test("the switch resets to off when you leave and return", async ({ page }) => {
    await page.getByRole("switch").check();
    await page.getByRole("link", { name: "Back" }).click();
    await choose(page, { code: "101074" });
    await expect(page.getByRole("switch")).not.toBeChecked();
  });

  test("the switch is only on step 4", async ({ page }) => {
    await page.getByRole("link", { name: "Back" }).click();
    await expect(page.getByRole("switch")).toHaveCount(0);
  });

  test("choosing the high contrast option without switching it on shows an error and stays on the step", async ({ page }) => {
    await page.getByRole("radio", { name: "Switch the display to high contrast." }).check();
    await page.getByRole("button", { name: "Continue" }).click();

    const summary = page.locator("#error-summary");
    await expect(summary).toContainText("You have not switched the display to high contrast yet");
    await expect(page.locator("#contrast-error")).toContainText("You have not switched the display to high contrast yet");
    await expect(page.getByRole("switch")).toHaveAttribute("aria-describedby", /contrast-error/);
    await expect(page).toHaveURL(/#step_4$/);

    await summary.getByRole("link").click();
    await expect(page.getByRole("switch")).toBeFocused();
  });

  test("the error clears and the step continues once the switch is on", async ({ page }) => {
    await page.getByRole("radio", { name: "Switch the display to high contrast." }).check();
    await page.getByRole("button", { name: "Continue" }).click();
    await page.getByRole("switch").check();
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page).toHaveURL(/#step_5$/);
  });

  test("the other options do not need the switch", async ({ page }) => {
    await page.getByRole("radio", { name: /Lean in/ }).check();
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page).toHaveURL(/#oops$/);
  });

  test("the error state has no WCAG 2.2 AA violations apart from the faint message", async ({ page }) => {
    await page.getByRole("radio", { name: "Switch the display to high contrast." }).check();
    await page.getByRole("button", { name: "Continue" }).click();
    await expectNoViolations(page, { excludeIds: EXCLUDE });
  });
});
