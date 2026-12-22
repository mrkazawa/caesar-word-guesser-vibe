import { describe, expect, it } from "vitest";
import { bestTileSize, largestTile } from "../src/ui/messageView.ts";

describe("letter tile size", () => {
  it("grows with a laptop's height instead of stopping at a small fixed size", () => {
    expect(largestTile(1366, 768)).toBeGreaterThan(80);
    expect(largestTile(1920, 1080)).toBeGreaterThan(largestTile(1366, 768));
    expect(largestTile(3840, 2160)).toBe(120);
  });

  it("keeps phones between 44 and 56 px so the keyboard still fits", () => {
    expect(largestTile(360, 640)).toBe(44);
    expect(largestTile(390, 844)).toBeGreaterThan(44);
    expect(largestTile(430, 1200)).toBe(56);
  });

  it("uses the largest size when a short word fits", () => {
    expect(bestTileSize([4], { width: 600, height: 400, largest: 84 })).toBe(84);
  });

  it("shrinks tiles so the longest word fits on one line", () => {
    const tile = bestTileSize([12], { width: 400, height: 400, largest: 56 });
    expect(tile).toBeLessThan(56);
    expect(tile * 12 + 11 * 4).toBeLessThanOrEqual(400);
  });

  it("never goes below the smallest readable tile", () => {
    expect(bestTileSize([20], { width: 300, height: 400, largest: 56 })).toBe(26);
  });
});
