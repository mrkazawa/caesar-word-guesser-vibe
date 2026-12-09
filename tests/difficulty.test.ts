import { describe, expect, it } from "vitest";
import { hashToRoute, routeToHash } from "../src/app.ts";
import { DIFFICULTIES } from "../src/core/difficulty.ts";
import { SULIT_LIVES } from "../src/core/level.ts";
import { CHAPTERS } from "../src/data/chapters.ts";
import { LEVELS, difficultyChapters, difficultyLevels, levelDifficulty } from "../src/levels.ts";
import { Progress, STORAGE_KEY } from "../src/progress.ts";
import { memoryStore } from "../src/storage.ts";

const MIN_PER_DIFFICULTY = 8;
const ids = (difficulty: (typeof DIFFICULTIES)[number]): string[] => difficultyLevels(difficulty).map(({ level }) => level.id);
const lettersOf = (difficulty: (typeof DIFFICULTIES)[number]): number[] => difficultyLevels(difficulty).map(({ level }) => level.plain.replaceAll(" ", "").length);
const mean = (values: number[]): number => values.reduce((sum, value) => sum + value, 0) / values.length;

describe("level difficulties", () => {
  it("group the 32 levels Mudah 8, Sedang 16, Sulit 8, in play order, none cut", () => {
    expect(DIFFICULTIES.map((d) => difficultyLevels(d).length)).toEqual([8, 16, 8]);
    for (const d of DIFFICULTIES) expect(difficultyLevels(d).length).toBeGreaterThanOrEqual(MIN_PER_DIFFICULTY);
    expect(DIFFICULTIES.flatMap(ids)).toEqual(LEVELS.map((level) => level.id));
  });

  it("keep each chapter whole inside one difficulty, the tutorial in Mudah", () => {
    expect(DIFFICULTIES.map(difficultyChapters)).toEqual([[0], [1, 2], [3]]);
    expect(levelDifficulty(LEVELS[0])).toBe("mudah");
    expect(LEVELS[0].coach?.length).toBeGreaterThan(0);
    for (const level of LEVELS) expect(CHAPTERS[level.chapter].difficulty).toBe(levelDifficulty(level));
  });

  it("get harder in a way you feel: less help, lives, longer messages", () => {
    const mudah = difficultyLevels("mudah").map(({ level }) => level.tools);
    const sedang = difficultyLevels("sedang").map(({ level }) => level.tools);
    const sulit = difficultyLevels("sulit").map(({ level }) => level.tools);
    expect(mudah.every((tools) => tools.showKey && tools.aid === "table" && tools.lives === 0)).toBe(true);
    expect(sedang.every((tools) => tools.aid === "strip" && tools.lives === 0)).toBe(true);
    expect(sedang.some((tools) => !tools.showKey)).toBe(true);
    expect(sulit.every((tools) => !tools.showKey && tools.aid === "none" && tools.lives === SULIT_LIVES)).toBe(true);
    expect(mean(lettersOf("mudah"))).toBeLessThan(mean(lettersOf("sedang")));
    expect(mean(lettersOf("sedang"))).toBeLessThan(mean(lettersOf("sulit")));
    expect(difficultyLevels("sulit").some(({ level }) => level.keys.length > 1)).toBe(true);
  });
});

describe("level select route", () => {
  it("names the difficulty tab, and maps an old chapter bookmark to its tab", () => {
    expect(routeToHash({ name: "levels", difficulty: "sulit" })).toBe("#/level/sulit");
    expect(hashToRoute("#/level/sedang", LEVELS.length)).toEqual({ name: "levels", difficulty: "sedang" });
    expect(hashToRoute("#/level/1", LEVELS.length)).toEqual({ name: "levels", difficulty: "mudah" });
    expect(hashToRoute("#/level/3", LEVELS.length)).toEqual({ name: "levels", difficulty: "sedang" });
    expect(hashToRoute("#/level/4", LEVELS.length)).toEqual({ name: "levels", difficulty: "sulit" });
    expect(hashToRoute("#/level/9", LEVELS.length)).toEqual({ name: "levels", difficulty: undefined });
  });
});

describe("progress saved before the difficulty tabs", () => {
  // The exact shape version 2 (chapter tabs) wrote; level ids are unchanged since then.
  const v2 = {
    version: 2,
    stars: { "1-1": 3, "1-2": 3, "1-3": 2, "1-4": 3, "1-5": 3, "1-6": 1, "1-7": 3, "1-8": 3, "2-1": 2, "2-2": 3 },
    best: { "1-1": 0, "2-2": 0 },
    bestTimeMs: { "1-1": 4000, "2-2": 9000 },
    coachSeen: { "1-1": true },
    settings: { sound: false, reduceMotion: true },
  };

  function load(): { progress: Progress; store: ReturnType<typeof memoryStore> } {
    const store = memoryStore();
    store.setItem(STORAGE_KEY, JSON.stringify(v2));
    return { progress: new Progress(LEVELS, store), store };
  }

  it("keeps every star, best and time, and totals them per difficulty", () => {
    const { progress } = load();
    const starsIn = (d: (typeof DIFFICULTIES)[number]): number => difficultyLevels(d).reduce((sum, { level }) => sum + progress.starsOf(level), 0);
    expect(starsIn("mudah")).toBe(21);
    expect(starsIn("sedang")).toBe(5);
    expect(starsIn("sulit")).toBe(0);
    expect(progress.bestOf(LEVELS[9])).toBe(0);
    expect(progress.bestTimeOf(LEVELS[9])).toBe(9000);
    expect(progress.hasSeenCoach(LEVELS[0])).toBe(true);
    expect(progress.settings.reduceMotion).toBe(true);
  });

  it("continues where the player was, with the same unlocks", () => {
    const { progress } = load();
    expect(LEVELS[progress.nextIndex()].id).toBe("2-3");
    expect(progress.isUnlocked(10)).toBe(true);
    expect(progress.isUnlocked(11)).toBe(false);
    expect(progress.isUnlocked(difficultyLevels("sulit")[0].index)).toBe(false);
  });

  it("saves a new win next to the old records without dropping any", () => {
    const { progress, store } = load();
    progress.recordWin(LEVELS[10], { stars: 3, cost: 0, timeMs: 7000 });
    const again = new Progress(LEVELS, store);
    expect(again.totalStars()).toBe(26 + 3);
    expect(again.starsOf(LEVELS[2])).toBe(2);
  });
});
