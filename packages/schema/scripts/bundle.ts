/**
 * Merges every schema in /schemas, and Katantra's of a language and its lexicon, into one JSON Schema whose `$defs` hold all
 * named types, with cross-file `$ref`s rewritten to local ones. Both code
 * generators (json-schema-to-typescript and datamodel-code-generator) consume
 * this bundle, so TypeScript and Python get the same type names.
 *
 * Type names are global: a `$defs` key, or a top-level schema's `title`, may be
 * declared only once across all files. The bundle is derived data and is never
 * checked in.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { isDeepStrictEqual } from "node:util";

export const SCHEMAS_DIR = resolve(import.meta.dirname, "../../../schemas");
/** Katantra's schemas, of what it says about languages (ADR 0192). */
export const KATANTRA_DIR = resolve(import.meta.dirname, "../../katantra/schemas");
export const NABU_BASE = "https://nabu.invalid/schemas/v0/";
export const KATANTRA_BASE = "https://katantra.invalid/schemas/v1/";
/** The files of Katantra's that Nabu's types come from. Its `common` holds definitions that Nabu's holds too, alike. */
const KATANTRA_FILES = ["character-table", "common", "gloss-labels", "keyboard-layout", "language", "lexicon", "orthography", "reading-scheme", "vocalization"].map((name) => `${name}.schema.json`);

type Json = null | boolean | number | string | Json[] | { [key: string]: Json };
type JsonObject = { [key: string]: Json };

const isObject = (v: Json | undefined): v is JsonObject =>
  typeof v === "object" && v !== null && !Array.isArray(v);

export interface SchemaFile {
  readonly file: string;
  readonly schema: JsonObject;
}

const read = (dir: string, files: readonly string[]): readonly SchemaFile[] =>
  files.map((file) => ({ file, schema: JSON.parse(readFileSync(join(dir, file), "utf8")) as JsonObject }));

/** Nabu's own schemas. */
export const readSchemas = (dir: string = SCHEMAS_DIR): readonly SchemaFile[] =>
  read(dir, readdirSync(dir).filter((f) => f.endsWith(".schema.json")).sort());

/** Katantra's schemas that Nabu's refer to. */
export const readKatantraSchemas = (): readonly SchemaFile[] => read(KATANTRA_DIR, KATANTRA_FILES);

/**
 * Nabu's and Katantra's schemas as one list, by file name. A definition of Katantra's `common` is one of Nabu's too, or
 * joins it: the two must say the same, but for the bases their `$id`s have.
 */
export const allSchemas = (): readonly SchemaFile[] => {
  const common = "common.schema.json";
  const ours = readSchemas();
  const theirs = readKatantraSchemas();
  const defsOf = (files: readonly SchemaFile[]): JsonObject => files.find((f) => f.file === common)?.schema["$defs"] as JsonObject;
  const [own, shared] = [defsOf(ours), defsOf(theirs)];
  for (const [name, def] of Object.entries(shared)) {
    if (name in own && !isDeepStrictEqual(own[name], def)) throw new Error(`${name} is one thing in schemas/${common} and another in Katantra's: make them the same`);
  }
  const merged = ours.map((f) => (f.file === common ? { file: common, schema: { ...f.schema, $defs: { ...own, ...Object.fromEntries(Object.entries(shared).filter(([name]) => !(name in own))) } } } : f));
  return [...merged, ...theirs.filter((f) => f.file !== common)].sort((a, b) => (a.file < b.file ? -1 : 1));
};

/** `title` of a top-level schema that describes a type (not a pure $defs container). */
const rootTypeName = (schema: JsonObject): string | undefined =>
  "type" in schema || "oneOf" in schema || "anyOf" in schema
    ? (schema["title"] as string)
    : undefined;

export const bundle = (files: readonly SchemaFile[]): JsonObject => {
  const owner = new Map<string, string>(); // type name → file that declares it
  const rootOf = new Map<string, string>(); // file → root type name
  const declare = (name: string, file: string): void => {
    const prev = owner.get(name);
    if (prev !== undefined) {
      throw new Error(`Type name "${name}" is declared in both ${prev} and ${file}. Type names are global.`);
    }
    owner.set(name, file);
  };
  for (const { file, schema } of files) {
    const root = rootTypeName(schema);
    if (root !== undefined) {
      declare(root, file);
      rootOf.set(file, root);
    }
    const defs = schema["$defs"];
    if (isObject(defs)) for (const name of Object.keys(defs)) declare(name, file);
  }

  const rewrite = (node: Json, file: string): Json => {
    if (Array.isArray(node)) return node.map((n) => rewrite(n, file));
    if (!isObject(node)) return node;
    const out: JsonObject = {};
    for (const [key, value] of Object.entries(node)) {
      if (key === "$ref" && typeof value === "string") {
        out[key] = rewriteRef(value, file);
      } else {
        out[key] = rewrite(value, file);
      }
    }
    return out;
  };

  const rewriteRef = (ref: string, file: string): string => {
    const [target = "", pointer = ""] = ref.split("#");
    const targetFile = target === "" ? file : target.replace(KATANTRA_BASE, "");
    if (pointer === "" || pointer === "/") {
      const root = rootOf.get(targetFile);
      if (root === undefined) throw new Error(`${file}: $ref "${ref}" points at a schema with no root type`);
      return `#/$defs/${root}`;
    }
    const match = /^\/\$defs\/([^/]+)$/.exec(pointer);
    if (match === null) throw new Error(`${file}: only refs to whole schemas or to $defs entries are supported, got "${ref}"`);
    const name = match[1] as string;
    if (owner.get(name) !== targetFile) throw new Error(`${file}: $ref "${ref}" does not resolve`);
    return `#/$defs/${name}`;
  };

  const defs: JsonObject = {};
  for (const { file, schema } of files) {
    const { $defs, $schema: _s, $id: _i, $comment: _c, ...rest } = schema;
    const root = rootOf.get(file);
    if (root !== undefined) defs[root] = rewrite(rest, file);
    if (isObject($defs)) {
      for (const [name, def] of Object.entries($defs)) defs[name] = rewrite(def, file);
    }
  }
  const roots = [...rootOf.values()];
  return {
    $schema: "https://json-schema.org/draft/2020-12/schema",
    title: "NabuSchemaBundle",
    description: "Every Nabu document type. Generated from /schemas; do not edit.",
    anyOf: roots.map((name) => ({ $ref: `#/$defs/${name}` })),
    $defs: defs,
  };
};
