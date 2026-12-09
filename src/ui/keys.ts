import type { App, Route } from "../app.ts";

/** Esc goes back to `route`; returns the cleanup that removes the listener. */
export function escapeTo(app: App, route: Route): () => void {
  const onKey = (event: KeyboardEvent): void => {
    if (event.key === "Escape") app.go(route);
  };
  document.addEventListener("keydown", onKey);
  return () => document.removeEventListener("keydown", onKey);
}
