import { pointsFor, tierFor } from "./challenge.ts";

const MS_PER_SECOND = 1000;
/** Skipping is a way out, not a free reroll. */
export const SKIP_PENALTY_MS = 5_000;

/**
 * The scorekeeping of one timed run, apart from the screen: the clock, the
 * score, solved rounds and the tier. Everything takes `now`, so tests can
 * drive the clock.
 */
export class RunTally {
  private endsAtMs: number;
  private points = 0;
  private solvedCount = 0;
  private skippedCount = 0;

  constructor(durationSeconds: number, startMs: number) {
    this.endsAtMs = startMs + durationSeconds * MS_PER_SECOND;
  }

  get score(): number {
    return this.points;
  }

  get solved(): number {
    return this.solvedCount;
  }

  get skipped(): number {
    return this.skippedCount;
  }

  /** The tier of the round being played now. */
  get tier(): number {
    return tierFor(this.solvedCount);
  }

  remainingMs(now: number): number {
    return Math.max(0, this.endsAtMs - now);
  }

  isOver(now: number): boolean {
    return now >= this.endsAtMs;
  }

  /** Scores a solved round; nothing once the clock has run out, so a late animation can't add points. */
  recordSolve(stars: number, now: number): number {
    if (this.isOver(now) || stars <= 0) return 0;
    const points = pointsFor(stars, this.tier);
    this.points += points;
    this.solvedCount++;
    return points;
  }

  /** Skips the round: no points, and SKIP_PENALTY_MS off the clock. */
  skip(now: number): boolean {
    if (this.isOver(now)) return false;
    this.endsAtMs -= SKIP_PENALTY_MS;
    this.skippedCount++;
    return true;
  }
}
