import { shiftLetter } from "../src/core/caesar.ts";
import type { Level, Move } from "../src/core/level.ts";
import { Puzzle } from "../src/core/puzzle.ts";

/** Plays a move list through the same Puzzle API the screen uses. */
export function playMoves(level: Level, moves: readonly Move[]): Puzzle {
  const puzzle = new Puzzle(level);
  for (const move of moves) {
    if (move.kind === "turn") {
      puzzle.turn(move.wheel, move.step);
      continue;
    }
    const position = puzzle.wheelAt.indexOf(move.wheel);
    puzzle.guess(position, shiftLetter(level.cipher[position], -move.shift));
  }
  return puzzle;
}
