/**
 * The derived fonts (ADR 0151): makes sure src/fonts/built holds every font of src/fonts/manifest.json,
 * as the manifest pins it. Run by the scripts that build or serve the UI (Storybook, the web app) and by
 * `pnpm fonts` (turbo's `fonts` task).
 *
 *   node scripts/fonts.ts              # build what is missing or stale; fail if it cannot
 *   node scripts/fonts.ts --optional   # for a dev server: say what is missing and go on
 *
 * Fonts already built with their pinned sha256 (or fetched from another CI job) need no Python. Others
 * are built by the pipeline (`uv run nabu fonts build`, with fontTools and brotli from the uv lock).
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";

interface ManifestFont {
  readonly id: string;
  readonly license: { readonly url: string; readonly sha256: string };
  readonly output: { readonly file: string; readonly sha256: string };
}

const FONTS = resolve(import.meta.dirname, "../src/fonts");
const PIPELINE = resolve(import.meta.dirname, "../../../pipeline");
const optional = process.argv.includes("--optional");

const manifest = JSON.parse(readFileSync(join(FONTS, "manifest.json"), "utf8")) as { readonly fonts: readonly ManifestFont[] };
const sha256 = (path: string): string => createHash("sha256").update(readFileSync(path)).digest("hex");
const matches = (path: string, sha: string): boolean => existsSync(path) && sha256(path) === sha;
const stale = (): ManifestFont[] =>
  manifest.fonts.filter((f) => {
    const out = join(FONTS, "built", f.output.file);
    const license = join(dirname(out), f.license.url.slice(f.license.url.lastIndexOf("/") + 1));
    return !matches(out, f.output.sha256) || !matches(license, f.license.sha256);
  });

const missing = stale();
if (missing.length > 0) {
  const run = spawnSync("uv", ["run", "--frozen", "--no-default-groups", "--group", "fonts", "nabu", "fonts", "build"], { cwd: PIPELINE, stdio: "inherit" });
  const left = run.status === 0 ? stale() : missing;
  if (left.length > 0) {
    const why = run.error !== undefined ? `uv could not run (${run.error.message}); install uv (https://docs.astral.sh/uv/)` : "the font build failed";
    const ids = left.map((f) => f.id).join(", ");
    if (!optional) {
      console.error(`✗ fonts not built: ${ids}. ${why}.`);
      process.exit(1);
    }
    console.warn(`! fonts not built: ${ids}. ${why}. Text in those fonts shows as boxes until \`pnpm fonts\` has run.`);
  }
}
