/**
 * What core-cli runs, as esbuild bundles it from src/main.ts (nothing written). The pipeline's bundle stamp
 * (pipeline/src/nabu/compiler/stamp.py) digests it, so a change that leaves the compiler's behaviour as it was
 * rebuilds no bundle.
 *
 *   node packages/core-cli/scripts/inputs.ts             # the workspace files in the import graph, one a line
 *   node packages/core-cli/scripts/inputs.ts --digest    # the sha256 of the bundled code (#537)
 *
 * The list leaves out third-party packages (the lockfile stands for them) and the files core-cli never imports, so
 * a change to the planner or the game is no input (#325). The digest is of the code itself, third-party packages
 * and inlined JSON data (the CLDR tables) included, with whitespace minified: types, comments and esbuild's module
 * path comments are gone, so a comment, a type, a reformatting, a moved file or a new import path changes nothing.
 * Names stay as written (a renamed identifier counts): minified names are chosen by how often each character occurs
 * in the source, comments included, so they would make a comment count. CI's nightly fresh build catches anything
 * the digest misses (.github/actions/bundles).
 *
 * `--entry <file>` bundles another entry point (the stamp's tests).
 */
import { createHash } from "node:crypto";
import { relative, resolve } from "node:path";
import { parseArgs } from "node:util";
import { build } from "esbuild";

const ROOT = resolve(import.meta.dirname, "../../..");
const { values } = parseArgs({
  options: { digest: { type: "boolean", default: false }, entry: { type: "string" } },
});
const entry = values.entry === undefined ? resolve(import.meta.dirname, "../src/main.ts") : resolve(values.entry);
const result = await build({
  entryPoints: [entry],
  absWorkingDir: ROOT,
  bundle: true,
  write: false,
  metafile: true,
  platform: "node",
  format: "esm",
  logLevel: "silent",
  // Deterministic output without what does not change behaviour: no module path comments, no legal comments, no
  // source map, no whitespace. Never minifyIdentifiers (above).
  minifyWhitespace: true,
  legalComments: "none",
  sourcemap: false,
  charset: "utf8",
});
if (values.digest) {
  const hash = createHash("sha256");
  for (const file of result.outputFiles) hash.update(file.contents);
  process.stdout.write(`${hash.digest("hex")}\n`);
} else {
  const inputs = Object.keys(result.metafile.inputs)
    .map((path) => relative(ROOT, resolve(ROOT, path)).split("\\").join("/"))
    .filter((path) => !path.split("/").includes("node_modules"))
    .sort();
  process.stdout.write(inputs.map((path) => `${path}\n`).join(""));
}
