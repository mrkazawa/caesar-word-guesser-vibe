import type { App, Screen } from "../app.ts";
import { encrypt } from "../core/caesar.ts";
import { MAX_STARS } from "../core/level.ts";
import { LEVELS, levelDifficulty } from "../levels.ts";
import { ICONS, el } from "./dom.ts";

const TITLE = "TEBAK KATA";
const TITLE_SHIFT = 3;
const DECODE_START_MS = 500;
const DECODE_STEP_MS = 90;

/** The title starts encrypted and decodes letter by letter: the whole game in one second. */
function logo(app: App): { node: HTMLElement; timers: number[] } {
  const cipher = encrypt(TITLE, [TITLE_SHIFT]);
  const instant = app.progress.settings.reduceMotion;
  const letters = [...TITLE].map((char, i) => el("span", { class: char === " " ? "logo-gap" : "logo-letter", text: instant ? char : cipher[i] }));
  const timers = instant
    ? []
    : letters.map((letter, i) =>
        window.setTimeout(() => {
          letter.textContent = TITLE[i];
          letter.classList.add("decoded");
        }, DECODE_START_MS + i * DECODE_STEP_MS),
      );
  return { node: el("h1", { class: "logo", attrs: { "aria-label": "Tebak Kata" } }, letters), timers };
}

function menuButton(icon: string, label: string, run: () => void, className = "btn ghost"): HTMLButtonElement {
  return el("button", { class: className, attrs: { type: "button" }, html: icon, on: { click: run } }, [label]);
}

export const homeScreen: Screen = (app, root) => {
  const next = app.progress.nextIndex();
  const firstVisit = !app.progress.tutorialSeen && app.progress.totalStars() === 0;
  const play = el("button", { class: "btn primary big", attrs: { type: "button" }, html: ICONS.play, on: { click: () => app.go({ name: "play", index: next }) } }, [
    el("span", { class: "btn-stack" }, [el("strong", { text: "Main" }), el("small", { text: firstVisit ? "Mulai dari tutorial" : `Lanjut level ${LEVELS[next].id}` })]),
  ]);
  const challenge = el("button", { class: "btn challenge-btn", attrs: { type: "button" }, html: ICONS.bolt, on: { click: () => app.go({ name: "challenge" }) } }, [
    el("span", { class: "btn-stack" }, [el("strong", { text: "Tantangan" }), el("small", { text: "Lawan waktu · Papan skor" })]),
  ]);
  const menu = el("nav", { class: "home-menu" }, [
    play,
    menuButton(ICONS.grid, "Pilih Level", () => app.go({ name: "levels", difficulty: levelDifficulty(LEVELS[next]) })),
    challenge,
    el("div", { class: "home-row" }, [menuButton(ICONS.book, "Cara Main", () => app.go({ name: "howto" })), menuButton(ICONS.gear, "Pengaturan", () => app.openSettings())]),
  ]);
  const total = el("div", { class: "star-total", html: ICONS.star, attrs: { "aria-label": "Total bintang" } }, [`${app.progress.totalStars()} / ${LEVELS.length * MAX_STARS}`]);
  const title = logo(app);
  root.append(
    el("main", { class: "screen home" }, [
      el("div", { class: "ambient-wheel", attrs: { "aria-hidden": "true" } }),
      el("header", { class: "home-top" }, [total]),
      el("div", { class: "home-center" }, [title.node, el("p", { class: "tagline", text: "Hitung kuncinya, isi huruf aslinya, jadi agen andalan!" }), menu]),
    ]),
  );
  play.focus();
  return () => title.timers.forEach((timer) => window.clearTimeout(timer));
};
