import type { CoachStep } from "../core/level.ts";
import { el } from "./dom.ts";

/** Gap between the spotlit element and the spotlight ring, in pixels. */
const SPOT_PADDING = 8;
const BUBBLE_GAP = 14;
/** Distance kept from the viewport edges. */
const EDGE_MARGIN = 12;
/** How far the bubble's arrow stays from its corners. */
const ARROW_INSET = 20;

/** Height of the sticky action bar, which covers the bottom of the page (except for its own buttons). */
function coveredBottom(target: HTMLElement): number {
  const bar = document.querySelector(".actions");
  if (!bar || bar.contains(target)) return 0;
  return bar.getBoundingClientRect().height;
}

/**
 * Tutorial overlay: dims the screen, rings the element a step points at, and
 * shows a speech bubble. Info steps wait for "Oke"; action steps let taps
 * through to the game, which calls `advance()` once the right one happens.
 */
export class Coach {
  private readonly layer = el("div", { class: "coach" });
  private readonly spot = el("div", { class: "coach-spot" });
  private readonly bubble = el("div", { class: "coach-bubble", attrs: { role: "status", "aria-live": "polite" } });
  private readonly steps: readonly CoachStep[];
  private readonly locate: (step: CoachStep) => HTMLElement | null;
  private readonly onFinish: () => void;
  private index = 0;
  private readonly reposition = (): void => {
    requestAnimationFrame(() => this.place());
  };

  constructor(steps: readonly CoachStep[], locate: (step: CoachStep) => HTMLElement | null, onFinish: () => void) {
    this.steps = steps;
    this.locate = locate;
    this.onFinish = onFinish;
    this.layer.append(this.spot, this.bubble);
  }

  get current(): CoachStep | null {
    return this.steps[this.index] ?? null;
  }

  start(): void {
    document.body.append(this.layer);
    window.addEventListener("resize", this.reposition);
    window.addEventListener("scroll", this.reposition, { passive: true });
    // Tiles and the pad animate in: measure again once they have settled.
    document.addEventListener("animationend", this.reposition, true);
    this.show();
  }

  advance(): void {
    this.index++;
    if (this.current) this.show();
    else this.stop();
  }

  /** Wiggle the bubble when the player taps something other than what it asks for. */
  nudge(): void {
    this.bubble.classList.remove("nudge");
    void this.bubble.offsetWidth;
    this.bubble.classList.add("nudge");
  }

  /** Re-measures after the game redraws (e.g. the pad opened in place of the wheel). */
  refresh(): void {
    requestAnimationFrame(() => this.place());
  }

  /** Ends the tutorial as finished. */
  stop(): void {
    this.dispose();
    this.onFinish();
  }

  /** Removes the overlay without counting the tutorial as seen (the player left mid-way). */
  dispose(): void {
    window.removeEventListener("resize", this.reposition);
    window.removeEventListener("scroll", this.reposition);
    document.removeEventListener("animationend", this.reposition, true);
    this.layer.remove();
  }

  private show(): void {
    const step = this.current as CoachStep;
    const waitsForAction = step.wait !== undefined;
    this.layer.classList.toggle("passthrough", waitsForAction);
    const progress = el("span", { class: "coach-count", text: `${this.index + 1}/${this.steps.length}` });
    this.bubble.replaceChildren(el("div", { class: "coach-head" }, [el("strong", { text: step.title }), progress]), el("p", { text: step.text }));
    if (!waitsForAction) {
      const ok = el("button", { class: "btn primary small", text: "Oke", attrs: { type: "button" }, on: { click: () => this.advance() } });
      this.bubble.append(ok);
      ok.focus();
    }
    this.bubble.classList.remove("enter");
    void this.bubble.offsetWidth;
    this.bubble.classList.add("enter");
    this.reveal();
    requestAnimationFrame(() => this.place());
  }

  /**
   * Scrolls the page so the target and the bubble both show, and a tile to
   * tap is never left under the action bar (on a phone it often starts below
   * the fold).
   */
  private reveal(): void {
    const step = this.current;
    const target = step ? this.locate(step) : null;
    if (!target) return;
    const rect = target.getBoundingClientRect();
    const bubble = this.bubble.getBoundingClientRect().height + BUBBLE_GAP + SPOT_PADDING;
    const bottom = window.innerHeight - coveredBottom(target) - EDGE_MARGIN;
    const top = EDGE_MARGIN + SPOT_PADDING;
    const fitsBelow = rect.top >= top && rect.bottom + bubble <= bottom;
    const fitsAbove = rect.top - bubble >= top && rect.bottom <= bottom;
    if (fitsBelow || fitsAbove) return;
    const roomForBoth = rect.height + bubble <= bottom - top;
    // Room for both: target at the top, bubble under it. A tall target: its top at the top, bubble over its lower part.
    const shift = roomForBoth || rect.top > top ? rect.top - top : rect.bottom - bottom;
    window.scrollBy({ top: shift, behavior: "auto" });
  }

  private place(): void {
    const step = this.current;
    if (!step) return;
    const target = this.locate(step);
    const rect = target?.getBoundingClientRect();
    if (!rect) {
      this.spot.style.cssText = "left:50%;top:40%;width:0;height:0";
      this.bubble.style.cssText = "left:50%;top:40%;transform:translate(-50%,0)";
      return;
    }
    this.spot.style.cssText = `left:${rect.left - SPOT_PADDING}px;top:${rect.top - SPOT_PADDING}px;width:${rect.width + SPOT_PADDING * 2}px;height:${rect.height + SPOT_PADDING * 2}px`;
    this.placeBubble(rect);
  }

  /** Below the target when there is room, above it otherwise, else on the roomier side; kept on screen. */
  private placeBubble(rect: DOMRect): void {
    const bubble = this.bubble.getBoundingClientRect();
    const below = rect.bottom + SPOT_PADDING + BUBBLE_GAP;
    const above = rect.top - SPOT_PADDING - BUBBLE_GAP - bubble.height;
    const fitsBelow = below + bubble.height <= window.innerHeight - EDGE_MARGIN;
    const goBelow = fitsBelow || (above < EDGE_MARGIN && window.innerHeight - rect.bottom > rect.top);
    const highest = window.innerHeight - EDGE_MARGIN - bubble.height;
    const top = goBelow ? Math.min(below, highest) : Math.max(EDGE_MARGIN, above);
    const centre = rect.left + rect.width / 2;
    const left = Math.min(Math.max(EDGE_MARGIN, centre - bubble.width / 2), window.innerWidth - bubble.width - EDGE_MARGIN);
    this.bubble.style.cssText = `left:${left}px;top:${top}px`;
    this.bubble.dataset.side = goBelow ? "below" : "above";
    this.bubble.style.setProperty("--arrow-x", `${Math.min(Math.max(ARROW_INSET, centre - left), bubble.width - ARROW_INSET)}px`);
  }
}
