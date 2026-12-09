// Generates src/data/levels.json from src/data/levelset.ts. Levels are
// committed, so builds are fast and every player gets the same puzzles.
import { writeFileSync } from "node:fs";
import { runnerImport } from "vite";

const OUTPUT = "src/data/levels.json";

async function main() {
  const { module: levelset } = await runnerImport("/src/data/levelset.ts");
  const levels = levelset.buildLevels();
  writeFileSync(OUTPUT, `${JSON.stringify(levels, null, 1)}\n`);
  for (const level of levels) {
    const help = [level.tools.showKey ? "key" : "", level.tools.aid, level.tools.frequency ? "freq" : "", level.tools.lives ? `${level.tools.lives} lives` : ""].filter(Boolean).join("+");
    console.log(`${level.id.padEnd(4)} keys ${level.keys.join(",").padEnd(6)} ${help.padEnd(22)} ${level.cipher}`);
  }
  console.log(`${levels.length} levels -> ${OUTPUT}`);
}

await main();
