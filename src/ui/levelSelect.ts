import type { App, Screen } from "../app.ts";
import { DIFFICULTIES, DIFFICULTY_LABEL, type Difficulty } from "../core/difficulty.ts";
import { MAX_STARS, type Level } from "../core/level.ts";
import { CHAPTERS } from "../data/chapters.ts";
import { LEVELS, chapterLevels, difficultyChapters, difficultyLevels, type IndexedLevel } from "../levels.ts";
import { ICONS, difficultyBadge, el, iconButton, starRow } from "./dom.ts";
import { escapeTo } from "./keys.ts";

const PREVIEW_LETTERS = 10;

/** What each difficulty tab asks of the player, in one line. */
const TAB_BLURB: Readonly<Record<Difficulty, string>> = {
  mudah: "Kunci dan tabel sandi sudah ada. Mulai dari sini.",
  sedang: "Tabelnya hilang: hitung gesernya sendiri, lalu tebak kunci dari huruf bocoran.",
  sulit: "Tanpa kunci, tanpa jalur, 3 nyawa. Pakai grafik huruf, lalu dua kunci sekaligus.",
};

function tabUnlocked(app: App, difficulty: Difficulty): boolean {
  const first = difficultyLevels(difficulty)[0];
  return first !== undefined && app.progress.isUnlocked(first.index);
}

function starsIn(app: App, levels: readonly IndexedLevel[]): number {
  return levels.reduce((sum, { level }) => sum + app.progress.starsOf(level), 0);
}

function difficultyTab(app: App, difficulty: Difficulty, active: boolean): HTMLButtonElement {
  const levels = difficultyLevels(difficulty);
  const unlocked = tabUnlocked(app, difficulty);
  const earned = starsIn(app, levels);
  const possible = levels.length * MAX_STARS;
  const tab = el("button", { class: `chapter-tab diff-tab${active ? " active" : ""}${unlocked ? "" : " locked"}`, attrs: { type: "button", role: "tab", "aria-selected": String(active), "data-difficulty": difficulty } }, [
    difficultyBadge(difficulty),
    el("span", { class: "tab-number", text: `${levels.length} level` }),
    el("span", { class: "tab-progress" }, [el("span", { class: "bar" }, [el("i", { attrs: { style: `width:${(earned / possible) * 100}%` } })]), el("small", { html: ICONS.star }, [`${earned}/${possible}`])]),
  ]);
  if (!unlocked) tab.append(el("span", { class: "tab-lock", html: ICONS.lock }));
  tab.addEventListener("click", () => app.go({ name: "levels", difficulty }));
  return tab;
}

/** The start of the cipher text, so a card hints at what is waiting. */
function preview(level: Level): string {
  const text = level.cipher.slice(0, PREVIEW_LETTERS);
  return level.cipher.length > PREVIEW_LETTERS ? `${text}…` : text;
}

function levelCard(app: App, { level, index }: IndexedLevel, difficulty: Difficulty): HTMLButtonElement {
  const unlocked = app.progress.isUnlocked(index);
  const stars = app.progress.starsOf(level);
  const current = unlocked && stars === 0;
  const label = `Level ${level.id}, ${DIFFICULTY_LABEL[difficulty]}`;
  const card = el("button", {
    class: `level-card${unlocked ? "" : " locked"}${current ? " current" : ""}`,
    attrs: { type: "button", "aria-label": unlocked ? `${label}, ${stars} bintang` : `${label}, terkunci`, "data-level": level.id },
  });
  card.append(el("span", { class: "level-number", text: level.id }));
  if (!unlocked) {
    card.disabled = true;
    card.append(el("span", { class: "level-lock", html: ICONS.lock }), difficultyBadge(difficulty));
    return card;
  }
  const best = app.progress.bestOf(level);
  card.append(
    el("span", { class: "level-title", text: level.title }),
    el("span", { class: "level-preview", text: preview(level) }),
    difficultyBadge(difficulty),
    starRow(stars, MAX_STARS, "stars small"),
    el("small", { class: "level-par", text: best === undefined ? "★★★ = tanpa salah" : `Terbaik: ${best} salah` }),
  );
  card.addEventListener("click", () => app.go({ name: "play", index }));
  return card;
}

/** One chapter inside a tab: its heading, what it teaches, and its level cards. */
function chapterSection(app: App, chapter: number, difficulty: Difficulty): HTMLElement {
  const spec = CHAPTERS[chapter];
  return el("section", { class: "chapter-section" }, [
    el("div", { class: "chapter-intro" }, [el("h2", { text: `Bab ${chapter + 1}: ${spec.name}` }), el("p", { text: spec.blurb })]),
    el("div", { class: "level-grid" }, chapterLevels(chapter).map((entry) => levelCard(app, entry, difficulty))),
  ]);
}

function lockedNote(difficulty: Difficulty): HTMLElement {
  const previous = DIFFICULTIES[DIFFICULTIES.indexOf(difficulty) - 1];
  return el("p", { class: "tab-blurb", text: `Selesaikan semua level ${DIFFICULTY_LABEL[previous]} untuk membuka ${DIFFICULTY_LABEL[difficulty]}.` });
}

/** Mudah / Sedang / Sulit tabs with their star totals; the chosen tab lists its chapters and levels. */
export const levelSelectScreen =
  (difficulty: Difficulty): Screen =>
  (app, root) => {
    const tabs = el("div", { class: "chapter-tabs diff-tabs", attrs: { role: "tablist", "aria-label": "Tingkat kesulitan" } }, DIFFICULTIES.map((d) => difficultyTab(app, d, d === difficulty)));
    const blurb = tabUnlocked(app, difficulty) ? el("p", { class: "tab-blurb", text: TAB_BLURB[difficulty] }) : lockedNote(difficulty);
    const chapters = difficultyChapters(difficulty).map((chapter) => chapterSection(app, chapter, difficulty));
    const total = el("div", { class: "star-total", html: ICONS.star }, [`${app.progress.totalStars()} / ${LEVELS.length * MAX_STARS}`]);
    root.append(
      el("main", { class: "screen levels" }, [
        el("header", { class: "topbar" }, [iconButton(ICONS.back, "Beranda (Esc)", () => app.go({ name: "home" })), el("div", { class: "topbar-title" }, [el("strong", { text: "Pilih Level" })]), total]),
        tabs,
        blurb,
        ...chapters,
      ]),
    );
    root.querySelector<HTMLElement>(".level-card.current, .level-card:not(.locked)")?.focus({ preventScroll: true });
    return escapeTo(app, { name: "home" });
  };
