import type { App, Screen } from "../app.ts";
import { POINTS_PER_STAR, POINTS_PER_TIER, SOLVED_PER_TIER, type ChallengeDuration } from "../core/challenge.ts";
import { SKIP_PENALTY_MS } from "../core/run.ts";
import type { Difficulty } from "../core/difficulty.ts";
import { MAX_NAME_LENGTH, TOP_SCORES } from "../leaderboard.ts";
import { boardRows, formatScore } from "./boardModel.ts";
import { compactBoard, emptyBoard } from "./boardView.ts";
import { rememberChoice, rememberedDifficulty, rememberedDuration } from "./challengeChoice.ts";
import { ICONS, el, iconButton } from "./dom.ts";
import { escapeTo } from "./keys.ts";
import { boardLabel, difficultyChips, durationChips } from "./leaderboardView.ts";

const MS_PER_SECOND = 1000;

/** What each difficulty gives, said in one line under the choice. */
export const DIFFICULTY_HELP: Readonly<Record<Difficulty, string>> = {
  mudah: "Kunci + tabel sandi lengkap. Tinggal cari hurufnya.",
  sedang: "Kunci ada, tabel tidak. Hitung sendiri gesernya.",
  sulit: "Kunci rahasia, cuma 1 huruf bocoran atau grafik huruf. 3 nyawa per pesan.",
};

function rules(): HTMLElement {
  const items = [
    "Buka pesan sebanyak mungkin sebelum waktu habis.",
    `Skor per pesan: ${POINTS_PER_STAR} per bintang + ${POINTS_PER_TIER} × tingkat.`,
    `Tiap ${SOLVED_PER_TIER} pesan terbuka, pesannya makin panjang: kata, lalu kalimat.`,
    `Buntu? Lewati (tombol 2), tapi waktumu terpotong ${SKIP_PENALTY_MS / MS_PER_SECOND} detik.`,
  ];
  return el("ul", { class: "rules" }, items.map((text) => el("li", { text })));
}

interface SetupState {
  difficulty: Difficulty;
  duration: ChallengeDuration;
}

function personalBestText(app: App, state: SetupState, name: string): string {
  const personal = app.leaderboard.personalBest(name, state.difficulty, state.duration);
  if (personal === undefined) return "Belum ada skor terbaik untuk nama ini.";
  return `Skor terbaikmu (${boardLabel(state.difficulty, state.duration)}): ${formatScore(personal)}`;
}

/** The chosen board's top 10, padded with empty slots so the card keeps its shape. */
function boardPreview(app: App, state: SetupState, name: string): HTMLElement[] {
  const entries = app.leaderboard.top(state.difficulty, state.duration);
  const title = el("h2", { class: "board-title", html: ICONS.trophy }, [`10 Besar · ${boardLabel(state.difficulty, state.duration)}`]);
  const list = entries.length === 0 ? emptyBoard(boardLabel(state.difficulty, state.duration)) : compactBoard(boardRows(entries, { playerName: name, slots: TOP_SCORES }));
  return [title, list];
}

/** The live controls and texts the setup cards hold. */
interface SetupParts {
  readonly difficulty: HTMLElement;
  readonly duration: HTMLElement;
  readonly name: HTMLElement;
  readonly help: HTMLElement;
  readonly best: HTMLElement;
}

function cards(parts: SetupParts): HTMLElement[] {
  return [
    el("section", { class: "setup-card setup-intro" }, [el("h2", { class: "setup-title", html: ICONS.bolt }, ["Lawan waktu"]), rules()]),
    el("section", { class: "setup-card setup-difficulty" }, [el("h3", { class: "field-label", text: "Tingkat kesulitan" }), parts.difficulty, parts.help]),
    el("section", { class: "setup-card setup-options" }, [
      el("h3", { class: "field-label", text: "Lama waktu" }),
      parts.duration,
      el("label", { class: "field-label", text: "Namamu (maks. 16 huruf)", attrs: { for: "player-name" } }),
      parts.name,
      parts.best,
    ]),
  ];
}

/** Pick a difficulty, a time and a name, see your best and the top scores for that pair, then start. */
export const challengeSetupScreen: Screen = (app, root) => {
  const state: SetupState = { difficulty: rememberedDifficulty(), duration: rememberedDuration() };
  const help = el("p", { class: "difficulty-help" });
  const best = el("p", { class: "personal-best", attrs: { "aria-live": "polite" } });
  const preview = el("div", { class: "board-preview" });
  const name = el("input", { class: "name-input", attrs: { id: "player-name", type: "text", maxlength: String(MAX_NAME_LENGTH), autocomplete: "nickname" } });
  name.value = app.leaderboard.playerName;

  const render = (): void => {
    help.textContent = DIFFICULTY_HELP[state.difficulty];
    best.textContent = personalBestText(app, state, name.value);
    preview.replaceChildren(...boardPreview(app, state, name.value));
  };
  name.addEventListener("input", render);
  const difficulty = difficultyChips(state.difficulty, (picked) => ((state.difficulty = picked), render()), "radio");
  const duration = durationChips(state.duration, (picked) => ((state.duration = picked), render()), "radio");
  render();

  const start = el("button", { class: "btn primary big", attrs: { type: "button" }, html: ICONS.bolt }, ["Mulai"]);
  start.addEventListener("click", () => {
    app.leaderboard.setPlayerName(name.value);
    rememberChoice(state.difficulty, state.duration);
    app.go({ name: "challenge-play", difficulty: state.difficulty, duration: state.duration });
  });
  const fullBoard = el("button", { class: "btn ghost", attrs: { type: "button" }, html: ICONS.trophy, on: { click: () => app.go({ name: "scores", difficulty: state.difficulty, duration: state.duration }) } }, ["Papan Skor"]);

  root.append(
    el("main", { class: "screen setup-screen" }, [
      el("header", { class: "topbar" }, [iconButton(ICONS.back, "Beranda (Esc)", () => app.go({ name: "home" })), el("div", { class: "topbar-title" }, [el("strong", { text: "Tantangan" })]), el("span")]),
      ...cards({ difficulty, duration, name, help, best }),
      el("div", { class: "setup-start" }, [start]),
      el("section", { class: "setup-card setup-board" }, [preview, fullBoard]),
    ]),
  );
  start.focus();
  return escapeTo(app, { name: "home" });
};
