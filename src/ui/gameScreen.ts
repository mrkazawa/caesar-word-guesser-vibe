import type { App, Screen } from "../app.ts";
import { starsFor, type CoachFocus, type CoachStep, type Level } from "../core/level.ts";
import { LEVELS, chapterName, levelDifficulty } from "../levels.ts";
import { Coach } from "./coach.ts";
import { ICONS, difficultyBadge, el, iconButton } from "./dom.ts";
import { HINT_KEY, SECOND_KEY, onPuzzleKey } from "./puzzleKeys.ts";
import { PuzzlePlay, type PuzzleInput } from "./puzzlePlay.ts";
import { showFail, showWin, type ResultActions } from "./results.ts";

const COACH_START_DELAY_MS = 450;

export function actionButton(icon: string, label: string, key: string, run: () => void): HTMLButtonElement {
  const button = iconButton(icon, `${label} (${key})`, run, "action-btn");
  button.append(el("span", { text: label }));
  return button;
}

/** The first empty slot under a cipher letter, which a "pick this slot" step points at. */
function tileOf(play: PuzzlePlay, letter: string): HTMLElement | null {
  const position = [...play.level.cipher].findIndex((char, i) => char === letter && !play.puzzle.isFilled(i));
  return play.message.tileAt(position);
}

/** The board scrolls; the keyboard and buttons stay docked under it. */
export function playLayout(play: PuzzlePlay, actions: HTMLElement): HTMLElement {
  return el("div", { class: "play-area" }, [el("div", { class: "board" }, play.boardParts()), el("div", { class: "dock" }, [play.keyboard.root, actions])]);
}

/** A campaign level: the shared puzzle plus tutorial coach, stars, progress and results. */
class GameController {
  private readonly app: App;
  private readonly index: number;
  private readonly level: Level;
  readonly play: PuzzlePlay;
  readonly actions: HTMLElement;
  private readonly hintButton: HTMLButtonElement;
  private coach: Coach | null = null;
  private readonly startedAt = Date.now();

  constructor(app: App, index: number) {
    this.app = app;
    this.index = index;
    this.level = LEVELS[index];
    this.play = new PuzzlePlay(this.level, { sound: app.sound, reduceMotion: app.progress.settings.reduceMotion }, {
      onSolved: () => this.finish(),
      onFailed: () => this.failed(),
      allow: (input) => this.allowedByCoach(input),
      onRefused: () => this.coach?.nudge(),
      onAction: (input) => this.afterAction(input),
    });
    this.hintButton = actionButton(ICONS.hint, "Petunjuk", HINT_KEY, () => this.guarded(() => this.play.showHint()));
    this.actions = el("div", { class: "actions" }, [actionButton(ICONS.restart, "Ulang", SECOND_KEY, () => this.guarded(() => this.play.reset())), this.hintButton]);
  }

  layout(): HTMLElement {
    return playLayout(this.play, this.actions);
  }

  startCoach(): void {
    const steps = this.level.coach;
    if (!steps || steps.length === 0 || this.app.progress.hasSeenCoach(this.level)) return;
    this.coach = new Coach(steps, (step) => this.locate(step), () => {
      this.coach = null;
      this.app.progress.markCoachSeen(this.level);
    });
    this.coach.start();
  }

  dispose(): void {
    this.play.dispose();
    this.coach?.dispose();
  }

  onKey(event: KeyboardEvent): void {
    onPuzzleKey(event, this.play, {
      hint: () => this.guarded(() => this.play.showHint()),
      reset: () => this.guarded(() => this.play.reset()),
      back: () => this.app.go({ name: "levels", difficulty: levelDifficulty(this.level) }),
    });
  }

  private locate(step: CoachStep): HTMLElement | null {
    const { play } = this;
    const wait = step.wait;
    if (wait?.kind === "select") return tileOf(play, wait.letter);
    if (wait?.kind === "guess") return play.keyboard.keyFor(wait.letter);
    const targets: Record<CoachFocus, HTMLElement | null> = {
      message: play.message.root,
      key: play.level.cribs.length > 0 ? play.clues : play.hud.root,
      table: play.aid,
      strip: play.aid,
      hud: play.hud.root,
      keyboard: play.keyboard.root,
      freq: play.freq?.root ?? null,
      hint: this.hintButton,
      none: null,
    };
    return targets[step.focus];
  }

  /** In a guided step, only the asked-for action goes through. */
  private allowedByCoach(input: PuzzleInput): boolean {
    const wait = this.coach?.current?.wait;
    if (!this.coach) return true;
    if (!wait) return false;
    return input.kind === wait.kind && "letter" in input && input.letter === wait.letter;
  }

  private afterAction(input: PuzzleInput): void {
    const wait = this.coach?.current?.wait;
    if (!this.coach || !wait) return;
    if (input.kind === wait.kind) this.coach.advance();
    this.coach?.refresh();
  }

  /** Ulang and Petunjuk wait until the tutorial is done, so it can't be knocked off track. */
  private guarded(run: () => void): void {
    if (this.coach) this.coach.nudge();
    else run();
  }

  private finish(): void {
    this.coach?.stop();
    const { puzzle } = this.play;
    const stars = starsFor(puzzle.cost);
    const timeMs = Date.now() - this.startedAt;
    const newBest = this.app.progress.recordWin(this.level, { stars, cost: puzzle.cost, timeMs });
    this.app.sound.win();
    const info = { level: this.level, stars, mistakes: puzzle.mistakes, hints: puzzle.hints, timeMs, bestCost: this.app.progress.bestOf(this.level) ?? puzzle.cost, newBest, isLast: this.index === LEVELS.length - 1 };
    showWin(info, this.app.sound, this.resultActions());
  }

  /** Out of lives: nothing is recorded, the level just waits for another go. */
  private failed(): void {
    this.coach?.stop();
    showFail(this.level, this.resultActions());
  }

  private resultActions(): ResultActions {
    return {
      next: () => this.app.go({ name: "play", index: this.index + 1 }),
      replay: () => this.app.go({ name: "play", index: this.index }),
      levels: () => this.app.go({ name: "levels", difficulty: levelDifficulty(this.level) }),
    };
  }
}

export const gameScreen =
  (index: number): Screen =>
  (app, root) => {
    const level = LEVELS[index];
    const game = new GameController(app, index);
    const top = el("header", { class: "topbar" }, [
      iconButton(ICONS.back, "Kembali ke daftar level (Esc)", () => app.go({ name: "levels", difficulty: levelDifficulty(level) })),
      el("div", { class: "topbar-title" }, [el("small", { class: "title-line" }, [difficultyBadge(levelDifficulty(level)), `Bab ${level.chapter + 1} · ${chapterName(level.chapter)} · ${level.id}`]), el("strong", { text: level.title })]),
      iconButton(ICONS.gear, "Pengaturan", () => app.openSettings()),
    ]);
    root.append(el("main", { class: "screen game" }, [top, game.layout()]));
    const onKey = (event: KeyboardEvent): void => game.onKey(event);
    document.addEventListener("keydown", onKey);
    const coachTimer = window.setTimeout(() => game.startCoach(), COACH_START_DELAY_MS);
    return () => {
      window.clearTimeout(coachTimer);
      document.removeEventListener("keydown", onKey);
      game.dispose();
    };
  };
