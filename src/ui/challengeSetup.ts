import type { Screen } from "../app.ts";
import { CHALLENGE_DURATIONS, POINTS_PER_STAR, POINTS_PER_TIER, SOLVED_PER_TIER, type ChallengeDuration } from "../core/challenge.ts";
import { DEFAULT_DIFFICULTY, DIFFICULTIES, DIFFICULTY_LABEL, isDifficulty, type Difficulty } from "../core/difficulty.ts";
import { MAX_NAME_LENGTH } from "../leaderboard.ts";
import { SKIP_PENALTY_MS } from "../core/run.ts";
import { browserStore } from "../storage.ts";
import { ICONS, el, formatClock, iconButton } from "./dom.ts";
import { escapeTo } from "./keys.ts";
import { chipGroup, leaderboardList } from "./leaderboardView.ts";

const DEFAULT_DURATION: ChallengeDuration = 120;
const MS_PER_SECOND = 1000;
const LAST_DURATION_KEY = "tebak-kata:challenge:duration";
const LAST_DIFFICULTY_KEY = "tebak-kata:challenge:difficulty";

/** What each difficulty gives, said in one line under the choice. */
export const DIFFICULTY_HELP: Readonly<Record<Difficulty, string>> = {
  mudah: "Kunci + tabel sandi lengkap. Tinggal cari hurufnya.",
  sedang: "Kunci ada, tabel tidak. Hitung sendiri gesernya.",
  sulit: "Kunci rahasia, cuma 1 huruf bocoran atau grafik huruf. 3 nyawa per pesan.",
};

function rememberedDuration(): ChallengeDuration {
  const saved = Number(browserStore().getItem(LAST_DURATION_KEY));
  return CHALLENGE_DURATIONS.find((duration) => duration === saved) ?? DEFAULT_DURATION;
}

function rememberedDifficulty(): Difficulty {
  const saved = browserStore().getItem(LAST_DIFFICULTY_KEY);
  return isDifficulty(saved) ? saved : DEFAULT_DIFFICULTY;
}

function rememberChoice(difficulty: Difficulty, duration: ChallengeDuration): void {
  try {
    browserStore().setItem(LAST_DURATION_KEY, String(duration));
    browserStore().setItem(LAST_DIFFICULTY_KEY, difficulty);
  } catch (error) {
    console.warn("Tebak Kata: could not save the challenge choice", error);
  }
}

function rules(): HTMLElement {
  const items = [
    "Buka pesan sebanyak mungkin sebelum waktu habis.",
    `Skor per pesan: ${POINTS_PER_STAR} per bintang + ${POINTS_PER_TIER} × tingkat.`,
    `Tiap ${SOLVED_PER_TIER} pesan terbuka, pesannya makin panjang: kata, lalu kalimat.`,
    `Buntu? Lewati (tombol 2), tapi waktumu terpotong ${SKIP_PENALTY_MS / MS_PER_SECOND} detik.`,
  ];
  return el("ul", { class: "rules" }, items.map((text) => el("li", { text })));
}

/** Pick a difficulty, a time and a name, see the top 10 and your best for that pair, then start. */
export const challengeSetupScreen: Screen = (app, root) => {
  let difficulty = rememberedDifficulty();
  let duration = rememberedDuration();
  const board = el("div", { class: "board-slot" });
  const difficultySlot = el("div");
  const help = el("p", { class: "difficulty-help" });
  const chips = el("div");
  const personal = el("p", { class: "personal-best" });
  const name = el("input", { class: "name-input", attrs: { type: "text", maxlength: String(MAX_NAME_LENGTH), "aria-label": "Namamu", autocomplete: "nickname" } });
  name.value = app.leaderboard.playerName;

  const showPersonal = (): void => {
    const best = app.leaderboard.personalBest(name.value, difficulty, duration);
    personal.textContent = best === undefined ? "Belum ada skor terbaik untuk nama ini." : `Skor terbaikmu (${DIFFICULTY_LABEL[difficulty]}, ${formatClock(duration * MS_PER_SECOND)}): ${best.toLocaleString("id-ID")}`;
  };
  const render = (): void => {
    difficultySlot.replaceChildren(chipGroup({ label: "Tingkat kesulitan", options: DIFFICULTIES, selected: difficulty, text: (option) => DIFFICULTY_LABEL[option], pick: (option) => ((difficulty = option), render()) }));
    help.textContent = DIFFICULTY_HELP[difficulty];
    chips.replaceChildren(chipGroup({ label: "Durasi", options: CHALLENGE_DURATIONS, selected: duration, text: (seconds) => formatClock(seconds * MS_PER_SECOND), pick: (seconds) => ((duration = seconds), render()) }));
    board.replaceChildren(
      el("h3", { class: "board-title", html: ICONS.trophy }, [`10 Besar · ${DIFFICULTY_LABEL[difficulty]} · ${formatClock(duration * MS_PER_SECOND)}`]),
      leaderboardList(app.leaderboard.top(difficulty, duration)),
    );
    showPersonal();
  };
  name.addEventListener("input", showPersonal);
  render();

  const start = el("button", { class: "btn primary big", attrs: { type: "button" }, html: ICONS.bolt }, ["Mulai"]);
  start.addEventListener("click", () => {
    app.leaderboard.setPlayerName(name.value);
    rememberChoice(difficulty, duration);
    app.go({ name: "challenge-play", difficulty, duration });
  });
  const scores = el("button", { class: "btn ghost small", attrs: { type: "button" }, html: ICONS.scores, on: { click: () => app.go({ name: "scores", difficulty, duration }) } }, ["Papan Skor"]);

  root.append(
    el("main", { class: "screen challenge-setup" }, [
      el("header", { class: "topbar" }, [iconButton(ICONS.back, "Beranda (Esc)", () => app.go({ name: "home" })), el("div", { class: "topbar-title" }, [el("strong", { text: "Tantangan" })]), el("span")]),
      el("section", { class: "setup-card" }, [
        el("h2", { class: "setup-title", html: ICONS.bolt }, ["Lawan waktu"]),
        el("label", { class: "field-label", text: "Tingkat kesulitan" }),
        difficultySlot,
        help,
        el("label", { class: "field-label", text: "Durasi" }),
        chips,
        el("label", { class: "field-label", text: "Namamu (maks. 16 huruf)" }),
        name,
        personal,
        start,
        rules(),
      ]),
      el("section", { class: "setup-card" }, [board, scores]),
    ]),
  );
  start.focus();
  return escapeTo(app, { name: "home" });
};
