import { encrypt, isLetter, normalizePlain, wrap } from "./caesar.ts";
import { cluesDetermineKeys } from "./keys.ts";
import type { CoachStep, Crib, Level, Tools } from "./level.ts";
import { Puzzle } from "./puzzle.ts";

export interface LevelSpec {
  readonly id: string;
  readonly chapter: number;
  readonly number: number;
  readonly title: string;
  readonly plain: string;
  readonly keys: readonly number[];
  readonly tools: Tools;
  readonly cribs?: readonly Crib[];
  readonly blanks?: readonly string[];
  readonly fact?: string;
  readonly learn?: string;
  readonly coach?: readonly CoachStep[];
}

function checkSpec(spec: LevelSpec): void {
  if (normalizePlain(spec.plain) !== spec.plain) throw new Error(`${spec.id}: plain text must be A-Z and single spaces`);
  if (spec.keys.some((key) => wrap(key) === 0)) throw new Error(`${spec.id}: a key of 0 leaves the message readable`);
  for (const crib of spec.cribs ?? []) {
    if (spec.plain.slice(crib.at, crib.at + crib.text.length) !== crib.text) throw new Error(`${spec.id}: crib "${crib.text}" is not at ${crib.at}`);
  }
  const blanks = spec.blanks ?? [];
  if (blanks.length > 0 && spec.tools.aid !== "table") throw new Error(`${spec.id}: blanks only make sense in a table`);
  if (blanks.some((letter) => !isLetter(letter) || !spec.plain.includes(letter))) throw new Error(`${spec.id}: a blank must be a letter of the message`);
}

/** Encrypts the message and checks it is fair: the clues pin every key, and something is left to type. */
export function makeLevel(spec: LevelSpec): Level {
  checkSpec(spec);
  const keys = spec.keys.map(wrap);
  const level: Level = {
    id: spec.id,
    chapter: spec.chapter,
    number: spec.number,
    title: spec.title,
    plain: spec.plain,
    cipher: encrypt(spec.plain, keys),
    keys,
    tools: spec.tools,
    cribs: spec.cribs ?? [],
    blanks: spec.blanks ?? [],
    fact: spec.fact ?? "",
    learn: spec.learn ?? "",
    ...(spec.coach ? { coach: spec.coach } : {}),
  };
  if (!cluesDetermineKeys(level)) throw new Error(`${spec.id}: the clues don't pin down every key`);
  if (new Puzzle(level).isSolved) throw new Error(`${spec.id}: the clues already fill the whole message`);
  return level;
}
