import { ALPHABET_SIZE, shiftBetween, wheelsOfLetters } from "./caesar.ts";
import { uniqueTopLetter } from "./frequency.ts";
import type { Level } from "./level.ts";

export type KeyClues = Pick<Level, "plain" | "cipher" | "keys" | "tools" | "cribs">;

/** The letters of a text that use one wheel, in order. */
export function wheelStream(text: string, wheel: number, wheelCount: number): string {
  const wheels = wheelsOfLetters(text, wheelCount);
  return [...text].filter((_, i) => wheels[i] === wheel).join("");
}

/** The shift each known crib letter on this wheel proves. */
function cribShifts(level: KeyClues, wheel: number): number[] {
  const wheels = wheelsOfLetters(level.plain, level.keys.length);
  return level.cribs.flatMap((crib) =>
    [...crib.text].flatMap((char, i) => {
      const at = crib.at + i;
      return char !== " " && wheels[at] === wheel ? [shiftBetween(char, level.cipher[at])] : [];
    }),
  );
}

/** The shift that turns the chart's tallest bar into an A, when one bar stands alone at the top. */
function frequencyShift(level: KeyClues, wheel: number): number | null {
  const top = uniqueTopLetter(wheelStream(level.cipher, wheel, level.keys.length));
  return top === null ? null : shiftBetween("A", top);
}

/**
 * Every key this wheel could have, judging only by what the level shows:
 * the printed key, then the known letters (certain), else the chart's
 * "tallest bar is an A" (likely). One candidate means the key can be
 * reasoned out instead of guessed.
 */
export function keyCandidates(level: KeyClues, wheel: number): number[] {
  if (level.tools.showKey) return [level.keys[wheel]];
  const fromCribs = cribShifts(level, wheel);
  const fromChart = level.tools.frequency ? frequencyShift(level, wheel) : null;
  const proofs = fromCribs.length > 0 || fromChart === null ? fromCribs : [fromChart];
  const all = Array.from({ length: ALPHABET_SIZE - 1 }, (_, i) => i + 1);
  return all.filter((candidate) => proofs.every((shift) => shift === candidate));
}

/** True when the clues pin every wheel to exactly its real key. */
export function cluesDetermineKeys(level: KeyClues): boolean {
  return level.keys.every((key, wheel) => {
    const candidates = keyCandidates(level, wheel);
    return candidates.length === 1 && candidates[0] === key;
  });
}

/** Read the way a player says it: +3 forward, or −1 for a key of 25. */
export function keyLabel(key: number): string {
  return key > ALPHABET_SIZE / 2 ? `−${ALPHABET_SIZE - key}` : `+${key}`;
}
