# Tebak Kata

A code-breaking puzzle about the Caesar cipher. An intercepted message
arrives encrypted: every letter shifted along the alphabet by a secret key.
Turn the inner ring of the cipher wheel and watch every letter of the
message decode live; the moment it reads, it unlocks. Turn it notch by
notch (brute force), or reason the key out and set it in one move: pick a
cipher letter and say which letter it really is, from a known piece of the
message (a crib) or the letter counts (frequency analysis). Fewest moves
wins three stars.

Live: https://caesar-word-guesser-vibe.vercel.app, deployed by Vercel from
`master` (see `~/game/vercel/CLAUDE.md`).

## Features

- 32 levels in 4 chapters, each adding one idea: *Geser Alfabet* (the key is
  printed; turn the wheel the short way round, tutorial 1-1 and 1-2),
  *Tebak Satu Huruf* (the key is secret, part of the message is known:
  guess one letter and the wheel jumps there), *Hitung Huruf* (no clue but
  the letter-count chart: in Indonesian, A is the most common letter) and
  *Kunci Ganda* (two wheels taking turns, a two-letter Vigenère key:
  crack each wheel on its own). Messages are Indonesian IT and security
  words and phrases.
- The cipher wheel: plain alphabet on the fixed outer ring, cipher alphabet
  on the inner ring that turns. Turn it with −1/+1, the arrow keys or by
  dragging it.
- Every level ends with a *Tahukah kamu?* fact about its word and an
  *Apa yang kamu pelajari* card.
- Stars: a move is one notch or one guess; a hint costs 2. ★★★ at par (the
  fewest moves, by breadth-first search), ★★ within 2 moves of par, ★ for
  any opened message. The HUD shows moves, par and the stars still reachable.
- *Tantangan*: 1, 2, 3 or 5 minutes of fresh seeded messages; the tier rises
  every two solved messages (single words with a clue, then phrases cracked
  by frequency, then two wheels). Each opened message scores
  `100 × stars + 50 × tier`; *Lewati* costs 5 seconds. Top 10 per duration in
  `localStorage`, runs scoring 0 aren't recorded, personal bests, and a
  password-protected reset.
- Built for phones first: no text under 16px, the turn buttons stay at the
  bottom, and everything scales up on laptops and projectors.
- Settings: sound, reduce motion, reset progress.
- Keyboard: `←`/`→` turn, `A`–`Z` guess the picked letter, `1`/`2` pick a
  wheel, `H` hint, `R` restart, `S` skip (challenge), `Esc` back.
- Progress lives in `localStorage` (`tebak-kata:v1`, scores in
  `tebak-kata:challenge:v1`). No backend. The old version's leaderboard,
  school and phone entries are deleted on first load; only the remembered
  name is kept.

## Develop

```bash
npm ci --prefer-offline
npm run dev       # local dev server
npm run lint      # oxlint, with the clean-code size limits
npm test          # vitest: cipher, solver, stars, every level, challenge, storage
npm run build     # type-check + production build to dist/
npm run levels    # regenerate src/data/levels.json
```

## How the levels are made

`src/data/chapter1.ts` … `chapter4.ts` hold the hand-written messages,
keys, cribs, facts, tutorial steps and "what you learned" texts.
`src/data/levelset.ts` turns each into a level (`src/core/build.ts`): it
encrypts the message, checks that every wheel's key can be reasoned out from
what the level shows (the printed key, a crib letter on that wheel, or a
unique most-common cipher letter that is really an A), and solves for par
with a breadth-first search over wheel settings (`src/core/solver.ts`). The
solver's move list is stored and replayed by the tests. The output is
committed as `src/data/levels.json`.

## Layout

```
src/core/      cipher, letter frequencies, solver, puzzle state, levels, challenge generator and run tally (no DOM)
src/data/      chapters, challenge word lists, generated levels.json
src/ui/        screens (home, level select, game, challenge, scores, how-to) and widgets (wheel, message, pad, chart)
src/styles/    design tokens and type scale, screens, game, how-to, overlays, challenge
tests/         vitest suites
```
