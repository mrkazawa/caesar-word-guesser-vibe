import { describe, expect, it } from "vitest";
import { POINTS_PER_STAR, POINTS_PER_TIER, TIERS, makeChallengeLevel, pointsFor, tierFor, toolsFor } from "../src/core/challenge.ts";
import { DIFFICULTIES } from "../src/core/difficulty.ts";
import { cluesDetermineKeys } from "../src/core/keys.ts";
import { MAX_STARS, SULIT_LIVES, starsFor } from "../src/core/level.ts";
import { seededRng } from "../src/core/rng.ts";
import { RunTally, SKIP_PENALTY_MS } from "../src/core/run.ts";
import { LEVELS } from "../src/levels.ts";
import { LONG_PHRASES, LONG_WORDS, MAX_WORD_LETTERS, SHORT_PHRASES, SHORT_WORDS } from "../src/data/words.ts";
import { solveByReasoning } from "./helpers.ts";

const SEEDS_PER_TIER = 40;
const SOLVED_PER_TIER = 2;

describe("challenge rounds", () => {
  it("rise a tier every two solved rounds and cap at the last", () => {
    expect(tierFor(0)).toBe(0);
    expect(tierFor(1)).toBe(0);
    expect(tierFor(2)).toBe(1);
    expect(tierFor(999)).toBe(TIERS.length - 1);
  });

  it("score 100 per star plus 50 per tier, nothing for zero stars", () => {
    expect(pointsFor(3, 2)).toBe(3 * POINTS_PER_STAR + 2 * POINTS_PER_TIER);
    expect(pointsFor(1, 0)).toBe(POINTS_PER_STAR);
    expect(pointsFor(0, 3)).toBe(0);
  });

  it("help less as the difficulty rises", () => {
    expect(toolsFor("mudah", 0)).toMatchObject({ showKey: true, aid: "table", lives: 0 });
    expect(toolsFor("sedang", 3)).toMatchObject({ showKey: true, aid: "strip", lives: 0 });
    expect(toolsFor("sulit", 0)).toMatchObject({ showKey: false, aid: "none", frequency: false, lives: SULIT_LIVES });
    expect(toolsFor("sulit", 3).frequency).toBe(true);
  });

  const cases = DIFFICULTIES.flatMap((difficulty) => TIERS.map((_, tier) => [difficulty, tier] as const));
  it.each(cases)("%s tier %i yields fair rounds that reasoning wins with ★★★", (difficulty, tier) => {
    for (let seed = 1; seed <= SEEDS_PER_TIER; seed++) {
      const level = makeChallengeLevel(seededRng(seed * 7919), difficulty, tier * SOLVED_PER_TIER, seed);
      expect(TIERS[tier]).toContain(level.plain);
      expect(level.keys).not.toContain(0);
      expect(level.tools).toEqual(toolsFor(difficulty, tier));
      expect(cluesDetermineKeys(level)).toBe(true);
      const puzzle = solveByReasoning(level);
      expect(puzzle.isSolved).toBe(true);
      expect(starsFor(puzzle.cost)).toBe(MAX_STARS);
    }
  });

  it("gives Sulit word rounds exactly one leaked letter", () => {
    for (let seed = 1; seed <= SEEDS_PER_TIER; seed++) {
      const level = makeChallengeLevel(seededRng(seed), "sulit", 0, 0);
      expect(level.cribs.length).toBe(1);
      expect(level.cribs[0].text.length).toBe(1);
    }
  });

  it("is reproducible from its seed", () => {
    expect(makeChallengeLevel(seededRng(42), "sulit", 5, 0)).toEqual(makeChallengeLevel(seededRng(42), "sulit", 5, 0));
  });
});

describe("run tally", () => {
  it("scores with the tier of the round and climbs every two solves", () => {
    const run = new RunTally(60, 0);
    expect(run.recordSolve(3, 1000)).toBe(300);
    expect(run.recordSolve(2, 2000)).toBe(200);
    expect(run.tier).toBe(1);
    expect(run.recordSolve(1, 3000)).toBe(POINTS_PER_STAR + POINTS_PER_TIER);
    expect(run.score).toBe(650);
    expect(run.solved).toBe(3);
  });

  it("charges five seconds per skip and gives no points", () => {
    const run = new RunTally(60, 0);
    expect(run.skip(0)).toBe(true);
    expect(run.remainingMs(0)).toBe(60_000 - SKIP_PENALTY_MS);
    expect(run.score).toBe(0);
    expect(run.solved).toBe(0);
  });

  it("awards nothing after time is up, even for a round finishing late", () => {
    const run = new RunTally(60, 0);
    expect(run.isOver(60_000)).toBe(true);
    expect(run.recordSolve(3, 60_001)).toBe(0);
    expect(run.skip(60_001)).toBe(false);
    expect(run.recordSolve(0, 10)).toBe(0);
  });
});

describe("challenge words", () => {
  it("never hold a word too long for a phone's row of tiles", () => {
    const longest = (text: string): number => Math.max(...text.split(" ").map((word) => word.length));
    for (const text of [...SHORT_WORDS, ...LONG_WORDS, ...SHORT_PHRASES, ...LONG_PHRASES]) expect(longest(text), text).toBeLessThanOrEqual(MAX_WORD_LETTERS);
    for (const level of LEVELS) expect(longest(level.plain), level.id).toBeLessThanOrEqual(MAX_WORD_LETTERS);
  });
});
