import { decrypt, shiftBetween, wheelsOfLetters, wrap } from "./caesar.ts";
import { HINT_COST, type Level } from "./level.ts";

export type PuzzleSource = Pick<Level, "plain" | "cipher" | "keys" | "cribs">;

/**
 * The state of one attempt at a message: where each wheel is set, how many
 * moves and hints it took, and which plain letters are known. No DOM, so the
 * rules are testable on their own.
 */
export class Puzzle {
  readonly source: PuzzleSource;
  /** Which wheel each character uses (-1 for spaces). */
  readonly wheelAt: readonly number[];
  private shiftsNow: number[];
  private moveCount = 0;
  private hintCount = 0;
  private readonly revealedAt = new Set<number>();

  constructor(source: PuzzleSource) {
    this.source = source;
    this.wheelAt = wheelsOfLetters(source.cipher, source.keys.length);
    this.shiftsNow = source.keys.map(() => 0);
  }

  get shifts(): readonly number[] {
    return this.shiftsNow;
  }

  get wheelCount(): number {
    return this.source.keys.length;
  }

  get moves(): number {
    return this.moveCount;
  }

  get hints(): number {
    return this.hintCount;
  }

  /** What the stars are judged on: moves, plus HINT_COST for every hint. */
  get cost(): number {
    return this.moveCount + this.hintCount * HINT_COST;
  }

  get decoded(): string {
    return decrypt(this.source.cipher, this.shiftsNow);
  }

  get isSolved(): boolean {
    return this.decoded === this.source.plain;
  }

  /** Is this wheel already at its key? */
  isWheelRight(wheel: number): boolean {
    return this.shiftsNow[wheel] === this.source.keys[wheel];
  }

  /** One notch; costs a move. */
  turn(wheel: number, step: 1 | -1): void {
    this.shiftsNow[wheel] = wrap(this.shiftsNow[wheel] + step);
    this.moveCount++;
  }

  /**
   * "This cipher letter is really `plain`": sets its wheel so it decodes that
   * way. Costs a move unless the wheel is already there. Returns whether it moved.
   */
  guess(position: number, plain: string): boolean {
    const wheel = this.wheelAt[position];
    const shift = shiftBetween(plain, this.source.cipher[position]);
    if (wheel < 0 || this.shiftsNow[wheel] === shift) return false;
    this.shiftsNow[wheel] = shift;
    this.moveCount++;
    return true;
  }

  /** Plain letters the player already knows, from cribs and hints, by position. */
  knownLetters(): Map<number, string> {
    const known = new Map<number, string>();
    for (const crib of this.source.cribs) [...crib.text].forEach((char, i) => known.set(crib.at + i, char));
    for (const position of this.revealedAt) known.set(position, this.source.plain[position]);
    return known;
  }

  /**
   * Reveals one plain letter on a wheel that isn't right yet (one the player
   * doesn't know already) and charges HINT_COST. Returns its position, or -1
   * when there is nothing left to tell.
   */
  hint(): number {
    const known = this.knownLetters();
    const position = this.wheelAt.findIndex((wheel, i) => wheel >= 0 && !this.isWheelRight(wheel) && !known.has(i));
    if (position < 0) return -1;
    this.revealedAt.add(position);
    this.hintCount++;
    return position;
  }

  reset(): void {
    this.shiftsNow = this.source.keys.map(() => 0);
    this.moveCount = 0;
    this.hintCount = 0;
    this.revealedAt.clear();
  }
}
