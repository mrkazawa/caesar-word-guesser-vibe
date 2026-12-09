import type { Level } from "./core/level.ts";
import { browserStore, readJson, writeJson, type KeyValueStore } from "./storage.ts";

export interface Settings {
  sound: boolean;
  reduceMotion: boolean;
}

/** Version 2 counts mistakes instead of wheel moves; see `load` for the upgrade. */
const SAVE_VERSION = 2;

interface SaveData {
  version: typeof SAVE_VERSION;
  stars: Record<string, number>;
  /** Fewest mistakes (hints included) per level. */
  best: Record<string, number>;
  bestTimeMs: Record<string, number>;
  /** Levels whose coach bubbles the player has already been through. */
  coachSeen: Record<string, boolean>;
  settings: Settings;
}

export interface WinRecord {
  readonly stars: number;
  readonly cost: number;
  readonly timeMs: number;
}

export const STORAGE_KEY = "tebak-kata:v1";

function defaults(): SaveData {
  const prefersReducedMotion = typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;
  return { version: SAVE_VERSION, stars: {}, best: {}, bestTimeMs: {}, coachSeen: {}, settings: { sound: true, reduceMotion: prefersReducedMotion } };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Only the entries of the expected type survive, so one bad field doesn't crash the game or wipe the rest. */
function cleanMap<T>(value: unknown, keep: (item: unknown) => item is T, field: string): Record<string, T> {
  if (value === undefined) return {};
  const entries = isRecord(value) ? Object.entries(value) : [];
  const kept = entries.filter((entry): entry is [string, T] => keep(entry[1]));
  if (!isRecord(value) || kept.length < entries.length) console.warn(`Tebak Kata: saved "${field}" had bad entries; they were dropped`);
  return Object.fromEntries(kept);
}

const isCount = (item: unknown): item is number => typeof item === "number" && Number.isFinite(item) && item >= 0;
const isFlag = (item: unknown): item is boolean => typeof item === "boolean";

function cleanSettings(value: unknown, fresh: Settings): Settings {
  const saved = cleanMap(value, isFlag, "settings");
  return { sound: saved.sound ?? fresh.sound, reduceMotion: saved.reduceMotion ?? fresh.reduceMotion };
}

function load(store: KeyValueStore): SaveData {
  const fresh = defaults();
  const saved = readJson<unknown>(store, STORAGE_KEY, fresh);
  if (!isRecord(saved)) {
    console.warn("Tebak Kata: saved progress malformed, starting fresh");
    return fresh;
  }
  // Version 1 played by turning a wheel: its stars and times still stand, but
  // its "best" counted moves (not mistakes) and its tutorials taught the wheel.
  const upgraded = saved.version !== SAVE_VERSION;
  return {
    version: SAVE_VERSION,
    stars: cleanMap(saved.stars, isCount, "stars"),
    best: upgraded ? {} : cleanMap(saved.best, isCount, "best"),
    bestTimeMs: cleanMap(saved.bestTimeMs, isCount, "bestTimeMs"),
    coachSeen: upgraded ? {} : cleanMap(saved.coachSeen, isFlag, "coachSeen"),
    settings: cleanSettings(saved.settings, fresh.settings),
  };
}

/** Stars, fewest mistakes and best times, tutorial state and settings, kept in this browser only. */
export class Progress {
  private readonly store: KeyValueStore;
  private readonly levels: readonly Level[];
  private data: SaveData;

  constructor(levels: readonly Level[], store: KeyValueStore = browserStore()) {
    this.levels = levels;
    this.store = store;
    this.data = load(store);
  }

  get settings(): Settings {
    return this.data.settings;
  }

  updateSettings(change: Partial<Settings>): void {
    this.data.settings = { ...this.data.settings, ...change };
    this.save();
  }

  starsOf(level: Level): number {
    return this.data.stars[level.id] ?? 0;
  }

  bestOf(level: Level): number | undefined {
    return this.data.best[level.id];
  }

  bestTimeOf(level: Level): number | undefined {
    return this.data.bestTimeMs[level.id];
  }

  /** Records a win; returns true if it beat a previous best. */
  recordWin(level: Level, win: WinRecord): boolean {
    const previous = this.data.best[level.id];
    const improved = previous === undefined || win.cost < previous;
    this.data.stars[level.id] = Math.max(win.stars, this.starsOf(level));
    if (improved) this.data.best[level.id] = win.cost;
    this.data.bestTimeMs[level.id] = Math.min(win.timeMs, this.data.bestTimeMs[level.id] ?? Infinity);
    this.save();
    return improved && previous !== undefined;
  }

  hasSeenCoach(level: Level): boolean {
    return this.data.coachSeen[level.id] === true;
  }

  markCoachSeen(level: Level): void {
    this.data.coachSeen[level.id] = true;
    this.save();
  }

  /** Replays the tutorial bubbles next time (from Cara Main). */
  forgetCoaches(): void {
    this.data.coachSeen = {};
    this.save();
  }

  get tutorialSeen(): boolean {
    return this.levels.slice(0, 2).every((level) => this.hasSeenCoach(level));
  }

  isUnlocked(index: number): boolean {
    return index === 0 || this.starsOf(this.levels[index - 1]) > 0;
  }

  totalStars(): number {
    return this.levels.reduce((sum, level) => sum + this.starsOf(level), 0);
  }

  /** The first level not yet cleared (or the last one, once all are). */
  nextIndex(): number {
    const index = this.levels.findIndex((level) => this.starsOf(level) === 0);
    return index === -1 ? this.levels.length - 1 : index;
  }

  reset(): void {
    this.data = { ...defaults(), settings: this.data.settings };
    this.save();
  }

  private save(): void {
    writeJson(this.store, STORAGE_KEY, this.data);
  }
}
