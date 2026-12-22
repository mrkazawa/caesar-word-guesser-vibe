import { describe, expect, it } from "vitest";
import { SCREEN_MARGIN, chooseSpot, type Area, type Box, type Spot } from "../src/ui/coachPlacement.ts";

const PHONE: Box = { width: 360, height: 640 };
const LAPTOP: Box = { width: 1366, height: 768 };
const BUBBLE: Box = { width: 336, height: 130 };

function area(left: number, top: number, right: number, bottom: number): Area {
  return { left, top, right, bottom };
}

function covers(spot: Spot, bubble: Box, rect: Area): boolean {
  return spot.left < rect.right && spot.left + bubble.width > rect.left && spot.top < rect.bottom && spot.top + bubble.height > rect.top;
}

describe("coach bubble placement", () => {
  // The 1-1 layout on a 360×640 phone: HUD on top, the map in the middle, buttons below.
  const phoneMap = area(22, 188, 338, 504);

  it("keeps a map step's bubble off the map on a phone (it used to cover the warehouses at the bottom)", () => {
    const spot = chooseSpot(phoneMap, { clear: phoneMap }, BUBBLE, PHONE);
    expect(covers(spot, BUBBLE, phoneMap)).toBe(false);
    expect(spot.top).toBeGreaterThanOrEqual(SCREEN_MARGIN);
  });

  it("keeps the map clear while pointing at a button below it", () => {
    const stepButton = area(12, 572, 196, 632);
    const spot = chooseSpot(stepButton, { clear: phoneMap }, BUBBLE, PHONE);
    expect(covers(spot, BUBBLE, phoneMap)).toBe(false);
    expect(covers(spot, BUBBLE, stepButton)).toBe(false);
  });

  it("puts the bubble beside a big laptop map instead of over it", () => {
    const laptopMap = area(120, 70, 790, 740);
    const spot = chooseSpot(laptopMap, { clear: laptopMap }, BUBBLE, LAPTOP);
    expect(covers(spot, BUBBLE, laptopMap)).toBe(false);
    expect(spot.left).toBeGreaterThan(laptopMap.right);
  });

  it("sits right under a small target when the map need not stay clear", () => {
    const costCard = area(12, 70, 160, 180);
    const spot = chooseSpot(costCard, { clear: null }, BUBBLE, PHONE);
    expect(spot.side).toBe("below");
    expect(spot.top).toBeGreaterThan(costCard.bottom);
  });

  it("falls back to the screen edge on the roomier side when nothing fits", () => {
    const tallMap = area(0, 100, 360, 600);
    const spot = chooseSpot(tallMap, { clear: tallMap }, BUBBLE, PHONE);
    expect(spot.top).toBe(SCREEN_MARGIN);
    expect(spot.side).toBe("none");
  });
});

describe("coach bubble placement on a phone held sideways", () => {
  const screen: Box = { width: 640, height: 360 };
  const bubble: Box = { width: 290, height: 150 };
  const map = area(12, 64, 300, 352);

  it("slides the bubble off the map while still pointing at the button", () => {
    const stepButton = area(312, 270, 498, 320);
    const spot = chooseSpot(stepButton, { clear: map }, bubble, screen);
    expect(covers(spot, bubble, map)).toBe(false);
    expect(covers(spot, bubble, stepButton)).toBe(false);
    expect(spot.side).toBe("above");
  });
});

describe("coach bubble placement around the HUD", () => {
  const hud = area(12, 60, 348, 150);
  const header = area(0, 0, 360, 56);
  const buttons = area(12, 560, 348, 628);

  it("points at a building on the map without covering the HUD or the header", () => {
    const building = area(30, 200, 80, 250);
    const spot = chooseSpot(building, { clear: null, avoid: [hud, header, buttons] }, BUBBLE, PHONE);
    for (const rect of [hud, header, buttons, building]) expect(covers(spot, BUBBLE, rect)).toBe(false);
  });

  it("covers the buttons before the HUD when the map must stay clear", () => {
    const map = area(12, 160, 348, 420);
    const spot = chooseSpot(map, { clear: map, avoid: [hud, header, buttons] }, BUBBLE, PHONE);
    expect(covers(spot, BUBBLE, map)).toBe(false);
    expect(covers(spot, BUBBLE, hud)).toBe(false);
    expect(covers(spot, BUBBLE, header)).toBe(false);
  });
});

describe("coach bubble placement beside a big map on a laptop", () => {
  const map = area(200, 90, 730, 740);
  const hud = area(760, 90, 1340, 330);
  const buttons = area(760, 350, 1340, 560);

  it("goes under the side column's buttons rather than over them", () => {
    const head = area(440, 500, 480, 540);
    const spot = chooseSpot(head, { clear: map, avoid: [hud, buttons] }, { width: 400, height: 140 }, LAPTOP);
    for (const rect of [map, hud, buttons]) expect(covers(spot, { width: 400, height: 140 }, rect)).toBe(false);
  });
});
