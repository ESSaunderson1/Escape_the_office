const { test, expect } = require("@playwright/test");
const { execFileSync } = require("child_process");
const fs = require("fs");
const http = require("http");
const path = require("path");

const dist = path.join(__dirname, "..", "dist");
// GitHub Pages serves the site from a sub-folder, so the test does the same.
// Absolute paths such as /assets/... only break there, not on a local server.
const PREFIX = "/Escape_the_office/";
const types = {
  ".html": "text/html",
  ".css": "text/css",
  ".js": "text/javascript",
  ".json": "application/json",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".png": "image/png",
  ".svg": "image/svg+xml",
};

let server;
let base;

test.beforeAll(async () => {
  execFileSync(process.execPath, [path.join(__dirname, "..", "scripts", "build-dist.js")]);
  server = http.createServer((req, res) => {
    const urlPath = decodeURIComponent(new URL(req.url, "http://x").pathname);
    if (!urlPath.startsWith(PREFIX)) {
      res.writeHead(404).end();
      return;
    }
    let file = path.join(dist, urlPath.slice(PREFIX.length) || "index.html");
    if (!file.startsWith(dist) || !fs.existsSync(file) || fs.statSync(file).isDirectory()) {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { "Content-Type": types[path.extname(file)] || "application/octet-stream" });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${server.address().port}${PREFIX}`;
});

test.afterAll(() => server.close());

test.describe("dist build served from a sub-folder", () => {
  for (const [name, heading] of [
    ["", /Cyber & Accessibility Escape Room|Escape the Office/],
    ["learned.html", /What did we learn\?/],
    ["certificate.html", /Your certificate/],
    ["accessibility.html", /Accessibility/],
  ]) {
    test(`${name || "index.html"} loads with no failed requests and GOV.UK styling`, async ({ page }) => {
      const failures = [];
      page.on("response", (r) => r.status() >= 400 && failures.push(`${r.status()} ${r.url()}`));
      page.on("requestfailed", (r) => failures.push(`failed ${r.url()}`));

      await page.goto(base + name);
      await expect(page.getByRole("heading", { level: 1 })).toContainText(heading);
      await expect(page.locator(".govuk-header")).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
      expect(failures).toEqual([]);
    });
  }

  test("every file the GOV.UK stylesheet points to exists in dist", async () => {
    const folder = path.join(dist, "vendor", "govuk");
    const css = fs.readFileSync(path.join(folder, "govuk-frontend.min.css"), "utf8");
    const urls = [...css.matchAll(/url\(([^)]+)\)/g)].map((m) => m[1].replace(/["']/g, ""));
    expect(urls.length).toBeGreaterThan(0);
    for (const url of urls) {
      expect(url.startsWith("/"), `${url} must not be an absolute path`).toBe(false);
      expect(fs.existsSync(path.join(folder, url)), `${url} is missing from dist`).toBe(true);
    }
  });

  test("no page points back into node_modules", async () => {
    for (const page of ["index.html", "learned.html", "certificate.html", "accessibility.html"]) {
      expect(fs.readFileSync(path.join(dist, page), "utf8")).not.toMatch(/(href|src)="[^"]*node_modules/);
    }
  });
});
