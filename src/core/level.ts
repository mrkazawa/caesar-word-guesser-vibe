/** Where a tutorial bubble points. */
export type CoachFocus = "message" | "key" | "crib" | "hud" | "wheel" | "turn" | "freq" | "pad" | "none";

/**
 * What an action step waits for: the wheel reaching a shift (turned with the
 * arrows), a cipher letter being picked, or a guess for the picked letter.
 */
export type CoachWait =
  | { readonly kind: "shift"; readonly shift: number }
  | { readonly kind: "select"; readonly letter: string }
  | { readonly kind: "guess"; readonly letter: string };

/** One tutorial step; a step without `wait` waits for "Oke". */
export interface CoachStep {
  readonly title: string;
  readonly text: string;
  readonly focus: CoachFocus;
  readonly wait?: CoachWait;
}

/** A piece of the message the player already knows (a "crib"), at a character position. */
export interface Crib {
  readonly at: number;
  readonly text: string;
}

/** One way to change the wheels: a notch with the arrows, or a guess that sets a wheel in one go. */
export type Move =
  | { readonly kind: "turn"; readonly wheel: number; readonly step: 1 | -1 }
  | { readonly kind: "jump"; readonly wheel: number; readonly shift: number };

/** What the player gets to use in a level; each chapter adds one. */
export interface Tools {
  /** The key is printed on the level (chapter 1). */
  readonly showKey: boolean;
  /** Pick a cipher letter, say which letter it really is, and the wheel jumps there. */
  readonly guess: boolean;
  /** The letter-count chart of the cipher text. */
  readonly frequency: boolean;
}

/** One puzzle, campaign or challenge. Everything numeric is precomputed offline. */
export interface Level {
  /** "2-7": chapter 2, level 7; "T3": the third challenge round. */
  readonly id: string;
  /** -1 for challenge rounds. */
  readonly chapter: number;
  readonly number: number;
  readonly title: string;
  readonly plain: string;
  readonly cipher: string;
  /** One key per wheel. */
  readonly keys: readonly number[];
  readonly tools: Tools;
  readonly cribs: readonly Crib[];
  /** Fewest moves that open the message (breadth-first search): three stars. */
  readonly par: number;
  /** A move list that reaches par, replayed by the tests and the play-test. */
  readonly solution: readonly Move[];
  /** A short "Tahukah kamu?" fact about the word. */
  readonly fact: string;
  readonly learn: string;
  readonly coach?: readonly CoachStep[];
}

export const MAX_STARS = 3;
/** Moves over par that still earn two stars: one wrong guess and the right one, say. */
export const NEAR_PAR_MOVES = 2;
/** A hint counts as this many moves, so asking is never cheaper than thinking. */
export const HINT_COST = 2;

/** Three stars at par, two within NEAR_PAR_MOVES of it, one for any other opened message. */
export function starsFor(par: number, cost: number): number {
  if (cost <= par) return MAX_STARS;
  if (cost <= par + NEAR_PAR_MOVES) return MAX_STARS - 1;
  return 1;
}

/** The best stars still possible after spending `cost`, for the live HUD. */
export function reachableStars(par: number, cost: number): number {
  return starsFor(par, Math.max(cost, par));
}
