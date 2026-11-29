let game;

const gameEl = document.getElementById("game");
const errorEl = document.getElementById("error");

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

const START_ID = "start";

function currentStepId() {
  return location.hash.slice(1) || START_ID;
}

// Our own position in the browser history, so we know when Forward is possible
let position = 0;
let furthest = 0;
const visited = [];

function goTo(stepId) {
  position += 1;
  furthest = position;
  history.pushState({ position }, "", `#${stepId}`);
  render();
}

// Feedback from the choice that led to the current screen (the "why it was right" text)
let arrivalFeedback = null;
// What went wrong, carried to the Oops and Game over screens
let arrivalOops = null;
let arrivalGameOver = null;
const OOPS_ID = "oops";

// Each step's shuffled option order is kept for the play-through, so Back, Forward and reloads show the same order
const ORDER_KEY = "escape-option-order";

function loadOrders() {
  try {
    return JSON.parse(sessionStorage.getItem(ORDER_KEY)) || {};
  } catch {
    return {};
  }
}

function saveOrders(orders) {
  try {
    sessionStorage.setItem(ORDER_KEY, JSON.stringify(orders));
  } catch {
    // Storage can be blocked; the order then lasts only until the next reload
  }
}

function shuffled(items) {
  const copy = [...items];
  for (let index = copy.length - 1; index > 0; index -= 1) {
    const swap = Math.floor(Math.random() * (index + 1));
    [copy[index], copy[swap]] = [copy[swap], copy[index]];
  }
  return copy;
}

// Step 3 keeps its authored order, and ?options=authored switches shuffling off for tests
function orderedOptions(stepId, step) {
  const authored = [...step.options];
  const pinned = new URLSearchParams(location.search).get("options") === "authored";
  if (pinned || authored.some((option) => option.codeEntry)) return authored;

  const orders = loadOrders();
  const saved = (orders[stepId] || []).map((id) => authored.find((option) => option.id === id));
  if (saved.length === authored.length && saved.every(Boolean)) return saved;

  const fresh = shuffled(authored);
  orders[stepId] = fresh.map((option) => option.id);
  saveOrders(orders);
  return fresh;
}

function laptopScreenBlock(lines) {
  const screen = el("div", "laptop-screen");
  screen.append(el("span", "govuk-visually-hidden", "Your laptop screen shows:"));
  lines.forEach((line) => screen.append(el("p", "govuk-body", line)));
  return screen;
}

// Feedback can be one string or an array of short paragraphs
function setFeedback(text) {
  const region = document.getElementById("feedback");
  region.replaceChildren();
  if (text) {
    const inset = el("div", "govuk-inset-text");
    if (Array.isArray(text)) text.forEach((line) => inset.append(el("p", "govuk-body", line)));
    else inset.textContent = text;
    region.append(inset);
  }
}

function renderEnding(ending) {
  const heading = el("h1", "govuk-heading-xl", ending.title);
  heading.id = "step-title";
  heading.tabIndex = -1;

  const button = el("button", "govuk-button", ending.primaryAction);
  button.type = "button";
  button.dataset.module = "govuk-button";
  button.addEventListener("click", () => {
    arrivalFeedback = null;
    goTo(START_ID);
  });

  gameEl.replaceChildren(heading, feedbackRegion(), ...[].concat(ending.laptopPrompt).map((text) => el("p", "govuk-body", text)), button);
  if (ending.congratulations) {
    gameEl.insertBefore(el("h2", "govuk-heading-m", ending.congratulationsHeading), button);
    gameEl.insertBefore(el("p", "govuk-body", ending.congratulations), button);
  }
  if (ending.certificateLinkLabel) {
    const link = el("a", "govuk-link govuk-!-display-block govuk-!-margin-bottom-4", ending.certificateLinkLabel);
    link.href = "certificate.html";
    link.id = "certificate-link";
    gameEl.insertBefore(link, button);
  }
  if (ending.learnedLinkLabel) {
    const link = el("a", "govuk-link govuk-!-display-block govuk-!-margin-bottom-6", ending.learnedLinkLabel);
    link.href = "learned.html";
    link.id = "learned-link";
    gameEl.insertBefore(link, button);
  }
  setFeedback(arrivalFeedback);
}

function feedbackRegion() {
  const region = el("div");
  region.id = "feedback";
  region.setAttribute("role", "status");
  return region;
}

function choose(option, form) {
  if (option.id === FORWARD_ID) {
    history.forward();
    return;
  }
  if (option.outcome === "retry") {
    goToOops(option.feedback);
    return;
  }
  if (option.outcome === "terminal_loss") arrivalGameOver = option.feedback;
  else arrivalFeedback = option.feedback;
  goTo(option.nextStepId);
}

// Wrong-but-recoverable answers get their own screen. It is a history entry, so Back returns to the step
function goToOops(text) {
  arrivalOops = text;
  goTo(OOPS_ID);
}

function renderOops() {
  const copy = game.oops;
  const heading = el("h1", "govuk-heading-xl", copy.title);
  heading.id = "step-title";
  heading.tabIndex = -1;

  const button = el("button", "govuk-button govuk-button--secondary", copy.backLabel);
  button.type = "button";
  button.dataset.module = "govuk-button";
  button.addEventListener("click", () => {
    if (position > 0) history.back();
    else goTo(START_ID);
  });

  gameEl.replaceChildren(
    heading,
    el("p", "govuk-body", copy.intro),
    el("h2", "govuk-heading-m", copy.wentWrongHeading),
    el("div", "govuk-inset-text", arrivalOops || copy.fallback),
    button
  );
}

// What the player got right is read from the route they took, leaving out the step they just failed
function correctChoicesSoFar() {
  const done = [];
  for (let index = 0; index < position - 1; index += 1) {
    const step = game.steps[visited[index]];
    if (!step) continue;
    const correct = step.options.find((option) => option.outcome === "advance" || option.codeEntry);
    const text = correct?.didRight || correct?.codeEntry?.correct.didRight;
    if (text && !done.includes(text)) done.push(text);
  }
  return done;
}

function renderGameOver(ending) {
  const heading = el("h1", "govuk-heading-xl", ending.title);
  heading.id = "step-title";
  heading.tabIndex = -1;

  const right = correctChoicesSoFar();
  const rightBlock = right.length
    ? (() => {
        const list = el("ul", "govuk-list govuk-list--bullet");
        right.forEach((text) => list.append(el("li", "", text)));
        return list;
      })()
    : el("p", "govuk-body", ending.noProgressText);

  const button = el("button", "govuk-button", ending.primaryAction);
  button.type = "button";
  button.dataset.module = "govuk-button";
  button.addEventListener("click", () => goTo(START_ID));

  gameEl.replaceChildren(
    heading,
    el("p", "govuk-body", ending.laptopPrompt),
    el("h2", "govuk-heading-m", ending.didRightHeading),
    rightBlock,
    el("h2", "govuk-heading-m", ending.wentWrongHeading),
    el("div", "govuk-inset-text", arrivalGameOver || ending.fallbackWentWrong),
    button
  );
}

const FORWARD_ID = "go_forward";

function forwardOption() {
  const nextId = visited[position + 1];
  const target = game.steps[nextId] || game.endings[nextId];
  return {
    id: FORWARD_ID,
    label: target ? `Go forward to "${target.title}"` : "Go forward to the step you were just on",
  };
}

// Back mirrors the browser Back button, but is hidden where game.json locks it
function renderBackLink(stepId) {
  const slot = document.getElementById("back-slot");
  slot.replaceChildren();
  const ending = game.endings[stepId];
  const allowed = ending ? ending.allowBack : game.rules.allowBackForwardOnActiveSteps;
  // The oops screen has its own Back button
  if (position === 0 || !allowed || stepId === START_ID || stepId === OOPS_ID) return;
  const link = el("a", "govuk-back-link", "Back");
  link.href = "#";
  link.addEventListener("click", (event) => {
    event.preventDefault();
    history.back();
  });
  slot.append(link);
}

function renderStart() {
  // Starting again always means a fresh shuffle
  try {
    sessionStorage.removeItem(ORDER_KEY);
  } catch {
    // Nothing saved, nothing to clear
  }
  const heading = el("h1", "govuk-heading-xl", game.gameTitle);
  heading.id = "step-title";
  heading.tabIndex = -1;

  const button = el("button", "govuk-button govuk-button--start", game.start.buttonLabel);
  button.classList.add("govuk-!-margin-top-4");
  button.type = "button";
  button.insertAdjacentHTML(
    "beforeend",
    '<svg class="govuk-button__start-icon" xmlns="http://www.w3.org/2000/svg" width="17.5" height="19" viewBox="0 0 33 40" aria-hidden="true" focusable="false"><path fill="currentColor" d="M0 0h13l20 20-20 20H0l20-20z"/></svg>'
  );
  button.addEventListener("click", () => goTo(game.startStepId));

  gameEl.replaceChildren(
    heading,
    el("h2", "govuk-heading-m", game.start.instructionsHeading),
    ...game.start.instructions.map((text) => el("p", "govuk-body", text)),
    el("h2", "govuk-heading-m", game.start.storyHeading),
    ...game.start.paragraphs.map((text) => el("p", "govuk-body", text)),
    el("p", "govuk-body govuk-!-font-weight-bold", game.start.question),
    button
  );
}

// Scrollable code must be keyboard reachable, so the <pre> is a focusable named region
function codeControl(step) {
  if (!step.codeBlock) return [];

  const caption = el("p", "govuk-body govuk-!-font-weight-bold govuk-!-margin-bottom-2", step.codeBlock.caption);
  caption.id = "code-caption";
  const pre = el("pre", "code-block");
  pre.tabIndex = 0;
  pre.setAttribute("role", "region");
  pre.setAttribute("aria-labelledby", "code-caption");
  const code = el("code", "", step.codeBlock.code);
  if (step.codeBlock.language) code.className = `language-${step.codeBlock.language}`;
  pre.append(code);
  return [caption, pre];
}

// Step 4: the message fails WCAG 1.4.3 on purpose until the player turns the switch on
function contrastControl(step) {
  const challenge = step.lowContrastChallenge;
  if (!challenge) return [];

  const message = el("p", "govuk-body-l low-contrast-message", challenge.faintMessage);
  message.id = "low-contrast-message";

  const wrapper = el("div", "contrast-switch");
  const input = el("input", "contrast-switch__input");
  input.type = "checkbox";
  input.id = "high-contrast";
  input.setAttribute("role", "switch");
  const track = el("span", "contrast-switch__track");
  track.setAttribute("aria-hidden", "true");
  const label = el("label", "govuk-label govuk-!-font-weight-bold", challenge.switchLabel);
  label.htmlFor = input.id;
  input.addEventListener("change", () => {
    message.classList.toggle("is-high-contrast", input.checked);
  });
  wrapper.append(input, track, label);
  return [message, wrapper];
}

// Native <details>: collapsed by default, Enter/Space toggle it, no script needed
function hintControl(step) {
  const paragraphs = (step.hint || []).filter((text) => text.trim());
  if (!paragraphs.length) return [];

  const details = el("details", "govuk-details");
  details.id = "hint";
  const summary = el("summary", "govuk-details__summary");
  summary.append(el("span", "govuk-details__summary-text", game.rules.hintLabel));
  const body = el("div", "govuk-details__text");
  paragraphs.forEach((text) => body.append(el("p", "govuk-body", text)));
  details.append(summary, body);
  return [details];
}

function renderStep(stepId) {
  // The safety note is hidden on the start page and the win ending
  document.getElementById("safety-note").hidden = stepId === START_ID || game.endings[stepId]?.type === "win";
  if (stepId === START_ID) {
    renderStart();
    return;
  }
  if (stepId === OOPS_ID) {
    renderOops();
    return;
  }
  const ending = game.endings[stepId];
  if (ending?.type === "game_over") {
    renderGameOver(ending);
    return;
  }
  if (ending) {
    renderEnding(ending);
    return;
  }
  const step = game.steps[stepId];
  if (!step) {
    gameEl.replaceChildren(el("h1", "govuk-heading-xl", "Page not found"));
    return;
  }

  const heading = el("h1", "govuk-heading-xl", step.title);
  heading.id = "step-title";
  heading.tabIndex = -1;

  const prompt = [].concat(step.laptopPrompt).map((text) => el("p", "govuk-body", text));
  const laptopScreen = [];
  if (step.laptopScreen) {
    const screen = laptopScreenBlock(step.laptopScreen);
    laptopScreen.push(screen);
  }
  const form = el("form");
  form.noValidate = true;

  const group = el("div", "govuk-form-group");
  const fieldset = el("fieldset", "govuk-fieldset");
  const legend = el("legend", "govuk-fieldset__legend govuk-fieldset__legend--m");
  legend.append(el("h2", "govuk-fieldset__heading", "Make a selection"));
  const radios = el("div", "govuk-radios govuk-radios--conditional");
  radios.dataset.module = "govuk-radios";

  const options = orderedOptions(stepId, step);
  if (position < furthest && game.rules.allowBackForwardOnActiveSteps && visited[position + 1] !== OOPS_ID) {
    options.push(forwardOption());
  }
  options.forEach((option, index) => {
    const item = el("div", "govuk-radios__item");
    let reportGroup = null;
    const input = el("input", "govuk-radios__input");
    input.type = "radio";
    input.name = "option";
    input.id = `option-${index + 1}`;
    input.value = option.id;
    if (option.codeEntry) input.setAttribute("aria-controls", CODE_CONDITIONAL_ID);
    let labelText = option.label;
    if (option.report) {
      // Letters follow the order on screen, so shuffling never shows "Report C" first
      const letter = String.fromCharCode(65 + index);
      const card = reportCard(option.report, `${step.reportCardTitle} ${letter}`, `report-${index + 1}`);
      input.setAttribute("aria-describedby", card.id);
      labelText = `${step.reportSubmitLabel} ${letter}`;
      reportGroup = el("div", "issue-report-group");
      reportGroup.append(card);
    }
    const label = el("label", "govuk-label govuk-radios__label", labelText);
    label.htmlFor = input.id;
    item.append(input, label);
    if (reportGroup) {
      reportGroup.append(item);
      radios.append(reportGroup);
    } else {
      radios.append(item);
    }
    if (option.codeEntry) radios.append(codeField(option.codeEntry));
  });

  // GOV.UK's script only wakes up elements that exist at page load, so the reveal is done here
  const showCodeFieldWhenChosen = () => {
    const owner = radios.querySelector("[aria-controls]");
    if (!owner) return;
    radios
      .querySelector(".govuk-radios__conditional")
      .classList.toggle("govuk-radios__conditional--hidden", !owner.checked);
  };
  radios.addEventListener("change", showCodeFieldWhenChosen);

  fieldset.append(legend, radios);
  group.append(fieldset);

  const button = el("button", "govuk-button", "Continue");
  button.type = "submit";
  button.dataset.module = "govuk-button";

  form.append(group, button);
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const chosen = form.elements.option.value;
    if (!chosen) {
      showError({
        group,
        parent: fieldset,
        before: radios,
        describe: fieldset,
        messageId: "option-error",
        text: "Select an option",
        targetId: "option-1",
      });
      return;
    }
    const option = options.find((candidate) => candidate.id === chosen);
    const challenge = step.lowContrastChallenge;
    const switchInput = document.getElementById("high-contrast");
    if (option.requiresHighContrast && challenge && !switchInput.checked) {
      const wrapper = switchInput.closest(".contrast-switch");
      showError({
        group: wrapper,
        parent: wrapper.parentNode,
        before: wrapper,
        describe: switchInput,
        messageId: "contrast-error",
        text: challenge.switchError,
        targetId: switchInput.id,
      });
      return;
    }
    if (option.codeEntry) {
      submitCode(option.codeEntry, form);
      showCodeFieldWhenChosen();
      return;
    }
    choose(option, form);
  });

  gameEl.replaceChildren(heading, feedbackRegion(), ...prompt, ...laptopScreen, ...codeControl(step), ...contrastControl(step), ...hintControl(step), form);
  setFeedback(arrivalFeedback);
}

const CODE_CONDITIONAL_ID = "code-conditional";

const RATING_COLOURS = { Red: "red", Amber: "orange", Green: "green" };

// GOV.UK summary card, so each example report is real text that screen readers and zoom can use
function reportCard(report, title, id) {
  const card = el("div", "govuk-summary-card issue-report");
  card.id = id;
  const titleWrapper = el("div", "govuk-summary-card__title-wrapper");
  titleWrapper.append(el("h3", "govuk-summary-card__title", title));
  const content = el("div", "govuk-summary-card__content");
  const list = el("dl", "govuk-summary-list");
  report.rows.forEach((row) => {
    const entry = el("div", "govuk-summary-list__row");
    const value = el("dd", "govuk-summary-list__value");
    if (row.rating) {
      // The word is always shown, so the rating never relies on colour alone
      const tag = el("strong", `govuk-tag govuk-tag--${RATING_COLOURS[row.rating]}`);
      tag.append(el("span", "govuk-visually-hidden", "Rating: "), row.rating);
      value.append(tag, el("span", "govuk-!-display-block govuk-!-margin-top-1", row.value));
    } else {
      value.textContent = row.value;
    }
    entry.append(el("dt", "govuk-summary-list__key", row.key), value);
    list.append(entry);
  });
  content.append(list);
  card.append(titleWrapper, content);
  return card;
}

// A plain text field (not type="number"), as the GOV.UK Design System advises
function codeField(entry) {
  const conditional = el("div", "govuk-radios__conditional govuk-radios__conditional--hidden");
  conditional.id = CODE_CONDITIONAL_ID;
  const group = el("div", "govuk-form-group");
  const label = el("label", "govuk-label", entry.label);
  label.htmlFor = "code-input";
  const input = el("input", "govuk-input govuk-input--width-10");
  input.id = "code-input";
  input.name = "code";
  input.type = "text";
  input.setAttribute("inputmode", "numeric");
  input.autocomplete = "off";
  input.spellcheck = false;
  group.append(label);
  if (entry.hint) {
    const hint = el("div", "govuk-hint", entry.hint);
    hint.id = "code-hint";
    input.setAttribute("aria-describedby", hint.id);
    group.append(hint);
  }
  group.append(input);
  conditional.append(group);
  return conditional;
}

// Only digits are accepted, so 10-10-74 and 10 10 74 are rejected as not numbers only
function submitCode(entry, form) {
  const input = form.elements.code;
  const group = input.closest(".govuk-form-group");
  const typed = input.value.trim();
  const problem = !typed ? entry.emptyError : /\D/.test(typed) ? entry.nonNumberError : null;
  if (problem) {
    showError({
      group,
      parent: group,
      before: input,
      describe: input,
      field: input,
      messageId: "code-error",
      text: problem,
      targetId: input.id,
    });
    return;
  }
  clearErrors();
  if (typed === entry.answer) {
    arrivalFeedback = entry.correct.feedback;
    goTo(entry.correct.nextStepId);
    return;
  }
  goToOops(entry.wrong.feedback);
}

function clearErrors() {
  document.getElementById("error-summary")?.remove();
  gameEl.querySelectorAll(".govuk-form-group--error").forEach((group) => group.classList.remove("govuk-form-group--error"));
  gameEl.querySelectorAll(".govuk-input--error").forEach((field) => field.classList.remove("govuk-input--error"));
  gameEl.querySelectorAll(".govuk-error-message").forEach((message) => {
    gameEl.querySelectorAll(`[aria-describedby~="${message.id}"]`).forEach((owner) => {
      const rest = owner.getAttribute("aria-describedby").split(" ").filter((id) => id !== message.id).join(" ");
      if (rest) owner.setAttribute("aria-describedby", rest);
      else owner.removeAttribute("aria-describedby");
    });
    message.remove();
  });
}

// GOV.UK pattern: error summary at the top and a message by the field
function showError({ group, parent, before, describe, field, messageId, text, targetId }) {
  clearErrors();
  group.classList.add("govuk-form-group--error");
  if (field) field.classList.add("govuk-input--error");
  const message = el("p", "govuk-error-message");
  message.id = messageId;
  message.append(el("span", "govuk-visually-hidden", "Error: "), text);
  parent.insertBefore(message, before);
  describe.setAttribute("aria-describedby", [describe.getAttribute("aria-describedby"), messageId].filter(Boolean).join(" "));

  const summary = el("div", "govuk-error-summary");
  summary.id = "error-summary";
  summary.dataset.module = "govuk-error-summary";
  summary.setAttribute("role", "alert");
  summary.append(el("h2", "govuk-error-summary__title", "There is a problem"));
  const body = el("div", "govuk-error-summary__body");
  const list = el("ul", "govuk-list govuk-error-summary__list");
  const li = el("li");
  const link = el("a", "", text);
  link.href = `#${targetId}`;
  // A real #link would change the page hash, which the game uses to track steps
  link.addEventListener("click", (event) => {
    event.preventDefault();
    document.getElementById(targetId).focus();
  });
  li.append(link);
  list.append(li);
  body.append(list);
  summary.append(body);
  gameEl.prepend(summary);
  summary.tabIndex = -1;
  summary.focus();
}

function render(moveFocus = true) {
  const stepId = currentStepId();
  visited[position] = stepId;
  renderBackLink(stepId);
  renderStep(stepId);
  // Back/Forward and manual URL changes must not replay old feedback
  arrivalFeedback = null;
  arrivalGameOver = null;
  const heading = document.getElementById("step-title");
  if (moveFocus && heading) heading.focus();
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

    position = history.state?.position ?? 0;
    furthest = position;
    history.replaceState({ position }, "");
    render(false);
    window.addEventListener("popstate", (event) => {
      // Typed or edited URLs have no saved position, so treat them as a new entry
      position = event.state?.position ?? position + 1;
      furthest = Math.max(furthest, position);
      history.replaceState({ position }, "");
      render();
    });
  } catch (error) {
    errorEl.textContent = `Could not load the game (${error.message}). Open this page using a local web server.`;
    errorEl.hidden = false;
    gameEl.replaceChildren();
  }
}

init();
