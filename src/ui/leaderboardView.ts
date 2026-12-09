import { TOP_SCORES, type ScoreEntry } from "../leaderboard.ts";
import { el } from "./dom.ts";

/** The top-10 table; `highlightAt` marks the run just played. */
export function leaderboardList(entries: readonly ScoreEntry[], highlightAt?: number): HTMLElement {
  if (entries.length === 0) {
    return el("p", { class: "board-empty", text: "Belum ada skor. Jadilah yang pertama!" });
  }
  const rows = Array.from({ length: Math.min(TOP_SCORES, Math.max(entries.length, 3)) }, (_, i) => {
    const entry = entries[i];
    const mine = entry !== undefined && entry.at === highlightAt;
    return el("li", { class: `board-row${mine ? " mine" : ""}${entry ? "" : " empty"}` }, [
      el("span", { class: "board-rank", text: String(i + 1) }),
      el("span", { class: "board-name", text: entry?.name ?? "—" }),
      el("span", { class: "board-solved", text: entry ? `${entry.solved} pesan` : "" }),
      el("strong", { class: "board-score", text: entry ? entry.score.toLocaleString("id-ID") : "" }),
    ]);
  });
  return el("ol", { class: "leaderboard" }, rows);
}
