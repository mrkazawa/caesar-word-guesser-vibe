import type { CoachStep, Crib, Tools } from "../core/level.ts";

export interface AuthoredLevel {
  readonly title: string;
  readonly plain: string;
  readonly keys: readonly number[];
  readonly cribs?: readonly Crib[];
  readonly fact: string;
  readonly learn: string;
  readonly coach?: readonly CoachStep[];
}

export interface Chapter {
  readonly name: string;
  readonly blurb: string;
  /** The one idea this chapter adds, named for the "what's new" banner. */
  readonly tools: Tools;
  readonly levels: readonly AuthoredLevel[];
}
