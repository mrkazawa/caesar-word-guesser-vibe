/** The slice of localStorage the game uses, so tests can pass an in-memory one. */
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

export function memoryStore(): KeyValueStore {
  const values = new Map<string, string>();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => void values.set(key, value),
    removeItem: (key) => void values.delete(key),
  };
}

/** The browser's localStorage, or memory where there is none (tests, private modes that block it). */
export function browserStore(): KeyValueStore {
  try {
    if (typeof localStorage !== "undefined") return localStorage;
  } catch (error) {
    console.warn("Tebak Kata: localStorage unavailable, progress won't persist", error);
  }
  return memoryStore();
}

/** Reads a JSON value; corrupt data is logged and replaced by `fallback`. */
export function readJson<T>(store: KeyValueStore, key: string, fallback: T): T {
  try {
    const raw = store.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch (error) {
    console.warn(`Tebak Kata: saved data "${key}" unreadable, starting fresh`, error);
    return fallback;
  }
}

export function writeJson(store: KeyValueStore, key: string, value: unknown): void {
  try {
    store.setItem(key, JSON.stringify(value));
  } catch (error) {
    console.warn(`Tebak Kata: could not save "${key}"`, error);
  }
}
