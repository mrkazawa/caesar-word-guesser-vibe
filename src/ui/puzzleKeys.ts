import { isLetter } from "../core/caesar.ts";
import type { PuzzlePlay } from "./puzzlePlay.ts";

export interface FrameKeys {
  readonly hint: () => void;
  readonly reset?: () => void;
  readonly skip?: () => void;
  readonly back: () => void;
}

/** Digits, not letters, for the buttons: every letter is something to type. */
export const HINT_KEY = "1";
export const SECOND_KEY = "2";

const MOVE_KEYS: Readonly<Record<string, 1 | -1>> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

/**
 * Keyboard play shared by levels and the challenge: A–Z types into the
 * picked slot, Backspace erases, arrows move between empty slots, 1 hint,
 * 2 restart (levels) or skip (challenge), Esc back.
 */
export function onPuzzleKey(event: KeyboardEvent, play: PuzzlePlay, frame: FrameKeys): void {
  if (event.metaKey || event.altKey || event.ctrlKey) return;
  const letter = event.key.toUpperCase();
  const step = MOVE_KEYS[event.key];
  const shortcuts: Record<string, (() => void) | undefined> = {
    [HINT_KEY]: frame.hint,
    [SECOND_KEY]: frame.reset ?? frame.skip,
    Backspace: () => play.erase(),
    Escape: frame.back,
  };
  let run = shortcuts[event.key];
  if (isLetter(letter)) run = () => play.type(letter);
  else if (step) run = () => play.move(step);
  if (!run) return;
  event.preventDefault();
  run();
}
