// Builds dist/: the folder that gets deployed to GitHub Pages.
// It holds only what the site needs, with GOV.UK Frontend copied out of node_modules.
const fs = require("fs");
const path = require("path");
const { execFileSync } = require("child_process");

const root = path.join(__dirname, "..");
const dist = path.join(root, "dist");
const govuk = path.join(root, "node_modules", "govuk-frontend", "dist", "govuk");

const OLD_PATH = "node_modules/govuk-frontend/dist/govuk/";
const NEW_PATH = "vendor/govuk/";

// The Accessibility page is generated from the last test run, so make sure it exists
if (!fs.existsSync(path.join(root, "accessibility.html"))) {
  execFileSync(process.execPath, [path.join(__dirname, "build-accessibility-page.js")], { stdio: "inherit" });
}

fs.rmSync(dist, { recursive: true, force: true });
fs.mkdirSync(dist);

for (const page of ["index.html", "learned.html", "certificate.html", "accessibility.html"]) {
  const html = fs.readFileSync(path.join(root, page), "utf8");
  fs.writeFileSync(path.join(dist, page), html.split(OLD_PATH).join(NEW_PATH));
}

fs.cpSync(path.join(root, "data"), path.join(dist, "data"), { recursive: true });
fs.cpSync(path.join(root, "src"), path.join(dist, "src"), { recursive: true });

const vendor = path.join(dist, "vendor", "govuk");
fs.mkdirSync(vendor, { recursive: true });
fs.cpSync(path.join(govuk, "assets"), path.join(vendor, "assets"), { recursive: true });
fs.copyFileSync(path.join(govuk, "govuk-frontend.min.js"), path.join(vendor, "govuk-frontend.min.js"));

// The GOV.UK stylesheet points at /assets/..., which breaks when the site is not at the
// root of the domain (GitHub Pages serves it from /Escape_the_office/), so make it relative.
const css = fs.readFileSync(path.join(govuk, "govuk-frontend.min.css"), "utf8");
fs.writeFileSync(path.join(vendor, "govuk-frontend.min.css"), css.split("url(/assets/").join("url(assets/"));

console.log("Built dist/");
