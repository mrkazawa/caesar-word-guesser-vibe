import type { App, Screen } from "../app.ts";
import { CHALLENGE_DURATIONS, type ChallengeDuration } from "../core/challenge.ts";
import { DIFFICULTIES, DIFFICULTY_LABEL, type Difficulty } from "../core/difficulty.ts";
import { isResetPassword } from "../leaderboard.ts";
import { ICONS, el, formatClock, iconButton } from "./dom.ts";
import { escapeTo } from "./keys.ts";
import { chipGroup, leaderboardList } from "./leaderboardView.ts";
import { openModal } from "./modal.ts";

const MS_PER_SECOND = 1000;

interface BoardChoice {
  readonly difficulty: Difficulty;
  readonly duration: ChallengeDuration;
}

function confirmWipe(app: App, password: string, choice: BoardChoice): void {
  openModal({
    title: "Hapus semua skor?",
    body: [el("p", { class: "modal-text", text: "Papan skor untuk semua tingkat dan durasi akan dikosongkan. Progres level tidak terhapus." })],
    actions: [
      {
        label: "Hapus semua",
        kind: "danger",
        run: () => {
          app.leaderboard.reset(password);
          app.go({ name: "scores", ...choice });
        },
      },
      { label: "Batal", run: () => undefined },
    ],
    onDismiss: () => undefined,
  });
}

/** Asks for the teacher's password; a wrong one shows an inline error and keeps the sheet open. */
function openResetModal(app: App, choice: BoardChoice): void {
  const input = el("input", { class: "name-input", attrs: { type: "password", "aria-label": "Kata sandi", placeholder: "Kata sandi", autocomplete: "off" } });
  const error = el("p", { class: "form-error", attrs: { role: "alert" } });
  const submit = el("button", { class: "btn danger", attrs: { type: "button" }, text: "Lanjut" });
  const close = openModal({
    title: "Reset Papan Skor",
    className: "reset-board",
    body: [el("p", { class: "modal-text", text: "Masukkan kata sandi guru untuk menghapus papan skor." }), input, error, submit],
    actions: [{ label: "Batal", run: () => undefined }],
    onDismiss: () => undefined,
  });
  const attempt = (): void => {
    if (!isResetPassword(input.value)) {
      error.textContent = "Kata sandi salah";
      input.select();
      return;
    }
    close();
    confirmWipe(app, input.value, choice);
  };
  submit.addEventListener("click", attempt);
  input.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    // Without this, the same Enter would go on to press the confirm sheet's focused button.
    event.preventDefault();
    attempt();
  });
  input.focus();
}

/** Top 10 per difficulty and duration, with the password-protected reset. */
export const scoresScreen =
  (difficulty: Difficulty, duration: ChallengeDuration): Screen =>
  (app, root) => {
    const difficultyTabs = chipGroup({ label: "Tingkat kesulitan", options: DIFFICULTIES, selected: difficulty, text: (option) => DIFFICULTY_LABEL[option], pick: (option) => app.go({ name: "scores", difficulty: option, duration }), role: "tab" });
    const durationTabs = chipGroup({ label: "Durasi", options: CHALLENGE_DURATIONS, selected: duration, text: (seconds) => formatClock(seconds * MS_PER_SECOND), pick: (seconds) => app.go({ name: "scores", difficulty, duration: seconds }), role: "tab" });
    const reset = el("button", { class: "link-danger", text: "Reset Papan Skor", attrs: { type: "button" }, on: { click: () => openResetModal(app, { difficulty, duration }) } });
    root.append(
      el("main", { class: "screen scores" }, [
        el("header", { class: "topbar" }, [iconButton(ICONS.back, "Tantangan (Esc)", () => app.go({ name: "challenge" })), el("div", { class: "topbar-title" }, [el("strong", { text: "Papan Skor" })]), el("span")]),
        el("section", { class: "setup-card" }, [
          difficultyTabs,
          durationTabs,
          el("h3", { class: "board-title", html: ICONS.trophy }, [`10 Besar · ${DIFFICULTY_LABEL[difficulty]} · ${formatClock(duration * MS_PER_SECOND)}`]),
          leaderboardList(app.leaderboard.top(difficulty, duration)),
          reset,
        ]),
      ]),
    );
    return escapeTo(app, { name: "challenge" });
  };
