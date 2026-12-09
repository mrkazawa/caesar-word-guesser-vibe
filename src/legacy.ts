import type { KeyValueStore } from "./storage.ts";

/**
 * Keys the old single-page Tebak Kata wrote. The leaderboard held players'
 * names, schools and phone numbers, and the last two keys a school and a
 * phone number: personal data the game no longer collects, so it is deleted
 * rather than migrated.
 */
const LEGACY_PERSONAL_KEYS = ["leaderboard", "lastPhone", "lastSchool"] as const;
/** The old game's remembered name, the one piece carried over. */
const LEGACY_NAME_KEY = "lastUsername";

/**
 * Deletes the old game's personal data and returns its remembered player
 * name (if any), which is removed too once handed over.
 */
export function takeLegacyName(store: KeyValueStore): string | undefined {
  for (const key of LEGACY_PERSONAL_KEYS) store.removeItem(key);
  const name = store.getItem(LEGACY_NAME_KEY);
  store.removeItem(LEGACY_NAME_KEY);
  return name?.trim() ? name : undefined;
}
