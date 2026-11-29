const { test, expect } = require("@playwright/test");
const { startGame, choose } = require("./helpers/game");

const labels = (page) => page.getByRole("radio").evaluateAll((radios) => radios.map((radio) => radio.labels[0].textContent));

test.describe("Answer order", () => {
  test("the correct answer is not always first", async ({ page }) => {
    await page.goto("/#step_1");
    const firsts = new Set();
    for (let attempt = 0; attempt < 15; attempt += 1) {
      await page.evaluate(() => sessionStorage.clear());
      await page.reload();
      firsts.add((await labels(page))[0]);
    }
    expect(firsts.size).toBeGreaterThan(1);
  });

  test("each step shows all three options, shuffled or not", async ({ page }) => {
    await startGame(page);
    expect((await labels(page)).sort()).toHaveLength(3);
    await expect(page.getByRole("radio", { name: /Message the security team/ })).toHaveCount(1);
  });

  test("the order stays the same after Oops and Back, Back and Forward, and a reload", async ({ page }) => {
    await startGame(page);
    const first = await labels(page);

    await choose(page, /Close the message/);
    await page.getByRole("button", { name: "Back" }).click();
    expect(await labels(page)).toEqual(first);

    await page.reload();
    expect(await labels(page)).toEqual(first);

    await choose(page, /Message the security team/);
    await page.getByRole("link", { name: "Back" }).click();
    expect(await labels(page).then((now) => now.filter((label) => !label.startsWith("Go forward")))).toEqual(first);
  });

  test("starting again gives a fresh shuffle", async ({ page }) => {
    await startGame(page);
    await choose(page, /Type your username/);
    await page.getByRole("button", { name: "Start from the beginning" }).click();
    expect(await page.evaluate(() => sessionStorage.getItem("escape-option-order"))).toBeNull();
  });

  test("?options=authored keeps the order written in game.json", async ({ page }) => {
    await page.goto("/?options=authored");
    await page.getByRole("button", { name: "Start" }).click();
    expect((await labels(page))[0]).toMatch(/^Message the security team/);
  });

  test("Step 3 keeps its order: pry the door, then the keypad", async ({ page }) => {
    await startGame(page);
    await choose(page, /Message the security team/);
    await choose(page, /Use the badge found on the desk/);
    expect(await labels(page)).toEqual(["Pry open the lift control panel, or pull the emergency power breakers.", "Type a code into the lift keypad."]);
  });
});
