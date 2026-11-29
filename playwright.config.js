const { defineConfig, devices } = require("@playwright/test");

const PORT = 8765;

module.exports = defineConfig({
  testDir: "./tests",
  timeout: 60000,
  retries: 1,
  reporter: [["list"], ["html", { open: "never" }], ["./tests/reporters/results-reporter.js"]],
  use: {
    baseURL: `http://localhost:${PORT}`,
    trace: "retain-on-failure",
  },
  projects: [
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    { name: "firefox", use: { ...devices["Desktop Firefox"] } },
    { name: "webkit", use: { ...devices["Desktop Safari"] } },
  ],
  // Playwright starts this server before the tests and stops it afterwards
  webServer: {
    command: `${process.platform === "win32" ? "npx.cmd" : "npx"} http-server . -p ${PORT} -c-1 --silent`,
    url: `http://localhost:${PORT}`,
    reuseExistingServer: true,
  },
});
