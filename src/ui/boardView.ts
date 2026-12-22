import { PODIUM_SIZE, SOLVED_UNIT, formatBoardDate, formatScore, type BoardRow } from "./boardModel.ts";
import { ICONS, el } from "./dom.ts";

/**
 * The Papan Skor's building blocks, shared by the board screen, the Tantangan
 * setup preview and the results sheet. Layout lives in styles/board.css.
 */

export interface SegmentedGroup<T> {
  readonly label: string;
  readonly options: readonly T[];
  readonly selected: T;
  readonly text: (option: T) => string;
  /** A shorter label for narrow phones, e.g. "1 mnt". */
  readonly shortText?: (option: T) => string;
  readonly pick: (option: T) => void;
  /** "radio" for a choice (setup), "tab" for switching what is shown (Papan Skor). */
  readonly role: "radio" | "tab";
}

function segButton<T>(group: SegmentedGroup<T>, option: T): HTMLButtonElement {
  const text = group.text(option);
  if (!group.shortText) return el("button", { class: "seg", text, attrs: { type: "button", role: group.role } });
  const labels = [el("span", { class: "seg-long", text }), el("span", { class: "seg-short", text: group.shortText(option) })];
  return el("button", { class: "seg", attrs: { type: "button", role: group.role, "aria-label": text } }, labels);
}

const NEXT_KEYS: Readonly<Record<string, number>> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

/** One row of joined buttons, one selected. It updates itself in place, so focus stays on the button pressed. */
export function segmented<T>(group: SegmentedGroup<T>): HTMLElement {
  const stateAttr = group.role === "radio" ? "aria-checked" : "aria-selected";
  const buttons = group.options.map((option) => segButton(group, option));
  const mark = (index: number): void =>
    buttons.forEach((button, i) => {
      button.classList.toggle("selected", i === index);
      button.setAttribute(stateAttr, String(i === index));
      button.tabIndex = i === index ? 0 : -1;
    });
  const select = (index: number): void => {
    mark(index);
    group.pick(group.options[index]);
  };
  buttons.forEach((button, i) => button.addEventListener("click", () => select(i)));
  mark(group.options.indexOf(group.selected));
  const row = el("div", { class: "segmented", attrs: { role: group.role === "radio" ? "radiogroup" : "tablist", "aria-label": group.label } }, buttons);
  // Arrow keys move the choice, as a radio group or tab list does.
  row.addEventListener("keydown", (event) => {
    const step = NEXT_KEYS[event.key];
    const current = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (step === undefined || current === -1) return;
    event.preventDefault();
    const next = (current + step + buttons.length) % buttons.length;
    buttons[next].focus();
    select(next);
  });
  return row;
}

function rowClass(row: BoardRow): string {
  const flags = [row.medal && `medal-${row.medal}`, row.isPlayer && "is-player", row.isLatest && "is-latest", !row.entry && "is-empty"];
  return ["board-row", ...flags.filter(Boolean)].join(" ");
}

function filledCells(row: BoardRow, entry: NonNullable<BoardRow["entry"]>): HTMLElement[] {
  const who = el("span", { class: "board-who" }, [el("span", { class: "board-name", text: entry.name, attrs: { title: entry.name } })]);
  if (row.isPlayer) who.append(el("span", { class: "board-tag", text: "Kamu" }));
  return [
    who,
    el("span", { class: "board-meta" }, [
      el("span", { class: "board-solved" }, [el("span", { class: "board-num", text: String(entry.solved) }), el("span", { class: "board-unit", text: ` ${SOLVED_UNIT}` })]),
      el("span", { class: "board-date", text: formatBoardDate(entry.at) }),
    ]),
    el("strong", { class: "board-score", text: formatScore(entry.score) }),
  ];
}

function boardRow(row: BoardRow): HTMLElement {
  const rank = el("span", { class: "board-rank", text: String(row.rank) });
  if (!row.entry) return el("li", { class: rowClass(row), attrs: { "aria-hidden": "true" } }, [rank, el("span", { class: "board-who", text: "—" })]);
  return el("li", { class: rowClass(row) }, [rank, ...filledCells(row, row.entry)]);
}

function capitalize(word: string): string {
  return word.charAt(0).toUpperCase() + word.slice(1);
}

/** Column names over the rows; screen readers get the unit inside each row instead. */
function columnHeads(): HTMLElement {
  const heads = ["#", "Nama", capitalize(SOLVED_UNIT), "Tanggal", "Skor"];
  const classes = ["board-rank", "board-who", "board-solved", "board-date", "board-score"];
  return el("div", { class: "board-cols", attrs: { "aria-hidden": "true" } }, heads.map((text, i) => el("span", { class: classes[i], text })));
}

function rankList(rows: readonly BoardRow[], className: string): HTMLElement {
  return el("ol", { class: className, attrs: { start: String(rows[0]?.rank ?? 1) } }, rows.map(boardRow));
}

/**
 * The full board: ranks 1–3 as a podium and 4–10 as a table. On wide screens they sit
 * side by side; on phones they read as one list.
 */
export function fullBoard(rows: readonly BoardRow[]): HTMLElement {
  return el("div", { class: "board-body full" }, [
    columnHeads(),
    rankList(rows.slice(0, PODIUM_SIZE), "board-podium"),
    rankList(rows.slice(PODIUM_SIZE), "board-list"),
  ]);
}

/** One plain list, for the setup preview and the results sheet. */
export function compactBoard(rows: readonly BoardRow[]): HTMLElement {
  return el("div", { class: "board-body compact" }, [columnHeads(), rankList(rows, "board-list")]);
}

/** An empty board says so and offers the way to fill it. */
export function emptyBoard(boardName: string, action?: HTMLElement): HTMLElement {
  return el("div", { class: "board-empty" }, [
    el("span", { class: "board-empty-icon", html: ICONS.trophy }),
    el("p", { class: "board-empty-title", text: "Papan ini masih kosong" }),
    el("p", { class: "board-empty-text" }, ["Belum ada skor untuk ", el("span", { class: "nowrap", text: boardName }), ". Jadilah yang pertama!"]),
    ...(action ? [action] : []),
  ]);
}
