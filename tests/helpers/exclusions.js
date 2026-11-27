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
const exclusions = [
  {
    id: "step-4-low-contrast-message",
    step: "Step 4",
    selector: "#low-contrast-message",
    reason:
      "Step 4 deliberately shows a faint message that fails WCAG 2.2 AA colour contrast (1.4.3), so players experience why contrast matters before they switch to high contrast.",
    effect:
      "The colour contrast rule is switched off for this one message only. Every other rule still checks it, and the rest of the page is fully checked. A separate test confirms the message really is below the contrast limit, and the page is scanned again with no exclusion once high contrast is on.",
    disabledInNarrowScan: ["color-contrast"],
  },
];

module.exports = { exclusions };
