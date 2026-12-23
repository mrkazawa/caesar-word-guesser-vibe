import { CHALLENGE_DURATIONS, type ChallengeDuration } from "../core/challenge.ts";
import { DEFAULT_DIFFICULTY, isDifficulty, type Difficulty } from "../core/difficulty.ts";
import { browserStore } from "../storage.ts";

/** The difficulty and duration the Tantangan setup opens on: the last ones played or picked. */
const DEFAULT_DURATION: ChallengeDuration = 120;
const LAST_DURATION_KEY = "tebak-kata:challenge:duration";
const LAST_DIFFICULTY_KEY = "tebak-kata:challenge:difficulty";

export function rememberedDuration(): ChallengeDuration {
  const saved = Number(browserStore().getItem(LAST_DURATION_KEY));
  return CHALLENGE_DURATIONS.find((duration) => duration === saved) ?? DEFAULT_DURATION;
}

export function rememberedDifficulty(): Difficulty {
  const saved = browserStore().getItem(LAST_DIFFICULTY_KEY);
  return isDifficulty(saved) ? saved : DEFAULT_DIFFICULTY;
}

export function rememberChoice(difficulty: Difficulty, duration: ChallengeDuration): void {
  try {
    browserStore().setItem(LAST_DURATION_KEY, String(duration));
    browserStore().setItem(LAST_DIFFICULTY_KEY, difficulty);
  } catch (error) {
    console.warn("Tebak Kata: could not save the challenge choice", error);
  }
}
