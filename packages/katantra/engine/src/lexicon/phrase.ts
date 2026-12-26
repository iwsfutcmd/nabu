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
import type { DropBefore, Lexeme, MergeOn, UdFeatures, Unmarked } from "../generated/schema.ts";
import { err, ok, type Result } from "../result.ts";
import { hasValues, hostVerdict, mergeFor, realiseToken, type CompiledLanguage, type MergeConditions, type Realisation, type RealiseError, type RealiseOptions, type WrittenLexeme } from "./realise.ts";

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
  /** The lexemes it was given that the merge took away: those bringing a value its dependents have it mark otherwise, or, in a swap, one it agrees in otherwise (`remake`). */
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
  /** A head that must have a word by a relation, for what it and its dependent by `controller` are, has none (`required`, ADR 0188: *ja bola). */
  | { readonly kind: "required"; readonly n: number; readonly rel: string }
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
const mentioned = (c: MergeConditions): readonly string[] => [...new Set([...Object.keys(c.has ?? {}), ...(c.needs ?? []), ...(c.lacks ?? []).filter((f) => !f.startsWith("lexeme:"))])];

/** Each language's lexemes by concept (ADR 0145): those that differ only socially. */
const conceptIndex = new WeakMap<CompiledLanguage, ReadonlyMap<string, readonly Lexeme[]>>();

/** The lexemes of `l`'s concept and part of speech but `l` itself, by id: what honour may put in its place. */
const counterpartsOf = (lang: CompiledLanguage, l: Lexeme): readonly Lexeme[] => {
  let index = conceptIndex.get(lang);
  if (index === undefined) {
    const built = new Map<string, Lexeme[]>();
    for (const x of [...lang.lexemes.values()].sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))) if (x.concept !== undefined) (built.get(x.concept) ?? built.set(x.concept, []).get(x.concept))?.push(x);
    index = built;
    conceptIndex.set(lang, index);
  }
  return l.concept === undefined ? [] : (index.get(l.concept) ?? []).filter((x) => x.id !== l.id && x.pos === l.pos);
};

/** A host and its place among its part of speech's (0 its `on`); `framed`, a slot of its head's frame (ADR 0186). */
interface Host {
  readonly conditions: MergeOn;
  readonly index: number;
  readonly framed?: true;
}

/** Values a word has because its dependent `from` opens them (`opens`, ADR 0189). */
export interface Opened {
  readonly from: number;
  readonly feats: Readonly<Record<string, string>>;
}

/**
 * What a word does not take of the values it would mark or agree in (`unmarked`), by feature: nothing in its place
 * (undefined: left unmarked), or another value (`as`: apc's feminine singular for a plural that names no person, #474).
 */
export type Leaving = Readonly<Record<string, string | undefined>>;

/** Whether an `unmarked` entry is said of a word: its values (`where`) and its base's semantic class. */
const unmarkedFits = (u: Unmarked[number], entry: Lexeme, value: (feature: string) => string | undefined): boolean =>
  Object.entries(u.where ?? {}).every(([f, v]) => value(f) === v || v.split(",").includes(value(f) ?? "")) &&
  (u.semantic === undefined || (entry.semantic ?? []).includes(u.semantic)) &&
  (u.notSemantic === undefined || !(entry.semantic ?? []).includes(u.notSemantic));

/** A slot of a head's frame (ADR 0186): what the head takes by one relation. */
export type FrameSlot = NonNullable<Lexeme["frame"]>[string];

/** Whether a form may stand for every value of `feats`: one written alike for several (grc's neuter, Acc,Nom,Voc) may be any of them. */
const mayHave = (written: UdFeatures, feats: UdFeatures): boolean => Object.entries(feats).every(([f, v]) => (written[f] ?? "").split(",").some((x) => v.split(",").includes(x)));

/**
 * Whether a word whose base is `dependent`, standing on `side` of its head, fits a frame slot: its part of speech, its
 * place, and the values the slot governs (`as`, ADR 0190: a predicate noun's nominative), read off it as `written`.
 */
const fitsSlot = (slot: FrameSlot, dependent: Lexeme, side: "before" | "after", written: () => UdFeatures): boolean =>
  (slot.at === undefined || slot.at === side) &&
  (slot.pos === undefined || (dependent.pos !== undefined && slot.pos.some((p) => p === dependent.pos))) &&
  (slot.as === undefined || mayHave(written(), slot.as));

/** A word's values as its own lexemes give them. */
const writtenFeats = (lang: CompiledLanguage, word: PhraseWord, options: Pick<RealiseOptions, "blocking" | "pinned" | "spellings">): UdFeatures => {
  const r = realiseToken(lang, word.lexemes, options);
  return r.ok ? (r.value.feats ?? {}) : {};
};

/**
 * A phrase realised (ADR 0158 carried to phrases): every word, in the order given, with the lexemes it is written with.
 * `options` are each word's (blocking, pinned forms, forms that pin spellings only); `next` is set to the base of the word after it.
 * `leave` names, by word, features it marks that it leaves unmarked (its host's `unmarked`: `phraseVariants`): the
 * lexemes that bring them are taken away and not found again; where none leaves the feature without a value, the
 * feature's other values are tried (fa: a singular verb beside an inanimate plural). A feature given a value there takes
 * it in place of the one it would mark or agree in (`as`: apc es-siyyarat ghalye, #474). A word `leave` does not name
 * that is written with all of an entry's `as` keeps them: the course may write either.
 * `remake` (a swap: `swapsAt`, `putsAt`; the owner on #318 and #453, 2026-12-20): a word whose lexemes bring another
 * value of a feature it agrees in than its host's phrase has (sk brat beside my sme) has them taken away and is made
 * again with its host's (my sme bratia), as a head's are for what it marks; a value its base has of itself (a noun's
 * gender) or its token chooses is not remade, and the merge refuses it (`twice`). Without it, a word that agrees
 * otherwise is an error, so the compiler still catches an authored agreement slip.
 * `opened` gives, by word, values a dependent opens on it (`opens`, ADR 0189: `phraseVariants`), had as governed ones are.
 */
export const realisePhrase = (lang: CompiledLanguage, words: readonly PhraseWord[], options: Pick<RealiseOptions, "blocking" | "pinned" | "spellings"> = {}, leave: ReadonlyMap<number, Leaving> = new Map(), remake = false, opened: ReadonlyMap<number, Opened> = new Map()): Result<readonly PhraseRealisedWord[], PhraseError> => {
  const byN = new Map(words.map((w) => [w.n, w]));
  const roles = lang.declared.phrase ?? {};
  const blocking = options.blocking !== false;
  const hosts = new Map<number, Result<Host | undefined, PhraseError>>();
  const done = new Map<number, Result<PhraseRealisedWord, PhraseError>>();
  const busy = new Set<string>();
  // A word of a phrase lexeme (ADR 0170: šukr qïl-, two words naming šukr-qïl-) is realised as that word of it: its
  // place among the words before it that name the same phrase, side by side (`RealiseOptions.word`).
  const phraseWordOf = (word: PhraseWord): number | undefined => {
    const id = baseOf(word)?.lexeme;
    if (id === undefined || lang.composites.get(lexemeId(id))?.phrase === undefined) return undefined;
    let k = 0;
    for (let at = words.indexOf(word) - 1; at >= 0 && baseOf(words[at] as PhraseWord)?.lexeme === id; at--) k++;
    return k;
  };
  const optionsOf = (word: PhraseWord): RealiseOptions => {
    const k = phraseWordOf(word);
    return k === undefined ? options : { ...options, word: k };
  };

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
    return [first, ...(or ?? []).map((c) => ({ ...c, at: on.at }) as MergeOn)].map((conditions, index) => ({ conditions, index })).filter((h) => h.conditions.rel === word.rel);
  };

  // What the words that merge onto word `n` bring onto its phrase of `feature` (`brings`), but for `exclude`.
  const broughtOnto = (n: number, feature: string, exclude?: number): Result<Derived[], PhraseError> => {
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
    return ok(brought);
  };

  // A feature's value for the phrase `n` heads, but for what `exclude` brings: what a word or a lexeme brings onto it,
  // else what its head's part of speech realises onto it, else its head word's own, else its part of speech's `default`.
  const phraseValue = (n: number, feature: string, exclude?: number): Result<Derived | { readonly value?: string; readonly by?: undefined }, PhraseError> => {
    const key = `${n}:${feature}:${exclude ?? ""}`;
    if (busy.has(key)) return err({ kind: "cycle", n });
    busy.add(key);
    try {
      const word = wordAt(n);
      if (!word.ok) return word;
      const words0 = broughtOnto(n, feature, exclude);
      if (!words0.ok) return words0;
      const brought: Derived[] = [...words0.value];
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
      // A bound lexeme written as a word of its own has what it realises onto a host (apc's article in Arabizi: el bet).
      const own = word.value.realisation.feats?.[feature] ?? base.value.realises?.[feature];
      if (own !== undefined) return ok({ value: own });
      const fallback = base.value.pos === undefined ? undefined : roles[base.value.pos]?.default?.[feature];
      return ok(fallback === undefined ? {} : { feature, value: fallback, by: "realises" });
    } finally {
      busy.delete(key);
    }
  };

  // The word a host's conditions and agreement are read off where it names a `controller` (ADR 0187): the head's other
  // dependent by that relation (sk ja som brat: brat's number is ja's). None: they are read off the head.
  const controlling = (word: PhraseWord, c: MergeOn): PhraseWord | undefined =>
    c.controller === undefined || word.head === undefined ? undefined : words.find((d) => d.n !== word.n && d.head === word.head && d.rel === c.controller);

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
      const side = words.indexOf(word) < words.indexOf(head) ? "before" : "after";
      // A relation its own part of speech states no host for stands where its head's frame has a slot it fits (ADR 0186:
      // yue 雞 as 飲's object), merging nothing.
      const slot = all.length === 0 && word.rel !== undefined ? headBase.value.frame?.[word.rel] : undefined;
      if (slot !== undefined && fitsSlot(slot, base.value, side, () => writtenFeats(lang, word, options))) return ok({ conditions: { rel: word.rel as string }, index: 0, framed: true });
      if (all.length === 0) return err({ kind: "word", n: word.n, error: { kind: "attach", lexeme: base.value.id, rel: word.rel ?? "" } });
      const judged: { readonly host: Host; readonly kind: string; readonly error?: RealiseError; readonly waits?: readonly string[] }[] = [];
      // A word some host of whose relation marks its head reads every host of it off the head as written: the head's
      // phrase waits on what this word marks (mr's subject of a past verb with an object, which marks nothing there).
      const marksAny = all.some((h) => h.conditions.marks !== undefined);
      // A host for words of a semantic class, or of none (`semantic`, `notSemantic`; ADR 0186): read off this word's own
      // base (the owner on #453: es familia, sk rodina, of the class group, keep their own number).
      const classes = base.value.semantic ?? [];
      for (const host of all) {
        if (host.conditions.at !== undefined && host.conditions.at !== side) {
          judged.push({ host, kind: "refuses", error: { kind: "attach", lexeme: base.value.id, at: host.conditions.at } });
          continue;
        }
        const { semantic, notSemantic } = host.conditions;
        if ((semantic !== undefined && !classes.includes(semantic)) || (notSemantic !== undefined && classes.includes(notSemantic))) {
          judged.push({ host, kind: "refuses", error: { kind: "attach", lexeme: base.value.id, ...(semantic !== undefined && { semantic }), ...(notSemantic !== undefined && { notSemantic }) } });
          continue;
        }
        const others: Record<string, string> = {};
        // Read off the head's dependent by `controller` (ADR 0187: sk's predicate noun, its head's subject), else the head.
        const from = controlling(word, host.conditions) ?? head;
        for (const f of mentioned(host.conditions)) {
          // A host the word marks is read as written: what it marks would change what its conditions read.
          if (marksAny) {
            const v = written(from)[f] ?? written(head)[f];
            if (v !== undefined) others[f] = v;
            continue;
          }
          const v = phraseValue(from.n, f, from === head ? word.n : undefined);
          if (!v.ok) return v;
          // A value the controller leaves open is read off the head, which marks it.
          const w = v.value.value === undefined && from !== head ? phraseValue(head.n, f, word.n) : v;
          if (!w.ok) return w;
          if (w.value.value !== undefined) others[f] = w.value.value;
        }
        const verdict = hostVerdict(headBase.value, base.value, host.conditions, others, others, new Set(), blocking, new Set(head.lexemes.map((l) => lexemeId(l.lexeme))));
        judged.push({ host, kind: verdict.kind, ...(verdict.kind === "refuses" && { error: verdict.error }), ...(verdict.kind === "waits" && { waits: verdict.features }) });
      }
      // Of the hosts that take it, the first whose government (`as`) the word's own values agree with: mr's object with
      // -ला, in the oblique, is the neutral past's (त्याने मुलाला पाहिले), never the object a past verb agrees with, in
      // the direct case. None agreeing, the first that takes, whose `as` the merge then refuses.
      const own = written(word);
      const governs = (h: Host): boolean => Object.entries(h.conditions.as ?? {}).every(([f, v]) => own[f] === undefined || own[f] === v || v.split(",").includes(own[f] ?? ""));
      const takes = judged.find((j) => j.kind === "takes" && governs(j.host)) ?? judged.find((j) => j.kind === "takes");
      if (takes !== undefined) return ok(takes.host);
      const waits = judged.find((j) => j.kind === "waits");
      if (waits !== undefined) return err({ kind: "incomplete", n: head.n, missing: waits.waits ?? [] });
      return err({ kind: "word", n: word.n, error: judged[0]?.error as RealiseError });
    })();
    hosts.set(word.n, found);
    return found;
  };

  // A word's values as its own lexemes give them, before any merge across words.
  const writtenValues = new Map<number, UdFeatures>();
  const written = (word: PhraseWord): UdFeatures => {
    const known = writtenValues.get(word.n);
    if (known !== undefined) return known;
    const r = realiseToken(lang, word.lexemes, optionsOf(word));
    const values = r.ok ? (r.value.feats ?? {}) : {};
    writtenValues.set(word.n, values);
    return values;
  };

  // The values word `n` takes in place of those it would share or mark (`unmarked`'s `as`), where the entry is said of the
  // word whose values they are: as `leave` has it, else as it is written. `to` is this word's feature for one of theirs.
  const insteadFor = (word: PhraseWord, of: number, c: MergeOn, to: (feature: string) => string | undefined): UdFeatures => {
    const asked = leave.get(word.n);
    if (asked !== undefined) return Object.fromEntries(Object.entries(asked).filter((e): e is [string, string] => e[1] !== undefined));
    const theirs = byN.get(of);
    const entry = theirs === undefined ? undefined : baseLexemeOf(theirs);
    if (entry === undefined || !entry.ok) return {};
    for (const u of c.unmarked ?? []) {
      if (u.as === undefined) continue;
      const as = Object.fromEntries(Object.entries(u.as).flatMap(([f, v]) => { const g = to(f); return g === undefined ? [] : [[g, v]]; }));
      const value = (f: string): string | undefined => { const v = phraseValue(of, f); return v.ok ? v.value.value : undefined; };
      if (hasValues(written(word), as) && unmarkedFits(u, entry.value, value)) return as;
    }
    return {};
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
    let word = byN.get(n) as PhraseWord;
    let base = baseOf(word) as WrittenLexeme;
    const baseLexeme = baseLexemeOf(word);
    if (!baseLexeme.ok) return baseLexeme;
    let baseEntry: Lexeme = baseLexeme.value;
    const host = hostFor(word);
    if (!host.ok) return host;
    const agrees: Derived[] = [];
    const c = host.value?.conditions;
    let instead: UdFeatures = {};
    if (c !== undefined && word.head !== undefined) {
      // Its head's dependent by `controller` where there is one (ADR 0187), else its head.
      // A value the controller leaves open (sk on, its number its token's to choose) is its head's, which marks it.
      const controller = controlling(word, c)?.n;
      if (c.unmarked !== undefined && c.agrees !== undefined) instead = insteadFor(word, controller ?? word.head, c, (f) => f);
      for (const [f, v] of Object.entries(instead)) agrees.push({ feature: f, value: v, by: "as", from: controller ?? word.head });
      for (const f of c.agrees ?? []) {
        if (instead[f] !== undefined) continue;
        if (c.as?.[f] !== undefined) return err({ kind: "word", n, error: { kind: "twice", feature: f, lexemes: ["agrees", "as"] } });
        const theirs = controller === undefined ? undefined : phraseValue(controller, f);
        if (theirs !== undefined && !theirs.ok) return theirs;
        const from = theirs?.value.value !== undefined && controller !== undefined ? controller : word.head;
        const v = from === word.head ? phraseValue(word.head, f) : (theirs as Result<{ readonly value?: string }, PhraseError>);
        if (!v.ok) return v;
        if (v.value.value === undefined) return err({ kind: "incomplete", n: from, missing: [f] });
        agrees.push({ feature: f, value: v.value.value, by: "agrees", from });
      }
      for (const [f, v] of Object.entries(c.as ?? {})) agrees.push({ feature: f, value: v, by: "as", from: word.head });
    }
    const given0 = opened.get(n);
    for (const [f, v] of Object.entries(given0?.feats ?? {})) agrees.push({ feature: f, value: v, by: "as", from: given0?.from ?? n });
    // What its dependents have it mark (`marks`: head-marking agreement), each value under this word's feature.
    const marked: Derived[] = [];
    // What its dependents have its base mark (`marksOnly`), each with the only values marked.
    const byBase: { readonly feature: string; readonly value: string; readonly only: readonly string[]; readonly from: number }[] = [];
    // The features it marks that its dependents leave without a value (sizlär says no Polite): a lexeme bringing a value
    // it marks may bring one of these too (-siz says Polite=Form beside -lär).
    const leftOpen = new Set<string>();
    // Of those, the ones a dependent leaves open that are lexical to its category (language.yaml `lexical`): a value it
    // may have of itself and not store (sk ja, the speaker's gender), never one it cannot have (hbo's noun, no person).
    const ownOpen = new Set<string>();
    for (const d of words) {
      if (d.head !== n) continue;
      // Only a dependent whose part of speech marks anything is asked its host: the others' hosts read this word.
      const dBase = baseLexemeOf(d);
      if (!dBase.ok) return dBase;
      if (!candidates(d, dBase.value).some((h) => h.conditions.marks !== undefined)) continue;
      const theirs = hostFor(d);
      if (!theirs.ok) return theirs;
      const marks: Readonly<Record<string, string>> = theirs.value?.conditions.marks ?? {};
      const instead = theirs.value?.conditions.unmarked === undefined ? {} : insteadFor(word, d.n, theirs.value.conditions, (f) => marks[f]);
      for (const [from, to] of Object.entries(marks)) {
        const v: ReturnType<typeof phraseValue> = instead[to] === undefined ? phraseValue(d.n, from) : ok({ value: instead[to] });
        if (!v.ok) return v;
        // Only some values marked (`marksOnly`: honour): taken by the base's counterpart, below, never by a lexeme it lists.
        const only = theirs.value?.conditions.marksOnly?.[from];
        if (only !== undefined) {
          if (v.value.value !== undefined && !byBase.some((m) => m.feature === to)) byBase.push({ feature: to, value: v.value.value, only, from: d.n });
          continue;
        }
        if (v.value.value === undefined) {
          leftOpen.add(to);
          if (dBase.value.pos !== undefined && (lang.declared.lexical?.[dBase.value.pos] ?? []).includes(from)) ownOpen.add(to);
          continue;
        }
        const other = marked.find((m) => m.feature === to);
        if (other !== undefined && other.value !== v.value.value) return err({ kind: "word", n, error: { kind: "twice", feature: to, lexemes: [`${other.from ?? ""}`, `${d.n}`] } });
        if (other === undefined) marked.push({ feature: to, value: v.value.value, by: "marks", from: d.n });
      }
    }
    // Its base takes what they mark by honour: its counterpart of the same concept that has the value, or, the value given
    // up, one that has none of the marked values (the dependent's own value first). None such: left as written.
    const swappedFrom = baseEntry.id;
    // What it marks by honour: reported with its values, never a value its own lexemes must bring.
    const honoured: Derived[] = [];
    for (const m of byBase) {
      const own0 = lang.own.get(baseEntry.id) ?? baseEntry.feats ?? {};
      const has = own0[m.feature];
      const wanted = m.only.includes(m.value);
      if (wanted ? has === m.value : has === undefined || !m.only.includes(has)) {
        honoured.push({ feature: m.feature, value: m.value, by: "marks", from: m.from });
        continue;
      }
      const others = counterpartsOf(lang, baseEntry);
      const valueOf = (l: Lexeme): string | undefined => (lang.own.get(l.id) ?? l.feats ?? {})[m.feature];
      // Given up, a counterpart said whatever the honour (jv ngombé, no Polite of its own) will do.
      const put = wanted ? others.find((l) => valueOf(l) === m.value) : (others.find((l) => valueOf(l) === m.value) ?? others.find((l) => { const v = valueOf(l); return v === undefined || !m.only.includes(v); }));
      // None at all (jv nulis, said alike in every level): it honours as it is. Counterparts but none with the value
      // (krungu, mireng, and no krama inggil in the lexicon): left as written, the honour unmarked.
      if (put === undefined) {
        if (others.length === 0) honoured.push({ feature: m.feature, value: m.value, by: "marks", from: m.from });
        continue;
      }
      honoured.push({ feature: m.feature, value: m.value, by: "marks", from: m.from });
      const next: WrittenLexeme = { ...base, lexeme: put.id };
      word = { ...word, lexemes: word.lexemes.map((l) => (l === base ? next : l)) };
      base = next;
      baseEntry = put;
    }
    const baseSwap = baseEntry.id === swappedFrom ? undefined : { added: baseEntry.id, removed: swappedFrom };
    // In a swap (`remake`), the features it agrees in that a lexeme it lists brings otherwise than its host's phrase
    // now has: those lexemes are taken away, as for what it marks, and found again with the host's values. So are those of
    // a word asked to take other values than its host's, or its host's after all (`leave`: `phraseVariants`): what its
    // `unmarked` may put in place of its host's (a gender beside a singular) goes with it.
    const clash = new Set<string>();
    const takesOther = leave.has(n) && c?.agrees !== undefined ? (c.unmarked ?? []).flatMap((u) => [...u.leave, ...Object.keys(u.as ?? {})]) : [];
    for (const f of new Set([...(remake || leave.has(n) ? agrees.filter((d) => d.by === "agrees").map((d) => d.feature) : []), ...takesOther])) {
      const wanted = agrees.find((d) => d.feature === f)?.value;
      const theirs = word.lexemes.filter((w) => w !== base).map((w) => lang.lexemes.get(lexemeId(w.lexeme))?.realises?.[f]).find((v) => v !== undefined);
      if (theirs !== undefined && (wanted === undefined || (theirs !== wanted && !theirs.split(",").includes(wanted)))) clash.add(f);
    }
    // It marks them where a lexeme it lists brings one of those features (taken away, to be found again), or where its
    // word lacks one it requires; a word that writes none (chg's predicate with no copula: män bay) is left as written.
    // A feature its dependents leave without a value is one it marks too: what it was given for it goes (siz for ular:
    // yaḫši·durlar becomes yaḫšisiz, never yaḫšisizlär).
    const targets = new Set([...marked.map((m) => m.feature), ...leftOpen, ...clash]);
    const bringsTarget = (w: WrittenLexeme): boolean => w !== base && Object.keys(lang.lexemes.get(lexemeId(w.lexeme))?.realises ?? {}).some((f) => targets.has(f));
    const removed = word.lexemes.filter(bringsTarget);
    let marking = removed.length > 0;
    if (!marking && targets.size > 0) {
      const bare = realiseToken(lang, word.lexemes, optionsOf(word));
      marking = bare.ok && (bare.value.missing ?? []).some((f) => targets.has(f));
    }
    const kept = marking ? word.lexemes.filter((w) => !removed.includes(w)) : word.lexemes;
    // What the word is given: its base's own values and those its lexemes bring. Its host may bring none of them again.
    const own = lang.own.get(baseEntry.id) ?? baseEntry.feats ?? {};
    const given: Record<string, { value: string; by: string }> = {};
    for (const [f, v] of Object.entries(own)) given[f] = { value: v, by: baseEntry.id };
    for (const [f, v] of Object.entries(base.feats ?? {})) given[f] = { value: v, by: baseEntry.id };
    for (const w of kept) {
      if (w === base) continue;
      const l = lang.lexemes.get(lexemeId(w.lexeme));
      for (const [f, v] of Object.entries(l?.realises ?? {})) given[f] = { value: v, by: l?.id ?? w.lexeme };
    }
    // A lexeme taken away keeps what it brings beside the marked features, to be found again with them (sk's -la says
    // the past and the participle beside its gender and number: ona robila, never a word with no form).
    for (const w of removed) {
      const l = lang.lexemes.get(lexemeId(w.lexeme));
      for (const [f, v] of Object.entries(l?.realises ?? {})) if (!targets.has(f) && given[f] === undefined) given[f] = { value: v, by: l?.id ?? w.lexeme };
    }
    const headId = word.head === undefined ? "" : (baseOf(byN.get(word.head) as PhraseWord)?.lexeme ?? "");
    // A value its base stores may be several (UD's multi-value: bar's in and af govern Acc,Dat): it fits any of them. So
    // may one a lexeme brings (a syncretic ending: grc's neuter dir.sg, Acc,Nom,Voc, is a subject's nominative too).
    const fitsGiven = (g: { value: string; by: string }, value: string): boolean => g.value === value || g.value.split(",").includes(value);
    for (const d of agrees) {
      const g = given[d.feature];
      if (g !== undefined && !fitsGiven(g, d.value)) return err({ kind: "word", n, error: { kind: "twice", feature: d.feature, lexemes: [g.by, lexemeId(headId)] } });
    }
    const at = words.indexOf(word);
    const next = words[at + 1];
    const nextBase = next === undefined ? undefined : baseOf(next);
    const realiseOptions = { ...optionsOf(word), ...(nextBase !== undefined && { next: lexemeId(nextBase.lexeme) }) };
    // A value it shares that its own part of speech's `default` gives is had where no lexeme brings one (apc: an adjective
    // with no article after a noun with none, both indefinite; a lexeme brings only the article's Def).
    const ownDefault = baseEntry.pos === undefined ? undefined : roles[baseEntry.pos]?.default;
    // One that a word merging onto it brings is had too (apc Arabizi el bet el kbir: the adjective's own article, apart).
    const apart = new Set<string>();
    for (const d of agrees) {
      if (given[d.feature] !== undefined) continue;
      const theirs = broughtOnto(n, d.feature);
      if (!theirs.ok) return theirs;
      const other = theirs.value.find((b) => !fitsGiven({ value: b.value, by: "" }, d.value));
      if (other !== undefined) return err({ kind: "word", n, error: { kind: "twice", feature: d.feature, lexemes: [`${other.from ?? ""}`, lexemeId(headId)] } });
      if (theirs.value.length > 0) apart.add(d.feature);
    }
    // Values of its own its host must have too, where it has any (`fits`: es al and del, their article's masculine).
    for (const f of c?.fits ?? []) {
      const g = given[f];
      if (g === undefined || word.head === undefined) continue;
      const theirs = phraseValue(word.head, f, n);
      if (!theirs.ok) return theirs;
      const v = theirs.value.value;
      if (v !== undefined && !fitsGiven(g, v)) return err({ kind: "word", n, error: { kind: "twice", feature: f, lexemes: [g.by, lexemeId(headId)] } });
    }
    const missingValues = agrees.filter((d) => given[d.feature] === undefined && !apart.has(d.feature) && ownDefault?.[d.feature] !== d.value);
    if (missingValues.length === 0 && !marking) {
      const realised = realiseToken(lang, word.lexemes, realiseOptions);
      if (!realised.ok) return err({ kind: "word", n, error: realised.error });
      if (realised.value.missing !== undefined && realised.value.missing.length > 0) return err({ kind: "incomplete", n, missing: realised.value.missing });
      return ok({ n, lexemes: word.lexemes, added: baseSwap === undefined ? [] : [baseSwap.added], removed: baseSwap === undefined ? [] : [baseSwap.removed], ...(host.value !== undefined && host.value.framed !== true && { host: host.value.index }), agrees: [...agrees, ...honoured], phrase: [], realisation: realised.value });
    }
    // The word's values (those it keeps, then those its host gives and those it marks), and the lexemes that bring them
    // all. What it marks is tried whole, then with fewer values: a value no lexeme of it can bring is left unmarked.
    const cellOf: Record<string, string> = Object.fromEntries(Object.entries(given).filter(([f]) => own[f] === undefined).map(([f, g]) => [f, g.value]));
    for (const d of missingValues) cellOf[d.feature] = d.value;
    // A lexeme it lists that brings no value (chg's question particle -mu) no merge looks for: it stays where it was written.
    const brings = (w: WrittenLexeme): boolean => Object.keys(lang.lexemes.get(lexemeId(w.lexeme))?.realises ?? {}).length > 0;
    const at0 = word.lexemes.indexOf(base);
    const inert = kept.filter((w) => w !== base && !brings(w));
    const inertBefore = inert.filter((w) => word.lexemes.indexOf(w) < at0);
    const inertAfter = inert.filter((w) => word.lexemes.indexOf(w) > at0);
    const listed = kept.filter((w) => w !== base && brings(w)).map((w) => lexemeId(w.lexeme));
    const open = [...leftOpen].filter((f) => !marked.some((m) => m.feature === f));
    const unsaid = new Set(Object.entries(leave.get(n) ?? {}).flatMap(([f, v]) => (v === undefined ? [f] : [])));
    const left = unsaid.size === 0 ? undefined : unsaid;
    const tries = marking ? subsetsOf(left === undefined ? marked : marked.filter((m) => !left.has(m.feature))) : [[]];
    let last: PhraseError = { kind: "no-merge", n, cell: cellOf };
    const attempts = tries.flatMap((subset) => {
      const cell: Record<string, string> = { ...cellOf };
      for (const m of subset) cell[m.feature] = m.value;
      // A feature its dependents leave open of their own (`ownOpen`) keeps, where it can, the value the word was written
      // with (sk: ja robil and ja robila, the speaker's gender), before any other is tried. So a pronoun stores every
      // lexical value it has (es nos, Person 1), or it fits any verb.
      const written: Record<string, string> = {};
      for (const f of open.filter((o) => ownOpen.has(o))) {
        for (const w of removed) {
          const v = lang.lexemes.get(lexemeId(w.lexeme))?.realises?.[f];
          if (v !== undefined && written[f] === undefined) written[f] = v;
        }
      }
      const asWritten = Object.keys(written).length > 0 ? [{ subset, cell: { ...cell, ...written }, open: [] as readonly string[] }] : [];
      return [{ subset, cell, open: [] as readonly string[] }, ...(marking && open.length > 0 ? [...asWritten, { subset, cell, open }] : [])];
    });
    // Where no lexeme leaves a feature its dependents leave unmarked without a value (fa: every person ending says a
    // number), it takes the feature's other values instead: کتاب\u200cها هست for کتاب\u200cها هستند (Yousef p. 178).
    if (marking && left !== undefined) {
      const others = marked.filter((m) => left.has(m.feature));
      const kept0 = marked.filter((m) => !left.has(m.feature));
      for (const m of others) {
        for (const value of lang.declared.features?.[m.feature] ?? []) {
          if (value === m.value) continue;
          const cell: Record<string, string> = { ...cellOf };
          for (const k of kept0) cell[k.feature] = k.value;
          cell[m.feature] = value;
          attempts.push({ subset: [...kept0, { ...m, value }], cell, open: [] });
        }
      }
    }
    // Last, a lexeme taken away for what it marks asks again what else it brought (apc's perf-3ms: the past's
    // Aspect=Perf beside its person), where no lexeme of the word brings it now.
    const asked: Record<string, string> = {};
    for (const w of removed) for (const [f, v] of Object.entries(lang.lexemes.get(lexemeId(w.lexeme))?.realises ?? {})) if (!targets.has(f) && cellOf[f] === undefined && own[f] === undefined) asked[f] = v;
    if (Object.keys(asked).length > 0) for (const a of [...attempts]) attempts.push({ ...a, cell: { ...asked, ...a.cell } });
    for (const { subset, cell, open: leaves } of attempts) {
      const found = mergeFor(lang, baseEntry.id, cell, { ...options, open: leaves });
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
      // A lexeme it lists stays on the side of its base it was written on, where its conditions leave it open (apc's
      // article, before a noun or an adjective but after a preposition).
      const sideOf = (id: string): "before" | "after" | undefined => {
        const i = word.lexemes.findIndex((w) => w !== base && lexemeId(w.lexeme) === id);
        return i < 0 || !listed.includes(id) ? undefined : i < at0 ? "before" : "after";
      };
      const before = [...found.after.filter((l) => sideOf(l) === "before"), ...found.before.filter((l) => sideOf(l) !== "after")];
      const after = [...found.after.filter((l) => sideOf(l) !== "before"), ...found.before.filter((l) => sideOf(l) === "after")];
      const written: readonly WrittenLexeme[] = [...inertBefore, ...before.map((l) => ({ lexeme: l })), { ...base, lexeme: baseEntry.id, base: true }, ...after.map((l) => ({ lexeme: l })), ...inertAfter];
      const realised = realiseToken(lang, written, realiseOptions);
      if (!realised.ok) {
        last = { kind: "word", n, error: realised.error };
        continue;
      }
      if (realised.value.missing !== undefined && realised.value.missing.length > 0) {
        last = { kind: "incomplete", n, missing: realised.value.missing };
        continue;
      }
      const added = [...(baseSwap === undefined ? [] : [baseSwap.added]), ...all.filter((id) => !listed.includes(id) && !removed.some((w) => lexemeId(w.lexeme) === id))];
      const taken = [...(baseSwap === undefined ? [] : [baseSwap.removed]), ...removed.map((w) => lexemeId(w.lexeme)).filter((id) => !all.includes(id))];
      return ok({ n, lexemes: written, added, removed: taken, ...(host.value !== undefined && host.value.framed !== true && { host: host.value.index }), agrees: [...agrees, ...subset, ...honoured], phrase: [], realisation: realised.value });
    }
    return err(last);
  };

  // A word a head must have for what it and its dependent by `controller` are (`required`, ADR 0188: sk's -l form with a
  // first or second person subject takes its auxiliary). A head with no such dependent is asked nothing.
  const demands = (): Result<undefined, PhraseError> => {
    for (const [pos, role] of Object.entries(roles)) {
      if (role.on === undefined) continue;
      const { or, ...first } = role.on;
      for (const c of [first, ...(or ?? [])]) {
        if (c.required !== true || c.rel === undefined || c.controller === undefined) continue;
        for (const head of words) {
          const base = baseLexemeOf(head);
          if (!base.ok) return base;
          if (c.pos !== undefined && (base.value.pos === undefined || !c.pos.includes(base.value.pos))) continue;
          const controller = words.find((d) => d.head === head.n && d.rel === c.controller);
          if (controller === undefined) continue;
          const filled = words.some((d) => {
            const b = d.head === head.n && d.rel === c.rel ? baseLexemeOf(d) : undefined;
            return b?.ok === true && b.value.pos === pos;
          });
          if (filled) continue;
          const read: Record<string, string> = {};
          for (const f of mentioned(c)) {
            const own = phraseValue(controller.n, f);
            if (!own.ok) return own;
            const v = own.value.value === undefined ? phraseValue(head.n, f, controller.n) : own;
            if (!v.ok) return v;
            if (v.value.value !== undefined) read[f] = v.value.value;
          }
          const holds = Object.keys(c.has ?? {}).every((f) => read[f] !== undefined) && hasValues(read, c.has ?? {}) && (c.needs ?? []).every((f) => read[f] !== undefined) && (c.lacks ?? []).every((f) => read[f] === undefined);
          if (holds) return err({ kind: "required", n: head.n, rel: c.rel });
        }
      }
    }
    return ok(undefined);
  };
  const demand = demands();
  if (!demand.ok) return demand;

  // Every feature something brings onto a phrase: what a word's phrase value is reported for.
  const phraseFeatures = new Set<string>();
  for (const role of Object.values(roles)) {
    for (const c of role.on === undefined ? [] : [role.on, ...(role.on.or ?? [])]) for (const f of c.brings ?? []) phraseFeatures.add(f);
    for (const f of Object.keys({ ...role.realises, ...role.default })) phraseFeatures.add(f);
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

/** A relation the merge found: the word `n` merges onto the word `head` by `rel`. */
export interface FoundHead {
  readonly n: number;
  readonly head: number;
  readonly rel: string;
  /** Heads of other clauses it could stand under as well, set aside for one in its own (a subject two verbs may share). */
  readonly across?: readonly { readonly head: number; readonly rel: string }[];
}

/** Where a word could stand under more than one head, or beside another dependent of the same relation: left without one. */
export interface UnsettledHead {
  readonly n: number;
  readonly heads: readonly { readonly head: number; readonly rel: string }[];
  /** One of words a conjunction joins under one head (sk Tu je stôl a stolička): together its subject, so neither has a head
   * of its own to state (#30, the owner's ruling of 2026-12-24). Counted apart from what is still to settle. */
  readonly joined?: true;
}

export interface HeadSearch {
  readonly found: readonly FoundHead[];
  readonly unsettled: readonly UnsettledHead[];
}

/**
 * The heads of words that state none, found by the one merge across words: a word attaches onto another by a relation
 * of its part of speech's `on` where the two, merged, are what the sentence writes (neither word gains or loses a
 * lexeme) and the head as written marks the word (`marks`: chg's verb its subject's person), so the merge proves the
 * relation; so does a head whose entry lists the word (`listed`: government by lexeme, a yue noun its classifier). A word that more than one head would take, or a head that would take more than one such word by the same
 * relation, settles none of them (`unsettled`): the merge cannot tell (chg ul at aldi, both third persons), unless the
 * head marks more of one (a pronoun's person beside a name's number) or one's governed case is its alone. A word
 * marked itself (its lexemes bring what a head of its part of speech is marked for: a predicate with its copula) heads
 * its clause; a value its part of speech requires that no host of it is marked for is its own (a noun's number, #249).
 * Agreement proves nothing beside a head that could leave such a word out (pro-drop) unless the word brings its
 * governed case itself, nor where the two words could as well be joined the other way round. Words that state a head
 * or a relation keep it, and the found relations are checked once more with them, the phrase whole. Two nouns beside
 * a copula are told apart by the language's `predication` (ADR 0190).
 */
export const findHeads = (lang: CompiledLanguage, words: readonly PhraseWord[], options: Pick<RealiseOptions, "blocking" | "pinned" | "spellings"> = {}): Result<HeadSearch, PhraseError> => {
  const roles = lang.declared.phrase ?? {};
  const posOf = (w: PhraseWord): string | undefined => {
    const base = baseOf(w);
    return base === undefined ? undefined : lang.lexemes.get(lexemeId(base.lexeme))?.pos;
  };
  // What a head marks for its dependents, by the head's part of speech: a word of such a part of speech whose own lexemes
  // bring one of these is marked itself, the head of its clause (chg inimän "I am a brother", with its copula), and is
  // searched as no one's dependent. A value a part of speech no host marks is its word's own: a noun's case ending
  // bringing its number (grc nom.sg, bar sg) leaves it a subject to be found (#249).
  const markedOn = new Map<string, Set<string>>();
  for (const role of Object.values(roles)) {
    for (const c of role.on === undefined ? [] : [role.on, ...(role.on.or ?? [])]) {
      // A host of any part of speech (no `pos`) is filed under "*".
      for (const p of c.pos ?? ["*"]) for (const f of Object.values(c.marks ?? {})) (markedOn.get(p) ?? markedOn.set(p, new Set()).get(p))?.add(f);
    }
  }
  // Every value some host marks, and what each part of speech requires (language.yaml `requires`): a word's own values.
  const anyMarked = new Set([...markedOn.values()].flatMap((m) => [...m]));
  const required = (lang.declared.requires ?? {}) as Readonly<Record<string, readonly string[] | undefined>>;
  const marksItself = (w: PhraseWord): boolean => {
    const pos = posOf(w) ?? "";
    const markedHere = new Set([...(markedOn.get(pos) ?? []), ...(markedOn.get("*") ?? [])]);
    const own = new Set(required[pos] ?? []);
    // Marked itself: it brings a value a host of its part of speech is marked for, or a value some host marks that its
    // part of speech does not require (mr तिचे, a possessive agreeing with its noun; chg's plural -lAr). A required value
    // no host of its part of speech is marked for is its own (grc nom.sg, bar sg, hbo and apc's number).
    return w.lexemes.some((l) => l.base !== true && Object.keys(lang.lexemes.get(lexemeId(l.lexeme))?.realises ?? {}).some((f) => markedHere.has(f) || (anyMarked.has(f) && !own.has(f))));
  };
  // A word's values as its own lexemes give them.
  const writtenOf = (w: PhraseWord): UdFeatures => writtenFeats(lang, w, options);
  const fitsValue = (value: string | undefined, wanted: string): boolean => value !== undefined && value.split(",").some((v) => wanted.split(",").includes(v));
  // Where the head as written could have a dependent of this relation left out (a `drop` onto it: apc's and hbo's
  // pro-drop finite verbs), the values it marks may be the unsaid word's, and a noun beside it its object: agreement
  // proves nothing there. Not where the values left out could not be the head's (grc drops only a first or second person).
  const dropsOnto = (h: PhraseWord, rel: string): boolean => {
    const hostPos = posOf(h);
    const values = writtenOf(h);
    return Object.values(roles).some((role) =>
      (role.on === undefined ? [] : [role.on, ...(role.on.or ?? [])]).some((c) => {
        if (c.drop === undefined || c.rel !== rel || (c.pos !== undefined && (hostPos === undefined || !c.pos.some((p) => p === hostPos)))) return false;
        if (Object.entries(c.has ?? {}).some(([f, v]) => !fitsValue(values[f], v))) return false;
        // A list (mr's drop: a personal pronoun, or the distal तो) fits where any one of its entries does.
        const where = c.drop === true ? undefined : c.drop.where;
        const wheres: readonly UdFeatures[] = where === undefined ? [{}] : isFeatureList(where) ? where : [where];
        return wheres.some((one) =>
          Object.entries(one).every(([f, v]) => {
            const to = c.marks?.[f];
            return to === undefined || values[to] === undefined || fitsValue(values[to], v);
          }),
        );
      }),
    );
  };
  // Whether word j could as well stand under word i, the two merged unchanged by a relation of j's part of speech: then
  // the merge cannot tell which heads which (apc bet kbir, a big house, never "a house is big"; el bet el kbir), and
  // proves neither. A head of no part of speech that merges (a verb) never joins back.
  const joinsBack = (i: number, j: number): boolean => {
    const w = words[i] as PhraseWord;
    const h = words[j] as PhraseWord;
    const hPos = posOf(h);
    const on = hPos === undefined ? undefined : roles[hPos]?.on;
    if (on === undefined) return false;
    const { or, ...first } = on;
    const side = j < i ? "before" : "after";
    const wPos = posOf(w);
    const rels = [...new Set([first, ...(or ?? []).map((c) => ({ ...c, at: on.at }) as MergeOn)].filter((c) => c.rel !== undefined && (c.at === undefined || c.at === side) && (c.pos === undefined || (wPos !== undefined && c.pos.some((p) => p === wPos)))).map((c) => c.rel as string))];
    return rels.some((rel) => {
      const dependent: PhraseWord = { n: h.n, lexemes: h.lexemes, head: w.n, rel };
      const host: PhraseWord = { n: w.n, lexemes: w.lexemes };
      const back = realisePhrase(lang, j < i ? [dependent, host] : [host, dependent], options);
      return back.ok && back.value.every((r) => r.added.length === 0 && r.removed.length === 0);
    });
  };
  const takes = new Map<number, { head: number; rel: string; evidence: ReadonlySet<string>; given: ReadonlySet<string> }[]>();
  // Relations proven by a head's list alone (government by lexeme), which a stated word under that head contests.
  const byList = new Set<string>();
  const isClitic = (w: PhraseWord): boolean => {
    const base = baseOf(w);
    const entry = base === undefined ? undefined : lang.lexemes.get(lexemeId(base.lexeme));
    return entry?.pos === "PRON" && entry.on !== undefined;
  };
  // A word with a preposition of its own is no head's subject (es Daniel va a ir con él: él is con's, not va's).
  // A relation a head is marked for, or its frame's slot, is one word's: where the source states that word, no other takes it
  // (hbo הָאָדָם מִתְהַלֵּךְ בַּגָּן, its subject stated: the garden is none; #30).
  const filled = new Set(words.flatMap((d) => (d.head !== undefined && d.rel !== undefined ? [`${d.head} ${d.rel}`] : [])));
  const hasCase = new Set(words.flatMap((d) => (d.rel === "case" && d.head !== undefined ? [d.head] : [])));
  for (const [i, w] of words.entries()) {
    if (w.head !== undefined || w.rel !== undefined || hasCase.has(w.n) || marksItself(w)) continue;
    // Nor is a pronoun that is a clitic (a lexeme with `on`) its verb's subject by agreement: es me baño, nos bañamos.
    if (isClitic(w)) continue;
    const pos = posOf(w);
    const on = pos === undefined ? undefined : roles[pos]?.on;
    if (on === undefined) continue;
    const { or, ...first } = on;
    const conditions: readonly MergeOn[] = [first, ...(or ?? []).map((c) => ({ ...c, at: on.at }) as MergeOn)];
    for (const [j, h] of words.entries()) {
      if (h === w) continue;
      const side = i < j ? "before" : "after";
      const hostPos = posOf(h);
      const rels = [...new Set(conditions.filter((c) => c.rel !== undefined && (c.at === undefined || c.at === side) && (c.pos === undefined || (hostPos !== undefined && c.pos.some((p) => p === hostPos)))).map((c) => c.rel as string))];
      for (const rel of rels) {
        const dependent: PhraseWord = { n: w.n, lexemes: w.lexemes, head: h.n, rel };
        const host: PhraseWord = { n: h.n, lexemes: h.lexemes };
        const made = realisePhrase(lang, i < j ? [dependent, host] : [host, dependent], options);
        if (!made.ok) continue;
        const unchanged = made.value.every((r) => r.added.length === 0 && r.removed.length === 0);
        // The evidence: a value the head marks for it that it could have had otherwise. A value its part of speech gives
        // every word of it (a noun's third person) is no evidence: a pro-drop verb says it of a bare object too.
        const mine = made.value.find((r) => r.n === w.n);
        const chosen = mine?.host === undefined ? undefined : conditions[mine.host];
        const given = new Set((mine?.phrase ?? []).filter((d) => d.by === "realises").map((d) => d.feature));
        const evidence = new Set(Object.entries(chosen?.marks ?? {}).filter(([from]) => !given.has(from)).map(([, to]) => to));
        // What the word brings itself for the relation (its case, `as`: grc's and bar's nominative) proves it beside a head
        // that could leave such a word out; agreement alone does not, unless the word is one that may be left out itself.
        const own = writtenOf(w);
        const governed = Object.entries(chosen?.as ?? {});
        const proven = (governed.length > 0 && governed.every(([f, v]) => fitsValue(own[f], v))) || chosen?.drop !== undefined || !dropsOnto(h, rel);
        const marked = proven && !joinsBack(i, j) && made.value.some((r) => r.n === h.n && r.agrees.some((d) => d.by === "marks" && d.from === w.n && evidence.has(d.feature)));
        // Government by lexeme proves it too: the head lists the word's base (`listed`, #97: yue 書 lists 本).
        const listed = chosen?.listed !== undefined;
        // A governed value the word has alone (grc μήτηρ's nominative) proves more than one it shares with others (the
        // neuter παιδίον's Acc,Nom,Voc): it is counted with the evidence, to rank rivals.
        const exact = governed.filter(([f, v]) => own[f] === v).map(([f]) => `as:${f}`);
        if (unchanged && (listed || (marked && !filled.has(`${h.n} ${rel}`)))) takes.set(w.n, [...(takes.get(w.n) ?? []), { head: h.n, rel, evidence: marked ? new Set([...evidence, ...exact]) : new Set<string>(), given: new Set(Object.entries(chosen?.marks ?? {}).filter(([from]) => given.has(from)).map(([, to]) => to)) }]);
        if (unchanged && listed && !marked) byList.add(`${w.n}>${h.n}:${rel}`);
      }
    }
  }
  // Arguments (ADR 0186): a word nothing above attaches stands in a slot of a head's frame it fits (its part of speech,
  // its side), where its own part of speech states no host by that relation and the two merge: yue 雞 as 飲's object.
  // The frame is the evidence, as a head's list is; two heads, or two such words for one slot, settle nothing.
  for (const [i, w] of words.entries()) {
    if (w.head !== undefined || w.rel !== undefined || marksItself(w) || takes.has(w.n)) continue;
    const base = baseOf(w);
    const entry = base === undefined ? undefined : lang.lexemes.get(lexemeId(base.lexeme));
    if (entry === undefined) continue;
    const on = entry.pos === undefined ? undefined : roles[entry.pos]?.on;
    const ownRels = new Set(on === undefined ? [] : [on, ...(on.or ?? [])].flatMap((c) => (c.rel === undefined ? [] : [c.rel])));
    for (const [j, h] of words.entries()) {
      if (h === w) continue;
      const hb = baseOf(h);
      const frame = hb === undefined ? undefined : lang.lexemes.get(lexemeId(hb.lexeme))?.frame;
      if (frame === undefined) continue;
      const side = i < j ? "before" : "after";
      for (const [rel, slot] of Object.entries(frame)) {
        if (ownRels.has(rel) || filled.has(`${h.n} ${rel}`) || !fitsSlot(slot, entry, side, () => writtenOf(w))) continue;
        // A word that fits two slots alike (a copula's subject and what is said of it, both nominative) is placed by neither
        // alone: grc τὰ γράμματα, a neuter plural beside a singular ἐστιν, is no predicate for failing to agree.
        if (Object.entries(frame).some(([r, other]) => r !== rel && other.as !== undefined && fitsSlot(other, entry, side, () => writtenOf(w)))) continue;
        const dependent: PhraseWord = { n: w.n, lexemes: w.lexemes, head: h.n, rel };
        const host: PhraseWord = { n: h.n, lexemes: h.lexemes };
        const made = realisePhrase(lang, i < j ? [dependent, host] : [host, dependent], options);
        if (!made.ok || !made.value.every((r) => r.added.length === 0 && r.removed.length === 0)) continue;
        // A frame proves by lexeme, as a list does: no marked value to rank it by.
        takes.set(w.n, [...(takes.get(w.n) ?? []), { head: h.n, rel, evidence: new Set<string>(), given: new Set<string>() }]);
      }
    }
  }
  // Clauses (#472): where a word could stand under heads in several clauses, those of its own clause are its heads and the
  // others are not (sk Lucka je doma, lebo prší: je's, never prší's). One whose every head is in another clause keeps
  // them. A language that states no `clause` has one clause.
  // What was set aside is told (`across`): es yo era pobre pero soy rico has one yo for both verbs.
  const clauses = clausesOf(lang, words);
  const across = new Map<number, readonly { readonly head: number; readonly rel: string }[]>();
  for (const [n, heads] of takes) {
    const within = heads.filter((h) => clauses.get(h.head) === clauses.get(n));
    if (within.length === 0 || within.length === heads.length) continue;
    takes.set(n, within);
    across.set(n, heads.filter((h) => !within.includes(h)).map(({ head, rel }) => ({ head, rel })));
  }
  const unsettled: UnsettledHead[] = [];
  const single: FoundHead[] = [];
  const evidenceOf = new Map<number, ReadonlySet<string>>();
  const givenOf = new Map<number, ReadonlySet<string>>();
  for (const [n, heads] of takes) {
    const [only] = heads;
    if (heads.length === 1 && only !== undefined) {
      single.push({ n, head: only.head, rel: only.rel });
      evidenceOf.set(n, only.evidence);
      givenOf.set(n, only.given);
    } else unsettled.push({ n, heads: heads.map(({ head, rel }) => ({ head, rel })) });
  }
  // Of rivals for one head by one relation, one the head marks more of (a pronoun's person beside a noun's number: bar
  // Sie isch Giulia, the name its predicate), or whose governed value is its alone (grc ἡ μήτηρ τὸ παιδίον ἐθήλασεν,
  // the neuter's case Acc,Nom,Voc), is its dependent, and the others none of its.
  const outranks = (a: number, b: number): boolean => {
    const x = evidenceOf.get(a) ?? new Set<string>();
    const y = evidenceOf.get(b) ?? new Set<string>();
    if (x.size > y.size && [...y].every((f) => x.has(f))) return true;
    // Or it proves a value the other has only by its part of speech (a pronoun's person beside a noun's third person:
    // mr ती पोळी खाते), and the other proves none it has so.
    const gx = givenOf.get(a) ?? new Set<string>();
    const gy = givenOf.get(b) ?? new Set<string>();
    return [...x].some((f) => gy.has(f)) && ![...y].some((f) => gx.has(f));
  };
  const outranked = new Set(single.filter((f) => single.some((o) => o !== f && o.head === f.head && o.rel === f.rel && outranks(o.n, f.n))).map((f) => f.n));
  const ranked = single.filter((f) => !outranked.has(f.n));
  const found: FoundHead[] = [];
  const entryOf = (w: PhraseWord): Lexeme | undefined => {
    const base = baseOf(w);
    return base === undefined ? undefined : lang.lexemes.get(lexemeId(base.lexeme));
  };
  const at = new Map(words.map((w, i) => [w.n, i]));
  // Whether a word before `n`, with nothing between them but words that merge onto it too, merges onto it by `rel` (grc
  // the article of ὁ ἐμὸς παῖς), or states that it does, and has the values of `has` (bar der, Definite=Def).
  const hasBefore = (n: number, rel: string, has: UdFeatures = {}): boolean => {
    if (words.some((d) => d.head === n && d.rel === rel && hasValues(writtenOf(d), has))) return true;
    const host = words[at.get(n) as number] as PhraseWord;
    for (let i = (at.get(n) as number) - 1; i >= 0; i--) {
      const d = words[i] as PhraseWord;
      const pos = posOf(d);
      const on = pos === undefined || d.head !== undefined ? undefined : roles[pos]?.on;
      if (on === undefined) return false;
      const onto = [on, ...(on.or ?? [])].flatMap((c) => (c.rel === undefined ? [] : [c.rel])).filter((r) => {
        const made = realisePhrase(lang, [{ n: d.n, lexemes: d.lexemes, head: n, rel: r }, { n, lexemes: host.lexemes }], options);
        return made.ok && made.value.every((x) => x.added.length === 0 && x.removed.length === 0);
      });
      if (onto.includes(rel) && hasValues(writtenOf(d), has)) return true;
      if (onto.length === 0) return false;
    }
    return false;
  };
  // Two nouns beside a head whose frame has a predicate's slot (`of`; ADR 0190): the language's `predication` says which is
  // described, the subject, and the other is said of it (Hannes isch mei Bruader; Mei Bruader isch der Hannes: Hannes in
  // both). Two a conjunction stands between (posteľ a stôl; staršia než Samko) are no such pair, and a third claimant, or
  // a slot the source fills, leaves them open.
  const byPredication = (rivals: readonly FoundHead[]): readonly [FoundHead, FoundHead] | undefined => {
    const [a, b] = rivals;
    const rule = lang.declared.predication;
    if (rule === undefined || a === undefined || b === undefined || rivals.length !== 2) return undefined;
    const place = (n: number): number => at.get(n) as number;
    const head = words[place(a.head)] as PhraseWord;
    const slots = Object.entries(entryOf(head)?.frame ?? {}).filter(([, slot]) => slot.of === a.rel);
    const [predicate] = slots;
    if (predicate === undefined || slots.length > 1) return undefined;
    const [rel, slot] = predicate;
    const claims = [...takes].filter(([n, hs]) => !outranked.has(n) && hs.some((h) => h.head === a.head && h.rel === a.rel));
    if (claims.length !== 2 || words.some((w) => w.head === a.head && (w.rel === a.rel || w.rel === rel))) return undefined;
    const between = words.slice(Math.min(place(a.n), place(b.n)) + 1, Math.max(place(a.n), place(b.n)));
    if (between.some((w) => ["CCONJ", "SCONJ"].includes(posOf(w) ?? "") && entryOf(w)?.postpositive !== true)) return undefined;
    // Nor a word that has its own preposition or word of comparison (sk Lucka je ako Dominik).
    if (rivals.some((f) => words.some((d) => d.head === f.n && (d.rel === "case" || d.rel === "mark")))) return undefined;
    const isBefore = (f: FoundHead): boolean => place(f.n) < place(f.head);
    if (rule.across === true && isBefore(a) === isBefore(b)) return undefined;
    // Whether the predicate's slot takes a word, with the other as subject, neither gaining or losing a lexeme.
    const takesPredicate = (other: FoundHead, subject: FoundHead): boolean => {
      const word = words[place(other.n)] as PhraseWord;
      const lexeme = entryOf(word);
      if (lexeme === undefined || !fitsSlot(slot, lexeme, isBefore(other) ? "before" : "after", () => writtenOf(word))) return false;
      const joined = words
        .filter((w) => w.n === head.n || w.n === subject.n || w.n === other.n)
        .map((w) => ({ n: w.n, lexemes: w.lexemes, ...(w.n === subject.n && { head: head.n, rel: subject.rel }), ...(w.n === other.n && { head: head.n, rel }) }));
      const made = realisePhrase(lang, joined, options);
      return made.ok && made.value.every((r) => r.added.length === 0 && r.removed.length === 0);
    };
    for (const test of rule.subject) {
      const meets = (f: FoundHead): boolean =>
        test.before === true ? isBefore(f) : test.pos !== undefined ? test.pos.some((p) => p === posOf(words[place(f.n)] as PhraseWord)) : test.with !== undefined && hasBefore(f.n, test.with.rel, test.with.has);
      const first = meets(a);
      if (first === meets(b)) continue;
      const [subject, other] = first ? [a, b] : [b, a];
      // A test whose loser could not be the predicate decides nothing (Mei Freindin hoaßt Giulia: only a name is).
      if (takesPredicate(other, subject)) return [subject, { n: other.n, head: head.n, rel }];
    }
    return undefined;
  };
  for (const f of ranked) {
    // Where only the head's list proves it, a word stated under the same head by the same relation is a rival too (yue
    // 嗰架係邊架巴士: 邊架 is stated as 巴士's classifier, so 嗰架 is not found as another). A relation the head marks
    // stands beside a stated one (jv Sapa sing ana: sing is stated, sapa found, both ana's subjects).
    const rivals = ranked.filter((o) => o.head === f.head && o.rel === f.rel);
    const stated = byList.has(`${f.n}>${f.head}:${f.rel}`) && words.some((w) => w.n !== f.n && w.head === f.head && w.rel === f.rel);
    const settled = rivals.length > 1 ? byPredication(rivals)?.find((x) => x.n === f.n) : undefined;
    if (settled !== undefined) found.push(settled);
    else if (rivals.length === 1 && !stated) found.push(f);
    else unsettled.push({ n: f.n, heads: [{ head: f.head, rel: f.rel }] });
  }
  // The found relations together, over the words they join (a word no relation joins is no concern of theirs).
  const joined = new Set(found.flatMap((f) => [f.n, f.head]));
  const whole = words.filter((w) => joined.has(w.n)).map((w) => {
    const f = found.find((x) => x.n === w.n);
    return f === undefined ? { n: w.n, lexemes: w.lexemes } : { ...w, head: f.head, rel: f.rel };
  });
  const checked = realisePhrase(lang, whole, options);
  if (!checked.ok) return checked;
  const byN = (a: { readonly n: number }, b: { readonly n: number }): number => a.n - b.n;
  const told = found.map((f): FoundHead => {
    const others = across.get(f.n);
    return others === undefined ? f : { ...f, across: others };
  });
  return ok({ found: told.sort(byN), unsettled: markJoined(lang, words, unsettled.sort(byN)) });
};

/**
 * Of the words left `unsettled`, those a conjunction joins (`joined`): words one head could take by one relation, a
 * conjunction before the last of them (bar Do isch Speck, Kas und Brot) and no verb between them but that head (grc
 * ἡμέρα ἐστὶν ἢ νύξ).
 */
const markJoined = (lang: CompiledLanguage, words: readonly PhraseWord[], unsettled: readonly UnsettledHead[]): UnsettledHead[] => {
  const at = new Map(words.map((w, i) => [w.n, i]));
  const posAt = (i: number): string | undefined => {
    const base = baseOf(words[i] as PhraseWord);
    return base === undefined ? undefined : lang.lexemes.get(lexemeId(base.lexeme))?.pos;
  };
  const joined = new Set<number>();
  const keys = new Set(unsettled.flatMap((u) => u.heads.map((h) => `${h.head} ${h.rel}`)));
  for (const key of keys) {
    const head = Number(key.split(" ")[0]);
    let run: number[] = [];
    for (const u of unsettled.filter((x) => x.heads.some((h) => `${h.head} ${h.rel}` === key))) {
      const last = run.at(-1);
      const between = last === undefined ? [] : words.slice((at.get(last) as number) + 1, at.get(u.n));
      const from = last === undefined ? 0 : (at.get(last) as number) + 1;
      if (between.some((w, i) => w.n !== head && ["VERB", "AUX"].includes(posAt(from + i) ?? ""))) run = [];
      run.push(u.n);
      if (run.length > 1 && between.some((_, i) => posAt(from + i) === "CCONJ")) for (const n of run) joined.add(n);
    }
  }
  return unsettled.map((u) => (joined.has(u.n) ? { ...u, joined: true } : u));
};

/**
 * Each word's clause, by its `n` (ADR 0171, amendment of 2026-12-17; issue #118): clauses are numbered from 0 in the
 * order given, and a word that has a lexeme of a part of speech whose `phrase` role states `clause` (a conjunction
 * joining clauses: chg ammā, kim, or -ke bound to a verb of saying) ends its clause, unless the role's `lacks` names a
 * lexeme the word has or a feature that lexeme has (chg wa, and between words); the next word begins another. A
 * conjunction stated `cc` of its `head` (issue #442, the owner's way 1) is read as UD reads it, whatever the role
 * says: it attaches to the conjunct after it, so it joins clauses where that conjunct is a predicate (`predicateAt`:
 * a VERB or AUX, a word with a copula, or one with a subject), and words where it is not (chg nan wä čay). With no
 * head stated the role decides, so a wa or taqi no token places never splits a clause (#118's choice, which only
 * refuses more). Read by place: the merge joins no object or complement to its verb yet. A language stating no
 * `clause` has one clause.
 */
export const clausesOf = (lang: CompiledLanguage, words: readonly PhraseWord[]): ReadonlyMap<number, number> => {
  const roles = lang.declared.phrase ?? {};
  const out = new Map<number, number>();
  let at = 0;
  for (const w of words) {
    out.set(w.n, at);
    const ids = new Set(w.lexemes.map((l) => lexemeId(l.lexeme)));
    const joins = w.lexemes.some((l) => {
      const e = lang.lexemes.get(lexemeId(l.lexeme));
      const c = e?.pos === undefined ? undefined : roles[e.pos]?.clause;
      if (e === undefined || c === undefined) return false;
      if (w.rel === "cc" && w.head !== undefined) return predicateAt(lang, words, w.head);
      if (c === true) return true;
      const own = lang.own.get(e.id) ?? e.feats ?? {};
      return !c.lacks.some((f) => (f.startsWith("lexeme:") ? ids.has(f) : own[f] !== undefined));
    });
    if (joins) at++;
  }
  return out;
};

/**
 * Whether word `n` is a predicate, as UD reads a clause's head (issue #442): its base or a lexeme merged with it is a
 * VERB or an AUX (chg's copula -dur on siŋil·dur, a lexeme of the word), or a word depends on it as its subject
 * (`nsubj`, any subtype) or its copula (`cop`).
 */
const predicateAt = (lang: CompiledLanguage, words: readonly PhraseWord[], n: number): boolean => {
  const word = words.find((w) => w.n === n);
  if (word === undefined) return false;
  const verbal = word.lexemes.some((l) => {
    const pos = lang.lexemes.get(lexemeId(l.lexeme))?.pos;
    return pos === "VERB" || pos === "AUX";
  });
  return verbal || words.some((d) => d.head === n && d.rel !== undefined && (d.rel === "cop" || d.rel === "nsubj" || d.rel.startsWith("nsubj:")));
};

/**
 * A phrase with one word's base put in place of another's: the base put in, and the phrase as the merge then makes it;
 * `absurd` where the swap puts a word with semantic classes in a slot whose head expects none of them (ADR 0186).
 */
export interface PhraseSwap {
  readonly lexeme: string;
  readonly words: readonly PhraseRealisedWord[];
  /** The values the lexeme put in chooses there (ADR 0187: sk vy, Polite=Form), where it chooses any. */
  readonly chosen?: Readonly<Record<string, string>>;
  readonly absurd?: true;
}

/**
 * What a phrase's frames say of it (ADR 0186), for each head whose base has a `frame`: a slot it `required` that no
 * word fills (`missing`), a word in a slot whose `has` or `lacks` its own values break (`has`, `lacks`): each
 * ungrammatical; and a word with semantic classes, none of which its slot `expects` (`absurd`): grammatical, but
 * known to make little sense. A slot with no `expects`, or a word with no classes, says nothing of sense. Read off the
 * words' relations as given (stated, or found by `findHeads`): a relation no one states says nothing.
 */
export interface FrameFinding {
  readonly kind: "missing" | "has" | "lacks" | "absurd";
  readonly head: number;
  readonly rel: string;
  /** The word in the slot (none for `missing`). */
  readonly n?: number;
}

export const frameFindings = (lang: CompiledLanguage, words: readonly PhraseWord[]): readonly FrameFinding[] => {
  const entryOf = (w: PhraseWord): Lexeme | undefined => {
    const b = baseOf(w);
    return b === undefined ? undefined : lang.lexemes.get(lexemeId(b.lexeme));
  };
  const out: FrameFinding[] = [];
  for (const h of words) {
    const frame = entryOf(h)?.frame;
    if (frame === undefined) continue;
    for (const [rel, slot] of Object.entries(frame)) {
      const in_ = words.filter((d) => d.head === h.n && d.rel === rel);
      if (slot.required === true && in_.length === 0) out.push({ kind: "missing", head: h.n, rel });
      for (const d of in_) {
        const e = entryOf(d);
        if (e === undefined) continue;
        const own = lang.own.get(e.id) ?? e.feats ?? {};
        if (Object.entries(slot.has ?? {}).some(([f, v]) => !(own[f] ?? "").split(",").includes(v))) out.push({ kind: "has", head: h.n, rel, n: d.n });
        if ((slot.lacks ?? []).some((f) => own[f] !== undefined)) out.push({ kind: "lacks", head: h.n, rel, n: d.n });
        if (slot.expects !== undefined && e.semantic !== undefined && !e.semantic.some((c) => slot.expects?.includes(c) === true)) out.push({ kind: "absurd", head: h.n, rel, n: d.n });
      }
    }
  }
  return out;
};

/**
 * What a swap adds to a phrase's frame findings (`frameFindings`, ADR 0186): `ungrammatical` where it adds a missing,
 * `has` or `lacks` finding (the swap is not made), `absurd` where it adds an absurd one (it is made, and marked). A
 * finding the phrase had before is its author's and counts for nothing.
 */
const swapFindings = (lang: CompiledLanguage, before: readonly PhraseWord[], after: readonly PhraseWord[]): { readonly ungrammatical: boolean; readonly absurd: boolean } => {
  const key = (f: FrameFinding): string => `${f.kind}|${f.head}|${f.rel}|${f.n ?? ""}`;
  const had = new Set(frameFindings(lang, before).map(key));
  const added = frameFindings(lang, after).filter((f) => !had.has(key(f)));
  return { ungrammatical: added.some((f) => f.kind !== "absurd"), absurd: added.some((f) => f.kind === "absurd") };
};

/**
 * The phrases made by putting in word `n`'s place each lexeme that differs from its base only in what a head marks
 * for it (chg: man for ular as a subject, both PronType=Prs; never kim, an interrogative): the word keeps its other
 * lexemes, and the one merge across words makes the head mark the new values (kättim for män, kättilär for ular), and
 * remakes what agrees with what changed (`remake`: sk ja som brat, my sme bratia; a group noun keeps its number where
 * its role says so, `notSemantic`: my sme rodina).
 * Only a word that depends on a head marking something for it, in a phrase with no reflexive (a role's `binding`
 * `reflexive`, else UD Reflex=Yes: its antecedent, perhaps in a clause above, the merge does not join yet); never a
 * first person, in either number, where a first-person personal pronoun is no head's dependent in its clause (an
 * object: we are I and others, so it would need a reflexive; `clausesOf`, where a role states `binding`, else the
 * whole phrase) and the base was not a first person already (ADR 0183: a second person may be another addressee); never a clitic (a lexeme with `on`) for a free word or a free word for a clitic; a lexeme the
 * merge refuses there is left out. In the lexicon's order. The words are a phrase whole, with their relations (the course's, or those `findHeads` found).
 */
export const swapsAt = (lang: CompiledLanguage, words: readonly PhraseWord[], n: number, options: Pick<RealiseOptions, "blocking" | "pinned" | "spellings"> = {}): Result<readonly PhraseSwap[], PhraseError> => {
  const made = realisePhrase(lang, words, options);
  if (!made.ok) return made;
  const word = words.find((w) => w.n === n);
  const mine = made.value.find((r) => r.n === n);
  const base = word === undefined ? undefined : baseOf(word);
  const entry = base === undefined ? undefined : lang.lexemes.get(lexemeId(base.lexeme));
  const on = entry?.pos === undefined ? undefined : lang.declared.phrase?.[entry.pos]?.on;
  if (word === undefined || base === undefined || entry === undefined || on === undefined || mine?.host === undefined) return ok([]);
  // Binding as the language states it (a role's `binding`, ADR 0171 amendment of 2026-12-17): the reflexive's values,
  // and the parts of speech whose pronouns are free in their clause. Unstated: UD Reflex=Yes, every pronoun, the phrase.
  const roles = lang.declared.phrase ?? {};
  const binders = Object.entries(roles).flatMap(([pos, role]) => (role.binding === undefined ? [] : [{ pos, reflexive: role.binding.reflexive }]));
  const isReflexive = (l: Lexeme | undefined): boolean => {
    if (l === undefined) return false;
    const feats = lang.own.get(l.id) ?? l.feats ?? {};
    if (binders.length === 0) return feats["Reflex"] === "Yes";
    return binders.some((b) => b.pos === l.pos && Object.entries(b.reflexive).every(([f, v]) => feats[f] === v));
  };
  // A reflexive (chg öz) agrees with its antecedent, which the merge does not join yet: ul öz kitābini oqudi would
  // become biz öz kitābini oquduq. Such a phrase is not swapped, whatever clause it stands in (a Turkic reflexive may
  // take its antecedent from a clause above).
  const reflexive = words.some((w) => w.lexemes.some((l) => isReflexive(lang.lexemes.get(lexemeId(l.lexeme)))));
  if (reflexive) return ok([]);
  const { or, ...first } = on;
  const conditions: readonly MergeOn[] = [first, ...(or ?? []).map((c) => ({ ...c, at: on.at }) as MergeOn)];
  if (Object.keys(conditions[mine.host]?.marks ?? {}).length === 0) return ok([]);
  // What a head of any of its hosts marks for it (chg siz's Polite is marked on a verb, not on a predicate): a lexeme
  // differing from the base only there may stand in its place.
  const marked = new Set(conditions.flatMap((c) => Object.keys(c.marks ?? {})));
  const own = (feats: Readonly<Record<string, string>> | undefined, keep: boolean): string =>
    Object.entries(feats ?? {})
      .filter(([f]) => marked.has(f) === keep)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))
      .map(([f, v]) => `${f}=${v}`)
      .join("|");
  const rest = own(entry.feats, false);
  const values = own(entry.feats, true);
  // An interrogative or a relative (UD PronType=Int, Rel) asks or points: another in its place says something else
  // (jv sapa, apa), whatever its values.
  if (["Int", "Rel"].includes(entry.feats?.["PronType"] ?? "")) return ok([]);
  // Honour (`marksOnly`, jv): a swap that gives it or gives it up says nothing of the phrase's other words, which may
  // honour the same person (jv kersa, putra, rama). While another word has a counterpart on the other side of it, the
  // swap is not made: kowé kersa ngunjuk would mix them.
  const valueOf = (l: Lexeme, feature: string): string | undefined => (lang.own.get(l.id) ?? l.feats ?? {})[feature];
  const honour = conditions.flatMap((c) => Object.entries(c.marksOnly ?? {}).map(([from, only]) => ({ from, to: c.marks?.[from] ?? from, only })));
  const others = words.filter((w) => w.n !== n && w.n !== word.head);
  const variable = (to: string, only: readonly string[]): boolean =>
    others.some((w) => {
      const b = baseOf(w);
      const e = b === undefined ? undefined : lang.lexemes.get(lexemeId(b.lexeme));
      if (e === undefined) return false;
      const sides = new Set([e, ...counterpartsOf(lang, e)].map((l) => { const v = valueOf(l, to); return v !== undefined && only.includes(v); }));
      return sides.size > 1;
    });
  // Binding (issues #104, #118, #307; ADR 0183): the first person (UD Person 1) names the speaker, one referent in
  // either number (we are I and others), so a first-person subject beside a first-person personal pronoun that is no
  // head's dependent in its clause (an object, a postposition's complement: chg ul män učun kälür) would include that
  // pronoun's referent, which needs a reflexive (özüm učun) the merge does not make: *we will tell me*, *I will tell
  // us*. Such a lexeme is not put in. A second person may be another addressee (you, pointing, hit you, pointing at
  // someone else: siz sän učun kälürsiz), and a third person names anyone (ular ular bilä kätädurlar): neither is
  // refused. Where the language states `binding`, the domain is the swapped word's clause (`clausesOf`) and the
  // pronouns those of a binding part of speech: män mundä, ammā män anda·män is made, its first män in another clause.
  // Unstated, the phrase stands for the clause, every pronoun counted.
  const deictic = (l: Lexeme): string | undefined => {
    const feats = lang.own.get(l.id) ?? l.feats ?? {};
    return feats["PronType"] === "Prs" && feats["Person"] === "1" ? "1" : undefined;
  };
  const clauses = binders.length === 0 ? undefined : clausesOf(lang, words);
  const domain = clauses === undefined ? words : words.filter((w) => clauses.get(w.n) === clauses.get(n));
  const bound = new Set(
    domain.filter((w) => w.n !== n && w.head === undefined && w.rel === undefined).flatMap((w) => {
      const b = baseOf(w);
      const e = b === undefined ? undefined : lang.lexemes.get(lexemeId(b.lexeme));
      const d = e === undefined || (binders.length > 0 && !binders.some((x) => x.pos === e.pos)) ? undefined : deictic(e);
      return d === undefined ? [] : [d];
    }),
  );
  // Features a role's conditions read (`has`, `lacks`): a lexeme put in that chooses one (sk vy, Polite: a polite vy
  // takes a singular predicate, ADR 0187) is put in with each of its values too, as a token would choose it.
  const read = new Set(
    Object.values(roles).flatMap((role) => {
      if (role.on === undefined) return [];
      const { or: alternatives, ...head } = role.on;
      return [head, ...(alternatives ?? [])].flatMap((c) => [...Object.keys(c.has ?? {}), ...(c.lacks ?? []).filter((f) => !f.startsWith("lexeme:"))]);
    }),
  );
  const out: PhraseSwap[] = [];
  for (const [id, other] of [...lang.lexemes].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) {
    if (id === lexemeId(base.lexeme) || other.pos !== entry.pos || own(other.feats, false) !== rest || own(other.feats, true) === values) continue;
    // A clitic is no free word's stand-in, nor a free word a clitic's: a lexeme that merges onto a host (`on`: es nos,
    // me, te) never takes the place of one that does not (nosotros, yo), nor the other way (es #49: Nos volvimos).
    if ((other.on === undefined) !== (entry.on === undefined)) continue;
    // Only a swap that makes the coreference: one the sentence has already (jv kula … rencang kula, my friend) is its
    // author's, kept with a first-person subject in either number (kula → aku).
    const referent = deictic(other);
    if (referent !== undefined && bound.has(referent) && referent !== deictic(entry)) continue;
    const crosses = honour.filter((h) => {
      const was = valueOf(entry, h.from);
      const now = valueOf(other, h.from);
      return (was !== undefined && h.only.includes(was)) !== (now !== undefined && h.only.includes(now));
    });
    if (crosses.some((h) => variable(h.to, h.only))) continue;
    const choices: readonly (Readonly<Record<string, string>> | undefined)[] = [
      undefined,
      ...(other.chooses ?? []).filter((f) => read.has(f) && base.feats?.[f] === undefined).flatMap((f) => (lang.declared.features?.[f] ?? []).map((v) => ({ [f]: v }))),
    ];
    for (const chosen of choices) {
      const kept = putIn(lang, base, entry, other);
      const put = chosen === undefined ? kept : { ...kept, feats: { ...kept.feats, ...chosen } };
      const swapped = words.map((w) => (w.n === n ? { ...w, lexemes: w.lexemes.map((l) => (l === base ? put : l)) } : w));
      const r = realisePhrase(lang, swapped, options, new Map(), true);
      if (!r.ok) continue;
      // Its head marks the honour given or given up, or the swap would leave it unmarked (panjenengan krungu).
      const head = r.value.find((x) => x.n === word.head);
      if (crosses.some((h) => !(head?.agrees ?? []).some((d) => d.by === "marks" && d.from === n && d.feature === h.to))) continue;
      // Grammatical valency (ADR 0186): a swap that breaks a frame is not made; one that only makes little sense is marked.
      const found = swapFindings(lang, words, swapped);
      if (found.ungrammatical) continue;
      // A value chosen that changes nothing the phrase writes is the plain lexeme's phrase again (sk vy ste rodina).
      const forms = (ws: readonly PhraseRealisedWord[]): string => JSON.stringify(ws.map((x) => x.realisation.form));
      if (chosen !== undefined && out.some((o) => o.lexeme === id && forms(o.words) === forms(r.value))) continue;
      out.push({ lexeme: id, words: r.value, ...(chosen !== undefined && { chosen }), ...(found.absurd && { absurd: true as const }) });
    }
  }
  return ok(out);
};

/**
 * `base` with `other` in its lexeme's place (#478, #509). A value the token chose of what either lexeme has or
 * `chooses` is that lexeme's: it stays only where `other` chooses it too (sk on's Animacy is not ja's; es nosotros'
 * Number is not yo's). One neither states (a demonstrative's gender) is the token's, and stays.
 */
const putIn = (lang: CompiledLanguage, base: WrittenLexeme, entry: Lexeme, other: Lexeme): WrittenLexeme => {
  const { feats, ...rest } = base;
  if (feats === undefined) return { ...rest, lexeme: other.id };
  const states = (l: Lexeme, f: string): boolean => (l.chooses ?? []).includes(f) || (lang.own.get(l.id) ?? l.feats ?? {})[f] !== undefined;
  const kept = Object.entries(feats).filter(([f]) => (other.chooses ?? []).includes(f) || (!states(entry, f) && !states(other, f)));
  return { ...rest, lexeme: other.id, ...(kept.length > 0 && { feats: Object.fromEntries(kept) }) };
};

/**
 * What may be put in the place of a word that nothing determines (a part of speech's `bare`, ADR 0171's amendment of
 * 2026-12-23: es *Abuela tiene calor*, never *mata tiene calor*): undefined where its part of speech states no `bare`,
 * or the word is no bare one (it lacks the values of `where`, or something determines it), and any lexeme of its part
 * of speech may. Else a lexeme of a class of `stands` that both are of, each by its own part of speech's `bare`; none
 * beside a word it may be one name with (`beside`: abuela Cachita).
 */
const bareAt = (lang: CompiledLanguage, words: readonly PhraseWord[], word: PhraseWord, entry: Lexeme, options: Pick<RealiseOptions, "blocking" | "pinned" | "spellings">): ((other: Lexeme) => boolean) | undefined => {
  const roles = lang.declared.phrase ?? {};
  const bare = entry.pos === undefined ? undefined : roles[entry.pos]?.bare;
  if (bare === undefined || entry.pos === undefined) return undefined;
  const pos = entry.pos;
  const entryOf = (w: PhraseWord | undefined): Lexeme | undefined => {
    const b = w === undefined ? undefined : baseOf(w);
    return b === undefined ? undefined : lang.lexemes.get(lexemeId(b.lexeme));
  };
  const has = (feats: UdFeatures, wanted: UdFeatures | undefined): boolean => Object.entries(wanted ?? {}).every(([f, v]) => (feats[f] ?? "").split(",").some((x) => v.split(",").includes(x)));
  const defaults = roles[pos]?.default ?? {};
  if (!has({ ...defaults, ...writtenFeats(lang, word, options) }, bare.where)) return undefined;
  const hostsOf = (l: Lexeme | undefined): readonly MergeOn[] => {
    const on = l?.pos === undefined ? undefined : roles[l.pos]?.on;
    return on === undefined ? [] : [on, ...((on.or ?? []) as readonly MergeOn[])].filter((c) => c.pos === undefined || (c.pos as readonly string[]).includes(pos));
  };
  const place = words.indexOf(word);
  const determined = (bare.determined ?? []).some(({ rel, has: values, notSemantic }) => {
    const determines = (d: PhraseWord): boolean => has(writtenFeats(lang, d, options), values) && (notSemantic === undefined || !(entryOf(d)?.semantic ?? []).includes(notSemantic));
    if (words.some((d) => d.head === word.n && d.rel === rel && determines(d))) return true;
    // One that states no head (agreement proves none, so `findHeads` leaves it): the nearest before it by `rel`, with
    // only words between that agree with it (la primera casa).
    for (let k = place - 1; k >= 0; k -= 1) {
      const d = words[k] as PhraseWord;
      if (d.head !== undefined && d.head !== word.n) return false;
      const hosts = hostsOf(entryOf(d));
      if (hosts.some((c) => c.rel === rel)) return determines(d);
      if (!hosts.some((c) => c.agrees !== undefined)) return false;
    }
    return false;
  });
  if (determined) return undefined;
  const near = [words[place - 1], words[place + 1]].flatMap((w) => entryOf(w)?.pos ?? []);
  const mine = bare.stands.filter((c) => (entry.semantic ?? []).includes(c));
  return (other) => {
    const theirs = other.pos === undefined ? undefined : roles[other.pos]?.bare;
    if (theirs === undefined || ![...(bare.beside ?? []), ...(theirs.beside ?? [])].every((p) => !near.includes(p))) return false;
    return mine.some((c) => theirs.stands.includes(c) && (other.semantic ?? []).includes(c));
  };
};

/**
 * A word's lexemes where its base becomes one of another part of speech: a value the new one has with no lexeme (its
 * role's `default`: a name is singular) loses the lexeme that brings it, and one the old had so gains the lexeme that
 * brings it and nothing else (Marisol, abuela + sg). Undefined where no one lexeme, or more than one, does.
 */
const defaulted = (lang: CompiledLanguage, lexemes: readonly WrittenLexeme[], from: string, to: string | undefined): readonly WrittenLexeme[] | undefined => {
  const roles = lang.declared.phrase ?? {};
  const had = (roles as Readonly<Record<string, { readonly default?: UdFeatures } | undefined>>)[from]?.default ?? {};
  const has = to === undefined ? {} : ((roles as Readonly<Record<string, { readonly default?: UdFeatures } | undefined>>)[to]?.default ?? {});
  const only = (l: Lexeme | undefined, f: string, v: string): boolean => JSON.stringify(Object.entries(l?.realises ?? {})) === JSON.stringify([[f, v]]);
  const out = (lexemes.length === 1 ? lexemes.map((w) => ({ ...w, base: true as const })) : lexemes).filter((w) => w.base === true || !Object.entries(has).some(([f, v]) => had[f] !== v && only(lang.lexemes.get(lexemeId(w.lexeme)), f, v)));
  for (const [f, v] of Object.entries(had)) {
    if (has[f] === v || out.some((w) => (lang.lexemes.get(lexemeId(w.lexeme))?.realises ?? {})[f] !== undefined)) continue;
    const bring = [...lang.lexemes.values()].filter((l) => only(l, f, v) && l.on !== undefined && [l.on, ...(l.on.or ?? [])].some((c) => c.pos === undefined || (to !== undefined && (c.pos as readonly string[]).includes(to))));
    const [one, ...more] = bring;
    if (one === undefined || more.length > 0) return undefined;
    out.push({ lexeme: one.id });
  }
  return out;
};

/**
 * The phrases made by putting each of `lexemes` in word `n`'s place (ADR 0171 amendment: a lexical swap, man kitābni
 * oqudum → man atni oqudum): another lexeme of the base's part of speech with the same values of its own (a noun with
 * none beside a noun with none; never a classifier for a noun, NounType=Clf) and another meaning (a lexeme with the
 * base's glosses is the same sentence: `phraseVariants` takes it). The word keeps its other lexemes (its case, its
 * owner's person, its plural), and the one merge makes the word and the phrase again, remaking what agrees with it
 * (`remake`); a lexeme the merge refuses there
 * is left out, and so is a lexeme another word of the phrase writes (the sentence would repeat itself). A phrase's word (ADR 0170: chg šukr qïl-, a light verb; dargāh-i ḥaqq) takes none, and no phrase is put
 * in: its meaning is the phrase's, not its word's. Which lexemes to try is the caller's (what the sentence's place has
 * taught); of those that may stand there at all (its part of speech, or the class a bare word is of: `bareAt`), only the
 * first `tries` are tried, where stated. In the order given. The words are a phrase whole, with their relations.
 */
export const putsAt = (lang: CompiledLanguage, words: readonly PhraseWord[], n: number, lexemes: readonly string[], options: Pick<RealiseOptions, "blocking" | "pinned" | "spellings"> = {}, tries?: number): Result<readonly PhraseSwap[], PhraseError> => {
  const made = realisePhrase(lang, words, options);
  if (!made.ok) return made;
  const word = words.find((w) => w.n === n);
  const base = word === undefined ? undefined : baseOf(word);
  const entry = base === undefined ? undefined : lang.lexemes.get(lexemeId(base.lexeme));
  // A word of a phrase (ADR 0170: a light verb's noun, an ezafe idiom) is the phrase's, never a word of its own: it is
  // not replaced, and no phrase is put in a word's place.
  const phrase = (id: string): boolean => lang.composites.get(id)?.phrase !== undefined;
  if (word === undefined || base === undefined || entry === undefined || entry.pos === undefined || phrase(entry.id)) return ok([]);
  const bare = bareAt(lang, words, word, entry, options);
  const ownOf = (l: Lexeme): string => JSON.stringify(Object.entries(lang.own.get(l.id) ?? l.feats ?? {}).sort());
  const glossOf = (l: Lexeme): string => JSON.stringify(Object.entries((l.gloss as Readonly<Record<string, unknown>> | undefined) ?? {}).sort());
  // A lexeme another word of the phrase writes is not put in (issue #104: ini pičaq tilädi → ini ini tilädi, the brother
  // asked for the brother): the sentence would say the same thing of itself twice.
  const elsewhere = new Set(words.filter((w) => w.n !== n).flatMap((w) => w.lexemes.map((l) => lexemeId(l.lexeme))));
  const out: PhraseSwap[] = [];
  let tried = 0;
  for (const id of [...new Set(lexemes.map(lexemeId))]) {
    const other = lang.lexemes.get(id);
    if (other === undefined || (bare === undefined ? other.pos !== entry.pos : !bare(other))) continue;
    if (tries !== undefined && tried >= tries) break;
    tried += 1;
    if (id === entry.id || elsewhere.has(id) || phrase(id) || ownOf(other) !== ownOf(entry) || glossOf(other) === glossOf(entry)) continue;
    const put = putIn(lang, base, entry, other);
    const kept = word.lexemes.map((l) => (l === base ? put : l));
    const lexemesOf = other.pos === entry.pos ? kept : defaulted(lang, kept, entry.pos, other.pos);
    if (lexemesOf === undefined) continue;
    const swapped = words.map((w) => (w.n === n ? { ...w, lexemes: lexemesOf } : w));
    // Grammatical valency (ADR 0186): a swap that breaks a frame is not made; one that only makes little sense is marked.
    const found = swapFindings(lang, words, swapped);
    if (found.ungrammatical) continue;
    const absurd = found.absurd ? { absurd: true as const } : {};
    const r = realisePhrase(lang, swapped, options, new Map(), true);
    if (r.ok) {
      out.push({ lexeme: id, words: r.value, ...absurd });
      continue;
    }
    // A dependent governed by lexeme (`listed`, #97: yue 一隻貓 → 一本書) takes the word put in's first-listed one, and
    // is reported as changed: the lexeme it takes `added`, the one it had `removed`.
    const regoverned = governedBy(lang, swapped, n, other);
    if (regoverned === undefined) continue;
    const again = realisePhrase(lang, regoverned.words, options, new Map(), true);
    if (!again.ok) continue;
    out.push({ ...absurd, lexeme: id, words: again.value.map((w) => (regoverned.changed.get(w.n) === undefined ? w : { ...w, added: [...w.added, (regoverned.changed.get(w.n) as { readonly to: string }).to], removed: [...w.removed, (regoverned.changed.get(w.n) as { readonly from: string }).from] })) });
  }
  return ok(out);
};

/**
 * The phrase with each dependent of word `n` governed by lexeme (its host's `listed`) whose base `head` does not list
 * given the first lexeme `head` lists there instead; undefined where there is none, or `head` lists nothing there.
 */
const governedBy = (lang: CompiledLanguage, words: readonly PhraseWord[], n: number, head: Lexeme): { readonly words: readonly PhraseWord[]; readonly changed: ReadonlyMap<number, { readonly from: string; readonly to: string }> } | undefined => {
  const roles = lang.declared.phrase ?? {};
  const changed = new Map<number, { readonly from: string; readonly to: string }>();
  const out = words.map((w) => {
    if (w.head !== n) return w;
    const base = baseOf(w);
    const entry = base === undefined ? undefined : lang.lexemes.get(lexemeId(base.lexeme));
    const on = entry?.pos === undefined ? undefined : roles[entry.pos]?.on;
    if (base === undefined || entry === undefined || on === undefined) return w;
    const key = [on, ...(on.or ?? [])].find((c) => c.rel === w.rel && c.listed !== undefined)?.listed;
    if (key === undefined) return w;
    const listed = (head[key] ?? []).map(lexemeId);
    if (listed.includes(entry.id)) return w;
    const to = listed[0];
    if (to === undefined) return w;
    changed.set(w.n, { from: entry.id, to });
    return { ...w, lexemes: w.lexemes.map((l) => (l === base ? { ...l, lexeme: to } : l)) };
  });
  return changed.size === 0 ? undefined : { words: out, changed };
};

/** A phrase as its host's rules also let it be said: words left out (`drop`), values left unmarked (`unmarked`), or a word put for another of the same grammar and meaning. */
export interface PhraseVariant {
  /** The words that stand, in the phrase's order, as the merge makes them. */
  readonly words: readonly PhraseRealisedWord[];
  /** The words left out. */
  readonly dropped: readonly number[];
  /** By word, its own features its host leaves unmarked, or, where it agrees, those of its host it does not take. */
  readonly left: readonly { readonly n: number; readonly features: readonly string[]; /** The values taken in their place (`as`, #474). */ readonly as?: UdFeatures }[];
  /** By word, the lexeme put in place of its base. */
  readonly alike: readonly { readonly n: number; readonly lexeme: string }[];
  /** By word, the features a dependent opens on it (`opens`, ADR 0189), where any are taken. */
  readonly opened?: readonly { readonly n: number; readonly features: readonly string[] }[];
}

interface VariantChoice {
  readonly drop: boolean;
  readonly leave?: readonly string[];
  /** With `leave`, the values taken in place of those left. */
  readonly as?: UdFeatures;
  readonly alike?: string;
  /** Values given the word's base where it leaves them open (`open`). */
  readonly give?: Readonly<Record<string, string>>;
}

/** A `drop.where` given as a list of value sets (mr: a personal pronoun, or the distal तो), any one fitting. */
const isFeatureList = (where: UdFeatures | readonly UdFeatures[]): where is readonly UdFeatures[] => Array.isArray(where);

/** A `notBefore` entry naming the next word's relation (sk's past auxiliary, `aux`), not its values. */
const isRelation = (b: DropBefore): b is { readonly rel: string } => typeof (b as { readonly rel?: unknown }).rel === "string" && Object.keys(b).length === 1;

/**
 * Every other way the phrase may be said by its words' hosts (ADR 0085: what the prompt does not decide, the learner may
 * choose), each made by the one merge: for each word whose host marks something for it (head-marking), the word left out
 * where its host's conditions say `drop` and the host still marks one of its values (chg's pro-drop: bardim; never beside a
 * predicate that marks nothing, män bay), values its host may leave unmarked (`unmarked`: an entry whose `where` the
 * word's values have, `beside` only while it stands; chg ular bardi, män bay) or give other values (`as`, on a word that
 * agrees too: apc siyyarat ghalyin, siyyarat ghalye, #474), and a lexeme of the same part of speech,
 * values and glosses put in its base's place (chg biz, bizlär: what the prompt cannot decide). With `open` (a phrase no
 * tag of its own decides: a composed sentence, ADR 0171), a word that leaves open a value its host marks and its category
 * has (language.yaml `dimensions` or `lexical`: apc ana, the speaker's gender) is given each of the feature's values,
 * its host marking each (ana fer7an, ana fer7ane); an authored sentence says the speaker with its `persons` tag. Their
 * combinations, the fewest changes first; the phrase itself and repeats left out. The words are a phrase whole, with
 * their relations.
 */
export const phraseVariants = (lang: CompiledLanguage, words: readonly PhraseWord[], given: Pick<RealiseOptions, "blocking" | "pinned" | "spellings"> & { readonly open?: boolean } = {}): Result<readonly PhraseVariant[], PhraseError> => {
  const plain = variantsWith(lang, words, given, new Map());
  if (!plain.ok) return plain;
  const { open: _, ...options } = given;
  const made = realisePhrase(lang, words, options);
  if (!made.ok) return made;
  const openings = openingsOf(lang, words, made.value);
  // Each set of the words opened, fewest first, and what each such phrase may itself leave out or unmarked.
  const sets = subsetsOf(openings).filter((s) => s.length > 0).sort((a, b) => a.length - b.length);
  const out = [...plain.value];
  for (const set of sets) {
    const r = variantsWith(lang, words, given, new Map(set));
    // A word no lexeme gives the value (a base with no plural) is not opened.
    if (r.ok) out.push(...r.value.map((v) => ({ ...v, opened: set.map(([n, o]) => ({ n, features: Object.keys(o.feats).sort() })) })));
  }
  return ok(out);
};

/**
 * The values a phrase's words open on their hosts (`opens`, ADR 0189: a chg numeral, its noun's plural), by host. Not one
 * the word itself has a value of (bir, one, is singular), nor one the host has already.
 */
const openingsOf = (lang: CompiledLanguage, words: readonly PhraseWord[], made: readonly PhraseRealisedWord[]): readonly (readonly [number, Opened])[] => {
  const out = new Map<number, Opened>();
  for (const r of made) {
    const word = words.find((w) => w.n === r.n);
    const base = word === undefined ? undefined : baseOf(word);
    const entry = base === undefined ? undefined : lang.lexemes.get(lexemeId(base.lexeme));
    const on = entry?.pos === undefined ? undefined : lang.declared.phrase?.[entry.pos]?.on;
    if (word?.head === undefined || entry === undefined || on === undefined || r.host === undefined) continue;
    const opens = (r.host === 0 ? on : on.or?.[r.host - 1])?.opens ?? {};
    const own = { ...(lang.own.get(entry.id) ?? entry.feats ?? {}), ...(r.realisation.feats ?? {}) };
    const theirs = made.find((w) => w.n === word.head)?.realisation.feats ?? {};
    const feats = Object.fromEntries(Object.entries(opens).filter(([f]) => own[f] === undefined && theirs[f] === undefined));
    if (Object.keys(feats).length > 0 && !out.has(word.head)) out.set(word.head, { from: r.n, feats });
  }
  return [...out];
};

/** `phraseVariants` of the phrase with the values `opened` on its words; that phrase itself first, where any are. */
const variantsWith = (lang: CompiledLanguage, words: readonly PhraseWord[], given: Pick<RealiseOptions, "blocking" | "pinned" | "spellings"> & { readonly open?: boolean }, opened: ReadonlyMap<number, Opened>): Result<readonly PhraseVariant[], PhraseError> => {
  const { open, ...options } = given;
  const made = realisePhrase(lang, words, options, new Map(), false, opened);
  if (!made.ok) return made;
  const roles = lang.declared.phrase ?? {};
  const sameGloss = (a: Lexeme, b: Lexeme): boolean => {
    const ga = a.gloss as Readonly<Record<string, unknown>> | undefined;
    const gb = b.gloss as Readonly<Record<string, unknown>> | undefined;
    return ga !== undefined && gb !== undefined && JSON.stringify(Object.entries(ga).sort()) === JSON.stringify(Object.entries(gb).sort());
  };
  const featsOf = (l: Lexeme): string => JSON.stringify(Object.entries(lang.own.get(l.id) ?? l.feats ?? {}).sort());
  // Each word a host marks something for, with what may be done to it.
  const axes: { readonly n: number; readonly head: number; readonly marks?: Readonly<Record<string, string>>; readonly gives: boolean; readonly choices: readonly VariantChoice[] }[] = [];
  for (const r of made.value) {
    const word = words.find((w) => w.n === r.n);
    const base = word === undefined ? undefined : baseOf(word);
    const entry = base === undefined ? undefined : lang.lexemes.get(lexemeId(base.lexeme));
    const on = entry?.pos === undefined ? undefined : roles[entry.pos]?.on;
    if (word?.head === undefined || entry === undefined || on === undefined || r.host === undefined) continue;
    const c = r.host === 0 ? on : on.or?.[r.host - 1];
    if (c === undefined) continue;
    if (c.marks === undefined) {
      // A word that agrees and may take other values than its host's (`as`): said of the host's word, whose values they are.
      const host = made.value.find((w) => w.n === word.head);
      const hostBase = words.find((w) => w.n === word.head);
      const hostEntry = hostBase === undefined ? undefined : lang.lexemes.get(lexemeId(baseOf(hostBase)?.lexeme ?? ""));
      if (c.agrees === undefined || host === undefined || hostEntry === undefined) continue;
      const theirs: Record<string, string | undefined> = { ...(host.realisation.feats ?? {}), ...Object.fromEntries(host.phrase.map((d) => [d.feature, d.value])) };
      const others = (c.unmarked ?? []).filter((u) => u.as !== undefined && unmarkedFits(u, hostEntry, (f) => theirs[f]));
      if (others.length > 0) axes.push({ n: r.n, head: word.head, gives: true, choices: [{ drop: false }, ...others.map((u) => ({ drop: false, leave: u.leave, as: u.as as UdFeatures }))] });
      continue;
    }
    // The word's values: its base's own (a personal pronoun's person), its cell's, and its phrase's.
    const values: Record<string, string> = { ...(lang.own.get(entry.id) ?? entry.feats ?? {}), ...(r.realisation.feats ?? {}) };
    for (const d of r.phrase) values[d.feature] = d.value;
    // A value of `where` may be several (UD's multi-value, grc's Person: '1,2'): the word has one of them.
    // A list (mr's drop: a personal pronoun, or the distal तो) is fitted where any one of its entries is.
    const fitsOne = (where: UdFeatures): boolean => Object.entries(where).every(([f, v]) => values[f] === v || v.split(",").includes(values[f] ?? ""));
    const fits = (where: UdFeatures | readonly UdFeatures[] | undefined): boolean => (where === undefined ? true : isFeatureList(where) ? where.some(fitsOne) : fitsOne(where));
    const leaves = (c.unmarked ?? []).filter((u) => unmarkedFits(u, entry, (f) => values[f]));
    // Said in the same speech levels too (a lexeme's own `scope`, ADR 0175): jv panjenengané is ngoko's, panjenenganipun
    // krama's, the same pronoun otherwise.
    const alikes = [...lang.lexemes.values()].filter((l) => l.id !== entry.id && l.pos === entry.pos && featsOf(l) === featsOf(entry) && sameGloss(l, entry) && JSON.stringify(l.scope ?? null) === JSON.stringify(entry.scope ?? null)).map((l) => l.id).sort();
    const choices: VariantChoice[] = [];
    for (const alike of [undefined, ...alikes]) {
      choices.push({ drop: false, ...(alike !== undefined && { alike }) });
      for (const u of leaves) choices.push({ drop: false, leave: u.leave, ...(u.as !== undefined && { as: u.as }), ...(alike !== undefined && { alike }) });
    }
    // What the word leaves open that its host marks and its category has (`open`): each value given in turn.
    if (open === true && entry.pos !== undefined) {
      const has = new Set([...(lang.declared.dimensions?.[entry.pos] ?? []), ...(lang.declared.lexical?.[entry.pos] ?? [])]);
      for (const from of Object.keys(c.marks)) {
        if (values[from] !== undefined || !has.has(from)) continue;
        for (const v of lang.declared.features?.[from] ?? []) choices.push({ drop: false, give: { [from]: v } });
      }
    }
    // Left out anywhere, or only where the word has the values of `where` and stands on the side `at` of its host (bar:
    // du and es after their verb; never i or er, never a du before its verb, which is topic drop).
    const side = words.findIndex((w) => w.n === r.n) < words.findIndex((w) => w.n === word.head) ? "before" : "after";
    // Never a word with words of its own (es yo mismo, nosotros dos; sk ani ja, i ja, a focus particle on a stressed
    // subject): leaving it out would strand them.
    const governs = words.some((w) => w.head === r.n);
    // Never a word a postpositive leans on (grc ἐγὼ μὲν …, σὺ δὲ …: μέν and δέ never stand first in their clause).
    const after = words[words.findIndex((w) => w.n === r.n) + 1];
    const leanedOn = after !== undefined && after.lexemes.some((l) => lang.lexemes.get(lexemeId(l.lexeme))?.postpositive === true);
    // Never before a word with all of one of `notBefore`'s values, or with the relation one names (sk: the reflexive sa,
    // si, the conditional's by and the past auxiliary som, `aux`, stand second; left first, they would open the clause).
    const afterValues: Readonly<Record<string, string>> = (after === undefined ? undefined : made.value.find((w) => w.n === after.n)?.realisation.feats) ?? {};
    const notBefore = c.drop === undefined || c.drop === true ? undefined : c.drop.notBefore;
    const before = (b: DropBefore): boolean => (isRelation(b) ? after?.rel === b.rel : Object.entries(b).every(([f, v]) => afterValues[f] === v));
    const blocked = after !== undefined && notBefore !== undefined && notBefore.some(before);
    // Never where an earlier word that stands under another head by the same relation would be taken for its own (#472): es
    // él sabe que ella está aquí is not él sabe que está aquí, where he is the one who is here. The same word said twice
    // is no such pair (yo quiero ir, pero yo no puedo).
    const at = words.findIndex((w) => w.n === r.n);
    const host = words.find((w) => w.n === word.head);
    const takenOver =
      host !== undefined &&
      words.slice(0, at).some((o) => {
        if (o.head === undefined || o.head === word.head || o.rel !== word.rel || baseOf(o)?.lexeme === base?.lexeme) return false;
        const read = realisePhrase(lang, [{ n: o.n, lexemes: o.lexemes, head: host.n, ...(o.rel !== undefined && { rel: o.rel }) }, { n: host.n, lexemes: host.lexemes }], options);
        return read.ok && read.value.every((x) => x.added.length === 0 && x.removed.length === 0);
      });
    if (!governs && !leanedOn && !blocked && !takenOver && (c.drop === true || (c.drop !== undefined && fits(c.drop.where) && (c.drop.at === undefined || c.drop.at === side)))) {
      choices.push({ drop: true });
      for (const u of leaves) if (u.beside !== true) choices.push({ drop: true, leave: u.leave, ...(u.as !== undefined && { as: u.as }) });
    }
    axes.push({ n: r.n, head: word.head, marks: c.marks, gives: leaves.some((u) => u.as !== undefined), choices });
  }
  const keyOf = (ws: readonly PhraseRealisedWord[]): string => ws.map((w) => `${w.n}:${w.lexemes.map((l) => `${l.lexeme}${JSON.stringify(l.feats ?? {})}`).join("+")}`).join(" ");
  const seen = new Set([keyOf(made.value)]);
  const changes = (c: VariantChoice): number => (c.drop ? 1 : 0) + (c.leave === undefined ? 0 : 1) + (c.alike === undefined ? 0 : 1) + (c.give === undefined ? 0 : 1);
  let combos: VariantChoice[][] = [[]];
  for (const axis of axes) combos = combos.flatMap((combo) => axis.choices.map((c) => [...combo, c]));
  combos.sort((a, b) => a.reduce((t, c) => t + changes(c), 0) - b.reduce((t, c) => t + changes(c), 0));
  const out: PhraseVariant[] = opened.size === 0 ? [] : [{ words: made.value, dropped: [], left: [], alike: [] }];
  for (const combo of combos) {
    // With no change, the phrase itself; but where a word may take other values (`gives`), the course may have written
    // them, and no change is then the phrase in full.
    if (combo.every((c) => changes(c) === 0) && !axes.some((a) => a.gives)) continue;
    const leave = new Map<number, Record<string, string | undefined>>();
    let put = words;
    combo.forEach((c, i) => {
      const axis = axes[i] as (typeof axes)[number];
      // The word whose values they are: the host that marks them, or this word, which shares its host's.
      const of = axis.marks === undefined ? axis.n : axis.head;
      if (axis.gives && !leave.has(of)) leave.set(of, {});
      for (const f of new Set([...(c.leave ?? []), ...Object.keys(c.as ?? {})])) {
        const to = axis.marks === undefined ? f : axis.marks[f];
        if (to !== undefined) leave.set(of, { ...leave.get(of), [to]: c.as?.[f] });
      }
      if (c.give !== undefined) {
        const give = c.give;
        put = put.map((w) => {
          const base = baseOf(w);
          return w.n === axis.n && base !== undefined ? { ...w, lexemes: w.lexemes.map((l) => (l === base ? { ...base, feats: { ...(base.feats ?? {}), ...give } } : l)) } : w;
        });
      }
      if (c.alike !== undefined) {
        const alike = c.alike;
        put = put.map((w) => {
          const base = baseOf(w);
          return w.n === axis.n && base !== undefined ? { ...w, lexemes: w.lexemes.map((l) => (l === base ? { ...base, lexeme: alike } : l)) } : w;
        });
      }
    });
    const r = realisePhrase(lang, put, options, leave, false, opened);
    if (!r.ok) continue;
    // A word is left out only where its host still marks one of its values.
    const dropped = axes.filter((_, i) => combo[i]?.drop === true);
    if (dropped.some((a) => !r.value.some((w) => w.n === a.head && w.agrees.some((d) => d.by === "marks" && d.from === a.n)))) continue;
    // A word given a value (`open`) is written as it was: only its host marks the value.
    const gave = new Set(axes.flatMap((a, i) => (combo[i]?.give === undefined ? [] : [a.n])));
    const standing = r.value.filter((w) => !dropped.some((a) => a.n === w.n)).map((w) => (gave.has(w.n) ? { ...w, lexemes: words.find((x) => x.n === w.n)?.lexemes ?? w.lexemes } : w));
    const key = `${keyOf(standing)}|${dropped.map((a) => a.n).join(",")}`;
    if (seen.has(key) || (dropped.length === 0 && seen.has(keyOf(standing)))) continue;
    seen.add(key);
    if (dropped.length === 0) seen.add(keyOf(standing));
    out.push({
      words: standing,
      dropped: dropped.map((a) => a.n),
      left: axes.flatMap((a, i) => {
        const c = combo[i];
        return c?.leave === undefined ? [] : [{ n: a.n, features: c.leave, ...(c.as !== undefined && { as: c.as }) }];
      }),
      alike: axes.flatMap((a, i) => (combo[i]?.alike === undefined ? [] : [{ n: a.n, lexeme: combo[i]?.alike ?? "" }])),
    });
  }
  return ok(out);
};
