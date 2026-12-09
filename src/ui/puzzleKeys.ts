import { isLetter } from "../core/caesar.ts";
import type { PuzzlePlay } from "./puzzlePlay.ts";

export interface FrameKeys {
  readonly hint: () => void;
  readonly reset?: () => void;
  readonly skip?: () => void;
  readonly back: () => void;
}

const TURN_KEYS: Readonly<Record<string, 1 | -1>> = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1 };

/** With the pad open, a letter key is the guess and Esc closes the pad. */
function padKey(event: KeyboardEvent, play: PuzzlePlay): boolean {
  const letter = event.key.toUpperCase();
  if (event.key === "Escape") play.cancelPad();
  else if (isLetter(letter)) play.guess(letter);
  else return false;
  return true;
}

/**
 * Keyboard play shared by levels and the challenge: arrows turn the wheel,
 * 1/2 pick a wheel, H hint, R restart, S skip, Esc back; letters answer the pad.
 */
export function onPuzzleKey(event: KeyboardEvent, play: PuzzlePlay, frame: FrameKeys): void {
  if (event.metaKey || event.altKey || event.ctrlKey) return;
  if (play.isPadOpen && padKey(event, play)) {
    event.preventDefault();
    return;
  }
  const step = TURN_KEYS[event.key];
  const shortcuts: Record<string, (() => void) | undefined> = {
    h: frame.hint,
    r: frame.reset,
    s: frame.skip,
    "1": () => play.switchWheel(0),
    "2": () => play.switchWheel(1),
    escape: frame.back,
  };
  const run = step ? () => play.turn(step) : shortcuts[event.key.toLowerCase()];
  if (!run) return;
  event.preventDefault();
  run();
}
