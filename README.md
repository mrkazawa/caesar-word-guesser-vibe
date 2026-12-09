# Tebak Kata

A code-breaking puzzle about the Caesar cipher. An intercepted message
arrives encrypted: every letter shifted along the alphabet by a key. Under
each cipher letter is an empty slot, and the player types the plain letter
into it, played as a cryptogram: a right letter fills every slot with the
same cipher letter, a wrong one is a mistake. Nothing decodes by itself;
how much help the player gets (the key, a table, a bare alphabet to count
on, or only a leaked letter and the letter counts) is the difficulty.
No mistakes wins three stars.

Live: https://caesar-word-guesser-vibe.vercel.app, deployed by Vercel from
`master` (see `~/game/vercel/CLAUDE.md`).

## Features

- Type the plain letters: tap a slot (or use `←`/`→`), type on the on-screen
  A–Z keyboard or a real one; typing moves to the next empty slot and
  Backspace clears a wrong letter. Letters already tried wrong for a slot
  are struck out on the keyboard and don't count twice.
- 32 levels in three difficulty tabs, Mudah (8) → Sedang (16) → Sulit (8),
  each with its star total; *Pilih Level* opens on the tab of the next
  level, and the Mudah / Sedang / Sulit badge shows on every level card, in
  the game header and on the results. Levels still unlock one at a time.
  The 4 chapters sit whole inside the tabs, and their help shrinks as they go:
  - *Tabel Sandi* (Mudah): the key and a full plain-to-cipher table, with a
    few cells left as "?" to count out in later levels; tutorial 1-1 and 1-2
    coach typing a letter and the cryptogram rule.
  - *Hitung Geser* (Sedang): the key but no table; count the shift on a
    bare alphabet strip (tap a letter, step the marker with ◀ ▶).
    Backward keys and ROT13.
  - *Huruf Bocoran* (Sedang): the key is hidden, but a letter or a word has leaked
    (a crib); count from it to find the key. Longer phrases.
  - *Analisis Frekuensi* (Sulit): no key, no strip, three lives; the
    letter-count chart (in Indonesian, A is the most common letter), ending
    with two two-key levels where each key has its own leaked letter.
  Messages are Indonesian IT and security words and phrases, and each level
  ends with a *Tahukah kamu?* fact and an *Apa yang kamu pelajari* card.
- Stars: every wrong letter and every hint (*Petunjuk*, which fills one
  slot) is one mistake. ★★★ with none, ★★ with at most 2 (the par),
  ★ for any solved message; a round with lives that runs out scores nothing.
  The HUD shows `Kesalahan x/2`, the stars still reachable, and the lives.
- *Tantangan*: pick Mudah, Sedang or Sulit (default Sedang) and 1, 2, 3 or
  5 minutes. Rounds are fresh seeded messages with that difficulty's help;
  the tier rises every two solved messages (short words, long words, short
  phrases, long phrases). Each message scores `100 × stars + 50 × tier`;
  *Lewati* costs 5 seconds; a Sulit message lost on lives scores 0 and shows
  its answer. Top 10 per difficulty and duration in `localStorage`, runs
  scoring 0 aren't recorded, personal bests, and a password-protected reset.
- Built for phones first: no text under 16px; the keyboard is docked under
  a board that scrolls on its own, so it never covers a slot.
- Settings: sound, reduce motion, reset progress.
- Keyboard: `A`–`Z` type, `Backspace` erase, `←`/`→` move between empty
  slots, `1` hint, `2` restart (levels) or skip (challenge), `Esc` back.
- Progress lives in `localStorage` (`tebak-kata:v1`, scores in
  `tebak-kata:challenge:v1`). No backend. Saves from the wheel version keep
  their stars and times (level ids are unchanged); its move counts and
  tutorial flags are dropped, and its challenge boards become the Sedang
  boards. Grouping the chapters into difficulty tabs kept every level id
  and the play order, so chapter-tab saves load unchanged, and old
  `#/level/2` bookmarks open that chapter's tab. The original version's
  leaderboard, school and phone entries are
  deleted on first load; only the remembered name is kept.

## Develop

```bash
npm ci --prefer-offline
npm run dev                     # local dev server
npm run lint                    # oxlint, with the clean-code size limits
npx vitest run --maxWorkers=4   # cipher, puzzle rules, stars, every level, challenge, storage
npm run build                   # type-check + production build to dist/
npm run levels                  # regenerate src/data/levels.json
```

## How the levels are made

`src/data/chapter1.ts` … `chapter4.ts` hold each chapter's difficulty tab
and the hand-written messages,
keys, leaked letters, table blanks, facts, tutorial steps and "what you
learned" texts. `src/data/levelset.ts` turns each into a level
(`src/core/build.ts`): it encrypts the message and checks it is fair. For
every key, `src/core/keys.ts` lists the keys still possible from what the
level shows: the printed key; else every leaked letter on that key; else
the chart's "the one tallest bar is an A". A level is built only if that
leaves exactly its real key, and only if the clues don't already fill the
whole message. The tests then play every level and thousands of challenge
rounds by that reasoning alone and expect ★★★. The output is committed as
`src/data/levels.json`.

## Layout

```
src/core/      cipher, letter frequencies, key deduction, puzzle rules, levels, challenge generator and run tally (no DOM)
src/data/      chapters, challenge word lists, generated levels.json
src/ui/        screens (home, level select, game, challenge, scores, how-to) and widgets (message, keyboard, table and strip, chart, HUD)
src/styles/    design tokens and type scale, screens, game, how-to, overlays, challenge
tests/         vitest suites
```
