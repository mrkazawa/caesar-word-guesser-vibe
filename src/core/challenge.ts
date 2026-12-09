import { makeLevel } from "./build.ts";
import { ALPHABET_SIZE, encrypt, wheelsOfLetters } from "./caesar.ts";
import type { Difficulty } from "./difficulty.ts";
import { keyCandidates } from "./keys.ts";
import { MAX_STARS, SULIT_LIVES, type Crib, type Level, type Tools } from "./level.ts";
import { pick, seededRng, shuffled, type Rng } from "./rng.ts";
import { LONG_PHRASES, LONG_WORDS, SHORT_PHRASES, SHORT_WORDS } from "../data/words.ts";

/** Challenge durations offered, in seconds. */
export const CHALLENGE_DURATIONS = [60, 120, 180, 300] as const;
export type ChallengeDuration = (typeof CHALLENGE_DURATIONS)[number];

/** Messages grow from short words to long phrases; the help stays the difficulty's. */
export const TIERS: readonly (readonly string[])[] = [SHORT_WORDS, LONG_WORDS, SHORT_PHRASES, LONG_PHRASES];
/** How many table cells Mudah leaves blank, per tier. */
const MUDAH_BLANKS = [0, 1, 2, 3] as const;
/** Sulit shows the letter chart from this tier on: phrases are long enough for it to mean something. */
const FIRST_PHRASE_TIER = 2;
export const SOLVED_PER_TIER = 2;
const SEED_SPREAD = 1_000_003;

/** Points per star, plus a bonus for each tier of difficulty. */
export const POINTS_PER_STAR = 100;
export const POINTS_PER_TIER = 50;

/** The tier rises every two solved rounds (skips and lost rounds don't count) and stops at the last. */
export function tierFor(solved: number): number {
  return Math.min(TIERS.length - 1, Math.floor(solved / SOLVED_PER_TIER));
}

export function pointsFor(stars: number, tier: number): number {
  if (stars <= 0) return 0;
  return Math.min(stars, MAX_STARS) * POINTS_PER_STAR + tier * POINTS_PER_TIER;
}

/** What each difficulty shows: Mudah the key and table, Sedang the key and a bare strip, Sulit only clues and three lives. */
export function toolsFor(difficulty: Difficulty, tier: number): Tools {
  if (difficulty === "mudah") return { showKey: true, aid: "table", frequency: false, lives: 0 };
  if (difficulty === "sedang") return { showKey: true, aid: "strip", frequency: false, lives: 0 };
  return { showKey: false, aid: "none", frequency: tier >= FIRST_PHRASE_TIER, lives: SULIT_LIVES };
}

/** A non-zero key, so the message never starts out readable. */
function randomKey(rng: Rng): number {
  return 1 + Math.floor(rng() * (ALPHABET_SIZE - 1));
}

/** Sulit: one known letter on any wheel the chart alone can't pin down. */
function cribsFor(rng: Rng, base: Omit<Level, "cribs">): Crib[] {
  if (base.tools.showKey) return [];
  const wheelAt = wheelsOfLetters(base.plain, base.keys.length);
  return base.keys.flatMap((key, wheel) => {
    const fromChart = keyCandidates({ ...base, cribs: [] }, wheel);
    if (base.tools.frequency && fromChart.length === 1 && fromChart[0] === key) return [];
    const at = pick(rng, wheelAt.flatMap((w, i) => (w === wheel ? [i] : [])));
    return [{ at, text: base.plain[at] }];
  });
}

function blanksFor(rng: Rng, plain: string, difficulty: Difficulty, tier: number): string[] {
  if (difficulty !== "mudah") return [];
  const letters = [...new Set(plain.replaceAll(" ", ""))];
  return shuffled(rng, letters).slice(0, MUDAH_BLANKS[tier]);
}

/** A fresh round for a run that has solved `solved` rounds, sized to its tier and helped as its difficulty says. */
export function makeChallengeLevel(rng: Rng, difficulty: Difficulty, solved: number, round: number): Level {
  const tier = tierFor(solved);
  const local = seededRng(Math.floor(rng() * SEED_SPREAD));
  const plain = pick(local, TIERS[tier]);
  const keys = [randomKey(local)];
  const tools = toolsFor(difficulty, tier);
  const spec = { id: `T${round + 1}`, chapter: -1, number: round + 1, title: `Pesan ${round + 1}`, plain, keys, tools };
  const probe = makeLevelUnchecked(spec);
  return makeLevel({ ...spec, cribs: cribsFor(local, probe), blanks: blanksFor(local, plain, difficulty, tier) });
}

/** The level's shape before clues are chosen, so the chart can be read. */
function makeLevelUnchecked(spec: Pick<Level, "id" | "chapter" | "number" | "title" | "plain" | "keys" | "tools">): Omit<Level, "cribs"> {
  return { ...spec, cipher: encrypt(spec.plain, spec.keys), blanks: [], fact: "", learn: "" };
}
