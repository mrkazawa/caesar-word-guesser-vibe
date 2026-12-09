import type { CoachStep, Crib, Tools } from "../core/level.ts";

export interface AuthoredLevel {
  readonly title: string;
  readonly plain: string;
  readonly keys: readonly number[];
  readonly cribs?: readonly Crib[];
  readonly blanks?: readonly string[];
  readonly fact: string;
  readonly learn: string;
  readonly coach?: readonly CoachStep[];
}

export interface Chapter {
  readonly name: string;
  /** Which difficulty the chapter plays like, shown on its tab. */
  readonly style: string;
  readonly blurb: string;
  readonly tools: Tools;
  readonly levels: readonly AuthoredLevel[];
}
