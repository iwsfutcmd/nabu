import { describe, expect, it } from "vitest";
import { readdirSync, readFileSync } from "node:fs";

// One Node everywhere (#531): .node-version (CI's setup-node), .npmrc's use-node-version (every pnpm command, on any
// machine), and the images' node tags. pnpm reuses the machine's node only where it is exactly this version.
const root = new URL("../../../", import.meta.url);
const read = (path: string): string => readFileSync(new URL(path, root), "utf8");

const pinned = read(".node-version").trim();
const parts = (version: string): number[] => version.split(".").map(Number);

describe("the Node pin", () => {
  it("is an exact version", () => {
    expect(pinned).toMatch(/^\d+\.\d+\.\d+$/u);
  });

  it("is the Node pnpm runs on (.npmrc use-node-version)", () => {
    const npmrc = /^use-node-version=(.+)$/mu.exec(read(".npmrc"))?.[1]?.trim();
    expect(npmrc).toBe(pinned);
  });

  it("is the images' node", () => {
    const dockerfiles = readdirSync(new URL("deploy/", root)).filter((f) => f.endsWith(".Dockerfile"));
    const tags = dockerfiles.flatMap((f) => [...read(`deploy/${f}`).matchAll(/^FROM node:(\S+)/gmu)].map((m) => `${f}: ${m[1]}`));
    expect(tags.length).toBeGreaterThan(0);
    for (const tag of tags) expect(tag).toMatch(new RegExp(`: ${pinned.replaceAll(".", "\\.")}-`, "u"));
  });

  it("is what every workflow's setup-node reads", () => {
    const workflows = readdirSync(new URL(".github/workflows/", root)).filter((f) => f.endsWith(".yml"));
    for (const f of workflows) {
      const text = read(`.github/workflows/${f}`);
      expect(text, f).not.toMatch(/^\s*node-version:/mu);
      if (text.includes("actions/setup-node")) expect(text, f).toMatch(/node-version-file: \.node-version/u);
    }
  });

  it("meets package.json's engines", () => {
    const engines = (JSON.parse(read("package.json")) as { engines: { node: string } }).engines.node;
    const floor = /^>=(\d+(?:\.\d+){0,2})$/u.exec(engines)?.[1];
    expect(floor, engines).toBeDefined();
    const [a, b] = [parts(pinned), parts(floor ?? "")];
    const cmp = a.map((n, i) => n - (b[i] ?? 0)).find((d) => d !== 0) ?? 0;
    expect(cmp).toBeGreaterThanOrEqual(0);
  });
});
