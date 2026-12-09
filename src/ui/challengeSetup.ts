import type { Screen } from "../app.ts";
import { CHALLENGE_DURATIONS, POINTS_PER_STAR, POINTS_PER_TIER, SOLVED_PER_TIER, type ChallengeDuration } from "../core/challenge.ts";
import { MAX_NAME_LENGTH } from "../leaderboard.ts";
import { SKIP_PENALTY_MS } from "../core/run.ts";
import { browserStore } from "../storage.ts";
import { ICONS, el, formatClock, iconButton } from "./dom.ts";
import { escapeTo } from "./keys.ts";
import { leaderboardList } from "./leaderboardView.ts";

const DEFAULT_DURATION: ChallengeDuration = 120;
const MS_PER_SECOND = 1000;
const LAST_DURATION_KEY = "tebak-kata:challenge:duration";

function rememberedDuration(): ChallengeDuration {
  const saved = Number(browserStore().getItem(LAST_DURATION_KEY));
  return CHALLENGE_DURATIONS.find((duration) => duration === saved) ?? DEFAULT_DURATION;
}

function rememberDuration(duration: ChallengeDuration): void {
  try {
    browserStore().setItem(LAST_DURATION_KEY, String(duration));
  } catch (error) {
    console.warn("Tebak Kata: could not save the challenge duration", error);
  }
}

function rules(): HTMLElement {
  const items = [
    "Buka pesan sebanyak mungkin sebelum waktu habis.",
    `Skor per pesan: ${POINTS_PER_STAR} per bintang + ${POINTS_PER_TIER} × tingkat.`,
    `Tiap ${SOLVED_PER_TIER} pesan terbuka, tingkatnya naik: kalimat, lalu dua roda.`,
    `Buntu? Lewati (S), tapi waktumu terpotong ${SKIP_PENALTY_MS / MS_PER_SECOND} detik.`,
  ];
  return el("ul", { class: "rules" }, items.map((text) => el("li", { text })));
}

/** Pick a time and a name, see the top 10 and your best for that time, then start. */
export const challengeSetupScreen: Screen = (app, root) => {
  let duration = rememberedDuration();
  const board = el("div", { class: "board-slot" });
  const chips = el("div", { class: "duration-chips", attrs: { role: "radiogroup", "aria-label": "Durasi" } });
  const personal = el("p", { class: "personal-best" });
  const name = el("input", { class: "name-input", attrs: { type: "text", maxlength: String(MAX_NAME_LENGTH), "aria-label": "Namamu", autocomplete: "nickname" } });
  name.value = app.leaderboard.playerName;

  const showPersonal = (): void => {
    const best = app.leaderboard.personalBest(name.value, duration);
    personal.textContent = best === undefined ? "Belum ada skor terbaik untuk nama ini." : `Skor terbaikmu (${formatClock(duration * MS_PER_SECOND)}): ${best.toLocaleString("id-ID")}`;
  };
  const render = (): void => {
    chips.replaceChildren(
      ...CHALLENGE_DURATIONS.map((seconds) =>
        el("button", {
          class: `duration-chip${seconds === duration ? " selected" : ""}`,
          text: formatClock(seconds * MS_PER_SECOND),
          attrs: { type: "button", role: "radio", "aria-checked": String(seconds === duration) },
          on: { click: () => ((duration = seconds), render()) },
        }),
      ),
    );
    board.replaceChildren(el("h3", { class: "board-title", html: ICONS.trophy }, [`10 Besar · ${formatClock(duration * MS_PER_SECOND)}`]), leaderboardList(app.leaderboard.top(duration)));
    showPersonal();
  };
  name.addEventListener("input", showPersonal);
  render();

  const start = el("button", { class: "btn primary big", attrs: { type: "button" }, html: ICONS.bolt }, ["Mulai"]);
  start.addEventListener("click", () => {
    app.leaderboard.setPlayerName(name.value);
    rememberDuration(duration);
    app.go({ name: "challenge-play", duration });
  });
  const scores = el("button", { class: "btn ghost small", attrs: { type: "button" }, html: ICONS.scores, on: { click: () => app.go({ name: "scores", duration }) } }, ["Papan Skor"]);

  root.append(
    el("main", { class: "screen challenge-setup" }, [
      el("header", { class: "topbar" }, [iconButton(ICONS.back, "Beranda (Esc)", () => app.go({ name: "home" })), el("div", { class: "topbar-title" }, [el("strong", { text: "Tantangan" })]), el("span")]),
      el("section", { class: "setup-card" }, [
        el("h2", { class: "setup-title", html: ICONS.bolt }, ["Lawan waktu"]),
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
