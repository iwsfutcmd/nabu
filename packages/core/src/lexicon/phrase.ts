/**
 * Merging across words (a test run, ADR 0158 carried to phrases): a phrase is tokens joined by their relations (a
 * token's `head` and `rel`, ADR 0145), and a dependent's values follow from its head by the language's `agreement`
 * (agreement copies the head's phrase values; government sets values by the relation). Each dependent is then made as
 * any word is: the lexemes that bring its values (`mergeFor`), realised (`realiseToken`). A head's phrase values are its
 * own unless the language's `phrase` says otherwise (arb: a construct is as definite as its owner). Every derived value
 * is a rule step, as a form's rules are. Pure: the language is given, nothing is spelled.
 */
import type { AgreementRule, Lexeme, PhraseValue, RuleId, UdFeatures } from "@nabu/schema";
import { err, ok, type Result } from "../result.ts";
import { mergeFor, realiseToken, type CompiledLanguage, type Realisation, type RealiseError, type RealiseOptions, type WrittenLexeme } from "./realise.ts";

/** One word of a phrase: its lexemes as a token lists them (the base marked where there are several), and its relation. */
export interface PhraseWord {
  /** Its number in the phrase, as a token's `n`. */
  readonly n: number;
  /** What the word is given: its base, and any lexemes it lists itself (the head's number, case, article). */
  readonly lexemes: readonly WrittenLexeme[];
  /** The `n` of the word it depends on. */
  readonly head?: number;
  /** Its Universal Dependencies relation to `head`. */
  readonly rel?: string;
}

/** A value a word has from its head or its phrase: the rule that gives it and the branch taken. */
export interface Derived {
  readonly feature: string;
  readonly value: string;
  readonly rule: RuleId;
  readonly branch?: string;
  /** The word it was read from: the head it agrees with, or the dependent a phrase value comes from. */
  readonly from?: number;
}

export interface PhraseRealisedWord {
  readonly n: number;
  /** The lexemes it is written with, in the order the token writes them: those given, and those agreement brought. */
  readonly lexemes: readonly WrittenLexeme[];
  /** The lexemes agreement brought, which the word was not given. */
  readonly added: readonly string[];
  /** The values it has from its head (`agreement`). */
  readonly agrees: readonly Derived[];
  /** Its phrase's values where they are not its own (`phrase`). */
  readonly phrase: readonly Derived[];
  readonly realisation: Realisation;
}

export type PhraseError =
  | { readonly kind: "word"; readonly n: number; readonly error: RealiseError }
  | { readonly kind: "head"; readonly n: number; readonly head: number }
  | { readonly kind: "cycle"; readonly n: number }
  /** Its head's phrase has no value for a feature it takes (a construct with no owner). */
  | { readonly kind: "unresolved"; readonly n: number; readonly feature: string }
  /** No set of lexemes brings the values it must have. */
  | { readonly kind: "no-merge"; readonly n: number; readonly cell: UdFeatures }
  /** A value it is given (its own, or a lexeme it lists) is not the one its head gives it. */
  | { readonly kind: "disagrees"; readonly n: number; readonly feature: string; readonly value: string; readonly given: string }
  | { readonly kind: "incomplete"; readonly n: number; readonly missing: readonly string[] };

const lexemeId = (id: string): string => (id.startsWith("lexeme:") ? id : `lexeme:${id}`);

/** Whether a word's values hold `feats` (a comma in a condition: any of its values). */
const holds = (cell: UdFeatures, feats: UdFeatures | undefined): boolean =>
  Object.entries(feats ?? {}).every(([f, v]) => cell[f] !== undefined && v.split(",").includes(cell[f]));

const baseOf = (word: PhraseWord): WrittenLexeme | undefined => (word.lexemes.length === 1 ? word.lexemes[0] : word.lexemes.find((w) => w.base === true));

/**
 * A phrase realised (ADR 0158 carried to phrases): every word, in the order given, with the lexemes it is written with.
 * `options` are each word's (blocking); `next` is set to the base of the word after it.
 */
export const realisePhrase = (lang: CompiledLanguage, words: readonly PhraseWord[], options: Pick<RealiseOptions, "blocking"> = {}): Result<readonly PhraseRealisedWord[], PhraseError> => {
  const byN = new Map(words.map((w) => [w.n, w]));
  const agreement: readonly AgreementRule[] = lang.declared.agreement ?? [];
  const phraseRules: readonly PhraseValue[] = lang.declared.phrase ?? [];
  const done = new Map<number, Result<PhraseRealisedWord, PhraseError>>();
  const busy = new Set<string>();
  const ruleOf = (id: string): RuleId => `rule:${id}`;
  const phraseRule: RuleId = `rule:${lang.declared.id}-phrase`;

  const posOf = (word: PhraseWord): Lexeme["pos"] => {
    const base = baseOf(word);
    return base === undefined ? undefined : lang.lexemes.get(lexemeId(base.lexeme))?.pos;
  };

  // A feature's value for the phrase word `n` heads, with the steps that gave it.
  const phraseValue = (n: number, feature: string): Result<{ readonly value?: string; readonly steps: readonly Derived[] }, PhraseError> => {
    const key = `p${n}:${feature}`;
    if (busy.has(key)) return err({ kind: "cycle", n });
    busy.add(key);
    try {
      const word = wordAt(n);
      if (!word.ok) return word;
      const cell = word.value.realisation.feats ?? {};
      const source = byN.get(n) as PhraseWord;
      const pos = posOf(source);
      const rule = phraseRules.find(
        (r) =>
          r.feature === feature &&
          (r.when.pos === undefined || (pos !== undefined && r.when.pos.includes(pos))) &&
          holds(cell, r.when.has) &&
          (r.when.needs ?? []).every((f) => cell[f] !== undefined),
      );
      if (rule === undefined) return ok({ ...(cell[feature] !== undefined && { value: cell[feature] }), steps: [] });
      if (rule.gives !== undefined) return ok({ value: rule.gives, steps: [{ feature, value: rule.gives, rule: phraseRule, branch: rule.id }] });
      const dependent = words.find((w) => w.head === n && w.rel === rule.from);
      if (dependent === undefined) return ok({ steps: [] });
      const theirs = phraseValue(dependent.n, feature);
      if (!theirs.ok) return theirs;
      const value = theirs.value.value;
      return ok({ ...(value !== undefined && { value }), steps: value === undefined ? [] : [{ feature, value, rule: phraseRule, branch: rule.id, from: dependent.n }] });
    } finally {
      busy.delete(key);
    }
  };

  const wordAt = (n: number): Result<PhraseRealisedWord, PhraseError> => {
    const known = done.get(n);
    if (known !== undefined) return known;
    const key = `w${n}`;
    if (busy.has(key)) return err({ kind: "cycle", n });
    busy.add(key);
    const made = build(n);
    busy.delete(key);
    done.set(n, made);
    return made;
  };

  const build = (n: number): Result<PhraseRealisedWord, PhraseError> => {
    const word = byN.get(n) as PhraseWord;
    const base = baseOf(word);
    if (base === undefined) return err({ kind: "word", n, error: { kind: "unknown-lexeme", lexeme: "" } });
    const baseLexeme = lang.lexemes.get(lexemeId(base.lexeme));
    if (baseLexeme === undefined) return err({ kind: "word", n, error: { kind: "unknown-lexeme", lexeme: base.lexeme } });
    const pos = baseLexeme.pos;
    const rule = word.rel === undefined ? undefined : agreement.find((r) => r.rel === word.rel && (r.pos === undefined || (pos !== undefined && r.pos.includes(pos))));
    const agrees: Derived[] = [];
    if (rule !== undefined) {
      if (word.head === undefined || !byN.has(word.head)) return err({ kind: "head", n, head: word.head ?? 0 });
      const head = word.head;
      const taken: Record<string, string> = {};
      for (const f of rule.takes ?? []) {
        const v = phraseValue(head, f);
        if (!v.ok) return v;
        if (v.value.value === undefined) return err({ kind: "unresolved", n, feature: f });
        taken[f] = v.value.value;
      }
      // The head's phrase values a case reads.
      const read: Record<string, string> = { ...taken };
      for (const c of rule.cases ?? [])
        for (const f of Object.keys(c.when))
          if (read[f] === undefined) {
            const v = phraseValue(head, f);
            if (!v.ok) return v;
            if (v.value.value !== undefined) read[f] = v.value.value;
          }
      const chosen = (rule.cases ?? []).find((c) => holds(read, c.when));
      for (const [f, v] of Object.entries(taken)) if (chosen?.gives[f] === undefined) agrees.push({ feature: f, value: v, rule: ruleOf(rule.id), from: head });
      for (const [f, v] of Object.entries(rule.gives ?? {})) if (chosen?.gives[f] === undefined) agrees.push({ feature: f, value: v, rule: ruleOf(rule.id) });
      for (const [f, v] of Object.entries(chosen?.gives ?? {})) agrees.push({ feature: f, value: v, rule: ruleOf(rule.id), branch: (chosen as { id: string }).id, from: head });
    }
    // What the word is given: its base's own values and those its lexemes bring.
    const own = lang.own.get(baseLexeme.id) ?? baseLexeme.feats ?? {};
    const given: Record<string, { value: string; by: string }> = {};
    for (const [f, v] of Object.entries(own)) given[f] = { value: v, by: baseLexeme.id };
    for (const [f, v] of Object.entries(base.feats ?? {})) given[f] = { value: v, by: baseLexeme.id };
    for (const w of word.lexemes) {
      if (w === base) continue;
      const l = lang.lexemes.get(lexemeId(w.lexeme));
      for (const [f, v] of Object.entries(l?.realises ?? {})) given[f] = { value: v, by: l?.id ?? w.lexeme };
    }
    for (const d of agrees) {
      const g = given[d.feature];
      if (g !== undefined && g.value !== d.value) return err({ kind: "disagrees", n, feature: d.feature, value: d.value, given: g.by });
    }
    let written: readonly WrittenLexeme[] = word.lexemes;
    let added: readonly string[] = [];
    const missingValues = agrees.filter((d) => given[d.feature] === undefined);
    if (missingValues.length > 0) {
      // The word's values (those it lists, then those it takes), and the lexemes that bring them all.
      const cell: Record<string, string> = Object.fromEntries(Object.entries(given).filter(([f]) => own[f] === undefined).map(([f, g]) => [f, g.value]));
      for (const d of missingValues) cell[d.feature] = d.value;
      const found = mergeFor(lang, baseLexeme.id, cell, options);
      if (found === undefined) return err({ kind: "no-merge", n, cell });
      const all = [...found.before, ...found.after];
      const listed = word.lexemes.filter((w) => w !== base).map((w) => lexemeId(w.lexeme));
      const stray = listed.find((id) => !all.includes(id));
      if (stray !== undefined) {
        const l = lang.lexemes.get(stray);
        const f = Object.keys(l?.realises ?? {})[0] ?? "";
        return err({ kind: "disagrees", n, feature: f, value: cell[f] ?? "", given: stray });
      }
      added = all.filter((id) => !listed.includes(id));
      written = [...found.before.map((l) => ({ lexeme: l })), { ...base, lexeme: baseLexeme.id, base: true }, ...found.after.map((l) => ({ lexeme: l }))];
    }
    const at = words.indexOf(word);
    const next = words[at + 1];
    const nextBase = next === undefined ? undefined : baseOf(next);
    const realised = realiseToken(lang, written, { ...options, ...(nextBase !== undefined && { next: lexemeId(nextBase.lexeme) }) });
    if (!realised.ok) return err({ kind: "word", n, error: realised.error });
    if (realised.value.missing !== undefined && realised.value.missing.length > 0) return err({ kind: "incomplete", n, missing: realised.value.missing });
    return ok({ n, lexemes: written, added, agrees, phrase: [], realisation: realised.value });
  };

  const out: PhraseRealisedWord[] = [];
  for (const w of words) {
    const made = wordAt(w.n);
    if (!made.ok) return made;
    // Its phrase's values that are not its own, for every feature a phrase rule names.
    const phrase: Derived[] = [];
    for (const feature of new Set(phraseRules.map((r) => r.feature))) {
      const v = phraseValue(w.n, feature);
      if (!v.ok) return v;
      phrase.push(...v.value.steps);
    }
    out.push({ ...made.value, phrase });
  }
  return ok(out);
};
