import type { Level } from "../core/level.ts";
import type { Puzzle } from "../core/puzzle.ts";
import { el } from "./dom.ts";

/** 1-based count of letters (spaces skipped), the way a player counts along the message. */
function letterNumber(plain: string, at: number): number {
  return plain.slice(0, at).replaceAll(" ", "").length + 1;
}

/** One clue line in words: "Pesan diawali HALO", "Huruf terakhir aslinya S". */
export function describeClue(plain: string, at: number, text: string): string {
  const end = at + text.length === plain.length;
  if (text.length > 1) {
    if (at === 0) return `Pesan diawali ${text}`;
    return end ? `Pesan diakhiri ${text}` : `Ada kata ${text} di dalamnya`;
  }
  if (at === 0) return `Huruf pertama aslinya ${text}`;
  return end ? `Huruf terakhir aslinya ${text}` : `Huruf ke-${letterNumber(plain, at)} aslinya ${text}`;
}

/**
 * What the player knows: the printed key (chapter 1), or the cribs plus any
 * letters revealed by hints. Known tiles are outlined in gold to match.
 */
export class CluesView {
  readonly root = el("section", { class: "clue known" });
  private readonly level: Level;

  constructor(level: Level) {
    this.level = level;
  }

  get isEmpty(): boolean {
    return this.root.childElementCount === 0;
  }

  update(puzzle: Puzzle): void {
    const lines: string[] = this.level.tools.showKey ? this.level.keys.map((key) => `Kunci: geser ${key}`) : [];
    for (const crib of this.level.cribs) lines.push(describeClue(this.level.plain, crib.at, crib.text));
    const fromCribs = new Set(this.level.cribs.flatMap((crib) => [...crib.text].map((_, i) => crib.at + i)));
    for (const [position, letter] of puzzle.knownLetters()) if (!fromCribs.has(position)) lines.push(`Petunjuk: ${describeClue(this.level.plain, position, letter)}`);
    this.root.replaceChildren(...lines.map((line) => el("p", { class: "clue-line", text: line })));
    this.root.hidden = lines.length === 0;
  }
}
