import { countLetters } from "../core/frequency.ts";
import { wheelStream } from "../core/keys.ts";
import type { Puzzle } from "../core/puzzle.ts";
import { el } from "./dom.ts";

/** Bars per wheel: enough to see the leader, few enough to fit a phone. */
const BARS_ONE_WHEEL = 6;
const BARS_TWO_WHEELS = 3;
const PERCENT = 100;

/**
 * Letter counts of the cipher text, tallest first, one chart per wheel. A
 * bar is a button: tapping it picks an empty slot with that cipher letter.
 */
export class FrequencyView {
  readonly root: HTMLElement;
  private readonly bars: { letter: string; wheel: number; button: HTMLButtonElement }[] = [];

  constructor(puzzle: Puzzle, onPick: (letter: string, wheel: number) => void) {
    const wheels = puzzle.source.keys.length;
    const limit = wheels === 1 ? BARS_ONE_WHEEL : BARS_TWO_WHEELS;
    const charts = Array.from({ length: wheels }, (_, wheel) => {
      const counts = countLetters(wheelStream(puzzle.source.cipher, wheel, wheels)).slice(0, limit);
      const most = counts[0]?.count ?? 1;
      const bars = counts.map(({ letter, count }) => {
        const button = el(
          "button",
          { class: "freq-bar", attrs: { type: "button", "aria-label": `Huruf sandi ${letter}, ${count} kali`, style: `--h:${(count / most) * PERCENT}%` }, on: { click: () => onPick(letter, wheel) } },
          [el("span", { class: "freq-count", text: `${count}×` }), el("span", { class: "freq-fill" }), el("span", { class: "freq-letter", text: letter })],
        );
        this.bars.push({ letter, wheel, button });
        return button;
      });
      const title = wheels === 1 ? "Huruf sandi terbanyak" : `Kunci ${wheel + 1}`;
      return el("div", { class: `freq-chart wheel-${wheel}` }, [el("small", { class: "freq-title", text: title }), el("div", { class: "freq-bars" }, bars)]);
    });
    this.root = el("section", { class: `clue freq wheels-${wheels}` }, [
      el("div", { class: "freq-charts" }, charts),
      el("p", { class: "clue-note", text: "Di bahasa Indonesia, huruf tersering: A, lalu N, I, E." }),
    ]);
  }

  barFor(letter: string): HTMLButtonElement | null {
    return this.bars.find((bar) => bar.letter === letter)?.button ?? null;
  }

  update(selectedLetter: string | null, selectedWheel: number): void {
    for (const bar of this.bars) bar.button.classList.toggle("selected", bar.letter === selectedLetter && bar.wheel === selectedWheel);
  }
}
