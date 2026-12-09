import type { App } from "../app.ts";
import type { Settings } from "../progress.ts";
import { el } from "./dom.ts";
import { openModal } from "./modal.ts";

interface Toggle {
  readonly key: keyof Settings;
  readonly label: string;
  readonly hint: string;
}

const TOGGLES: readonly Toggle[] = [
  { key: "sound", label: "Suara", hint: "Bunyi huruf, salah ketik, dan nada saat pesan terbuka" },
  { key: "reduceMotion", label: "Kurangi animasi", hint: "Huruf langsung muncul tanpa animasi" },
];

/** Applies settings that live on the page itself rather than in a screen. */
export function applySettings(app: App): void {
  const { settings } = app.progress;
  document.documentElement.classList.toggle("reduce-motion", settings.reduceMotion);
  app.sound.enabled = settings.sound;
}

function toggleRow(app: App, toggle: Toggle): HTMLElement {
  const input = el("input", { class: "switch", attrs: { type: "checkbox", role: "switch" } });
  input.checked = app.progress.settings[toggle.key];
  input.addEventListener("change", () => {
    app.progress.updateSettings({ [toggle.key]: input.checked });
    applySettings(app);
  });
  return el("label", { class: "setting" }, [el("span", { class: "setting-text" }, [el("strong", { text: toggle.label }), el("small", { text: toggle.hint })]), input]);
}

function confirmReset(app: App): void {
  openModal({
    title: "Reset progres?",
    body: [el("p", { class: "modal-text", text: "Semua bintang, rekor kesalahan dan waktu di perangkat ini akan dihapus. Tidak bisa dibatalkan." })],
    actions: [
      {
        label: "Ya, reset",
        kind: "danger",
        run: () => {
          app.progress.reset();
          app.go({ name: "home" });
        },
      },
      { label: "Batal", run: () => openSettings(app) },
    ],
    onDismiss: () => undefined,
  });
}

export function openSettings(app: App): void {
  const reset = el("button", { class: "link-danger", text: "Reset progres", attrs: { type: "button" } });
  const close = openModal({
    title: "Pengaturan",
    className: "settings",
    body: [...TOGGLES.map((toggle) => toggleRow(app, toggle)), reset],
    actions: [{ label: "Selesai", kind: "primary", run: () => undefined }],
    onDismiss: () => undefined,
  });
  reset.addEventListener("click", () => {
    close();
    confirmReset(app);
  });
}
