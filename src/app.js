let game;

const gameEl = document.getElementById("game");
const errorEl = document.getElementById("error");

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function currentStepId() {
  return location.hash.slice(1) || game.startStepId;
}

function renderStep(stepId) {
  const step = game.steps[stepId];
  if (!step) {
    gameEl.replaceChildren(el("h1", "govuk-heading-xl", "Page not found"));
    return;
  }

  const heading = el("h1", "govuk-heading-xl", step.title);
  heading.id = "step-title";
  heading.tabIndex = -1;

  const prompt = el("p", "govuk-body-l", step.laptopPrompt);

  const form = el("form");
  form.noValidate = true;

  const group = el("div", "govuk-form-group");
  const fieldset = el("fieldset", "govuk-fieldset");
  const legend = el("legend", "govuk-fieldset__legend govuk-fieldset__legend--m");
  legend.append(el("h2", "govuk-fieldset__heading", "Make a selection"));
  const radios = el("div", "govuk-radios");
  radios.dataset.module = "govuk-radios";

  step.options.forEach((option, index) => {
    const item = el("div", "govuk-radios__item");
    const input = el("input", "govuk-radios__input");
    input.type = "radio";
    input.name = "option";
    input.id = `option-${index + 1}`;
    input.value = option.id;
    const label = el("label", "govuk-label govuk-radios__label", option.label);
    label.htmlFor = input.id;
    item.append(input, label);
    radios.append(item);
  });

  fieldset.append(legend, radios);
  group.append(fieldset);

  const button = el("button", "govuk-button", "Continue");
  button.type = "submit";
  button.dataset.module = "govuk-button";

  form.append(group, button);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!form.elements.option.value) {
      showSelectionError(group, fieldset, radios);
    }
  });

  gameEl.replaceChildren(heading, prompt, form);
}

// GOV.UK pattern: error summary at the top, message above the radios
function showSelectionError(group, fieldset, radios) {
  document.getElementById("error-summary")?.remove();
  group.classList.add("govuk-form-group--error");
  if (!group.querySelector(".govuk-error-message")) {
    const message = el("p", "govuk-error-message");
    message.id = "option-error";
    message.append(el("span", "govuk-visually-hidden", "Error: "), "Select an option");
    fieldset.insertBefore(message, radios);
    fieldset.setAttribute("aria-describedby", "option-error");
  }

  const summary = el("div", "govuk-error-summary");
  summary.id = "error-summary";
  summary.dataset.module = "govuk-error-summary";
  summary.setAttribute("role", "alert");
  summary.append(el("h2", "govuk-error-summary__title", "There is a problem"));
  const body = el("div", "govuk-error-summary__body");
  const list = el("ul", "govuk-list govuk-error-summary__list");
  const li = el("li");
  const link = el("a", "", "Select an option");
  link.href = "#option-1";
  li.append(link);
  list.append(li);
  body.append(list);
  summary.append(body);
  gameEl.prepend(summary);
  summary.tabIndex = -1;
  summary.focus();
}

function render() {
  renderStep(currentStepId());
}

async function init() {
  try {
    const response = await fetch("data/game.json");
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    game = await response.json();

    document.title = game.gameTitle;
    document.getElementById("service-name").textContent = game.gameTitle;

    const note = document.getElementById("safety-note");
    note.textContent = game.rules.safetyNote;
    note.hidden = false;

    render();
    window.addEventListener("hashchange", render);
  } catch (error) {
    errorEl.textContent = `Could not load the game (${error.message}). Open this page using a local web server.`;
    errorEl.hidden = false;
    gameEl.replaceChildren();
  }
}

init();
