/**
 * Merging across words (a test run, ADR 0158 carried to phrases): one merge. A phrase is words joined by their relations
 * (a token's `head` and `rel`, ADR 0145), and a word merges onto its head's phrase as a lexeme merges onto its word: by
 * its part of speech's `on` (language.yaml `phrase`), read with the word merge's own host check (`hostVerdict`: `pos`,
 * `has`, `needs`, `lacks`, `at`, the first of `on` and `or` that takes it) off the host's phrase, never counting what the
 * word brings itself. On that host it shares the phrase's values of `agrees` (agreement) and has `as` (government), and
 * the lexemes that bring them are found as any word's are (`mergeFor`), then realised (`realiseToken`). What a word or
 * a lexeme `brings` onto its host's phrase (arb: an owner's definiteness onto its construct), and what a head's part of
 * speech `realises` onto the phrase it heads (a name is definite), stand outside the head word's own values: a phrase's
 * value is the one brought onto it, else its head word's. Pure: the language is given, nothing is spelled.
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
 * onto its phrase by a dependent word or a lexeme of its head (`brings`), or by its head's part of speech (`realises`).
 */
export interface Derived {
  readonly feature: string;
  readonly value: string;
  readonly by: "agrees" | "as" | "brings" | "realises";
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
  /** Which of its part of speech's hosts it merged by: 0 its `on`, then each of `on.or`; none for a word that heads the phrase. */
  readonly host?: number;
  /** The values it has from its host (`agrees`, `as`). */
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
    // What the word is given: its base's own values and those its lexemes bring. Its host may bring none of them again.
    const own = lang.own.get(baseLexeme.value.id) ?? baseLexeme.value.feats ?? {};
    const given: Record<string, { value: string; by: string }> = {};
    for (const [f, v] of Object.entries(own)) given[f] = { value: v, by: baseLexeme.value.id };
    for (const [f, v] of Object.entries(base.feats ?? {})) given[f] = { value: v, by: baseLexeme.value.id };
    for (const w of word.lexemes) {
      if (w === base) continue;
      const l = lang.lexemes.get(lexemeId(w.lexeme));
      for (const [f, v] of Object.entries(l?.realises ?? {})) given[f] = { value: v, by: l?.id ?? w.lexeme };
    }
    const headId = word.head === undefined ? "" : (baseOf(byN.get(word.head) as PhraseWord)?.lexeme ?? "");
    for (const d of agrees) {
      const g = given[d.feature];
      if (g !== undefined && g.value !== d.value) return err({ kind: "word", n, error: { kind: "twice", feature: d.feature, lexemes: [g.by, lexemeId(headId)] } });
    }
    let written: readonly WrittenLexeme[] = word.lexemes;
    let added: readonly string[] = [];
    const missingValues = agrees.filter((d) => given[d.feature] === undefined);
    if (missingValues.length > 0) {
      // The word's values (those it lists, then those its host gives), and the lexemes that bring them all.
      const cell: Record<string, string> = Object.fromEntries(Object.entries(given).filter(([f]) => own[f] === undefined).map(([f, g]) => [f, g.value]));
      for (const d of missingValues) cell[d.feature] = d.value;
      const found = mergeFor(lang, baseLexeme.value.id, cell, options);
      if (found === undefined) return err({ kind: "no-merge", n, cell });
      const all = [...found.before, ...found.after];
      const listed = word.lexemes.filter((w) => w !== base).map((w) => lexemeId(w.lexeme));
      const stray = listed.find((id) => !all.includes(id));
      if (stray !== undefined) {
        const f = Object.keys(lang.lexemes.get(stray)?.realises ?? {})[0] ?? "";
        return err({ kind: "word", n, error: { kind: "twice", feature: f, lexemes: [stray, lexemeId(headId)] } });
      }
      added = all.filter((id) => !listed.includes(id));
      written = [...found.before.map((l) => ({ lexeme: l })), { ...base, lexeme: baseLexeme.value.id, base: true }, ...found.after.map((l) => ({ lexeme: l }))];
    }
    const at = words.indexOf(word);
    const next = words[at + 1];
    const nextBase = next === undefined ? undefined : baseOf(next);
    const realised = realiseToken(lang, written, { ...options, ...(nextBase !== undefined && { next: lexemeId(nextBase.lexeme) }) });
    if (!realised.ok) return err({ kind: "word", n, error: realised.error });
    if (realised.value.missing !== undefined && realised.value.missing.length > 0) return err({ kind: "incomplete", n, missing: realised.value.missing });
    return ok({ n, lexemes: written, added, ...(host.value !== undefined && { host: host.value.index }), agrees, phrase: [], realisation: realised.value });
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
