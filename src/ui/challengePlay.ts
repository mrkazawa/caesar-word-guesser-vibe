import type { App, Screen } from "../app.ts";
import { buzz } from "../audio.ts";
import { makeChallengeLevel, type ChallengeDuration } from "../core/challenge.ts";
import { DIFFICULTY_LABEL, type Difficulty } from "../core/difficulty.ts";
import { MAX_STARS, starsFor } from "../core/level.ts";
import { seededRng } from "../core/rng.ts";
import { RunTally, SKIP_PENALTY_MS } from "../core/run.ts";
import { ICONS, difficultyBadge, el, formatClock, iconButton, replayClass, starRow } from "./dom.ts";
import { actionButton, playLayout } from "./gameScreen.ts";
import { leaderboardList } from "./leaderboardView.ts";
import { openModal } from "./modal.ts";
import { HINT_KEY, SECOND_KEY, onPuzzleKey } from "./puzzleKeys.ts";
import { PuzzlePlay } from "./puzzlePlay.ts";

const MS_PER_SECOND = 1000;
const COUNTDOWN = ["3", "2", "1", "Mulai!"];
const COUNTDOWN_STEP_MS = 650;
const TICK_MS = 200;
const WARNING_MS = 10_000;
/** Pause on an opened message so the score pop is seen before the next one. */
const NEXT_ROUND_DELAY_MS = 700;
const FLOAT_MS = 1100;
/** How long a lost round shows its answer before the next message. */
const REVEAL_MS = 1600;

function resultMessage(score: number, rank: number | null): string {
  if (score <= 0) return "Skor 0 tidak masuk papan skor.";
  return rank ? `Kamu peringkat #${rank} di papan skor!` : "Belum masuk 10 besar. Coba lagi?";
}

/** A timed run: message after message until the clock hits zero, then the top 10. */
class ChallengeRun {
  private readonly app: App;
  private readonly difficulty: Difficulty;
  private readonly duration: ChallengeDuration;
  private readonly rng = seededRng(Date.now());
  private readonly clock = el("strong", { class: "clock", attrs: { "aria-live": "off" } });
  private readonly scoreValue = el("strong", { class: "score-value", text: "0" });
  private readonly counter = el("small", { class: "puzzle-counter" });
  private readonly stage = el("div", { class: "challenge-stage" });
  private readonly floats = el("div", { class: "float-layer", attrs: { "aria-live": "polite" } });
  private tally: RunTally | null = null;
  private play: PuzzlePlay | null = null;
  private round = 0;
  private ticker = 0;
  private timers: number[] = [];
  private over = false;
  private closeQuitSheet: (() => void) | null = null;

  constructor(app: App, difficulty: Difficulty, duration: ChallengeDuration) {
    this.app = app;
    this.difficulty = difficulty;
    this.duration = duration;
    this.clock.textContent = formatClock(duration * MS_PER_SECOND);
  }

  layout(): HTMLElement {
    const top = el("header", { class: "topbar challenge-bar" }, [
      iconButton(ICONS.back, "Keluar dari tantangan (Esc)", () => this.quit()),
      el("div", { class: "clock-box" }, [this.clock, this.counter]),
      el("div", { class: "score-box" }, [el("small", { text: "Skor" }), this.scoreValue]),
    ]);
    return el("main", { class: "screen game challenge" }, [top, this.stage, this.floats]);
  }

  /** 3, 2, 1, Mulai! — then the clock starts. */
  start(): void {
    const banner = el("div", { class: "countdown", attrs: { "aria-live": "assertive" } });
    document.body.append(banner);
    COUNTDOWN.forEach((text, step) =>
      this.later(() => {
        banner.textContent = text;
        replayClass(banner, "tick");
        this.app.sound.star(Math.min(step, MAX_STARS - 1));
      }, step * COUNTDOWN_STEP_MS),
    );
    this.later(() => {
      banner.remove();
      this.begin();
    }, COUNTDOWN.length * COUNTDOWN_STEP_MS);
  }

  dispose(): void {
    this.timers.forEach((timer) => window.clearTimeout(timer));
    window.clearInterval(this.ticker);
    this.play?.dispose();
    document.querySelector(".countdown")?.remove();
  }

  onKey(event: KeyboardEvent): void {
    if (event.key === "Escape") {
      event.preventDefault();
      this.quit();
      return;
    }
    if (this.over || !this.play) return;
    onPuzzleKey(event, this.play, { hint: () => this.play?.showHint(), skip: () => this.skip(), back: () => this.quit() });
  }

  private begin(): void {
    this.tally = new RunTally(this.duration, Date.now());
    this.ticker = window.setInterval(() => this.tick(), TICK_MS);
    this.nextRound();
  }

  private tick(): void {
    if (!this.tally) return;
    const remaining = this.tally.remainingMs(Date.now());
    const shown = formatClock(remaining);
    // The clock shows whole seconds; rewriting the same text 5 times a second only forces repaints.
    if (this.clock.textContent !== shown) this.clock.textContent = shown;
    this.clock.classList.toggle("warning", remaining <= WARNING_MS);
    if (remaining <= 0) this.end();
  }

  private nextRound(): void {
    if (this.over || !this.tally) return;
    this.play?.dispose();
    const level = makeChallengeLevel(this.rng, this.difficulty, this.tally.solved, this.round);
    const play = new PuzzlePlay(level, { sound: this.app.sound, reduceMotion: this.app.progress.settings.reduceMotion }, {
      onOpened: (opened) => this.scoreRound(starsFor(opened.puzzle.cost)),
      onSolved: () => this.afterUnlock(),
      onFailed: (failed) => this.lostRound(failed),
    });
    this.play = play;
    this.counter.replaceChildren(difficultyBadge(this.difficulty), ` #${this.round + 1} · Tingkat ${this.tally.tier + 1}`);
    const actions = el("div", { class: "actions" }, [actionButton(ICONS.skip, "Lewati", SECOND_KEY, () => this.skip()), actionButton(ICONS.hint, "Petunjuk", HINT_KEY, () => play.showHint())]);
    this.stage.replaceChildren(playLayout(play, actions));
    replayClass(this.stage, "enter");
    window.scrollTo(0, 0);
  }

  /** Scored the moment the message reads, so an unlock wave still playing at time-up can't add points. */
  private scoreRound(stars: number): void {
    if (!this.tally) return;
    const tier = this.tally.tier;
    const points = this.tally.recordSolve(stars, Date.now());
    if (points <= 0) return;
    this.scoreValue.textContent = this.tally.score.toLocaleString("id-ID");
    replayClass(this.scoreValue, "bump");
    this.app.sound.win();
    buzz(20);
    this.floatText(`+${points}`, "gain", starRow(stars, MAX_STARS, "stars small"));
    if (this.tally.tier > tier) this.later(() => this.floatText(`Tingkat ${tier + 2}!`, "miss"), FLOAT_MS);
  }

  /** Out of lives: no points, the answer is shown, then the next message. */
  private lostRound(play: PuzzlePlay): void {
    if (this.over) return;
    play.revealAnswer();
    this.floatText("Nyawa habis · 0", "miss");
    this.round += 1;
    this.later(() => this.nextRound(), REVEAL_MS);
  }

  private afterUnlock(): void {
    this.round += 1;
    this.later(() => this.nextRound(), NEXT_ROUND_DELAY_MS);
  }

  private skip(): void {
    if (this.over || !this.tally || !this.play || this.play.isBusy) return;
    if (!this.tally.skip(Date.now())) return;
    this.floatText(`Dilewati · −${SKIP_PENALTY_MS / MS_PER_SECOND} dtk`, "miss");
    this.app.sound.invalid();
    this.tick();
    this.round += 1;
    this.nextRound();
  }

  private floatText(text: string, kind: "gain" | "miss", extra?: HTMLElement): void {
    const node = el("div", { class: `float ${kind}` }, [text, ...(extra ? [extra] : [])]);
    this.floats.append(node);
    this.later(() => node.remove(), FLOAT_MS);
  }

  private end(): void {
    if (this.over || !this.tally) return;
    this.over = true;
    // Time ran out while "Keluar?" was open: the run is over either way, so only the results remain.
    this.closeQuitSheet?.();
    window.clearInterval(this.ticker);
    this.clock.textContent = formatClock(0);
    this.stage.classList.add("ended");
    this.app.sound.lose();
    const entry = { name: this.app.leaderboard.playerName, score: this.tally.score, solved: this.tally.solved, at: Date.now() };
    const rank = this.app.leaderboard.submit(this.difficulty, this.duration, entry);
    this.showResults(entry.at, rank);
  }

  private showResults(at: number, rank: number | null): void {
    const tally = this.tally as RunTally;
    openModal({
      title: "Waktu habis!",
      className: "challenge-results",
      body: [
        el("p", { class: "final-score", text: tally.score.toLocaleString("id-ID") }),
        el("p", { class: "modal-text", text: `${tally.solved} pesan terbuka · ${tally.skipped} dilewati · ${DIFFICULTY_LABEL[this.difficulty]} · ${formatClock(this.duration * MS_PER_SECOND)}` }),
        el("p", { class: rank ? "badge-new" : "modal-text", text: resultMessage(tally.score, rank) }),
        el("h3", { class: "board-title", html: ICONS.trophy }, ["10 Besar"]),
        leaderboardList(this.app.leaderboard.top(this.difficulty, this.duration), this.app.leaderboard.playerName, at),
      ],
      actions: [
        { label: "Main lagi", kind: "primary", icon: ICONS.bolt, run: () => this.app.go({ name: "challenge-play", difficulty: this.difficulty, duration: this.duration }) },
        { label: "Papan Skor", icon: ICONS.scores, run: () => this.app.go({ name: "scores", difficulty: this.difficulty, duration: this.duration }) },
        { label: "Beranda", icon: ICONS.grid, run: () => this.app.go({ name: "home" }) },
      ],
    });
  }

  private quit(): void {
    if (this.over) {
      this.app.go({ name: "challenge" });
      return;
    }
    this.closeQuitSheet = openModal({
      title: "Keluar dari tantangan?",
      body: [el("p", { class: "modal-text", text: "Run ini hilang dan skornya tidak disimpan." })],
      actions: [
        { label: "Lanjut main", kind: "primary", run: () => undefined },
        { label: "Keluar", kind: "danger", run: () => this.app.go({ name: "challenge" }) },
      ],
      onDismiss: () => undefined,
    });
  }

  private later(run: () => void, ms: number): void {
    this.timers.push(window.setTimeout(run, ms));
  }
}

export const challengePlayScreen =
  (difficulty: Difficulty, duration: ChallengeDuration): Screen =>
  (app, root) => {
    const run = new ChallengeRun(app, difficulty, duration);
    root.append(run.layout());
    const onKey = (event: KeyboardEvent): void => run.onKey(event);
    document.addEventListener("keydown", onKey);
    run.start();
    return () => {
      document.removeEventListener("keydown", onKey);
      run.dispose();
    };
  };
