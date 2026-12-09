import type { Level } from "./core/level.ts";
import { CHAPTERS } from "./data/chapters.ts";
import data from "./data/levels.json" with { type: "json" };

export const LEVELS: readonly Level[] = data as unknown as Level[];

export function chapterLevels(chapter: number): { level: Level; index: number }[] {
  return LEVELS.flatMap((level, index) => (level.chapter === chapter ? [{ level, index }] : []));
}

export function chapterName(chapter: number): string {
  return CHAPTERS[chapter]?.name ?? "Tantangan";
}
