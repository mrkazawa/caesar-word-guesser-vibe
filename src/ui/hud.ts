import { MAX_STARS, reachableStars } from "../core/level.ts";
import { el, starRow } from "./dom.ts";

/** Moves so far, par, and the stars this attempt can still reach. */
export class Hud {
  readonly root: HTMLElement;
  private readonly moves = el("strong", { class: "hud-value", text: "0" });
  private readonly stars = el("span", { class: "hud-stars" });
  private readonly par: number;

  constructor(par: number) {
    this.par = par;
    this.root = el("section", { class: "hud", attrs: { "aria-live": "polite" } }, [
      el("div", { class: "hud-cell" }, [el("small", { text: "Langkah" }), this.moves]),
      el("div", { class: "hud-cell par" }, [el("small", { text: "Par" }), el("strong", { class: "hud-value", text: String(par) })]),
      el("div", { class: "hud-cell" }, [el("small", { text: "Bisa dapat" }), this.stars]),
    ]);
  }

  update(cost: number): void {
    this.moves.textContent = String(cost);
    this.moves.classList.toggle("over", cost > this.par);
    this.stars.replaceChildren(starRow(reachableStars(this.par, cost), MAX_STARS, "stars medium"));
  }
}
