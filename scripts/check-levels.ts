import { readFileSync, writeFileSync } from "node:fs";
import { levels } from "../src/game/levels.ts";
import { solve } from "./solve.ts";

const pars = Object.fromEntries(
  levels.map((level) => {
    const solution = solve(level);
    if (!solution) throw new Error(`Unsolvable level: ${level.name}`);
    console.log(`${level.name}: par ${solution.length}`);
    return [level.id, solution.length];
  }),
);

const file = new URL("../src/game/pars.json", import.meta.url);
const output = JSON.stringify(pars, null, 2) + "\n";
if (process.argv.includes("--write")) {
  writeFileSync(file, output);
} else if (readFileSync(file, "utf8").replaceAll("\r\n", "\n") !== output) {
  throw new Error("Par data changed. Run npm run check:levels -- --write.");
}
