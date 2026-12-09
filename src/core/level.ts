/** Where a tutorial bubble points. */
export type CoachFocus = "message" | "key" | "table" | "strip" | "hud" | "keyboard" | "freq" | "hint" | "none";

/** What an action step waits for: a slot under a cipher letter being picked, or a letter typed into it. */
export type CoachWait = { readonly kind: "select"; readonly letter: string } | { readonly kind: "guess"; readonly letter: string };

/** One tutorial step; a step without `wait` waits for "Oke". */
export interface CoachStep {
  readonly title: string;
  readonly text: string;
  readonly focus: CoachFocus;
  readonly wait?: CoachWait;
}

/** A piece of the message the player is told up front (a "crib"), at a character position. */
export interface Crib {
  readonly at: number;
  readonly text: string;
}

/**
 * The reference beside the message: the full plain-to-cipher table (with
 * the key), a bare alphabet strip to count along, or nothing.
 */
export type Aid = "table" | "strip" | "none";

/** What a level shows the player. Less shown is what makes it harder. */
export interface Tools {
  /** The key is printed on the level. */
  readonly showKey: boolean;
  readonly aid: Aid;
  /** The letter-count chart of the cipher text. */
  readonly frequency: boolean;
  /** Mistakes that end the round; 0 for no limit. */
  readonly lives: number;
}

/** One puzzle, campaign or challenge. */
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
  /** Plain letters whose cipher letter the table leaves as "?", to be counted out. */
  readonly blanks: readonly string[];
  /** A short "Tahukah kamu?" fact about the message. */
  readonly fact: string;
  readonly learn: string;
  readonly coach?: readonly CoachStep[];
}

export const MAX_STARS = 3;
/** Mistakes (hints included) that still earn two stars: the level's par. */
export const MISTAKE_BUDGET = 2;
/** The lives a Sulit round gives. */
export const SULIT_LIVES = 3;

/** ★★★ with no mistake and no hint, ★★ within MISTAKE_BUDGET, ★ for any other solve, nothing for a failed round. */
export function starsFor(cost: number, failed = false): number {
  if (failed) return 0;
  if (cost <= 0) return MAX_STARS;
  if (cost <= MISTAKE_BUDGET) return MAX_STARS - 1;
  return 1;
}
