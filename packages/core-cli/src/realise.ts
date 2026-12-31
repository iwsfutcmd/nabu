/**
 * core-cli's realisation ops (docs/rules-design.md, section 4): `realise`, `realise-token`,
 * `paradigm`, `words` (every complete word of a lexeme) and `composites` (the lexicon with its composites derived, ADR 0170), and `realise-phrase` (words joined by their relations, each merged onto its head's phrase). The language is `lang` (packages/katantra/languages/<lang>/{language,lexemes}.yaml, or under the
 * folder `lexicons` names: a course's own, as the compiler passes it) or, as a
 * projection vector passes a `statement`, a `language` and a `lexicon` given whole, so a vector can
 * test blocking and each rewrite on a fixture; or `lang` with a `lexicon` given whole, so a vector runs
 * the language's own rules over a lexeme form its lexicon does not hold yet. All are checked against
 * their schemas first.
 * Each op answers with the result as a value ({ ok, value } or { ok: false, error }): a realisation
 * that fails is an answer, not a protocol error.
 */
import { readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { atomInventory, compileLanguage, disagreements, findHeads, FORMAT, openGrammar, frameRoles, paradigm, realise, phraseAtoms, phraseVariants, placeHeads, putsAt, realisePhrase, realiseToken, registersOf, stressFromEnd, swapsAt, tokenHosts, type CompiledLanguage, type Grammar, type PhraseWord, type Said, type WrittenLexeme } from "@nabu/core/lexicon";
import type { LanguageDeclaration, Lexicon, UdFeatures } from "@nabu/schema";
import { parse } from "yaml";
import { checked, LANGUAGES, loadGlossLabels } from "./load.ts";

type Args = Readonly<Record<string, unknown>>;

const compiled = new Map<string, CompiledLanguage>();
/** What each language was compiled from, which a grammar is opened with (`words`). */
const sources = new WeakMap<CompiledLanguage, { readonly language: LanguageDeclaration; readonly lexicon: Lexicon }>();
const compile = (key: string, declared: LanguageDeclaration, lexicon: Lexicon): CompiledLanguage => {
  let lang = compiled.get(key);
  if (lang === undefined) {
    const made = compileLanguage(declared, lexicon);
    if (!made.ok) throw new Error(`language: ${made.error.join("; ")}`);
    lang = made.value;
    compiled.set(key, lang);
    sources.set(lang, { language: declared, lexicon });
  }
  return lang;
};

/** The language a request names (`lang`) or gives (`language` and `lexicon`). */
export const languageOf = (args: Args): CompiledLanguage => {
  const declared = args["language"];
  const lexicon = args["lexicon"];
  const code = args["lang"];
  if (typeof code === "string" && declared === undefined && typeof lexicon === "object" && lexicon !== null) {
    // The language's own rules over a lexicon given whole (a lexeme form its lexicon does not hold yet).
    if (!/^[a-z]{2,3}$/u.test(code)) throw new Error('"lang" must be a language code');
    const read = parse(readFileSync(join(LANGUAGES, code, "language.yaml"), "utf8")) as unknown;
    const key = `lang+lexicon\u0000${code}\u0000${JSON.stringify(lexicon)}`;
    return compile(key, checked<LanguageDeclaration>(read, "language", `packages/katantra/languages/${code}/language.yaml`), checked<Lexicon>(lexicon, "lexicon", "lexicon"));
  }
  if (declared !== undefined || lexicon !== undefined) {
    if (typeof declared !== "object" || declared === null || typeof lexicon !== "object" || lexicon === null) throw new Error('"language" and "lexicon" are given together, as objects');
    const key = `given\u0000${JSON.stringify(declared)}\u0000${JSON.stringify(lexicon)}`;
    return compile(key, checked<LanguageDeclaration>(declared, "language", "language"), checked<Lexicon>(lexicon, "lexicon", "lexicon"));
  }
  if (typeof code !== "string" || !/^[a-z]{2,3}$/u.test(code)) throw new Error('"lang" must be a language code, or "language" and "lexicon" given');
  // `lexicons`: the folder a course keeps its lexicons in, where it is not Katantra's languages (a test's course).
  const folder = args["lexicons"];
  if (folder !== undefined && typeof folder !== "string") throw new Error('"lexicons" must be a folder');
  const dir = folder ?? LANGUAGES;
  // Keyed by the files' times and sizes too: a long-lived process (a test session's) sees an edit.
  const stamp = (name: string): string => {
    const at = statSync(join(dir, code, name));
    return `${at.mtimeMs}:${at.size}`;
  };
  const key = `lang\u0000${dir}\u0000${code}\u0000${stamp("language.yaml")}\u0000${stamp("lexemes.yaml")}`;
  const cached = compiled.get(key);
  if (cached !== undefined) return cached;
  const read = (name: string): unknown => parse(readFileSync(join(dir, code, name), "utf8"));
  return compile(key, checked<LanguageDeclaration>(read("language.yaml"), "language", `packages/katantra/languages/${code}/language.yaml`), checked<Lexicon>(read("lexemes.yaml"), "lexicon", `packages/katantra/languages/${code}/lexemes.yaml`));
};

const grammars = new WeakMap<CompiledLanguage, Grammar>();
/** The language a request names, opened as the grammar Katantra builds, without its orthographies and schemes: what makes words needs none. */
const grammarOf = (args: Args): Grammar => {
  const lang = languageOf(args);
  const had = grammars.get(lang);
  if (had !== undefined) return had;
  const made = openGrammar({ format: FORMAT, id: typeof args["lang"] === "string" ? args["lang"] : "given", ...sources.get(lang), orthographies: {}, schemes: {}, glossLabels: loadGlossLabels() });
  if (!made.ok) throw new Error(`language: ${made.error.join("; ")}`);
  grammars.set(lang, made.value);
  return made.value;
};

const feats = (given: unknown, what: string): UdFeatures => {
  if (typeof given !== "object" || given === null || Array.isArray(given)) throw new Error(`"${what}" must be an object of feature values`);
  return Object.fromEntries(Object.entries(given).map(([k, v]) => [k, String(v)]));
};

const options = (args: Args): { blocking?: boolean; spellings?: boolean; pinned?: boolean; word?: number; next?: string; nextText?: string; strict?: boolean; unsaid?: boolean; rivals?: boolean; context?: readonly string[]; variant?: number } => {
  const word = args["word"];
  const next = args["next"];
  const nextText = args["nextText"];
  const context = args["context"];
  const variant = args["variant"];
  if (next !== undefined && typeof next !== "string") throw new Error('"next" must be a lexeme id');
  if (nextText !== undefined && typeof nextText !== "string") throw new Error('"nextText" must be the next word as written');
  if (word !== undefined && (typeof word !== "number" || !Number.isInteger(word) || word < 0)) throw new Error('"word" must be a whole number, from 0');
  if (context !== undefined && !(Array.isArray(context) && context.every((c) => typeof c === "string"))) throw new Error('"context" must be an array of contexts');
  if (variant !== undefined && (typeof variant !== "number" || !Number.isInteger(variant) || variant < 0)) throw new Error('"variant" must be a whole number, from 0');
  return {
    ...(Array.isArray(context) && context.length > 0 && { context: context.map(String) }),
    ...(typeof variant === "number" && { variant }),
    ...(args["blocking"] === false && { blocking: false }),
    ...(args["spellings"] === false && { spellings: false }),
    ...(args["pinned"] === false && { pinned: false }),
    ...(args["strict"] === true && { strict: true }),
    ...(args["unsaid"] === true && { unsaid: true }),
    ...(args["rivals"] === true && { rivals: true }),
    ...(typeof word === "number" && { word }),
    ...(typeof next === "string" && { next }),
    ...(typeof nextText === "string" && { nextText }),
  };
};

const lexemeArg = (args: Args): string => {
  const id = args["lexeme"];
  if (typeof id !== "string") throw new Error('"lexeme" must be a lexeme id');
  return id;
};

/** What a sentence was asked by: its language and text. */
const isSaid = (x: unknown): x is Said => typeof x === "object" && x !== null && "lang" in x && typeof x.lang === "string" && "text" in x && typeof x.text === "string";

/** A phrase's words as realise-phrase and find-heads take them: [{ n, lexemes: [{ lexeme, feats?, base? }], head?, rel?, apart? }]. */
const phraseWords = (a: Args): PhraseWord[] => {
  const given = a["words"];
  if (!Array.isArray(given)) throw new Error('"words" must be an array of { n, lexemes, head?, rel? }');
  const words: PhraseWord[] = given.map((w: unknown) => {
    const o = (typeof w === "object" && w !== null ? w : {}) as Record<string, unknown>;
    if (typeof o["n"] !== "number" || !Array.isArray(o["lexemes"])) throw new Error("each word has its n and its lexemes");
    const lexemes: WrittenLexeme[] = (o["lexemes"] as unknown[]).map((x) => {
      const l = (typeof x === "object" && x !== null ? x : {}) as Record<string, unknown>;
      if (typeof l["lexeme"] !== "string") throw new Error("each written lexeme names its lexeme");
      return { lexeme: l["lexeme"], ...(l["feats"] !== undefined && { feats: feats(l["feats"], "feats") }), ...(l["base"] === true && { base: true }) };
    });
    if (o["head"] !== undefined && typeof o["head"] !== "number") throw new Error('"head" must be a word\'s n');
    if (o["rel"] !== undefined && typeof o["rel"] !== "string") throw new Error('"rel" must be a relation');
    return { n: o["n"], lexemes, ...(typeof o["head"] === "number" && { head: o["head"] }), ...(typeof o["rel"] === "string" && { rel: o["rel"] }), ...(o["apart"] === true && { apart: true }) };
  });
  return words;
};

/** A token's lexemes (`lexemes`: [{ lexeme, feats?, base? }]), as realise-token and token-hosts take them. */
const writtenOf = (a: Args): WrittenLexeme[] => {
  const written = a["lexemes"];
  if (!Array.isArray(written)) throw new Error('"lexemes" must be an array of { lexeme, feats?, base? }');
  return written.map((w: unknown) => {
    const o = (typeof w === "object" && w !== null ? w : {}) as Record<string, unknown>;
    if (typeof o["lexeme"] !== "string") throw new Error("each written lexeme names its lexeme");
    return { lexeme: o["lexeme"], ...(o["feats"] !== undefined && { feats: feats(o["feats"], "feats") }), ...(o["base"] === true && { base: true }) };
  });
};

export const REALISE_OPS: Readonly<Record<string, (args: Args) => unknown>> = {
  /** A lexeme in a cell: its lexical form, status and the rules (with branches) taken (`blocking: false`: the regularised form; `spellings: false`: forms that pin spellings only passed over; `pinned: false`: every pinned form passed over). */
  realise: (a) => realise(languageOf(a), lexemeArg(a), feats(a["cell"] ?? {}, "cell"), options(a)),
  /** A token's lexemes (`lexemes`: [{ lexeme, feats?, base? }]) realised and joined (`word`: the word of a phrase lexeme's form the token writes; `next`: the base lexeme of the word after it; `nextText`: that word as written; `context`: the token's contexts, pause or bound; `variant`: which free variant of the base's cell). */
  "realise-token": (a) => realiseToken(languageOf(a), writtenOf(a), options(a)),
  /** Where a realised form's (`form`, as realise-token gives it) stress falls, in syllables from its end, by the notation's `stress`: null where none is marked (#341). */
  "stress-from-end": (a) => {
    if (typeof a["form"] !== "string") throw new Error('"form" must be a realised form');
    return stressFromEnd(languageOf(a), a["form"]) ?? null;
  },
  /** Where each of a token's lexemes (`lexemes`, as realise-token's) merges: the place of the word of its own it merges onto (bar afn's ms and acc, onto the article), or null where it is the base's or a word itself. */
  "token-hosts": (a) => tokenHosts(languageOf(a), writtenOf(a), options(a)).map((w) => w ?? null),
  /** A phrase (`words`: [{ n, lexemes: [{ lexeme, feats?, base? }], head?, rel? }]): each word merged onto its head's phrase by its part of speech's `on` (the language's `phrase`), then its lexemes (`mergeFor`) and form (`blocking: false`: regularised). */
  "realise-phrase": (a) => realisePhrase(languageOf(a), phraseWords(a), a["blocking"] === false ? { blocking: false } : {}),
  /** The registers each list of lexemes (`of`) is all said in (ADR 0175), as the language lists them: null where that is every one, [] where they share none. */
  registers: (a) => {
    const of = a["of"];
    if (!Array.isArray(of) || !of.every((x) => Array.isArray(x) && x.every((i) => typeof i === "string"))) throw new Error('"of" must be a list of lists of lexeme ids');
    const lang = languageOf(a);
    return of.map((x) => registersOf(lang, x) ?? null);
  },
  /** The heads of a phrase's words that state none (`words` as realise-phrase's), found by the merge: each word attached where the two merged are what is written and the head marks it; the rest unsettled, and those two heads share (`shared`). `spellings: false` as realise-token's. */
  "find-heads": (a) => findHeads(languageOf(a), phraseWords(a), options(a)),
  /** The heads of a phrase's words that agree with a noun and state none (`words` with the heads find-heads found; `apart` where a mark parts a word from the last), by their place beside it; `open` where another reading suits as well. */
  "place-heads": (a) => placeHeads(languageOf(a), phraseWords(a), options(a)),
  /** Each place a phrase's words (with their heads, found and placed) use a rule of a phrase: `atom` (`phrase:amod|Gender`), the word it is said of (`n`) and the one that decides it (`with`), with the value, the lexemes that bring it (`endings`) and whether that word shows its own (`noun`); ADR 0172's amendment of 2026-12-30. */
  "phrase-atoms": (a) => phraseAtoms(languageOf(a), phraseWords(a), options(a)),
  /** The adjectives of a phrase (`words` as realise-phrase's) that stand between an article or a preposition and its noun in a form those two refuse (#770). */
  disagreements: (a) => disagreements(languageOf(a), phraseWords(a), options(a)),
  /** The role each slot of a lexeme's frame plays (`lexeme`; ADR 0190), by the language's `roles` or the slot's own, in the frame's order. */
  "frame-roles": (a) => {
    const lang = languageOf(a);
    const lexeme = lang.lexemes.get(lexemeArg(a));
    if (lexeme === undefined) throw new Error(`no lexeme ${lexemeArg(a)}`);
    return frameRoles(lang.declared, lexeme, a["written"] === undefined ? undefined : feats(a["written"], "written"));
  },
  /** Each lexeme put in word `n`'s place that differs from its base only in what its head marks (`words` with their relations, as realise-phrase's), with the phrase the merge then makes. */
  "phrase-swaps": (a) => {
    if (typeof a["n"] !== "number") throw new Error('"n" must be a word\'s n');
    return swapsAt(languageOf(a), phraseWords(a), a["n"], options(a));
  },
  /** Each of `lexemes` put in word `n`'s base's place where it has the base's part of speech and values of its own and another meaning, or a bare word's class (a lexical swap: `words` with their relations, as realise-phrase's; at most the first `tries` that may stand there), with the phrase the merge then makes. */
  "phrase-puts": (a) => {
    if (typeof a["n"] !== "number") throw new Error('"n" must be a word\'s n');
    const lexemes = a["lexemes"];
    if (!Array.isArray(lexemes) || !lexemes.every((l): l is string => typeof l === "string")) throw new Error('"lexemes" must be an array of lexeme ids');
    const tries = a["tries"];
    if (tries !== undefined && typeof tries !== "number") throw new Error('"tries" must be a number');
    return putsAt(languageOf(a), phraseWords(a), a["n"], lexemes, options(a), tries);
  },
  /** Every other way the phrase may be said by its hosts' `drop` and `unmarked` (and a lexeme of the same grammar and meaning; with `open: true`, each value of one a word leaves open that its host marks: a composed sentence's; with `said`, the prompt it was asked by, each demonstrative of another distance that fits it), each as the merge makes it (`words` with their relations). */
  "phrase-variants": (a) => {
    if (a["open"] !== undefined && typeof a["open"] !== "boolean") throw new Error('"open" must be true or false');
    const said = a["said"];
    if (said !== undefined && !isSaid(said)) throw new Error('"said" must be {lang, text}');
    return phraseVariants(languageOf(a), phraseWords(a), { ...options(a), ...(a["open"] === true && { open: true }), ...(said !== undefined && { said }) });
  },
  /** The lexicon as the language reads it (ADR 0170): every lexeme in its order, a composite's derived fields filled in where its entry stores none, and each composite with what its parts give and the checks' findings. */
  composites: (a) => {
    const lang = languageOf(a);
    return { lexemes: [...lang.lexemes.values()], composites: [...lang.composites.values()] };
  },
  /** Every complete word the rules make of a lexeme, the lexeme by itself first, each with the lexemes it is made of; `truncated`: there are more than the `budget` looks for. */
  words: (a) => {
    const budget = a["budget"];
    if (budget !== undefined && typeof budget !== "number") throw new Error('"budget" must be a number');
    return grammarOf(a).words(lexemeArg(a), budget);
  },
  /** The language's atoms as its rules state them (ADR 0172): allomorphs by lexeme, and realisation and rewrite branches. */
  atoms: (a) => atomInventory(languageOf(a)),
  /** A lexeme in each of `cells` (`strict: true`: as the bundle's paradigms list them, a cell no exponent names is no-rule; `unsaid: true`: each made only of lexemes said in no speech level in common, ADR 0175). */
  paradigm: (a) => {
    const cells = a["cells"];
    if (!Array.isArray(cells)) throw new Error('"cells" must be an array of cells');
    return paradigm(languageOf(a), lexemeArg(a), cells.map((c: unknown) => feats(c, "cells")), options(a));
  },
};
