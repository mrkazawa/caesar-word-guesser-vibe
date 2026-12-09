import { encrypt, normalizePlain, wheelsOfLetters, wrap } from "./caesar.ts";
import { uniqueTopLetter } from "./frequency.ts";
import type { CoachStep, Crib, Level, Tools } from "./level.ts";
import { solve } from "./solver.ts";

export interface LevelSpec {
  readonly id: string;
  readonly chapter: number;
  readonly number: number;
  readonly title: string;
  readonly plain: string;
  readonly keys: readonly number[];
  readonly tools: Tools;
  readonly cribs?: readonly Crib[];
  readonly fact?: string;
  readonly learn?: string;
  readonly coach?: readonly CoachStep[];
}

/** How the player can work out one wheel's key from what the level shows. */
export type Deduction = "key" | "crib" | "frequency";

/** The letters of the cipher text that use one wheel, in order. */
export function wheelStream(text: string, wheel: number, wheelCount: number): string {
  const wheels = wheelsOfLetters(text, wheelCount);
  return [...text].filter((_, i) => wheels[i] === wheel).join("");
}

function cribCoversWheel(plain: string, cribs: readonly Crib[], wheel: number, wheelCount: number): boolean {
  const wheels = wheelsOfLetters(plain, wheelCount);
  return cribs.some((crib) => [...crib.text].some((char, i) => char !== " " && wheels[crib.at + i] === wheel));
}

/** Frequency works for a wheel when its most common cipher letter, alone at the top, is really an A. */
export function frequencyRevealsA(plain: string, wheel: number, wheelCount: number): boolean {
  return uniqueTopLetter(wheelStream(plain, wheel, wheelCount)) === "A";
}

/**
 * For every wheel, a way to find its key without guessing blindly, or null
 * for a wheel that could only be brute-forced. Levels must have one for
 * every wheel, so three stars is always earned by reasoning.
 */
export function deductions(level: Pick<Level, "plain" | "keys" | "tools" | "cribs">): (Deduction | null)[] {
  const wheelCount = level.keys.length;
  return level.keys.map((_, wheel) => {
    if (level.tools.showKey) return "key";
    if (cribCoversWheel(level.plain, level.cribs, wheel, wheelCount)) return "crib";
    if (level.tools.frequency && frequencyRevealsA(level.plain, wheel, wheelCount)) return "frequency";
    return null;
  });
}

function checkSpec(spec: LevelSpec): void {
  if (normalizePlain(spec.plain) !== spec.plain) throw new Error(`${spec.id}: plain text must be A-Z and single spaces`);
  if (spec.keys.some((key) => wrap(key) === 0)) throw new Error(`${spec.id}: a key of 0 leaves the message readable`);
  for (const crib of spec.cribs ?? []) {
    if (spec.plain.slice(crib.at, crib.at + crib.text.length) !== crib.text) throw new Error(`${spec.id}: crib "${crib.text}" is not at ${crib.at}`);
  }
}

/** Encrypts the message, checks it can be reasoned out, and solves for par. */
export function makeLevel(spec: LevelSpec): Level {
  checkSpec(spec);
  const keys = spec.keys.map(wrap);
  const solution = solve(keys, spec.tools.guess);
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
    par: solution.length,
    solution,
    fact: spec.fact ?? "",
    learn: spec.learn ?? "",
    ...(spec.coach ? { coach: spec.coach } : {}),
  };
  if (deductions(level).includes(null)) throw new Error(`${spec.id}: a wheel can't be worked out from the clues`);
  return level;
}
