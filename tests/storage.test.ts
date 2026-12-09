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
    for (let i = 0; i < TOP_SCORES; i++) board.submit("sedang", 60, entry("p", 100 * (i + 1), i));
    expect(board.submit("sedang", 60, entry("low", 50, 99))).toBeNull();
    expect(board.submit("sedang", 60, entry("high", 2000, 100))).toBe(1);
    expect(board.top("sedang", 60).length).toBe(TOP_SCORES);
    expect(board.top("sedang", 120)).toEqual([]);
    expect(board.personalBest("low", "sedang", 60)).toBe(50);
  });

  it("does not record a run that scored nothing", () => {
    const board = new Leaderboard(memoryStore());
    expect(board.submit("sedang", 60, entry("nol", 0, 1))).toBeNull();
    expect(board.top("sedang", 60)).toEqual([]);
    expect(board.personalBest("nol", "sedang", 60)).toBeUndefined();
  });

  it("resets only with the right password, and clears every duration", () => {
    const store = memoryStore();
    const board = new Leaderboard(store);
    board.submit("sedang", 60, entry("a", 100, 1));
    board.submit("sedang", 300, entry("a", 200, 2));
    expect(isResetPassword("salah")).toBe(false);
    expect(board.reset("salah")).toBe(false);
    expect(board.top("sedang", 60).length).toBe(1);
    expect(board.reset(LEADERBOARD_RESET_PASSWORD)).toBe(true);
    expect(board.top("sedang", 60)).toEqual([]);
    expect(new Leaderboard(store).top("sedang", 300)).toEqual([]);
  });

  it("trims names, caps them at 16 and calls a blank one Pemain", () => {
    expect(cleanName("  ")).toBe("Pemain");
    expect(cleanName("  Budi  ")).toBe("Budi");
    expect(cleanName("x".repeat(30)).length).toBe(16);
  });
});

describe("leaderboard per difficulty", () => {
  it("keeps each difficulty's board and personal best apart; the reset clears them all", () => {
    const board = new Leaderboard(memoryStore());
    board.submit("mudah", 60, entry("a", 900, 1));
    board.submit("sulit", 60, entry("a", 300, 2));
    expect(board.top("mudah", 60).map((e) => e.score)).toEqual([900]);
    expect(board.top("sulit", 60).map((e) => e.score)).toEqual([300]);
    expect(board.top("sedang", 60)).toEqual([]);
    expect(board.personalBest("a", "sulit", 60)).toBe(300);
    expect(board.personalBest("a", "sedang", 60)).toBeUndefined();
    board.reset(LEADERBOARD_RESET_PASSWORD);
    expect(board.top("mudah", 60)).toEqual([]);
    expect(board.personalBest("a", "mudah", 60)).toBeUndefined();
  });

  it("moves version 1 boards (one per duration) into Sedang", () => {
    const v1 = { version: 1, playerName: "Budi", boards: { 60: [entry("Budi", 300, 1)], 120: [entry("Cici", 500, 2)] }, personal: { Budi: { 60: 300 } } };
    const store = storeWith({ [LEADERBOARD_STORAGE_KEY]: JSON.stringify(v1) });
    const board = new Leaderboard(store);
    expect(board.top("sedang", 60).map((e) => e.name)).toEqual(["Budi"]);
    expect(board.top("sedang", 120).map((e) => e.name)).toEqual(["Cici"]);
    expect(board.top("mudah", 60)).toEqual([]);
    expect(board.personalBest("Budi", "sedang", 60)).toBe(300);
    board.submit("sulit", 60, entry("Budi", 100, 3));
    const reloaded = new Leaderboard(store);
    expect(reloaded.top("sedang", 120).length).toBe(1);
    expect(reloaded.top("sulit", 60).length).toBe(1);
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
    expect(board.top("sedang", 60)).toEqual([]);
  });

  it("deletes it even when a new board already exists, without touching the board", () => {
    const store = storeWith({ ...legacy, [LEADERBOARD_STORAGE_KEY]: JSON.stringify({ playerName: "Budi", version: 2, boards: { sedang: { 60: [entry("Budi", 300, 1)] } } }) });
    const board = new Leaderboard(store);
    expect(board.playerName).toBe("Budi");
    expect(board.top("sedang", 60).length).toBe(1);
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

  it("upgrades version 1 progress: stars and times stay, move counts and old tutorials go", () => {
    const v1 = { version: 1, stars: { "1-1": 3, "2-4": 2 }, best: { "1-1": 7 }, bestTimeMs: { "1-1": 4000 }, coachSeen: { "1-1": true }, settings: { sound: false, reduceMotion: false } };
    const store = storeWith({ [STORAGE_KEY]: JSON.stringify(v1) });
    const progress = new Progress(LEVELS, store);
    expect(progress.starsOf(LEVELS[0])).toBe(3);
    expect(progress.totalStars()).toBe(5);
    expect(progress.bestOf(LEVELS[0])).toBeUndefined();
    expect(progress.bestTimeOf(LEVELS[0])).toBe(4000);
    expect(progress.hasSeenCoach(LEVELS[0])).toBe(false);
    expect(progress.settings.sound).toBe(false);
    progress.markCoachSeen(LEVELS[0]);
    expect(new Progress(LEVELS, store).hasSeenCoach(LEVELS[0])).toBe(true);
  });

  it("keeps the good parts of corrupt progress and drops the rest, with a warning", () => {
    const warn = vi.spyOn(console, "warn").mockImplementation(() => undefined);
    const raw = JSON.stringify({ version: 2, stars: { "1-1": 3, "1-2": "x" }, best: null, coachSeen: [1], settings: { sound: "yes", reduceMotion: true } });
    const progress = new Progress(LEVELS, storeWith({ [STORAGE_KEY]: raw }));
    expect(progress.starsOf(LEVELS[0])).toBe(3);
    expect(progress.starsOf(LEVELS[1])).toBe(0);
    expect(progress.settings).toEqual({ sound: true, reduceMotion: true });
    expect(warn).toHaveBeenCalled();
  });

  it("starts fresh on unreadable data", () => {
    vi.spyOn(console, "warn").mockImplementation(() => undefined);
    expect(new Progress(LEVELS, storeWith({ [STORAGE_KEY]: "[[[" })).totalStars()).toBe(0);
    expect(new Leaderboard(storeWith({ [LEADERBOARD_STORAGE_KEY]: "{oops" })).top("sedang", 60)).toEqual([]);
  });

  it("resetting progress keeps the settings and never touches the leaderboard", () => {
    const store = memoryStore();
    const board = new Leaderboard(store);
    board.submit("sedang", 60, entry("a", 100, 1));
    const progress = new Progress(LEVELS, store);
    progress.updateSettings({ sound: false });
    progress.recordWin(LEVELS[0], { stars: 3, cost: 1, timeMs: 1000 });
    progress.reset();
    expect(progress.totalStars()).toBe(0);
    expect(progress.settings.sound).toBe(false);
    expect(new Leaderboard(store).top("sedang", 60).length).toBe(1);
  });
});
