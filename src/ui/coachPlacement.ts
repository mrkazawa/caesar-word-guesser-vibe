/** Where a tutorial bubble goes: beside its target, never over it or over the area a step needs visible. */

/** Gap between the spotlit area and the spotlight ring, in pixels. */
export const SPOT_PADDING = 8;
const BUBBLE_GAP = 14;
export const SCREEN_MARGIN = 12;

/** A rectangle on screen (a DOMRect fits). */
export interface Area {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

export interface Box {
  readonly width: number;
  readonly height: number;
}

/** "below"/"above" draw the bubble's arrow towards the target; "none" has no arrow. */
export type Side = "below" | "above" | "none";

export interface Spot {
  readonly left: number;
  readonly top: number;
  readonly side: Side;
}

function grow(area: Area, by: number): Area {
  return { left: area.left - by, top: area.top - by, right: area.right + by, bottom: area.bottom + by };
}

function overlaps(spot: Spot, bubble: Box, area: Area | null): boolean {
  if (area === null) return false;
  const apartX = spot.left >= area.right || spot.left + bubble.width <= area.left;
  const apartY = spot.top >= area.bottom || spot.top + bubble.height <= area.top;
  return !apartX && !apartY;
}

function clamp(value: number, low: number, high: number): number {
  return Math.min(Math.max(low, value), Math.max(low, high));
}

/** What a bubble must leave visible besides its target. */
export interface KeepOut {
  /** The area the step needs visible (e.g. the map while the player drags on it). */
  readonly clear: Area | null;
  /** Other areas to stay off, most important first (HUD, header, buttons); dropped from the end when nothing fits. */
  readonly avoid?: readonly Area[];
}

/** Every spot worth trying, best first: next to the target, then around the area kept clear. */
function candidates(ring: Area, keepClear: Area | null, bubble: Box, screen: Box): Spot[] {
  const centreX = (ring.left + ring.right) / 2;
  const centreY = (ring.top + ring.bottom) / 2;
  const left = clamp(centreX - bubble.width / 2, SCREEN_MARGIN, screen.width - bubble.width - SCREEN_MARGIN);
  const spots: Spot[] = [
    { left, top: ring.bottom + BUBBLE_GAP, side: "below" },
    { left, top: ring.top - BUBBLE_GAP - bubble.height, side: "above" },
  ];
  const top = clamp(centreY - bubble.height / 2, SCREEN_MARGIN, screen.height - bubble.height - SCREEN_MARGIN);
  if (!keepClear) return [...spots, { left: ring.right + BUBBLE_GAP, top, side: "none" }, { left: ring.left - BUBBLE_GAP - bubble.width, top, side: "none" }];
  // Still next to the target, but slid sideways off the kept area (a sidebar beside the map).
  const besideKept = keepClear.right + BUBBLE_GAP;
  return [
    ...spots,
    { left: besideKept, top: ring.bottom + BUBBLE_GAP, side: "below" },
    { left: besideKept, top: ring.top - BUBBLE_GAP - bubble.height, side: "above" },
    { left: besideKept, top, side: "none" },
    { left: keepClear.left - BUBBLE_GAP - bubble.width, top, side: "none" },
    { left, top: keepClear.bottom + BUBBLE_GAP, side: "none" },
    { left, top: keepClear.top - BUBBLE_GAP - bubble.height, side: "none" },
  ];
}

/** The first spot on screen that covers none of `blocked`. */
function firstFree(spots: readonly Spot[], blocked: readonly Area[], bubble: Box, screen: Box): Spot | undefined {
  const onScreen = (spot: Spot): boolean =>
    spot.left >= SCREEN_MARGIN && spot.top >= SCREEN_MARGIN && spot.left + bubble.width <= screen.width - SCREEN_MARGIN && spot.top + bubble.height <= screen.height - SCREEN_MARGIN;
  return spots.find((spot) => onScreen(spot) && blocked.every((area) => !overlaps(spot, bubble, area)));
}

/**
 * Picks a spot that covers neither the target, the area to keep clear nor
 * (as far as it can) the areas to avoid; when nothing fits, the screen edge
 * on the side with more free room, so the overlap is as small as it can be.
 */
export function chooseSpot(target: Area, keep: KeepOut, bubble: Box, screen: Box): Spot {
  const ring = grow(target, SPOT_PADDING);
  const spots = candidates(ring, keep.clear, bubble, screen);
  const must = keep.clear ? [ring, keep.clear] : [ring];
  const avoid = keep.avoid ?? [];
  // Free space next to the HUD and buttons too (e.g. under a side column's buttons).
  const nextToChrome = avoid.flatMap((area): Spot[] => [
    { left: clamp(area.left, SCREEN_MARGIN, screen.width - bubble.width - SCREEN_MARGIN), top: area.bottom + BUBBLE_GAP, side: "none" },
    { left: clamp(area.left, SCREEN_MARGIN, screen.width - bubble.width - SCREEN_MARGIN), top: area.top - BUBBLE_GAP - bubble.height, side: "none" },
  ]);
  for (let kept = avoid.length; kept >= 0; kept--) {
    const found = firstFree([...spots, ...nextToChrome], [...must, ...avoid.slice(0, kept)], bubble, screen);
    if (found) return found;
  }
  const area = keep.clear ?? ring;
  const roomAbove = area.top;
  const roomBelow = screen.height - area.bottom;
  const top = roomAbove > roomBelow ? SCREEN_MARGIN : screen.height - bubble.height - SCREEN_MARGIN;
  const left = clamp((ring.left + ring.right - bubble.width) / 2, SCREEN_MARGIN, screen.width - bubble.width - SCREEN_MARGIN);
  return { left, top: Math.max(SCREEN_MARGIN, top), side: "none" };
}
