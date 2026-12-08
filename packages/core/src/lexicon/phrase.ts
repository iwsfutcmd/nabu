/**
 * Merging across words (a test run, ADR 0158 carried to phrases): one merge. A phrase is words joined by their relations
 * (a token's `head` and `rel`, ADR 0145), and a word merges onto its head's phrase as a lexeme merges onto its word: by
 * its part of speech's `on` (language.yaml `phrase`), read with the word merge's own host check (`hostVerdict`: `pos`,
 * `has`, `needs`, `lacks`, `at`, the first of `on` and `or` that takes it) off the host's phrase, never counting what the
 * word brings itself. On that host it shares the phrase's values of `agrees` (agreement) and has `as` (government), and
 * the lexemes that bring them are found as any word's are (`mergeFor`), then realised (`realiseToken`). What a word or
 * a lexeme `brings` onto its host's phrase (arb: an owner's definiteness onto its construct), and what a head's part of
 * speech `realises` onto the phrase it heads (a name is definite), stand outside the head word's own values: a phrase's
 * value is the one brought onto it, else its head word's. A word's `on` may also have its host word `marks` its own
 * phrase's values (head-marking: chg's verb and predicate take their subject's person and number): the host's lexemes
 * that bring a marked feature are taken away (`removed`) and those that bring the dependent's values found by
 * `mergeFor`, the largest set of them that realises first (a value no lexeme brings stays unmarked: chg's 3sg).
 * Pure: the language is given, nothing is spelled.
 */
import type { Lexeme, MergeOn, UdFeatures } from "@nabu/schema";
import { err, ok, type Result } from "../result.ts";
import { hostVerdict, mergeFor, realiseToken, type CompiledLanguage, type MergeConditions, type Realisation, type RealiseError, type RealiseOptions, type WrittenLexeme } from "./realise.ts";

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

/**
 * A value a word has by the merge, and how: shared with its host's phrase (`agrees`), had on its host (`as`), brought
 * onto its phrase by a dependent word or a lexeme of its head (`brings`), or by its head's part of speech (`realises`),
 * or marked on it for a dependent (`marks`: chg's verb takes its subject's person).
 */
export interface Derived {
  readonly feature: string;
  readonly value: string;
  readonly by: "agrees" | "as" | "brings" | "realises" | "marks";
  /** The word it was read from: the head whose phrase it shares, or the dependent that brings it. */
  readonly from?: number;
  /** The lexeme that brings it, where a lexeme of the head word does. */
  readonly lexeme?: string;
}

export interface PhraseRealisedWord {
  readonly n: number;
  /** The lexemes it is written with, in the order the token writes them: those given, and those the merge brought. */
  readonly lexemes: readonly WrittenLexeme[];
  /** The lexemes the merge brought, which the word was not given. */
  readonly added: readonly string[];
  /** The lexemes it was given that the merge took away: those bringing a value its dependents have it mark otherwise. */
  readonly removed: readonly string[];
  /** Which of its part of speech's hosts it merged by: 0 its `on`, then each of `on.or`; none for a word that heads the phrase. */
  readonly host?: number;
  /** The values it has from its host (`agrees`, `as`) and those it marks for its dependents (`marks`). */
  readonly agrees: readonly Derived[];
  /** Its phrase's values that are not its own word's (`brings`, `realises`). */
  readonly phrase: readonly Derived[];
  readonly realisation: Realisation;
}

export type PhraseError =
  /** A word's merge failed as a word's does: a host refuses it (`attach`), a value brought twice (`twice`), or its realisation. */
  | { readonly kind: "word"; readonly n: number; readonly error: RealiseError }
  | { readonly kind: "head"; readonly n: number; readonly head: number }
  | { readonly kind: "cycle"; readonly n: number }
  /** What the word or its host's phrase still lacks: values its host's conditions wait for, or its token's requirements. */
  | { readonly kind: "incomplete"; readonly n: number; readonly missing: readonly string[] }
  /** No set of lexemes brings the values it must have. */
  | { readonly kind: "no-merge"; readonly n: number; readonly cell: UdFeatures };

const lexemeId = (id: string): string => (id.startsWith("lexeme:") ? id : `lexeme:${id}`);

/** Every subset of a list, the largest first, each in the list's order. */
const subsetsOf = <T>(items: readonly T[]): readonly (readonly T[])[] => {
  const all: T[][] = [];
  for (let mask = (1 << items.length) - 1; mask >= 0; mask--) all.push(items.filter((_, i) => (mask & (1 << i)) !== 0));
  return all.sort((a, b) => b.length - a.length);
};

const baseOf = (word: PhraseWord): WrittenLexeme | undefined => (word.lexemes.length === 1 ? word.lexemes[0] : word.lexemes.find((w) => w.base === true));

/** The features a host's conditions read off its phrase. */
const mentioned = (c: MergeConditions): readonly string[] => [...new Set([...Object.keys(c.has ?? {}), ...(c.needs ?? []), ...(c.lacks ?? [])])];

/** A host and its place among its part of speech's (0 its `on`). */
interface Host {
  readonly conditions: MergeOn;
  readonly index: number;
}

/**
 * A phrase realised (ADR 0158 carried to phrases): every word, in the order given, with the lexemes it is written with.
 * `options` are each word's (blocking, pinned forms, forms that pin spellings only); `next` is set to the base of the word after it.
 */
export const realisePhrase = (lang: CompiledLanguage, words: readonly PhraseWord[], options: Pick<RealiseOptions, "blocking" | "pinned" | "spellings"> = {}): Result<readonly PhraseRealisedWord[], PhraseError> => {
  const byN = new Map(words.map((w) => [w.n, w]));
  const roles = lang.declared.phrase ?? {};
  const blocking = options.blocking !== false;
  const hosts = new Map<number, Result<Host | undefined, PhraseError>>();
  const done = new Map<number, Result<PhraseRealisedWord, PhraseError>>();
  const busy = new Set<string>();

  const baseLexemeOf = (word: PhraseWord): Result<Lexeme, PhraseError> => {
    const base = baseOf(word);
    const lexeme = base === undefined ? undefined : lang.lexemes.get(lexemeId(base.lexeme));
    return lexeme === undefined ? err({ kind: "word", n: word.n, error: { kind: "unknown-lexeme", lexeme: base?.lexeme ?? "" } }) : ok(lexeme);
  };

  // The hosts a word's part of speech merges onto by its relation, each with its place.
  const candidates = (word: PhraseWord, base: Lexeme): readonly Host[] => {
    const on = base.pos === undefined ? undefined : roles[base.pos]?.on;
    if (on === undefined) return [];
    const { or, ...first } = on;
    return [first as MergeOn, ...(or ?? []).map((c) => ({ ...c, at: on.at }) as MergeOn)].map((conditions, index) => ({ conditions, index })).filter((h) => h.conditions.rel === word.rel);
  };

  // A feature's value for the phrase `n` heads, but for what `exclude` brings: what a word or a lexeme brings onto it,
  // else what its head's part of speech realises onto it, else its head word's own.
  const phraseValue = (n: number, feature: string, exclude?: number): Result<Derived | { readonly value?: string; readonly by?: undefined }, PhraseError> => {
    const key = `${n}:${feature}:${exclude ?? ""}`;
    if (busy.has(key)) return err({ kind: "cycle", n });
    busy.add(key);
    try {
      const word = wordAt(n);
      if (!word.ok) return word;
      const brought: Derived[] = [];
      for (const d of words) {
        if (d.head !== n || d.n === exclude) continue;
        const base = baseLexemeOf(d);
        if (!base.ok) return base;
        if (!candidates(d, base.value).some((h) => h.conditions.brings?.includes(feature) === true)) continue;
        const host = hostFor(d);
        if (!host.ok) return host;
        if (host.value?.conditions.brings?.includes(feature) !== true) continue;
        const theirs = phraseValue(d.n, feature);
        if (!theirs.ok) return theirs;
        if (theirs.value.value !== undefined) brought.push({ feature, value: theirs.value.value, by: "brings", from: d.n });
      }
      for (const w of word.value.lexemes) {
        if (w.base === true) continue;
        const lexeme = lang.lexemes.get(lexemeId(w.lexeme));
        if (lexeme?.on?.brings?.includes(feature) !== true) continue;
        const value = (lang.own.get(lexeme.id) ?? lexeme.feats ?? {})[feature];
        if (value !== undefined) brought.push({ feature, value, by: "brings", lexeme: lexeme.id });
      }
      if (brought.length > 1) {
        const [a, b] = brought as [Derived, Derived];
        return err({ kind: "word", n, error: { kind: "twice", feature, lexemes: [a.lexeme ?? `${a.from ?? ""}`, b.lexeme ?? `${b.from ?? ""}`] } });
      }
      if (brought[0] !== undefined) return ok(brought[0]);
      const base = baseLexemeOf(byN.get(n) as PhraseWord);
      if (!base.ok) return base;
      const realised = base.value.pos === undefined ? undefined : roles[base.value.pos]?.realises?.[feature];
      if (realised !== undefined) return ok({ feature, value: realised, by: "realises" });
      const own = word.value.realisation.feats?.[feature];
      return ok(own === undefined ? {} : { value: own });
    } finally {
      busy.delete(key);
    }
  };

  // The host a dependent merges by: the first of its part of speech's hosts for its relation that takes its head's phrase
  // (read as the word merge reads a word), else the first that waits (the phrase lacks what it reads), else the first
  // that refuses. None for a word that heads the phrase.
  const hostFor = (word: PhraseWord): Result<Host | undefined, PhraseError> => {
    const known = hosts.get(word.n);
    if (known !== undefined) return known;
    const found = ((): Result<Host | undefined, PhraseError> => {
      if (word.rel === undefined && word.head === undefined) return ok(undefined);
      const head = word.head === undefined ? undefined : byN.get(word.head);
      if (head === undefined) return err({ kind: "head", n: word.n, head: word.head ?? 0 });
      const base = baseLexemeOf(word);
      if (!base.ok) return base;
      const headBase = baseLexemeOf(head);
      if (!headBase.ok) return headBase;
      const all = candidates(word, base.value);
      if (all.length === 0) return err({ kind: "word", n: word.n, error: { kind: "attach", lexeme: base.value.id, rel: word.rel ?? "" } });
      const side = words.indexOf(word) < words.indexOf(head) ? "before" : "after";
      const judged: { readonly host: Host; readonly kind: string; readonly error?: RealiseError; readonly waits?: readonly string[] }[] = [];
      for (const host of all) {
        if (host.conditions.at !== undefined && host.conditions.at !== side) {
          judged.push({ host, kind: "refuses", error: { kind: "attach", lexeme: base.value.id, at: host.conditions.at } });
          continue;
        }
        const others: Record<string, string> = {};
        for (const f of mentioned(host.conditions)) {
          const v = phraseValue(head.n, f, word.n);
          if (!v.ok) return v;
          if (v.value.value !== undefined) others[f] = v.value.value;
        }
        const verdict = hostVerdict(headBase.value, base.value, host.conditions, others, others, new Set(), blocking);
        judged.push({ host, kind: verdict.kind, ...(verdict.kind === "refuses" && { error: verdict.error }), ...(verdict.kind === "waits" && { waits: verdict.features }) });
      }
      const takes = judged.find((j) => j.kind === "takes");
      if (takes !== undefined) return ok(takes.host);
      const waits = judged.find((j) => j.kind === "waits");
      if (waits !== undefined) return err({ kind: "incomplete", n: head.n, missing: waits.waits ?? [] });
      return err({ kind: "word", n: word.n, error: judged[0]?.error as RealiseError });
    })();
    hosts.set(word.n, found);
    return found;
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
    const base = baseOf(word) as WrittenLexeme;
    const baseLexeme = baseLexemeOf(word);
    if (!baseLexeme.ok) return baseLexeme;
    const host = hostFor(word);
    if (!host.ok) return host;
    const agrees: Derived[] = [];
    const c = host.value?.conditions;
    if (c !== undefined && word.head !== undefined) {
      for (const f of c.agrees ?? []) {
        if (c.as?.[f] !== undefined) return err({ kind: "word", n, error: { kind: "twice", feature: f, lexemes: ["agrees", "as"] } });
        const v = phraseValue(word.head, f);
        if (!v.ok) return v;
        if (v.value.value === undefined) return err({ kind: "incomplete", n: word.head, missing: [f] });
        agrees.push({ feature: f, value: v.value.value, by: "agrees", from: word.head });
      }
      for (const [f, v] of Object.entries(c.as ?? {})) agrees.push({ feature: f, value: v, by: "as", from: word.head });
    }
    // What its dependents have it mark (`marks`: head-marking agreement), each value under this word's feature.
    const marked: Derived[] = [];
    // The features it marks that its dependents leave without a value (sizlär says no Polite): a lexeme bringing a value
    // it marks may bring one of these too (-siz says Polite=Form beside -lär).
    const leftOpen = new Set<string>();
    for (const d of words) {
      if (d.head !== n) continue;
      // Only a dependent whose part of speech marks anything is asked its host: the others' hosts read this word.
      const dBase = baseLexemeOf(d);
      if (!dBase.ok) return dBase;
      if (!candidates(d, dBase.value).some((h) => h.conditions.marks !== undefined)) continue;
      const theirs = hostFor(d);
      if (!theirs.ok) return theirs;
      for (const [from, to] of Object.entries(theirs.value?.conditions.marks ?? {})) {
        const v = phraseValue(d.n, from);
        if (!v.ok) return v;
        if (v.value.value === undefined) {
          leftOpen.add(to);
          continue;
        }
        const other = marked.find((m) => m.feature === to);
        if (other !== undefined && other.value !== v.value.value) return err({ kind: "word", n, error: { kind: "twice", feature: to, lexemes: [`${other.from ?? ""}`, `${d.n}`] } });
        if (other === undefined) marked.push({ feature: to, value: v.value.value, by: "marks", from: d.n });
      }
    }
    // It marks them where a lexeme it lists brings one of those features (taken away, to be found again), or where its
    // word lacks one it requires; a word that writes none (chg's predicate with no copula: män bay) is left as written.
    const targets = new Set(marked.map((m) => m.feature));
    const bringsTarget = (w: WrittenLexeme): boolean => w !== base && Object.keys(lang.lexemes.get(lexemeId(w.lexeme))?.realises ?? {}).some((f) => targets.has(f));
    const removed = word.lexemes.filter(bringsTarget);
    let marking = removed.length > 0;
    if (!marking && targets.size > 0) {
      const bare = realiseToken(lang, word.lexemes, options);
      marking = bare.ok && (bare.value.missing ?? []).some((f) => targets.has(f));
    }
    const kept = marking ? word.lexemes.filter((w) => !removed.includes(w)) : word.lexemes;
    // What the word is given: its base's own values and those its lexemes bring. Its host may bring none of them again.
    const own = lang.own.get(baseLexeme.value.id) ?? baseLexeme.value.feats ?? {};
    const given: Record<string, { value: string; by: string }> = {};
    for (const [f, v] of Object.entries(own)) given[f] = { value: v, by: baseLexeme.value.id };
    for (const [f, v] of Object.entries(base.feats ?? {})) given[f] = { value: v, by: baseLexeme.value.id };
    for (const w of kept) {
      if (w === base) continue;
      const l = lang.lexemes.get(lexemeId(w.lexeme));
      for (const [f, v] of Object.entries(l?.realises ?? {})) given[f] = { value: v, by: l?.id ?? w.lexeme };
    }
    const headId = word.head === undefined ? "" : (baseOf(byN.get(word.head) as PhraseWord)?.lexeme ?? "");
    for (const d of agrees) {
      const g = given[d.feature];
      if (g !== undefined && g.value !== d.value) return err({ kind: "word", n, error: { kind: "twice", feature: d.feature, lexemes: [g.by, lexemeId(headId)] } });
    }
    const at = words.indexOf(word);
    const next = words[at + 1];
    const nextBase = next === undefined ? undefined : baseOf(next);
    const realiseOptions = { ...options, ...(nextBase !== undefined && { next: lexemeId(nextBase.lexeme) }) };
    const missingValues = agrees.filter((d) => given[d.feature] === undefined);
    if (missingValues.length === 0 && !marking) {
      const realised = realiseToken(lang, word.lexemes, realiseOptions);
      if (!realised.ok) return err({ kind: "word", n, error: realised.error });
      if (realised.value.missing !== undefined && realised.value.missing.length > 0) return err({ kind: "incomplete", n, missing: realised.value.missing });
      return ok({ n, lexemes: word.lexemes, added: [], removed: [], ...(host.value !== undefined && { host: host.value.index }), agrees, phrase: [], realisation: realised.value });
    }
    // The word's values (those it keeps, then those its host gives and those it marks), and the lexemes that bring them
    // all. What it marks is tried whole, then with fewer values: a value no lexeme of it can bring is left unmarked.
    const cellOf: Record<string, string> = Object.fromEntries(Object.entries(given).filter(([f]) => own[f] === undefined).map(([f, g]) => [f, g.value]));
    for (const d of missingValues) cellOf[d.feature] = d.value;
    const listed = kept.filter((w) => w !== base).map((w) => lexemeId(w.lexeme));
    const open = [...leftOpen].filter((f) => !marked.some((m) => m.feature === f));
    const tries = marking ? subsetsOf(marked) : [[]];
    let last: PhraseError = { kind: "no-merge", n, cell: cellOf };
    const attempts = tries.flatMap((subset) => {
      const cell: Record<string, string> = { ...cellOf };
      for (const m of subset) cell[m.feature] = m.value;
      return [{ subset, cell, open: [] as readonly string[] }, ...(marking && open.length > 0 ? [{ subset, cell, open }] : [])];
    });
    for (const { subset, cell, open: leaves } of attempts) {
      const found = mergeFor(lang, baseLexeme.value.id, cell, { ...options, open: leaves });
      if (found === undefined) {
        last = { kind: "no-merge", n, cell };
        continue;
      }
      const all = [...found.before, ...found.after];
      const stray = listed.find((id) => !all.includes(id));
      if (stray !== undefined) {
        const f = Object.keys(lang.lexemes.get(stray)?.realises ?? {})[0] ?? "";
        last = { kind: "word", n, error: { kind: "twice", feature: f, lexemes: [stray, lexemeId(headId)] } };
        continue;
      }
      const written: readonly WrittenLexeme[] = [...found.before.map((l) => ({ lexeme: l })), { ...base, lexeme: baseLexeme.value.id, base: true }, ...found.after.map((l) => ({ lexeme: l }))];
      const realised = realiseToken(lang, written, realiseOptions);
      if (!realised.ok) {
        last = { kind: "word", n, error: realised.error };
        continue;
      }
      if (realised.value.missing !== undefined && realised.value.missing.length > 0) {
        last = { kind: "incomplete", n, missing: realised.value.missing };
        continue;
      }
      const added = all.filter((id) => !listed.includes(id) && !removed.some((w) => lexemeId(w.lexeme) === id));
      const taken = removed.map((w) => lexemeId(w.lexeme)).filter((id) => !all.includes(id));
      return ok({ n, lexemes: written, added, removed: taken, ...(host.value !== undefined && { host: host.value.index }), agrees: [...agrees, ...subset], phrase: [], realisation: realised.value });
    }
    return err(last);
  };

  // Every feature something brings onto a phrase: what a word's phrase value is reported for.
  const phraseFeatures = new Set<string>();
  for (const role of Object.values(roles)) {
    for (const c of role.on === undefined ? [] : [role.on, ...(role.on.or ?? [])]) for (const f of c.brings ?? []) phraseFeatures.add(f);
    for (const f of Object.keys(role.realises ?? {})) phraseFeatures.add(f);
  }
  for (const l of lang.lexemes.values()) for (const f of l.on?.brings ?? []) phraseFeatures.add(f);

  const out: PhraseRealisedWord[] = [];
  for (const w of words) {
    const made = wordAt(w.n);
    if (!made.ok) return made;
    const phrase: Derived[] = [];
    for (const feature of phraseFeatures) {
      const v = phraseValue(w.n, feature);
      if (!v.ok) return v;
      if (v.value.by !== undefined) phrase.push(v.value);
    }
    out.push({ ...made.value, phrase });
  }
  return ok(out);
};
