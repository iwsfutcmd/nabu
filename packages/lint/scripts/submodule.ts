/**
 * Before `pnpm install`: fetches packages/katantra where a clone was made without its submodule (ADR 0195). One that is
 * there is left as it is, whatever commit it is at: it may hold work.
 */
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join } from "node:path";

const root = join(import.meta.dirname, "../../..");
if (!existsSync(join(root, "packages/katantra/package.json"))) {
  try {
    execFileSync("git", ["submodule", "update", "--init", "packages/katantra"], { cwd: root, stdio: "inherit" });
  } catch {
    console.error("packages/katantra is empty: it is a Git submodule. Clone with --recurse-submodules, or run `git submodule update --init`.");
    process.exit(1);
  }
}
