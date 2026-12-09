import type { App, Screen } from "../app.ts";
import { MAX_STARS, type Level } from "../core/level.ts";
import { CHAPTERS } from "../data/chapters.ts";
import { LEVELS, chapterLevels } from "../levels.ts";
import { ICONS, el, iconButton, starRow } from "./dom.ts";
import { escapeTo } from "./keys.ts";

const PREVIEW_LETTERS = 10;

function chapterUnlocked(app: App, chapter: number): boolean {
  const first = chapterLevels(chapter)[0];
  return first !== undefined && app.progress.isUnlocked(first.index);
}

function chapterStars(app: App, chapter: number): number {
  return chapterLevels(chapter).reduce((sum, { level }) => sum + app.progress.starsOf(level), 0);
}

function chapterTab(app: App, chapter: number, active: boolean): HTMLButtonElement {
  const spec = CHAPTERS[chapter];
  const unlocked = chapterUnlocked(app, chapter);
  const earned = chapterStars(app, chapter);
  const possible = spec.levels.length * MAX_STARS;
  const tab = el("button", { class: `chapter-tab${active ? " active" : ""}${unlocked ? "" : " locked"}`, attrs: { type: "button", role: "tab", "aria-selected": String(active) } }, [
    el("span", { class: "tab-number", text: `Bab ${chapter + 1}` }),
    el("strong", { text: spec.name }),
    el("span", { class: "tab-progress" }, [el("span", { class: "bar" }, [el("i", { attrs: { style: `width:${(earned / possible) * 100}%` } })]), el("small", { html: ICONS.star }, [`${earned}/${possible}`])]),
  ]);
  if (!unlocked) tab.append(el("span", { class: "tab-lock", html: ICONS.lock }));
  tab.addEventListener("click", () => app.go({ name: "levels", chapter }));
  return tab;
}

/** The start of the cipher text, so a card hints at what is waiting. */
function preview(level: Level): string {
  const text = level.cipher.slice(0, PREVIEW_LETTERS);
  return level.cipher.length > PREVIEW_LETTERS ? `${text}…` : text;
}

function levelCard(app: App, level: Level, index: number): HTMLButtonElement {
  const unlocked = app.progress.isUnlocked(index);
  const stars = app.progress.starsOf(level);
  const current = unlocked && stars === 0;
  const card = el("button", {
    class: `level-card${unlocked ? "" : " locked"}${current ? " current" : ""}`,
    attrs: { type: "button", "aria-label": unlocked ? `Level ${level.id}, ${stars} bintang` : `Level ${level.id}, terkunci` },
  });
  card.append(el("span", { class: "level-number", text: level.id }));
  if (!unlocked) {
    card.disabled = true;
    card.append(el("span", { class: "level-lock", html: ICONS.lock }));
    return card;
  }
  const best = app.progress.bestOf(level);
  card.append(
    el("span", { class: "level-title", text: level.title }),
    el("span", { class: "level-preview", text: preview(level) }),
    starRow(stars, MAX_STARS, "stars small"),
    el("small", { class: "level-par", text: best === undefined ? `Par ${level.par} langkah` : `Terbaik ${best} · Par ${level.par}` }),
  );
  card.addEventListener("click", () => app.go({ name: "play", index }));
  return card;
}

export const levelSelectScreen =
  (chapter: number): Screen =>
  (app, root) => {
    const safeChapter = Math.min(Math.max(chapter, 0), CHAPTERS.length - 1);
    const spec = CHAPTERS[safeChapter];
    const tabs = el("div", { class: "chapter-tabs", attrs: { role: "tablist" } }, CHAPTERS.map((_, i) => chapterTab(app, i, i === safeChapter)));
    const grid = el("div", { class: "level-grid" }, chapterLevels(safeChapter).map(({ level, index }) => levelCard(app, level, index)));
    const unlocked = chapterUnlocked(app, safeChapter);
    const intro = el("div", { class: "chapter-intro" }, [
      el("h2", { text: `Bab ${safeChapter + 1}: ${spec.name}` }),
      el("p", { text: unlocked ? spec.blurb : `Selesaikan level terakhir bab ${safeChapter} untuk membuka bab ini.` }),
    ]);
    const total = el("div", { class: "star-total", html: ICONS.star }, [`${app.progress.totalStars()} / ${LEVELS.length * MAX_STARS}`]);
    root.append(
      el("main", { class: "screen levels" }, [
        el("header", { class: "topbar" }, [iconButton(ICONS.back, "Beranda (Esc)", () => app.go({ name: "home" })), el("div", { class: "topbar-title" }, [el("strong", { text: "Pilih Level" })]), total]),
        tabs,
        intro,
        grid,
      ]),
    );
    tabs.querySelector(".active")?.scrollIntoView({ inline: "center", block: "nearest" });
    root.querySelector<HTMLElement>(".level-card.current, .level-card:not(.locked)")?.focus({ preventScroll: true });
    return escapeTo(app, { name: "home" });
  };
