import { readdirSync, readFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, it } from "vitest";
import { parse } from "yaml";
import { allSchemas, bundle, KATANTRA_BASE, readKatantraSchemas, readSchemas, SCHEMAS_DIR } from "../scripts/bundle.ts";
import { makeReadonly } from "../scripts/readonly.ts";

const ROOT = resolve(import.meta.dirname, "../../..");
const EXAMPLES_DIR = join(SCHEMAS_DIR, "examples");
const COURSES_DIR = join(ROOT, "courses");
const LANGUAGES_DIR = join(ROOT, "packages/katantra/languages");

const makeAjv = (): Ajv2020 => {
  const ajv = new Ajv2020({ strict: true, allErrors: true });
  // Annotation keyword read by json-schema-to-typescript; meaningless to validators.
  ajv.addKeyword({ keyword: "tsType", schemaType: "string" });
  for (const { schema } of [...readSchemas(), ...readKatantraSchemas()]) ajv.addSchema(schema);
  return ajv;
};

const ID = (file: string): string => `https://nabu.invalid/schemas/v0/${file}`;

const load = (path: string): unknown =>
  path.endsWith(".json") ? JSON.parse(readFileSync(path, "utf8")) : parse(readFileSync(path, "utf8"));

const filesIn = (dir: string): string[] =>
  readdirSync(dir)
    .filter((f) => /\.(json|ya?ml)$/.test(f))
    .sort()
    .map((f) => join(dir, f));

describe("schemas", () => {
  it("compile under Ajv's strict JSON Schema 2020-12 mode", () => {
    const ajv = makeAjv();
    for (const { file } of readSchemas()) expect(ajv.getSchema(ID(file))).toBeTypeOf("function");
  });

  it("bundle into one namespace", () => {
    const b = bundle(allSchemas()) as { $defs: Record<string, unknown> };
    expect(Object.keys(b.$defs)).toEqual(expect.arrayContaining(["TaggedText", "Token", "RubySegment", "OrthographyProfile", "LangTag"]));
    // The bundle is self-contained: no cross-file refs survive.
    expect(JSON.stringify(b)).not.toMatch(/"\$ref":"[^#]/);
  });

  it("reject a type name declared in two files", () => {
    const dup = [
      { file: "a.schema.json", schema: { $defs: { X: { type: "string" } } } },
      { file: "b.schema.json", schema: { $defs: { X: { type: "number" } } } },
    ];
    expect(() => bundle(dup)).toThrow(/declared in both/);
  });
});

// Orthography profiles are two files each (ADR 0193), checked as one by core-cli's test/profiles.test.ts.

// Reading schemes (packages/katantra/schemes) are validated, held to their file names and written into
// src/generated/schemes.json by scripts/codegen.ts; CI's `pnpm codegen:check` runs it and diffs the output.

describe("fixture courses in /courses", () => {
  const ajv = makeAjv();
  const course = ajv.getSchema(ID("course-source.schema.json"))!;
  const unit = ajv.getSchema(`${ID("course-source.schema.json")}#/$defs/UnitSource`)!;
  const aliases = ajv.getSchema(ID("aliases.schema.json"))!;
  const review = ajv.getSchema(ID("composed-review.schema.json"))!;
  const courses = readdirSync(COURSES_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory() && readdirSync(join(COURSES_DIR, d.name)).includes("course.yaml"))
    .map((d) => d.name)
    .sort();
  it("exist", () => expect(courses).toEqual(expect.arrayContaining(["apc", "fa", "uz", "yue"])));
  for (const name of courses) {
    const dir = join(COURSES_DIR, name);
    it(`${name}/course.yaml is a valid course source`, () => {
      const ok = course(load(join(dir, "course.yaml")));
      expect(course.errors ?? []).toEqual([]);
      expect(ok).toBe(true);
    });
    for (const path of filesIn(join(dir, "units"))) {
      it(`${name}/units/${path.split("/").at(-1)} is a valid unit`, () => {
        const ok = unit(load(path));
        expect(unit.errors ?? []).toEqual([]);
        expect(ok).toBe(true);
      });
    }
    it(`${name}/aliases.yaml is a valid alias table`, () => {
      const ok = aliases(load(join(dir, "aliases.yaml")));
      expect(aliases.errors ?? []).toEqual([]);
      expect(ok).toBe(true);
    });
    if (readdirSync(dir).includes("composed-review.yaml")) {
      it(`${name}/composed-review.yaml is a valid sample of composed sentences read (ADR 0171)`, () => {
        const data = load(join(dir, "composed-review.yaml")) as { readonly course?: unknown };
        const ok = review(data);
        expect(review.errors ?? []).toEqual([]);
        expect(ok).toBe(true);
        expect(data.course).toBe(name);
      });
    }
  }
});

describe("languages in packages/katantra", () => {
  const ajv = makeAjv();
  const lexicon = ajv.getSchema(`${KATANTRA_BASE}lexicon.schema.json`)!;
  const language = ajv.getSchema(`${KATANTRA_BASE}language.schema.json`)!;
  // A language whose spelling alone is described has orthographies and no lexicon.
  const languages = readdirSync(LANGUAGES_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory() && readdirSync(join(LANGUAGES_DIR, d.name)).includes("lexemes.yaml"))
    .map((d) => d.name)
    .sort();
  it("exist", () => expect(languages).toEqual(expect.arrayContaining(["apc", "es", "yue"])));
  it("gloss-labels.yaml is a valid table of gloss labels (ADR 0164)", () => {
    const table = ajv.getSchema(`${KATANTRA_BASE}gloss-labels.schema.json`)!;
    const ok = table(load(join(LANGUAGES_DIR, "gloss-labels.yaml")));
    expect(table.errors ?? []).toEqual([]);
    expect(ok).toBe(true);
  });
  for (const name of readdirSync(LANGUAGES_DIR).filter((f) => !f.includes("."))) {
    const dir = join(LANGUAGES_DIR, name, "orthographies");
    it(`${name}'s orthographies are valid, each named by its id`, () => {
      const orthography = ajv.getSchema(`${KATANTRA_BASE}orthography.schema.json`)!;
      for (const path of filesIn(dir)) {
        const data = load(path) as { readonly id: string };
        const ok = orthography(data);
        expect(orthography.errors ?? [], path).toEqual([]);
        expect(ok).toBe(true);
        expect(basename(path)).toBe(`${data.id.replace("/", ".")}.yaml`);
      }
    });
  }
  for (const name of languages) {
    it(`${name}/lexemes.yaml is a valid lexicon, sorted by id`, () => {
      const data = load(join(LANGUAGES_DIR, name, "lexemes.yaml")) as { readonly language: string; readonly lexemes: readonly { readonly id: string }[] };
      const ok = lexicon(data);
      expect(lexicon.errors ?? []).toEqual([]);
      expect(ok).toBe(true);
      expect(data.language).toBe(name);
      const ids = data.lexemes.map((l) => l.id);
      expect(ids).toEqual([...ids].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)));
      expect(new Set(ids).size).toBe(ids.length);
    });
    it(`${name}/language.yaml is a valid declaration`, () => {
      const data = load(join(LANGUAGES_DIR, name, "language.yaml")) as { readonly id: string };
      const ok = language(data);
      expect(language.errors ?? []).toEqual([]);
      expect(ok).toBe(true);
      expect(data.id).toBe(name);
    });
  }
});

// Each directory of examples and the schema it is checked against: a file's root, or one of its
// definitions. Those from `aliases` on are the lexical model's (docs/migration-design.md): the
// sources and events of deliverable 1 (and the events before it, which `upgrade` reads), then the
// bundle of deliverable 3.
const EXAMPLES: readonly (readonly [string, string])[] = [
  ["tagged-text", ID("tagged-text.schema.json")],
  ["orthography-profile", ID("orthography-profile.schema.json")],
  ["message-catalog", ID("message-catalog.schema.json")],
  ["lexeme-pictures", ID("lexeme-pictures.schema.json")],
  ["aliases", ID("aliases.schema.json")],
  ["composed-review", ID("composed-review.schema.json")],
  ["course", ID("course-source.schema.json")],
  ["unit", `${ID("course-source.schema.json")}#/$defs/UnitSource`],
  ["learner-event", ID("learner-event.schema.json")],
  ["learner-event.v1", ID("learner-event.v1.schema.json")],
  ["bundle", ID("bundle.schema.json")],
  ["bundle-lexicon", `${ID("bundle.schema.json")}#/$defs/BundleLexicon`],
  ["bundle-unit", `${ID("bundle.schema.json")}#/$defs/BundleUnit`],
  ["report", `${ID("report.schema.json")}#/$defs/ReportSubmission`],
];

describe("pictures of lexemes in /courses/images", () => {
  const validate = makeAjv().getSchema(ID("lexeme-pictures.schema.json"))!;
  for (const path of filesIn(join(COURSES_DIR, "images/lexemes"))) {
    const lang = basename(path, ".yaml");
    it(`${lang}.yaml is valid, sorted, and of lexemes the lexicon has`, () => {
      const data = load(path) as { readonly language: string; readonly pictures: Readonly<Record<string, unknown>> };
      const ok = validate(data);
      expect(validate.errors ?? []).toEqual([]);
      expect(ok).toBe(true);
      expect(data.language).toBe(lang);
      const ids = Object.keys(data.pictures);
      expect(ids).toEqual([...ids].sort((a, b) => (a < b ? -1 : 1)));
      const { lexemes } = load(join(LANGUAGES_DIR, lang, "lexemes.yaml")) as { readonly lexemes: readonly { readonly id: string }[] };
      const known = new Set(lexemes.map((l) => l.id));
      expect(ids.filter((id) => !known.has(id))).toEqual([]);
    });
  }
});

describe("examples", () => {
  const ajv = makeAjv();
  for (const [kind, schema] of EXAMPLES) {
    const validate = ajv.getSchema(schema)!;
    for (const path of filesIn(join(EXAMPLES_DIR, kind, "valid"))) {
      it(`${kind}/valid/${path.split("/").at(-1)} validates`, () => {
        const ok = validate(load(path));
        expect(validate.errors ?? []).toEqual([]);
        expect(ok).toBe(true);
      });
    }
    for (const path of filesIn(join(EXAMPLES_DIR, kind, "invalid"))) {
      it(`${kind}/invalid/${path.split("/").at(-1)} is rejected`, () => {
        expect(validate(load(path))).toBe(false);
      });
    }
  }
});

describe("readonly post-pass", () => {
  it("adds readonly to properties, index signatures, arrays and tuples", () => {
    const src = "export interface A {\n  /** doc */\n  x: string[];\n  y?: { [k: string]: [number, string] };\n  readonly z: readonly number[];\n}\n";
    expect(makeReadonly(src)).toBe(
      "export interface A {\n  /** doc */\n  readonly x: readonly string[];\n  readonly y?: { readonly [k: string]: readonly [number, string] };\n  readonly z: readonly number[];\n}\n",
    );
  });
});
