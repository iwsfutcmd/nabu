/**
 * A Claude Code PreToolUse hook (.claude/settings.json, #405): before a Bash command that pushes (`git push`) or
 * opens a pull request (`gh api …/pulls`), runs `pnpm precheck`, and blocks the command while a check fails, so
 * the fast checks a change can break never wait on a session remembering CLAUDE.md. Any other command passes
 * untouched. The hook's input is the tool call as JSON on stdin; exit 2 blocks it and shows stderr to Claude.
 *
 * It checks the tree the command runs in (the hook input's `cwd`: a worktree under .claude/worktrees, say), never
 * the checkout Claude Code was started in, and runs it through pnpm (`pnpm run precheck`), so on the Node .npmrc
 * pins, with node_modules installed first where they are missing or behind the lockfile (#531).
 *
 * A command that sets NABU_PRECHECK=off (`NABU_PRECHECK=off git push …`), or that variable in Claude Code's own
 * environment, skips it: say why in the PR (an urgent fix, or a check that is itself broken: file an issue).
 */
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { pushesOrOpensPr } from "../src/precheck.ts";

const ROOT = join(dirname(fileURLToPath(import.meta.url)), "../../..");

const input = JSON.parse(readFileSync(0, "utf8")) as { tool_name?: string; cwd?: unknown; tool_input?: { command?: unknown } };
const command = typeof input.tool_input?.command === "string" ? input.tool_input.command : "";
const skipped = process.env["NABU_PRECHECK"] === "off" || /\bNABU_PRECHECK=off\b/u.test(command);
if (input.tool_name !== "Bash" || !pushesOrOpensPr(command) || skipped) process.exit(0);

// The work tree the command runs in, else this checkout.
const cwd = typeof input.cwd === "string" ? input.cwd : ROOT;
const top = spawnSync("git", ["-C", cwd, "rev-parse", "--show-toplevel"], { encoding: "utf8" });
const tree = top.status === 0 ? top.stdout.trim() : ROOT;
const run = spawnSync("pnpm", ["run", "--silent", "precheck"], { cwd: tree, encoding: "utf8", maxBuffer: 1 << 28 });
if (run.status === 0) {
  // Shown in the transcript: what was checked.
  process.stdout.write(run.stdout);
  process.exit(0);
}
process.stderr.write(
  `precheck in ${tree}:\n${run.stdout}\n${run.stderr}\n${run.error ? `${run.error.message}\n` : ""}` +
    "pnpm precheck failed (#405): fix what it names (or regenerate a pin the change moves: pnpm regen, UPDATE_GOLDEN=1, " +
    "docs/parity with `nabu parity --write`), then push again. NABU_PRECHECK=off skips it only for a reason the PR states.\n",
);
process.exit(2);
