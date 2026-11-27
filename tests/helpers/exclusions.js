// Every element excluded from accessibility scanning must be listed here.
// The scan helper refuses to exclude anything that is not in this list, and the
// Accessibility page is generated from it, so the explanation cannot drift from
// what the tests actually do.
//
// Each entry has this shape:
// {
//   id: "step-4-low-contrast-message",
//   step: "Step 4",
//   selector: "#low-contrast-message",
//   reason: "Why the element is excluded, in plain language.",
//   effect: "How the exclusion affects what the tests can confirm.",
//   disabledInNarrowScan: ["color-contrast"],
// }
const exclusions = [];

module.exports = { exclusions };
