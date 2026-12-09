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

export interface ChipGroup<T> {
  readonly label: string;
  readonly options: readonly T[];
  readonly selected: T;
  readonly text: (option: T) => string;
  readonly pick: (option: T) => void;
  /** Radio chips choose a setting; tabs switch which board is shown. */
  readonly role?: "radio" | "tab";
}

/** A row of chips for difficulty or duration, on the setup screen and the Papan Skor. */
export function chipGroup<T>(group: ChipGroup<T>): HTMLElement {
  const role = group.role ?? "radio";
  const checked = role === "radio" ? "aria-checked" : "aria-selected";
  return el(
    "div",
    { class: "duration-chips", attrs: { role: role === "radio" ? "radiogroup" : "tablist", "aria-label": group.label } },
    group.options.map((option) =>
      el("button", {
        class: `duration-chip${option === group.selected ? " selected" : ""}`,
        text: group.text(option),
        attrs: { type: "button", role, [checked]: String(option === group.selected) },
        on: { click: () => group.pick(option) },
      }),
    ),
  );
}
