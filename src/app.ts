import type { Sound } from "./audio.ts";
import { CHALLENGE_DURATIONS, type ChallengeDuration } from "./core/challenge.ts";
import { DEFAULT_DIFFICULTY, DIFFICULTIES, isDifficulty, type Difficulty } from "./core/difficulty.ts";
import { CHAPTERS } from "./data/chapters.ts";
import type { Leaderboard } from "./leaderboard.ts";
import type { Progress } from "./progress.ts";

export type Route =
  | { readonly name: "home" }
  | { readonly name: "levels"; readonly difficulty?: Difficulty }
  | { readonly name: "play"; readonly index: number }
  | { readonly name: "howto" }
  | { readonly name: "challenge" }
  | { readonly name: "challenge-play"; readonly difficulty: Difficulty; readonly duration: ChallengeDuration }
  | { readonly name: "scores"; readonly difficulty?: Difficulty; readonly duration?: ChallengeDuration };

/** What every screen gets: saved progress, sound, scores and navigation. */
export interface App {
  readonly progress: Progress;
  readonly sound: Sound;
  readonly leaderboard: Leaderboard;
  go(route: Route): void;
  openSettings(): void;
}

/** Draws a screen into `root`; returns a cleanup for when it is left. */
export type Screen = (app: App, root: HTMLElement) => () => void;

export function routeToHash(route: Route): string {
  switch (route.name) {
    case "home":
      return "#/";
    case "levels":
      return `#/level/${route.difficulty ?? DIFFICULTIES[0]}`;
    case "play":
      return `#/main/${route.index + 1}`;
    case "howto":
      return "#/cara-main";
    case "challenge":
      return "#/tantangan";
    case "challenge-play":
      return `#/tantangan/${route.difficulty}/${route.duration}`;
    case "scores":
      return `#/papan-skor/${route.difficulty ?? DEFAULT_DIFFICULTY}/${route.duration ?? CHALLENGE_DURATIONS[0]}`;
  }
}

const CHAPTER_DIFFICULTY: readonly Difficulty[] = CHAPTERS.map((chapter) => chapter.difficulty);

function findDuration(seconds: number): ChallengeDuration | undefined {
  return CHALLENGE_DURATIONS.find((candidate) => candidate === seconds);
}

function challengeRoute(name: string, difficultyArg: string | undefined, durationArg: string | undefined): Route {
  const difficulty = isDifficulty(difficultyArg) ? difficultyArg : undefined;
  const duration = findDuration(Number(durationArg));
  if (name === "papan-skor") return { name: "scores", difficulty, duration };
  return difficulty && duration ? { name: "challenge-play", difficulty, duration } : { name: "challenge" };
}

/** "#/level/sedang", or a bookmark from the chapter-tab version ("#/level/2") mapped to its chapter's difficulty. */
function levelTab(arg: string | undefined): Difficulty | undefined {
  if (isDifficulty(arg)) return arg;
  return CHAPTER_DIFFICULTY[Number(arg) - 1];
}

export function hashToRoute(hash: string, levelCount: number): Route {
  const [, name, arg, extra] = hash.replace(/^#/, "").split("/");
  const number = Number(arg);
  if (name === "level") return { name: "levels", difficulty: levelTab(arg) };
  if (name === "main" && Number.isInteger(number) && number >= 1 && number <= levelCount) return { name: "play", index: number - 1 };
  if (name === "cara-main") return { name: "howto" };
  if (name === "papan-skor" || name === "tantangan") return challengeRoute(name, arg, extra);
  return { name: "home" };
}
