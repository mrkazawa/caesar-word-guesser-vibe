import { makeLevel, frequencyRevealsA } from "./build.ts";
import { ALPHABET_SIZE, wheelsOfLetters } from "./caesar.ts";
import { MAX_STARS, type Crib, type Level, type Tools } from "./level.ts";
import { pick, seededRng, type Rng } from "./rng.ts";
import { LONG_PHRASES, LONG_WORDS, SHORT_PHRASES, SHORT_WORDS } from "../data/words.ts";

/** Challenge durations offered, in seconds. */
export const CHALLENGE_DURATIONS = [60, 120, 180, 300] as const;
export type ChallengeDuration = (typeof CHALLENGE_DURATIONS)[number];

interface Tier {
  readonly pool: readonly string[];
  readonly wheels: number;
  /** Whether the letter-count chart is shown and a wheel whose top letter is an A may go without a crib. */
  readonly frequency: boolean;
}

/** Messages grow from single words with a clue to long two-wheel phrases. */
export const TIERS: readonly Tier[] = [
  { pool: SHORT_WORDS, wheels: 1, frequency: false },
  { pool: LONG_WORDS, wheels: 1, frequency: false },
  { pool: SHORT_PHRASES, wheels: 1, frequency: true },
  { pool: LONG_PHRASES, wheels: 1, frequency: true },
  { pool: SHORT_PHRASES, wheels: 2, frequency: true },
  { pool: LONG_PHRASES, wheels: 2, frequency: true },
];
export const SOLVED_PER_TIER = 2;
const SEED_SPREAD = 1_000_003;

/** Points per star, plus a bonus for each tier of difficulty. */
export const POINTS_PER_STAR = 100;
export const POINTS_PER_TIER = 50;

/** The tier rises every two solved rounds (skips don't count) and stops at the last. */
export function tierFor(solved: number): number {
  return Math.min(TIERS.length - 1, Math.floor(solved / SOLVED_PER_TIER));
}

export function pointsFor(stars: number, tier: number): number {
  if (stars <= 0) return 0;
  return Math.min(stars, MAX_STARS) * POINTS_PER_STAR + tier * POINTS_PER_TIER;
}

/** A non-zero key, so the message never starts out readable. */
function randomKey(rng: Rng): number {
  return 1 + Math.floor(rng() * (ALPHABET_SIZE - 1));
}

/** One known letter, at a random position, for each wheel that frequency alone can't crack. */
function cribsFor(rng: Rng, plain: string, tier: Tier): Crib[] {
  const wheelAt = wheelsOfLetters(plain, tier.wheels);
  const cribs: Crib[] = [];
  for (let wheel = 0; wheel < tier.wheels; wheel++) {
    if (tier.frequency && frequencyRevealsA(plain, wheel, tier.wheels)) continue;
    const positions = wheelAt.flatMap((w, i) => (w === wheel ? [i] : []));
    const at = pick(rng, positions);
    cribs.push({ at, text: plain[at] });
  }
  return cribs.sort((a, b) => a.at - b.at);
}

/** A fresh round for a run that has solved `solved` rounds, sized to its tier. */
export function makeChallengeLevel(rng: Rng, solved: number, round: number): Level {
  const tierIndex = tierFor(solved);
  const tier = TIERS[tierIndex];
  const local = seededRng(Math.floor(rng() * SEED_SPREAD));
  const plain = pick(local, tier.pool);
  return makeLevel({
    id: `T${round + 1}`,
    chapter: -1,
    number: round + 1,
    title: `Pesan ${round + 1}`,
    plain,
    keys: Array.from({ length: tier.wheels }, () => randomKey(local)),
    tools: { showKey: false, guess: true, frequency: tier.frequency } satisfies Tools,
    cribs: cribsFor(local, plain, tier),
  });
}
