import { describe, expect, it } from "vitest";
import { checksFor, pushesOrOpensPr, type PrecheckCourse } from "../src/precheck.ts";

const COURSES: readonly PrecheckCourse[] = [
  { id: "es", lexicon: "es", orthographies: ["es-Latn/standard"] },
  { id: "apc", lexicon: "apc", orthographies: ["apc-Arab/standard", "apc-Latn/arabizi"] },
  { id: "yue-Hant-HK", lexicon: "yue", orthographies: ["yue-Hant-HK/standard"] },
];
const TESTS = ["tests/test_courses.py", "tests/test_lints.py", "tests/test_stamp.py", "tests/test_parity.py"];
const kinds = (changed: readonly string[]): readonly string[] => checksFor(changed, COURSES, TESTS).map((c) => c.kind);

describe("precheck: the checks a diff can break (#405)", () => {
  it("runs nothing for prose or CI files", () => {
    expect(checksFor(["docs/next-steps.md", ".github/workflows/ci.yml"], COURSES, TESTS)).toEqual([]);
  });

  it("a lesson edit reaches its course, the placement bounds and nothing else", () => {
    expect(checksFor(["courses/es/units/u01.yaml"], COURSES, TESTS)).toEqual([{ kind: "bundles" }, { kind: "courses", courses: ["es"] }, { kind: "placement" }, { kind: "goldens" }]);
  });

  it("a lexicon edit reaches every course using it, its vectors and conformance", () => {
    expect(checksFor(["packages/katantra/languages/yue/lexemes.yaml"], COURSES, TESTS)).toEqual([
      { kind: "katantra" },
      { kind: "bundles" },
      { kind: "courses", courses: ["yue-Hant-HK"] },
      { kind: "placement" },
      { kind: "goldens" },
      { kind: "conformance" },
      { kind: "lint-fixtures" },
    ]);
  });

  it("a profile reaches the courses with that orthography", () => {
    for (const file of ["profiles/apc-Latn.arabizi.yaml", "packages/katantra/languages/apc/orthographies/apc-Latn.arabizi.yaml"]) {
      const checks = checksFor([file], COURSES, TESTS);
      expect(checks).toContainEqual({ kind: "courses", courses: ["apc"] });
      expect(checks).toContainEqual({ kind: "conformance" });
    }
  });

  it("a shared lexicon file or the compiler reaches every course", () => {
    for (const file of ["packages/katantra/languages/gloss-labels.yaml", "pipeline/src/nabu/compiler/readings.py"])
      expect(checksFor([file], COURSES, TESTS), file).toContainEqual({ kind: "courses", courses: ["apc", "es", "yue-Hant-HK"] });
  });

  it("any module `nabu build` runs reaches every course and the goldens pinning bundle digests (#422)", () => {
    const closure = ["pipeline/src/nabu/cli.py", "pipeline/src/nabu/gates.py"];
    const checks = checksFor(["pipeline/src/nabu/gates.py"], COURSES, TESTS, closure);
    expect(checks).toContainEqual({ kind: "courses", courses: ["apc", "es", "yue-Hant-HK"] });
    expect(checks).toContainEqual({ kind: "goldens" });
    // A pipeline module the build never imports reaches only its own test.
    expect(kinds(["pipeline/src/nabu/refs.py"])).toEqual(["ruff"]);
  });

  it("a deleted test file is not run", () => {
    expect(checksFor(["pipeline/tests/test_gone.py"], COURSES, TESTS).some((c) => c.kind === "pytest")).toBe(false);
  });
  it("a pipeline module runs its own test file; a changed test runs itself", () => {
    expect(checksFor(["pipeline/src/nabu/compiler/stamp.py"], COURSES, TESTS)).toContainEqual({ kind: "pytest", files: ["tests/test_stamp.py"] });
    expect(checksFor(["pipeline/tests/test_lints.py", "packages/core/test/due.test.ts"], COURSES, TESTS)).toEqual([
      { kind: "eslint", files: ["packages/core/test/due.test.ts"] },
      { kind: "ruff", files: ["tests/test_lints.py"] },
      { kind: "pytest", files: ["tests/test_lints.py"] },
      { kind: "vitest", files: ["packages/core/test/due.test.ts"] },
    ]);
  });

  it("a changed unit test of the web app runs itself; an e2e one is CI's (#804)", () => {
    const files = ["apps/web/tests/unit/card-link.test.ts", "apps/web/tests/e2e/lesson.spec.ts", "apps/web/tests/e2e/csp.test.ts"];
    expect(checksFor(files, COURSES, TESTS).find((c) => c.kind === "vitest")).toEqual({ kind: "vitest", files: ["apps/web/tests/unit/card-link.test.ts"] });
  });

  it("schemas, catalogs, vectors and grading code each reach their check", () => {
    expect(kinds(["schemas/course-source.schema.json"])).toEqual(["codegen"]);
    expect(kinds(["packages/i18n/messages/en.json"])).toEqual(["catalogs"]);
    expect(kinds(["conformance/grade.json"])).toEqual(["conformance"]);
    expect(kinds(["packages/core/src/match/join.ts"])).toEqual(["conformance", "eslint"]);
    expect(kinds(["packages/katantra/vectors/realise-chg.json"])).toEqual(["katantra", "conformance"]);
  });

  it("a new Katantra reaches every course and every language's rules, and is not linted here (ADR 0191)", () => {
    const checks = checksFor(["packages/katantra/engine/src/lexicon/realise.ts"], COURSES, TESTS);
    expect(checks.map((c) => c.kind)).toEqual(["katantra", "bundles", "courses", "placement", "goldens", "conformance"]);
    expect(checks.find((c) => c.kind === "courses")).toMatchObject({ courses: COURSES.map((c) => c.id).sort() });
  });

  it("what no course reads of Katantra asks only whether its commit is on Katantra's main (ADR 0195)", () => {
    for (const file of ["packages/katantra", "packages/katantra/numbers/fa.json", "packages/katantra/README.md"]) expect(kinds([file]), file).toEqual(["katantra"]);
  });

  it("runs ESLint on the changed scripts of packages and apps, and on nothing else (#566)", () => {
    const linted = ["apps/web/public/theme.js", "packages/core/src/learner/plan.ts", "packages/ui/.storybook/preview.tsx"];
    const others = ["packages/ui/src/tokens.css", "packages/core/package.json", "eslint.config.js", "docs/prototypes/lzh-qieyun/probe.mjs"];
    expect(checksFor([...others, ...linted], COURSES, TESTS)).toEqual([{ kind: "eslint", files: linted }]);
  });

  it("runs ruff on the pipeline's changed Python files, and on nothing else (#614)", () => {
    const linted = ["pipeline/kaggle/audio_gpu.py", "pipeline/tests/conftest.py"];
    const others = ["pipeline/pyproject.toml", "docs/prototypes/lzh-qieyun/probe.py"];
    expect(checksFor([...others, ...linted], COURSES, TESTS)).toEqual([{ kind: "ruff", files: ["kaggle/audio_gpu.py", "tests/conftest.py"] }]);
  });

  it("whatever make_lint_fixtures.py reads or writes checks the lint fixtures (#566)", () => {
    for (const file of ["packages/katantra/languages/chg/language.yaml", "packages/katantra/languages/apc/lexemes.yaml", "pipeline/src/nabu/yamlio.py"]) expect(kinds([file]), file).toContain("lint-fixtures");
    for (const file of ["clean.yaml", "lints/grading.variant-missing.yaml"]) expect(kinds([`pipeline/tests/fixtures/${file}`]), file).toEqual(["lint-fixtures"]);
    expect(kinds(["pipeline/tests/fixtures/make_lint_fixtures.py"])).toEqual(["lint-fixtures", "ruff"]);
    for (const file of ["courses/es/units/u01.yaml", "pipeline/tests/test_lints.py", "packages/katantra/languages/gloss-labels.yaml"]) expect(kinds([file]), file).not.toContain("lint-fixtures");
  });

  it("lists each kind once, bundles before what reads them", () => {
    const checks = checksFor(["courses/es/a.yaml", "courses/apc/b.yaml", "packages/katantra/languages/es/lexemes.yaml"], COURSES, TESTS);
    expect(checks.map((c) => c.kind)).toEqual(["katantra", "bundles", "courses", "placement", "goldens", "conformance", "lint-fixtures"]);
    expect(checks[2]).toEqual({ kind: "courses", courses: ["apc", "es"] });
  });
});

describe("precheck hook: what it runs before (#405)", () => {
  it("a push or a pull request's creation", () => {
    for (const command of ["git push -u origin claude/x", "cd /repo && git push", "git commit -m x && git push -q", "gh api repos/o/r/pulls -f title=x -f head=b -f base=a"])
      expect(pushesOrOpensPr(command), command).toBe(true);
  });
  it("never a read, a fetch or a comment", () => {
    for (const command of ["git status", "git fetch origin main", "gh api repos/o/r/pulls/408", 'gh api "repos/o/r/pulls?state=all"', "gh api repos/o/r/issues/408/comments -f body=x", "echo git pushes"])
      expect(pushesOrOpensPr(command), command).toBe(false);
  });
});
