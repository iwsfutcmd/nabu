/**
 * core-cli protocol: one JSON request per line on stdin, one JSON response per
 * line on stdout, in order. The Python compiler keeps one process alive and
 * calls the same normalization and matching code that grades learners
 * (gameplan §5.1). The conformance harnesses in both languages drive it.
 *
 * Request: { id, op, ...args }. Response: { id, ok: true, result } or { id, ok: false, error }.
 */
import { caseFold, joinProfile, checkTaggedText, glossLabel, segmentSpelling, type Realisation, type RealiseError, type Result, compileProfile, compileSpeller, spell, spelledAs, spellingKey, type Speller, readingProjection, readingScheme, type ReadingProjection, type SpellingProjection, compileAcceptSet, compileGlossary, glossText, glossTokens, glossUnits, gradeReading, gradeVowels, graphemes, grade, lexiconKey, parseExemplarSet, readingSyllables, type CompiledAcceptSet, type CompiledGlossary, type CompiledProfile, type GlossEntry, type LexemeForm, type WordForm } from "@nabu/core";
import { TONE_SYSTEMS } from "@nabu/core/speech";
// The modules themselves, not the package's index: the index brings the UI catalogs into core-cli's import
// graph, which the bundle stamp digests (packages/core-cli/scripts/inputs.ts), so a UI string edit rebuilt
// every course.
import { scriptOf } from "@nabu/i18n/locale";
import { directionOf } from "@nabu/i18n/script";
import { formKey, homophoneScheme, homophoneTable, otherSpellings, paradigmWords, parseFormKey } from "@nabu/core/lesson";
import type { BundleLexicon, GlossLabels, Notation, OrthographyProfile, TaggedText, Token } from "@nabu/schema";
import { loadGlossLabels, loadLanguage, loadProfileData, loadProfiles } from "./load.ts";
import { REALISE_OPS } from "./realise.ts";
import { REWRITE_OPS } from "./rewrite.ts";
import { sentenceOps } from "./sentence.ts";
import { writeOps } from "./write.ts";

type Id = number | string | null;
export type Response = { readonly id: Id; readonly ok: true; readonly result: unknown } | { readonly id: Id; readonly ok: false; readonly error: string };

type Args = Readonly<Record<string, unknown>>;

let profiles: ReadonlyMap<string, CompiledProfile> | undefined;
let labels: GlossLabels | undefined;
const glossLabels = (): GlossLabels => (labels ??= loadGlossLabels());
const profile = (args: Args): CompiledProfile => {
  profiles ??= loadProfiles();
  const id = args["profile"];
  const orthography = args["orthography"];
  const p = profiles.get(String(id ?? orthography));
  if (p === undefined) throw new Error(id === undefined && typeof orthography === "string" ? `no open grammar has the orthography ${orthography}` : `unknown profile "${String(id)}"`);
  return p;
};

/**
 * A profile with another sound statement (`statement`: its `sound`, `stress` and `correspondences`
 * in place of the profile's), so a vector can exercise a correspondence no profile states yet: a
 * free one (an accepted variant), a sound read off a scheme's pinned readings.
 */
const restated = new Map<string, CompiledProfile>();
const profileFor = (args: Args): CompiledProfile => {
  const p = profile(args);
  const statement = args["statement"];
  if (statement === undefined) return p;
  if (typeof statement !== "object" || statement === null || Array.isArray(statement)) throw new Error('"statement" must be an object of sound, stress and correspondences');
  const key = `${p.id}\u0000${JSON.stringify(statement)}`;
  let compiled = restated.get(key);
  if (compiled === undefined) {
    const { sound: _sound, stress: _stress, correspondences: _correspondences, ...rest } = p.source;
    const made = compileProfile({ ...rest, ...(statement as Partial<OrthographyProfile>) }, loadProfileData());
    if (!made.ok) throw new Error(`statement: ${JSON.stringify(made.error)}`);
    compiled = made.value;
    restated.set(key, compiled);
  }
  return compiled;
};

const acceptCache = new Map<string, CompiledAcceptSet>();
const acceptSet = (args: Args): CompiledAcceptSet => {
  const p = profileFor(args);
  const source = String(args["accept"]);
  const key = `${p.id}\u0000${JSON.stringify(args["statement"] ?? null)}\u0000${source}`;
  let set = acceptCache.get(key);
  if (set === undefined) {
    const compiled = compileAcceptSet(source, p);
    if (!compiled.ok) throw new Error(`accept set: ${compiled.error.map((e) => `${e.code} (line ${e.line}): ${e.message}`).join("; ")}`);
    set = compiled.value;
    acceptCache.set(key, set);
  }
  return set;
};

const glossaryCache = new Map<string, CompiledGlossary>();
const glossary = (args: Args): CompiledGlossary => {
  const p = profile(args);
  const entries = args["entries"];
  if (!Array.isArray(entries)) throw new Error('"entries" must be an array of {id, text}');
  const key = `${p.id}\u0000${JSON.stringify(entries)}`;
  let compiled = glossaryCache.get(key);
  if (compiled === undefined) {
    compiled = compileGlossary(p, entries as GlossEntry[]);
    glossaryCache.set(key, compiled);
  }
  return compiled;
};

/** A form as a request gives it: `{ pos?, feats }` (a word's part of speech and feature values there). */
const wordForm = (given: unknown): WordForm => {
  const form = typeof given === "object" && given !== null ? (given as Record<string, unknown>) : {};
  const feats = typeof form["feats"] === "object" && form["feats"] !== null ? (form["feats"] as Record<string, unknown>) : {};
  return {
    ...(typeof form["pos"] === "string" && { pos: form["pos"] }),
    feats: Object.fromEntries(Object.entries(feats).map(([name, value]) => [name, String(value)])),
  };
};

/** A profile's writing side (ADR 0148): only where its sound is read off its spelling. */
/** A word's forms (`forms`: each a part of speech and feature values), where given. */
const wordForms = (args: Args, key = "forms"): readonly WordForm[] | undefined => {
  const forms = args[key];
  if (forms === undefined) return undefined;
  if (!Array.isArray(forms)) throw new Error(`"${key}" must be an array of forms`);
  return forms as WordForm[];
};

const spellingProjection = (args: Args): SpellingProjection => {
  const p = profile(args);
  const projection = p.projection;
  if (projection === undefined) throw new Error(`${p.id} states no sound`);
  if (projection.from !== "spelling") throw new Error(`${p.id} reads its sound from the scheme ${projection.scheme}`);
  return projection;
};

/** A scheme's statement (ADR 0148). */
const schemeProjection = (args: Args): ReadingProjection => {
  const id = String(args["scheme"]);
  const projection = readingProjection(id);
  if (projection === undefined) throw new Error(`unknown scheme "${id}"`);
  return projection;
};

/**
 * A profile's `spell` statement (docs/rules-design.md, section 4), compiled with its language's
 * notation (packages/katantra/languages/<language>/language.yaml): `profile` an id, or a profile object of the vector's
 * own (`orthography`, as Katantra's vectors name it, is the same); `notation` the vector's own in place of the language's; `layer` an annotation's statement.
 * With `scheme` (an id) in place of `profile`: a reading scheme's own `spell` (attic: the spelling
 * with its vowel lengths), its readings compared exactly.
 */
const spellers = new Map<string, { readonly speller: Speller; readonly key: (text: string) => string }>();
/** A reading scheme's `spell` statement as a profile's, for compileSpeller (it reads `id`, `lang` and `spell`). */
const schemeSource = (id: string): OrthographyProfile => {
  const scheme = readingScheme(id);
  if (scheme === undefined) throw new Error(`unknown scheme "${id}"`);
  if (scheme.spell === undefined) throw new Error(`the scheme ${id} states no spell`);
  return { id: `scheme:${id}`, lang: scheme.lang ?? scheme.language, spell: scheme.spell } as unknown as OrthographyProfile;
};
/** An orthography of a vector's own as a profile: the half that is Katantra's, with nothing of Nabu's (ADR 0193). */
const ownOrthography = (given: unknown): unknown => {
  if (typeof given !== "object" || given === null) return given;
  const joined = joinProfile(given as Parameters<typeof joinProfile>[0], { id: (given as { id: string }).id });
  if (!joined.ok) throw new Error(joined.error);
  return joined.value;
};
const spellerFor = (args: Args): { readonly speller: Speller; readonly key: (text: string) => string } => {
  const scheme = optionalText(args, "scheme");
  const given = scheme === undefined ? (args["profile"] ?? ownOrthography(args["orthography"])) : schemeSource(scheme);
  const layer = optionalText(args, "layer");
  const cacheKey = JSON.stringify([scheme ?? given, args["notation"] ?? null, layer ?? null]);
  let found = spellers.get(cacheKey);
  if (found === undefined) {
    const compiled = typeof given === "object" && given !== null ? undefined : profile(args);
    const source = compiled?.source ?? (given as OrthographyProfile);
    const language = source.lang.split("-")[0] as string;
    const notation = (args["notation"] as Notation | undefined) ?? loadLanguage(language)?.notation;
    if (notation === undefined) throw new Error(`${language} declares no notation`);
    const made = compileSpeller(source, notation, layer);
    if (!made.ok) throw new Error(`spell: ${made.error.join("; ")}`);
    const keyed = compiled ?? profiles?.get(source.id);
    found = { speller: made.value, key: keyed === undefined ? (t: string) => t.normalize("NFC") : spellingKey(keyed, layer) };
    spellers.set(cacheKey, found);
  }
  return found;
};

/** An optional string argument. */
const optionalText = (args: Args, key: string): string | undefined => {
  const value = args[key];
  if (value === undefined || value === null) return undefined;
  if (typeof value !== "string") throw new Error(`"${key}" must be a string`);
  return value;
};

const text = (args: Args, key = "text"): string => {
  const value = args[key];
  if (typeof value !== "string") throw new Error(`"${key}" must be a string`);
  return value;
};

const OPS: Readonly<Record<string, (args: Args) => unknown>> = {
  ping: () => "pong",
  /**
   * A bound lexeme's gloss label (ADR 0164; core `glossLabel`): from its values (`realises`) or its own features
   * (`feats`) and its own `label`, by packages/katantra/languages/gloss-labels.yaml and the language's `glossLabels` (`lang`). Null where
   * it is glossed by its meaning; an error names a value no row labels.
   */
  "gloss-label": (a) => {
    const lang = text(a, "lang");
    const overrides = loadLanguage(lang)?.glossLabels ?? {};
    const made = glossLabel(glossLabels(), { realises: a["realises"] as Readonly<Record<string, string>> | undefined, feats: a["feats"] as Readonly<Record<string, string>> | undefined, label: optionalText(a, "label") }, overrides);
    if (!made.ok) throw new Error(`no gloss label for ${made.error.value} (packages/katantra/languages/gloss-labels.yaml, or ${lang}'s glossLabels)`);
    return made.value ?? null;
  },
  /**
   * A token of several lexemes as the pieces its lexemes write in `surface` (ADR 0164: the gloss line): realised as
   * `realise-token` realises it, its form parted as the orthography (`profile`, `notation`, `layer`) spells it
   * (core `segmentSpelling`). Each lexeme left to right with its letters, "" for one that writes none; null where
   * the pieces do not part what is written.
   */
  "token-morphs": (a) => {
    const realiseToken = REALISE_OPS["realise-token"] as (args: Args) => unknown;
    const speller = spellerFor(a).speller;
    const surface = text(a, "surface");
    const parted = (realised: Result<Realisation, RealiseError>) => {
      if (!realised.ok || realised.value.morphs === undefined) return null;
      const texts = segmentSpelling(speller, realised.value.form, surface);
      if (texts === undefined) return null;
      let at = 0;
      return realised.value.morphs.map((m) => ({ lexeme: m.lexeme, text: m.written ? (texts[at++] as string) : "", ...(m.clitic === true && { clitic: true }) }));
    };
    const whole = realiseToken(a) as Result<Realisation, RealiseError>;
    if (!whole.ok || whole.value.morphs !== undefined || typeof a["word"] === "number") return parted(whole);
    // A phrase realised whole (ADR 0170: words apart, no morphs): the token is the word of it that spells as the
    // course writes it, its pieces that word's (कर-ते-स of काम करतेस, कर glossed by the phrase).
    const words = whole.value.form.split(" ").length;
    // Compared by letters, as segmentSpelling does: marks and joiners are the writer's or the vocalization's.
    const bare = (x: string): string => caseFold(x.normalize("NFD").replace(/[\p{M}\p{Cf}]/gu, ""), "und");
    const written = bare(surface);
    for (let k = 0; k < words; k++) {
      const one = realiseToken({ ...a, word: k }) as Result<Realisation, RealiseError>;
      if (!one.ok) continue;
      const spelled = spell(speller, one.value.form);
      if (![spelled.spelling, ...spelled.alternatives.map((x) => x.spelling)].some((x) => bare(x) === written)) continue;
      return parted(one);
    }
    return null;
  },
  /** The two halves of an orthography profile as one (ADR 0193). */
  "join-profile": (a) => {
    const joined = joinProfile(a["orthography"] as Parameters<typeof joinProfile>[0], a["own"] as Parameters<typeof joinProfile>[1]);
    if (!joined.ok) throw new Error(joined.error);
    return joined.value;
  },
  graphemes: (a) => graphemes(text(a), typeof a["locale"] === "string" ? a["locale"] : undefined),
  normalize: (a) => profile(a).normalize(text(a)),
  units: (a) => {
    const p = profile(a);
    return p.units(p.normalize(text(a)));
  },
  fold: (a) => profile(a).fold(text(a)),
  /** Runtime units, case-folded, ignorable marks stripped: what tap-to-gloss and hint lookup match on. */
  "fold-units": (a) => glossUnits(profile(a), text(a)),
  "case-fold": (a) => caseFold(text(a), text(a, "locale")),
  /**
   * Tap-for-gloss segmentation: longest match against `entries`, exact and folded passes side
   * by side. Over `tokens` (a compiled sentence or story line) when given, else over `text`.
   */
  gloss: (a) => {
    const g = glossary(a);
    const p = profile(a);
    return Array.isArray(a["tokens"]) ? glossTokens(g, p, a["tokens"] as Parameters<typeof glossTokens>[2]) : glossText(g, p, text(a));
  },
  letters: (a) => {
    const p = profile(a);
    return p.letters(p.fold(p.normalize(text(a))));
  },
  accept: (a) => {
    const set = acceptSet(a);
    return {
      paths: set.paths,
      alternatives: set.lattice.alternatives.filter((x) => x.flags.length === 0).map((x) => x.normalized),
      canonical: set.lattice.alternatives.find((x) => x.canonical)?.normalized,
      /** The canonical answer as written (unnormalized): what a translation displays. */
      canonicalSource: set.lattice.alternatives.find((x) => x.canonical)?.source,
      warnings: set.warnings.map((w) => w.code),
    };
  },
  grade: (a) => {
    const set = acceptSet(a);
    const keyed = (name: string): ReadonlySet<string> | undefined =>
      Array.isArray(a[name]) ? new Set((a[name] as unknown[]).map((w) => lexiconKey(set.profile, String(w)))) : undefined;
    let lexicon = keyed("lexicon");
    const inflected = keyed("inflected");
    // Each word with the forms the course's tokens write it in: { word: [{ pos?, feats }] } (ADR 0084).
    const given = a["forms"];
    let forms: ReadonlyMap<string, readonly WordForm[]> | undefined =
      typeof given === "object" && given !== null && !Array.isArray(given)
        ? new Map(Object.entries(given).map(([w, fs]) => [lexiconKey(set.profile, w), Array.isArray(fs) ? fs.map(wordForm) : []]))
        : undefined;
    // Whose form each word is: { word: [form key, …] }, each form key's lexemes its own (ADR 0148); a form key may
    // come with the lexemes merged into it, as a token lists them: { form, merged: [lexeme, …] } (ADR 0159).
    const written = a["lexemes"];
    const lexemeForms = (entry: unknown): LexemeForm[] => {
      const given = typeof entry === "object" && entry !== null ? (entry as { form?: unknown; merged?: unknown }) : undefined;
      const form = given === undefined ? String(entry) : String(given.form);
      const merged = Array.isArray(given?.merged) ? given.merged.map(String) : undefined;
      return parseFormKey(form).map(({ lexeme }) => ({ lexeme, form, ...(merged !== undefined && { merged }) }));
    };
    let lexemes: ReadonlyMap<string, readonly LexemeForm[]> | undefined =
      typeof written === "object" && written !== null && !Array.isArray(written)
        ? new Map(Object.entries(written).map(([w, keys]): [string, LexemeForm[]] => [lexiconKey(set.profile, w), (Array.isArray(keys) ? keys : []).flatMap(lexemeForms)]))
        : undefined;
    // A lexicon's paradigms (docs/rules-design.md, stage 4: { cells, lexemes: [{ id, pos, feats?, paradigm, regularised? }] },
    // as a bundle ships them): each form known in the profile's orthography as a token in its cell
    // would be, through the function grading on the device uses (`paradigmWords`).
    const paradigm = a["paradigm"];
    if (typeof paradigm === "object" && paradigm !== null && !Array.isArray(paradigm)) {
      const words = new Set(lexicon ?? []);
      const stood = new Map([...(forms ?? new Map<string, readonly WordForm[]>())].map(([k, fs]) => [k, [...fs]]));
      const known = new Map([...(lexemes ?? new Map<string, readonly LexemeForm[]>())].map(([k, fs]) => [k, [...fs]]));
      for (const p of paradigmWords(paradigm as Pick<BundleLexicon, "cells" | "lexemes">, set.profile.id, (t) => set.profile.units(set.profile.normalize(t)).map((u) => lexiconKey(set.profile, u)))) {
        known.set(p.key, [...(known.get(p.key) ?? []), p.written]);
        // A regularised form (ADR 0145) is no word of the language: known only as whose form it would be, as on the device.
        if (p.regularised === true) continue;
        words.add(p.key);
        stood.set(p.key, [...(stood.get(p.key) ?? []), p.form]);
      }
      lexicon = words;
      forms = stood;
      lexemes = known;
    }
    // What each word would be with a rule left out, as a bundle ships it: { word: { form: rule } } (ADR 0198).
    const left = a["skipped"];
    const skipped =
      typeof left === "object" && left !== null && !Array.isArray(left)
        ? new Map(Object.entries(left).map(([w, rs]) => [lexiconKey(set.profile, w), new Map(Object.entries(rs as Record<string, string>).map(([r, rule]) => [lexiconKey(set.profile, r), rule]))]))
        : undefined;
    // The readings tokens pin on each word, for a sound read off a scheme: { word: [reading, …] }.
    const pinned = a["readings"];
    const readings =
      typeof pinned === "object" && pinned !== null && !Array.isArray(pinned)
        ? new Map(Object.entries(pinned).map(([w, rs]) => [lexiconKey(set.profile, w), Array.isArray(rs) ? rs.map(String) : []]))
        : undefined;
    // The concept each lexeme stands for: { lexeme: concept } (ADR 0145, the scope label of ADR 0175).
    const linked = a["concepts"];
    const concepts =
      typeof linked === "object" && linked !== null && !Array.isArray(linked) ? new Map(Object.entries(linked).map(([l, c]) => [l, String(c)])) : undefined;
    return grade(set, text(a, "answer"), {
      ...(lexicon && { lexicon }),
      ...(inflected && { inflected }),
      ...(forms && { forms }),
      ...(lexemes && { lexemes }),
      ...(skipped && { skipped }),
      ...(readings && { readings }),
      ...(concepts && { concepts }),
    });
  },
  /** A word's vowel marks as the learner wrote them, against its vocalized form (ADR 0054). */
  "grade-vowels": (a) => gradeVowels(profile(a).marks, text(a, "expected"), text(a, "answer")),
  /** A word's romanized reading as typed, against the pinned one (ADR 0054). */
  "grade-reading": (a) => gradeReading(text(a, "scheme"), text(a, "expected"), text(a, "answer")),
  /** A reading as typed, in syllables as its scheme's data shapes them (ADR 0109); null where it is not syllables. */
  "reading-syllables": (a) => readingSyllables(text(a, "scheme"), text(a)) ?? null,
  /** A syllable's tone, from its scheme's tone marks (ADR 0109); null where it has none. */
  "reading-tone": (a) => {
    const system = TONE_SYSTEMS[text(a, "scheme")];
    if (system === undefined) throw new Error(`no tones in ${text(a, "scheme")}`);
    return system.toneOf(text(a, "syllable")) ?? null;
  },
  direction: (a) => ({ script: scriptOf(text(a, "tag")), dir: directionOf(text(a, "tag")) }),
  "check-tagged-text": (a) => checkTaggedText(a["text"] as TaggedText, typeof a["wordMark"] === "string" ? { wordMark: a["wordMark"] } : {}).map((i) => i.code),
  /** A token's form key (ADR 0146): the lexemes it writes, each in the form it has there; null for a token that names none. */
  "form-key": (a) => ({ key: formKey(a["token"] as Token) ?? null }),
  "parse-form-key": (a) => parseFormKey(text(a, "key")),
  "unicode-set": (a) => parseExemplarSet(text(a, "set")),
  /** What a word's spelling says, site by site, with its syllables and stress where the profile states them (ADR 0148). */
  "sound-read": (a) => spellingProjection(a).read(text(a)),
  /** Two spellings compared by what they say, and where they differ; `forms`, the expected word's (a correspondence's `freeIn`). */
  "sound-compare": (a) => spellingProjection(a).compare(text(a, "expected"), text(a, "typed"), wordForms(a)),
  /** A word's other spellings of its sound, one place traded for another fixed way of writing it; `forms`, the word's. */
  "sound-spellings": (a) => spellingProjection(a).spellings(text(a), wordForms(a)),
  /**
   * Each word's other spellings a spelling card may offer (ADR 0142, 0148: `otherSpellings`), as the
   * card finds them: `words` are tokens (surface, variants, ruby), `forms` (optional) each word's forms; `tokens` the course's tokens in the
   * orthography, whose ruby gives the homophone characters where the profile knows them.
   */
  "spelling-others": (a) => {
    const p = profile(a);
    const words = a["words"];
    if (!Array.isArray(words)) throw new Error('"words" must be an array of tokens');
    const scheme = homophoneScheme(p);
    const tokens = a["tokens"];
    if (scheme !== undefined && !Array.isArray(tokens)) throw new Error(`"tokens" must be the course's tokens: ${p.id} knows homophones`);
    const homophones = scheme === undefined ? undefined : homophoneTable(tokens as Token[], scheme);
    // `forms`, where given: each word's forms, in order (a correspondence's `freeIn`: names).
    const forms = a["forms"];
    if (forms !== undefined && (!Array.isArray(forms) || forms.length !== words.length)) throw new Error('"forms" must give each word its forms');
    return (words as Token[]).map((w, i) => otherSpellings(p, w, homophones, (forms as (readonly WordForm[])[] | undefined)?.[i]));
  },
  /**
   * A lexical form spelled by an orthography's `spell` statement (or its layer's): the spelling and
   * the free spellings, each with its variations; with `expected`, whether that is the spelling, an
   * alternative or neither, compared as the profile keys a word (a layer exactly); with `rivals`,
   * what it would be with each rule that says where it applies left out: `expected`, where that is an
   * alternative.
   */
  spell: (a) => {
    const { speller, key } = spellerFor(a);
    const form = text(a, "form");
    const expected = optionalText(a, "expected");
    const asked = a["rivals"];
    const first = spell(speller, form, typeof asked === "string" ? { rivals: asked } : { rivals: asked === true });
    const want = asked !== true || expected === undefined || key(first.spelling) === key(expected) ? undefined : first.alternatives.find((x) => key(x.spelling) === key(expected));
    const spelled = want === undefined ? first : spell(speller, form, { rivals: want.spelling });
    return expected === undefined ? spelled : { ...spelled, expected: spelledAs(spelled, expected, key, a["part"] === true) ?? null };
  },
  /** Whether the scheme's statement relates a reading to a spelling: the sites of one path, or null. */
  "reading-spells": (a) => schemeProjection(a).spells(text(a, "reading"), text(a, "spelling")) ?? null,
  /** The places of a reading the script leaves open, each with the reading changed there in every way. */
  "reading-variants": (a) => schemeProjection(a).variants(text(a, "reading"), optionalText(a, "spelling")),
  /** A reading as minimal ruby: only its open pieces (ADR 0141). */
  "reading-open": (a) => schemeProjection(a).open(text(a, "reading"), optionalText(a, "spelling")),
  /** Realisation (docs/rules-design.md): realise, realise-token, paradigm. */
  ...REALISE_OPS,
  ...REWRITE_OPS,
  ...writeOps((a, form) => spell(spellerFor(a).speller, form)),
  ...sentenceOps((a) => spellerFor(a).speller),
};

/**
 * Many requests in one line (`batch`: `requests`, each an op and its arguments, no id): a response for
 * each, in order, as `handleRequest` gives it. The compiler asks a whole course's questions so.
 */
const batch = (request: Args): Response => {
  const id = (request["id"] ?? null) as Id;
  const requests = request["requests"];
  if (!Array.isArray(requests)) return { id, ok: false, error: '"requests" must be an array' };
  return { id, ok: true, result: requests.map((r: unknown) => (typeof r === "object" && r !== null && (r as Args)["op"] !== "batch" ? handleRequest(r as Args) : { id: null, ok: false, error: "invalid request" })) };
};

export const handleRequest = (request: Args): Response => {
  const id = (request["id"] ?? null) as Id;
  if (request["op"] === "batch") return batch(request);
  const op = OPS[String(request["op"])];
  if (op === undefined) return { id, ok: false, error: "unknown op" };
  try {
    return { id, ok: true, result: op(request) };
  } catch (e) {
    return { id, ok: false, error: (e as Error).message };
  }
};

export const handle = (line: string): Response => {
  let request: unknown;
  try {
    request = JSON.parse(line);
  } catch {
    return { id: null, ok: false, error: "invalid JSON" };
  }
  if (typeof request !== "object" || request === null) return { id: null, ok: false, error: "invalid request" };
  return handleRequest(request as Args);
};
