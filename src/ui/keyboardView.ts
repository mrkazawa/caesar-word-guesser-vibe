import { ALPHABET } from "../core/caesar.ts";
import { el } from "./dom.ts";

/**
 * The on-screen A–Z keyboard plus Backspace: big keys in three rows of
 * nine, so it fits a 360px phone. Letters already tried wrong for the
 * picked slot are struck through, so the same mistake isn't made twice.
 */
export class KeyboardView {
  readonly root: HTMLElement;
  private readonly keys: HTMLButtonElement[];
  private readonly erase: HTMLButtonElement;

  constructor(onLetter: (letter: string) => void, onErase: () => void) {
    this.keys = [...ALPHABET].map((letter) =>
      el("button", { class: "kb-key", text: letter, attrs: { type: "button", "data-letter": letter }, on: { click: () => onLetter(letter) } }),
    );
    this.erase = el("button", { class: "kb-key kb-erase", text: "⌫", attrs: { type: "button", "aria-label": "Hapus (Backspace)", title: "Hapus (Backspace)" }, on: { click: onErase } });
    this.root = el("section", { class: "keyboard", attrs: { "aria-label": "Papan huruf" } }, [...this.keys, this.erase]);
  }

  keyFor(letter: string): HTMLButtonElement | null {
    return this.keys.find((key) => key.dataset.letter === letter) ?? null;
  }

  update(tried: ReadonlySet<string>, disabled: boolean): void {
    for (const key of this.keys) {
      key.classList.toggle("tried", tried.has(key.dataset.letter ?? ""));
      key.disabled = disabled;
    }
    this.erase.disabled = disabled;
  }
}
