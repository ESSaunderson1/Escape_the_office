const AxeBuilder = require("@axe-core/playwright").default;
const { expect } = require("@playwright/test");
const { exclusions } = require("./exclusions");

// Together these tags cover every automatable WCAG 2.2 AA rule
const WCAG_22_AA_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

function findExclusion(id) {
  const exclusion = exclusions.find((item) => item.id === id);
  if (!exclusion) {
    throw new Error(`"${id}" is not listed in tests/helpers/exclusions.js`);
  }
  return exclusion;
}

// Scans the current page state. Excluded elements are skipped in the main scan,
// then scanned again with only their disabled rules switched off, so the
// exclusion hides as little as possible.
async function scan(page, { excludeIds = [] } = {}) {
  const excluded = excludeIds.map(findExclusion);

  const mainScan = new AxeBuilder({ page }).withTags(WCAG_22_AA_TAGS);
  excluded.forEach((item) => mainScan.exclude(item.selector));
  const violations = (await mainScan.analyze()).violations;

  for (const item of excluded) {
    const narrowScan = new AxeBuilder({ page })
      .withTags(WCAG_22_AA_TAGS)
      .include(item.selector)
      .disableRules(item.disabledInNarrowScan);
    violations.push(...(await narrowScan.analyze()).violations);
  }

  return violations;
}

function describeViolations(violations) {
  return violations
    .map((violation) => {
      const targets = violation.nodes.map((node) => node.target.join(" ")).join("\n    ");
      return `${violation.id} (${violation.impact}): ${violation.help}\n  ${violation.helpUrl}\n    ${targets}`;
    })
    .join("\n\n");
}

async function expectNoViolations(page, options) {
  const violations = await scan(page, options);
  expect(violations, describeViolations(violations)).toEqual([]);
}

module.exports = { scan, expectNoViolations, WCAG_22_AA_TAGS };
