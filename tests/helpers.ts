import { shiftLetter } from "../src/core/caesar.ts";
import { keyCandidates } from "../src/core/keys.ts";
import type { Level } from "../src/core/level.ts";
import { Puzzle } from "../src/core/puzzle.ts";

/**
 * Plays a level the way a careful player would: work out each key from
 * the clues alone (never from the answer), then type every empty slot.
 */
export function solveByReasoning(level: Level): Puzzle {
  const keys = level.keys.map((_, wheel) => {
    const candidates = keyCandidates(level, wheel);
    if (candidates.length !== 1) throw new Error(`${level.id}: wheel ${wheel} has ${candidates.length} possible keys`);
    return candidates[0];
  });
  const puzzle = new Puzzle(level, level.tools.lives);
  for (let at = puzzle.nextEmpty(-1); at >= 0; at = puzzle.nextEmpty(at)) {
    puzzle.guess(at, shiftLetter(level.cipher[at], -keys[puzzle.wheelAt[at]]));
    if (puzzle.isOver) break;
  }
  return puzzle;
}
