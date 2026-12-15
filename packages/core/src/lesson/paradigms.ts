/**
 * A lexeme's forms as the bundle lists them (docs/rules-design.md, stage 4; the owner's answer 3:
 * the compiler lists forms, the device looks them up). The lexicon's `cells` name, per category, the
 * cells its paradigms list (a form key's feature part: Aspect=Imp;Mood=Ind;…); each lexeme's
 * `paradigm` holds, per orthography, each cell's spelling or, where the orthography has a marked
 * layer, the spelling and the marked text, or null where the rules give none.
 *
 * In a language that merges lexemes (ADR 0158, 0159) each cell also says what it is made of: the
 * lexemes merged with the base to make it (the lexicon's `merges` for the category, a lexeme's own
 * where they differ), so a typed word in that form is read back as lexemes.
 *
 * Read here and only here: what grading knows of a course's words (`paradigmWords`: the paradigms' forms,
 * and in a language of speech levels those said in none, a lexeme's `mixed`, ADR 0175), the forms a
 * word is shown with after its lemma (`principalParts`), and the Data page's table (`paradigmRows`).
 * Nothing on the device realises or spells: the forms are the compiler's, checked there.
 *
 * Pure: the lexicon and the course are passed in.
 */
import type { BundleLexeme, BundleLexicon, BundleParadigmForm, LexemeId, PartOfSpeech, TaggedText, Token, UdFeatures } from "@nabu/schema";
import type { WordForm } from "../match/compare.ts";
import type { LexemeForm } from "../match/grade.ts";
import { lexemeFormKey } from "./lexemes.ts";

/** A cell's feature values from its key (Aspect=Imp;Mood=Ind → { Aspect: "Imp", Mood: "Ind" }). */
export const cellFeats = (cell: string): UdFeatures =>
  Object.fromEntries(
    cell
      .split(";")
      .filter((pair) => pair.includes("="))
      .map((pair) => [pair.slice(0, pair.indexOf("=")), pair.slice(pair.indexOf("=") + 1)]),
  );

/** One form a paradigm lists, in one orthography. */
export interface ParadigmForm {
  readonly lexeme: LexemeId;
  readonly pos: PartOfSpeech;
  /** The cell, as the lexicon keys it. */
  readonly cell: string;
  readonly feats: UdFeatures;
  /** The spelling the orthography's `spell` writes: what grading keys. */
  readonly spelling: string;
  /** The marked text, where the orthography has a marked layer (apc's vowel marks). */
  readonly marked?: string;
  /**
   * The lexemes merged with the base to make the cell (ADR 0159), zero ones included, in the order a
   * token writes them, the base left out: empty where the language does not merge.
   */
  readonly merged: readonly LexemeId[];
  /**
   * A form the rules give with blocking off where the lexeme has a form of its own (ADR 0145: the
   * regularised form, hacido for hecho): what a learner over-regularising builds. Grading knows it; nothing shows it.
   */
  readonly regularised?: true;
}

/** The lexemes merged with a lexeme to make one of its cells (ADR 0159): its own, else its category's; none where the language does not merge. */
export const mergedIn = (lexicon: Pick<BundleLexicon, "cells" | "merges">, lexeme: BundleLexeme, cell: string): readonly LexemeId[] => {
  const own = lexeme.merges?.[cell];
  if (own !== undefined) return own;
  const pos = lexeme.pos;
  const k = pos === undefined ? -1 : (lexicon.cells?.[pos]?.indexOf(cell) ?? -1);
  return pos === undefined || k < 0 ? [] : (lexicon.merges?.[pos]?.[k] ?? []);
};

/**
 * A word's lexemes in the order it writes them (ADR 0159): those its token lists, and around its base
 * the lexemes merged into it (a token lexeme's `merged`, zero ones included), each that merges before
 * the base (`before`: its bundle lexeme's `at`) ahead of it, the rest after it.
 */
export const lexemesOfToken = (token: Pick<Token, "lexemes">, before: (lexeme: LexemeId) => boolean): readonly LexemeId[] =>
  (token.lexemes ?? []).flatMap((l) => {
    const merged = l.merged ?? [];
    return [...merged.filter(before), l.lexeme, ...merged.filter((m) => !before(m))];
  });

const formOf = (entry: BundleParadigmForm | undefined): { readonly spelling: string; readonly marked?: string } | undefined => {
  if (entry === null || entry === undefined) return undefined;
  if (typeof entry === "string") return { spelling: entry };
  const [spelling, marked] = entry;
  return spelling === undefined ? undefined : marked === undefined ? { spelling } : { spelling, marked };
};

/** A lexeme's forms in one orthography, cell by cell (those the rules give: none for a null). */
export const formsOfLexeme = (lexicon: Pick<BundleLexicon, "cells" | "merges">, lexeme: BundleLexeme, orthography: string): readonly ParadigmForm[] => {
  const row = lexeme.paradigm?.[orthography];
  const pos = lexeme.pos;
  const cells = pos === undefined ? undefined : lexicon.cells?.[pos];
  if (row === undefined || pos === undefined || cells === undefined) return [];
  return cells.flatMap((cell, k) => {
    const form = formOf(row[k]);
    return form === undefined ? [] : [{ lexeme: lexeme.id, pos, cell, feats: cellFeats(cell), ...form, merged: mergedIn(lexicon, lexeme, cell) }];
  });
};

/**
 * A lexeme's forms said in no speech level (its `mixed`, ADR 0175) in one orthography, cell by cell: each made of
 * lexemes said in no level in common, which the merge never makes (jv griyané, krama griya with ngoko -é). What a
 * learner mixing levels builds: grading knows them (`paradigmWords`); nothing shows them.
 */
export const mixedOfLexeme = (lexeme: BundleLexeme, orthography: string): readonly ParadigmForm[] => {
  const pos = lexeme.pos;
  if (pos === undefined || lexeme.mixed === undefined) return [];
  return Object.entries(lexeme.mixed).flatMap(([cell, made]) => {
    const form = formOf(made.forms[orthography]);
    return form === undefined ? [] : [{ lexeme: lexeme.id, pos, cell, feats: cellFeats(cell), ...form, merged: made.merged }];
  });
};

/**
 * A lexeme's regularised forms (its `regularised`, ADR 0145) in one orthography, cell by cell: the forms the
 * rules give with blocking off where they differ from its own (hacido, decido). What a learner who builds a
 * form by the regular rule types: grading knows them (`paradigmWords`); nothing shows them.
 */
export const regularisedOfLexeme = (lexicon: Pick<BundleLexicon, "cells" | "merges">, lexeme: BundleLexeme, orthography: string): readonly ParadigmForm[] => {
  const pos = lexeme.pos;
  const row = lexeme.regularised?.[orthography];
  // A lexicon that lists no cells for its category adds nothing, as its paradigms add nothing.
  if (pos === undefined || row === undefined || lexicon.cells?.[pos] === undefined) return [];
  return Object.entries(row).flatMap(([cell, entry]) => {
    const form = formOf(entry);
    return form === undefined ? [] : [{ lexeme: lexeme.id, pos, cell, feats: cellFeats(cell), ...form, merged: mergedIn(lexicon, lexeme, cell), regularised: true as const }];
  });
};

/** Every form the lexicon's paradigms list in an orthography: what grading adds to the words a course writes. */
export const paradigmForms = (lexicon: Pick<BundleLexicon, "cells" | "lexemes" | "merges">, orthography: string): readonly ParadigmForm[] =>
  lexicon.cells === undefined ? [] : lexicon.lexemes.flatMap((lexeme) => formsOfLexeme(lexicon, lexeme, orthography));

/**
 * The forms a word is shown with after its lemma wherever it is presented as itself (a new word, the
 * word list, a tapped word's meaning): its category's principal parts (the language's
 * `principalParts`; apc: a verb's he-present after its he-past), each the paradigm's form, in order.
 * Each a text of its own whose one token names the lexeme and the cell, so `<T>` renders it as the
 * lemma (`like`: its language, marks and direction) and what it shows is logged as that form (ADR
 * 0146). The marked text where the paradigm has one, as the lemma's own text carries its marks.
 * None where its category has none, or the rules give none of them.
 */
export const principalParts = (lexicon: Pick<BundleLexicon, "cells" | "principalParts" | "merges">, lexeme: BundleLexeme | undefined, orthography: string): readonly TaggedText[] => {
  const pos = lexeme?.pos;
  if (lexeme === undefined || pos === undefined) return [];
  const parts = lexicon.principalParts?.[pos];
  const like = lexeme.forms?.[orthography]?.[0];
  if (parts === undefined || like === undefined) return [];
  const forms = new Map(formsOfLexeme(lexicon, lexeme, orthography).map((f) => [f.cell, f]));
  return parts.flatMap((cell) => {
    const form = forms.get(cell);
    if (form === undefined) return [];
    const surface = (form.marked ?? form.spelling).normalize("NFC");
    const text: TaggedText = {
      lang: like.lang,
      orthography: like.orthography,
      tokens: [{ kind: "lexical", surface, tileGroup: 0, lexemes: [{ lexeme: lexeme.id, feats: form.feats }] }],
    };
    return [text];
  });
};

/** One row of a lexeme's paradigm table: a cell, and its form in each orthography (undefined: none). */
export interface ParadigmRow {
  readonly cell: string;
  readonly feats: UdFeatures;
  readonly forms: Readonly<Record<string, { readonly spelling: string; readonly marked?: string } | undefined>>;
  /** Where realising with blocking off gives another form (ADR 0145: regularised), by orthography. */
  readonly regularised?: Readonly<Record<string, { readonly spelling: string; readonly marked?: string }>>;
}

/** A lexeme's paradigm as a table: its category's cells, each with its form in every orthography the paradigm lists. */
export const paradigmRows = (lexicon: Pick<BundleLexicon, "cells">, lexeme: BundleLexeme): readonly ParadigmRow[] => {
  const pos = lexeme.pos;
  const cells = pos === undefined ? undefined : lexicon.cells?.[pos];
  if (cells === undefined || lexeme.paradigm === undefined) return [];
  const orthographies = Object.keys(lexeme.paradigm).sort();
  return cells.map((cell, k) => {
    const regularised = Object.fromEntries(
      orthographies.flatMap((o) => {
        const form = formOf(lexeme.regularised?.[o]?.[cell]);
        return form === undefined ? [] : [[o, form] as const];
      }),
    );
    return {
      cell,
      feats: cellFeats(cell),
      forms: Object.fromEntries(orthographies.map((o) => [o, formOf(lexeme.paradigm?.[o]?.[k])])),
      ...(Object.keys(regularised).length > 0 && { regularised }),
    };
  });
};

/** A paradigm's form as grading knows a word: its key, the form it stands in, and whose form it is. */
export interface ParadigmWord {
  readonly key: string;
  readonly lexeme: LexemeId;
  /** Its part of speech and feature values: its lexeme's own, then the cell's. */
  readonly form: WordForm;
  /** Its lexeme and the form key of the cell (lexeme:shereb|form:Aspect=Imp;…), as a token in that form would give. */
  readonly written: LexemeForm;
  /** The lexemes merged with its lexeme to make the form (ADR 0159), as `ParadigmForm.merged`. */
  readonly merged: readonly LexemeId[];
  /** A regularised form (`ParadigmForm.regularised`): not a form of the language. */
  readonly regularised?: true;
}

/**
 * The words a lexicon's paradigms add to what grading knows of a course in an orthography (docs/
 * rules-design.md, section 6: "a grader that knows every form the rules give"): each form that is one
 * unit as the profile keys it (`keys`), as a token that writes it in that cell would be known. A typed
 * word that is an unwritten form of the answer's own lexeme is then another form of it (grammatical),
 * one of another lexeme's is another word (lexical), as for a form some token writes. So is each form
 * said in no speech level (`mixedOfLexeme`, ADR 0175), known with the lexemes it is made of: the answer's
 * own form made with an affix of another level is then the right word in another level (scope). And so is
 * each regularised form (`regularisedOfLexeme`, ADR 0145), marked so: the answer's own lexeme built by the
 * regular rule where it has a form of its own is then regularised, never another sound.
 */
export const paradigmWords = (lexicon: Pick<BundleLexicon, "cells" | "lexemes" | "merges">, orthography: string, keys: (text: string) => readonly string[]): readonly ParadigmWord[] => {
  const own = new Map(lexicon.lexemes.map((l) => [l.id, l.feats] as const));
  const mixed = lexicon.lexemes.flatMap((lexeme) => mixedOfLexeme(lexeme, orthography));
  const regularised = lexicon.lexemes.flatMap((lexeme) => regularisedOfLexeme(lexicon, lexeme, orthography));
  return [...paradigmForms(lexicon, orthography), ...mixed, ...regularised].flatMap((f) => {
    const ks = keys(f.spelling);
    if (ks.length !== 1) return [];
    const written: LexemeForm = { lexeme: f.lexeme, form: lexemeFormKey(f.lexeme, f.feats), ...(f.merged.length > 0 && { merged: f.merged }), ...(f.regularised === true && { regularised: true as const }) };
    return [{ key: ks[0] as string, lexeme: f.lexeme, form: { pos: f.pos, feats: { ...(own.get(f.lexeme) ?? {}), ...f.feats } }, written, merged: f.merged, ...(f.regularised === true && { regularised: true as const }) }];
  });
};
