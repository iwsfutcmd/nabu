// Vitest reporters shared by every package's vitest.config.ts (imported by path: they are tooling, not a dependency).
//
// Where stdout is not a terminal (CI, a log file) Vitest's default reporter has no live view: it logs a
// line as each test file ends, but nothing says how many files there are or how far the run has got, so
// a long run (@nabu/core's walks and simulations) is hard to follow. There each file's line is prefixed
// with the files done of the run's total (the shard's own total under --shard), the share done and the
// time since the run began; the run opens with its file count:
//
//   Running 30 test files (shard 2 of 3, 90 in all)
//   [ 7/30  23% · 1m04s]  ✓ test/planned-a.test.ts (12 tests) 41.2s
//
// Failures and the summary print at the end as always, and GitHub Actions gets its annotations. In a
// terminal the default reporter's live view is left as it is.
import { DefaultReporter } from "vitest/node";
import type { TestModule, TestSpecification, Vitest } from "vitest/node";

const clock = (ms: number): string => {
  if (ms < 60_000) return `${(ms / 1000).toFixed(1)}s`;
  const s = Math.round(ms / 1000);
  return `${Math.floor(s / 60)}m${String(s % 60).padStart(2, "0")}s`;
};

const files = (n: number): string => `${n} test file${n === 1 ? "" : "s"}`;

class ProgressReporter extends DefaultReporter {
  private vitest: Vitest | undefined;
  private total = 0;
  private done = 0;
  private began = 0;
  private prefix: string | undefined;

  override onInit(ctx: Vitest): void {
    this.vitest = ctx;
    super.onInit(ctx);
  }

  override onTestRunStart(specifications: ReadonlyArray<TestSpecification>): void {
    super.onTestRunStart(specifications);
    this.done = 0;
    this.began = performance.now();
    this.total = specifications.length;
    // The reporter is given every file; under --shard the pool runs the sequencer's share of them. The
    // share is a hash of each path, settled long before the first file ends.
    const shard = this.vitest?.config.shard;
    if (!shard || !this.vitest) {
      this.log(`Running ${files(this.total)}`);
      return;
    }
    const Sequencer = this.vitest.config.sequence.sequencer;
    void Promise.resolve(new Sequencer(this.vitest).shard([...specifications])).then((share) => {
      this.total = share.length;
      this.log(`Running ${files(this.total)} (shard ${shard.index} of ${shard.count}, ${specifications.length} in all)`);
    });
  }

  override onTestModuleEnd(module: TestModule): void {
    this.done += 1;
    const width = String(this.total).length;
    const share = this.total === 0 ? 100 : Math.floor((this.done * 100) / this.total);
    this.prefix = `[${String(this.done).padStart(width)}/${this.total} ${String(share).padStart(3)}% · ${clock(performance.now() - this.began)}] `;
    try {
      super.onTestModuleEnd(module);
    } finally {
      this.prefix = undefined;
    }
  }

  // The first line logged for a finished file is its own: it takes the progress prefix.
  override log(...messages: unknown[]): void {
    if (this.prefix !== undefined && typeof messages[0] === "string") {
      const [first, ...rest] = messages;
      super.log(this.prefix + first, ...rest);
      this.prefix = undefined;
      return;
    }
    super.log(...messages);
  }
}

const interactive = process.stdout.isTTY && !process.env["CI"];

/** Every package's `test.reporters`: progress where no terminal shows it, and GitHub annotations there. */
export const reporters = [
  interactive ? ("default" as const) : new ProgressReporter(),
  ...(process.env["GITHUB_ACTIONS"] === "true" ? ["github-actions" as const] : []),
];
