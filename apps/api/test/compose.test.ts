/**
 * Self-hosting passes the API every setting it reads (issue #12): each NABU_* named in src/ is in
 * deploy/compose.yaml's api service and listed in deploy/.env.example, but the ones for
 * development and tests. A setting compose leaves out cannot be set, whatever deploy/.env says.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { RATE_LIMIT_NAMES } from "../src/limits.ts";

const API = new URL("..", import.meta.url).pathname;
const DEPLOY = new URL("../../../deploy/", import.meta.url).pathname;

/** Development and tests only: compose never passes them. */
const TEST_ONLY = new Set(["NABU_PGLITE", "NABU_TEST_HOOKS"]);
/** Settings read under a prefix: NABU_RATE_LIMIT_<NAME>. */
const PREFIXED: Readonly<Record<string, readonly string[]>> = { NABU_RATE_LIMIT_: Object.values(RATE_LIMIT_NAMES) };

const sources = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? sources(join(dir, e.name)) : e.name.endsWith(".ts") ? [join(dir, e.name)] : []));

/** Every NABU_* the server's code names, a prefix expanded to its settings. */
const read = (): string[] => {
  const names = new Set<string>();
  for (const file of sources(join(API, "src"))) for (const [name] of readFileSync(file, "utf8").matchAll(/\bNABU_[A-Z0-9_]+/gu)) names.add(name);
  const out = new Set<string>();
  for (const name of names) {
    const expanded = PREFIXED[name];
    if (expanded !== undefined) for (const suffix of expanded) out.add(`${name}${suffix}`);
    else if (name.endsWith("_")) throw new Error(`${name} reads settings by prefix: list them in PREFIXED`);
    else out.add(name);
  }
  return [...out].filter((n) => !TEST_ONLY.has(n)).sort();
};

/** The api service's environment keys in compose.yaml (its block runs to the next service). */
const composed = (): Set<string> => {
  const text = readFileSync(join(DEPLOY, "compose.yaml"), "utf8");
  const start = text.indexOf("\n  api:\n");
  const end = text.slice(start + 1).search(/\n {2}[a-z][\w-]*:\n/u);
  const block = text.slice(start, end < 0 ? undefined : start + 1 + end);
  return new Set([...block.matchAll(/^ {6}(NABU_[A-Z0-9_]+):/gmu)].map((m) => m[1] ?? ""));
};

describe("deploy/compose.yaml", () => {
  it("finds the settings the API reads", () => {
    expect(read()).toEqual(expect.arrayContaining(["NABU_GAME", "NABU_RATE_LIMIT_SIGN_UP", "NABU_APNS_KEY_ID"]));
  });

  it("passes the API every setting it reads, but the test-only ones", () => {
    const passed = composed();
    expect(read().filter((n) => !passed.has(n))).toEqual([]);
    expect([...TEST_ONLY].filter((n) => passed.has(n))).toEqual([]);
  });

  it("gives every setting an empty default, but the fixed proxy setting", () => {
    const text = readFileSync(join(DEPLOY, "compose.yaml"), "utf8");
    for (const name of composed()) {
      if (name === "NABU_TRUST_PROXY") continue;
      expect(text).toContain(`      ${name}: \${${name}:-}\n`);
    }
  });

  it("lists every setting in deploy/.env.example", () => {
    const listed = new Set([...readFileSync(join(DEPLOY, ".env.example"), "utf8").matchAll(/^(NABU_[A-Z0-9_]+)=/gmu)].map((m) => m[1] ?? ""));
    expect(read().filter((n) => n !== "NABU_TRUST_PROXY" && !listed.has(n))).toEqual([]);
  });
});
