import { describe, expect, it } from "vitest";
import { deductions } from "../src/core/build.ts";
import { decrypt, encrypt, wheelsOfLetters } from "../src/core/caesar.ts";
import { bestShiftByFrequency, countLetters, uniqueTopLetter } from "../src/core/frequency.ts";
import { HINT_COST, MAX_STARS, reachableStars, starsFor, type Level } from "../src/core/level.ts";
import { Puzzle } from "../src/core/puzzle.ts";
import { replay, solve } from "../src/core/solver.ts";
import { LEVELS } from "../src/levels.ts";
import { buildLevels } from "../src/data/levelset.ts";
import { playMoves } from "./helpers.ts";

describe("caesar", () => {
  it("shifts letters round the alphabet and keeps spaces", () => {
    expect(encrypt("HALO", [3])).toBe("KDOR");
    expect(encrypt("XYZ A", [3])).toBe("ABC D");
    expect(decrypt("KDOR", [3])).toBe("HALO");
  });

  it("alternates wheels per letter, skipping spaces", () => {
    expect(wheelsOfLetters("AB CD", 2)).toEqual([0, 1, -1, 0, 1]);
    expect(encrypt("AA AA", [1, 2])).toBe("BC BC");
    expect(decrypt(encrypt("HALO TEMAN", [3, 8]), [3, 8])).toBe("HALO TEMAN");
  });
});

describe("frequency", () => {
  it("counts letters, most frequent first", () => {
    expect(countLetters("ABA C")[0]).toEqual({ letter: "A", count: 2 });
    expect(uniqueTopLetter("ABAB")).toBeNull();
  });

  it("finds the key of a long Indonesian message by chi-squared", () => {
    const plain = "KECERDASAN BUATAN BELAJAR DARI DATA DAN JAGA KATA SANDI KAMU";
    expect(bestShiftByFrequency(encrypt(plain, [11]))).toBe(11);
  });
});

describe("solver", () => {
  it("turns the short way round without guessing", () => {
    expect(solve([3], false).length).toBe(3);
    expect(solve([25], false)).toEqual([{ kind: "turn", wheel: 0, step: -1 }]);
    expect(solve([13], false).length).toBe(13);
  });

  it("jumps once per wheel when guessing is allowed, unless a turn is as short", () => {
    expect(solve([17], true).length).toBe(1);
    expect(solve([5, 20], true).length).toBe(2);
    expect(replay(2, solve([5, 20], true))).toEqual([5, 20]);
  });
});

describe("stars", () => {
  it("gives three at par, two near it, one for any opened message", () => {
    expect(starsFor(3, 3)).toBe(MAX_STARS);
    expect(starsFor(3, 5)).toBe(2);
    expect(starsFor(3, 6)).toBe(1);
    expect(reachableStars(1, 0)).toBe(3);
    expect(reachableStars(1, 2)).toBe(2);
  });

  it("charges hints and only reveals letters on wheels still wrong", () => {
    const puzzle = new Puzzle(LEVELS.find((level) => level.id === "2-2") as Level);
    const position = puzzle.hint();
    expect(position).toBeGreaterThan(0);
    expect(puzzle.cost).toBe(HINT_COST);
    expect(puzzle.knownLetters().get(position)).toBe("SERVER"[position]);
  });
});

describe("levels", () => {
  it("are 32 in four chapters of eight, and match the generator", () => {
    expect(LEVELS.length).toBe(32);
    for (let chapter = 0; chapter < 4; chapter++) expect(LEVELS.filter((level) => level.chapter === chapter).length).toBe(8);
    expect(JSON.parse(JSON.stringify(buildLevels()))).toEqual(LEVELS);
  });

  it.each(LEVELS.map((level) => [level.id, level] as const))("%s is winnable at par and can be reasoned out", (_, level) => {
    expect(new Puzzle(level).isSolved).toBe(false);
    expect(deductions(level)).not.toContain(null);
    expect(level.solution.length).toBe(level.par);
    expect(solve(level.keys, level.tools.guess).length).toBe(level.par);
    const puzzle = playMoves(level, level.solution);
    expect(puzzle.isSolved).toBe(true);
    expect(starsFor(level.par, puzzle.cost)).toBe(MAX_STARS);
  });

  it("starts gentle and ends demanding", () => {
    expect(LEVELS[0].par).toBe(1);
    expect(LEVELS.at(-1)?.keys.length).toBe(2);
    expect(LEVELS.filter((level) => level.coach).map((level) => level.id)).toEqual(["1-1", "1-2", "2-1", "3-1", "4-1", "4-4"]);
  });
});
