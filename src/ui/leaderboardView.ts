import { CHALLENGE_DURATIONS, type ChallengeDuration } from "../core/challenge.ts";
import { DIFFICULTIES, DIFFICULTY_LABEL, type Difficulty } from "../core/difficulty.ts";
import type { ScoreEntry } from "../leaderboard.ts";
import { boardRows } from "./boardModel.ts";
import { compactBoard, emptyBoard, segmented } from "./boardView.ts";

const SECONDS_PER_MINUTE = 60;

/** "1 menit" … "5 menit". */
export function durationLabel(duration: ChallengeDuration): string {
  return `${duration / SECONDS_PER_MINUTE} menit`;
}

/** "1 mnt", for the duration picker on narrow phones. */
export function shortDurationLabel(duration: ChallengeDuration): string {
  return `${duration / SECONDS_PER_MINUTE} mnt`;
}

/** "Sedang · 2 menit", naming one board. */
export function boardLabel(difficulty: Difficulty, duration: ChallengeDuration): string {
  return `${DIFFICULTY_LABEL[difficulty]} · ${durationLabel(duration)}`;
}

/** The compact top 10 for the results sheet; `latestAt` marks the run just played. */
export function leaderboardList(entries: readonly ScoreEntry[], playerName: string, latestAt?: number): HTMLElement {
  if (entries.length === 0) return emptyBoard("papan ini");
  return compactBoard(boardRows(entries, { playerName, latestAt }));
}

export function difficultyChips(selected: Difficulty, pick: (difficulty: Difficulty) => void, role: "radio" | "tab"): HTMLElement {
  return segmented({ label: "Tingkat kesulitan", options: DIFFICULTIES, selected, text: (option) => DIFFICULTY_LABEL[option], pick, role });
}

export function durationChips(selected: ChallengeDuration, pick: (duration: ChallengeDuration) => void, role: "radio" | "tab"): HTMLElement {
  return segmented({ label: "Lama waktu", options: CHALLENGE_DURATIONS, selected, text: durationLabel, shortText: shortDurationLabel, pick, role });
}
