/**
 * Rewrites everything derived from course and lexicon content that a test or a reviewer pins (#404), so that
 * updating it is a content PR's last step, one command, with the diff read in the PR:
 *
 * - the vectors and tables packages/core's scripts write from a lexicon's rules (`<lang>-phrases.ts`, arb's
 *   verb and nominal tables and vectors): conformance/realise-*.json, spell-*.json, docs/rules/*.md;
 * - the compiler's lint fixtures, which copy rules and lexemes from the lexicons (make_lint_fixtures.py, #566):
 *   pipeline/tests/fixtures/lints;
 * - core's golden files (UPDATE_GOLDEN=1 over the tests that keep them).
 *
 * Run from the repository root: `pnpm regen` for every language, `pnpm regen chg es` for those languages' scripts
 * (the fixtures and goldens are always rewritten). It lists what moved; read every change before committing it. A vector that
 * moves is a claim about the language that moved: a reviewer's (REVIEW) as much as before.
 *
 * Not here, on purpose: tests/test_courses.py `EXPECTED_WARNINGS`, each entry with the reason it is let through
 * (a new warning is a finding, never a pin to rewrite), and visual baselines (only from the pinned image).
 */
import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { resolve } from "node:path";

const CORE = resolve(import.meta.dirname, "..");
const ROOT = resolve(CORE, "../..");

/** A script, the language it writes for, and its arguments (as its own header says to run it). */
type Job = { readonly lang: string; readonly script: string; readonly args: readonly string[] };

const phrases: readonly Job[] = readdirSync(resolve(CORE, "scripts"))
  .filter((f) => f.endsWith("-phrases.ts"))
  .sort()
  .map((f) => ({ lang: f.slice(0, -"-phrases.ts".length), script: f, args: [] }));
const arb: readonly Job[] = [
  { lang: "arb", script: "arb-vectors.ts", args: [] },
  { lang: "arb", script: "arb-verbs.ts", args: ["../../profiles/arb-Arab.standard.yaml", "", "../../docs/rules/arb-verbs.md"] },
  { lang: "arb", script: "arb-nominals.ts", args: [] },
];

/** Core's tests that keep golden files (`UPDATE_GOLDEN=1` rewrites them). */
const GOLDEN_TESTS = ["test/learner.test.ts"];

const only = new Set(process.argv.slice(2));
const jobs = [...phrases, ...arb].filter((j) => only.size === 0 || only.has(j.lang));
const unknown = [...only].filter((lang) => !jobs.some((j) => j.lang === lang));
if (unknown.length > 0) throw new Error(`no script writes for ${unknown.join(", ")}`);

for (const { script, args } of jobs) {
  console.log(`regen: ${script} ${args.join(" ")}`.trimEnd());
  execFileSync(process.execPath, [`scripts/${script}`, ...args], { cwd: CORE, stdio: "inherit" });
}
console.log("regen: make_lint_fixtures.py");
execFileSync("uv", ["run", "--frozen", "python", "tests/fixtures/make_lint_fixtures.py"], { cwd: resolve(ROOT, "pipeline"), stdio: "inherit" });
console.log(`regen: UPDATE_GOLDEN=1 vitest run ${GOLDEN_TESTS.join(" ")}`);
execFileSync("pnpm", ["exec", "vitest", "run", ...GOLDEN_TESTS], { cwd: CORE, stdio: "inherit", env: { ...process.env, UPDATE_GOLDEN: "1" } });

const moved = execFileSync("git", ["status", "--short", "--", "conformance", "docs/rules", "packages/core/test/golden", "pipeline/tests/fixtures/lints"], { cwd: ROOT, encoding: "utf8" });
console.log(moved === "" ? "regen: nothing moved." : `regen: moved (read every change before committing it):\n${moved}`);
