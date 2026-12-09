import { buzz, type Sound } from "../audio.ts";
import { letterIndex } from "../core/caesar.ts";
import type { Level } from "../core/level.ts";
import { Puzzle, type GuessResult } from "../core/puzzle.ts";
import { StripView, tableView } from "./aidViews.ts";
import { cluesView } from "./cluesView.ts";
import { FrequencyView } from "./freqView.ts";
import { Hud } from "./hud.ts";
import { KeyboardView } from "./keyboardView.ts";
import { MessageView } from "./messageView.ts";

/** How long the unlock wave plays before the results. */
const UNLOCK_MS = 900;
/** Long enough to see the last wrong letter shake before the round ends. */
const FAIL_MS = 700;

export type PuzzleInput =
  | { readonly kind: "select"; readonly letter: string }
  | { readonly kind: "guess"; readonly letter: string }
  | { readonly kind: "erase" }
  | { readonly kind: "move" };

export interface PuzzleHooks {
  /** The instant the message reads, before the unlock wave. */
  readonly onOpened?: (play: PuzzlePlay) => void;
  /** Once the message is open and the unlock wave has played. */
  readonly onSolved: (play: PuzzlePlay) => void;
  /** The last life went on a wrong letter. */
  readonly onFailed?: (play: PuzzlePlay) => void;
  /** A gate on input, e.g. a tutorial step that only allows one action. */
  readonly allow?: (input: PuzzleInput, play: PuzzlePlay) => boolean;
  readonly onRefused?: () => void;
  /** After an allowed input went through. */
  readonly onAction?: (input: PuzzleInput) => void;
}

export interface PuzzleOptions {
  readonly sound: Sound;
  readonly reduceMotion: boolean;
}

/**
 * One message to crack: the HUD, the clues, the message slots, the
 * reference (table, strip or letter chart) and the keyboard. Shared by the
 * campaign and the challenge, which each add their own frame around it.
 */
export class PuzzlePlay {
  readonly level: Level;
  readonly puzzle: Puzzle;
  readonly hud: Hud;
  readonly message: MessageView;
  readonly clues: HTMLElement;
  readonly freq: FrequencyView | null;
  readonly aid: HTMLElement | null;
  readonly keyboard: KeyboardView;
  private readonly options: PuzzleOptions;
  private readonly hooks: PuzzleHooks;
  private selected: number | null;
  private wrong: { position: number; letter: string } | null = null;
  private done = false;
  private timer = 0;

  constructor(level: Level, options: PuzzleOptions, hooks: PuzzleHooks) {
    this.level = level;
    this.options = options;
    this.hooks = hooks;
    this.puzzle = new Puzzle(level, level.tools.lives);
    this.selected = this.firstEmpty();
    this.hud = new Hud(level);
    this.message = new MessageView(this.puzzle, (position) => this.select(position));
    this.clues = cluesView(level);
    this.freq = level.tools.frequency ? new FrequencyView(this.puzzle, (letter, wheel) => this.pickLetter(letter, wheel)) : null;
    this.aid = this.makeAid();
    this.keyboard = new KeyboardView((letter) => this.type(letter), () => this.erase());
    this.redraw();
  }

  get isBusy(): boolean {
    return this.done;
  }

  get selectedPosition(): number | null {
    return this.selected;
  }

  /** What scrolls: the board and the reference under it. */
  boardParts(): HTMLElement[] {
    return [this.hud.root, this.clues, this.message.root, ...(this.freq ? [this.freq.root] : []), ...(this.aid ? [this.aid] : [])];
  }

  dispose(): void {
    window.clearTimeout(this.timer);
    this.message.dispose();
  }

  /** Picks an empty slot to type into. */
  select(position: number): void {
    if (this.done || !this.puzzle.isSlot(position) || this.puzzle.isFilled(position)) return;
    if (!this.allowed({ kind: "select", letter: this.level.cipher[position] })) return;
    this.selected = position;
    this.wrong = null;
    this.options.sound.select();
    this.changed({ kind: "select", letter: this.level.cipher[position] });
  }

  /** A bar of the letter chart picks the first empty slot with that cipher letter. */
  pickLetter(letter: string, wheel: number): void {
    const position = [...this.level.cipher].findIndex((char, i) => char === letter && this.puzzle.wheelAt[i] === wheel && !this.puzzle.isFilled(i));
    if (position >= 0) this.select(position);
  }

  /** Types a plain letter into the picked slot. */
  type(letter: string): void {
    const at = this.selected;
    if (this.done || at === null || !this.allowed({ kind: "guess", letter })) return;
    const result = this.puzzle.guess(at, letter);
    if (result === "ignored") return;
    this.react(result, at, letter);
    this.changed({ kind: "guess", letter });
  }

  /** Backspace: clears a wrong letter, or steps back to the previous empty slot. */
  erase(): void {
    if (this.done || !this.allowed({ kind: "erase" })) return;
    if (this.wrong) this.wrong = null;
    else if (this.selected !== null) this.selected = this.orNull(this.puzzle.nextEmpty(this.selected, -1));
    this.changed({ kind: "erase" });
  }

  /** Arrow keys: the next or previous empty slot. */
  move(step: 1 | -1): void {
    if (this.done || !this.allowed({ kind: "move" })) return;
    this.wrong = null;
    this.selected = this.orNull(this.puzzle.nextEmpty(this.selected ?? -1, step));
    this.changed({ kind: "move" });
  }

  /** Fills the picked slot (or the first empty one) for one mistake's worth of stars. */
  showHint(): void {
    if (this.done) return;
    const position = this.puzzle.hint(this.selected ?? -1);
    if (position < 0) {
      this.options.sound.invalid();
      return;
    }
    this.options.sound.hint();
    this.wrong = null;
    this.selected = this.orNull(this.puzzle.nextEmpty(position));
    this.message.flash(this.puzzle.twinsOf(position));
    this.changed({ kind: "move" });
  }

  reset(): void {
    if (this.done) return;
    this.puzzle.reset();
    this.selected = this.firstEmpty();
    this.wrong = null;
    this.options.sound.reset();
    this.redraw();
  }

  /** Lost round in the challenge: shows the answer before the next message. */
  revealAnswer(): void {
    this.message.revealAnswer();
  }

  private react(result: GuessResult, at: number, letter: string): void {
    if (result === "right") {
      this.wrong = null;
      this.options.sound.tick(letterIndex(letter));
      this.message.flash(this.puzzle.twinsOf(at));
      this.selected = this.orNull(this.puzzle.nextEmpty(at));
      return;
    }
    this.wrong = { position: at, letter };
    this.options.sound.invalid();
    this.message.shake(at);
    if (result === "wrong") buzz(40);
  }

  private makeAid(): HTMLElement | null {
    if (this.level.tools.aid === "table") return tableView(this.level);
    if (this.level.tools.aid === "strip") return new StripView().root;
    return null;
  }

  private firstEmpty(): number | null {
    return this.orNull(this.puzzle.nextEmpty(-1));
  }

  private orNull(position: number): number | null {
    return position < 0 ? null : position;
  }

  private changed(input: PuzzleInput): void {
    this.redraw();
    this.hooks.onAction?.(input);
    if (this.puzzle.isSolved) this.unlock();
    else if (this.puzzle.isFailed) this.fail();
  }

  private unlock(): void {
    this.done = true;
    this.selected = null;
    this.redraw();
    this.message.celebrate();
    this.hooks.onOpened?.(this);
    buzz([20, 40, 20]);
    this.timer = window.setTimeout(() => this.hooks.onSolved(this), this.options.reduceMotion ? 0 : UNLOCK_MS);
  }

  private fail(): void {
    this.done = true;
    this.selected = null;
    this.redraw();
    this.options.sound.lose();
    this.timer = window.setTimeout(() => this.hooks.onFailed?.(this), FAIL_MS);
  }

  private redraw(): void {
    const at = this.selected;
    this.hud.update(this.puzzle.cost, this.puzzle.livesLeft, this.puzzle.isFailed);
    this.message.update({ selected: at, wrong: this.wrong, solved: this.puzzle.isSolved });
    this.freq?.update(at === null ? null : this.level.cipher[at], at === null ? -1 : this.puzzle.wheelAt[at]);
    this.keyboard.update(at === null ? new Set() : this.puzzle.triedAt(at), this.done);
    if (at !== null) this.message.tileAt(at)?.scrollIntoView({ block: "nearest" });
  }

  private allowed(input: PuzzleInput): boolean {
    if (!this.hooks.allow || this.hooks.allow(input, this)) return true;
    this.hooks.onRefused?.();
    return false;
  }
}
