import { ALPHABET } from "../core/caesar.ts";
import { COMMON_LETTERS } from "../core/frequency.ts";
import { el } from "./dom.ts";

/**
 * "This cipher letter is really…?": the A–Z pad that sets a wheel in one go.
 * It takes the wheel's place while open. Common Indonesian letters get a dot
 * when the level has the frequency chart.
 */
export class PadView {
  readonly root: HTMLElement;
  private readonly prompt = el("p", { class: "pad-prompt", attrs: { "aria-live": "polite" } });
  private readonly keys: HTMLButtonElement[];

  constructor(markCommon: boolean, onGuess: (letter: string) => void, onCancel: () => void) {
    const common = new Set<string>(markCommon ? COMMON_LETTERS : []);
    this.keys = [...ALPHABET].map((letter) =>
      el("button", { class: `pad-key${common.has(letter) ? " common" : ""}`, text: letter, attrs: { type: "button", "data-letter": letter }, on: { click: () => onGuess(letter) } }),
    );
    const cancel = el("button", { class: "btn ghost small pad-cancel", text: "Batal", attrs: { type: "button" }, on: { click: onCancel } });
    this.root = el("section", { class: "pad", attrs: { "aria-label": "Tebak huruf asli" } }, [el("div", { class: "pad-head" }, [this.prompt, cancel]), el("div", { class: "pad-grid" }, this.keys)]);
  }

  show(cipherLetter: string): void {
    this.prompt.replaceChildren("Huruf sandi ", el("strong", { class: "pad-letter", text: cipherLetter }), " aslinya huruf apa?");
  }

  keyFor(letter: string): HTMLButtonElement | null {
    return this.keys.find((key) => key.dataset.letter === letter) ?? null;
  }
}
