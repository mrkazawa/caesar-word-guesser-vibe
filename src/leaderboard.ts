import { CHALLENGE_DURATIONS, type ChallengeDuration } from "./core/challenge.ts";
import { takeLegacyName } from "./legacy.ts";
import { browserStore, readJson, writeJson, type KeyValueStore } from "./storage.ts";

export interface ScoreEntry {
  readonly name: string;
  readonly score: number;
  readonly solved: number;
  /** When it was played (ms since epoch); also the entry's identity. */
  readonly at: number;
}

interface LeaderboardData {
  version: 1;
  playerName: string;
  boards: Partial<Record<ChallengeDuration, ScoreEntry[]>>;
  /** Best score per player name and duration, kept even when off the top 10. */
  personal: Record<string, Partial<Record<ChallengeDuration, number>>>;
}

export const TOP_SCORES = 10;
export const MAX_NAME_LENGTH = 16;
/** Shared with teachers so a classroom can wipe the board between groups. */
export const LEADERBOARD_RESET_PASSWORD = "isbmantap";
export const LEADERBOARD_STORAGE_KEY = "tebak-kata:challenge:v1";
const DEFAULT_NAME = "Pemain";

export function isResetPassword(input: string): boolean {
  return input === LEADERBOARD_RESET_PASSWORD;
}

/** Highest score first; ties go to the earlier run. */
export function rankEntries(entries: readonly ScoreEntry[]): ScoreEntry[] {
  return [...entries].sort((a, b) => b.score - a.score || a.at - b.at);
}

export function cleanName(name: string): string {
  return name.trim().slice(0, MAX_NAME_LENGTH) || DEFAULT_NAME;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isScoreEntry(value: unknown): value is ScoreEntry {
  if (!isRecord(value)) return false;
  return typeof value.name === "string" && Number.isFinite(value.score) && Number.isFinite(value.solved) && Number.isFinite(value.at);
}

/** Keeps only well-formed, scoring entries, so hand-edited data can't break the board. */
function cleanBoards(boards: unknown): LeaderboardData["boards"] {
  if (!isRecord(boards)) return {};
  const clean: LeaderboardData["boards"] = {};
  for (const duration of CHALLENGE_DURATIONS) {
    const entries = boards[duration];
    if (Array.isArray(entries)) clean[duration] = rankEntries(entries.filter(isScoreEntry).filter((entry) => entry.score > 0)).slice(0, TOP_SCORES);
  }
  return clean;
}

function cleanPersonal(personal: unknown): LeaderboardData["personal"] {
  if (!isRecord(personal)) return {};
  return Object.fromEntries(Object.entries(personal).filter((entry): entry is [string, Record<string, number>] => isRecord(entry[1])));
}

function loadData(store: KeyValueStore): LeaderboardData {
  // Always runs, so the old game's personal data is gone after the first visit.
  const legacyName = takeLegacyName(store);
  const fresh: LeaderboardData = { version: 1, playerName: cleanName(legacyName ?? ""), boards: {}, personal: {} };
  if (store.getItem(LEADERBOARD_STORAGE_KEY) === null) return fresh;
  const saved = readJson<unknown>(store, LEADERBOARD_STORAGE_KEY, fresh);
  if (!isRecord(saved)) {
    console.warn("Tebak Kata: leaderboard data malformed, starting fresh");
    return fresh;
  }
  const playerName = typeof saved.playerName === "string" ? cleanName(saved.playerName) : fresh.playerName;
  return { version: 1, playerName, boards: cleanBoards(saved.boards), personal: cleanPersonal(saved.personal) };
}

/** Top-10 challenge scores per duration, kept in this browser only. */
export class Leaderboard {
  private readonly store: KeyValueStore;
  private data: LeaderboardData;

  constructor(store: KeyValueStore = browserStore()) {
    this.store = store;
    this.data = loadData(store);
  }

  get playerName(): string {
    return this.data.playerName;
  }

  setPlayerName(name: string): void {
    this.data.playerName = cleanName(name);
    this.save();
  }

  top(duration: ChallengeDuration): ScoreEntry[] {
    return this.data.boards[duration] ?? [];
  }

  personalBest(name: string, duration: ChallengeDuration): number | undefined {
    return this.data.personal[cleanName(name)]?.[duration];
  }

  /**
   * Adds a finished run; returns its 1-based rank, or null if it missed the
   * top 10. A run that scored nothing is not recorded at all.
   */
  submit(duration: ChallengeDuration, entry: ScoreEntry): number | null {
    if (entry.score <= 0) return null;
    const ranked = rankEntries([...this.top(duration), entry]).slice(0, TOP_SCORES);
    this.data.boards[duration] = ranked;
    const personal = (this.data.personal[entry.name] ??= {});
    personal[duration] = Math.max(personal[duration] ?? 0, entry.score);
    this.save();
    const index = ranked.indexOf(entry);
    return index === -1 ? null : index + 1;
  }

  /** Clears every duration's board (player progress is untouched). Needs the password. */
  reset(password: string): boolean {
    if (!isResetPassword(password)) return false;
    this.data = { ...this.data, boards: {}, personal: {} };
    this.save();
    return true;
  }

  private save(): void {
    writeJson(this.store, LEADERBOARD_STORAGE_KEY, this.data);
  }
}
