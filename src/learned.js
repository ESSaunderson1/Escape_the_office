const container = document.getElementById("learned");
const errorEl = document.getElementById("error");

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

async function init() {
  try {
    const response = await fetch("data/game.json");
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    const game = await response.json();
    const learned = game.learned;

    document.title = `${learned.title} - ${game.gameTitle}`;
    document.getElementById("service-name").textContent = game.gameTitle;

    const back = el("a", "govuk-back-link", learned.backLabel);
    back.href = "index.html#step_win";
    document.getElementById("back-slot").append(back);

    const heading = el("h1", "govuk-heading-xl", learned.title);
    const nodes = [heading, el("p", "govuk-body", learned.intro)];
    for (const section of learned.sections) {
      const paragraphs = [].concat(section.text).map((text) => el("p", "govuk-body", text));
      nodes.push(el("h2", "govuk-heading-m", section.heading), ...paragraphs);
      if (section.link) {
        const link = el("a", "govuk-link", section.link.text);
        link.href = section.link.href;
        link.target = "_blank";
        link.rel = "noreferrer noopener";
        const paragraph = el("p", "govuk-body");
        paragraph.append(link);
        nodes.push(paragraph);
      }
    }
    const bottom = el("p", "govuk-body");
    const bottomLink = el("a", "govuk-link", learned.backLabel);
    bottomLink.href = "index.html#step_win";
    bottomLink.id = "back-bottom";
    bottom.append(bottomLink);
    nodes.push(bottom);
    container.replaceChildren(...nodes);
  } catch (error) {
    errorEl.textContent = `Could not load this page (${error.message}). Open this page using a local web server.`;
    errorEl.hidden = false;
    container.replaceChildren();
  }
}

init();
