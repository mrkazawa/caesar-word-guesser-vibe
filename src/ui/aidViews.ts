import { ALPHABET, ALPHABET_SIZE, shiftLetter, wrap } from "../core/caesar.ts";
import { keyLabel } from "../core/keys.ts";
import type { Level } from "../core/level.ts";
import { el } from "./dom.ts";

/** Each half of the alphabet gets its own row, so 13 columns fit a 360px phone. */
const HALF = ALPHABET_SIZE / 2;

function halves<T>(items: readonly T[]): T[][] {
  return [items.slice(0, HALF), items.slice(HALF)];
}

/**
 * Mudah's reference: the plain alphabet over its cipher letters for the
 * key. Blanked letters show "?" and must be counted out.
 */
export function tableView(level: Level): HTMLElement {
  const blanks = new Set(level.blanks);
  const tables = level.keys.map((key, wheel) => {
    const columns = [...ALPHABET].map((plain) =>
      el("span", { class: `table-col${blanks.has(plain) ? " blank" : ""}` }, [el("span", { class: "table-plain", text: plain }), el("span", { class: "table-cipher", text: blanks.has(plain) ? "?" : shiftLetter(plain, key) })]),
    );
    const title = level.keys.length > 1 ? `Kunci ${wheel + 1} (${keyLabel(key)})` : "Tabel sandi · atas: asli, bawah: sandi";
    return el("div", { class: `cipher-table wheel-${wheel}` }, [el("small", { class: "aid-title", text: title }), ...halves(columns).map((row) => el("div", { class: "table-row" }, row))]);
  });
  return el("section", { class: "aid table-aid", attrs: { "aria-label": "Tabel sandi" } }, tables);
}

/**
 * Sedang's reference: a bare alphabet to count along. Tap a letter to put
 * the marker on it, then step it with ◀ ▶; the counter says how far. It
 * never shows an answer by itself, only where the counting lands.
 */
export class StripView {
  readonly root: HTMLElement;
  private readonly cells: HTMLButtonElement[];
  private readonly counter = el("p", { class: "strip-count", attrs: { "aria-live": "polite" } });
  private start: number | null = null;
  private offset = 0;

  constructor() {
    this.cells = [...ALPHABET].map((letter, i) => el("button", { class: "strip-cell", text: letter, attrs: { type: "button" }, on: { click: () => this.place(i) } }));
    const stepButton = (step: 1 | -1): HTMLButtonElement =>
      el("button", { class: "btn ghost small strip-step", text: step < 0 ? "◀" : "▶", attrs: { type: "button", "aria-label": step < 0 ? "Mundur satu" : "Maju satu" }, on: { click: () => this.step(step) } });
    this.root = el("section", { class: "aid strip-aid", attrs: { "aria-label": "Jalur alfabet" } }, [
      ...halves(this.cells).map((row) => el("div", { class: "strip-row" }, row)),
      el("div", { class: "strip-controls" }, [stepButton(-1), this.counter, stepButton(1)]),
    ]);
    this.draw();
  }

  private place(index: number): void {
    this.start = index;
    this.offset = 0;
    this.draw();
  }

  private step(step: 1 | -1): void {
    if (this.start === null) return;
    this.offset += step;
    this.draw();
  }

  private draw(): void {
    const marker = this.start === null ? -1 : wrap(this.start + this.offset);
    this.cells.forEach((cell, i) => {
      cell.classList.toggle("start", i === this.start && this.offset !== 0);
      cell.classList.toggle("marker", i === marker);
    });
    this.counter.textContent = this.countText();
  }

  private countText(): string {
    if (this.start === null) return "Ketuk huruf di jalur";
    if (this.offset === 0) return `Mulai dari ${ALPHABET[this.start]}`;
    return `${Math.abs(this.offset)} langkah ${this.offset < 0 ? "mundur" : "maju"}`;
  }
}
