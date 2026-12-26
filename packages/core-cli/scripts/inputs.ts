/**
 * What core-cli runs, for the pipeline's bundle stamp (pipeline/src/nabu/compiler/stamp.py). Run from anywhere:
 *
 *   node packages/core-cli/scripts/inputs.ts             # the workspace files it reads as code, one a line
 *   node packages/core-cli/scripts/inputs.ts --digest    # a sha256 of that code as it runs
 *
 * The list is its import graph from src/main.ts, as esbuild resolves it (a metafile, nothing written), sorted and
 * repository-relative, third-party packages left out (the lockfile stands for them): a change to core the compiler
 * never runs (the planner, the game) rebuilds no bundle (#325).
 *
 * The digest is what the stamp reads (#537): the same graph bundled, its whitespace and syntax minified, so what does
 * not change what runs leaves it as it is: a comment, a type, layout, a file moved or an import's path. Names are
 * kept (`keepNames`, no `minifyIdentifiers`): esbuild picks short names by how often each character occurs in the
 * source, comments included, so minified names would move with every comment. A rename therefore still counts, as
 * does data imported (JSON, inlined). Third-party packages stay out here too. `--entry <file>` bundles another entry
 * (its tests).
 */
import { createHash } from "node:crypto";
import { relative, resolve } from "node:path";
import { build, type Plugin } from "esbuild";

const ROOT = resolve(import.meta.dirname, "../../..");
const args = process.argv.slice(2);
const digest = args.includes("--digest");
const given = args.includes("--entry") ? args[args.indexOf("--entry") + 1] : undefined;
const entry = given === undefined ? resolve(import.meta.dirname, "../src/main.ts") : resolve(given);

/** Third-party packages and Node's own modules stay imports; the workspace's (@nabu/*, katantra) are bundled. */
const thirdPartyOut: Plugin = {
  name: "third-party-out",
  setup(on) {
    // esbuild runs the filter as a Go regular expression, which has no flags.
    on.onResolve({ filter: /^[^./]/ }, ({ path }) => (/^(?:@nabu|katantra)(?:\/|$)/u.test(path) ? undefined : { path, external: true }));
  },
};

const result = await build({
  entryPoints: [entry],
  absWorkingDir: ROOT,
  bundle: true,
  write: false,
  metafile: true,
  platform: "node",
  format: "esm",
  logLevel: "silent",
  ...(digest ? { minifyWhitespace: true, minifySyntax: true, keepNames: true, legalComments: "none", plugins: [thirdPartyOut] } : {}),
});

if (digest) {
  const code = result.outputFiles[0]?.contents;
  if (code === undefined) throw new Error("esbuild wrote nothing");
  process.stdout.write(`${createHash("sha256").update(code).digest("hex")}\n`);
} else {
  const inputs = Object.keys(result.metafile.inputs)
    .map((path) => relative(ROOT, resolve(ROOT, path)).split("\\").join("/"))
    .filter((path) => !path.split("/").includes("node_modules"))
    .sort();
  process.stdout.write(inputs.map((path) => `${path}\n`).join(""));
}
