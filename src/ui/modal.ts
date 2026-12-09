import { el } from "./dom.ts";

/**
 * A sheet ignores clicks on its buttons this long after opening: its buttons
 * sit where the game's controls were, and a key or tap meant for the screen
 * behind (or for the sheet before it) must not answer this one.
 */
export const MODAL_TAP_GUARD_MS = 400;

export interface ModalAction {
  readonly label: string;
  readonly kind?: "primary" | "ghost" | "danger";
  readonly icon?: string;
  readonly run: () => void;
}

export interface ModalOptions {
  readonly title: string;
  readonly body?: Node[];
  readonly actions: readonly ModalAction[];
  /** Called when dismissed with Escape or the backdrop; omit to require an action. */
  readonly onDismiss?: () => void;
  readonly className?: string;
}

/** One of the sheet's buttons; it closes the sheet, then runs its action, once the sheet is ready. */
function actionButton(action: ModalAction, ready: () => boolean, close: () => void): HTMLButtonElement {
  const button = el("button", { class: `btn ${action.kind ?? "ghost"}`, attrs: { type: "button" }, html: action.icon ?? "" }, [action.label]);
  button.addEventListener("click", () => {
    if (!ready()) return;
    close();
    action.run();
  });
  return button;
}

/** A centred sheet over a dimmed backdrop. Returns a function that closes it. */
export function openModal(options: ModalOptions): () => void {
  const actions = el("div", { class: "modal-actions" });
  const sheet = el("div", { class: `modal ${options.className ?? ""}`, attrs: { role: "dialog", "aria-modal": "true", "aria-label": options.title } }, [
    el("h2", { class: "modal-title", text: options.title }),
    ...(options.body ?? []),
    actions,
  ]);
  const backdrop = el("div", { class: "modal-backdrop" }, [sheet]);
  const previousFocus = document.activeElement as HTMLElement | null;
  const openedAt = performance.now();

  const close = (): void => {
    document.removeEventListener("keydown", onKey, true);
    backdrop.classList.add("closing");
    backdrop.addEventListener("animationend", () => backdrop.remove(), { once: true });
    previousFocus?.focus?.();
  };
  /**
   * Captured at the document so the screen behind (Esc = back, game keys)
   * never sees a key while the sheet is open. Keys aimed inside the sheet
   * still reach their target, e.g. Enter in the password field, and are
   * stopped on their way back up by the backdrop's own listener.
   */
  function onKey(event: KeyboardEvent): void {
    // Navigation can tear the sheet down without close(); a detached sheet must not keep swallowing keys.
    if (!backdrop.isConnected) {
      document.removeEventListener("keydown", onKey, true);
      return;
    }
    if (event.key === "Escape") {
      event.stopPropagation();
      if (!options.onDismiss) return;
      close();
      options.onDismiss();
      return;
    }
    if (!backdrop.contains(event.target as Node)) event.stopPropagation();
  }

  actions.append(...options.actions.map((action) => actionButton(action, () => performance.now() - openedAt >= MODAL_TAP_GUARD_MS, close)));
  backdrop.addEventListener("click", (event) => {
    if (event.target !== backdrop || !options.onDismiss) return;
    close();
    options.onDismiss();
  });
  backdrop.addEventListener("keydown", (event) => event.stopPropagation());
  document.addEventListener("keydown", onKey, true);
  document.body.append(backdrop);
  // Focus the safe choice: the primary action, else a plain one ("Batal"), never a destructive button.
  (actions.querySelector(".btn.primary") ?? actions.querySelector(".btn.ghost") ?? actions.querySelector(".btn"))?.setAttribute("autofocus", "");
  (actions.querySelector<HTMLElement>("[autofocus]"))?.focus();
  return close;
}
