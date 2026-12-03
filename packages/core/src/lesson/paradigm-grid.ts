/**
 * Paradigm tables (debug mode, beside the rules explorer): several lexemes of one part of speech side by side, one
 * column each, over every word the rules can make of them. In a language that merges lexemes (ADR 0158) a row is a
 * set of lexemes merged into the base (`paradigmMerges`: every complete word whose lexemes bring values of the
 * category's `dimensions`), named by the language's labels that together cover its cell (`nameCell`); elsewhere a cell of the
 * lexeme's paradigm (`cellsOf`). Each place is the base realised with that row's lexemes and spelled in each
 * orthography (`explore`, strict, as the bundle's paradigms are), marked where the course itself writes that word
 * and whether the rules give what it writes (`waysOf`'s verdict). A place opens in the explorer.
 *
 * Rows are cheap to list and dear to realise: `paradigmRows` lists them; `realiseRow` realises one; the page
 * realises only the rows it shows. Rows can be narrowed by the values of their cells (`rowFacets`, `rowFilter`,
 * a value or none of a feature). What is shown is laid out here; the page passes the files in. Nothing is recorded.
 */
import type { BundleLabel, TaggedText, UdFeatures } from "@nabu/schema";
import { paradigmMerges } from "../lexicon/index.ts";
import type { CourseView } from "./course.ts";
import {
  arrange,
  cellKey,
  cellsOf,
  EXPLORE_DEFAULTS,
  explore,
  waysOf,
  type Explored,
  type ExploreRequest,
  type ExplorerLexeme,
  type ExplorerWay,
  type RulesExplorer,
} from "./rules-explorer.ts";

/** A part of speech whose words have a paradigm: its lexemes and the dimensions its cells vary in. */
export interface ParadigmCategory {
  readonly pos: string;
  readonly dimensions: readonly string[];
  /** How many lexemes of the lexicon have it. */
  readonly count: number;
}

/** A row: a word made of the base and these lexemes (or, in a language that does not merge, a cell), with its name. */
export interface ParadigmTableRow {
  /** Stable: the lexemes merged in, sorted and joined by "+"; or the cell's key. */
  readonly key: string;
  readonly before: readonly string[];
  readonly after: readonly string[];
  /** The cell's values: what the lexemes bring, with the first column's own (a noun's gender) left out. */
  readonly feats: UdFeatures;
  /** The language's labels that name the cell together, in the support language (`nameCell`): one where one label names it. */
  readonly labels: readonly TaggedText[];
  /** The cell's values no label names ("Person=1"), as code. */
  readonly unnamed: readonly string[];
}

/** One place of the table: a column's base made into the row's word. */
export interface ParadigmPlace {
  readonly request: ExploreRequest;
  readonly result: Explored;
  /** Where the course writes this word: whether every way it is written is what the rules give, and where. */
  readonly attested?: { readonly agrees: boolean; readonly items: readonly string[] } | undefined;
}

export interface ParadigmTable {
  readonly pos: string;
  readonly columns: readonly ExplorerLexeme[];
  readonly rows: readonly ParadigmTableRow[];
  /** The search stopped at its budget for some column: rows may be missing. */
  readonly truncated: boolean;
}

/** What a table shows: a part of speech, its columns (lexeme ids), and the values its rows are narrowed to. */
export interface ParadigmRequest {
  readonly pos: string;
  readonly lexemes: readonly string[];
  /** Per feature, the values kept ("-": rows whose cell has none of it); a feature not named keeps every row. */
  readonly filters: Readonly<Record<string, readonly string[]>>;
  readonly blocking: boolean;
  readonly pinned: boolean;
}

/** "-" stands for a row whose cell has no value of a feature. */
export const NO_VALUE = "-";

const dimensionsOf = (explorer: RulesExplorer): Readonly<Record<string, readonly string[]>> => explorer.dimensions;

/** The order of a feature's values, as language.yaml lists them. */
const valueOrder =
  (explorer: RulesExplorer) =>
  (feature: string, value: string): number => {
    const i = explorer.values[feature]?.indexOf(value) ?? -1;
    return i < 0 ? Number.MAX_SAFE_INTEGER : i;
  };

/** The parts of speech with a paradigm: those language.yaml gives dimensions, with lexemes of them, in its order. */
export const paradigmCategories = (explorer: RulesExplorer): readonly ParadigmCategory[] => {
  const dims = dimensionsOf(explorer);
  return Object.entries(dims)
    .map(([pos, dimensions]) => ({ pos, dimensions, count: explorer.lexemes.filter((l) => l.pos === pos).length }))
    .filter((c) => c.count > 0 && c.dimensions.length > 0);
};

/**
 * The columns a table opens with: up to `n` lexemes of the part of speech, those the course writes most first, one of
 * each inflection class (`classes`) before a second of any; then by id.
 */
export const defaultColumns = (explorer: RulesExplorer, pos: string, n = 4): readonly string[] => {
  const of = explorer.lexemes.filter((l) => l.pos === pos);
  const ranked = [...of].sort((a, b) => b.row.written.length - a.row.written.length || (a.row.id.id < b.row.id.id ? -1 : 1));
  const picked: ExplorerLexeme[] = [];
  const classes = new Set<string>();
  for (const l of ranked) {
    const key = [...l.row.facets.class].sort().join(",");
    if (picked.length < n && !classes.has(key)) {
      picked.push(l);
      classes.add(key);
    }
  }
  for (const l of ranked) if (picked.length < n && !picked.includes(l)) picked.push(l);
  return picked.map((l) => l.row.id.id);
};

const rowsBuilt = new WeakMap<RulesExplorer, Map<string, ParadigmTable>>();

/**
 * The language's labels that name a cell together: labels whose values the cell has (as `labelOf` takes them), each
 * naming values of `cover` no other names, so that together they name every value of it, as few as can. A label is never
 * taken for part of what it says (`plural, nominative` never names a participle's subject's number beside "we"): where
 * no labels name every value, those that name the most do, and the values none names are left over. Among as few, the
 * evener split (its largest label the smallest: "conditional" + "you (to several)", never "conditional: you (to one)" +
 * "plural"); then a label for the part of speech first, then the language's order. `cover` is what is named (a row's values without
 * its base's own: a noun's gender is not its row's).
 */
export const nameCell = (
  course: CourseView,
  cell: UdFeatures,
  pos: string | undefined,
  cover: UdFeatures = cell,
): { readonly labels: readonly BundleLabel[]; readonly unnamed: readonly string[] } => {
  const all = course.lexicon.labels ?? [];
  const wanted = Object.keys(cover).sort();
  const fits = all
    .filter((label) => (label.pos === undefined || label.pos === pos) && Object.entries(label.feats).every(([f, v]) => cell[f] === v))
    .map((label) => ({ label, names: Object.keys(label.feats).filter((f) => f in cover) }))
    .filter((l) => l.names.length > 0)
    .sort((a, b) => (a.label.pos === undefined ? 1 : 0) - (b.label.pos === undefined ? 1 : 0));
  let best: { labels: BundleLabel[]; unnamed: string[]; largest: number } | undefined;
  const largestOf = (labels: readonly BundleLabel[]): number => Math.max(0, ...labels.map((l) => Object.keys(l.feats).filter((f) => f in cover).length));
  const better = (labels: number, unnamed: number, largest?: number): boolean =>
    best === undefined ||
    unnamed < best.unnamed.length ||
    (unnamed === best.unnamed.length && (labels < best.labels.length || (largest !== undefined && labels === best.labels.length && largest < best.largest)));
  // Feature by feature in order: the first not named yet is named by a label disjoint from those taken, or left over.
  const visit = (at: number, named: ReadonlySet<string>, labels: BundleLabel[], unnamed: string[]): void => {
    let i = at;
    while (i < wanted.length && named.has(wanted[i] ?? "")) i++;
    const feature = wanted[i];
    if (feature === undefined) {
      const largest = largestOf(labels);
      if (better(labels.length, unnamed.length, largest)) best = { labels: [...labels], unnamed: [...unnamed], largest };
      return;
    }
    // Pruned only by what is already worse (a tie may still split more evenly).
    if (best !== undefined && (unnamed.length > best.unnamed.length || (unnamed.length === best.unnamed.length && labels.length > best.labels.length))) return;
    for (const { label, names } of fits) {
      if (!names.includes(feature) || names.some((f) => named.has(f))) continue;
      labels.push(label);
      visit(i + 1, new Set([...named, ...names]), labels, unnamed);
      labels.pop();
    }
    unnamed.push(feature);
    visit(i + 1, named, labels, unnamed);
    unnamed.pop();
  };
  visit(0, new Set(), [], []);
  const found = best ?? { labels: [], unnamed: wanted };
  // In the language's order, as its labels are written.
  const order = new Map(all.map((l, i) => [l, i]));
  return {
    labels: [...found.labels].sort((a, b) => (order.get(a) ?? 0) - (order.get(b) ?? 0)),
    unnamed: found.unnamed.map((f) => `${f}=${cover[f] ?? ""}`),
  };
};

/** A row's names, in its category's order of dimensions (the order its lexemes are written in: participle, person, case). */
const named = (
  course: CourseView,
  cell: UdFeatures,
  cover: UdFeatures,
  pos: string,
  dimensions: readonly string[],
  support: string,
): { readonly labels: readonly TaggedText[]; readonly unnamed: readonly string[] } => {
  const { labels, unnamed } = nameCell(course, cell, pos, cover);
  const first = (label: BundleLabel): number =>
    Math.min(...Object.keys(label.feats).filter((f) => f in cover).map((f) => (dimensions.includes(f) ? dimensions.indexOf(f) : dimensions.length)));
  const ordered = labels.map((label, i) => ({ label, i })).sort((a, b) => first(a.label) - first(b.label) || a.i - b.i);
  return { labels: ordered.map(({ label }) => label.gloss[support]).filter((g): g is TaggedText => g !== undefined), unnamed };
};

/**
 * A table's rows for its columns: in a language that merges lexemes, every word the rules make of any column
 * (`paradigmMerges` over the category's dimensions), one row per set of lexemes; elsewhere every cell of any column's
 * paradigm (`cellsOf`). Sorted by their cells' values, feature by feature in the category's order, each feature's
 * values in language.yaml's order, a cell with none of a feature first.
 */
export const paradigmTable = (explorer: RulesExplorer, pos: string, lexemes: readonly string[]): ParadigmTable => {
  let built = rowsBuilt.get(explorer);
  if (built === undefined) {
    built = new Map();
    rowsBuilt.set(explorer, built);
  }
  const memo = `${pos}\u0000${lexemes.join(",")}`;
  const known = built.get(memo);
  if (known !== undefined) return known;
  const columns = lexemes.map((id) => explorer.lexemes.find((l) => l.row.id.id === id)).filter((l): l is ExplorerLexeme => l !== undefined);
  const dimensions = dimensionsOf(explorer)[pos] ?? [];
  const support = explorer.course.supportKey;
  const rows = new Map<string, ParadigmTableRow>();
  let truncated = false;
  const lang = explorer.compiled;
  for (const column of columns) {
    if (explorer.merging && lang !== undefined) {
      const own = lang.own.get(column.row.id.id) ?? {};
      const found = paradigmMerges(lang, column.row.id.id, dimensions);
      truncated ||= found.truncated;
      for (const merge of found.merges) {
        const key = [...merge.before, ...merge.after].sort().join("+");
        if (rows.has(key)) continue;
        const feats = Object.fromEntries(Object.entries(merge.cell).filter(([f, v]) => own[f] !== v)) as UdFeatures;
        rows.set(key, { key, before: merge.before, after: merge.after, feats, ...named(explorer.course, merge.cell, feats, pos, dimensions, support) });
      }
    } else {
      for (const feats of cellsOf(explorer, column)) {
        const key = cellKey(feats);
        if (!rows.has(key)) rows.set(key, { key, before: [], after: [], feats, ...named(explorer.course, feats, feats, pos, dimensions, support) });
      }
    }
  }
  const order = valueOrder(explorer);
  const features = [...dimensions, ...new Set([...rows.values()].flatMap((r) => Object.keys(r.feats)).filter((f) => !dimensions.includes(f)))];
  const rank = (feats: UdFeatures, feature: string): number => {
    const v = feats[feature];
    return v === undefined ? -1 : order(feature, v);
  };
  const sorted = [...rows.values()].sort((a, b) => {
    for (const f of features) {
      const d = rank(a.feats, f) - rank(b.feats, f);
      if (d !== 0) return d;
    }
    return a.key < b.key ? -1 : a.key > b.key ? 1 : 0;
  });
  const table = { pos, columns, rows: sorted, truncated };
  built.set(memo, table);
  return table;
};

/** The values rows may be narrowed by: each feature some row's cell has, with its values and "-" where a row has none. */
export const rowFacets = (explorer: RulesExplorer, table: ParadigmTable): readonly { readonly feature: string; readonly values: readonly string[] }[] => {
  const order = valueOrder(explorer);
  const dimensions = dimensionsOf(explorer)[table.pos] ?? [];
  const features = [...new Set(table.rows.flatMap((r) => Object.keys(r.feats)))].sort((a, b) => {
    const i = dimensions.indexOf(a);
    const j = dimensions.indexOf(b);
    return (i < 0 ? Number.MAX_SAFE_INTEGER : i) - (j < 0 ? Number.MAX_SAFE_INTEGER : j) || (a < b ? -1 : 1);
  });
  return features
    .map((feature) => {
      const values = [...new Set(table.rows.map((r) => r.feats[feature] ?? NO_VALUE))].sort((a, b) => (a === NO_VALUE ? -1 : b === NO_VALUE ? 1 : order(feature, a) - order(feature, b)));
      return { feature, values };
    })
    .filter((f) => f.values.length > 1);
};

/** Whether a row passes the filters: for each feature named, its cell's value (or "-") is among those kept. */
export const rowFilter =
  (filters: ParadigmRequest["filters"]) =>
  (row: ParadigmTableRow): boolean =>
    Object.entries(filters).every(([feature, kept]) => kept.length === 0 || kept.includes(row.feats[feature] ?? NO_VALUE));

const wayKey = (way: ExplorerWay): string => [...way.request.before, ...way.request.after].map((a) => a.lexeme).sort().join("+");

const attestedOf = (explorer: RulesExplorer, base: string, row: ParadigmTableRow): ParadigmPlace["attested"] => {
  const ways = waysOf(explorer, base).filter((w) => (explorer.merging ? wayKey(w) === row.key : cellKey(w.request.feats) === row.key));
  if (ways.length === 0) return undefined;
  return { agrees: ways.every((w) => w.verdict === "spelling" || w.verdict === "alternative" || w.verdict === "variant"), items: [...new Set(ways.flatMap((w) => w.items))] };
};

/** A row realised in each column: the base with the row's lexemes (or values), spelled, with what the course writes. */
export const realiseRow = (
  explorer: RulesExplorer,
  table: ParadigmTable,
  row: ParadigmTableRow,
  options: Pick<ExploreRequest, "blocking" | "pinned"> = EXPLORE_DEFAULTS,
): readonly ParadigmPlace[] =>
  table.columns.map((column) => {
    const base = column.row.id.id;
    const asked: ExploreRequest = explorer.merging
      ? { base, feats: {}, before: [], after: [], ...EXPLORE_DEFAULTS, ...options }
      : { base, feats: row.feats, before: [], after: [], ...EXPLORE_DEFAULTS, ...options };
    const request = explorer.merging ? { ...asked, ...arrange(explorer, { ...asked, before: row.before.map((lexeme) => ({ lexeme })), after: row.after.map((lexeme) => ({ lexeme })) }) } : asked;
    const attested = attestedOf(explorer, base, row);
    return { request, result: explore(explorer, request, true), ...(attested === undefined ? {} : { attested }) };
  });

/**
 * A table's request as the page's address keeps it, and back: URL search parameters (c the part of speech, l the
 * columns' lexeme ids, f the filters as feature=value|value;…, o the options turned off).
 */
export const encodeParadigms = (request: ParadigmRequest): string => {
  const params = new URLSearchParams();
  params.set("c", request.pos);
  if (request.lexemes.length > 0) params.set("l", request.lexemes.join(","));
  const filters = Object.entries(request.filters)
    .filter(([, v]) => v.length > 0)
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([f, v]) => `${f}=${v.join("|")}`)
    .join(";");
  if (filters !== "") params.set("f", filters);
  const off = [...(request.blocking ? [] : ["blocking"]), ...(request.pinned ? [] : ["pinned"])];
  if (off.length > 0) params.set("o", off.join(","));
  return params.toString();
};

export const decodeParadigms = (encoded: string): ParadigmRequest | undefined => {
  const params = new URLSearchParams(encoded);
  const pos = params.get("c");
  if (pos === null || pos === "") return undefined;
  const filters: Record<string, readonly string[]> = {};
  for (const part of (params.get("f") ?? "").split(";")) {
    const eq = part.indexOf("=");
    if (eq <= 0) continue;
    const values = part.slice(eq + 1).split("|").filter((v) => v !== "");
    if (values.length > 0) filters[part.slice(0, eq)] = values;
  }
  const off = new Set((params.get("o") ?? "").split(",").filter((x) => x !== ""));
  return {
    pos,
    lexemes: (params.get("l") ?? "").split(",").filter((x) => x !== ""),
    filters,
    blocking: !off.has("blocking"),
    pinned: !off.has("pinned"),
  };
};
