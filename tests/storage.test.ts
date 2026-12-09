import { describe, expect, it, vi } from "vitest";
import { LEADERBOARD_RESET_PASSWORD, LEADERBOARD_STORAGE_KEY, Leaderboard, TOP_SCORES, cleanName, isResetPassword, rankEntries } from "../src/leaderboard.ts";
import { LEVELS } from "../src/levels.ts";
import { Progress, STORAGE_KEY } from "../src/progress.ts";
import { memoryStore, type KeyValueStore } from "../src/storage.ts";

const entry = (name: string, score: number, at: number) => ({ name, score, solved: score / 100, at });

function storeWith(values: Record<string, string>): KeyValueStore {
  const store = memoryStore();
  for (const [key, value] of Object.entries(values)) store.setItem(key, value);
  return store;
}

describe("leaderboard", () => {
  it("ranks by score, ties to the earlier run", () => {
    const ranked = rankEntries([entry("b", 300, 2), entry("a", 300, 1), entry("c", 500, 3)]);
    expect(ranked.map((e) => e.name)).toEqual(["c", "a", "b"]);
  });

  it("keeps the top 10 per duration and reports rank", () => {
    const board = new Leaderboard(memoryStore());
    for (let i = 0; i < TOP_SCORES; i++) board.submit(60, entry("p", 100 * (i + 1), i));
    expect(board.submit(60, entry("low", 50, 99))).toBeNull();
    expect(board.submit(60, entry("high", 2000, 100))).toBe(1);
    expect(board.top(60).length).toBe(TOP_SCORES);
    expect(board.top(120)).toEqual([]);
    expect(board.personalBest("low", 60)).toBe(50);
  });

  it("does not record a run that scored nothing", () => {
    const board = new Leaderboard(memoryStore());
    expect(board.submit(60, entry("nol", 0, 1))).toBeNull();
    expect(board.top(60)).toEqual([]);
    expect(board.personalBest("nol", 60)).toBeUndefined();
  });

  it("resets only with the right password, and clears every duration", () => {
    const store = memoryStore();
    const board = new Leaderboard(store);
    board.submit(60, entry("a", 100, 1));
    board.submit(300, entry("a", 200, 2));
    expect(isResetPassword("salah")).toBe(false);
    expect(board.reset("salah")).toBe(false);
    expect(board.top(60).length).toBe(1);
    expect(board.reset(LEADERBOARD_RESET_PASSWORD)).toBe(true);
    expect(board.top(60)).toEqual([]);
    expect(new Leaderboard(store).top(300)).toEqual([]);
  });

  it("trims names, caps them at 16 and calls a blank one Pemain", () => {
    expect(cleanName("  ")).toBe("Pemain");
    expect(cleanName("  Budi  ")).toBe("Budi");
    expect(cleanName("x".repeat(30)).length).toBe(16);
  });
});

describe("old Tebak Kata data", () => {
  const legacy = {
    leaderboard: JSON.stringify([{ username: "Ani", school: "SMA 1", phone: "08123", time: 9000 }]),
    lastPhone: "08123",
    lastSchool: "SMA 1",
    lastUsername: "Ani",
  };

  it("deletes the old personal data and keeps only the remembered name", () => {
    const store = storeWith(legacy);
    const board = new Leaderboard(store);
    expect(board.playerName).toBe("Ani");
    for (const key of Object.keys(legacy)) expect(store.getItem(key)).toBeNull();
    expect(board.top(60)).toEqual([]);
  });

  it("deletes it even when a new board already exists, without touching the board", () => {
    const store = storeWith({ ...legacy, [LEADERBOARD_STORAGE_KEY]: JSON.stringify({ playerName: "Budi", boards: { 60: [entry("Budi", 300, 1)] } }) });
    const board = new Leaderboard(store);
    expect(board.playerName).toBe("Budi");
    expect(board.top(60).length).toBe(1);
    expect(store.getItem("leaderboard")).toBeNull();
    expect(store.getItem("lastPhone")).toBeNull();
  });
});

describe("progress", () => {
  it("unlocks levels one at a time and keeps the best moves and time", () => {
    const progress = new Progress(LEVELS, memoryStore());
    expect(progress.isUnlocked(0)).toBe(true);
    expect(progress.isUnlocked(1)).toBe(false);
    progress.recordWin(LEVELS[0], { stars: 3, cost: 1, timeMs: 5000 });
    progress.recordWin(LEVELS[0], { stars: 2, cost: 3, timeMs: 3000 });
    expect(progress.isUnlocked(1)).toBe(true);
    expect(progress.starsOf(LEVELS[0])).toBe(3);
    expect(progress.bestOf(LEVELS[0])).toBe(1);
    expect(progress.bestTimeOf(LEVELS[0])).toBe(3000);
    expect(progress.nextIndex()).toBe(1);
  });

  it("keeps the good parts of corrupt progress and drops the rest, with a warning", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const raw = JSON.stringify({ stars: { "1-1": 3, "1-2": "x" }, best: null, coachSeen: [1], settings: { sound: "yes", reduceMotion: true } });
    const progress = new Progress(LEVELS, storeWith({ [STORAGE_KEY]: raw }));
    expect(progress.starsOf(LEVELS[0])).toBe(3);
    expect(progress.starsOf(LEVELS[1])).toBe(0);
    expect(progress.settings).toEqual({ sound: true, reduceMotion: true });
    expect(warn).toHaveBeenCalled();
  });

  it("starts fresh on unreadable data", () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    expect(new Progress(LEVELS, storeWith({ [STORAGE_KEY]: "[[[" })).totalStars()).toBe(0);
    expect(new Leaderboard(storeWith({ [LEADERBOARD_STORAGE_KEY]: "{oops" })).top(60)).toEqual([]);
  });

  it("resetting progress keeps the settings and never touches the leaderboard", () => {
    const store = memoryStore();
    const board = new Leaderboard(store);
    board.submit(60, entry("a", 100, 1));
    const progress = new Progress(LEVELS, store);
    progress.updateSettings({ sound: false });
    progress.recordWin(LEVELS[0], { stars: 3, cost: 1, timeMs: 1000 });
    progress.reset();
    expect(progress.totalStars()).toBe(0);
    expect(progress.settings.sound).toBe(false);
    expect(new Leaderboard(store).top(60).length).toBe(1);
  });
});
