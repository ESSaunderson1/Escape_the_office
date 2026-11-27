fetch("data/game.json")
  .then((response) => {
    if (!response.ok) {
      throw new Error("Could not load game data (" + response.status + ")");
    }
    return response.json();
  })
  .then((game) => {
    document.getElementById("game-title").textContent = game.gameTitle;
    document.getElementById("service-name").textContent = game.gameTitle;
    document.title = game.gameTitle;
  })
  .catch((error) => {
    document.getElementById("game-title").textContent = "Escape the Office";
    const message = document.getElementById("error");
    message.textContent = error.message + ". Open this page using a local web server.";
    message.hidden = false;
  });
