const { test, expect } = require("@playwright/test");
const { expectNoViolations } = require("./helpers/axe");
const { startGame, choose } = require("./helpers/game");

async function reachStep3(page) {
  await startGame(page);
  await choose(page, /Message the security team/);
  await choose(page, /Use the badge found on the desk/);
  await expect(page).toHaveURL(/#step_3$/);
}

test.describe("Step 3 code block", () => {
  test("shows the leaked code with a caption, and only on step 3", async ({ page }) => {
    await startGame(page);
    await expect(page.locator("pre")).toHaveCount(0);
    await choose(page, /Message the security team/);
    await expect(page.locator("pre")).toHaveCount(0);
    await choose(page, /Use the badge found on the desk/);

    await expect(page.getByText("Code from the public repository")).toBeVisible();
    const block = page.getByRole("region", { name: "Code from the public repository" });
    await expect(block).toContainText("GetLiftOverrideCode");
    await expect(block).toContainText("10-10-74");
    await expectNoViolations(page);
  });

  test("the code block is reachable and visibly focused by keyboard", async ({ page }) => {
    await reachStep3(page);
    await page.locator("#step-title").focus();
    await page.keyboard.press("Tab");
    const block = page.locator("pre.code-block");
    await expect(block).toBeFocused();
    await expect(block).toHaveCSS("outline-style", "solid");
  });

  test("on a small screen the code wraps so nothing is hidden or scrolls", async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 700 });
    await reachStep3(page);
    const sizes = await page.evaluate(() => {
      const pre = document.querySelector("pre");
      return {
        pageWidth: document.documentElement.scrollWidth,
        viewWidth: document.documentElement.clientWidth,
        codeOverflows: pre.scrollWidth > pre.clientWidth,
      };
    });
    expect(sizes.pageWidth).toBeLessThanOrEqual(sizes.viewWidth);
    expect(sizes.codeOverflows).toBe(false);
    await page.locator("pre").scrollIntoViewIfNeeded();
    await expect(page.locator("pre")).toBeInViewport({ ratio: 0.1 });
    await expectNoViolations(page);
  });
});
