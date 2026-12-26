/**
 * Loads the orthography profiles from disk (Katantra's half and /profiles, joined, ADR 0193): YAML → JSON Schema validation (the same schemas
 * the Python pipeline validates with) → data tables and keyboard layouts →
 * compileProfile. Node only; the client will receive profiles in bundles.
 */
import { readdirSync, readFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { compileProfile, type CompiledProfile, type ProfileData } from "@nabu/core";
import { profileIds, readProfile } from "@nabu/core/read-profile";
import numberingSystems from "@nabu/i18n/generated/numbering-systems.json" with { type: "json" };
import type { DataTable, GlossLabels, KeyboardLayout, LanguageDeclaration, OrthographyProfile } from "@nabu/schema";
import { Ajv2020, type ValidateFunction } from "ajv/dist/2020.js";
import { parse } from "yaml";

export const REPO = resolve(import.meta.dirname, "../../..");
/** What is known of each language: Katantra's, a submodule (ADR 0192, 0195). */
const KATANTRA = join(REPO, "packages/katantra");
export const LANGUAGES = join(KATANTRA, "languages");

const ajv = new Ajv2020({ strict: true, allErrors: true });
ajv.addKeyword({ keyword: "tsType", schemaType: "string" });
for (const dir of ["schemas", "packages/katantra/schemas"].map((d) => join(REPO, d))) {
  for (const f of readdirSync(dir).filter((f) => f.endsWith(".schema.json"))) ajv.addSchema(JSON.parse(readFileSync(join(dir, f), "utf8")) as object);
}
/** A document's schema: Nabu's own, or Katantra's of a language's files (which Nabu has none of). */
const validator = (name: string): ValidateFunction =>
  (ajv.getSchema(`https://nabu.invalid/schemas/v0/${name}.schema.json`) ?? ajv.getSchema(`https://katantra.invalid/schemas/v1/${name}.schema.json`))!;

/** What a document given to core-cli holds, checked against its schema. */
export const checked = <T>(data: unknown, schema: string, what: string): T => {
  const validate = validator(schema);
  if (!validate(data)) throw new Error(`${what}: ${ajv.errorsText(validate.errors)}`);
  return data as T;
};

const load = <T>(path: string, schema: string): T => {
  const text = readFileSync(path, "utf8");
  return checked<T>(path.endsWith(".json") ? JSON.parse(text) : parse(text), schema, path);
};

const files = (dir: string, ext: RegExp): string[] =>
  readdirSync(dir)
    .filter((f) => ext.test(f))
    .sort()
    .map((f) => join(dir, f));

export const loadProfileData = (): ProfileData => ({
  numberingSystems,
  tables: Object.fromEntries(files(join(KATANTRA, "characters"), /\.json$/u).map((p) => load<DataTable>(p, "character-table")).map((t) => [t.id, t])),
  keyboards: Object.fromEntries(files(join(KATANTRA, "keyboards"), /\.ya?ml$/u).map((p) => load<KeyboardLayout>(p, "keyboard-layout")).map((k) => [k.id, k])),
});

/** Every profile, joined and validated but not compiled (for shipping to a browser). */
export const loadRawProfiles = (): OrthographyProfile[] => profileIds().map((id) => checked<OrthographyProfile>(readProfile(id), "orthography-profile", id));

/** Every profile, compiled, by id. Throws with the profile's errors if any fails. */
export const loadProfiles = (data: ProfileData = loadProfileData()): ReadonlyMap<string, CompiledProfile> => {
  const out = new Map<string, CompiledProfile>();
  for (const profile of loadRawProfiles()) {
    const compiled = compileProfile(profile, data);
    if (!compiled.ok) throw new Error(`${profile.id}: ${JSON.stringify(compiled.error)}`);
    out.set(profile.id, compiled.value);
  }
  return out;
};

/** A language's declaration (packages/katantra/languages/<code>/language.yaml), validated; undefined where it has none. */
export const loadLanguage = (code: string): LanguageDeclaration | undefined => {
  if (!/^[a-z]{2,3}$/u.test(code)) return undefined;
  const path = join(LANGUAGES, code, "language.yaml");
  try {
    readFileSync(path);
  } catch {
    return undefined;
  }
  return load<LanguageDeclaration>(path, "language");
};

/** The gloss labels every language's Leipzig line takes (packages/katantra/languages/gloss-labels.yaml, ADR 0164), validated. */
export const loadGlossLabels = (): GlossLabels => load<GlossLabels>(join(LANGUAGES, "gloss-labels.yaml"), "gloss-labels");
