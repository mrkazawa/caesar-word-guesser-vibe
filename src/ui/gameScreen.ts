import type { App, Screen } from "../app.ts";
import { starsFor, type CoachStep, type Level } from "../core/level.ts";
import { LEVELS, chapterName } from "../levels.ts";
import { Coach } from "./coach.ts";
import { ICONS, el, iconButton } from "./dom.ts";
import { onPuzzleKey } from "./puzzleKeys.ts";
import { PuzzlePlay, type PuzzleInput } from "./puzzlePlay.ts";
import { showWin } from "./results.ts";

const COACH_START_DELAY_MS = 450;

export function actionButton(icon: string, label: string, key: string, run: () => void): HTMLButtonElement {
  const button = iconButton(icon, `${label} (${key})`, run, "action-btn");
  button.append(el("span", { text: label }));
  return button;
}

/** The first tile showing a cipher letter, which a "pick this letter" step points at. */
function tileOf(play: PuzzlePlay, letter: string): HTMLElement | null {
  return play.message.tileAt(play.level.cipher.indexOf(letter));
}

/** A campaign level: the shared puzzle plus tutorial coach, stars, progress and results. */
class GameController {
  private readonly app: App;
  private readonly index: number;
  private readonly level: Level;
  readonly play: PuzzlePlay;
  readonly actions: HTMLElement;
  private coach: Coach | null = null;
  private readonly startedAt = Date.now();

  constructor(app: App, index: number) {
    this.app = app;
    this.index = index;
    this.level = LEVELS[index];
    this.play = new PuzzlePlay(this.level, { sound: app.sound, reduceMotion: app.progress.settings.reduceMotion }, {
      onSolved: () => this.finish(),
      allow: (input) => this.allowedByCoach(input),
      onRefused: () => this.coach?.nudge(),
      onAction: (input) => this.afterAction(input),
    });
    const [back, forward] = this.play.turnButtons;
    this.actions = el("div", { class: "actions" }, [
      actionButton(ICONS.restart, "Ulang", "R", () => this.guarded(() => this.play.reset())),
      actionButton(ICONS.hint, "Petunjuk", "H", () => this.guarded(() => this.play.showHint())),
      back,
      forward,
    ]);
  }

  layout(): HTMLElement {
    return el("div", { class: "play-area" }, [el("div", { class: "board" }, this.play.boardParts()), this.play.tool, this.actions]);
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
      back: () => this.app.go({ name: "levels", chapter: this.level.chapter }),
    });
  }

  private locate(step: CoachStep): HTMLElement | null {
    const { play } = this;
    const wait = step.wait;
    if (wait?.kind === "select") return step.focus === "freq" ? play.freq?.barFor(wait.letter) ?? null : tileOf(play, wait.letter);
    if (wait?.kind === "guess") return play.pad.keyFor(wait.letter);
    const targets: Record<string, HTMLElement | null> = {
      message: play.message.root,
      key: play.clues.root,
      crib: play.clues.root,
      hud: play.hud.root,
      wheel: play.wheel.root,
      turn: play.turnButtons[1],
      freq: play.freq?.root ?? null,
      pad: play.pad.root,
      none: null,
    };
    return targets[step.focus];
  }

  /** In a guided step, only the asked-for action goes through. */
  private allowedByCoach(input: PuzzleInput): boolean {
    const wait = this.coach?.current?.wait;
    if (!this.coach) return true;
    if (!wait) return false;
    if (wait.kind === "shift") return input.kind === "turn" && input.step === 1 && this.play.puzzle.shifts[0] < wait.shift;
    if (wait.kind === "select") return input.kind === "select" && input.letter === wait.letter;
    return input.kind === "guess" && input.letter === wait.letter;
  }

  private afterAction(input: PuzzleInput): void {
    const wait = this.coach?.current?.wait;
    if (!this.coach || !wait) return;
    const reached = wait.kind === "shift" ? this.play.puzzle.shifts[0] === wait.shift : input.kind === wait.kind;
    if (reached) this.coach.advance();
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
    const stars = starsFor(this.level.par, puzzle.cost);
    const timeMs = Date.now() - this.startedAt;
    const newBest = this.app.progress.recordWin(this.level, { stars, cost: puzzle.cost, timeMs });
    this.app.sound.win();
    const info = { level: this.level, stars, cost: puzzle.cost, timeMs, bestCost: this.app.progress.bestOf(this.level) ?? puzzle.cost, newBest, isLast: this.index === LEVELS.length - 1 };
    showWin(info, this.app.sound, {
      next: () => this.app.go({ name: "play", index: this.index + 1 }),
      replay: () => this.app.go({ name: "play", index: this.index }),
      levels: () => this.app.go({ name: "levels", chapter: this.level.chapter }),
    });
  }
}

export const gameScreen =
  (index: number): Screen =>
  (app, root) => {
    const level = LEVELS[index];
    const game = new GameController(app, index);
    const top = el("header", { class: "topbar" }, [
      iconButton(ICONS.back, "Kembali ke daftar level (Esc)", () => app.go({ name: "levels", chapter: level.chapter })),
      el("div", { class: "topbar-title" }, [el("small", { text: `Bab ${level.chapter + 1} · ${chapterName(level.chapter)} · ${level.id}` }), el("strong", { text: level.title })]),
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
