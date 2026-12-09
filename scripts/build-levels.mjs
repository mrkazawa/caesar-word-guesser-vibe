// Generates src/data/levels.json from src/data/levelset.ts. Levels are
// committed, so builds are fast and every player gets the same puzzles.
import { writeFileSync } from "node:fs";
import { runnerImport } from "vite";

const OUTPUT = "src/data/levels.json";

async function main() {
  const { module: levelset } = await runnerImport("/src/data/levelset.ts");
  const { module: build } = await runnerImport("/src/core/build.ts");
  const levels = levelset.buildLevels();
  writeFileSync(OUTPUT, `${JSON.stringify(levels, null, 1)}\n`);
  for (const level of levels) {
    const how = build.deductions(level).join("+");
    console.log(`${level.id.padEnd(4)} keys ${level.keys.join(",").padEnd(6)} par ${String(level.par).padStart(2)}  ${how.padEnd(20)} ${level.cipher}`);
  }
  console.log(`${levels.length} levels -> ${OUTPUT}`);
}

await main();
