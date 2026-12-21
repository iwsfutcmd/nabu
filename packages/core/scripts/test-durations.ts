/**
 * Writes test/sharding/durations.json, each test file's time, from Vitest's output (the core jobs' logs of a CI
 * run: `gh run view <run> --log`, or a local `vitest run`), read from stdin. Run when a file's time has moved a
 * lot (a shard far longer than the others):
 *   gh run view <run> --log | node packages/core/scripts/test-durations.ts
 */
import { readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";

const OUT = resolve(import.meta.dirname, "../test/sharding/durations.json");
const line = /[✓×] (test\/\S+\.test\.ts) \(\d+ tests?[^)]*\) (\d+)ms/u;
const times: Record<string, number> = {};
for (const text of readFileSync(0, "utf8").split("\n")) {
  const m = line.exec(text);
  if (m?.[1] !== undefined && m[2] !== undefined) times[m[1]] = Math.max(times[m[1]] ?? 0, Number(m[2]));
}
if (Object.keys(times).length === 0) throw new Error("no Vitest file lines on stdin");
const sorted = Object.fromEntries(Object.entries(times).sort(([a], [b]) => (a < b ? -1 : 1)));
writeFileSync(OUT, `${JSON.stringify(sorted, null, 2)}\n`);
process.stdout.write(`${Object.keys(sorted).length} files written to ${OUT}\n`);
