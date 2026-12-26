/**
 * `pnpm precheck` (#405): the fast checks a diff can break, worked out from the paths it changes. Most PR CI
 * failures were tests that read course content (placement bounds, a course's expected warnings, parity, vectors
 * written from a lexicon) and take seconds, but nothing said a lesson edit reaches them. This maps changed paths
 * to those checks; scripts/precheck.ts runs them, and a Claude Code hook (scripts/precheck-hook.ts) runs it
 * before `git push`. Full suites, simulation, e2e and the visual matrix stay CI's.
 *
 * Pure: the courses (their lexicon and orthographies) are passed in.
 */

/** What precheck knows of a course: the lexicon it uses and its orthographies (`es-Latn/standard`). */
export type PrecheckCourse = { readonly id: string; readonly lexicon: string; readonly orthographies: readonly string[] };

/** A check, by kind: the runner turns each into a command. */
export type Check =
  /** Rebuild the bundles whose inputs changed (`pnpm bundles`); the course tests below read their compiles. */
  | { readonly kind: "bundles" }
  /** Compile these courses and run their cases in tests/test_courses.py and tests/test_parity.py. */
  | { readonly kind: "courses"; readonly courses: readonly string[] }
  /** packages/core/test/placement-simulation.test.ts: every track meets #277's bounds (#404). */
  | { readonly kind: "placement" }
  /**
   * Core's golden files as committed (regen.ts `GOLDEN_TESTS`): the fa golden session pins its bundle's digest,
   * which any rebuilt fa bundle moves, whatever moved it (#422).
   */
  | { readonly kind: "goldens" }
  /** `pnpm conformance`: the TS and Python harnesses over conformance/. */
  | { readonly kind: "conformance" }
  /** `pnpm regen <langs>` leaves nothing moved: the vectors and rules tables written from these lexicons. */
  | { readonly kind: "regen"; readonly langs: readonly string[] }
  /** `pnpm codegen` leaves packages/schema and the Pydantic models as committed. */
  | { readonly kind: "codegen" }
  /**
   * pipeline/tests/fixtures/make_lint_fixtures.py leaves pipeline/tests/fixtures/lints as committed: its fixtures
   * copy rules and lexemes out of the lexicons (#566).
   */
  | { readonly kind: "lint-fixtures" }
  /** ESLint over these changed files, as `pnpm lint` reads them (paths from the repository root; some may be deleted). */
  | { readonly kind: "eslint"; readonly files: readonly string[] }
  /** `ruff check` and `ruff format --check` over these changed files, as the pipeline's lint does (paths under pipeline/; some may be deleted). */
  | { readonly kind: "ruff"; readonly files: readonly string[] }
  /** These pytest files (paths under pipeline/). */
  | { readonly kind: "pytest"; readonly files: readonly string[] }
  /** These vitest files, each in its package (paths from the repository root). */
  | { readonly kind: "vitest"; readonly files: readonly string[] }
  /** `pnpm check:catalogs`. */
  | { readonly kind: "catalogs" };

/** The phrase and vector scripts in packages/core/scripts, by the language each writes for. */
const scriptLang = (file: string): string | undefined => /^packages\/core\/scripts\/([a-z]+)-(?:phrases|vectors|verbs|nominals)\.ts$/u.exec(file)?.[1];

/** Core's code whose behaviour the conformance vectors pin (CLAUDE.md: grading, normalization, rules). */
const CONFORMANCE_CODE = /^packages\/(?:katantra\/engine|core\/src\/(?:accept|match|normalize|profile|lexicon|text|grade|project))\//u;

/** Pipeline code the compiler runs: a change reaches every course's compile. A floor under `compilerCode`. */
const COMPILER_CODE = /^pipeline\/src\/nabu\/(?:compiler|forms|paradigms|parity)\b/u;

/**
 * What make_lint_fixtures.py reads or writes. Any lexicon, not only those it reads today (apc, chg): it takes about
 * two seconds, and a list of languages here would go stale when a fixture copies from another.
 */
const LINT_FIXTURE_INPUT = /^(?:packages\/katantra\/languages\/[^/]+\/|pipeline\/tests\/fixtures\/(?:clean\.yaml$|make_lint_fixtures\.py$|lints\/)|pipeline\/src\/nabu\/yamlio\.py$)/u;

/** What `pnpm lint` gives ESLint: every package's and app's scripts (the config's own ignores apply on top). */
const ESLINT_FILE = /^(?:packages|apps)\/(?!katantra\/)[^/]+\/.+\.[cm]?[jt]sx?$/u;

/**
 * The checks for these changed paths (repository-relative, `/`-separated), each kind once, in the order they
 * should run (bundles before what reads them). `compilerCode` is the pipeline's modules `nabu build` runs
 * (nabu.compiler.stamp `pipeline_files`, repository-relative), which every bundle's digest reads: a change to
 * any of them (nabu/gates.py, #422) reaches every course.
 */
export const checksFor = (
  changed: readonly string[],
  courses: readonly PrecheckCourse[],
  pipelineTests: readonly string[],
  compilerCode: readonly string[] = [],
): readonly Check[] => {
  const compiler = new Set(compilerCode);
  const touched = new Set<string>();
  const langs = new Set<string>();
  let everyCourse = false;
  let conformance = false;
  let codegen = false;
  let catalogs = false;
  let lintFixtures = false;
  const eslint = new Set<string>();
  const ruff = new Set<string>();
  const pytest = new Set<string>();
  const vitest = new Set<string>();

  const byProfile = (profile: string): readonly PrecheckCourse[] => courses.filter((c) => c.orthographies.some((o) => o.replace("/", ".") === profile));

  for (const file of changed) {
    const course = /^courses\/([^/]+)\//u.exec(file)?.[1];
    if (course !== undefined && courses.some((c) => c.id === course)) touched.add(course);
    // gloss-labels.yaml and other shared files sit directly in languages/: every language's.
    if (/^packages\/katantra\/languages\/[^/]+$/u.test(file)) everyCourse = true;
    const lexicon = /^(?:packages\/katantra\/languages\/([^/]+)\/.+(?<!\.md)|courses\/images\/lexemes\/([^/]+)\.yaml)$/u.exec(file)?.slice(1).find((l) => l !== undefined);
    if (lexicon !== undefined) {
      langs.add(lexicon);
      for (const c of courses) if (c.lexicon === lexicon) touched.add(c.id);
    }
    const profile = /^(?:profiles|packages\/katantra\/languages\/[^/]+\/orthographies)\/([^/]+)\.yaml$/u.exec(file)?.[1];
    if (profile !== undefined) {
      conformance = true;
      for (const c of byProfile(profile)) {
        touched.add(c.id);
        langs.add(c.lexicon);
      }
    }
    if (/^packages\/katantra\/(?:schemes|keyboards|characters)\//u.test(file)) {
      conformance = true;
      everyCourse = true;
    }
    if (file.startsWith("conformance/") || CONFORMANCE_CODE.test(file)) conformance = true;
    // The engine: every language's rules, so every course, and arb's, which no course uses.
    if (file.startsWith("packages/katantra/engine/")) {
      everyCourse = true;
      langs.add("arb");
    }
    const lang = scriptLang(file);
    if (lang !== undefined) langs.add(lang);
    if (file.startsWith("schemas/") || file.startsWith("packages/katantra/schemas/")) codegen = true;
    if (file.startsWith("packages/i18n/messages/")) catalogs = true;
    if (LINT_FIXTURE_INPUT.test(file)) lintFixtures = true;
    if (ESLINT_FILE.test(file)) eslint.add(file);
    if (/^pipeline\/.+\.pyi?$/u.test(file)) ruff.add(file.slice("pipeline/".length));
    if (COMPILER_CODE.test(file) || compiler.has(file)) everyCourse = true;
    // A pipeline module's own test file (nabu/compiler/stamp.py → tests/test_stamp.py), and any changed test.
    const module = /^pipeline\/src\/nabu\/(?:.+\/)?([a-z_0-9]+)\.py$/u.exec(file)?.[1];
    if (module !== undefined && pipelineTests.includes(`tests/test_${module}.py`)) pytest.add(`tests/test_${module}.py`);
    if (/^pipeline\/tests\/test_[a-z_0-9]+\.py$/u.test(file)) pytest.add(file.slice("pipeline/".length));
    if (/^(?:packages|apps)\/[^/]+\/test\/.+\.test\.tsx?$/u.test(file)) vitest.add(file);
  }

  const listed = everyCourse ? courses.map((c) => c.id) : [...touched];
  const checks: Check[] = [];
  if (listed.length > 0) {
    checks.push({ kind: "bundles" }, { kind: "courses", courses: [...listed].sort() }, { kind: "placement" }, { kind: "goldens" });
    if (everyCourse) for (const c of courses) langs.add(c.lexicon);
  }
  if (langs.size > 0) {
    checks.push({ kind: "regen", langs: [...langs].sort() });
    conformance = true;
  }
  if (conformance) checks.push({ kind: "conformance" });
  if (codegen) checks.push({ kind: "codegen" });
  if (catalogs) checks.push({ kind: "catalogs" });
  if (lintFixtures) checks.push({ kind: "lint-fixtures" });
  if (eslint.size > 0) checks.push({ kind: "eslint", files: [...eslint].sort() });
  if (ruff.size > 0) checks.push({ kind: "ruff", files: [...ruff].sort() });
  if (pytest.size > 0) checks.push({ kind: "pytest", files: [...pytest].sort() });
  if (vitest.size > 0) checks.push({ kind: "vitest", files: [...vitest].sort() });
  return checks;
};

/** Whether a shell command pushes or opens a pull request: the moments precheck runs before (the hook). */
export const pushesOrOpensPr = (command: string): boolean =>
  /(?:^|[;&|(]\s*|\s)git\s+push\b/u.test(command) || /\bgh\s+api\b[^\n]*\brepos\/[^\s/]+\/[^\s/]+\/pulls(?:\s|$|['"])/u.test(command);
