/** How much help the player gets: the key and a full table, the key alone, or neither. */
export const DIFFICULTIES = ["mudah", "sedang", "sulit"] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export const DEFAULT_DIFFICULTY: Difficulty = "sedang";

export const DIFFICULTY_LABEL: Readonly<Record<Difficulty, string>> = { mudah: "Mudah", sedang: "Sedang", sulit: "Sulit" };

export function isDifficulty(value: unknown): value is Difficulty {
  return DIFFICULTIES.some((difficulty) => difficulty === value);
}
