import { TOP_SCORES, cleanName, type ScoreEntry } from "../leaderboard.ts";

/**
 * What the Papan Skor shows, worked out without the DOM so it can be tested.
 * Per game: SOLVED_UNIT names what a round is ("pesan").
 */
export const SOLVED_UNIT = "pesan";

/** Ranks 1–3 get a medal; the podium holds exactly these on wide screens. */
export const PODIUM_SIZE = 3;
export type Medal = "gold" | "silver" | "bronze";
const MEDALS: readonly Medal[] = ["gold", "silver", "bronze"];

const DAY_MS = 24 * 60 * 60 * 1000;

export interface BoardRow {
  readonly rank: number;
  /** Undefined for an empty slot, shown so the board keeps its shape. */
  readonly entry?: ScoreEntry;
  readonly medal?: Medal;
  /** Played under the name now on this device: tagged "Kamu". */
  readonly isPlayer: boolean;
  /** The run that just ended (results sheet). */
  readonly isLatest: boolean;
}

export interface BoardRowOptions {
  readonly playerName: string;
  readonly latestAt?: number;
  /** Pad the board to this many rows with empty slots; 0 shows only real entries. */
  readonly slots?: number;
}

/** The rows of one board, ranked as stored, with medals, the player's rows and empty slots marked. */
export function boardRows(entries: readonly ScoreEntry[], options: BoardRowOptions): BoardRow[] {
  const player = cleanName(options.playerName);
  const count = Math.min(TOP_SCORES, Math.max(entries.length, options.slots ?? 0));
  return Array.from({ length: count }, (_, i) => {
    const entry = entries.at(i);
    return {
      rank: i + 1,
      entry,
      medal: MEDALS.at(i),
      isPlayer: entry?.name === player,
      isLatest: entry !== undefined && entry.at === options.latestAt,
    };
  });
}

export function formatScore(score: number): string {
  return score.toLocaleString("id-ID");
}

function startOfDay(ms: number): number {
  const day = new Date(ms);
  day.setHours(0, 0, 0, 0);
  return day.getTime();
}

/** "Hari ini", "Kemarin", "3 Des", or "3 Des 2025" for an older year. */
export function formatBoardDate(at: number, now: number = Date.now()): string {
  const daysAgo = Math.round((startOfDay(now) - startOfDay(at)) / DAY_MS);
  if (daysAgo === 0) return "Hari ini";
  if (daysAgo === 1) return "Kemarin";
  const sameYear = new Date(at).getFullYear() === new Date(now).getFullYear();
  return new Date(at).toLocaleDateString("id-ID", { day: "numeric", month: "short", ...(sameYear ? {} : { year: "numeric" }) });
}
