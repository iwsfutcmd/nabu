/**
 * A language's grammar opened: everything one built file (`grammar/<id>.json`) says, ready to ask. Nothing is global
 * and nothing is cached outside the object `openGrammar` returns, so several versions of a grammar, or of the engine,
 * live beside each other in one program.
 */
import { compileLanguage, paradigmMerges, realise, realiseToken, type CompiledLanguage, type Realisation, type RealiseError, type RealiseOptions, type WrittenLexeme } from "./lexicon/realise.ts";
import { segmentSpelling } from "./lexicon/segment.ts";
import { compileSpeller, spell, type Spelled, type Speller } from "./lexicon/spell.ts";
import { compileReadingProjection, type ReadingProjection } from "./project/reading.ts";
import { compileProjection, type SpellingProjection } from "./project/sound.ts";
import type { GlossLabels, LanguageDeclaration, Lexeme, Lexicon, Notation, Orthography, ReadingScheme, UdFeatures } from "./generated/schema.ts";
import { err, ok, type Result } from "./result.ts";
import { caseFold } from "./text/case.ts";

/** The shape of a built grammar file. The number grows when a file of the old shape no longer reads as the new one. */
export const FORMAT = 1;

export interface GrammarFile {
  readonly format: typeof FORMAT;
  readonly id: string;
  readonly version?: string;
  /** Absent for a language of which only spellings are described. */
  readonly language?: LanguageDeclaration;
  readonly lexicon?: Lexicon;
  readonly orthographies: Readonly<Record<string, Orthography>>;
  readonly schemes: Readonly<Record<string, ReadingScheme>>;
  readonly glossLabels: GlossLabels;
}

/** One piece of a written word: the lexeme it says and its letters ("" for one that writes none). */
export interface WrittenPiece {
  readonly lexeme: string;
  readonly text: string;
  readonly clitic?: true;
}

/** A complete word: the lexemes it is made of, base included, in the order they are written, and what they make. */
export interface CompleteWord {
  readonly lexemes: readonly WrittenLexeme[];
  readonly feats: UdFeatures;
  readonly realisation: Realisation;
}

export interface Grammar {
  readonly id: string;
  readonly file: GrammarFile;
  /** The compiled language the functions of `lexicon/` take; absent where the file has none. */
  readonly language: CompiledLanguage | undefined;
  readonly realise: (lexeme: string, cell?: UdFeatures, options?: RealiseOptions) => Result<Realisation, RealiseError>;
  /** A word from its lexemes; one of several marks its `base`. */
  readonly word: (lexemes: readonly WrittenLexeme[], options?: RealiseOptions) => Result<Realisation, RealiseError>;
  /** Every complete word the rules make of a lexeme, the lexeme by itself first. `truncated`: there are more than were looked for. */
  readonly words: (lexeme: string, budget?: number) => { readonly words: readonly CompleteWord[]; readonly truncated: boolean };
  /** A form spelled in an orthography, or in one of its layers (a marked text). */
  readonly spell: (orthography: string, form: string, layer?: string) => Spelled;
  readonly speller: (orthography: string, layer?: string) => Speller;
  /** What an orthography's spellings say; throws where it states no sound of its own. */
  readonly sound: (orthography: string) => SpellingProjection;
  readonly scheme: (id: string) => ReadingProjection;
  /** A written word parted into what each of its lexemes writes; undefined where the pieces cannot be told apart. */
  readonly pieces: (lexemes: readonly WrittenLexeme[], surface: string, orthography: string, options?: RealiseOptions & { readonly layer?: string }) => readonly WrittenPiece[] | undefined;
}

/** A program's own words, added to a grammar as it is opened: they are inflected by the same rules. */
export interface Overlay {
  readonly lexemes: readonly Lexeme[];
}

const lazily = <K extends string, V>(make: (key: K) => V): ((key: K) => V) => {
  const made = new Map<K, V>();
  return (key) => {
    const had = made.get(key);
    if (had !== undefined) return had;
    const value = make(key);
    made.set(key, value);
    return value;
  };
};

const given = <T>(result: Result<T, readonly string[]>, what: string): T => {
  if (!result.ok) throw new Error(`${what}: ${result.error.join("; ")}`);
  return result.value;
};

/** An orthography's `spell` (or a layer's) compiled with a notation. */
export const spellerOf = (orthography: Orthography, notation: Notation | undefined, layer?: string): Speller => {
  if (notation === undefined) throw new Error(`${orthography.lang.split("-")[0]} declares no notation`);
  return given(compileSpeller(orthography, notation, layer), "spell");
};

/** A scheme that spells a reading from a form (`spell`) as the orthography `spellerOf` takes. */
export const schemeAsOrthography = (scheme: ReadingScheme): Orthography => {
  if (scheme.spell === undefined) throw new Error(`the scheme ${scheme.id} states no spell`);
  return { id: `scheme:${scheme.id}`, lang: scheme.lang ?? scheme.language, spell: scheme.spell } as Orthography;
};

export const soundOf = (orthography: Orthography): SpellingProjection => {
  const casing = orthography.case;
  const locale = casing === undefined || casing === "none" ? undefined : casing.locale;
  const made = given(compileProjection(orthography, locale === undefined ? (t) => t : (t) => caseFold(t, locale), locale), orthography.id);
  if (made === undefined) throw new Error(`${orthography.id} states no sound`);
  if (made.from !== "spelling") throw new Error(`${orthography.id} reads its sound from the scheme ${made.scheme}`);
  return made;
};

/** Compared by letters alone: marks and joiners are the writer's, or a marked layer's. */
const bare = (text: string): string => caseFold(text.normalize("NFD").replace(/[\p{M}\p{Cf}]/gu, ""), "und");

/** `Grammar.pieces` for a language and a speller of any source. */
export const piecesOf = (language: CompiledLanguage, speller: Speller, lexemes: readonly WrittenLexeme[], surface: string, options: RealiseOptions = {}): readonly WrittenPiece[] | undefined => {
  const parted = (made: Result<Realisation, RealiseError>): readonly WrittenPiece[] | undefined => {
    if (!made.ok || made.value.morphs === undefined) return undefined;
    const texts = segmentSpelling(speller, made.value.form, surface);
    if (texts === undefined) return undefined;
    let at = 0;
    return made.value.morphs.map((m) => ({ lexeme: m.lexeme, text: m.written ? (texts[at++] as string) : "", ...(m.clitic === true && { clitic: true as const }) }));
  };
  const whole = realiseToken(language, lexemes, options);
  if (!whole.ok || whole.value.morphs !== undefined || options.word !== undefined) return parted(whole);
  // A phrase realised whole is several words: the one that spells as what is written is parted.
  for (let word = 0; word < whole.value.form.split(" ").length; word++) {
    const one = realiseToken(language, lexemes, { ...options, word });
    if (!one.ok) continue;
    const spelled = spell(speller, one.value.form);
    if ([spelled.spelling, ...spelled.alternatives.map((a) => a.spelling)].some((s) => bare(s) === bare(surface))) return parted(one);
  }
  return undefined;
};

export const openGrammar = (file: GrammarFile, overlay?: Overlay): Result<Grammar, readonly string[]> => {
  if (file.format !== FORMAT) return err([`${file.id}: a grammar of format ${String(file.format)}, and this engine reads format ${FORMAT}`]);
  let language: CompiledLanguage | undefined;
  if (file.language !== undefined && file.lexicon !== undefined) {
    const own = new Set<string>(file.lexicon.lexemes.map((l) => l.id));
    const twice = (overlay?.lexemes ?? []).filter((l) => own.has(l.id)).map((l) => `${l.id} is in the grammar already`);
    if (twice.length > 0) return err(twice);
    const compiled = compileLanguage(file.language, overlay === undefined ? file.lexicon : { ...file.lexicon, lexemes: [...file.lexicon.lexemes, ...overlay.lexemes] });
    if (!compiled.ok) return compiled;
    language = compiled.value;
  } else if (overlay !== undefined) return err([`${file.id} has no lexicon to add words to`]);

  const grammar = (): CompiledLanguage => {
    if (language === undefined) throw new Error(`${file.id} describes only its orthographies`);
    return language;
  };
  const orthography = (id: string): Orthography => {
    const found = file.orthographies[id];
    if (found === undefined) throw new Error(`${file.id} has no orthography ${id}`);
    return found;
  };
  const spellers = lazily((key: string) => {
    const [id = "", layer] = key.split("\u0000");
    return spellerOf(orthography(id), file.language?.notation, layer);
  });
  const speller = (id: string, layer?: string): Speller => spellers(layer === undefined ? id : `${id}\u0000${layer}`);

  const words = (lexeme: string, budget?: number): ReturnType<Grammar["words"]> => {
    const lang = grammar();
    const id = lexeme.startsWith("lexeme:") ? lexeme : `lexeme:${lexeme}`;
    const entry = lang.lexemes.get(id);
    if (entry === undefined) throw new Error(`no lexeme ${id}`);
    const dimensions = entry.pos === undefined ? [] : ((lang.declared.dimensions as Readonly<Record<string, readonly string[]>>)[entry.pos] ?? []);
    const { merges, truncated } = paradigmMerges(lang, id, dimensions, budget);
    const out: CompleteWord[] = [];
    const add = (lexemes: readonly WrittenLexeme[], cell: UdFeatures): void => {
      const made = realiseToken(lang, lexemes, { strict: true, spellings: false });
      if (made.ok && made.value.missing === undefined) out.push({ lexemes, feats: made.value.feats ?? cell, realisation: made.value });
    };
    add([{ lexeme: id }], entry.feats ?? {});
    // A phrase, or a word no rule speaks of, is its own form; a bound one that makes no word by itself is none.
    if (out.length === 0 && merges.length === 0 && entry.on === undefined) {
      const made = realiseToken(lang, [{ lexeme: id }], { spellings: false });
      if (made.ok && made.value.missing === undefined) out.push({ lexemes: [{ lexeme: id }], feats: made.value.feats ?? entry.feats ?? {}, realisation: made.value });
      // A phrase of free words (jv kula nuwun) is made word by word; one with a word its phrase leaves incomplete is not.
      const parts = lang.composites.get(id)?.words;
      if (!made.ok && parts !== undefined) {
        const each = parts.map((_, word) => realiseToken(lang, [{ lexeme: id }], { spellings: false, word }));
        const whole = each.flatMap((w) => (w.ok && w.value.missing === undefined ? [w.value] : []));
        if (whole.length === parts.length) out.push({ lexemes: [{ lexeme: id }], feats: entry.feats ?? {}, realisation: { form: whole.map((w) => w.form).join(" "), status: "given", steps: whole.flatMap((w) => w.steps) } });
      }
    }
    for (const m of merges) add([...m.before.map((l) => ({ lexeme: l })), { lexeme: id, base: true }, ...m.after.map((l) => ({ lexeme: l }))], m.cell);
    return { words: out, truncated };
  };

  return ok({
    id: file.id,
    file,
    language,
    realise: (lexeme, cell = {}, options) => realise(grammar(), lexeme, cell, options),
    word: (lexemes, options) => realiseToken(grammar(), lexemes, options),
    words,
    speller,
    spell: (id, form, layer) => spell(speller(id, layer), form),
    sound: lazily((id: string) => soundOf(orthography(id))),
    scheme: lazily((id: string) => {
      const found = file.schemes[id];
      if (found === undefined) throw new Error(`${file.id} has no scheme ${id}`);
      return compileReadingProjection(found);
    }),
    pieces: (lexemes, surface, id, { layer, ...options } = {}) => piecesOf(grammar(), speller(id, layer), lexemes, surface, options),
  });
};
