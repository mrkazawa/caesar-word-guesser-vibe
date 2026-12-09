import { ALPHABET_SIZE, wrap } from "./caesar.ts";
import type { Move } from "./level.ts";

const STEPS = [1, -1] as const;

function encode(shifts: readonly number[]): number {
  return shifts.reduce((code, shift) => code * ALPHABET_SIZE + shift, 0);
}

function applyMove(shifts: readonly number[], move: Move): number[] {
  const next = [...shifts];
  next[move.wheel] = move.kind === "turn" ? wrap(next[move.wheel] + move.step) : move.shift;
  return next;
}

function movesFrom(shifts: readonly number[], canJump: boolean): Move[] {
  const moves: Move[] = [];
  shifts.forEach((shift, wheel) => {
    for (const step of STEPS) moves.push({ kind: "turn", wheel, step });
    if (!canJump) return;
    for (let target = 0; target < ALPHABET_SIZE; target++) if (target !== shift) moves.push({ kind: "jump", wheel, shift: target });
  });
  return moves;
}

/**
 * Fewest moves from every wheel at 0 to the keys, by breadth-first search
 * over wheel settings (26 or 676 states). With guessing, a wheel can jump
 * anywhere in one move; without, it turns a notch at a time either way.
 */
export function solve(keys: readonly number[], canJump: boolean): Move[] {
  const start = keys.map(() => 0);
  const goal = encode(keys);
  const previous = new Map<number, { from: number; move: Move } | null>([[encode(start), null]]);
  const queue: number[][] = [start];
  for (let head = 0; head < queue.length; head++) {
    const shifts = queue[head];
    if (encode(shifts) === goal) return pathTo(previous, goal);
    for (const move of movesFrom(shifts, canJump)) {
      const next = applyMove(shifts, move);
      const code = encode(next);
      if (previous.has(code)) continue;
      previous.set(code, { from: encode(shifts), move });
      queue.push(next);
    }
  }
  throw new Error(`keys ${keys.join(",")} unreachable`);
}

function pathTo(previous: Map<number, { from: number; move: Move } | null>, goal: number): Move[] {
  const path: Move[] = [];
  for (let link = previous.get(goal); link; link = previous.get(link.from)) path.unshift(link.move);
  return path;
}

/** Replays moves from the start, for tests and the solution check. */
export function replay(wheels: number, moves: readonly Move[]): number[] {
  return moves.reduce<number[]>((shifts, move) => applyMove(shifts, move), new Array<number>(wheels).fill(0));
}
