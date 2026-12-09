import type { Sound } from "../audio.ts";
import { MAX_STARS, MISTAKE_BUDGET, type Level } from "../core/level.ts";
import { levelDifficulty } from "../levels.ts";
import { ICONS, difficultyBadge, el, formatClock, starRow } from "./dom.ts";
import { openModal } from "./modal.ts";

const STAR_REVEAL_MS = 260;
const BURST_PIECES = 16;
const FULL_TURN_DEG = 360;
/** Palette slots the burst cycles through (--burst-0 … in base.css). */
const BURST_COLORS = 4;

export interface WinInfo {
  readonly level: Level;
  readonly stars: number;
  readonly mistakes: number;
  readonly hints: number;
  readonly timeMs: number;
  readonly bestCost: number;
  readonly newBest: boolean;
  readonly isLast: boolean;
}

export interface ResultActions {
  readonly next: () => void;
  readonly replay: () => void;
  readonly levels: () => void;
}

function verdict(info: WinInfo): string {
  if (info.stars === MAX_STARS) return "Sempurna! Tanpa kesalahan, tanpa petunjuk.";
  const cost = info.mistakes + info.hints;
  const hints = info.hints > 0 ? ` (${info.hints} dari petunjuk)` : "";
  if (info.stars === MAX_STARS - 1) return `${cost} kesalahan${hints}, masih dalam batas ${MISTAKE_BUDGET}. Bisa tanpa salah?`;
  return `${cost} kesalahan${hints}, lewat dari batas ${MISTAKE_BUDGET}. Hitung kuncinya dulu, baru ketik.`;
}

/** Stars pop in one by one, each with its own note. */
export function revealStars(row: HTMLElement, earned: number, sound: Sound): void {
  row.querySelectorAll<HTMLElement>(".star").forEach((star, i) => {
    star.classList.remove("on");
    if (i >= earned) return;
    window.setTimeout(() => {
      star.classList.add("on", "pop");
      sound.star(i);
    }, STAR_REVEAL_MS * (i + 1));
  });
}

/** A short confetti-like burst behind the stars for a perfect solve; CSS keeps it under a second. */
function burst(): HTMLElement {
  const pieces = Array.from({ length: BURST_PIECES }, (_, i) =>
    el("i", { attrs: { style: `--a:${(FULL_TURN_DEG / BURST_PIECES) * i}deg;--c:var(--burst-${i % BURST_COLORS})` } }),
  );
  return el("div", { class: "burst", attrs: { "aria-hidden": "true" } }, pieces);
}

function card(className: string, title: string, text: string): HTMLElement {
  return el("aside", { class: `info-card ${className}` }, [el("strong", { text: title }), el("p", { text })]);
}

function statsRow(info: WinInfo): HTMLElement {
  const stat = (label: string, value: string, kind = ""): HTMLElement => el("span", { class: `stat ${kind}` }, [el("small", { text: label }), el("strong", { text: value })]);
  return el("div", { class: "stats-row" }, [
    stat("Kesalahan", String(info.mistakes + info.hints)),
    stat("Batas ★★", String(MISTAKE_BUDGET), "par"),
    stat("Terbaik", String(info.bestCost)),
    stat("Waktu", formatClock(info.timeMs)),
  ]);
}

export function showWin(info: WinInfo, sound: Sound, actions: ResultActions): void {
  const stars = starRow(info.stars, MAX_STARS, "stars big");
  const body = [
    difficultyBadge(levelDifficulty(info.level)),
    el("div", { class: "stars-stage" }, [...(info.stars === MAX_STARS ? [burst()] : []), stars]),
    el("p", { class: "solved-word", text: info.level.plain }),
    el("p", { class: "modal-text", text: verdict(info) }),
    statsRow(info),
    ...(info.newBest ? [el("p", { class: "badge-new", text: "Rekor baru!" })] : []),
    card("fact", "Tahukah kamu?", info.level.fact),
    card("learn", "Apa yang kamu pelajari", info.level.learn),
  ];
  const nextAction = info.isLast
    ? { label: "Pilih Level", kind: "primary" as const, icon: ICONS.grid, run: actions.levels }
    : { label: "Lanjut", kind: "primary" as const, icon: ICONS.next, run: actions.next };
  openModal({
    title: info.isLast ? "Semua pesan terbuka!" : `Pesan ${info.level.id} terbuka`,
    className: "win",
    body,
    // After the last level the primary action already is Pilih Level, so it isn't offered twice.
    actions: [nextAction, { label: "Ulangi", icon: ICONS.restart, run: actions.replay }, ...(info.isLast ? [] : [{ label: "Pilih Level", icon: ICONS.grid, run: actions.levels }])],
  });
  revealStars(stars, info.stars, sound);
}

/** Out of lives: no stars and nothing saved; try again or pick another level. */
export function showFail(level: Level, actions: ResultActions): void {
  openModal({
    title: "Nyawa habis!",
    className: "win fail",
    body: [
      difficultyBadge(levelDifficulty(level)),
      starRow(0, MAX_STARS, "stars big"),
      el("p", { class: "modal-text", text: `${level.tools.lives} huruf salah, jadi pesan ${level.id} belum terbuka.` }),
      card("learn", "Kiat", "Cari kuncinya dulu dari petunjuk atau grafik huruf, baru ketik. Satu huruf benar membuka semua huruf yang sama."),
    ],
    actions: [
      { label: "Coba lagi", kind: "primary", icon: ICONS.restart, run: actions.replay },
      { label: "Pilih Level", icon: ICONS.grid, run: actions.levels },
    ],
  });
}
