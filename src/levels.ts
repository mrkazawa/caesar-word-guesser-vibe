import type { Difficulty } from "./core/difficulty.ts";
import type { Level } from "./core/level.ts";
import { CHAPTERS } from "./data/chapters.ts";
import data from "./data/levels.json" with { type: "json" };

export const LEVELS: readonly Level[] = data as unknown as Level[];

export interface IndexedLevel {
  readonly level: Level;
  readonly index: number;
}

export function chapterLevels(chapter: number): IndexedLevel[] {
  return LEVELS.flatMap((level, index) => (level.chapter === chapter ? [{ level, index }] : []));
}

export function chapterName(chapter: number): string {
  return CHAPTERS[chapter]?.name ?? "Tantangan";
}

/** The chapters (by index) in one difficulty tab, in play order. */
export function difficultyChapters(difficulty: Difficulty): number[] {
  return CHAPTERS.flatMap((chapter, index) => (chapter.difficulty === difficulty ? [index] : []));
}

/** Every campaign level of one difficulty, in play order. */
export function difficultyLevels(difficulty: Difficulty): IndexedLevel[] {
  return difficultyChapters(difficulty).flatMap(chapterLevels);
}

/** A campaign level takes its chapter's difficulty. */
export function levelDifficulty(level: Level): Difficulty {
  const chapter = CHAPTERS[level.chapter];
  if (!chapter) throw new Error(`Level ${level.id} has no chapter`);
  return chapter.difficulty;
}
