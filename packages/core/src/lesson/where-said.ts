/**
 * Where a word is said, and the words said elsewhere for the same meaning (ADR 0177): what the gloss
 * dialog shows of a lexeme beside its meaning. From the lexicon alone: a lexeme's own `scope` (registers
 * and varieties, ADR 0145), else what its language's `scopes` give its own feature values (ADR 0175),
 * else everywhere; named by the language's own `labels` for those values where it has them (Javanese
 * Polite=Elev: krama inggil). Its counterparts are the other lexemes of its `concept`. Nothing here
 * knows a language, a feature or a register: Javanese's levels, a formal and a colloquial word, a Cuban
 * and a Peninsular one are alike.
 */
import type { BundleLexeme, TaggedText } from "@nabu/schema";
import { labelOf, lexemesById, type CourseView } from "./course.ts";

/** Where a lexeme is said: the registers and the varieties it is limited to, each absent where it is said in all. */
export interface Scope {
  readonly registers?: readonly string[];
  readonly varieties?: readonly string[];
}

/**
 * Where a lexeme is said, as the dialog names it.
 * - `named`: by the language's name for it (a label of its own values: "krama inggil", "krama").
 * - `scope`: by its registers and varieties, where the language names it otherwise not.
 * - `anywhere`: it is limited to none.
 */
export type WhereSaid =
  | { readonly kind: "named"; readonly name: TaggedText; readonly scope: Scope }
  | { readonly kind: "scope"; readonly scope: Scope }
  | { readonly kind: "anywhere" };

/** A lexeme said elsewhere for the same meaning (its concept's), as the dialog lists it. */
export interface Counterpart {
  readonly id: string;
  /** How the course writes it in the orthography asked for (its first form); none for a bound lexeme (-ipun), shown by its meaning. */
  readonly text: TaggedText | undefined;
  /** What it means, in the support language. */
  readonly meaning: TaggedText | undefined;
  readonly where: WhereSaid;
}

/** Its own values of the features its language reads where a word is said by (`scopes`). */
const scopedValues = (course: CourseView, lexeme: BundleLexeme): Readonly<Record<string, string>> => {
  const out: Record<string, string> = {};
  for (const [feature, byValue] of Object.entries(course.lexicon.scopes ?? {})) {
    const value = lexeme.feats?.[feature];
    if (value !== undefined && byValue[value] !== undefined) out[feature] = value;
  }
  return out;
};

const sameSet = (a: readonly string[], b: readonly string[]): boolean => a.length === b.length && a.every((x) => b.includes(x));

/** A list that is the whole of what it ranges over says nothing: it is left out. */
const limited = (list: readonly string[] | undefined, all: readonly string[] | undefined): readonly string[] | undefined =>
  list === undefined || list.length === 0 || (all !== undefined && sameSet(list, all)) ? undefined : list;

/**
 * Where a lexeme is said (the compiler's `said_in`, with varieties): its own `scope`, else the registers its
 * values are said in by `scopes` (all of them, where several features name some), else everywhere.
 */
export const scopeOf = (course: CourseView, lexeme: BundleLexeme): Scope => {
  const { registers: allRegisters, varieties: allVarieties } = course.lexicon;
  let registers: readonly string[] | undefined = lexeme.scope?.registers;
  if (registers === undefined) {
    const scopes = course.lexicon.scopes ?? {};
    for (const [feature, value] of Object.entries(scopedValues(course, lexeme))) {
      const said = scopes[feature]?.[value] ?? [];
      registers = registers === undefined ? said : registers.filter((r) => said.includes(r));
    }
  }
  const r = limited(registers, allRegisters);
  const v = limited(lexeme.scope?.varieties, allVarieties);
  return { ...(r === undefined ? {} : { registers: r }), ...(v === undefined ? {} : { varieties: v }) };
};

/**
 * Where a lexeme is said, named as its language names it, most specific first (ADR 0177): a label of its
 * own values for the features `scopes` reads; else, where its own scope is what `scopes` gives some value,
 * that value's label (Javanese -ipun, said in the krama levels: krama); else its registers and varieties;
 * else anywhere. Undefined for a lexeme the course lacks.
 */
export const whereSaid = (course: CourseView, id: string): WhereSaid | undefined => {
  const lexeme = lexemesById(course).get(id);
  if (lexeme === undefined) return undefined;
  const scope = scopeOf(course, lexeme);
  const named = (feats: Readonly<Record<string, string>>): WhereSaid | undefined => {
    if (Object.keys(feats).length === 0) return undefined;
    const name = labelOf(course, feats, lexeme.pos)?.gloss[course.supportKey];
    return name === undefined ? undefined : { kind: "named", name, scope };
  };
  const own = named(scopedValues(course, lexeme));
  if (own !== undefined) return own;
  const stated = lexeme.scope?.registers;
  if (stated !== undefined) {
    for (const [feature, byValue] of Object.entries(course.lexicon.scopes ?? {})) {
      for (const [value, registers] of Object.entries(byValue)) {
        if (!sameSet(stated, registers)) continue;
        const it = named({ [feature]: value });
        if (it !== undefined) return it;
      }
    }
  }
  return scope.registers !== undefined || scope.varieties !== undefined ? { kind: "scope", scope } : { kind: "anywhere" };
};

/**
 * Its place in the language's order of where words are said: the language's name for it in the order its `labels`
 * list them (Javanese ngoko, krama, krama inggil, krama andhap), else its first register, else its first variety, else last.
 */
const rankOf = (course: CourseView, lexeme: BundleLexeme): readonly number[] => {
  const where = whereSaid(course, lexeme.id);
  const labels = course.lexicon.labels ?? [];
  const named = where?.kind === "named" ? labels.findIndex((l) => l.gloss[course.supportKey] === where.name) : -1;
  const scope = scopeOf(course, lexeme);
  const registers: readonly string[] = course.lexicon.registers ?? [];
  const register = scope.registers === undefined ? Infinity : Math.min(...scope.registers.map((r) => registers.indexOf(r)));
  const varieties: readonly string[] = course.lexicon.varieties ?? [];
  const variety = scope.varieties === undefined ? Infinity : Math.min(...scope.varieties.map((v) => varieties.indexOf(v)));
  return [named < 0 ? Infinity : named, register, variety];
};

const compareRanks = (a: readonly number[], b: readonly number[]): number => {
  for (let i = 0; i < a.length; i++) {
    const x = a[i] ?? Infinity;
    const y = b[i] ?? Infinity;
    if (x !== y) return x < y ? -1 : 1;
  }
  return 0;
};

/**
 * The words said elsewhere for what a lexeme means (ADR 0177): the other lexemes of its concept, each as the
 * course writes it in `orthography` (a bound lexeme that writes nothing alone by its meaning) and where it is said, in the language's order of where words are
 * said (Javanese: ngoko, krama, krama inggil, krama andhap), then by id. Empty where it has no concept, or
 * its concept no other lexeme.
 */
export const counterparts = (course: CourseView, id: string, orthography: string): readonly Counterpart[] => {
  const byId = lexemesById(course);
  const concept = byId.get(id)?.concept;
  if (concept === undefined) return [];
  const others = course.lexicon.lexemes.filter((l) => l.concept === concept && l.id !== id);
  const ranked = others.map((l) => ({ l, rank: rankOf(course, l) })).sort((a, b) => compareRanks(a.rank, b.rank) || (a.l.id < b.l.id ? -1 : a.l.id > b.l.id ? 1 : 0));
  return ranked.flatMap(({ l }) => {
    const text = l.forms?.[orthography]?.[0];
    const meaning = l.gloss?.[course.supportKey];
    const where = whereSaid(course, l.id);
    return (text === undefined && meaning === undefined) || where === undefined ? [] : [{ id: l.id, text, meaning, where }];
  });
};
