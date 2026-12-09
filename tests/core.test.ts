import { describe, expect, it } from "vitest";
import { makeLevel } from "../src/core/build.ts";
import { decrypt, encrypt, shiftBetween, wheelsOfLetters } from "../src/core/caesar.ts";
import { countLetters, uniqueTopLetter } from "../src/core/frequency.ts";
import { cluesDetermineKeys, keyCandidates, keyLabel } from "../src/core/keys.ts";
import { MAX_STARS, MISTAKE_BUDGET, SULIT_LIVES, starsFor, type Tools } from "../src/core/level.ts";
import { Puzzle } from "../src/core/puzzle.ts";
import { CHAPTERS } from "../src/data/chapters.ts";
import { buildLevels } from "../src/data/levelset.ts";
import { LEVELS } from "../src/levels.ts";
import { solveByReasoning } from "./helpers.ts";

const SULIT: Tools = { showKey: false, aid: "none", frequency: true, lives: SULIT_LIVES };
const MUDAH: Tools = { showKey: true, aid: "table", frequency: false, lives: 0 };

function level(plain: string, keys: number[], tools: Tools, cribs: { at: number; text: string }[] = []) {
  return makeLevel({ id: "t", chapter: 0, number: 1, title: "t", plain, keys, tools, cribs });
}

describe("caesar", () => {
  it("shifts letters, leaves spaces, and undoes itself", () => {
    expect(encrypt("HALO DUNIA", [3])).toBe("KDOR GXQLD");
    expect(decrypt(encrypt("HALO DUNIA", [3, 8]), [3, 8])).toBe("HALO DUNIA");
    expect(shiftBetween("A", "D")).toBe(3);
    expect(wheelsOfLetters("AB C", 2)).toEqual([0, 1, -1, 0]);
  });

  it("counts letters, tallest first, and names a unique leader", () => {
    expect(countLetters("ABA")[0]).toEqual({ letter: "A", count: 2 });
    expect(uniqueTopLetter("ABAB")).toBeNull();
  });

  it("labels keys the short way round", () => {
    expect(keyLabel(3)).toBe("+3");
    expect(keyLabel(25)).toBe("−1");
    expect(keyLabel(13)).toBe("+13");
  });
});

describe("stars", () => {
  it("give three for no mistakes, two within the budget, one otherwise, none for a lost round", () => {
    expect(starsFor(0)).toBe(MAX_STARS);
    expect(starsFor(1)).toBe(2);
    expect(starsFor(MISTAKE_BUDGET)).toBe(2);
    expect(starsFor(MISTAKE_BUDGET + 1)).toBe(1);
    expect(starsFor(0, true)).toBe(0);
  });
});

describe("puzzle (cryptogram rules)", () => {
  const data = level("DATA", [1], MUDAH);

  it("starts empty: nothing is decoded for the player", () => {
    const puzzle = new Puzzle(data);
    expect([0, 1, 2, 3].map((i) => puzzle.shownAt(i))).toEqual([null, null, null, null]);
    expect(puzzle.isSolved).toBe(false);
  });

  it("fills every slot with the same cipher letter on a right letter", () => {
    const puzzle = new Puzzle(data);
    expect(puzzle.guess(1, "A")).toBe("right");
    expect(puzzle.shownAt(1)).toBe("A");
    expect(puzzle.shownAt(3)).toBe("A");
    expect(puzzle.cost).toBe(0);
  });

  it("counts a wrong letter once, fills nothing, and ignores filled slots", () => {
    const puzzle = new Puzzle(data);
    expect(puzzle.guess(0, "X")).toBe("wrong");
    expect(puzzle.guess(0, "X")).toBe("repeat");
    expect(puzzle.mistakes).toBe(1);
    expect(puzzle.shownAt(0)).toBeNull();
    expect([...puzzle.triedAt(0)]).toEqual(["X"]);
    puzzle.guess(1, "A");
    expect(puzzle.guess(3, "Q")).toBe("ignored");
    expect(puzzle.mistakes).toBe(1);
  });

  it("charges a hint like a mistake and fills the asked slot", () => {
    const puzzle = new Puzzle(data);
    expect(puzzle.hint(2)).toBe(2);
    expect(puzzle.shownAt(2)).toBe("T");
    expect(puzzle.originOf(2)).toBe("hint");
    expect(puzzle.cost).toBe(1);
  });

});

describe("puzzle (lives, cribs, moving)", () => {
  const data = level("DATA", [1], MUDAH);

  it("ends a round with lives after that many mistakes", () => {
    const puzzle = new Puzzle(data, SULIT_LIVES);
    for (const letter of ["X", "Y", "Z"]) puzzle.guess(0, letter);
    expect(puzzle.isFailed).toBe(true);
    expect(puzzle.livesLeft).toBe(0);
    expect(puzzle.guess(0, "D")).toBe("ignored");
  });

  it("fills the leaked letters at the start, and again after a reset", () => {
    const halo = level("HALO DUNIA", [5], SULIT, [{ at: 0, text: "H" }]);
    const puzzle = new Puzzle(halo, SULIT_LIVES);
    expect(puzzle.shownAt(0)).toBe("H");
    expect(puzzle.originOf(0)).toBe("given");
    puzzle.guess(1, "Q");
    puzzle.reset();
    expect(puzzle.mistakes).toBe(0);
    expect(puzzle.shownAt(0)).toBe("H");
  });

  it("moves to the next empty slot, wrapping round and skipping spaces", () => {
    const puzzle = new Puzzle(level("AB CD", [2], MUDAH));
    expect(puzzle.nextEmpty(1)).toBe(3);
    expect(puzzle.nextEmpty(4)).toBe(0);
    expect(puzzle.nextEmpty(0, -1)).toBe(4);
  });
});

describe("fair clues", () => {
  it("pin a hidden key with one leaked letter", () => {
    const hidden = level("SANDI", [4], { ...SULIT, frequency: false }, [{ at: 4, text: "I" }]);
    expect(keyCandidates(hidden, 0)).toEqual([4]);
  });

  it("refuse a level whose key can't be worked out", () => {
    expect(() => level("SANDI", [4], { ...SULIT, frequency: false })).toThrow(/pin down/);
    // KODE has no letter that stands out, so the chart alone proves nothing.
    expect(() => level("KODE", [4], SULIT)).toThrow(/pin down/);
  });

  it("refuse clues that already give the whole message away", () => {
    expect(() => level("AAA", [4], SULIT, [{ at: 0, text: "A" }])).toThrow(/whole message/);
  });
});

describe("campaign", () => {
  it("has 32 levels in 4 chapters of 8, ids unchanged, and the committed JSON is current", () => {
    expect(LEVELS.length).toBe(32);
    expect(CHAPTERS.map((chapter) => chapter.levels.length)).toEqual([8, 8, 8, 8]);
    expect(LEVELS.map((l) => l.id)).toEqual(CHAPTERS.flatMap((_, c) => Array.from({ length: 8 }, (__, i) => `${c + 1}-${i + 1}`)));
    expect(buildLevels()).toEqual(LEVELS);
  });

  it.each(LEVELS.map((l) => [l.id, l] as const))("%s: the clues pin every key and reasoning earns ★★★", (_, l) => {
    expect(cluesDetermineKeys(l)).toBe(true);
    const puzzle = solveByReasoning(l);
    expect(puzzle.isSolved).toBe(true);
    expect(starsFor(puzzle.cost)).toBe(MAX_STARS);
  });

  it("ramps the help down: table, then strip, then key hidden, then lives", () => {
    const style = (c: number) => LEVELS.filter((l) => l.chapter === c).map((l) => [l.tools.showKey, l.tools.aid, l.tools.lives]);
    expect(new Set(style(0).map(String))).toEqual(new Set(["true,table,0"]));
    expect(new Set(style(1).map(String))).toEqual(new Set(["true,strip,0"]));
    expect(new Set(style(2).map(String))).toEqual(new Set(["false,strip,0"]));
    expect(new Set(style(3).map(String))).toEqual(new Set([`false,none,${SULIT_LIVES}`]));
  });

  it("coaches the first two levels and gives every level its cards", () => {
    expect(LEVELS[0].coach?.some((step) => step.wait?.kind === "guess")).toBe(true);
    expect(LEVELS[1].coach?.length).toBeGreaterThan(0);
    for (const l of LEVELS) {
      expect(l.fact.length, l.id).toBeGreaterThan(0);
      expect(l.learn.length, l.id).toBeGreaterThan(0);
    }
  });
});
