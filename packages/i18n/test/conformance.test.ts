import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { engineDirectionOf } from "../src/index.ts";

interface Vector {
  readonly tag: string;
  readonly script: string;
  readonly dir: "ltr" | "rtl";
}
const file = JSON.parse(readFileSync(resolve(import.meta.dirname, "../../../conformance/direction.json"), "utf8")) as {
  vectors: { args: { tag: string }; expected: { script: string; dir: "ltr" | "rtl" } }[];
};
const vectors: Vector[] = file.vectors.map((v) => ({ tag: v.args.tag, ...v.expected }));

// scriptOf and directionOf over these vectors are run by the conformance harnesses (core-cli's
// `direction` op, test/conformance.test.ts there, and the pipeline's): only the cross-check is here.
describe("conformance/direction.json", () => {
  // The engine's own data is a cross-check, not the source of truth. Where it
  // has an opinion, it must agree with the generated table.
  it.each(vectors)("engine agrees on $tag where it knows it", ({ tag, dir }) => {
    const engine = engineDirectionOf(tag);
    if (engine !== undefined) expect(engine).toBe(dir);
  });
});
