import { keyLabel } from "../core/keys.ts";
import { MAX_STARS, MISTAKE_BUDGET, starsFor, type Level } from "../core/level.ts";
import { el, starRow } from "./dom.ts";

/** The key when it is shown, mistakes against the ★★ budget, the stars still reachable, and lives when the round has them. */
export class Hud {
  readonly root: HTMLElement;
  private readonly mistakes = el("strong", { class: "hud-value", text: `0/${MISTAKE_BUDGET}` });
  private readonly stars = el("span", { class: "hud-stars" });
  private readonly lives: HTMLElement | null;
  private readonly totalLives: number;

  constructor(level: Level) {
    const lives = level.tools.lives;
    this.totalLives = lives;
    this.lives = lives > 0 ? el("strong", { class: "hud-value hud-lives" }) : null;
    const key = level.tools.showKey ? [el("div", { class: "hud-cell hud-key" }, [el("small", { text: "Kunci" }), el("strong", { class: "hud-value", text: level.keys.map(keyLabel).join(" ") })])] : [];
    const cells = key.length + 2 + (this.lives ? 1 : 0);
    this.root = el("section", { class: `hud cells-${cells}`, attrs: { "aria-live": "polite" } }, [
      ...key,
      el("div", { class: "hud-cell" }, [el("small", { text: "Kesalahan" }), this.mistakes]),
      el("div", { class: "hud-cell" }, [el("small", { text: "Bisa dapat" }), this.stars]),
      ...(this.lives ? [el("div", { class: "hud-cell" }, [el("small", { text: "Nyawa" }), this.lives])] : []),
    ]);
  }

  update(cost: number, livesLeft: number | null, failed: boolean): void {
    this.mistakes.textContent = `${cost}/${MISTAKE_BUDGET}`;
    this.mistakes.classList.toggle("over", cost > MISTAKE_BUDGET);
    this.stars.replaceChildren(starRow(starsFor(cost, failed), MAX_STARS, "stars medium"));
    if (this.lives && livesLeft !== null) {
      this.lives.textContent = "♥".repeat(livesLeft) + "♡".repeat(this.totalLives - livesLeft);
      this.lives.setAttribute("aria-label", `${livesLeft} nyawa tersisa`);
    }
  }
}
