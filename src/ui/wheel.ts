import { ALPHABET, ALPHABET_SIZE, shiftLetter } from "../core/caesar.ts";
import { svgEl } from "./dom.ts";

const SIZE = 320;
const CENTER = SIZE / 2;
const OUTER_TEXT_R = 138;
const OUTER_RING_R = 156;
const DIVIDER_R = 120;
const INNER_TEXT_R = 100;
const HUB_R = 62;
const LETTER_FONT = 21;
const STEP_DEG = 360 / ALPHABET_SIZE;
/** A drag has to sweep this much of a notch before the wheel clicks over. */
const DRAG_NOTCH_FRACTION = 0.6;
const RAD_PER_DEG = Math.PI / 180;

export interface WheelState {
  readonly shift: number;
  /** Which wheel (0 or 1) is shown, for its colour. */
  readonly wheel: number;
  /** Cipher letters that appear in the message on this wheel. */
  readonly used: ReadonlySet<string>;
  /** The cipher letter picked in the message, if it is on this wheel. */
  readonly selected: string | null;
  readonly solved: boolean;
}

function letterAt(letter: string, index: number, radius: number, className: string): SVGTextElement {
  const angle = index * STEP_DEG;
  const text = svgEl("text", {
    x: CENTER,
    y: CENTER - radius,
    class: className,
    "text-anchor": "middle",
    "dominant-baseline": "central",
    "font-size": LETTER_FONT,
    transform: `rotate(${angle} ${CENTER} ${CENTER})`,
  });
  text.textContent = letter;
  return text;
}

function pointerAngle(svg: SVGSVGElement, event: PointerEvent): number {
  const box = svg.getBoundingClientRect();
  return Math.atan2(event.clientY - (box.top + box.height / 2), event.clientX - (box.left + box.width / 2)) / RAD_PER_DEG;
}

/**
 * The cipher wheel: plain letters on the fixed outer ring, cipher letters on
 * the inner ring that turns. A cipher letter decodes to the plain letter
 * right outside it. It can be dragged round a notch at a time.
 */
export class WheelView {
  readonly root: HTMLElement;
  private readonly svg: SVGSVGElement;
  private readonly inner: SVGGElement;
  private readonly outerLetters: SVGTextElement[];
  private readonly innerLetters: SVGTextElement[];
  private readonly shiftText: SVGTextElement;
  /** Total rotation so far, unwrapped, so the ring always animates the short way. */
  private angleDeg = 0;
  private shown = 0;
  private dragFrom: number | null = null;

  constructor(onTurn: (step: 1 | -1) => void) {
    this.outerLetters = [...ALPHABET].map((letter, i) => letterAt(letter, i, OUTER_TEXT_R, "plain-letter"));
    this.innerLetters = [...ALPHABET].map((letter, i) => letterAt(letter, i, INNER_TEXT_R, "cipher-letter"));
    this.inner = svgEl("g", { class: "inner-ring" }, [svgEl("circle", { cx: CENTER, cy: CENTER, r: DIVIDER_R, class: "inner-disc" }), ...this.innerLetters]);
    this.shiftText = svgEl("text", { x: CENTER, y: CENTER + 14, class: "hub-number", "text-anchor": "middle", "dominant-baseline": "central" });
    const hubLabel = svgEl("text", { x: CENTER, y: CENTER - 22, class: "hub-label", "text-anchor": "middle", "dominant-baseline": "central" });
    hubLabel.textContent = "Geser";
    this.svg = svgEl("svg", { viewBox: `0 0 ${SIZE} ${SIZE}`, class: "wheel-svg", role: "img" }, [
      svgEl("circle", { cx: CENTER, cy: CENTER, r: OUTER_RING_R, class: "outer-disc" }),
      ...this.outerLetters,
      this.inner,
      svgEl("circle", { cx: CENTER, cy: CENTER, r: HUB_R, class: "hub" }),
      hubLabel,
      this.shiftText,
    ]);
    this.root = document.createElement("div");
    this.root.className = "wheel";
    this.root.append(this.svg);
    this.listenForDrags(onTurn);
  }

  update(state: WheelState): void {
    this.rotateTo(state.shift);
    this.root.dataset.wheel = String(state.wheel);
    this.root.classList.toggle("solved", state.solved);
    this.shiftText.textContent = `+${state.shift}`;
    this.svg.setAttribute("aria-label", `Roda ${state.wheel + 1}, geser ${state.shift}`);
    const selectedPlain = state.selected === null ? null : shiftLetter(state.selected, -state.shift);
    this.innerLetters.forEach((text, i) => {
      text.classList.toggle("used", state.used.has(ALPHABET[i]));
      text.classList.toggle("selected", ALPHABET[i] === state.selected);
    });
    this.outerLetters.forEach((text, i) => text.classList.toggle("match", ALPHABET[i] === selectedPlain));
  }

  private rotateTo(shift: number): void {
    // Move by the shortest signed number of notches from what is shown.
    const delta = ((shift - this.shown + ALPHABET_SIZE + ALPHABET_SIZE / 2) % ALPHABET_SIZE) - ALPHABET_SIZE / 2;
    this.shown = shift;
    this.angleDeg -= delta * STEP_DEG;
    this.inner.style.transform = `rotate(${this.angleDeg}deg)`;
  }

  /** Dragging the ring clockwise turns it back (−1 per notch), anticlockwise forward. */
  private listenForDrags(onTurn: (step: 1 | -1) => void): void {
    this.svg.addEventListener("pointerdown", (event) => {
      this.dragFrom = pointerAngle(this.svg, event);
      this.svg.setPointerCapture(event.pointerId);
    });
    this.svg.addEventListener("pointermove", (event) => {
      if (this.dragFrom === null) return;
      const now = pointerAngle(this.svg, event);
      const swept = ((now - this.dragFrom + 540) % 360) - 180;
      if (Math.abs(swept) < STEP_DEG * DRAG_NOTCH_FRACTION) return;
      this.dragFrom = now;
      onTurn(swept > 0 ? -1 : 1);
    });
    const end = (): void => {
      this.dragFrom = null;
    };
    this.svg.addEventListener("pointerup", end);
    this.svg.addEventListener("pointercancel", end);
  }
}
