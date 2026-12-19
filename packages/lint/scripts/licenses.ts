/**
 * `pnpm license-check`: fails when something that ships has a license that may not ship
 * (src/licenses.ts): copyleft, unknown, missing. Three listings:
 * - the production dependencies of the web app, the API and the mobile shell, and of the workspace
 *   packages they use (pnpm);
 * - the optional speech image's Python packages: the pipeline's dependencies and its speech group, as
 *   the uv lock resolves them (`uv export`), each license from the package's metadata on PyPI (cached
 *   in node_modules/.cache/nabu-license-check);
 * - the fonts that ship: the font manifest's (packages/ui/src/fonts/manifest.json) by the license each
 *   declares, and every font file under packages/ui/src/fonts, built ones included, by the license text
 *   beside it (and, for a built one, as the manifest declares).
 */
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { exportedPackages, FONT_FILE, holdsOnlyFonts, LICENSE_FILES, type Listed, type PythonMetadata, refused, refusedFonts, refusedManifest, refusedPython, type Shipped, type ShippedFont } from "../src/licenses.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const CACHE = join(ROOT, "node_modules/.cache/nabu-license-check");
let failed = false;

const report = (what: string, count: number, bad: readonly Shipped[], fix: string, passed: string): void => {
  if (bad.length === 0) {
    console.log(`✓ ${count} ${what}, all under allowed licenses${passed}`);
    return;
  }
  failed = true;
  console.error(`✗ ${bad.length} of ${count} ${what} have a license that may not ship:`);
  for (const p of bad) console.error(`  ${p.name}${p.version === "" ? "" : `@${p.version}`}: ${p.license}`);
  console.error(fix);
};

const filesUnder = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.name === "node_modules" ? [] : e.isDirectory() ? filesUnder(join(dir, e.name)) : [join(dir, e.name)]));

// --- npm: what the shipped apps and the workspace packages they use depend on.
const SHIPPED = ["@nabu/web", "@nabu/api", "@nabu/mobile"];
const args = ["licenses", "list", "--prod", "--json", ...SHIPPED.flatMap((p) => ["--filter", `${p}...`])];
const listing = JSON.parse(execFileSync("pnpm", args, { cwd: ROOT, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 })) as Record<string, Listed[]>;
const isFont = (p: Listed): boolean => (p.paths ?? []).length > 0 && (p.paths ?? []).every((path) => existsSync(path) && holdsOnlyFonts(filesUnder(path)));
const npmCount = Object.values(listing).reduce((n, packages) => n + packages.length, 0);
report(
  "shipped packages",
  npmCount,
  refused(listing, isFont),
  "Allow a permissive license in packages/lint/src/licenses.ts (with why), or drop the dependency.",
  ` (${Object.keys(listing).sort().join(", ")})`,
);

// --- Python: the speech image (deploy/speech.Dockerfile installs the pipeline with its speech group).
/** PyPI over a CI runner's network drops a connection now and then (#321): a refused, reset or timed-out
 * connection, or a 5xx, is tried again after a pause; a 4xx is PyPI's answer and is returned at once. */
const ATTEMPTS = 4;
const fetchWithRetry = async (url: string): Promise<Response> => {
  for (let attempt = 1; ; attempt++) {
    try {
      const response = await fetch(url);
      if (response.status < 500 || attempt === ATTEMPTS) return response;
    } catch (error) {
      if (attempt === ATTEMPTS) throw error;
    }
    await new Promise((resolve) => setTimeout(resolve, 1000 * 2 ** (attempt - 1)));
  }
};
/** At most this many PyPI requests at once: a burst of every package together is what times out. */
const PYPI_AT_ONCE = 8;
const inBatches = async <T, R>(items: readonly T[], size: number, each: (item: T) => Promise<R>): Promise<R[]> => {
  const out: R[] = [];
  for (let i = 0; i < items.length; i += size) out.push(...(await Promise.all(items.slice(i, i + size).map(each))));
  return out;
};
const metadataOf = async (name: string, version: string): Promise<PythonMetadata> => {
  const file = join(CACHE, "pypi", `${name}@${version}.json`);
  if (existsSync(file)) return JSON.parse(readFileSync(file, "utf8")) as PythonMetadata;
  // PyPI knows a release by its public version: torch's +cpu build is the same release.
  const response = await fetchWithRetry(`https://pypi.org/pypi/${name}/${version.replace(/\+.*$/u, "")}/json`);
  if (!response.ok) throw new Error(`PyPI has no metadata for ${name} ${version} (HTTP ${response.status})`);
  const info = ((await response.json()) as { info: PythonMetadata }).info;
  const kept: PythonMetadata = { license_expression: info.license_expression ?? null, license: info.license ?? null, classifiers: (info.classifiers ?? []).filter((c) => c.startsWith("License ::")) };
  mkdirSync(dirname(file), { recursive: true });
  writeFileSync(file, `${JSON.stringify(kept)}\n`);
  return kept;
};
const exported = execFileSync("uv", ["export", "--frozen", "--no-default-groups", "--group", "speech", "--no-hashes", "--no-emit-project", "--format", "requirements.txt"], {
  cwd: join(ROOT, "pipeline"),
  encoding: "utf8",
  stdio: ["ignore", "pipe", "inherit"],
});
const python = exportedPackages(exported);
const withMetadata = await inBatches(python, PYPI_AT_ONCE, async (p) => ({ ...p, metadata: await metadataOf(p.name, p.version) }));
const verdict = refusedPython(withMetadata);
for (const p of verdict.pending) console.warn(`! ${p.name}@${p.version}: ${p.license}, pending the owner's decision (${p.why})`);
report(
  "Python packages of the speech image",
  python.length,
  verdict.refused,
  "Read the package's license file: list a permissive one in PYTHON_LISTED (packages/lint/src/licenses.ts) with its source, or drop the dependency.",
  verdict.pending.length > 0 ? ` but ${verdict.pending.length} pending` : "",
);

// --- Fonts: the manifest's declare an allowed license; every font file that ships carries its license text beside it.
const FONTS = join(ROOT, "packages/ui/src/fonts");
const manifest = (JSON.parse(readFileSync(join(FONTS, "manifest.json"), "utf8")) as { fonts: { id: string; license: { spdx?: string }; output: { file: string } }[] }).fonts;
report("fonts in the font manifest", manifest.length, refusedManifest(manifest), "A derived font must be under OFL-1.1 or a permissive license (packages/lint/src/licenses.ts).", "");
const declared = new Map(manifest.map((f) => [join(FONTS, "built", f.output.file), f.license.spdx]));
const fonts: ShippedFont[] = (existsSync(FONTS) ? filesUnder(FONTS) : [])
  .filter((f) => FONT_FILE.test(f) && statSync(f).isFile())
  .map((f) => {
    const licenseFile = LICENSE_FILES.map((name) => join(dirname(f), name)).find((l) => existsSync(l));
    const spdx = declared.get(f);
    return {
      path: relative(ROOT, f),
      ...(licenseFile === undefined ? {} : { licenseFile: relative(ROOT, licenseFile), licenseText: readFileSync(licenseFile, "utf8") }),
      ...(spdx === undefined ? {} : { declared: spdx }),
    };
  });
report("font files", fonts.length, refusedFonts(fonts), "Put the font's license text beside it (OFL.txt): OFL-1.1 or a permissive license.", "");

if (failed) process.exit(1);
