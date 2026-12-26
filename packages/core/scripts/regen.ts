/**
 * Rewrites everything derived from course and lexicon content that a test or a reviewer pins (#404), so that
 * updating it is a content PR's last step, one command, with the diff read in the PR:
 *
 * - the compiler's lint fixtures, which copy rules and lexemes from the lexicons (make_lint_fixtures.py, #566):
 *   pipeline/tests/fixtures/lints;
 * - core's golden files (UPDATE_GOLDEN=1 over the tests that keep them).
 *
 * Run from the repository root: `pnpm regen`. It lists what moved; read every change before committing it. The vectors and
 * tables written from a language's rules are Katantra's (ADR 0194: `npm run notes <lang>` in its checkout).
 *
 * Not here, on purpose: tests/test_courses.py `EXPECTED_WARNINGS`, each entry with the reason it is let through
 * (a new warning is a finding, never a pin to rewrite), and visual baselines (only from the pinned image).
 */
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";

const CORE = resolve(import.meta.dirname, "..");
const ROOT = resolve(CORE, "../..");

/** Core's tests that keep golden files (`UPDATE_GOLDEN=1` rewrites them). */
const GOLDEN_TESTS = ["test/learner.test.ts"];

console.log("regen: make_lint_fixtures.py");
execFileSync("uv", ["run", "--frozen", "python", "tests/fixtures/make_lint_fixtures.py"], { cwd: resolve(ROOT, "pipeline"), stdio: "inherit" });
console.log(`regen: UPDATE_GOLDEN=1 vitest run ${GOLDEN_TESTS.join(" ")}`);
execFileSync("pnpm", ["exec", "vitest", "run", ...GOLDEN_TESTS], { cwd: CORE, stdio: "inherit", env: { ...process.env, UPDATE_GOLDEN: "1" } });

const moved = execFileSync("git", ["status", "--short", "--", "packages/core/test/golden", "pipeline/tests/fixtures/lints"], { cwd: ROOT, encoding: "utf8" });
console.log(moved === "" ? "regen: nothing moved." : `regen: moved (read every change before committing it):\n${moved}`);
