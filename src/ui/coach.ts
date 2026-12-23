import type { CoachStep } from "../core/level.ts";
import { chooseSpot } from "./coachPlacement.ts";
import { el } from "./dom.ts";

/** Gap between the spotlit element and the spotlight ring, in pixels. */
const SPOT_PADDING = 8;
/** How far the bubble's arrow stays from its corners. */
const ARROW_INSET = 20;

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
    // Capture, so scrolling inside the board (not just the page) moves the bubble too.
    document.addEventListener("scroll", this.reposition, { capture: true, passive: true });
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
    document.removeEventListener("scroll", this.reposition, { capture: true });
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

  /** Brings the target into view inside the scrolling board (on a phone it may start below the fold). */
  private reveal(): void {
    const step = this.current;
    const target = step ? this.locate(step) : null;
    target?.scrollIntoView({ block: "nearest", behavior: "auto" });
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

  /**
   * Keeps the cipher table (or alphabet strip) readable: the bubble goes beside
   * the target, else past the table, and stays off the HUD, header and keyboard
   * where it can. Kept on screen.
   */
  private placeBubble(rect: DOMRect): void {
    const bubble = { width: this.bubble.offsetWidth, height: this.bubble.offsetHeight };
    const area = (selector: string): DOMRect | undefined => document.querySelector(selector)?.getBoundingClientRect();
    const avoid = [area(".screen .hud"), area(".screen .topbar"), area(".screen .keyboard")].filter((rect) => rect !== undefined);
    const clear = area(".screen .aid") ?? null;
    const { left, top, side } = chooseSpot(rect, { clear, avoid }, bubble, { width: window.innerWidth, height: window.innerHeight });
    const centre = rect.left + rect.width / 2;
    this.bubble.style.cssText = `left:${left}px;top:${top}px`;
    this.bubble.dataset.side = side;
    this.bubble.style.setProperty("--arrow-x", `${Math.min(Math.max(ARROW_INSET, centre - left), bubble.width - ARROW_INSET)}px`);
  }
}
