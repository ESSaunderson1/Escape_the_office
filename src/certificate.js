const container = document.getElementById("certificate-page");
const errorEl = document.getElementById("error");

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function nameField(copy, onChange) {
  const group = el("div", "govuk-form-group");
  const label = el("label", "govuk-label govuk-label--s", copy.nameLabel);
  label.htmlFor = "player-name";
  const hint = el("div", "govuk-hint", copy.nameHint);
  hint.id = "player-name-hint";
  const input = el("input", "govuk-input govuk-!-width-two-thirds");
  input.id = "player-name";
  input.name = "player-name";
  input.type = "text";
  input.autocomplete = "name";
  input.spellcheck = false;
  input.setAttribute("aria-describedby", hint.id);
  input.addEventListener("input", () => onChange(input.value.trim()));
  group.append(label, hint, input);
  return group;
}

function certificate(copy, serviceName) {
  const section = el("section", "certificate govuk-body");
  section.setAttribute("aria-labelledby", "certificate-heading");

  // A copy of the page header and service bar, so the certificate looks like a DfE document
  const banner = el("div", "certificate__banner");
  const logo = el("img", "certificate__logo");
  logo.src = "src/images/department-for-education_white.png";
  logo.alt = "Department for Education";
  banner.append(logo);
  const service = el("div", "certificate__service", serviceName);

  const body = el("div", "certificate__body");
  const heading = el("h2", "certificate__heading", copy.heading);
  heading.id = "certificate-heading";
  const recipient = el("p", "certificate__name", copy.defaultName);
  recipient.id = "certificate-name";

  const skills = el("ul", "certificate__skills");
  copy.skills.forEach((skill) => skills.append(el("li", "", skill)));

  const signature = el("div", "certificate__signature");
  signature.append(
    el("p", "certificate__signature-name", copy.signatureName),
    el("p", "certificate__signature-title", copy.signatureTitle),
  );

  body.append(
    heading,
    el("p", "certificate__text", copy.awardedPrefix),
    recipient,
    el("p", "certificate__text", copy.completed),
    el("h3", "certificate__skills-heading", copy.skillsHeading),
    skills,
    signature,
  );
  section.append(banner, service, body);
  return section;
}

async function init() {
  try {
    const response = await fetch("data/game.json");
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const game = await response.json();
    const copy = game.certificate;

    document.title = `${copy.title} - ${game.gameTitle}`;
    document.getElementById("service-name").textContent = game.gameTitle;

    const back = el("a", "govuk-back-link", copy.backLabel);
    back.href = "index.html#step_win";
    document.getElementById("back-slot").append(back);

    const card = certificate(copy, game.gameTitle);
    const recipient = card.querySelector("#certificate-name");

    const printButton = el("button", "govuk-button govuk-button--secondary", copy.printLabel);
    printButton.type = "button";
    printButton.dataset.module = "govuk-button";
    printButton.addEventListener("click", () => window.print());

    const controls = el("div", "certificate-controls govuk-grid-row");
    const column = el("div", "govuk-grid-column-two-thirds");
    column.append(
      el("h1", "govuk-heading-xl", copy.title),
      el("p", "govuk-body", copy.intro),
      nameField(copy, (name) => {
        recipient.textContent = name || copy.defaultName;
      }),
      printButton,
    );
    controls.append(column);

    container.replaceChildren(controls, card);
  } catch (error) {
    errorEl.textContent = `Could not load this page (${error.message}). Open this page using a local web server.`;
    errorEl.hidden = false;
    container.replaceChildren();
  }
}

init();
