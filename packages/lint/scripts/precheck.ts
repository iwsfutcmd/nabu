/**
 * `pnpm precheck [--base <ref>]`: runs the fast checks the changes can break (src/precheck.ts, #405), in seconds
 * to a few minutes, so a session learns of them before CI's round trip. The changes are those since `--base`,
 * else those of the commits no remote branch has yet (what a push would add, however deep the stack below), plus
 * what is not committed.
 * The one pre-PR step (CLAUDE.md); a Claude Code hook runs it before `git push` (scripts/precheck-hook.ts).
 *
 * Long output goes to a file under node_modules/.cache/nabu-precheck; a failing check prints its tail.
 */
import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "yaml";
import { checksFor, type Check, type PrecheckCourse } from "../src/precheck.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../../..");
const LOGS = join(ROOT, "node_modules/.cache/nabu-precheck");

const git = (...args: string[]): string => execFileSync("git", args, { cwd: ROOT, encoding: "utf8" }).trim();

const baseArg = process.argv.indexOf("--base");
const base = baseArg >= 0 ? process.argv[baseArg + 1] : undefined;
// Not on any remote: a merge from a pushed branch brings nothing of its own, so a stacked branch's push is only
// its own commits. A merge commit's own resolution shows in its diff against its first parent.
const unpushed = base === undefined ? git("log", "--name-only", "--format=", "--first-parent", "-m", "HEAD", "--not", "--remotes") : git("diff", "--name-only", `${base}...HEAD`);
const changed = [
  ...new Set(
    [unpushed, git("diff", "--name-only", "HEAD"), git("ls-files", "--others", "--exclude-standard")]
      .flatMap((out) => out.split("\n"))
      .filter((f) => f !== ""),
  ),
].sort();

const courses: readonly PrecheckCourse[] = readdirSync(join(ROOT, "courses"), { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(join(ROOT, "courses", d.name, "course.yaml")))
  .map((d) => {
    const course = parse(readFileSync(join(ROOT, "courses", d.name, "course.yaml"), "utf8")) as { id: string; lexicon: string; orthographies: string[] };
    return { id: course.id, lexicon: course.lexicon, orthographies: course.orthographies };
  });
const pipelineTests = readdirSync(join(ROOT, "pipeline/tests")).map((f) => `tests/${f}`);
const scriptLangs = new Set(readdirSync(join(ROOT, "packages/core/scripts")).flatMap((f) => /^([a-z]+)-(?:phrases|vectors|verbs|nominals)\.ts$/u.exec(f)?.[1] ?? []));

/** The modules `nabu build` runs, as the bundle digest reads them (#422); asked only when pipeline code changed. */
const compilerCode = changed.some((f) => f.startsWith("pipeline/src/"))
  ? execFileSync(
      "uv",
      ["run", "--frozen", "python", "-c", "from nabu.compiler.stamp import REPO, pipeline_files\nfor p in pipeline_files(): print(p.relative_to(REPO).as_posix())"],
      { cwd: join(ROOT, "pipeline"), encoding: "utf8" },
    )
      .split("\n")
      .filter((f) => f !== "")
  : [];

const checks = checksFor(changed, courses, pipelineTests, compilerCode);
console.log(`precheck: ${String(changed.length)} changed file(s) ${base === undefined ? "not yet pushed" : `since ${base}`}`);
if (checks.length === 0) {
  console.log("precheck: nothing the fast checks cover; CI runs the rest.");
  process.exit(0);
}

/** Pytest node ids for these courses' cases in the per-course test files (`test_x[es]`, `test_y[es-…]`). */
const courseCases = (ids: readonly string[]): readonly string[] => {
  const files = ["tests/test_courses.py", "tests/test_parity.py"];
  const collected = execFileSync("uv", ["run", "--frozen", "pytest", "--collect-only", "-q", ...files], { cwd: join(ROOT, "pipeline"), encoding: "utf8" });
  const wanted = new Set(ids);
  return collected.split("\n").filter((line) => {
    const param = /\[([^\]]+)\]$/u.exec(line)?.[1];
    return param !== undefined && param.split("-").some((p) => wanted.has(p));
  });
};

/**
 * CI builds bundles on ubuntu-24.04, whose libicu-dev is ICU 74 (.github/actions/bundles). PyICU's RBNF output enters
 * fa's number drills, so a bundle built against another ICU (Homebrew's on macOS) has another digest, and core's
 * goldens, which pin fa's, can only fail there (#522). Off ICU 74 precheck leaves those pins to CI and says so.
 */
const CI_ICU_MAJOR = "74";
let icuMajor: string | undefined;
const sameIcuAsCi = (): boolean => {
  const asked = icuMajor !== undefined;
  icuMajor ??= (() => {
    try {
      return execFileSync("uv", ["run", "--frozen", "python", "-c", "import icu; print(icu.ICU_VERSION.split('.')[0])"], { cwd: join(ROOT, "pipeline"), encoding: "utf8" }).trim();
    } catch {
      return "none";
    }
  })();
  const same = icuMajor === CI_ICU_MAJOR;
  if (!same && !asked) console.log(`precheck: skip  bundle digest pins (core goldens): ICU ${icuMajor} here, CI builds with ICU ${CI_ICU_MAJOR} (#522); CI checks them`);
  return same;
};

/** The command a check runs: [label, program, args, cwd, env]. */
const commandsOf = (check: Check): readonly (readonly [string, string, readonly string[], string, NodeJS.ProcessEnv?])[] => {
  const pipeline = join(ROOT, "pipeline");
  switch (check.kind) {
    case "bundles":
      return [["bundles (only courses whose inputs changed)", "pnpm", ["bundles"], ROOT]];
    case "courses": {
      const cases = courseCases(check.courses);
      return [
        ...check.courses.map((id): readonly [string, string, readonly string[], string] => [`compile ${id}`, "uv", ["run", "--frozen", "nabu", "build", `../courses/${id}`, "--check"], pipeline]),
        ...(cases.length === 0 ? [] : [[`course and parity tests: ${check.courses.join(", ")}`, "uv", ["run", "--frozen", "pytest", "-q", "-x", ...cases], pipeline] as const]),
      ];
    }
    case "placement":
      return [["placement bounds (#277, #404)", "pnpm", ["--filter", "@nabu/core", "exec", "vitest", "run", "test/placement-simulation.test.ts"], ROOT]];
    case "goldens":
      // regen.ts GOLDEN_TESTS, without UPDATE_GOLDEN: a moved pin fails here; `pnpm regen` rewrites it.
      if (!sameIcuAsCi()) return [];
      return [["core goldens as committed (bundle digests; pnpm regen rewrites)", "pnpm", ["--filter", "@nabu/core", "exec", "vitest", "run", "test/learner.test.ts"], ROOT]];
    case "conformance":
      return [["conformance (TS and Python)", "pnpm", ["conformance"], ROOT]];
    case "regen": {
      const langs = check.langs.filter((l) => scriptLangs.has(l));
      if (langs.length === 0) return [];
      const regen = `pnpm regen ${langs.join(" ")}`;
      const label = `vectors and rules tables as committed (${regen})`;
      if (sameIcuAsCi()) return [[label, "sh", ["-c", `${regen} && git diff --exit-code -- conformance docs/rules packages/core/test/golden`], ROOT]];
      // Off CI's ICU the goldens regen rewrites carry a digest CI never builds: put back the goldens as they were
      // (uncommitted edits too), and compare the rest.
      const kept = join(LOGS, "golden-kept");
      const golden = "packages/core/test/golden";
      return [[label, "sh", ["-c", `rm -rf "${kept}" && cp -R ${golden} "${kept}" && ${regen}; s=$?; rm -rf ${golden} && cp -R "${kept}" ${golden} && [ $s -eq 0 ] && git diff --exit-code -- conformance docs/rules`], ROOT]];
    }
    case "codegen":
      return [["codegen is current", "sh", ["-c", "pnpm codegen && git diff --exit-code -- packages/schema pipeline/src/nabu/schema"], ROOT]];
    case "catalogs":
      return [["UI catalogs", "pnpm", ["check:catalogs"], ROOT]];
    case "lint-fixtures":
      // git status, as CI does: a new lint's fixture is an untracked file, which git diff does not show.
      return [
        [
          "lint fixtures as committed (make_lint_fixtures.py rewrites; commit them)",
          "sh",
          ["-c", 'uv run --frozen python tests/fixtures/make_lint_fixtures.py && moved=$(git status --porcelain -- tests/fixtures/lints) && printf "%s\\n" "$moved" && [ -z "$moved" ]'],
          pipeline,
        ],
      ];
    case "eslint": {
      const files = check.files.filter((f) => existsSync(join(ROOT, f)));
      if (files.length === 0) return [];
      // A changed file the config ignores (generated code, the lint package's own fixtures) is no warning here.
      return [[`eslint: ${String(files.length)} changed file(s)`, "pnpm", ["exec", "eslint", "--no-warn-ignored", ...files], ROOT]];
    }
    case "ruff": {
      const files = check.files.filter((f) => existsSync(join(pipeline, f)));
      if (files.length === 0) return [];
      // --force-exclude: a changed file the config excludes (generated code) is skipped though it is named.
      return [
        [`ruff check: ${String(files.length)} changed file(s)`, "uv", ["run", "--frozen", "ruff", "check", "--force-exclude", ...files], pipeline],
        [`ruff format: ${String(files.length)} changed file(s)`, "uv", ["run", "--frozen", "ruff", "format", "--check", "--force-exclude", ...files], pipeline],
      ];
    }
    case "pytest":
      return [[`pytest ${check.files.join(" ")}`, "uv", ["run", "--frozen", "pytest", "-q", ...check.files], pipeline]];
    case "vitest": {
      const byPackage = new Map<string, string[]>();
      for (const file of check.files) {
        const [top, name, ...rest] = file.split("/");
        const dir = `${top ?? ""}/${name ?? ""}`;
        byPackage.set(dir, [...(byPackage.get(dir) ?? []), rest.join("/")]);
      }
      return [...byPackage].map(([dir, files]) => [`vitest ${dir}: ${files.join(" ")}`, "pnpm", ["exec", "vitest", "run", ...files], join(ROOT, dir)] as const);
    }
  }
};

mkdirSync(LOGS, { recursive: true });
const failed: string[] = [];
for (const check of checks)
  for (const [label, program, args, cwd, env] of commandsOf(check)) {
    const started = Date.now();
    const run = spawnSync(program, args, { cwd, env: { ...process.env, ...env }, encoding: "utf8", maxBuffer: 1 << 28 });
    const log = join(LOGS, `${label.replace(/[^a-z0-9]+/giu, "-").slice(0, 60)}.log`);
    writeFileSync(log, `${run.stdout}\n${run.stderr}`);
    const seconds = ((Date.now() - started) / 1000).toFixed(1);
    if (run.status === 0) console.log(`precheck: ok    ${label} (${seconds} s)`);
    else {
      failed.push(label);
      console.log(`precheck: FAIL  ${label} (${seconds} s; ${log})`);
      console.log(`${run.stdout}\n${run.stderr}`.trimEnd().split("\n").slice(-40).join("\n"));
    }
  }
if (failed.length > 0) {
  console.log(`precheck: ${String(failed.length)} failed: ${failed.join("; ")}`);
  process.exit(1);
}
console.log("precheck: every check passed; CI runs the full suites.");
