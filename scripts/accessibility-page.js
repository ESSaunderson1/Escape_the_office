// Builds the HTML for the Accessibility page from test results and the exclusions list.
// It is a pure function so the tests can render it with sample data and scan it.

function esc(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function formatDate(iso) {
  if (!iso) {
    return "Tests have not been run yet";
  }
  return new Date(iso).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

const STATUS_TAGS = {
  passed: ["Passed", "govuk-tag--green"],
  failed: ["Failed", "govuk-tag--red"],
  timedOut: ["Failed", "govuk-tag--red"],
  interrupted: ["Not completed", "govuk-tag--grey"],
  skipped: ["Skipped", "govuk-tag--grey"],
};

function statusTag(status) {
  const [label, modifier] = STATUS_TAGS[status] || ["Unknown", "govuk-tag--grey"];
  return `<strong class="govuk-tag ${modifier}">${label}</strong>`;
}

function renderOverall(tests) {
  const failed = tests.filter((test) => test.status !== "passed" && test.status !== "skipped");
  if (tests.length === 0) {
    return '<strong class="govuk-tag govuk-tag--grey">No results</strong>';
  }
  if (failed.length === 0) {
    return `All ${tests.length} automated checks passed. This does not mean the game is accessible.`;
  }
  return `<strong class="govuk-tag govuk-tag--red">${failed.length} of ${tests.length} checks failed</strong>`;
}

function renderResultsTable(tests) {
  const groups = [];
  tests.forEach((test) => {
    let group = groups.find((item) => item.name === test.group);
    if (!group) {
      group = { name: test.group, tests: [] };
      groups.push(group);
    }
    group.tests.push(test);
  });

  if (groups.length === 0) {
    return '<p class="govuk-body">No test results are available yet.</p>';
  }

  const rows = groups
    .flatMap((group) =>
      group.tests.map(
        (test) => `        <tr class="govuk-table__row">
          <th scope="row" class="govuk-table__header">${esc(group.name)}</th>
          <td class="govuk-table__cell">${esc(test.title)}</td>
          <td class="govuk-table__cell">${statusTag(test.status)}</td>
        </tr>`
      )
    )
    .join("\n");

  return `<table class="govuk-table">
      <caption class="govuk-table__caption govuk-visually-hidden">Accessibility test results by game state</caption>
      <thead class="govuk-table__head">
        <tr class="govuk-table__row">
          <th scope="col" class="govuk-table__header">Game state</th>
          <th scope="col" class="govuk-table__header">Check</th>
          <th scope="col" class="govuk-table__header">Result</th>
        </tr>
      </thead>
      <tbody class="govuk-table__body">
${rows}
      </tbody>
    </table>`;
}

function renderExclusions(exclusions) {
  if (exclusions.length === 0) {
    return '<p class="govuk-body">No elements are excluded from automated accessibility testing.</p>';
  }

  const items = exclusions
    .map((item) => {
      const stillChecked =
        item.disabledInNarrowScan && item.disabledInNarrowScan.length > 0
          ? `Every other rule is still checked on this element. Only ${item.disabledInNarrowScan
              .map(esc)
              .join(", ")} is switched off.`
          : "No other rules are switched off for this element.";
      return `<section aria-labelledby="exclusion-${esc(item.id)}">
      <h3 class="govuk-heading-m" id="exclusion-${esc(item.id)}">${esc(item.step)}</h3>
      <p class="govuk-body">The element <code>${esc(item.selector)}</code> on ${esc(item.step)} is excluded from the main automated scan.</p>
      <p class="govuk-body"><strong>Why:</strong> ${esc(item.reason)}</p>
      <p class="govuk-body"><strong>How this affects testing:</strong> ${esc(item.effect)}</p>
      <p class="govuk-body">${stillChecked}</p>
    </section>`;
    })
    .join("\n    ");

  return `<p class="govuk-body">These elements are skipped by the main automated scan. Each one is explained below.</p>
    ${items}`;
}

function renderPage({ results, exclusions, basePath = "./" }) {
  const tests = results.tests || [];
  return `<!DOCTYPE html>
<html lang="en" class="govuk-template govuk-template--rebranded">
  <head>
    <meta charset="utf-8">
    <title>Accessibility testing summary - Escape the Office</title>
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
    <meta name="theme-color" content="#00294a">
    <link rel="stylesheet" href="${basePath}node_modules/govuk-frontend/dist/govuk/govuk-frontend.min.css">
    <link rel="stylesheet" href="${basePath}src/styles.css">
  </head>
  <body class="govuk-template__body">
    <script>
      document.body.className += ' js-enabled' + ('noModule' in HTMLScriptElement.prototype ? ' govuk-frontend-supported' : '');
    </script>

    <a href="#main-content" class="govuk-skip-link" data-module="govuk-skip-link">Skip to main content</a>

    <header class="govuk-header" data-module="govuk-header">
      <div class="govuk-header__container govuk-width-container">
        <div class="govuk-header__logo">
          <a href="${basePath}" class="govuk-header__link govuk-header__link--homepage" aria-label="Department for Education home">
            <img src="${basePath}src/images/department-for-education_white.png" alt="Department for Education" class="govuk-header__logotype">
          </a>
        </div>
      </div>
    </header>

    <section aria-label="Service information" class="govuk-service-navigation" data-module="govuk-service-navigation">
      <div class="govuk-width-container">
        <div class="govuk-service-navigation__container">
          <span class="govuk-service-navigation__service-name">
            <a href="${basePath}" class="govuk-service-navigation__link">Escape the Office</a>
          </span>
        </div>
      </div>
    </section>

    <div class="govuk-width-container">
      <main class="govuk-main-wrapper" id="main-content">
        <h1 class="govuk-heading-xl">Accessibility testing summary</h1>

        <div class="govuk-inset-text">
          <strong>This is NOT an accessibility statement.</strong> It is a summary of automated accessibility testing.
        </div>

        <dl class="govuk-summary-list">
          <div class="govuk-summary-list__row">
            <dt class="govuk-summary-list__key">Standard tested</dt>
            <dd class="govuk-summary-list__value">WCAG 2.2 AA</dd>
          </div>
          <div class="govuk-summary-list__row">
            <dt class="govuk-summary-list__key">Testing tool</dt>
            <dd class="govuk-summary-list__value">${esc(results.tool)}${results.toolVersion ? ` ${esc(results.toolVersion)}` : ""}, run through Playwright in ${esc(results.browser)}</dd>
          </div>
          <div class="govuk-summary-list__row">
            <dt class="govuk-summary-list__key">Date of last test run</dt>
            <dd class="govuk-summary-list__value">${esc(formatDate(results.runDate))}</dd>
          </div>
          <div class="govuk-summary-list__row">
            <dt class="govuk-summary-list__key">Result</dt>
            <dd class="govuk-summary-list__value">${renderOverall(tests)}</dd>
          </div>
        </dl>

        <h2 class="govuk-heading-l">Results by game state</h2>
        ${renderResultsTable(tests)}

        <h2 class="govuk-heading-l">Exclusions from automated testing</h2>
        ${renderExclusions(exclusions)}

        <h2 class="govuk-heading-l">What this page does not tell you</h2>
        <p class="govuk-body">Automated tools find only some accessibility problems. They cannot judge whether the content makes sense, whether the reading order is logical, or how the game works with a screen reader. A passing result here does not mean the game is fully accessible.</p>
        <p class="govuk-body"><a class="govuk-link" href="${basePath}">Back to the game</a></p>
      </main>
    </div>

    <footer class="govuk-footer">
      <div class="govuk-width-container">
        <div class="govuk-footer__meta">
          <div class="govuk-footer__meta-item govuk-footer__meta-item--grow">
            <h2 class="govuk-visually-hidden">Support links</h2>
            <ul class="govuk-footer__inline-list">
              <li class="govuk-footer__inline-list-item">
                <a class="govuk-footer__link" href="${basePath}accessibility.html" target="_blank">
                  Accessibility testing summary <span class="govuk-visually-hidden">opens in new tab</span>
                </a>
              </li>
            </ul>
            <p class="govuk-footer__meta-custom">Feedback, or a problem with accessibility? Email <a class="govuk-footer__link" href="mailto:escapetheoffice@duck.com">escapetheoffice@duck.com</a>. This is a learning project, so replies may be slow.</p>
            <svg aria-hidden="true" focusable="false" class="govuk-footer__licence-logo" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 483.2 195.7" height="17" width="41">
              <path fill="currentColor" d="M421.5 142.8V.1l-50.7 32.3v161.1h112.4v-50.7zm-122.3-9.6A47.12 47.12 0 0 1 221 97.8c0-26 21.1-47.1 47.1-47.1 16.7 0 31.4 8.7 39.7 21.8l42.7-27.2A97.63 97.63 0 0 0 268.1 0c-36.5 0-68.3 20.1-85.1 49.7A98 98 0 0 0 97.8 0C43.9 0 0 43.9 0 97.8s43.9 97.8 97.8 97.8c36.5 0 68.3-20.1 85.1-49.7a97.76 97.76 0 0 0 149.6 25.4l19.4 22.2h3v-87.8h-80l24.3 27.5zM97.8 145c-26 0-47.1-21.1-47.1-47.1s21.1-47.1 47.1-47.1 47.2 21 47.2 47S123.8 145 97.8 145" />
            </svg>
            <span class="govuk-footer__licence-description">
              All content is available under the
              <a class="govuk-footer__link" href="https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/" rel="license">Open Government Licence v3.0</a>, except where otherwise stated
            </span>
          </div>
          <div class="govuk-footer__meta-item">
            <a class="govuk-footer__link govuk-footer__copyright-logo" href="https://www.nationalarchives.gov.uk/information-management/re-using-public-sector-information/uk-government-licensing-framework/crown-copyright/">
              © Crown copyright
            </a>
          </div>
        </div>
      </div>
    </footer>

    <script type="module">
      import { initAll } from "${basePath}node_modules/govuk-frontend/dist/govuk/govuk-frontend.min.js";
      initAll();
    </script>
  </body>
</html>
`;
}

module.exports = { renderPage };
