/**
 * The workspace files core-cli reads as code: its import graph from src/main.ts, as esbuild resolves it (a metafile,
 * nothing written). The pipeline's bundle stamp (pipeline/src/nabu/compiler/stamp.py) digests these instead of all
 * of packages/core/src, so a change to core the compiler never runs (the planner, the game) rebuilds no bundle
 * (#325). Third-party packages are left out: the lockfile stands for them. Prints one repository-relative path a
 * line, sorted. Run from anywhere:
 *   node packages/core-cli/scripts/inputs.ts
 */
import { relative, resolve } from "node:path";
import { build } from "esbuild";

const ROOT = resolve(import.meta.dirname, "../../..");
const result = await build({
  entryPoints: [resolve(import.meta.dirname, "../src/main.ts")],
  absWorkingDir: ROOT,
  bundle: true,
  write: false,
  metafile: true,
  platform: "node",
  format: "esm",
  logLevel: "silent",
});
const inputs = Object.keys(result.metafile.inputs)
  .map((path) => relative(ROOT, resolve(ROOT, path)).split("\\").join("/"))
  .filter((path) => !path.split("/").includes("node_modules"))
  .sort();
process.stdout.write(inputs.map((path) => `${path}\n`).join(""));
