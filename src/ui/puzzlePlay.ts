import { buzz, type Sound } from "../audio.ts";
import type { Level } from "../core/level.ts";
import { Puzzle } from "../core/puzzle.ts";
import { CluesView } from "./cluesView.ts";
import { ICONS, el, replayClass } from "./dom.ts";
import { FrequencyView } from "./freqView.ts";
import { Hud } from "./hud.ts";
import { MessageView } from "./messageView.ts";
import { PadView } from "./padView.ts";
import { WheelView } from "./wheel.ts";

/** How long the unlock wave plays before the results. */
const UNLOCK_MS = 900;

export type PuzzleInput =
  | { readonly kind: "turn"; readonly step: 1 | -1 }
  | { readonly kind: "select"; readonly letter: string }
  | { readonly kind: "guess"; readonly letter: string }
  | { readonly kind: "cancel" }
  | { readonly kind: "wheel"; readonly wheel: number };

export interface PuzzleHooks {
  /** The instant the message reads, before the unlock wave. */
  readonly onOpened?: (play: PuzzlePlay) => void;
  /** Once the message is open and the unlock wave has played. */
  readonly onSolved: (play: PuzzlePlay) => void;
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
 * One message to crack: the message tiles, the clues, the frequency chart,
 * the wheel (or the guess pad) and the HUD. Shared by the campaign and the
 * challenge, which each add their own frame and rules around it.
 */
export class PuzzlePlay {
  readonly level: Level;
  readonly puzzle: Puzzle;
  readonly hud: Hud;
  readonly message: MessageView;
  readonly clues: CluesView;
  readonly freq: FrequencyView | null;
  readonly wheel: WheelView;
  readonly pad: PadView;
  readonly wheelTabs: HTMLElement;
  readonly turnButtons: readonly [HTMLButtonElement, HTMLButtonElement];
  readonly tool = el("section", { class: "tool" });
  private readonly options: PuzzleOptions;
  private readonly hooks: PuzzleHooks;
  private activeWheel = 0;
  private selected: number | null = null;
  private padOpen = false;
  private done = false;
  private timer = 0;

  constructor(level: Level, options: PuzzleOptions, hooks: PuzzleHooks) {
    this.level = level;
    this.options = options;
    this.hooks = hooks;
    this.puzzle = new Puzzle(level);
    this.hud = new Hud(level.par);
    this.message = new MessageView(this.puzzle, (position) => this.pickPosition(position));
    this.clues = new CluesView(level);
    this.freq = level.tools.frequency ? new FrequencyView(this.puzzle, (letter, wheel) => this.pickLetter(letter, wheel)) : null;
    this.wheel = new WheelView((step) => this.turn(step));
    this.pad = new PadView(level.tools.frequency, (letter) => this.guess(letter), () => this.cancelPad());
    this.wheelTabs = el("div", { class: "wheel-tabs", attrs: { role: "tablist" } });
    this.turnButtons = [this.turnButton(-1), this.turnButton(1)];
    this.tool.append(this.wheelTabs, this.wheel.root, this.pad.root);
    this.redraw();
  }

  get isBusy(): boolean {
    return this.done;
  }

  get isPadOpen(): boolean {
    return this.padOpen;
  }

  /** The parts of the board, in reading order, for the screen to lay out. */
  boardParts(): HTMLElement[] {
    return [this.hud.root, this.clues.root, this.message.root, ...(this.freq ? [this.freq.root] : [])];
  }

  dispose(): void {
    window.clearTimeout(this.timer);
    this.message.dispose();
  }

  turn(step: 1 | -1): void {
    if (this.done || !this.allowed({ kind: "turn", step })) return;
    this.closePad();
    this.puzzle.turn(this.activeWheel, step);
    this.options.sound.tick(this.puzzle.shifts[this.activeWheel]);
    this.changed({ kind: "turn", step });
  }

  /** Picks a tile; with guessing, opens the pad for it. */
  pickPosition(position: number): void {
    const letter = this.level.cipher[position];
    if (this.done || !this.allowed({ kind: "select", letter })) return;
    this.selected = position;
    this.activeWheel = this.puzzle.wheelAt[position];
    this.padOpen = this.level.tools.guess;
    if (this.padOpen) this.pad.show(letter);
    this.options.sound.select();
    this.changed({ kind: "select", letter });
    if (this.padOpen) this.pad.root.scrollIntoView({ block: "nearest", behavior: this.options.reduceMotion ? "auto" : "smooth" });
  }

  pickLetter(letter: string, wheel: number): void {
    const position = [...this.level.cipher].findIndex((char, i) => char === letter && this.puzzle.wheelAt[i] === wheel);
    if (position >= 0) this.pickPosition(position);
  }

  guess(letter: string): void {
    if (this.done || this.selected === null || !this.allowed({ kind: "guess", letter })) return;
    const moved = this.puzzle.guess(this.selected, letter);
    this.closePad();
    if (moved) this.options.sound.spin();
    else this.options.sound.select();
    this.changed({ kind: "guess", letter });
  }

  cancelPad(): void {
    if (!this.padOpen || !this.allowed({ kind: "cancel" })) return;
    this.closePad();
    this.selected = null;
    this.changed({ kind: "cancel" });
  }

  switchWheel(wheel: number): void {
    if (this.done || wheel >= this.puzzle.wheelCount || !this.allowed({ kind: "wheel", wheel })) return;
    this.activeWheel = wheel;
    this.selected = null;
    this.closePad();
    this.changed({ kind: "wheel", wheel });
  }

  /** Reveals one plain letter for HINT_COST moves. */
  showHint(): void {
    if (this.done) return;
    const position = this.puzzle.hint();
    if (position < 0) {
      this.options.sound.invalid();
      return;
    }
    this.options.sound.hint();
    this.redraw();
    const tile = this.message.tileAt(position);
    if (tile) replayClass(tile, "flash");
  }

  reset(): void {
    if (this.done) return;
    this.puzzle.reset();
    this.selected = null;
    this.activeWheel = 0;
    this.closePad();
    this.options.sound.reset();
    this.redraw();
  }

  private turnButton(step: 1 | -1): HTMLButtonElement {
    const label = step > 0 ? "+1" : "−1";
    const key = step > 0 ? "→" : "←";
    const button = el("button", {
      class: `btn turn-btn ${step > 0 ? "primary" : "ghost"}`,
      attrs: { type: "button", "aria-label": `Putar roda ${label} (${key})`, title: `Putar ${label} (${key})` },
      html: step > 0 ? ICONS.next : ICONS.back,
      on: { click: () => this.turn(step) },
    }, [label]);
    if (step > 0) button.append(button.firstChild as Node);
    return button;
  }

  private closePad(): void {
    this.padOpen = false;
  }

  private changed(input: PuzzleInput): void {
    this.redraw();
    this.hooks.onAction?.(input);
    if (this.puzzle.isSolved) this.unlock();
  }

  private unlock(): void {
    this.done = true;
    this.selected = null;
    this.closePad();
    this.redraw();
    this.message.celebrate();
    this.hooks.onOpened?.(this);
    buzz([20, 40, 20]);
    this.timer = window.setTimeout(() => this.hooks.onSolved(this), this.options.reduceMotion ? 0 : UNLOCK_MS);
  }

  private redraw(): void {
    const solved = this.puzzle.isSolved;
    const selectedLetter = this.selected === null ? null : this.level.cipher[this.selected];
    this.hud.update(this.puzzle.cost);
    this.clues.update(this.puzzle);
    this.message.update({ selected: this.selected, solved });
    this.freq?.update(selectedLetter, this.activeWheel);
    const used = new Set([...this.level.cipher].filter((_, i) => this.puzzle.wheelAt[i] === this.activeWheel));
    this.wheel.update({ shift: this.puzzle.shifts[this.activeWheel], wheel: this.activeWheel, used, selected: selectedLetter, solved });
    this.wheel.root.hidden = this.padOpen;
    this.pad.root.hidden = !this.padOpen;
    this.drawTabs();
    for (const button of this.turnButtons) button.disabled = this.done;
  }

  private drawTabs(): void {
    this.wheelTabs.hidden = this.puzzle.wheelCount < 2;
    if (this.wheelTabs.hidden) return;
    this.wheelTabs.replaceChildren(
      ...this.puzzle.shifts.map((shift, wheel) =>
        el("button", {
          class: `wheel-tab wheel-${wheel}${wheel === this.activeWheel ? " active" : ""}`,
          text: `Roda ${wheel + 1} · +${shift}`,
          attrs: { type: "button", role: "tab", "aria-selected": String(wheel === this.activeWheel) },
          on: { click: () => this.switchWheel(wheel) },
        }),
      ),
    );
  }

  private allowed(input: PuzzleInput): boolean {
    if (!this.hooks.allow || this.hooks.allow(input, this)) return true;
    this.hooks.onRefused?.();
    return false;
  }
}
