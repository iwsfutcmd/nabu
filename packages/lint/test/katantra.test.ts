import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

// packages/katantra is a copy of parts of github.com/iwsfutcmd/katantra (ADR 0191, 0192), as its vendor.py wrote it: the
// lock lists every file by its sha256. An edit to a language here goes there with `pnpm katantra save` before it lands.
const root = new URL("../../katantra/", import.meta.url);
const lock = JSON.parse(readFileSync(new URL("katantra.lock.json", root), "utf8")) as { version: string; commit: string; files: Record<string, string> };

describe("the copy of Katantra", () => {
  it("is as its build made it, and nothing more", () => {
    const here = readdirSync(root, { recursive: true, withFileTypes: true })
      .filter((f) => f.isFile() && !f.parentPath.includes("node_modules"))
      .map((f) => `${f.parentPath}/${f.name}`.slice(root.pathname.length).replace(/^\//u, ""))
       // CLAUDE.md files beside a language are Nabu's: they bring its course's notes in.
      .filter((f) => f !== "package.json" && f !== "katantra.lock.json" && !f.endsWith("CLAUDE.md"));
    expect(here.sort()).toEqual(Object.keys(lock.files).sort());
    for (const f of here) expect(createHash("sha256").update(readFileSync(new URL(f, root))).digest("hex"), f).toBe(lock.files[f]);
  });

  it("is of a commit, and of the version package.json gives", () => {
    expect(lock.commit).toMatch(/^[0-9a-f]{40}$/u);
    expect((JSON.parse(readFileSync(new URL("package.json", root), "utf8")) as { version: string }).version).toBe(lock.version);
  });
});
