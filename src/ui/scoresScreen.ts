import type { App, Screen } from "../app.ts";
import type { ChallengeDuration } from "../core/challenge.ts";
import type { Difficulty } from "../core/difficulty.ts";
import { TOP_SCORES, isResetPassword } from "../leaderboard.ts";
import { boardRows, formatScore } from "./boardModel.ts";
import { emptyBoard, fullBoard } from "./boardView.ts";
import { rememberChoice } from "./challengeChoice.ts";
import { ICONS, el, iconButton } from "./dom.ts";
import { escapeTo } from "./keys.ts";
import { boardLabel, difficultyChips, durationChips } from "./leaderboardView.ts";
import { openModal } from "./modal.ts";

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

/** The board's heading line: which board, and the player's own best on it. */
function boardHead(app: App, choice: BoardChoice): HTMLElement {
  const { difficulty, duration } = choice;
  const best = app.leaderboard.personalBest(app.leaderboard.playerName, difficulty, duration);
  const head = el("div", { class: "board-head" }, [el("h2", { class: "board-title", html: ICONS.trophy, attrs: { id: "board-title" } }, [`10 Besar · ${boardLabel(difficulty, duration)}`])]);
  if (best !== undefined) head.append(el("p", { class: "board-best" }, ["Terbaikmu ", el("strong", { text: formatScore(best) })]));
  return head;
}

function boardContent(app: App, choice: BoardChoice): HTMLElement {
  const { difficulty, duration } = choice;
  const entries = app.leaderboard.top(difficulty, duration);
  if (entries.length > 0) return fullBoard(boardRows(entries, { playerName: app.leaderboard.playerName, slots: TOP_SCORES }));
  const play = (): void => {
    rememberChoice(difficulty, duration);
    app.go({ name: "challenge" });
  };
  const cta = el("button", { class: "btn primary", attrs: { type: "button" }, html: ICONS.bolt, on: { click: play } }, ["Main Tantangan"]);
  return emptyBoard(boardLabel(difficulty, duration), cta);
}

function boardFoot(app: App, choice: BoardChoice): HTMLElement {
  const reset = el("button", { class: "board-reset", attrs: { type: "button" }, html: ICONS.erase, on: { click: () => openResetModal(app, choice) } }, ["Reset Papan Skor"]);
  return el("footer", { class: "board-foot" }, [el("p", { class: "board-note", text: "Skor tersimpan di perangkat ini." }), reset]);
}

/** Papan Skor: every difficulty's and duration's top 10, and the teacher's reset. */
export const scoresScreen =
  (initialDifficulty: Difficulty, initialDuration: ChallengeDuration): Screen =>
  (app, root) => {
    let difficulty = initialDifficulty;
    let duration = initialDuration;
    const card = el("section", { class: "board-card", attrs: { role: "tabpanel", "aria-labelledby": "board-title" } });
    const render = (): void => {
      const choice = { difficulty, duration };
      card.replaceChildren(boardHead(app, choice), boardContent(app, choice), boardFoot(app, choice));
    };
    const filters = el("div", { class: "board-filters" }, [
      difficultyChips(difficulty, (picked) => ((difficulty = picked), render()), "tab"),
      durationChips(duration, (picked) => ((duration = picked), render()), "tab"),
    ]);
    render();
    root.append(
      el("main", { class: "screen board-screen" }, [
        el("header", { class: "topbar" }, [iconButton(ICONS.back, "Tantangan (Esc)", () => app.go({ name: "challenge" })), el("div", { class: "topbar-title" }, [el("strong", { text: "Papan Skor" })]), el("span")]),
        filters,
        card,
      ]),
    );
    return escapeTo(app, { name: "challenge" });
  };
