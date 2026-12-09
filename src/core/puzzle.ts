import { wheelsOfLetters } from "./caesar.ts";
import type { Level } from "./level.ts";

export type PuzzleSource = Pick<Level, "plain" | "cipher" | "keys" | "cribs">;

/**
 * What a typed letter did: filled its slot (and every twin), cost a
 * mistake, was a wrong letter already tried there (no second charge), or
 * did nothing (slot already filled, or the round is over).
 */
export type GuessResult = "right" | "wrong" | "repeat" | "ignored";

/**
 * One attempt at a message, played as a cryptogram: the player types the
 * plain letter under each cipher letter. A right letter fills every slot
 * with the same cipher letter on the same wheel; a wrong one is a mistake.
 * No DOM, so the rules are testable on their own.
 */
export class Puzzle {
  readonly source: PuzzleSource;
  /** Which wheel each character uses (-1 for spaces). */
  readonly wheelAt: readonly number[];
  /** Mistakes that end the round; 0 for no limit. */
  readonly lives: number;
  private readonly filled = new Set<number>();
  private readonly hinted = new Set<string>();
  private readonly given = new Set<string>();
  private readonly tried = new Map<string, Set<string>>();
  private mistakeCount = 0;
  private hintCount = 0;

  constructor(source: PuzzleSource, lives = 0) {
    this.source = source;
    this.lives = lives;
    this.wheelAt = wheelsOfLetters(source.cipher, source.keys.length);
    this.fillCribs();
  }

  get mistakes(): number {
    return this.mistakeCount;
  }

  get hints(): number {
    return this.hintCount;
  }

  /** What the stars are judged on: every mistake and every hint counts one. */
  get cost(): number {
    return this.mistakeCount + this.hintCount;
  }

  /** Lives still left, or null when the round has no limit. */
  get livesLeft(): number | null {
    return this.lives > 0 ? Math.max(0, this.lives - this.mistakeCount) : null;
  }

  get isSolved(): boolean {
    return this.wheelAt.every((wheel, i) => wheel < 0 || this.filled.has(i));
  }

  get isFailed(): boolean {
    return this.lives > 0 && this.mistakeCount >= this.lives && !this.isSolved;
  }

  get isOver(): boolean {
    return this.isSolved || this.isFailed;
  }

  isSlot(position: number): boolean {
    return (this.wheelAt[position] ?? -1) >= 0;
  }

  isFilled(position: number): boolean {
    return this.filled.has(position);
  }

  /** The plain letter shown in a slot, once it is filled. */
  shownAt(position: number): string | null {
    return this.filled.has(position) ? this.source.plain[position] : null;
  }

  /** Given before play started (a crib) or opened by a hint. */
  originOf(position: number): "given" | "hint" | null {
    const group = this.groupOf(position);
    if (this.given.has(group)) return "given";
    return this.hinted.has(group) ? "hint" : null;
  }

  /** Wrong letters already typed for this slot's cipher letter. */
  triedAt(position: number): ReadonlySet<string> {
    return this.tried.get(this.groupOf(position)) ?? new Set();
  }

  /** Every slot with the same cipher letter on the same wheel. */
  twinsOf(position: number): number[] {
    const group = this.groupOf(position);
    return this.wheelAt.flatMap((wheel, i) => (wheel >= 0 && this.groupOf(i) === group ? [i] : []));
  }

  guess(position: number, letter: string): GuessResult {
    if (this.isOver || !this.isSlot(position) || this.filled.has(position)) return "ignored";
    if (letter === this.source.plain[position]) {
      this.fill(position);
      return "right";
    }
    const tried = this.tried.get(this.groupOf(position)) ?? new Set<string>();
    if (tried.has(letter)) return "repeat";
    tried.add(letter);
    this.tried.set(this.groupOf(position), tried);
    this.mistakeCount++;
    return "wrong";
  }

  /**
   * Fills the slot at `position` (or the first empty one) and its twins, for
   * one point of cost. Returns the slot filled, or -1 when none is left.
   */
  hint(position = -1): number {
    if (this.isOver) return -1;
    const target = this.isSlot(position) && !this.filled.has(position) ? position : this.nextEmpty(-1);
    if (target < 0) return -1;
    this.hinted.add(this.groupOf(target));
    this.fill(target);
    this.hintCount++;
    return target;
  }

  /** The next empty slot after `from` going `step` (wrapping round), or -1 when all are filled. */
  nextEmpty(from: number, step: 1 | -1 = 1): number {
    const length = this.wheelAt.length;
    for (let offset = 1; offset <= length; offset++) {
      const at = (((from + step * offset) % length) + length) % length;
      if (this.isSlot(at) && !this.filled.has(at)) return at;
    }
    return -1;
  }

  reset(): void {
    this.filled.clear();
    this.hinted.clear();
    this.given.clear();
    this.tried.clear();
    this.mistakeCount = 0;
    this.hintCount = 0;
    this.fillCribs();
  }

  private groupOf(position: number): string {
    return `${this.wheelAt[position]}:${this.source.cipher[position]}`;
  }

  private fill(position: number): void {
    for (const twin of this.twinsOf(position)) this.filled.add(twin);
  }

  private fillCribs(): void {
    for (const crib of this.source.cribs) {
      [...crib.text].forEach((_, i) => {
        const at = crib.at + i;
        if (!this.isSlot(at)) return;
        this.given.add(this.groupOf(at));
        this.fill(at);
      });
    }
  }
}
