/**
 * Builds every level from the hand-written chapters: encrypts each message,
 * checks every wheel can be reasoned out, and solves for par. Run offline by
 * `npm run levels`, which writes src/data/levels.json.
 */
import { makeLevel } from "../core/build.ts";
import type { Level } from "../core/level.ts";
import { CHAPTERS } from "./chapters.ts";

export function buildLevels(): Level[] {
  return CHAPTERS.flatMap((chapter, chapterIndex) =>
    chapter.levels.map((authored, i) =>
      makeLevel({
        id: `${chapterIndex + 1}-${i + 1}`,
        chapter: chapterIndex,
        number: i + 1,
        tools: chapter.tools,
        ...authored,
      }),
    ),
  );
}
