import type { Puzzle } from "../core/puzzle.ts";
import { el, replayClass } from "./dom.ts";

/** Tile sizes in CSS pixels: as big as fits, never so small the letters crowd. Laptops grow them with the screen's height. */
const MAX_TILE_PX = 120;
const MAX_TILE_HEIGHT_SHARE = 0.11;
/** On a phone, short words stop at this size so the keyboard still fits under the message; tall phones a little bigger. */
const MAX_PHONE_TILE_PX = 56;
const MIN_PHONE_TILE_PX = 44;
const PHONE_TILE_HEIGHT_SHARE = 0.065;
const PHONE_MAX_WIDTH_PX = 700;
const MIN_TILE_PX = 26;
const TILE_GAP_PX = 4;
/** Must match .message's column gap and .tile's height in game.css. */
const WORD_GAP_PX = 18;
const ROW_GAP_PX = 10;
const TILE_HEIGHT_RATIO = 1.5;
const MIN_TILE_HEIGHT_PX = 56;
/** The share of the screen's height the message may fill before its tiles shrink. */
const MESSAGE_HEIGHT_SHARE = 0.4;

/** How many lines the words take at a tile size, wrapping whole words only. */
function lineCount(wordLengths: readonly number[], width: number, tile: number): number {
  let lines = 1;
  let used = -WORD_GAP_PX;
  for (const letters of wordLengths) {
    const word = letters * tile + (letters - 1) * TILE_GAP_PX;
    if (used + WORD_GAP_PX + word > width && used > 0) {
      lines++;
      used = word;
    } else used += WORD_GAP_PX + word;
  }
  return lines;
}

/** Where the message may go on screen: room left for the reference and the keyboard. */
export interface TileRoom {
  readonly width: number;
  readonly height: number;
  readonly largest: number;
}

/**
 * The biggest tile size whose message fits the height it may take; when
 * none does, the size that makes it shortest. Words never break.
 */
export function bestTileSize(wordLengths: readonly number[], room: TileRoom): number {
  const longest = Math.max(...wordLengths);
  // n tiles take n widths plus n - 1 gaps: the longest word must fit one line.
  const widest = Math.max(MIN_TILE_PX, Math.min(room.largest, Math.floor((room.width + TILE_GAP_PX) / longest) - TILE_GAP_PX));
  let shortest = widest;
  let shortestHeight = Infinity;
  for (let tile = widest; tile >= MIN_TILE_PX; tile--) {
    const height = lineCount(wordLengths, room.width, tile) * (Math.max(MIN_TILE_HEIGHT_PX, tile * TILE_HEIGHT_RATIO) + ROW_GAP_PX);
    if (height <= room.height) return tile;
    if (height < shortestHeight) [shortest, shortestHeight] = [tile, height];
  }
  return shortest;
}

/** The biggest tile a screen gets before the message's own fit: capped on phones, grown with the height elsewhere. */
export function largestTile(screenWidth: number, screenHeight: number): number {
  if (screenWidth < PHONE_MAX_WIDTH_PX) return Math.round(Math.min(MAX_PHONE_TILE_PX, Math.max(MIN_PHONE_TILE_PX, screenHeight * PHONE_TILE_HEIGHT_SHARE)));
  return Math.round(Math.min(MAX_TILE_PX, Math.max(MIN_PHONE_TILE_PX, screenHeight * MAX_TILE_HEIGHT_SHARE)));
}

export interface MessageState {
  readonly selected: number | null;
  /** A wrong letter still showing in its slot, until it is replaced or erased. */
  readonly wrong: { readonly position: number; readonly letter: string } | null;
  readonly solved: boolean;
}

/** What a slot shows: its filled letter, a wrong try, or nothing yet. */
function slotText(puzzle: Puzzle, position: number, state: MessageState): string {
  const shown = puzzle.shownAt(position);
  if (shown) return shown;
  return state.wrong?.position === position ? state.wrong.letter : "";
}

/**
 * The intercepted message as letter tiles, word by word: the cipher letter
 * on top and the slot for its plain letter underneath. Tiles are buttons,
 * so a slot can be picked to type into. Turning anything never fills them:
 * only the player's letters (or a hint) do.
 */
export class MessageView {
  readonly root: HTMLElement;
  private readonly tiles: HTMLButtonElement[] = [];
  private readonly puzzle: Puzzle;
  private readonly wordLengths: number[];
  private readonly fit = (): void => this.fitTiles();

  constructor(puzzle: Puzzle, onPick: (position: number) => void) {
    this.puzzle = puzzle;
    const cipher = puzzle.source.cipher;
    const words = cipher.split(" ").map(() => el("span", { class: "word" }));
    let word = 0;
    [...cipher].forEach((char, position) => {
      if (char === " ") {
        word++;
        return;
      }
      const tile = el("button", { class: `tile wheel-${puzzle.wheelAt[position]}`, attrs: { type: "button", "data-at": String(position) }, on: { click: () => onPick(position) } }, [
        el("span", { class: "tile-cipher", text: char }),
        el("span", { class: "tile-slot" }),
      ]);
      this.tiles[position] = tile;
      words[word].append(tile);
    });
    this.wordLengths = cipher.split(" ").map((part) => part.length);
    this.root = el("div", { class: `message wheels-${puzzle.source.keys.length}`, attrs: { "aria-label": "Pesan sandi" } }, words);
    window.addEventListener("resize", this.fit);
    requestAnimationFrame(this.fit);
  }

  tileAt(position: number): HTMLButtonElement | null {
    return this.tiles[position] ?? null;
  }

  update(state: MessageState): void {
    const twins = new Set(state.selected === null ? [] : this.puzzle.twinsOf(state.selected));
    this.tiles.forEach((tile, position) => {
      if (!tile) return;
      const text = slotText(this.puzzle, position, state);
      const filled = this.puzzle.isFilled(position);
      const origin = this.puzzle.originOf(position);
      (tile.lastElementChild as HTMLElement).textContent = text;
      tile.classList.toggle("filled", filled);
      tile.classList.toggle("given", filled && origin === "given");
      tile.classList.toggle("hinted", filled && origin === "hint");
      tile.classList.toggle("wrong", !filled && text !== "");
      tile.classList.toggle("selected", position === state.selected);
      tile.classList.toggle("twin", position !== state.selected && twins.has(position));
      tile.classList.toggle("solved", state.solved);
      tile.setAttribute("aria-label", `Huruf sandi ${this.puzzle.source.cipher[position]}, ${filled ? `aslinya ${text}` : "kotak kosong"}`);
    });
  }

  /** A wrong letter: the slot shakes red. */
  shake(position: number): void {
    const tile = this.tiles[position];
    if (tile) replayClass(tile, "shake");
  }

  /** A right letter or a hint: the slot and its twins flash. */
  flash(positions: readonly number[]): void {
    for (const position of positions) {
      const tile = this.tiles[position];
      if (tile) replayClass(tile, "flash");
    }
  }

  /** After a lost round, the answer is shown so the player still learns it. */
  revealAnswer(): void {
    this.tiles.forEach((tile, position) => {
      if (!tile || this.puzzle.isFilled(position)) return;
      tile.classList.remove("wrong");
      tile.classList.add("revealed");
      (tile.lastElementChild as HTMLElement).textContent = this.puzzle.source.plain[position];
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

  /** Sizes tiles so words never break mid-word and the message takes as little height as it can. */
  private fitTiles(): void {
    const style = getComputedStyle(this.root);
    const width = this.root.clientWidth - parseFloat(style.paddingLeft) - parseFloat(style.paddingRight);
    if (width <= 0) return;
    const largest = largestTile(window.innerWidth, window.innerHeight);
    const tile = bestTileSize(this.wordLengths, { width, height: window.innerHeight * MESSAGE_HEIGHT_SHARE, largest });
    this.root.style.setProperty("--tile", `${tile}px`);
  }
}
