/**
 * A Claude Code PreToolUse hook (.claude/settings.json, #405): before a Bash command that pushes (`git push`) or
 * opens a pull request (`gh api …/pulls`), runs `pnpm precheck`, and blocks the command while a check fails, so
 * the fast checks a change can break never wait on a session remembering CLAUDE.md. Any other command passes
 * untouched. The hook's input is the tool call as JSON on stdin; exit 2 blocks it and shows stderr to Claude.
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

const input = JSON.parse(readFileSync(0, "utf8")) as { tool_name?: string; tool_input?: { command?: unknown } };
const command = typeof input.tool_input?.command === "string" ? input.tool_input.command : "";
const skipped = process.env["NABU_PRECHECK"] === "off" || /\bNABU_PRECHECK=off\b/u.test(command);
if (input.tool_name !== "Bash" || !pushesOrOpensPr(command) || skipped) process.exit(0);

const run = spawnSync("node", [join(ROOT, "packages/lint/scripts/precheck.ts")], { cwd: ROOT, encoding: "utf8", maxBuffer: 1 << 28 });
if (run.status === 0) {
  // Shown in the transcript: what was checked.
  process.stdout.write(run.stdout);
  process.exit(0);
}
process.stderr.write(
  `${run.stdout}\n${run.stderr}\n` +
    "pnpm precheck failed (#405): fix what it names (or regenerate a pin the change moves: pnpm regen, UPDATE_GOLDEN=1, " +
    "docs/parity with `nabu parity --write`), then push again. NABU_PRECHECK=off skips it only for a reason the PR states.\n",
);
process.exit(2);
