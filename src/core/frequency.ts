import { ALPHABET, ALPHABET_SIZE, isLetter, letterIndex, shiftLetter } from "./caesar.ts";

/**
 * How often each letter appears in everyday Indonesian text, in percent
 * (rounded from published corpus counts). A is by far the most common, which
 * is what frequency analysis leans on.
 */
export const INDONESIAN_PERCENT: Readonly<Record<string, number>> = {
  A: 19.0, B: 2.6, C: 0.7, D: 4.2, E: 8.2, F: 0.2, G: 3.5, H: 2.4, I: 8.3, J: 0.9, K: 4.6, L: 3.6, M: 3.8,
  N: 9.4, O: 2.9, P: 2.7, Q: 0.1, R: 4.1, S: 4.3, T: 4.9, U: 4.8, V: 0.2, W: 0.6, X: 0.1, Y: 1.7, Z: 0.1,
};

/** The letters people should try first: the top of the Indonesian table. */
export const COMMON_LETTERS = ["A", "N", "I", "E"] as const;

export interface LetterCount {
  readonly letter: string;
  readonly count: number;
}

/** Letters of `text` with their counts, most frequent first (ties alphabetical). */
export function countLetters(text: string): LetterCount[] {
  const counts = new Map<string, number>();
  for (const char of text) if (isLetter(char)) counts.set(char, (counts.get(char) ?? 0) + 1);
  return [...counts]
    .map(([letter, count]) => ({ letter, count }))
    .sort((a, b) => b.count - a.count || a.letter.localeCompare(b.letter));
}

/** The single most frequent letter, or null when two or more tie for the top. */
export function uniqueTopLetter(text: string): string | null {
  const [first, second] = countLetters(text);
  if (!first || (second && second.count === first.count)) return null;
  return first.letter;
}

/** Chi-squared distance between a decryption's letters and Indonesian: lower reads more like Indonesian. */
function chiSquared(counts: readonly number[], total: number): number {
  return counts.reduce((sum, count, i) => {
    const expected = (INDONESIAN_PERCENT[ALPHABET[i]] / 100) * total;
    return sum + (count - expected) ** 2 / expected;
  }, 0);
}

/**
 * The frequency-analysis solver: tries every shift on a stream of cipher
 * letters and returns the one whose decryption looks most like Indonesian.
 */
export function bestShiftByFrequency(letters: string): number {
  const stream = [...letters].filter(isLetter);
  let best = 0;
  let bestScore = Infinity;
  for (let shift = 0; shift < ALPHABET_SIZE; shift++) {
    const counts = new Array<number>(ALPHABET_SIZE).fill(0);
    for (const letter of stream) counts[letterIndex(shiftLetter(letter, -shift))]++;
    const score = chiSquared(counts, stream.length);
    if (score < bestScore) [best, bestScore] = [shift, score];
  }
  return best;
}
