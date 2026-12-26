/**
 * A bound lexeme's gloss label (ADR 0164): what the Leipzig line writes under it. Its values' labels from the shared
 * table (lexicons/gloss-labels.yaml), a language's overrides first, joined by "." in the table's order, person and
 * number run together (3SG), a layer's values followed by the layer's label (1SG.POSS); the table's unmarked values
 * left out beside another (es pres: PRS). A lexeme that brings no value is labelled by its own features the table
 * names (apc -li: DAT.1SG; a question particle: Q). A label of its own stands first (chg's copula: COP.1SG), then a
 * language's label for several values together (grc's aorist: AOR). Undefined
 * where none of these gives one: the lexeme is glossed by its meaning.
 */
import type { GlossLabels, UdFeatures } from "../generated/schema.ts";
import { err, ok, type Result } from "../result.ts";

/** What of a lexeme its label is worked out from. */
export interface Labelled {
  readonly realises?: UdFeatures | undefined;
  readonly feats?: UdFeatures | undefined;
  readonly label?: string | undefined;
}

/** A value the table has no row for: the table, or the language's overrides, needs one. */
export interface UnlabelledValue {
  readonly value: string;
}

const split = (feature: string): { readonly name: string; readonly layer: string | undefined } => {
  const m = /^([A-Za-z0-9]+)(?:\[([a-z0-9]+)\])?$/u.exec(feature);
  return { name: m?.[1] ?? feature, layer: m?.[2] };
};

export const glossLabel = (table: GlossLabels, lexeme: Labelled, overrides: Readonly<Record<string, { readonly label: string }>> = {}): Result<string | undefined, UnlabelledValue> => {
  const rows = new Map(table.labels.map((r, i) => [r.value, { label: r.label, at: i }]));
  const brought = Object.keys(lexeme.realises ?? {}).length > 0;
  const own = new Set(table.own);
  const values: [string, string][] = [];
  const source = brought ? (lexeme.realises as UdFeatures) : (lexeme.feats ?? {});
  for (const [feature, value] of Object.entries(source)) {
    const { name } = split(feature);
    if (!brought && !own.has(name)) continue;
    for (const v of value.split(",")) {
      // A lexeme's own feature is a label only where the table names that value (a question particle's PartType=Int).
      if (!brought && !rows.has(`${name}=${v}`) && overrides[`${name}=${v}`] === undefined) continue;
      values.push([feature, v]);
    }
  }
  // By layer: the word's own values, a possessor's, an object's.
  const layers = new Map<string, Map<string, string[]>>();
  for (const [feature, v] of values) {
    const { name, layer } = split(feature);
    const key = layer ?? "";
    const of = layers.get(key) ?? new Map<string, string[]>();
    of.set(name, [...(of.get(name) ?? []), v]);
    layers.set(key, of);
  }
  // A formal person goes with the layer that names the person (uz poss-2: 2.FORM.POSS).
  const plain = layers.get("") ?? new Map<string, string[]>();
  for (const [key, of] of layers) {
    if (key !== "" && of.has("Person") && !plain.has("Person") && plain.has("Polite")) {
      of.set("Polite", plain.get("Polite") as string[]);
      plain.delete("Polite");
    }
  }
  const count = values.length;
  if (count > 1) {
    for (const value of table.unmarked) {
      const [name, v] = value.split("=") as [string, string];
      const has = plain.get(name);
      if (has !== undefined && has.length === 1 && has[0] === v) plain.delete(name);
    }
  }
  const labelOf = (name: string, v: string): Result<string, UnlabelledValue> => {
    const key = `${name}=${v}`;
    const label = overrides[key]?.label ?? rows.get(key)?.label;
    return label === undefined ? err({ value: key }) : ok(label);
  };
  const order = (name: string): number => {
    const at = table.order.indexOf(name);
    return at < 0 ? table.order.length : at;
  };
  const rank = (name: string, v: string): number => rows.get(`${name}=${v}`)?.at ?? Number.MAX_SAFE_INTEGER;
  const written = (of: ReadonlyMap<string, readonly string[]>): Result<string[], UnlabelledValue> => {
    const out: string[] = [];
    let person: string | undefined;
    const names = [...of.keys()].sort((a, b) => order(a) - order(b));
    for (const name of names) {
      const labels: string[] = [];
      for (const v of [...(of.get(name) as readonly string[])].sort((a, b) => rank(name, a) - rank(name, b))) {
        const l = labelOf(name, v);
        if (!l.ok) return l;
        labels.push(l.value);
      }
      const label = labels.join("/");
      if (name === "Person") {
        person = label;
        continue;
      }
      if (name === "Number" && person !== undefined) {
        out.push(person + label);
        person = undefined;
        continue;
      }
      if (person !== undefined) {
        out.push(person);
        person = undefined;
      }
      out.push(label);
    }
    if (person !== undefined) out.push(person);
    return ok(out);
  };
  const parts: string[] = lexeme.label === undefined ? [] : [lexeme.label];
  // An override of several values joined by "+" labels them together where the word's own values hold each of them
  // alone (grc's aorist, Tense=Past+Aspect=Perf: AOR, beside its perfect's PRF); it stands before the rest.
  for (const [key, { label }] of Object.entries(overrides)) {
    if (!key.includes("+")) continue;
    const pairs = key.split("+").map((kv) => kv.split("=") as [string, string]);
    if (!pairs.every(([name, v]) => plain.get(name)?.length === 1 && plain.get(name)?.[0] === v)) continue;
    for (const [name] of pairs) plain.delete(name);
    parts.push(label);
  }
  const mine = written(plain);
  if (!mine.ok) return mine;
  parts.push(...mine.value);
  // The layers in the table's order (a possessor's, then an object's).
  for (const key of Object.keys(table.layers)) {
    const of = layers.get(key);
    if (of === undefined) continue;
    const theirs = written(of);
    if (!theirs.ok) return theirs;
    parts.push(...theirs.value, table.layers[key] as string);
  }
  for (const key of layers.keys()) if (key !== "" && table.layers[key] === undefined) return err({ value: `[${key}]` });
  return ok(parts.length === 0 ? undefined : parts.join("."));
};
