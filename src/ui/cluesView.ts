import type { Level } from "../core/level.ts";
import { el } from "./dom.ts";

/** 1-based count of letters (spaces skipped), the way a player counts along the message. */
function letterNumber(plain: string, at: number): number {
  return plain.slice(0, at).replaceAll(" ", "").length + 1;
}

/** One clue line in words: "Pesan diawali HALO", "Huruf terakhir aslinya S". */
export function describeClue(plain: string, at: number, text: string): string {
  const end = at + text.length === plain.length;
  if (text.length > 1) {
    if (at === 0) return `Pesan diawali ${text}`;
    return end ? `Pesan diakhiri ${text}` : `Ada kata ${text} di dalamnya`;
  }
  if (at === 0) return `Huruf pertama aslinya ${text}`;
  return end ? `Huruf terakhir aslinya ${text}` : `Huruf ke-${letterNumber(plain, at)} aslinya ${text}`;
}

/** The leaked letters (cribs), which start filled in gold; empty and hidden when there are none. */
export function cluesView(level: Level): HTMLElement {
  const lines = level.cribs.map((crib) => `Bocoran: ${describeClue(level.plain, crib.at, crib.text)}`);
  const root = el("section", { class: "clue known" }, lines.map((line) => el("p", { class: "clue-line", text: line })));
  root.hidden = lines.length === 0;
  return root;
}
