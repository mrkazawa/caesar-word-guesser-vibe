import { describe, expect, it } from "vitest";
import { TOP_SCORES, type ScoreEntry } from "../src/leaderboard.ts";
import { boardRows, formatBoardDate, formatScore } from "../src/ui/boardModel.ts";

const entry = (name: string, score: number, at: number): ScoreEntry => ({ name, score, solved: 3, at });

describe("boardRows", () => {
  const entries = [entry("Ani", 900, 1), entry("Budi", 800, 2), entry("Citra", 700, 3), entry("Ani", 600, 4)];

  it("numbers the rows and gives medals to the first three only", () => {
    const rows = boardRows(entries, { playerName: "Dewi" });
    expect(rows.map((row) => row.rank)).toEqual([1, 2, 3, 4]);
    expect(rows.map((row) => row.medal)).toEqual(["gold", "silver", "bronze", undefined]);
  });

  it("tags every row played under the current (cleaned) name, and only the latest run as latest", () => {
    const rows = boardRows(entries, { playerName: "  Ani ", latestAt: 4 });
    expect(rows.map((row) => row.isPlayer)).toEqual([true, false, false, true]);
    expect(rows.map((row) => row.isLatest)).toEqual([false, false, false, true]);
  });

  it("pads to the requested slots with empty rows, never past the top 10", () => {
    const padded = boardRows(entries.slice(0, 1), { playerName: "Ani", slots: TOP_SCORES });
    expect(padded).toHaveLength(TOP_SCORES);
    expect(padded[1]).toMatchObject({ rank: 2, entry: undefined, isPlayer: false, isLatest: false });
    expect(boardRows(entries, { playerName: "Ani", slots: 50 })).toHaveLength(TOP_SCORES);
    expect(boardRows([], { playerName: "Ani" })).toEqual([]);
  });

  it("does not tag the default name's empty slots as the player's", () => {
    const rows = boardRows([], { playerName: "", slots: 3 });
    expect(rows.every((row) => !row.isPlayer)).toBe(true);
  });
});

describe("board text", () => {
  const now = new Date(2026, 11, 22, 15, 0).getTime();

  it("says today and yesterday in words, other days as a short date", () => {
    expect(formatBoardDate(new Date(2026, 11, 22, 0, 5).getTime(), now)).toBe("Hari ini");
    expect(formatBoardDate(new Date(2026, 11, 21, 23, 59).getTime(), now)).toBe("Kemarin");
    expect(formatBoardDate(new Date(2026, 11, 3, 12).getTime(), now)).toBe("3 Des");
    expect(formatBoardDate(new Date(2025, 4, 9, 12).getTime(), now)).toBe("9 Mei 2025");
  });

  it("groups thousands the Indonesian way", () => {
    expect(formatScore(2400)).toBe("2.400");
  });
});
