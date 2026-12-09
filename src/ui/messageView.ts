import type { Puzzle } from "../core/puzzle.ts";
import { el } from "./dom.ts";

/** Tile sizes in CSS pixels: as big as fits, never so small the letters crowd. */
const MAX_TILE_PX = 52;
/** On a phone, short words stop at this size so the wheel still fits under the message. */
const MAX_PHONE_TILE_PX = 46;
const PHONE_MAX_WIDTH_PX = 700;
const MIN_TILE_PX = 26;
const TILE_GAP_PX = 4;

export interface MessageState {
  readonly selected: number | null;
  readonly solved: boolean;
}

/**
 * The intercepted message as letter tiles, word by word: the cipher letter on
 * top, what it decodes to with the wheels as they are now underneath. Tiles
 * are buttons, so a letter can be picked for a guess.
 */
export class MessageView {
  readonly root: HTMLElement;
  private readonly tiles: HTMLButtonElement[] = [];
  private readonly puzzle: Puzzle;
  private readonly longestWord: number;
  private readonly fit = (): void => this.fitTiles();

  constructor(puzzle: Puzzle, onPick: (position: number) => void) {
    this.puzzle = puzzle;
    const cipher = puzzle.source.cipher;
    const words: HTMLElement[] = [];
    let word = el("span", { class: "word" });
    [...cipher].forEach((char, position) => {
      if (char === " ") {
        words.push(word);
        word = el("span", { class: "word" });
        return;
      }
      const tile = el("button", { class: `tile wheel-${puzzle.wheelAt[position]}`, attrs: { type: "button" }, on: { click: () => onPick(position) } }, [
        el("span", { class: "tile-cipher", text: char }),
        el("span", { class: "tile-plain" }),
      ]);
      this.tiles[position] = tile;
      word.append(tile);
    });
    words.push(word);
    this.longestWord = Math.max(...cipher.split(" ").map((part) => part.length));
    this.root = el("div", { class: `message wheels-${puzzle.wheelCount}`, attrs: { "aria-label": "Pesan sandi" } }, words);
    window.addEventListener("resize", this.fit);
    requestAnimationFrame(this.fit);
  }

  tileAt(position: number): HTMLButtonElement | null {
    return this.tiles[position] ?? null;
  }

  update(state: MessageState): void {
    const decoded = this.puzzle.decoded;
    const known = this.puzzle.knownLetters();
    const selectedLetter = state.selected === null ? null : this.puzzle.source.cipher[state.selected];
    const selectedWheel = state.selected === null ? -1 : this.puzzle.wheelAt[state.selected];
    this.tiles.forEach((tile, position) => {
      if (!tile) return;
      const plain = decoded[position];
      const knownLetter = known.get(position);
      (tile.lastElementChild as HTMLElement).textContent = plain;
      tile.classList.toggle("known", knownLetter !== undefined);
      tile.classList.toggle("known-ok", knownLetter === plain);
      tile.classList.toggle("selected", position === state.selected);
      tile.classList.toggle("twin", position !== state.selected && this.puzzle.source.cipher[position] === selectedLetter && this.puzzle.wheelAt[position] === selectedWheel);
      tile.classList.toggle("solved", state.solved);
      tile.setAttribute("aria-label", `Sandi ${this.puzzle.source.cipher[position]}, terbaca ${plain}${knownLetter ? `, aslinya ${knownLetter}` : ""}`);
    });
  }

  /** The unlock wave: each tile flips in turn. */
  celebrate(): void {
    this.tiles.forEach((tile, i) => tile?.style.setProperty("--i", String(i)));
    this.root.classList.add("opened");
  }

  dispose(): void {
    window.removeEventListener("resize", this.fit);
  }

  /** Sizes tiles so the longest word fits on one line: words never break mid-word. */
  private fitTiles(): void {
    const style = getComputedStyle(this.root);
    const width = this.root.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    if (width <= 0) return;
    // n tiles take n widths plus n - 1 gaps.
    const perTile = Math.floor((width + TILE_GAP_PX) / this.longestWord) - TILE_GAP_PX;
    const largest = window.innerWidth < PHONE_MAX_WIDTH_PX ? MAX_PHONE_TILE_PX : MAX_TILE_PX;
    this.root.style.setProperty("--tile", `${Math.max(MIN_TILE_PX, Math.min(largest, perTile))}px`);
  }
}
