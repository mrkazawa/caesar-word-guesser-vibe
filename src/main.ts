import "./styles/base.css";
import "./styles/screens.css";
import "./styles/game.css";
import "./styles/howto.css";
import "./styles/overlays.css";
import "./styles/challenge.css";
import "./styles/board.css";
import "./styles/board-screen.css";
import "./styles/setup.css";
import "./styles/difficulty.css";
import "./styles/short-phone.css";
import { hashToRoute, routeToHash, type App, type Route, type Screen } from "./app.ts";
import { Sound } from "./audio.ts";
import { CHALLENGE_DURATIONS } from "./core/challenge.ts";
import { DEFAULT_DIFFICULTY, DIFFICULTIES } from "./core/difficulty.ts";
import { LEVELS } from "./levels.ts";
import { Leaderboard } from "./leaderboard.ts";
import { Progress } from "./progress.ts";
import { challengePlayScreen } from "./ui/challengePlay.ts";
import { challengeSetupScreen } from "./ui/challengeSetup.ts";
import { gameScreen } from "./ui/gameScreen.ts";
import { homeScreen } from "./ui/home.ts";
import { howToScreen } from "./ui/howto.ts";
import { levelSelectScreen } from "./ui/levelSelect.ts";
import { scoresScreen } from "./ui/scoresScreen.ts";
import { applySettings, openSettings } from "./ui/settings.ts";

function screenFor(route: Route, app: App): Screen {
  switch (route.name) {
    case "home":
      return homeScreen;
    case "levels":
      return levelSelectScreen(route.difficulty ?? DIFFICULTIES[0]);
    case "howto":
      return howToScreen;
    case "challenge":
      return challengeSetupScreen;
    case "challenge-play":
      return challengePlayScreen(route.difficulty, route.duration);
    case "scores":
      return scoresScreen(route.difficulty ?? DEFAULT_DIFFICULTY, route.duration ?? CHALLENGE_DURATIONS[0]);
    case "play":
      // A locked level link falls back to the furthest level reached.
      return gameScreen(app.progress.isUnlocked(route.index) ? route.index : app.progress.nextIndex());
  }
}

function main(): void {
  const root = document.getElementById("app");
  if (!root) throw new Error("index.html is missing #app");
  const progress = new Progress(LEVELS);
  let cleanup: () => void = () => undefined;

  const app: App = {
    progress,
    sound: new Sound(progress.settings.sound),
    leaderboard: new Leaderboard(),
    go: (route) => {
      const hash = routeToHash(route);
      if (location.hash === hash) render();
      else location.hash = hash;
    },
    openSettings: () => openSettings(app),
  };

  function render(): void {
    cleanup();
    document.querySelectorAll(".modal-backdrop, .coach, .countdown").forEach((node) => node.remove());
    root?.replaceChildren();
    const route = hashToRoute(location.hash, LEVELS.length);
    cleanup = screenFor(route, app)(app, root as HTMLElement);
    window.scrollTo(0, 0);
  }

  applySettings(app);
  window.addEventListener("hashchange", render);
  render();
}

main();
