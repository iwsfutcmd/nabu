/**
 * Realisation (ADR 0145; docs/rules-design.md, sections 2 and 4): a lexeme in a cell made into its
 * lexical form, boundaries kept, in this order: blocking (the most specific listed or pinned form
 * of the lexeme for the cell), the stem (a base through its language's stem templates by root
 * class), the affix blocks of the first realisation rule that holds, the allomorphs of the token's
 * other lexemes, then the language's ordered rewrite rules over the whole form. Every rule taken is
 * recorded with its branch (ADR 0146: a rule's branches are its parts). Spelling the form is the
 * profile's (`spell`), not this module's.
 *
 * Pure: the declared language and its lexicon are passed in. No list of a language's letters,
 * endings or marks is here: sets, exponents and templates are data.
 */
import type { Allomorph, Exponent, LanguageDeclaration, Lexeme, LexemeForm, LexicalForm, Lexicon, PartId, RadicalForm, RealisationRule, RuleId, Stem, StemChoice, UdFeatures, VowelForm } from "../generated/schema.ts";
import { err, ok, type Result } from "../result.ts";
import { caseFold } from "../text/case.ts";
import { graphemes } from "../text/graphemes.ts";
import {
  applyRewrite,
  BOUNDARY,
  CLITIC_BOUNDARY,
  checkRewrite,
  compileNotation,
  compilePattern,
  endsIn,
  isCarrier,
  namedSet,
  startsIn,
  textOf,
  unitsOf,
  withVowel,
  type CompiledNotation,
  type CompiledRewrite,
  type Pattern,
  type Unit,
} from "./realise-pattern.ts";
import { accentuate, compileProsody, type AccentMode, type CompiledProsody } from "./accent.ts";
import { compileStress, isStressMode, placeStress, STRESS_RULES, syllablesAfterStress, syllablesBeforeStress, type CompiledStress, type StressMode } from "./stress.ts";

type Condition = RealisationRule["when"];

/** One rule taken: its id and the branch of it (ADR 0146), where it names one. */
export interface Step {
  readonly rule: RuleId;
  readonly branch?: string;
}

/** A lexeme realised in a cell. */
export interface Realisation {
  /** The lexical form, boundaries (`+`) kept. */
  readonly form: string;
  /** ADR 0145's three statuses: given by the rules, or a pinned or listed form or stem of the lexeme. */
  readonly status: "given" | "pinned" | "listed";
  readonly steps: readonly Step[];
  /**
   * The allomorph chosen at each place of a token whose lexeme has more than one to choose among, each named by
   * `allomorphAtom` (ADR 0172: a rule's atoms are its allomorphs and its rewrites' branches, `steps`), in the token's
   * order. Absent where no place chose.
   */
  readonly allomorphs?: readonly string[];
  /**
   * For each of `allomorphs` chosen by class (`allomorphPattern`), the pattern its allomorph stands for (sk's žena
   * pattern): lesson coverage for such an atom counts per pattern (ADR 0172, the ruling of 2026-12-15).
   */
  readonly patterns?: readonly { readonly atom: string; readonly pattern: string }[];
  /** The listed part it used (lexeme:tener|stem:tuv), where blocking took a listed form or stem. */
  readonly listed?: PartId;
  /**
   * A token's free variants, where it has any: the forms its lexemes' free allomorphs give in place
   * of the ones chosen (a scribe's other spelling of a suffix), each with the rules it took.
   */
  readonly alternatives?: readonly { readonly form: string; readonly steps: readonly Step[] }[];
  /**
   * Where blocking took one of several forms of the cell marked free (ADR 0145: both accepted, the
   * first shown): the lexical forms of the others, in their order. `RealiseOptions.variant` takes
   * one of them in the first's place.
   */
  readonly free?: readonly string[];
  /**
   * Realised by cell in a language that merges lexemes (ADR 0158, 0159): the lexemes merged with the base to make
   * the cell (`mergeFor`), before it and after it, in the order a token writes them; zero ones included. What a
   * paradigm's form is made of, so a typed word is read back as lexemes.
   */
  readonly merged?: { readonly before: readonly string[]; readonly after: readonly string[] };
  /**
   * In a language that merges lexemes (ADR 0158: its `requires`), the features a token still lacks:
   * those its base's category and its lexemes require that no lexeme of it brings, then those a lexeme's
   * `on` waits for (a value it `has` or `needs` that nothing brings yet; amended 2026-12-01). A token with
   * any is incomplete: its form is shown (the rules explorer) but it is no word to write.
   */
  readonly missing?: readonly string[];
  /**
   * A token of several lexemes (ADR 0164): each lexeme in the order the word writes them, left to right, and whether
   * it writes letters here (`written`) or none (a zero, a lexeme its form leaves out); a circumfix twice. The lexemes
   * that write letters stand, in order, for the pieces the form's boundaries (`+`, `=`) part, each with the join before
   * it (`=` after a clitic). Absent where the two do not line up (a rewrite took a boundary away, a whole form from
   * blocking covers several lexemes), or for a token of one lexeme.
   */
  readonly morphs?: readonly Morph[];
  /**
   * In a language that merges lexemes (ADR 0158): a lexeme merged with the base writes letters in the word,
   * chooses its stem, or stands in a zero beside forms it writes elsewhere. A paradigm lists a cell where some
   * lexeme is inflected there or a rewrite ran.
   */
  readonly inflected?: true;
  /** In a language that merges lexemes, the values the token's lexemes bring, its base's own and chosen ones with them. */
  readonly feats?: UdFeatures;
}

export type RealiseError =
  | { readonly kind: "unknown-lexeme"; readonly lexeme: string }
  /** No realisation rule holds of the cell, and it is not the lexeme's citation cell. */
  | { readonly kind: "no-rule"; readonly cell: UdFeatures }
  /** Two forms of the lexeme are as specific for the cell, and not both free. */
  | { readonly kind: "tie"; readonly forms: readonly string[] }
  /** The base has no template for the stem (by its Form and root class), or the template names a vowel it lacks. */
  | { readonly kind: "template"; readonly stem: string; readonly root: string }
  /** The lexeme has no lexical form the engine can realise (none, or a kind it does not build yet). */
  | { readonly kind: "form"; readonly lexeme: string }
  /** Blocking found a form of the lexeme that pins spellings only, with no lexical form. */
  | { readonly kind: "spelled-only"; readonly feats: UdFeatures }
  /** `RealiseOptions.variant` asked for a free variant the cell does not have. */
  | { readonly kind: "variant"; readonly variants: number }
  /**
   * A lexeme that cannot belong to its word (ADR 0158, amended 2026-12-01: read off the finished word, whatever order
   * its lexemes come in): on the wrong side of the base (`at`), onto another part of speech (`pos`), onto a word whose
   * other lexemes bring another value than the one it merges onto (`has`), or a feature it excludes (`lacks`: hbo's
   * perfect endings onto a wayyiqtol, which brings a tense). A value it `has` or `needs` that nothing brings yet, or
   * a requirement unmet where it asks the word `complete`, is no error: the word is incomplete (`missing`).
   */
  | {
      readonly kind: "attach";
      readonly lexeme: string;
      readonly pos?: readonly string[];
      readonly has?: UdFeatures;
      readonly at?: "before" | "after";
      readonly lacks?: readonly string[];
      readonly stored?: boolean;
      /** In a phrase: the key of the host's entry that does not list it (`listed`: a classifier its noun does not take). */
      readonly listed?: string;
      /** In a phrase: the relation no host of its part of speech merges by. */
      readonly rel?: string;
      /** In a phrase: the semantic class a host takes only words of (`semantic`), or none of (`notSemantic`), that the word's base is not, or is, of. */
      readonly semantic?: string;
      readonly notSemantic?: string;
    }
  /** Two lexemes of a token bring the same feature (ADR 0158: no value is brought twice). */
  | { readonly kind: "twice"; readonly feature: string; readonly lexemes: readonly string[] }
  /**
   * Lexemes said in no register in common (ADR 0175): a word is said where every lexeme it is made of is, so these make
   * none (jv ulam, krama, with the ngoko -ku). `lexemes`: those said in some registers only.
   */
  | { readonly kind: "scope"; readonly lexemes: readonly string[] };

export interface RealiseOptions {
  /** false: ignore listed forms and stated classes, keep pinned ones (ADR 0145: the regularised form). */
  readonly blocking?: boolean;
  /**
   * false: pass over forms that pin spellings only (no `form`, no `stem`), as if they were not
   * stored: what the rules and the lexical forms give. The compiler's check of the course's tokens
   * asks this (docs/rules-design.md, stage 2): a spelling pinned before the rules were written is a
   * copy of what the course writes, not an account of it.
   */
  readonly spellings?: boolean;
  /** false: pass over pinned forms altogether (with a form or a stem too): what the rules alone give. */
  readonly pinned?: boolean;
  /**
   * Where the base's form is a phrase written over several tokens (ahla w sahla): the word of it,
   * counted from 0, that this token writes, with the token's other lexemes joined to it. Where no
   * whole form of the lexeme blocks, the rules realise that word alone, as if it were the
   * lexeme's form (a Slovak reflexive verb, volať sa: its token writes the verb, and sa is a
   * token of its own).
   */
  readonly word?: number;
  /** The base lexeme of the word after the token, where a lexeme's allomorph is chosen by it (`before: {pos}`). */
  readonly next?: string;
  /**
   * The word after the token as written (its surface), where a lexeme's allomorph is chosen by its letters: an
   * allomorph's textual `before` (`startsIn`, `starts`) reads it where nothing follows in the token (hbo מָה before
   * א, מֶה before עָ: JM § 37c).
   */
  readonly nextText?: string;
  /**
   * The contexts the token stands in, which are no feature values (hbo: pause, nesiga, bound by a
   * maqaf): a rewrite whose `when` names a `context` holds only of a token in it.
   */
  readonly context?: readonly string[];
  /**
   * Where blocking takes one of several free forms of the cell, which of them: 0 (the default) the
   * first, k the k-th of `Realisation.free`. A token is realised around it as around the first (its
   * other lexemes joined, the rewrite rules run): hbo וַיהֹוָה beside וַיהוָה, a pausal stem before
   * a suffix beside its contextual one.
   */
  readonly variant?: number;
  /**
   * true: as a paradigm's cells are listed (docs/rules-design.md, stage 4), a rule says something of
   * the cell or nothing is given. A rule with blocks of which no exponent names the cell (a noun's
   * plural, where the rule has only a feminine) is `no-rule`, not the bare stem; a phrase (a lexical
   * form with a space: its words are not one word's cells) is `form` in every cell. A rule with no blocks (an adjective that does
   * not agree) still gives its stem. The course's own tokens are never realised so: what a token
   * writes is checked as it is.
   */
  readonly strict?: boolean;
  /**
   * true: the forms a learner mixing speech levels builds (ADR 0175), which the merge never makes: a cell made only of
   * lexemes said in no register in common (`mergeFor`: jv griya, krama, with the ngoko -é), a token whose lexemes may
   * be said in none. A cell no such merge gives is `no-rule`, as is every cell of a language that does not merge.
   * What grading knows of a word said in no level (a bundle lexeme's `mixed`); nothing shows it.
   */
  readonly unsaid?: boolean;
}

/** A lexeme as one piece of a realised token (`Realisation.morphs`). */
export interface Morph {
  readonly lexeme: string;
  /** Whether it writes letters here; a zero, or a lexeme the token's form leaves out, writes none. */
  readonly written: boolean;
  /** The join before it, where it is a clitic's (`=`); else an affix's (`+`), or none for the first. */
  readonly clitic?: true;
}

/** One lexeme a token writes, with the feature values chosen there. */
export interface WrittenLexeme {
  readonly lexeme: string;
  readonly feats?: UdFeatures;
  /** The lexeme the token is about, where it writes several. */
  readonly base?: boolean;
}

/** A cell of a paradigm, realised or not. */
export interface Realised {
  readonly cell: UdFeatures;
  readonly result: Result<Realisation, RealiseError>;
}

interface CompiledRule {
  readonly source: RealisationRule;
  readonly blocks: readonly { readonly side: "prefix" | "suffix"; readonly exponents: readonly Exponent[] }[];
}

/** A language ready to realise: its declaration and lexicon, the notation, patterns and sets compiled. */
export interface CompiledLanguage {
  readonly declared: LanguageDeclaration;
  readonly notation: CompiledNotation;
  readonly lexemes: ReadonlyMap<string, Lexeme>;
  readonly rootClasses: readonly { readonly id: string; readonly test: (radicals: readonly string[]) => boolean }[];
  readonly stems: readonly { readonly source: Stem; readonly fits: (radicals: readonly string[], vowels: Readonly<Record<string, string>>) => boolean; readonly conditions: number }[];
  readonly rules: readonly CompiledRule[];
  /** Each lexeme's own values (`Condition.own`): what its entry stores, else what a default gives. */
  readonly own: ReadonlyMap<string, UdFeatures>;
  /** The rewrite rules, in order, each with the condition on the token's base it holds of (`when`); an accent rule has `accent` in place of `rewrite`. */
  readonly phonology: readonly { readonly rewrite?: CompiledRewrite; readonly accent?: { readonly id: RuleId; readonly branch: string | undefined; readonly mode: AccentMode | StressMode }; readonly when: Condition | undefined }[];
  /** The notation's prosody, where it declares one (accent rules read it). */
  readonly prosody?: CompiledProsody;
  /** The notation's stress, where it declares one (the stress rule reads it). */
  readonly stress?: CompiledStress;
  /** Patterns of conditions (`endsIn`), compiled once. */
  readonly patterns: ReadonlyMap<string, Pattern>;
  /** Each composite lexeme (ADR 0170: a tuple of lexemes merged), with what its parts give and what its entry stores beside them. */
  readonly composites: ReadonlyMap<string, Composite>;
  /** Where each lexeme said in some registers only is said (ADR 0175, `saidInOf`); one said in every register is not in it. */
  readonly saidIn: ReadonlyMap<string, ReadonlySet<string>>;
}

/** A field of a lexeme its parts may give (ADR 0170). */
export type CompositeField = "form" | "pos" | "feats";

/** What the lexicon's checks say of a composite (ADR 0170, the compiler's `lexeme.*` lints). */
export type CompositeFinding =
  /** A stored field equal to what its parts give: it comes out. */
  | { readonly kind: "derivable"; readonly field: CompositeField; readonly feature?: string }
  /** A stored field that differs from what its parts give: the review list. */
  | { readonly kind: "override"; readonly field: CompositeField; readonly feature?: string; readonly stored: string; readonly derived: string }
  /** A base whose category (or root) its pattern's head does not take. */
  | { readonly kind: "head-takes"; readonly base: string; readonly pattern: string; readonly takes: readonly string[]; readonly found: string }
  /** A field the entry does not store and its parts do not give. */
  | { readonly kind: "underivable"; readonly field: "form" | "pos"; readonly why: string };

/**
 * A composite lexeme (ADR 0170): a tuple of lexemes merged (`lexemes`: its bases, a head where one joins them, a
 * Form's vowels), each part's role read off the part. Its
 * form is what the rules make of its parts (a root and a Form's stems give a radical form; a base and an affix head
 * the two joined, the boundary kept; a base's radicals and a pattern's templates its stem), its part of speech its
 * head's `makes`, its features what the head `sets`: each where its entry stores none (a stored one is an override).
 */
export interface Composite {
  readonly lexeme: string;
  readonly form?: LexicalForm;
  readonly pos?: string;
  readonly feats?: UdFeatures;
  /**
   * A phrase (ADR 0170, the owner, 2026-12-11): free words with no head and no stored form, its parts in the order
   * they are written (`phraseOfParts`).
   */
  readonly phrase?: readonly string[];
  /**
   * A phrase's words, each the indices of its parts: a free part, with the affixes the phrase lists beside it joined
   * to it (`phraseWords`: chg dargāh-i ḥaqq is dargah + nom + ezafe, then haqq).
   */
  readonly words?: readonly (readonly number[])[];
  readonly findings: readonly CompositeFinding[];
}

const lexemeId = (id: string): string => (id.startsWith("lexeme:") ? id : `lexeme:${id}`);

const featsKey = (feats: UdFeatures | undefined): string =>
  Object.keys(feats ?? {})
    .sort()
    .map((k) => `${k}=${(feats ?? {})[k] ?? ""}`)
    .join(";");

/** Whether a cell has every value of `feats` (a comma: one of them; a cell's own comma: all of its values must be allowed). */
export const hasValues = (cell: UdFeatures, feats: UdFeatures | undefined): boolean =>
  Object.entries(feats ?? {}).every(([k, v]) => {
    const value = cell[k];
    if (value === undefined) return false;
    const allowed = new Set(v.split(","));
    return value.split(",").every((x) => allowed.has(x));
  });

const sizeOf = (feats: UdFeatures | undefined): number => Object.keys(feats ?? {}).length;

const isRadical = (form: Lexeme["form"]): form is RadicalForm => typeof form === "object" && "radicals" in form;
/** A Form's vowels, a lexeme of their own (ADR 0170, 2026-12-09). */
const isVowels = (form: Lexeme["form"]): form is VowelForm => typeof form === "object" && "vowels" in form && !("radicals" in form);

const MARK_CP = /^\p{M}$/u;

/** A spelling's letters, each with the marks on it, decomposed and case folded; and the marks it begins with. */
const lettersOf = (text: string, locale: string): { readonly leading: ReadonlySet<string>; readonly letters: readonly { readonly letter: string; readonly marks: ReadonlySet<string> }[] } => {
  const leading = new Set<string>();
  const letters: { letter: string; marks: Set<string> }[] = [];
  for (const cluster of graphemes(caseFold(text, locale).normalize("NFD"))) {
    // Within one cluster, by code point: only to tell its letter from its marks.
    for (const c of cluster) {
      if (MARK_CP.test(c)) (letters.at(-1)?.marks ?? leading).add(c);
      else letters.push({ letter: c, marks: new Set() });
    }
  }
  return { leading, letters };
};

/**
 * Whether a spelling ends so, as a default reads it (the pipeline's nabu.lexicon `ends`): an ending
 * written with marks needs them where it has them, whatever other marks the letters carry; one
 * written without is compared on the letters alone.
 */
const endsAs = (spelling: string, ending: string, locale: string): boolean => {
  const word = lettersOf(spelling, locale).letters;
  const { leading, letters: tail } = lettersOf(ending, locale);
  if (tail.length > word.length || (leading.size > 0 && tail.length >= word.length)) return false;
  const start = word.length - tail.length;
  const fits = tail.every((t, k) => {
    const w = word[start + k];
    return w !== undefined && w.letter === t.letter && [...t.marks].every((m) => w.marks.has(m));
  });
  const before = word[start - 1];
  return fits && (leading.size === 0 || (before !== undefined && [...leading].every((m) => before.marks.has(m))));
};

/** Letters with no marks, case folded: what a default's `starts` compares. */
const bare = (text: string, locale: string): string =>
  lettersOf(text, locale)
    .letters.map((l) => l.letter)
    .join("");

/**
 * A lexeme's own values (`Condition.own`; ADR 0148: a default is a rule), as the pipeline reads
 * them (nabu.lexicon `lexical`): what its entry stores, and for each feature its category has of
 * itself (`lexical`) that it neither stores nor chooses, what the most specific default gives (the
 * one whose `ends` is longest, the first on a tie), read off its lexical form where it is a string, else its first
 * spelling (a spelling the rules give is not stored); boundaries (+ = #) are no letters.
 */
const ownOf = (declared: LanguageDeclaration, lexeme: Lexeme): UdFeatures => {
  const out: Record<string, string> = { ...(lexeme.feats ?? {}) };
  const pos = lexeme.pos;
  // A phrase (a composite with no form) has the values of its word of its part of speech (`composeAll`), never a
  // default read off its spelling (es fin de semana is not feminine by its -a).
  if (pos === undefined || (lexeme.lexemes !== undefined && lexeme.form === undefined)) return out;
  const shown = typeof lexeme.form === "string" ? lexeme.form.replace(/[+=#]/gu, "") : (Object.values(lexeme.spelled ?? {}).find((s) => s.length > 0)?.[0] ?? "");
  const locale = declared.id;
  for (const feature of declared.lexical?.[pos] ?? []) {
    if (out[feature] !== undefined || (lexeme.chooses ?? []).includes(feature)) continue;
    let best: { readonly value: string; readonly length: number } | undefined;
    for (const d of declared.defaults ?? []) {
      const value = d.gives[feature];
      if (value === undefined) continue;
      if (d.when.pos !== undefined && d.when.pos !== pos) continue;
      if (d.when.ends !== undefined && !endsAs(shown, d.when.ends, locale)) continue;
      if (d.when.starts !== undefined && !bare(shown, locale).startsWith(bare(d.when.starts, locale))) continue;
      const length = Array.from(d.when.ends ?? "").length;
      if (best === undefined || length > best.length) best = { value, length };
    }
    if (best !== undefined) out[feature] = best.value;
  }
  return out;
};

/**
 * Where each lexeme is said, where that is not everywhere (ADR 0175): the registers of its own `scope`, else those the
 * language's `scopes` give its own values (of several features, the registers all of them give). A lexeme said in
 * every register the language declares is left out, and so is every lexeme of a language that declares none.
 */
const saidInOf = (declared: LanguageDeclaration, lexemes: Iterable<Lexeme>, own: ReadonlyMap<string, UdFeatures>): ReadonlyMap<string, ReadonlySet<string>> => {
  const out = new Map<string, ReadonlySet<string>>();
  const scopes = Object.entries(declared.scopes ?? {});
  const everywhere = (said: ReadonlySet<string>): boolean => (declared.registers ?? []).every((r) => said.has(r));
  for (const lexeme of lexemes) {
    const stated = lexeme.scope?.registers;
    let said: ReadonlySet<string> | undefined = stated !== undefined && stated.length > 0 ? new Set(stated) : undefined;
    if (said === undefined) {
      const values = own.get(lexeme.id) ?? {};
      for (const [feature, byValue] of scopes) {
        const value = values[feature];
        const registers = value === undefined ? undefined : byValue[value];
        if (registers === undefined) continue;
        said = new Set(said === undefined ? registers : registers.filter((r) => said?.has(r) === true));
      }
    }
    if (said !== undefined && !everywhere(said)) out.set(lexeme.id, said);
  }
  return out;
};

/** Compiles a language for realising; the errors where its rules or its lexicon cannot be read. */
export const compileLanguage = (declared: LanguageDeclaration, lexicon: Lexicon): Result<CompiledLanguage, readonly string[]> => {
  const errors: string[] = [];
  const notationResult = compileNotation(declared.notation);
  if (!notationResult.ok) return err(notationResult.error);
  const notation = notationResult.value;
  let prosody: CompiledProsody | undefined;
  let stress: CompiledStress | undefined;
  if (declared.notation?.stress !== undefined) {
    const made = compileStress(declared.notation.stress);
    if (made.ok) stress = made.value;
    else return err(made.error);
  }
  if (declared.notation?.prosody !== undefined) {
    const made = compileProsody(declared.notation.prosody);
    if (made.ok) prosody = made.value;
    else errors.push(...made.error);
  }
  const pattern = (where: string, text: string): Pattern | undefined => {
    const compiled = compilePattern(text, notation);
    if (!compiled.ok) {
      errors.push(`${where}: ${compiled.error}`);
      return undefined;
    }
    return compiled.value;
  };
  const letterSet = (where: string, text: string): ReadonlySet<string> => {
    if (text.startsWith("{")) {
      const set = notation.sets.get(text.slice(1, -1));
      if (set === undefined || set.kind !== "letters") {
        errors.push(`${where}: no set of letters ${text} in the notation`);
        return new Set();
      }
      return set.members;
    }
    try {
      const set = namedSet(text);
      if (set.kind === "letters") return set.members;
      errors.push(`${where}: ${text} is a set of marks, not letters`);
    } catch (e) {
      errors.push(`${where}: ${(e as Error).message}`);
    }
    return new Set();
  };

  const lexemes = new Map<string, Lexeme>();
  for (const lexeme of lexicon.lexemes) {
    lexemes.set(lexeme.id, lexeme);
    // A tie is an authoring error unless both forms are free (ADR 0145). Forms that pin spellings
    // only (no form, no stem) are two spellings of a cell, not two lexical forms: no tie.
    const seen = new Map<string, LexemeForm>();
    for (const form of lexeme.forms ?? []) {
      if (form.form === undefined && form.stem === undefined) continue;
      const key = featsKey(form.feats) + (form.lacks === undefined ? "" : ` lacks ${form.lacks.join(",")}`) + (form.before === undefined ? "" : ` before ${JSON.stringify(form.before)}`);
      const other = seen.get(key);
      if (other !== undefined && !(other.free === true && form.free === true)) errors.push(`lexicon.tie: ${lexeme.id} has two forms for ${key}, not both free`);
      seen.set(key, form);
    }
  }

  const rootClasses = (declared.rootClasses ?? []).map((rc, n) => {
    const where = `rootClasses[${n}] ${rc.id}`;
    if (rc.radical !== undefined && rc.in !== undefined) {
      const members = letterSet(where, rc.in);
      const k = rc.radical - 1;
      return { id: rc.id, test: (radicals: readonly string[]) => members.has(radicals[k] ?? "") };
    }
    if (rc.same !== undefined) {
      const [a, b] = rc.same.map((x) => x - 1) as [number, number];
      return { id: rc.id, test: (radicals: readonly string[]) => radicals[a] !== undefined && radicals[a] === radicals[b] };
    }
    return { id: rc.id, test: () => true };
  });

  const stems = (declared.stems ?? []).map((stem, n) => {
    const where = `stems[${n}] ${stem.id}`;
    const members = stem.radical !== undefined && stem.in !== undefined ? letterSet(where, stem.in) : undefined;
    const k = (stem.radical ?? 1) - 1;
    const vowels = Object.entries(stem.vowels ?? {});
    return {
      source: stem,
      // The word's values outweigh the base's own conditions: arb's assimilated passive (yūṣalu)
      // over its imperfect by the verb's vowel (yaṣilu).
      conditions: (members === undefined ? 0 : 1) + vowels.length + 10 * (sizeOf(stem.feats) + (stem.lacks?.length ?? 0)),
      fits: (radicals: readonly string[], own: Readonly<Record<string, string>>) => (members === undefined || members.has(radicals[k] ?? "")) && vowels.every(([slot, v]) => own[slot] === v),
    };
  });
  const stemIds = new Set(stems.map((s) => s.source.id));
  // A stem is a template or a gap (`none`), never both; a gap is no branch a learner gets right.
  for (const s of declared.stems ?? []) {
    if ((s.template === undefined) === (s.none !== true)) errors.push(`stems ${s.id} (${s.form}${s.class === undefined ? "" : `, ${s.class}`}): a stem has \`template\` or is \`none\`, one of the two`);
    if (s.none === true && s.branch !== undefined) errors.push(`stems ${s.id} (${s.form}${s.class === undefined ? "" : `, ${s.class}`}): a stem that is none has no branch`);
  }

  const patterns = new Map<string, Pattern>();
  const conditionPatterns = (where: string, c: Condition | undefined): void => {
    for (const text of [c?.endsIn, c?.startsIn]) {
      if (text !== undefined && !patterns.has(text)) {
        const p = pattern(where, text);
        if (p !== undefined) patterns.set(text, p);
      }
    }
  };

  const checkStemChoice = (where: string, choice: StemChoice | undefined): void => {
    if (choice === undefined || typeof choice === "object" && !Array.isArray(choice)) return;
    for (const id of typeof choice === "string" ? [choice] : (choice as readonly string[])) if (!stemIds.has(id)) errors.push(`${where}: no stem ${id}`);
  };

  const rules: CompiledRule[] = (declared.realisation ?? []).map((rule) => {
    conditionPatterns(rule.id, rule.when);
    checkStemChoice(rule.id, rule.stem);
    const blocks = rule.blocks.map((block) => ("prefix" in block ? { side: "prefix" as const, exponents: block.prefix } : { side: "suffix" as const, exponents: block.suffix }));
    for (const block of blocks) {
      for (const e of block.exponents) {
        checkStemChoice(`${rule.id}|${e.branch}`, e.stem);
        // An exponent adds text or writes an affix lexeme of the lexicon, one of the two.
        if ((e.add === undefined) === (e.lexeme === undefined)) errors.push(`${rule.id}|${e.branch}: an exponent has \`add\` or \`lexeme\`, one of the two`);
        else if (e.lexeme !== undefined && !lexemes.has(lexemeId(e.lexeme))) errors.push(`${rule.id}|${e.branch}: no lexeme ${e.lexeme}`);
      }
    }
    return { source: rule, blocks };
  });
  const ruleIds = new Set<string>();
  for (const r of rules) {
    if (ruleIds.has(r.source.id)) errors.push(`realisation: ${r.source.id} is given twice`);
    ruleIds.add(r.source.id);
  }

  const phonology: { rewrite?: CompiledRewrite; accent?: { id: RuleId; branch: string | undefined; mode: AccentMode | StressMode }; when: Condition | undefined }[] = [];
  (declared.phonology ?? []).forEach((rw, n) => {
    const where = `phonology[${n}] ${rw.id}${rw.branch === undefined ? "" : `|${rw.branch}`}`;
    if (rw.accent !== undefined) {
      // An accent rule: it reads the notation's prosody, and has no pattern of its own.
      if (rw.find !== undefined || rw.to !== undefined || rw.map !== undefined || rw.before !== undefined || rw.after !== undefined || rw.at !== undefined) errors.push(`${where}: an accent rule has no find, to, map, before, after or at`);
      if (isStressMode(rw.accent) ? declared.notation?.stress === undefined : declared.notation?.prosody === undefined) errors.push(`${where}: ${isStressMode(rw.accent) ? "a stress rule needs the notation's stress" : "an accent rule needs the notation's prosody"}`);
      conditionPatterns(where, rw.when);
      phonology.push({ accent: { id: rw.id, branch: rw.branch, mode: rw.accent }, when: rw.when });
      return;
    }
    if (rw.find === undefined) {
      errors.push(`${where}: a rewrite has \`find\`, or is an accent rule`);
      return;
    }
    const find = pattern(where, rw.find);
    const to = rw.to === undefined ? undefined : pattern(where, rw.to);
    const contexts = (c: string | readonly string[] | undefined): Pattern[] => (c === undefined ? [] : typeof c === "string" ? [c] : c).map((p) => pattern(where, p)).filter((p): p is Pattern => p !== undefined);
    if (find === undefined || (rw.to !== undefined && to === undefined)) return;
    if (rw.beforeStress !== undefined && declared.notation?.stress === undefined) errors.push(`${where}: beforeStress needs the notation's stress`);
    const compiled: CompiledRewrite = { id: rw.id, branch: rw.branch, find, to, map: rw.map, before: contexts(rw.before), after: contexts(rw.after), at: rw.at, ...(rw.beforeStress !== undefined && { beforeStress: rw.beforeStress }), ...(rw.unstress === true && { unstress: true }) };
    errors.push(...checkRewrite(compiled).map((e) => `${where}: ${e}`));
    conditionPatterns(where, rw.when);
    phonology.push({ rewrite: compiled, when: rw.when });
  });

  for (const lexeme of lexicon.lexemes) {
    for (const a of lexeme.allomorphs ?? []) {
      conditionPatterns(`${lexeme.id} allomorph`, a.after);
      conditionPatterns(`${lexeme.id} allomorph`, a.before);
      conditionPatterns(`${lexeme.id} allomorph`, a.base);
      // A circumfix's part before the base is of a lexeme after it; an allomorph that is no form has no part of one.
      if (a.prefix !== undefined && lexeme.on?.at === "before") errors.push(`${lexeme.id}: an allomorph's prefix is a circumfix's, of a lexeme after its base`);
      if (a.copy === true && (a.form === undefined || a.prefix !== undefined)) errors.push(`${lexeme.id}: a copy's allomorph has a form (what stands between the copy and the word) and no prefix`);
      if (a.none === true && (a.form !== undefined || a.prefix !== undefined || a.free === true)) errors.push(`${lexeme.id}: an allomorph that is none has no form, prefix or free variant`);
    }
    for (const f of lexeme.forms ?? []) conditionPatterns(`${lexeme.id} form`, f.before);
  }
  for (const d of declared.defaults ?? []) conditionPatterns(`default ${d.id}`, d.when);

  if (errors.length > 0) return err(errors);
  const raw: CompiledLanguage = { declared, notation, lexemes, rootClasses, stems, rules, own: new Map(), phonology, patterns, composites: new Map(), saidIn: new Map(), ...(prosody !== undefined && { prosody }), ...(stress !== undefined && { stress }) };
  // Composites are derived once, here (ADR 0170): nothing after this step knows a lexeme's form or part of speech
  // came from its parts.
  const composites = composeAll(raw);
  const resolved = new Map<string, Lexeme>();
  for (const [id, lexeme] of lexemes) resolved.set(id, resolvedLexeme(lexeme, composites.get(id)));
  const own = new Map<string, UdFeatures>();
  for (const lexeme of resolved.values()) own.set(lexeme.id, ownOf(declared, lexeme));
  return ok({ ...raw, lexemes: resolved, own, composites, saidIn: saidInOf(declared, resolved.values(), own) });
};

/** A lexeme with what its parts give filled in where its entry stores none (ADR 0170). */
const resolvedLexeme = (lexeme: Lexeme, c: Composite | undefined): Lexeme => {
  if (c === undefined) return lexeme;
  const feats = c.feats === undefined ? lexeme.feats : { ...c.feats, ...(lexeme.feats ?? {}) };
  return {
    ...lexeme,
    ...(lexeme.form === undefined && c.form !== undefined && { form: c.form }),
    ...(lexeme.pos === undefined && c.pos !== undefined && { pos: c.pos as Lexeme["pos"] & string }),
    ...(feats !== undefined && Object.keys(feats).length > 0 && { feats }),
  };
};

const formText = (form: LexicalForm | undefined): string => (form === undefined ? "" : typeof form === "string" ? form : JSON.stringify(form));

/** Whether two radical forms say the same of a word: radicals, Form and vowels (where they come from aside). */
const sameRadical = (a: RadicalForm, b: RadicalForm): boolean =>
  a.form === b.form && a.radicals.join(" ") === b.radicals.join(" ") && featsKey(a.vowels) === featsKey(b.vowels);

/** Every composite of a language (ADR 0170), each derived once, its parts first. */
const composeAll = (lang: CompiledLanguage): ReadonlyMap<string, Composite> => {
  const out = new Map<string, Composite>();
  const resolving = new Set<string>();
  // A composite is a tuple of lexemes merged (ADR 0170, the owner, 2026-12-09); which is its head, which its
  // Form's vowels and which its bases is read off the lexemes, never off their place.
  const isComposite = (l: Lexeme): boolean => l.lexemes !== undefined;
  // A lexeme as the rest of the language sees it: a composite's derived fields filled in.
  const resolvedOf = (id: string): Lexeme | undefined => {
    const l = lang.lexemes.get(id);
    if (l === undefined || !isComposite(l)) return l;
    return resolvedLexeme(l, compose(l));
  };
  const compose = (l: Lexeme): Composite | undefined => {
    const done = out.get(l.id);
    if (done !== undefined) return done;
    if (resolving.has(l.id)) return undefined;
    resolving.add(l.id);
    const findings: CompositeFinding[] = [];
    const ids = (l.lexemes ?? []).map(lexemeId);
    const entries = ids.map((id) => lang.lexemes.get(id));
    // A head: a function head, a pattern's templates, or a value head (chg's ordinal -inči).
    const isHead = (e: Lexeme | undefined): boolean => e !== undefined && (e.head !== undefined || e.realises !== undefined || (typeof e.form === "object" && "templates" in e.form));
    const heads = ids.filter((_, k) => isHead(entries[k]));
    const vowelIds = ids.filter((_, k) => isVowels(entries[k]?.form));
    const bases = ids.filter((id) => !heads.includes(id) && !vowelIds.includes(id));
    const patternId = heads[0] ?? "";
    const pattern = heads.length === 0 ? undefined : lang.lexemes.get(patternId);
    const head = pattern?.head;
    const vowelForm = vowelIds.length === 1 ? (lang.lexemes.get(vowelIds[0] ?? "")?.form as VowelForm | undefined) : undefined;
    const parts = bases.map((b) => resolvedOf(b));
    // What the head takes: a root is a radical form with no Form; anything else its part of speech.
    const categoryOf = (b: Lexeme | undefined): string => (b === undefined ? "" : isRadical(b.form) && b.form.form === undefined ? "root" : (b.pos ?? ""));
    if (head !== undefined) {
      parts.forEach((b, k) => {
        const found = categoryOf(b);
        if (!(head.takes as readonly string[]).includes(found)) findings.push({ kind: "head-takes", base: bases[k] ?? "", pattern: patternId, takes: head.takes, found });
      });
      // A Form's vowels are its own (form-i.past-a.present-u fills Form I's stems), never another Form's.
      if (vowelForm !== undefined && vowelForm.form !== head.stems) findings.push({ kind: "head-takes", base: vowelIds[0] ?? "", pattern: patternId, takes: head.takes, found: `the vowels of ${vowelForm.form}` });
    }
    // A phrase: free words, no head, no form stored (ADR 0170, the owner, 2026-12-11: tener que, palma real). Each free
    // part is a word of its own, an affix it lists joined to one (`phraseWords`: chg dargāh-i ḥaqq), never its head (the
    // nominative's value is the word's, not the phrase's); its part of speech is stored (no head makes one).
    const all = entries.map((e, k) => (e === undefined ? undefined : resolvedOf(ids[k] ?? "")));
    const affix = (e: Lexeme | undefined): boolean => e !== undefined && e.on !== undefined && e.form === undefined;
    const ownHeads = heads.filter((id) => !affix(lang.lexemes.get(id)));
    const free = all.filter((e) => !affix(e));
    if (ownHeads.length === 0 && vowelIds.length === 0 && free.length > 1 && l.form === undefined && all.every((b) => b !== undefined)) {
      if (l.pos === undefined) findings.push({ kind: "underivable", field: "pos", why: "a phrase states its part of speech" });
      // Its own values (a noun's gender) are those of its one free part of its part of speech (es fin de semana is
      // fin's masculine, sk Veľká noc noc's feminine), never a default read off the whole phrase's spelling.
      const ofPos = free.filter((e) => e !== undefined && e.pos === l.pos);
      const lexical = l.pos === undefined ? [] : (lang.declared.lexical?.[l.pos] ?? []);
      const headOwn = ofPos.length === 1 && ofPos[0] !== undefined ? ownOf(lang.declared, ofPos[0]) : {};
      const feats = Object.fromEntries(lexical.flatMap((f) => (headOwn[f] === undefined ? [] : [[f, headOwn[f]]])));
      for (const [k, v] of Object.entries(feats)) {
        const stored = l.feats?.[k];
        if (stored !== undefined) findings.push(stored === v ? { kind: "derivable", field: "feats", feature: k } : { kind: "override", field: "feats", feature: k, stored, derived: v });
      }
      const made: Composite = { lexeme: l.id, phrase: ids, words: phraseWords(all), ...(Object.keys(feats).length > 0 && { feats }), findings };
      resolving.delete(l.id);
      out.set(l.id, made);
      return made;
    }
    let form: LexicalForm | undefined;
    let why = "";
    const [first] = parts;
    if (ids.some((_, k) => entries[k] === undefined) || parts.some((b) => b === undefined)) why = "a part is not in the lexicon";
    else if (heads.length > 1) why = `two heads: ${heads.join(", ")}`;
    else if (vowelIds.length > 1) why = `two sets of vowels: ${vowelIds.join(", ")}`;
    else if (pattern === undefined) why = "a compound with no head";
    else if (head?.stems !== undefined) {
      // A root and a Form: the radical form the stems read (ADR 0170, 4). A pattern the stems name may take a word
      // whose form is radical in place of its root (ADR 0170, 3: apc's مفتح from فتح): its radicals.
      if (parts.length === 1 && first !== undefined && isRadical(first.form)) {
        const r = first.form;
        const source = l.source ?? r.source;
        const basis = l.basis ?? r.basis;
        const note = l.note ?? r.note;
        form = { radicals: r.radicals, form: head.stems, ...(vowelForm !== undefined && { vowels: vowelForm.vowels }), ...(source !== undefined && { source }), ...(basis !== undefined && { basis }), ...(note !== undefined && { note }) };
      } else why = "a Form's base is one root, or a word of radicals";
    } else if (typeof pattern.form === "object" && "templates" in pattern.form) {
      // A pattern's templates over its base's radicals (ADR 0150: مَفْعَل over كَتَبَ).
      if (parts.length === 1 && first !== undefined && isRadical(first.form)) {
        const made = stemOf(lang, { pattern: patternId }, first.form);
        if (made.ok) form = made.value.text;
        else why = `no template of ${patternId} for its root class`;
      } else why = "a pattern's templates take one base's radicals";
    } else {
      // A base and an affix head: their forms joined, the boundary kept (chg ke̩mä+či). A base stands in the form it
      // stores for what follows it (`forms` with `before` and no values, as in a token: apc's units before the teens'
      // -3sh, tlēta- for tlēte), the affix read in its own form.
      const before = head?.at === "before";
      const lone = before ? undefined : allomorphOf(lang, pattern, [], []);
      const stemOf = (b: Lexeme, k: number): string | undefined => {
        const next = k + 1 < parts.length ? undefined : lone;
        const stored = next === undefined ? undefined : (b.forms ?? []).find((f) => f.form !== undefined && f.feats === undefined && f.before !== undefined && contextHolds(lang, f.before, unitsOf(next), undefined));
        return stored?.form ?? (typeof b.form === "string" ? b.form : undefined);
      };
      let units: readonly Unit[] = [];
      for (const [k, b] of parts.entries()) {
        const own = b === undefined ? undefined : stemOf(b, k);
        if (own === undefined) {
          why = `${b?.id ?? ""} has no form of letters`;
          units = [];
          break;
        }
        units = join(lang, units, unitsOf(own), "suffix");
      }
      if (why === "") {
        const affix = allomorphOf(lang, pattern, before ? [] : units, before ? units : []);
        if (affix === undefined) why = `${patternId} has no form there`;
        else form = textOf(before ? join(lang, unitsOf(affix), units, "prefix") : join(lang, units, unitsOf(affix), "suffix"));
      }
    }
    const pos = head?.makes;
    const sets = head?.sets;
    // What the entry stores beside what its parts give.
    if (l.form !== undefined && form !== undefined) {
      const same = isRadical(l.form) && isRadical(form) ? sameRadical(l.form, form) : formText(l.form).normalize("NFC") === formText(form).normalize("NFC");
      findings.push(same ? { kind: "derivable", field: "form" } : { kind: "override", field: "form", stored: formText(l.form), derived: formText(form) });
    } else if (l.form === undefined && form === undefined) findings.push({ kind: "underivable", field: "form", why: why || "its parts give no form" });
    if (l.pos !== undefined && pos !== undefined) findings.push(l.pos === pos ? { kind: "derivable", field: "pos" } : { kind: "override", field: "pos", stored: l.pos, derived: pos });
    else if (l.pos === undefined && pos === undefined && !(isRadical(form) && form.form === undefined)) findings.push({ kind: "underivable", field: "pos", why: pattern === undefined ? "a compound with no head" : `${patternId} is no function head` });
    for (const [k, v] of Object.entries(sets ?? {})) {
      const stored = l.feats?.[k];
      if (stored !== undefined) findings.push(stored === v ? { kind: "derivable", field: "feats", feature: k } : { kind: "override", field: "feats", feature: k, stored, derived: v });
    }
    const made: Composite = { lexeme: l.id, ...(form !== undefined && { form }), ...(pos !== undefined && { pos }), ...(sets !== undefined && { feats: sets }), findings };
    resolving.delete(l.id);
    out.set(l.id, made);
    return made;
  };
  for (const l of lang.lexemes.values()) if (isComposite(l)) compose(l);
  return out;
};

// ------------------------------------------------------------------------------------------------

/**
 * Where `when` holds of a lexeme and a cell, and of the contexts its token stands in (`context`). A
 * lexeme's classes are ignored with blocking off. A lexical form that stores boundaries is read by
 * `ends`, `starts` and `endsIn` whole (sk by+ť ends in ť; a pattern may name the boundaries,
 * {C}n+ú+ť) or up to its first boundary (es levantar+se: a clitic its citation form carries, what
 * it ends in is its base's ending): either holds.
 */
const conditionHolds = (lang: CompiledLanguage, when: Condition | undefined, lexeme: Lexeme, cell: UdFeatures, blocking: boolean, context: readonly string[] = [], present?: ReadonlySet<string>): boolean => {
  if (when === undefined) return true;
  if (when.with !== undefined && (present === undefined || !when.with.every((id) => present.has(lexemeId(id))))) return false;
  if (when.notWith !== undefined && present !== undefined && when.notWith.some((id) => present.has(lexemeId(id)))) return false;
  if (when.context !== undefined && !context.includes(when.context)) return false;
  if (when.pos !== undefined && lexeme.pos !== when.pos) return false;
  if (when.feats !== undefined && !hasValues(cell, when.feats)) return false;
  if (when.own !== undefined && !hasValues(lang.own.get(lexeme.id) ?? lexeme.feats ?? {}, when.own)) return false;
  if (when.class !== undefined && !(blocking && (lexeme.classes ?? []).includes(when.class))) return false;
  if (when.notClass !== undefined && blocking && (lexeme.classes ?? []).includes(when.notClass)) return false;
  return formHolds(lang, when, lexeme);
};

/**
 * Whether a lexeme's lexical form ends so (`ends`), begins so (`starts`) or ends in what a pattern matches (`endsIn`),
 * read whole or up to its first boundary: a rule's `when`, and an allomorph's `base` (of its token's base lexeme: its
 * lemma, whatever stem a `strip` or a listed form makes of it). The form is no class: it holds with blocking off too.
 */
const formHolds = (lang: CompiledLanguage, c: { readonly ends?: string; readonly starts?: string; readonly endsIn?: string }, lexeme: Lexeme): boolean => {
  const whole = typeof lexeme.form === "string" ? lexeme.form.normalize("NFC") : undefined;
  const readings = whole === undefined ? [] : whole.includes("+") ? [whole, whole.split("+")[0] as string] : [whole];
  if (c.ends !== undefined && !readings.some((f) => f.endsWith((c.ends as string).normalize("NFC")))) return false;
  if (c.starts !== undefined && !readings.some((f) => f.startsWith((c.starts as string).normalize("NFC")))) return false;
  if (c.endsIn !== undefined) {
    const p = lang.patterns.get(c.endsIn);
    if (p === undefined || !readings.some((f) => endsIn(p, unitsOf(f)))) return false;
  }
  return true;
};

/** The base's root class: the first that holds (never stored). */
const rootClassOf = (lang: CompiledLanguage, radicals: readonly string[]): string | undefined => lang.rootClasses.find((rc) => rc.test(radicals))?.id;

/** A base's vowels: those its lexeme writes, then the language's defaults for those it does not
 * (`vowelDefaults`, ADR 0167: apc's past from its present). */
export const vowelsOf = (lang: CompiledLanguage, base: RadicalForm): Readonly<Record<string, string>> => {
  const own = base.vowels ?? {};
  let vowels: Record<string, string> | undefined;
  for (const d of lang.declared.vowelDefaults ?? []) {
    if ((d.form !== undefined && d.form !== base.form) || own[d.slot] !== undefined || vowels?.[d.slot] !== undefined) continue;
    const from = own[d.from];
    const given = from === undefined ? undefined : d.map[from];
    if (given !== undefined) (vowels ??= { ...own })[d.slot] = given;
  }
  return vowels ?? own;
};

/** A template filled in: digits are radicals, {slot} a short vowel, {long slot} a long one. */
const fillTemplate = (lang: CompiledLanguage, template: string, base: RadicalForm): string | undefined => {
  let failed = false;
  const vowels = vowelsOf(lang, base);
  const filled = template.replace(/\{(long )?([a-z]+)\}|([1-9])/gu, (_m, long: string | undefined, slot: string | undefined, digit: string | undefined) => {
    if (digit !== undefined) {
      const radical = base.radicals[Number(digit) - 1];
      if (radical === undefined) failed = true;
      return radical ?? "";
    }
    const name = vowels[slot ?? ""];
    const sign = name === undefined ? undefined : (long === undefined ? lang.notation.vowels : lang.notation.long)[name];
    if (sign === undefined) failed = true;
    return sign ?? "";
  });
  return failed ? undefined : filled.normalize("NFC");
};

/**
 * The stem of a base for a stem choice: the first of its ids the base has a template for. A template that is a gap
 * (`none`: apc's hollow Form I passive participle) wins as any would, and the word has no such cell (no-rule): the
 * choice never falls back past it to its next id. A class the lexeme states
 * (`classes`, passed over with blocking off) counts as its root class does, and a template of it before one of the
 * class its radicals give: a verb that is of a weak class without its letters (hbo לָקַח, a I-nun verb: JM § 72j).
 * A template that names a `context` holds only in it, before one that names none (hbo's pausal stems: JM § 32d).
 */
const stemOf = (lang: CompiledLanguage, choice: StemChoice, base: RadicalForm, cell: UdFeatures = {}, stated: readonly string[] = [], context: readonly string[] = []): Result<{ readonly text: string; readonly branch?: string }, RealiseError> => {
  const root = rootClassOf(lang, base.radicals);
  const vowels = vowelsOf(lang, base);
  if (typeof choice === "object" && !Array.isArray(choice)) {
    const pattern = lang.lexemes.get((choice as { readonly pattern: string }).pattern);
    const form = pattern?.form;
    const template = typeof form === "object" && form !== null && "templates" in form ? (form.templates[root ?? ""] ?? form.templates["*"]) : undefined;
    const filled = template === undefined ? undefined : fillTemplate(lang, template, base);
    return filled === undefined ? err({ kind: "template", stem: (choice as { readonly pattern: string }).pattern, root: root ?? "" }) : ok({ text: filled });
  }
  const ids = typeof choice === "string" ? [choice] : (choice as readonly string[]);
  for (const id of ids) {
    let best: { readonly template: string | undefined; readonly score: number; readonly branch: string | undefined } | undefined;
    for (const s of lang.stems) {
      if (s.source.id !== id || s.source.form !== base.form) continue;
      const ofStated = s.source.class !== undefined && stated.includes(s.source.class);
      if (s.source.class !== undefined && s.source.class !== root && !ofStated) continue;
      if (!s.fits(base.radicals, vowels)) continue;
      if (s.source.feats !== undefined && !hasValues(cell, s.source.feats)) continue;
      if (s.source.lacks?.some((k) => cell[k] !== undefined) === true) continue;
      if (s.source.context !== undefined && !context.includes(s.source.context)) continue;
      const score = (s.source.class === undefined ? 0 : ofStated ? 200 : 100) + s.conditions + (s.source.context === undefined ? 0 : 10);
      if (best === undefined || score > best.score) best = { template: s.source.template, score, branch: s.source.branch };
    }
    if (best !== undefined) {
      if (best.template === undefined) return err({ kind: "no-rule", cell });
      const filled = fillTemplate(lang, best.template, base);
      if (filled === undefined) return err({ kind: "template", stem: id, root: root ?? "" });
      return ok(best.branch === undefined ? { text: filled } : { text: filled, branch: best.branch });
    }
  }
  return err({ kind: "template", stem: ids.join(","), root: root ?? "" });
};

/** Whether a letter carries no mark but, perhaps, the stress marks. */
const unmarked = (lang: CompiledLanguage, marks: readonly string[]): boolean => marks.every((m) => lang.notation.prosodic.has(m));

/** Whether a bare letter is a long vowel's length letter: a letter long vowels end in, after a vowel. */
const isLength = (lang: CompiledLanguage, units: readonly Unit[], k: number): boolean => {
  const u = units[k];
  const before = units.slice(0, k).findLast((x) => x.kind === "letter");
  return u !== undefined && u.kind === "letter" && unmarked(lang, u.marks) && lang.notation.lengthLetters.has(u.base) && before !== undefined && before.kind === "letter" && before.marks.some((m) => lang.notation.vowelSlot.has(m) && m !== lang.notation.none);
};

/**
 * Two pieces joined at a boundary. An affix that begins with a carrier puts the carrier's marks on
 * the letter it joins in place of its vowel (a stem that begins with one, on the prefix's last
 * letter). Where a suffix follows, a letter left bare before it gets the sign of no vowel (the
 * notation leaves only a word's last consonant bare), unless it is a length letter; a prefix's own
 * letters are left as they are, for the rewrite rules to give their vowel. A clitic (`clitic`) is
 * set beside its host at a clitic boundary (`=`), each piece as it is: a carrier stays the clitic's.
 */
const join = (lang: CompiledLanguage, left: readonly Unit[], right: readonly Unit[], side: "prefix" | "suffix", clitic = false): readonly Unit[] => {
  if (left.length === 0) return right;
  if (right.length === 0) return left;
  if (clitic) return [...left, CLITIC_BOUNDARY, ...right];
  const out = [...left];
  let rest = right;
  const last = out.length - 1;
  const end = out[last] as Unit;
  const first = rest[0];
  if (first !== undefined && first.kind === "letter" && isCarrier(first) && end.kind === "letter") {
    out[last] = { kind: "letter", base: end.base, marks: withVowel(lang.notation, end.marks, first.marks) };
    rest = rest.slice(1);
  } else if (side === "suffix" && end.kind === "letter" && unmarked(lang, end.marks) && lang.notation.none !== undefined && !isLength(lang, out, last) && first?.kind === "letter") {
    // A bare letter (its stress marks aside) before a suffix's letter takes the sign of no vowel.
    out[last] = { kind: "letter", base: end.base, marks: [...end.marks, lang.notation.none].sort() };
  }
  return rest.length === 0 ? out : [...out, BOUNDARY, ...rest];
};

interface Built {
  readonly units: readonly Unit[];
  readonly status: Realisation["status"];
  readonly steps: readonly Step[];
  readonly listed?: PartId;
  /** A whole form from blocking: no rule runs over it. */
  readonly whole: boolean;
  /** The lexeme realised (a phrase's word, `options.word`: the lexeme with that word as its form). */
  readonly lexeme: Lexeme;
  /** The other free forms as specific as the one blocking took, where it took one of several. */
  readonly free?: readonly string[];
  /** The rules realised one word of a phrase (`options.word`), not the whole. */
  readonly ofWord?: boolean;
  /** The features a whole form from blocking has that the token's other lexemes bring: those lexemes are in it, not joined to it. */
  readonly covers?: readonly string[];
}

/**
 * What follows a base in its token, as its lexemes' own forms give it, for a form of the base with `before`: given the
 * form's values, the lexemes after the base it does not cover. In a language that merges lexemes (ADR 0158) a stored
 * form stands for the lexemes whose values it has, so what follows it is what follows them (hbo's הַגְמִיאִי, the
 * imperative's fs, before the suffix -nî: not its own -î).
 */
type Following = (feats: UdFeatures | undefined) => readonly Unit[];

/**
 * Everything but the rewrite rules: blocking, the stem, the affix blocks. `following`: what follows
 * the lexeme in its token (a form's `before`); none for a lexeme realised alone. `asWord`: a phrase's
 * word, as its lexeme.
 */
/** What a token's other lexemes bring to its base, where the language merges lexemes (ADR 0158). */
interface Merged {
  /** The stem the last lexeme that selects one makes the base take. */
  readonly selects?: StemChoice;
  /** The values the other lexemes bring: an exponent of a rule that writes only those is theirs, not the rule's. */
  readonly brought: UdFeatures;
  /** In a language that merges lexemes, the features the word requires: its base's category's and its lexemes'. */
  readonly required?: ReadonlySet<string>;
}

const build = (lang: CompiledLanguage, id: string, cell: UdFeatures, options: RealiseOptions, following?: Following, asWord?: Lexeme, merged?: Merged): Result<Built, RealiseError> => {
  const blocking = options.blocking ?? true;
  const lexeme = asWord ?? lang.lexemes.get(lexemeId(id));
  if (lexeme === undefined) return err({ kind: "unknown-lexeme", lexeme: id });
  if (options.strict === true && typeof lexeme.form === "string" && lexeme.form.includes(" ")) return err({ kind: "form", lexeme: lexeme.id });

  // The values the base chooses itself: what the token's other lexemes bring is theirs, joined to it
  // (chg اندجان + ablative is the name and -din). A language that merges lexemes (ADR 0158) blocks on
  // the whole cell: a form stored for the merged word (a broken plural) stands for the lexemes it covers.
  const strictMerge = lang.declared.requires !== undefined;
  const chosenCell = merged === undefined ? cell : Object.fromEntries(Object.entries(cell).filter(([k]) => merged.brought[k] === undefined));
  const blockCell = strictMerge ? cell : chosenCell;

  // 1. Blocking: the most specific form of the lexeme whose values the cell has.
  const lexical = (f: LexemeForm): boolean => options.spellings !== false || f.form !== undefined || f.stem !== undefined;
  const kept = (f: LexemeForm): boolean => (blocking || f.status === "pinned") && (options.pinned !== false || f.status !== "pinned");
  // A form with `before` fits only where what follows in the token holds it, and is then more
  // specific than one of the same values without it.
  const follows = (f: LexemeForm): boolean => f.before === undefined || (following !== undefined && contextHolds(lang, f.before, following(f.feats), undefined));
  const weight = (f: LexemeForm): number => 2 * sizeOf(f.feats) + (f.before === undefined ? 0 : 1);
  // A form that names no values is for a token that chooses none (an uninflected word's), never a cell. In a language
  // that merges lexemes a word's cell holds its own values too (a name's gender, a pronoun's type), and those of the
  // lexemes no requirement of the word asks for (hbo's directional -â on a name): choosing none is having no others.
  const ownValues = strictMerge ? (lang.own.get(lexeme.id) ?? lexeme.feats ?? {}) : {};
  const required = merged?.required;
  const choosesNone = Object.entries(blockCell).every(([k, v]) => ownValues[k] === v || (required !== undefined && !required.has(k)));
  const fits = (f: LexemeForm): boolean => (f.feats === undefined ? choosesNone : hasValues(blockCell, f.feats)) && (f.lacks ?? []).every((k) => blockCell[k] === undefined);
  const candidates = (lexeme.forms ?? []).filter((f) => kept(f) && lexical(f) && fits(f) && follows(f));
  const most = Math.max(-1, ...candidates.map(weight));
  const winners = candidates.filter((f) => weight(f) === most);
  if (winners.length > 1 && !winners.every((f) => f.free === true)) return err({ kind: "tie", forms: winners.map((f) => featsKey(f.feats)) });
  const variant = options.variant ?? 0;
  // A free form alone in its cell stands beside what the rules give, never in its place: the rules' form is
  // shown, it is the first of `free` (hbo יְהֹוָה beside יְהוָה, the Codex's two pointings); `variant` 1 takes it.
  // Where the rules give nothing there, it is the cell's form, as any other.
  const lone = winners.length === 1 && winners[0]?.free === true && winners[0].form !== undefined ? winners[0] : undefined;
  if (lone !== undefined && variant === 0) {
    const rules = build(lang, id, cell, { ...options, variant: 0 }, following, { ...lexeme, forms: (lexeme.forms ?? []).filter((f) => f !== lone) }, merged);
    if (rules.ok) return ok({ ...rules.value, free: [...(rules.value.free ?? []), (lone.form as string).normalize("NFC")] });
  }
  // The first free form is shown; the others with a lexical form are `free`, and `variant` takes one
  // of them in the first's place.
  const ordered = lone !== undefined ? (variant === 0 ? [lone] : [lone, lone]) : winners.length > 1 ? winners.filter((f, k) => k === 0 || f.form !== undefined) : winners;
  if (variant > 0 && variant >= ordered.length) return err({ kind: "variant", variants: ordered.length });
  const winner = ordered[variant];
  if (winner !== undefined) {
    const listed = winner.status === "listed" ? (winner.form !== undefined ? `${lexeme.id}|form:${featsKey(winner.feats)}` : `${lexeme.id}|stem:${(winner.stem ?? "").normalize("NFC")}`) : undefined;
    const free = lone !== undefined ? [] : ordered.flatMap((f, k) => (k === variant || f.form === undefined ? [] : [f.form.normalize("NFC")]));
    const covers = merged === undefined ? [] : Object.keys(winner.feats ?? {}).filter((k) => merged.brought[k] !== undefined);
    if (winner.form !== undefined) return ok({ units: unitsOf(winner.form), status: winner.status, steps: [], whole: true, lexeme, ...(listed !== undefined && { listed }), ...(free.length > 0 && { free }), ...(covers.length > 0 && { covers }) });
    if (winner.stem === undefined) return err({ kind: "spelled-only", feats: winner.feats ?? {} });
  }

  // A phrase's word (options.word), where no whole form blocked: the rules realise that word as
  // if it were the lexeme's form.
  if (asWord === undefined && options.word !== undefined && typeof lexeme.form === "string" && lexeme.form.includes(" ")) {
    const word = lexeme.form.split(" ")[options.word];
    if (word === undefined || word === "") return err({ kind: "form", lexeme: lexeme.id });
    const built = build(lang, id, cell, options, following, { ...lexeme, form: word }, merged);
    return built.ok ? ok({ ...built.value, ofWord: true }) : built;
  }

  // 2. The rule, its exponents (which may choose the stem), the stem. A lexeme whose form is a
  // string, in its citation cell (its own, else its category's), is that form: no rule runs;
  // unless its language declares the category's forms stems (`stemmed`: bar's red, kemm), whose
  // citation cell the rules realise as any other.
  const form = lexeme.form;
  const citation = lexeme.citation ?? (lexeme.pos === undefined ? undefined : lang.declared.citation?.[lexeme.pos]);
  const rule = lang.rules.find((r) => conditionHolds(lang, r.source.when, lexeme, cell, blocking));
  // A rule that takes off the ending the form is cited with (`strip`: grc's λόγος, -ος) realises the
  // citation cell too, as `stemmed` has a category's realised.
  const strips = winner?.stem === undefined && typeof form === "string" && rule?.source.strip !== undefined;
  // Whether the base stands in its citation cell is read off the values it chooses itself; in a language that merges
  // lexemes, off the whole word, whose values its lexemes bring (its citation is a merge, ADR 0158 §5a): a construct
  // brought by a zero is no citation, and a rule may say something of it (hbo's construct singular).
  const isCitation = !strips && Object.entries(strictMerge ? cell : chosenCell).every(([k, v]) => citation?.[k] === v);
  const stemmed = lexeme.pos !== undefined && (lang.declared.stemmed ?? []).includes(lexeme.pos);
  if (winner?.stem === undefined && typeof form === "string" && isCitation && lexeme.pos !== undefined && !stemmed) return ok({ units: unitsOf(form), status: "given", steps: [], whole: false, lexeme });
  if (rule === undefined && (merged !== undefined || lang.declared.requires !== undefined)) {
    // A language that merges lexemes (ADR 0158): with no rule, the base is its stem, a listed one, or the
    // template the lexemes that join it select; what they add is theirs, joined by the token.
    if (winner?.stem !== undefined) return ok({ units: unitsOf(winner.stem), status: winner.status, steps: [], whole: false, lexeme, ...(winner.status === "listed" && { listed: `${lexeme.id}|stem:${winner.stem.normalize("NFC")}` }) });
    if (typeof form === "string") return ok({ units: unitsOf(form), status: "given", steps: [], whole: false, lexeme });
    if (isRadical(form)) {
      // Nothing has chosen a stem yet: the root alone, its radicals in a row (a word still incomplete: `missing`).
      // A Form whose stems are named after it (apc's `colour`: a7mar, 7amra, 7omr) is a word's own pattern: with nothing
      // selecting a stem, the base takes the one its values call for.
      const own = merged?.selects === undefined && lang.stems.some((s) => s.source.id === form.form && s.source.form === form.form) ? form.form : undefined;
      if (merged?.selects === undefined && own === undefined) return lang.declared.requires !== undefined ? ok({ units: unitsOf(form.radicals.join("")), status: "given", steps: [], whole: false, lexeme }) : err({ kind: "template", stem: "", root: rootClassOf(lang, form.radicals) ?? "" });
      const made = stemOf(lang, own ?? (merged?.selects as StemChoice), form, cell, blocking ? (lexeme.classes ?? []) : [], options.context);
      if (!made.ok) return made;
      return ok({ units: unitsOf(made.value.text), status: "given", steps: [], whole: false, lexeme });
    }
    return err({ kind: "form", lexeme: lexeme.id });
  }
  if (rule === undefined) {
    // No rule: a stem in its citation cell; an affix's own form, always.
    if (winner?.stem !== undefined) return isCitation ? ok({ units: unitsOf(winner.stem), status: winner.status, steps: [], whole: false, lexeme }) : err({ kind: "no-rule", cell });
    if (lexeme.pos === undefined) {
      const own = typeof form === "string" ? form : (lexeme.allomorphs ?? []).find((a) => !conditioned(a) && a.form !== undefined && a.free !== true)?.form;
      return own === undefined ? err({ kind: "form", lexeme: lexeme.id }) : ok({ units: unitsOf(own), status: "given", steps: [], whole: false, lexeme });
    }
    return err({ kind: typeof form === "string" || isRadical(form) ? "no-rule" : "form", ...(typeof form === "string" || isRadical(form) ? { cell } : { lexeme: lexeme.id }) } as RealiseError);
  }
  // An exponent whose values the token's other lexemes bring is theirs (uz's past is a lexeme of the token): not the rule's.
  const brings = (e: Exponent): boolean => merged !== undefined && sizeOf(e.feats) > 0 && hasValues(merged.brought, e.feats);
  const chosen = rule.blocks.map((block) => {
    const fitting = block.exponents.filter((e) => hasValues(cell, e.feats) && !brings(e));
    const top = Math.max(-1, ...fitting.map((e) => sizeOf(e.feats)));
    return { side: block.side, exponent: fitting.find((e) => sizeOf(e.feats) === top) };
  });
  if (options.strict === true && rule.blocks.length > 0 && chosen.every((b) => b.exponent === undefined)) return err({ kind: "no-rule", cell });
  const stemChoice = merged?.selects ?? chosen.reduce<StemChoice | undefined>((c, b) => b.exponent?.stem ?? c, rule.source.stem);

  let stem: string;
  let status: Realisation["status"] = "given";
  const steps: Step[] = [];
  if (winner?.stem !== undefined) {
    stem = winner.stem;
    status = winner.status;
  } else if (typeof form === "string") {
    stem = form;
    if (rule.source.strip !== undefined) {
      const cited = form.normalize("NFC");
      const ending = rule.source.strip.map((e) => e.normalize("NFC")).find((e) => cited.endsWith(e));
      if (ending === undefined) return err({ kind: "form", lexeme: lexeme.id });
      stem = cited.slice(0, cited.length - ending.length);
    }
  } else if (isRadical(form)) {
    if (stemChoice === undefined) return err({ kind: "template", stem: "", root: rootClassOf(lang, form.radicals) ?? "" });
    const made = stemOf(lang, stemChoice, form, cell, blocking ? (lexeme.classes ?? []) : [], options.context);
    if (!made.ok) return made;
    stem = made.value.text;
    // A template that is a branch of its own (a hollow verb's short past stem) is a step of the rule.
    if (made.value.branch !== undefined) steps.push({ rule: rule.source.id, branch: made.value.branch });
  } else return err({ kind: "form", lexeme: lexeme.id });

  // 3. The affix blocks, in order: each prefix before what is made so far, each suffix after it.
  // An exponent that writes an affix lexeme takes the allomorph a token would: by what it follows
  // (a suffix) or stands before (a prefix), of what is made so far.
  let units = unitsOf(stem);
  for (const { side, exponent } of chosen) {
    if (exponent === undefined) continue;
    steps.push({ rule: rule.source.id, branch: exponent.branch });
    let text = exponent.add;
    if (exponent.lexeme !== undefined) {
      const affixLexeme = lang.lexemes.get(lexemeId(exponent.lexeme));
      text = affixLexeme === undefined ? undefined : side === "prefix" ? allomorphOf(lang, affixLexeme, [], units) : allomorphOf(lang, affixLexeme, units, []);
      if (text === undefined) return err({ kind: "form", lexeme: lexemeId(exponent.lexeme) });
    }
    const affix = unitsOf(text ?? "");
    units = side === "prefix" ? join(lang, affix, units, "prefix") : join(lang, units, affix, "suffix");
  }
  const listed = status === "listed" && winner?.stem !== undefined ? `${lexeme.id}|stem:${winner.stem.normalize("NFC")}` : undefined;
  return ok({ units, status, steps, whole: false, lexeme, ...(listed !== undefined && { listed }) });
};

/** The index of the first letter at or after `i`. */
const firstLetter = (units: readonly Unit[], i: number): number => {
  let k = i;
  while (k < units.length && units[k]?.kind !== "letter") k++;
  return k;
};

/** The language's rewrite rules, in order, each once over the whole form: those whose `when` holds of the base lexeme in its cell. */
const rewrite = (lang: CompiledLanguage, units: readonly Unit[], base: Lexeme, cell: UdFeatures, blocking: boolean, context: readonly string[] = [], present?: ReadonlySet<string>): { readonly units: readonly Unit[]; readonly steps: readonly Step[] } => {
  let current = units;
  const steps: Step[] = [];
  for (const { rewrite: rw, accent, when } of lang.phonology) {
    if (when !== undefined && !conditionHolds(lang, when, base, cell, blocking, context, present)) continue;
    if (accent !== undefined) {
      const placed = isStressMode(accent.mode) ? (lang.stress === undefined ? undefined : STRESS_RULES[accent.mode](current, lang.stress)) : lang.prosody === undefined ? undefined : accentuate(current, accent.mode, lang.prosody);
      if (placed === undefined) continue;
      if (placed.changed) steps.push(accent.branch === undefined ? { rule: accent.id } : { rule: accent.id, branch: accent.branch });
      current = placed.units;
      continue;
    }
    if (rw === undefined) continue;
    // A rewrite tied to the stress: its span starts on the nucleus that many syllables before the stressed one.
    const distance = rw.beforeStress === undefined || lang.stress === undefined ? undefined : syllablesBeforeStress(current, lang.stress);
    // A span that starts on a letter of no nucleus (a shewa's: hbo לְ) stands one syllable before the next nucleus.
    const startHolds =
      rw.beforeStress === undefined
        ? undefined
        : (i: number): boolean => {
            const at = firstLetter(current, i);
            const own = distance?.get(at);
            if (own !== undefined) return own === rw.beforeStress;
            const next = [...(distance?.keys() ?? [])].filter((n) => n > at).sort((x, y) => x - y)[0];
            return next !== undefined && (distance?.get(next) ?? -2) + 1 === rw.beforeStress;
          };
    const applied = applyRewrite(rw, current, lang.notation, startHolds);
    if (applied.matched) steps.push(rw.branch === undefined ? { rule: rw.id } : { rule: rw.id, branch: rw.branch });
    current = applied.units;
  }
  return { units: current, steps };
};

const realisation = (built: Built, units: readonly Unit[], steps: readonly Step[]): Realisation => ({
  form: textOf(units),
  status: built.status,
  steps,
  ...(built.listed !== undefined && { listed: built.listed }),
  ...(built.free !== undefined && { free: built.free }),
});

/** A lexeme realised in a cell (its token's chosen values): the lexical form, boundaries kept. */
export const realise = (lang: CompiledLanguage, lexeme: string, cell: UdFeatures, options: RealiseOptions = {}): Result<Realisation, RealiseError> => {
  // In a language that merges lexemes (ADR 0158) a base has no cell of its own: it stands in one merged with the
  // lexemes that bring it (`mergeFor`). Where none do, a paradigm lists nothing there; a caller asking otherwise has
  // the values chosen on the base, as a token not yet converted chooses them.
  const base = lang.declared.requires === undefined ? undefined : lang.lexemes.get(lexemeId(lexeme));
  // A word of its own that also merges (ADR 0166: a clitic with a part of speech, es lo) is a base here too.
  if (base !== undefined && (base.on === undefined || base.pos !== undefined)) {
    const found = mergeFor(lang, lexeme, cell, options);
    if (found === undefined && (options.unsaid === true || (options.strict === true && Object.keys(cell).length > 0))) return err({ kind: "no-rule", cell });
    const written: readonly WrittenLexeme[] =
      found === undefined
        ? [{ lexeme, feats: cell, base: true }]
        : [...found.before.map((l) => ({ lexeme: l })), { lexeme, base: true }, ...found.after.map((l) => ({ lexeme: l }))];
    const realised = realiseToken(lang, written, options);
    const got = realised.ok && found !== undefined ? ok({ ...realised.value, merged: { before: found.before, after: found.after } }) : realised;
    // Listed strict, a cell its lexemes say nothing of (none writes a letter or chooses the stem, no rewrite runs,
    // no stored form stands there) is no-rule, unless it is the citation cell: a noun's plural is never its singular.
    if (options.strict === true && found !== undefined && got.ok && got.value.inflected !== true && got.value.steps.length === 0 && got.value.status === "given") {
      const citation = base.citation ?? (base.pos === undefined ? undefined : lang.declared.citation?.[base.pos]);
      const own = lang.own.get(base.id) ?? base.feats ?? {};
      if (!Object.entries(cell).every(([k, v]) => own[k] === v || citation?.[k] === v)) return err({ kind: "no-rule", cell });
    }
    return got;
  }
  // Speech levels keep lexemes apart only as they merge (ADR 0175): no word outside the merge is said in none.
  if (options.unsaid === true) return err({ kind: "no-rule", cell });
  const own = lang.lexemes.get(lexemeId(lexeme));
  if (own !== undefined && !hasCell(own, cell)) return err({ kind: "no-rule", cell });
  const built = build(lang, lexeme, cell, options);
  if (!built.ok) return built;
  if (built.value.whole) return ok(realisation(built.value, built.value.units, built.value.steps));
  const rewritten = rewrite(lang, built.value.units, built.value.lexeme, cell, options.blocking ?? true, options.context);
  return ok(realisation(built.value, rewritten.units, [...built.value.steps, ...rewritten.steps]));
};

/** The token's base lexeme and its cell, as an allomorph's condition may read them. */
interface TokenBase {
  readonly lexeme?: Lexeme;
  readonly cell: UdFeatures;
  /** The lexemes the token writes (a condition's `with`). */
  readonly lexemes?: ReadonlySet<string>;
  /** false: its stated classes passed over, as blocking off passes them over in rules (ADR 0145: what a learner would regularise). */
  readonly blocking?: boolean;
  /** The token's base lexeme, on whichever side the lexeme stands: what an allomorph's `base` reads (its lexical form). */
  readonly of?: Lexeme;
  /**
   * The token's base where it follows this lexeme (a prefix's): what a `before` condition's `pos`, `class` and `own`
   * read, as an `after` condition reads the base a suffix follows (jv's nasal prefix, nothing before a verb whose
   * active is bare: tuku, never nuku). Its class is passed over with blocking off, as `lexeme`'s is.
   */
  readonly ahead?: Lexeme;
  /** The contexts the token stands in (`RealiseOptions.context`): what an allomorph's `context` reads. */
  readonly contexts?: readonly string[];
}

/** The word after a token: its base lexeme (`RealiseOptions.next`) and its letters as written (`nextText`). */
interface NextWord {
  readonly lexeme?: Lexeme;
  readonly units?: readonly Unit[];
}

/**
 * Whether a condition on what stands beside an allomorph holds. Of the text beside it in its token
 * (`units`: what it follows, for `after`, or stands before, for `before`): `endsIn`, `startsIn`,
 * `ends`, `starts`; with `nextWord`, of the next word as written (`nextText`) at the token's end. Of the word beside it (`word`: for `before`, the next word's base lexeme, where
 * nothing follows in the token): `pos`, `class`, `own`. Of the token's base (`base`): `feats`, its cell's
 * values (a suffix's series by its noun's number: hbo -ay, -êḵā); and, given its lexeme (for `after`,
 * of a lexeme that follows the base; for `before`, of one that precedes it, jv's nasal prefix before a
 * verb whose active is bare), `pos`, `class` (a preposition's suffixes) and `own`, the values
 * it has of itself (a Slovak noun's ending by its gender and animacy, which an agreeing word's cell has
 * too, brought by its lexemes). `context` never.
 */
const contextHolds = (lang: CompiledLanguage, c: Condition, beside: readonly Unit[], next: NextWord | undefined, base?: TokenBase): boolean => {
  const textual = c.endsIn !== undefined || c.startsIn !== undefined || c.ends !== undefined || c.starts !== undefined;
  // `nextWord`: the next word as written, and only where nothing follows in the token.
  const units = c.nextWord === true ? (beside.length === 0 ? (next?.units ?? []) : []) : beside;
  const word = next?.lexeme;
  if (textual && units.length === 0) return false;
  if (c.endsIn !== undefined) {
    const p = lang.patterns.get(c.endsIn);
    if (p === undefined || !endsIn(p, units)) return false;
  }
  if (c.startsIn !== undefined) {
    const p = lang.patterns.get(c.startsIn);
    if (p === undefined || !startsIn(p, units)) return false;
  }
  const text = textOf(units);
  if (c.ends !== undefined && !text.endsWith(c.ends.normalize("NFC"))) return false;
  if (c.starts !== undefined && !text.startsWith(c.starts.normalize("NFC"))) return false;
  const subject = base?.lexeme ?? (beside.length > 0 ? undefined : word);
  if (c.pos !== undefined && (subject === undefined || subject.pos !== c.pos)) return false;
  // The base's stated class counts only with blocking on (a learner regularising akbar says akbara); the next word's always.
  const passedOver = base?.blocking === false && subject === base.lexeme;
  if (c.class !== undefined && (subject === undefined || passedOver || !(subject.classes ?? []).includes(c.class))) return false;
  if (c.notClass !== undefined && subject !== undefined && !passedOver && (subject.classes ?? []).includes(c.notClass)) return false;
  if (c.own !== undefined && (subject === undefined || !hasValues(lang.own.get(subject.id) ?? subject.feats ?? {}, c.own))) return false;
  if (c.feats !== undefined && (base === undefined || !hasValues(base.cell, c.feats))) return false;
  if (c.with !== undefined && (base?.lexemes === undefined || !c.with.every((id) => base.lexemes?.has(lexemeId(id)) === true))) return false;
  if (c.notWith !== undefined && base?.lexemes !== undefined && c.notWith.some((id) => base.lexemes?.has(lexemeId(id)) === true)) return false;
  return c.context === undefined;
};

/**
 * Whether an allomorph's conditions hold where it would stand: `after` of what it follows
 * (`preceding`), `before` of what it stands before (`following`, or the next word, `next`, where
 * nothing follows in the token); both of the token's base (`base`: its cell, and its lexeme given
 * only where this lexeme follows it, for `after`, or where it precedes it, `ahead`, for `before`); `base` of the base lexeme's own lexical form
 * (`formHolds`), on either side; `context` of the token (hbo הִנֵּ- in pause, הִנְ- elsewhere: JM § 102k).
 */
const allomorphHolds = (lang: CompiledLanguage, a: Allomorph, preceding: readonly Unit[], following: readonly Unit[], next?: NextWord, base?: TokenBase): boolean =>
  (a.context === undefined || (base?.contexts ?? []).includes(a.context)) &&
  (a.after === undefined || contextHolds(lang, a.after, preceding, undefined, base)) &&
  (a.before === undefined ||
    contextHolds(lang, a.before, following, following.length === 0 ? next : undefined, base === undefined ? undefined : { cell: base.cell, ...(base.lexemes !== undefined && { lexemes: base.lexemes }), ...(base.ahead !== undefined && { lexeme: base.ahead, ...(base.blocking !== undefined && { blocking: base.blocking }) }) })) &&
  (a.base === undefined || (base?.of !== undefined && formHolds(lang, a.base, base.of)));

/** Whether an allomorph states a condition (`after`, `before`, `base`, `context`): else it is the one used elsewhere. */
const conditioned = (a: Allomorph): boolean => a.after !== undefined || a.before !== undefined || a.base !== undefined || a.context !== undefined;

/**
 * The allomorph of a lexeme written beside others: the first with a form, or that is none, whose
 * conditions all hold (`allomorphHolds`); else the one with no condition. A free allomorph is never
 * chosen (`freeOf` gives it).
 */
const chosenAllomorph = (lang: CompiledLanguage, lexeme: Lexeme, preceding: readonly Unit[], following: readonly Unit[], next?: NextWord, base?: TokenBase): Allomorph | undefined => {
  const all = (lexeme.allomorphs ?? []).filter((a) => (a.form !== undefined || a.none === true) && a.free !== true);
  const holds = (a: Allomorph): boolean => conditioned(a) && allomorphHolds(lang, a, preceding, following, next, base);
  return all.find(holds) ?? all.find((a) => !conditioned(a));
};

/**
 * The form of a lexeme written beside others: its chosen allomorph's (`chosenAllomorph`), else the
 * lexeme's own form. An allomorph that is none (`none`: a defective paradigm, sk's plural-only nouns'
 * singular) gives no form, and the word cannot be made.
 */
const allomorphOf = (lang: CompiledLanguage, lexeme: Lexeme, preceding: readonly Unit[], following: readonly Unit[], next?: NextWord, base?: TokenBase): string | undefined => {
  const found = chosenAllomorph(lang, lexeme, preceding, following, next, base);
  if (found?.none === true) return undefined;
  return found?.form ?? (typeof lexeme.form === "string" ? lexeme.form : undefined);
};

/** The allomorphs among which a lexeme's form is chosen: those with a form, or that are none, never a free one. */
const choosable = (lexeme: Lexeme): readonly Allomorph[] => (lexeme.allomorphs ?? []).filter((a) => (a.form !== undefined || a.none === true) && a.free !== true);

/** A condition's statement as text: each key, in order, with its value (a list joined by ",", values by "="). */
const conditionText = (side: string, value: unknown): readonly string[] => {
  if (value === undefined) return [];
  if (value === true) return [side];
  if (typeof value === "string" || typeof value === "number") return [`${side}=${String(value)}`];
  if (Array.isArray(value)) return [`${side}=${value.map(String).join(",")}`];
  const entries = Object.entries(value as Record<string, unknown>).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
  return entries.flatMap(([k, v]) => conditionText(`${side}.${k}`, v));
};

/** An allomorph's conditions as stated (`after.endsIn=k`, keys in order, sides in order), `else` where it states none. */
const statedConditions = (a: Allomorph): string => {
  const stated = [...conditionText("after", a.after), ...conditionText("before", a.before), ...conditionText("base", a.base), ...conditionText("context", a.context)];
  return stated.length === 0 ? "else" : stated.join(";");
};

/**
 * The gender an allomorph's conditions state of its word (UD's Gender, of the base's own values or the word's: `own`,
 * `feats`, on either side), its values sorted; undefined where none states one. Allomorphs of one form are one atom only
 * within one gender (ADR 0172, the ruling of 2026-12-15: sk's genitive -a on brata and on mesta stay two).
 */
const statedGender = (a: Allomorph): string | undefined => {
  const values = new Set<string>();
  for (const side of [a.after, a.before]) {
    if (side === undefined) continue;
    for (const where of [side.own, side.feats] as readonly (UdFeatures | undefined)[]) {
      const g = where?.["Gender"];
      if (g !== undefined) for (const v of String(g).split(",")) values.add(v.trim());
    }
  }
  return values.size === 0 ? undefined : [...values].sort().join(",");
};

/** What an allomorph sounds as (its form, a circumfix's part before the base with it, a reduplication's copy), and its gender. */
const soundKey = (a: Allomorph): string => JSON.stringify([a.prefix ?? "", a.form ?? "", a.copy === true, statedGender(a) ?? ""]);

/**
 * Whether an allomorph is chosen by its word's class (ADR 0172, the ruling of 2026-12-15): its conditions name an
 * inflection class (`class`), the base's own values (`own`), its part of speech (`pos`) or the base lexeme's own form
 * (`base`: es -ar, -er), rather than the sounds beside it alone.
 */
const classChosen = (a: Allomorph): boolean =>
  a.base !== undefined || [a.after, a.before].some((side) => side !== undefined && (side.class !== undefined || side.own !== undefined || side.pos !== undefined));

/** The allomorphs of a lexeme that sound alike (`soundKey`) with the one given, itself included; a `none` one stands alone. */
const soundsAlike = (lexeme: Lexeme, a: Allomorph): readonly Allomorph[] =>
  a.none === true ? [a] : choosable(lexeme).filter((b) => b.none !== true && soundKey(b) === soundKey(a));

/**
 * An allomorph's name as an atom of a rule (ADR 0172 §1, ruled 2026-12-09 and 2026-12-15: derived, never stored). A
 * lexeme's allomorphs with the same form (`soundKey`: and the same prefix, within one stated gender) are one atom,
 * the ending as it sounds, whose range is the union of their conditions: named by its form (`lexeme:ins.sg|form=ou;
 * Gender=Fem`). One with a form of its own is named by its conditions as stated (`lexeme:dat|after.endsIn=k`), `else`
 * for the one used where no condition holds; two that state the same conditions (one never chosen) are told apart by
 * their forms. A `none` allomorph (a gap) is always named by its conditions.
 */
export const allomorphAtom = (lexeme: Lexeme, a: Allomorph): string => {
  const alike = soundsAlike(lexeme, a);
  if (alike.length > 1) {
    const gender = statedGender(a);
    const form = `${a.prefix === undefined ? "" : `${a.prefix}…`}${a.form ?? ""}${a.copy === true ? "~" : ""}`;
    return `${lexeme.id}|form=${form}${gender === undefined ? "" : `;Gender=${gender}`}`;
  }
  const name = statedConditions(a);
  const same = choosable(lexeme).filter((b) => b !== a && statedConditions(b) === name);
  return `${lexeme.id}|${name}${same.length > 0 ? `#${a.none === true ? "none" : (a.form ?? "")}` : ""}`;
};

/**
 * The pattern an allomorph stands for, where its atom is chosen by class (`classChosen`, any of the atom's allomorphs):
 * its conditions as stated with the word's own cell left out (`feats`), so one inflection class reads alike in every
 * cell (sk's žena pattern: `after.endsIn=+[ay];after.own.Gender=Fem`). Lesson coverage for such an atom counts per
 * pattern (ADR 0172, the ruling of 2026-12-15): two words of a pattern, and the atom's cell written on one.
 * Undefined for an atom chosen by sound, and for a gap.
 */
export const allomorphPattern = (lexeme: Lexeme, a: Allomorph): string | undefined => {
  if (a.none === true || !soundsAlike(lexeme, a).some(classChosen)) return undefined;
  const drop = (c: typeof a.after): typeof a.after => {
    if (c === undefined) return undefined;
    const { feats: _feats, ...rest } = c;
    return Object.keys(rest).length === 0 ? undefined : rest;
  };
  return statedConditions({ ...a, after: drop(a.after), before: drop(a.before) } as Allomorph);
};

/**
 * A language's atoms as its rules state them (ADR 0172 §1): each lexeme's allomorphs where it has more than one to
 * choose among (`allomorphAtom`, one atom an ending as it sounds; its `none` ones, gaps no word writes, named apart
 * too; `silent`, those that write nothing), with each atom's allomorphs' conditions as stated (`ranges`: its range is their union) and, for an atom chosen
 * by class, the patterns they stand for (`patterns`, `allomorphPattern`); each realisation exponent with a branch and
 * each rewrite or accent (`rule|branch`, or the rule alone). A stem template's branch, chosen inside a rule, is named
 * only where a realisation takes it.
 */
export const atomInventory = (
  lang: CompiledLanguage,
): {
  readonly allomorphs: readonly {
    readonly lexeme: string;
    readonly atoms: readonly string[];
    readonly ranges: Readonly<Record<string, readonly string[]>>;
    readonly patterns?: Readonly<Record<string, readonly string[]>>;
    readonly gaps?: readonly string[];
    readonly silent?: readonly string[];
  }[];
  readonly rules: readonly string[];
} => {
  const allomorphs = [...lang.lexemes.values()].flatMap((l) => {
    const all = choosable(l);
    if (all.length <= 1) return [];
    // A `none` allomorph is a gap (the lexeme does not merge there: jv's voices before lunga): no word writes it.
    const gaps = all.filter((a) => a.none === true).map((a) => allomorphAtom(l, a));
    // One that writes nothing: no word shows whether it was merged (ADR 0172, amended 2026-12-25).
    const writes = (a: Allomorph): boolean => (a.form ?? "") !== "" || (a.prefix ?? "") !== "" || a.copy === true;
    const silent = [...new Set(all.filter((a) => a.none !== true && !writes(a)).map((a) => allomorphAtom(l, a)))];
    const ranges: Record<string, string[]> = {};
    const patterns: Record<string, string[]> = {};
    for (const a of all) {
      const atom = allomorphAtom(l, a);
      (ranges[atom] ??= []).push(statedConditions(a));
      const pattern = allomorphPattern(l, a);
      if (pattern !== undefined && !(patterns[atom] ??= []).includes(pattern)) patterns[atom].push(pattern);
    }
    return [{ lexeme: l.id, atoms: Object.keys(ranges), ranges, ...(Object.keys(patterns).length > 0 ? { patterns } : {}), ...(gaps.length > 0 ? { gaps } : {}), ...(silent.length > 0 ? { silent } : {}) }];
  });
  const named = (id: string, branch: string | undefined): string => (branch === undefined ? id : `${id}|${branch}`);
  const rules = new Set<string>();
  for (const r of lang.rules) for (const b of r.blocks) for (const e of b.exponents) rules.add(named(r.source.id, e.branch));
  for (const p of lang.phonology) {
    if (p.rewrite !== undefined) rules.add(named(p.rewrite.id, p.rewrite.branch));
    if (p.accent !== undefined) rules.add(named(p.accent.id, p.accent.branch));
  }
  return { allomorphs, rules: [...rules] };
};

/** A circumfix's part before the base (`prefix`: bar's participle g-…-t), where its chosen allomorph has one. */
const prefixOf = (lang: CompiledLanguage, lexeme: Lexeme, preceding: readonly Unit[], following: readonly Unit[], next?: NextWord, base?: TokenBase): readonly Unit[] => {
  const found = chosenAllomorph(lang, lexeme, preceding, following, next, base);
  return found?.none === true || found?.prefix === undefined ? [] : unitsOf(found.prefix);
};

/** A lexeme's free allomorphs whose conditions hold where it stands (a writer's other forms of it there). */
const freeOf = (lang: CompiledLanguage, lexeme: Lexeme, preceding: readonly Unit[], following: readonly Unit[], next?: NextWord, base?: TokenBase): readonly string[] =>
  (lexeme.allomorphs ?? []).flatMap((a) => (a.free === true && a.form !== undefined && allomorphHolds(lang, a, preceding, following, next, base) ? [a.form] : []));

/** Whether a lexeme has an allomorph with a form chosen by what follows it. */
const choosesByFollowing = (lexeme: Lexeme): boolean => (lexeme.allomorphs ?? []).some((a) => a.form !== undefined && a.free !== true && a.before !== undefined);

/** The most free variants one token is taken through: past it, the later places keep the chosen form. */
const VARIANTS = 256;

/** A form's words: its units split at each space. */
const wordsOf = (units: readonly Unit[]): readonly (readonly Unit[])[] => {
  const out: Unit[][] = [[]];
  for (const u of units) {
    if (u.kind === "letter" && u.base === " ") out.push([]);
    else (out.at(-1) as Unit[]).push(u);
  }
  return out;
};

/**
 * A phrase's words (ADR 0170: bound parts join, free parts stand as words): each the indices of its parts. An affix (a
 * bound lexeme with no form of its own, its forms its allomorphs: chg's ezafe and nominative) joins the free part
 * beside it, the next one where it merges before its host (`on.at: before`), else the one before; any other part is a
 * word of its own (apc 3a in 3a albak, a preposition with its own form, merged before albak but written apart). An
 * affix with no free part on its side joins the nearest one.
 */
export const phraseWords = (parts: readonly Lexeme[]): readonly (readonly number[])[] => {
  const affix = (p: Lexeme): boolean => p.on !== undefined && p.form === undefined;
  const free = parts.flatMap((p, k) => (affix(p) ? [] : [k]));
  if (free.length === 0) return [parts.map((_, k) => k)];
  const hostOf = (k: number): number => {
    const before = parts[k]?.on?.at === "before";
    const next = free.find((f) => f > k);
    const prev = free.filter((f) => f < k).at(-1);
    return (before ? (next ?? prev) : (prev ?? next)) as number;
  };
  return free.map((f) => parts.flatMap((p, k) => (k === f || (affix(p) && hostOf(k) === f) ? [k] : [])));
};

/**
 * A token of a phrase (ADR 0170, the owner, 2026-12-11: free words, no head; es tener que is tener + que). Its word k
 * (`options.word`, of the composite's `words`) is that word's free part, standing in the token's place, merged with the
 * affixes the phrase joins to it and the token's other lexemes (tienes is tener with pres and 2sg, its own listed stems
 * and all; que is que alone; chg dargāh-i is dargah with the nominative and the ezafe). With no word asked, every word,
 * joined by spaces: the phrase in a cell. The cell's lexemes go to the word they merge onto: the one word that takes
 * them, else the one the token's lexemes claim (an affix the phrase joins to it: dargāh-i's ezafe), else the one
 * whose part is of the phrase's part of speech (palma real's palma, not real); a word merged onto its
 * neighbour (`on.at`: apc 3a before albak) never takes them, nor does one its affixes make whole (dargāh-i, its case
 * given: the dative is ḥaqq's). A word that takes them too agrees (palmas reales): it takes the inflecting word's values
 * for the features its own category requires; a word with affixes of its own stands with them; every other word stands
 * in its citation cell. What the realisation names (its morphs) is the phrase's, never its part's: the token writes the
 * phrase.
 */
const phraseOfParts = (lang: CompiledLanguage, given: readonly WrittenLexeme[], baseAt: number, phrase: Lexeme, parts: readonly string[], options: RealiseOptions): Result<Realisation, RealiseError> => {
  const { word, variant, ...rest } = options;
  const entryOf = (k: number): Lexeme | undefined => lang.lexemes.get(lexemeId(parts[k] ?? ""));
  const citationOf = (lexeme: Lexeme): UdFeatures => lexeme.citation ?? (lexeme.pos === undefined ? {} : (lang.declared.citation?.[lexeme.pos] ?? {}));
  const groups = lang.composites.get(phrase.id)?.words ?? parts.map((_, k) => [k]);
  // A word's free part (the one with a form of its own), and the affixes the phrase joins to it.
  const freeOf = (g: number): number => {
    const group = groups[g] ?? [];
    return group.find((k) => { const e = entryOf(k); return e === undefined || e.on === undefined || e.form !== undefined; }) ?? group[0] ?? 0;
  };
  const affixesOf = (g: number): readonly string[] => (groups[g] ?? []).flatMap((k) => (k === freeOf(g) ? [] : [parts[k] as string]));
  // A word merged onto its neighbour in the phrase (apc 3a before albak): a word of its own, never a host.
  const bound = (g: number): boolean => {
    const at = entryOf(freeOf(g))?.on?.at;
    return (at === "before" && g + 1 < groups.length) || (at === "after" && g > 0);
  };
  // Word g merged with the token's other lexemes (any word of the phrase: allah ybarek fiki, its verb in the
  // subjunctive and its fi with -ki) and its own affixes where the token does not list them. A part has the phrase's
  // own values for the features its category requires (real in palmas reales: palma real's feminine); the token's
  // lexemes bring the rest (its plural).
  const wordOf = (g: number): Result<Realisation, RealiseError> => {
    const part = parts[freeOf(g)];
    const lexeme = entryOf(freeOf(g));
    if (part === undefined || lexeme === undefined) return err({ kind: "form", lexeme: phrase.id });
    const own = agreement(lang, lexeme, phrase.feats, phrase.feats);
    const listed = new Set(given.map((w) => lexemeId(w.lexeme)));
    const joined = affixesOf(g).flatMap((a) => (listed.has(lexemeId(a)) ? [] : [{ lexeme: a }]));
    const got = realiseToken(lang, [...given.map((w, i) => (i === baseAt ? { ...w, lexeme: part, ...(Object.keys(own).length > 0 && { feats: { ...own, ...w.feats } }) } : w)), ...joined], { ...rest, ...(variant !== undefined && { variant }) });
    if (!got.ok || got.value.morphs === undefined) return got;
    return ok({ ...got.value, morphs: got.value.morphs.map((m) => (m.lexeme === part ? { ...m, lexeme: phrase.id } : m)) });
  };
  if (word !== undefined) return wordOf(word);
  const onToken = new Set(given.flatMap((w, i) => (i === baseAt ? [] : [lexemeId(w.lexeme)])));
  // A word of the phrase the token lists itself is written fused onto its neighbour in the phrase (bar vergelt's: the
  // 's of [vergeltn, es.it, gott] onto vergelt), as an affix joins its host (`phraseWords`): the word after it where it
  // merges before its host, else the one before. Its neighbour is the word the token writes; the rest stand alone.
  const fusedOnto = new Map<number, number>();
  groups.forEach((_, g) => {
    if (!onToken.has(lexemeId(parts[freeOf(g)] ?? ""))) return;
    const before = entryOf(freeOf(g))?.on?.at === "before";
    const host = before ? (g + 1 < groups.length ? g + 1 : g - 1) : g > 0 ? g - 1 : g + 1;
    if (host >= 0 && host < groups.length) fusedOnto.set(g, host);
  });
  const fusing = [...new Set(fusedOnto.values())];
  // The words that take the cell's lexemes (every free word, where the cell brings none), and of them the inflecting one.
  const merged = given.length > 1;
  const takers = fusing.length === 1 ? fusing : groups.map((_, g) => g).filter((g) => !bound(g) && !fusedOnto.has(g) && (!merged || wordOf(g).ok));
  const ofPos = takers.filter((g) => entryOf(freeOf(g))?.pos === phrase.pos);
  // The token lists an affix the phrase joins to one word (dargāh-i's ezafe): that word is the one it writes.
  const claimed = takers.filter((g) => affixesOf(g).some((a) => onToken.has(lexemeId(a))));
  const at = claimed.length === 1 ? claimed[0] : takers.length === 1 ? takers[0] : ofPos.length === 1 ? ofPos[0] : undefined;
  if (at === undefined) return err({ kind: "form", lexeme: phrase.id });
  const first = wordOf(at);
  if (!first.ok) return first;
  const inflecting = first.value;
  const words: Realisation[] = [];
  for (let g = 0; g < groups.length; g++) {
    if (fusedOnto.has(g)) continue;
    const part = parts[freeOf(g)] as string;
    const lexeme = entryOf(freeOf(g)) as Lexeme;
    const affixes = affixesOf(g);
    // A word that takes the cell's lexemes too agrees with the inflecting one (palmas reales); a word with affixes of
    // its own stands with them (dargāh-i); every other word stands in its citation cell (3mol ma3rouf's 3eref: its
    // he-past).
    const got =
      g === at
        ? first
        : affixes.length > 0
          ? realiseToken(lang, [{ lexeme: part, base: true }, ...affixes.map((a) => ({ lexeme: a }))], rest)
          : takers.includes(g)
            ? realise(lang, part, { ...citationOf(lexeme), ...agreement(lang, lexeme, inflecting.feats, phrase.feats) }, rest)
            : realise(lang, part, citationOf(lexeme), rest);
    if (!got.ok) return got;
    words.push(got.value);
  }
  const status = words.reduce<Realisation["status"]>((s, w) => (STATUS_RANK[w.status] > STATUS_RANK[s] ? w.status : s), "given");
  const listed = words.find((w) => w.listed !== undefined)?.listed;
  // The phrase is complete as its own category says (a formula, which requires nothing, is: vergelt's Gott, its verb
  // a stem with its form unsaid), never as its words' categories would.
  const required = new Set(baseRequires(lang, phrase));
  const missing = (inflecting.missing ?? []).filter((f) => required.has(f));
  // The atoms the cell's lexemes take on the word that inflects (ADR 0172: a phrase's word takes its endings as any word
  // does; the other words' are their own tokens' where each is written apart).
  const { allomorphs, patterns } = inflecting;
  return ok({
    form: words.map((w) => w.form).join(" "),
    status,
    steps: words.flatMap((w) => w.steps),
    ...(allomorphs !== undefined && allomorphs.length > 0 && { allomorphs }),
    ...(patterns !== undefined && patterns.length > 0 && { patterns }),
    ...(listed !== undefined && { listed }),
    ...(missing.length > 0 && { missing }),
    ...(inflecting.inflected !== undefined && { inflected: inflecting.inflected }),
    ...(inflecting.feats !== undefined && { feats: inflecting.feats }),
  });
};

/**
 * What a word of a phrase takes from the word it agrees with (ADR 0170; issue #120): of `cell` (the inflecting word's
 * values), those its category requires (an es adjective's gender and number); of `own` (the phrase's own values, its
 * word of its part of speech's: noc's feminine), those some bound lexeme of its language brings onto its part of speech
 * (a Slovak adjective's gender and a masculine's animacy, brought by masc, fem, neut, anim, inan before its case). Never
 * a value of its own (one it stores or a default gives it). From the lexicon's `on`, never a list.
 */
const agreement = (lang: CompiledLanguage, word: Lexeme, cell: UdFeatures | undefined, own: UdFeatures | undefined): UdFeatures => {
  const its = lang.own.get(word.id) ?? word.feats ?? {};
  const out: Record<string, string> = {};
  for (const f of word.pos === undefined ? [] : (broughtOnto(lang).get(word.pos) ?? [])) if (own?.[f] !== undefined) out[f] = own[f];
  for (const f of baseRequires(lang, word)) if (cell?.[f] !== undefined) out[f] = cell[f];
  for (const f of Object.keys(out)) if (its[f] !== undefined) delete out[f];
  return out;
};

/** Per part of speech, the features some bound lexeme brings onto a word of it (its `on`, or one of its `or`). */
const BROUGHT = new WeakMap<CompiledLanguage, ReadonlyMap<string, ReadonlySet<string>>>();
const broughtOnto = (lang: CompiledLanguage): ReadonlyMap<string, ReadonlySet<string>> => {
  const known = BROUGHT.get(lang);
  if (known !== undefined) return known;
  const out = new Map<string, Set<string>>();
  for (const l of lang.lexemes.values()) {
    if (l.on === undefined || l.realises === undefined) continue;
    for (const pos of [l.on.pos, ...(l.on.or ?? []).map((o) => o.pos)].flatMap((p) => p ?? [])) {
      const set = out.get(pos) ?? new Set<string>();
      for (const f of Object.keys(l.realises)) set.add(f);
      out.set(pos, set);
    }
  }
  BROUGHT.set(lang, out);
  return out;
};

/** Of the parts of a token of equals, the status of the whole: pinned where one is (rule debt), else listed where one is. */
const STATUS_RANK: Readonly<Record<Realisation["status"], number>> = { given: 0, listed: 1, pinned: 2 };

/**
 * A token of equals: several lexemes, none of them its base (the schema's "a token of two equals
 * has none": yue 十 + 八, eighteen). Each is realised as a word of its own, in its own cell
 * (`realise`: blocking, its rule, the rewrite rules), and they are joined in order at a boundary.
 * No allomorph is chosen and no rule runs over the join: none of them is what the others are merged
 * onto. A part that is a phrase (a form with a space) gives nothing (`form`).
 */
const equals = (lang: CompiledLanguage, written: readonly WrittenLexeme[], options: RealiseOptions): Result<Realisation, RealiseError> => {
  let units: readonly Unit[] = [];
  let status: Realisation["status"] = "given";
  let listed: PartId | undefined;
  const steps: Step[] = [];
  for (const w of written) {
    const part = realise(lang, w.lexeme, w.feats ?? {}, options);
    if (!part.ok) return part;
    const own = unitsOf(part.value.form);
    if (wordsOf(own).length > 1) return err({ kind: "form", lexeme: lexemeId(w.lexeme) });
    units = units.length === 0 ? own : [...units, BOUNDARY, ...own];
    steps.push(...part.value.steps);
    if (STATUS_RANK[part.value.status] > STATUS_RANK[status]) status = part.value.status;
    listed ??= part.value.listed;
  }
  return ok({ form: textOf(units), status, steps, ...(listed !== undefined && { listed }) });
};

/** Whether a lexeme writes letters in some allomorph: its zero, where it stands, is chosen beside them. */
const writesSomewhere = (l: Lexeme): boolean => (l.allomorphs ?? []).some((a) => a.form !== undefined && a.form !== "");

/** The conditions of one host a lexeme merges onto (its `on`, or one of `on.or`). */
export interface MergeConditions {
  readonly pos?: readonly string[] | undefined;
  readonly has?: UdFeatures | undefined;
  readonly needs?: readonly string[] | undefined;
  readonly lacks?: readonly string[] | undefined;
  readonly complete?: true | undefined;
  readonly stored?: boolean | undefined;
  /** In a phrase: the key of the host base's entry that must list the word's base (`listed`, #97). */
  readonly listed?: "classifiers" | undefined;
}

/**
 * Whether a base stores a form for a word that covers what a lexeme brings (ADR 0145's blocking, read by a merge's
 * `on.stored`): a listed or pinned form or stem of it, for no particular next letters (`before`), whose values the word
 * has and which names every feature the lexeme brings (kitāb's plural kutub for every plural cell; never akbar's
 * feminine kubrā for its plural, kubrayāt). A listed one counts only with blocking on.
 */
const storesFor = (base: Lexeme, lexeme: Lexeme, word: UdFeatures, blocking: boolean): boolean =>
  (base.forms ?? []).some(
    (f) =>
      (f.form !== undefined || f.stem !== undefined) &&
      f.before === undefined &&
      f.feats !== undefined &&
      Object.keys(lexeme.realises ?? {}).every((k) => f.feats?.[k] !== undefined) &&
      (blocking || f.status === "pinned") &&
      hasValues(word, f.feats),
  );

/**
 * Whether a base has a cell (a defective paradigm, the owner on #368): every cell where it states none (`cells`), else
 * one whose values hold one it states, or one that gives none of them another value and that a form or stem it stores
 * stands in (es hay's 3sg, and its listed había, which names no person; never a first person's imperfect).
 */
const hasCell = (base: Lexeme, cell: UdFeatures): boolean => {
  if (base.cells === undefined) return true;
  if (base.cells.some((c) => hasValues(cell, c))) return true;
  const agrees = base.cells.some((c) => Object.keys(c).every((k) => cell[k] === undefined || hasValues(cell, { [k]: c[k] as string })));
  return agrees && (base.forms ?? []).some((f) => (f.form !== undefined || f.stem !== undefined) && f.feats !== undefined && hasValues(cell, f.feats));
};

/**
 * What a word on this base requires before any lexeme is merged with it (ADR 0158): its category's
 * `requires`, or the base's own where it states them (a lexeme that never inflects: apc badd, 3am,
 * `requires: []`).
 */
const baseRequires = (lang: CompiledLanguage, base: Lexeme): readonly string[] =>
  base.requires ?? (base.pos === undefined ? [] : (lang.declared.requires?.[base.pos] ?? []));

/** What a word requires (ADR 0158): its base's category's requirements and every requirement its lexemes raise. */
const requiredOf = (lang: CompiledLanguage, base: Lexeme, lexemes: readonly (Lexeme | undefined)[]): ReadonlySet<string> => {
  const required = new Set<string>(baseRequires(lang, base));
  for (const l of lexemes) for (const f of l?.requires ?? []) required.add(f);
  return required;
};

/**
 * What a lexeme's `on` says of the word it belongs to (ADR 0158, amended 2026-12-01: merging is order-free), read off
 * the finished word: its base's own values and those the other lexemes bring (`others`), never what this lexeme
 * brings itself. It takes the lexeme; refuses it (an `attach` error: another part of speech, a value other than the
 * one it merges onto, a feature it `lacks` that another lexeme brings); or waits for features the word has no value
 * for yet (`has`, `needs`, and `complete` while a requirement is unmet, counting what it brings itself), which are the
 * word's still to be met, never an error. Of several hosts (`or`), the first that takes it, else the first that waits.
 */
export type Verdict =
  | { readonly kind: "takes" }
  | { readonly kind: "refuses"; readonly error: RealiseError }
  | { readonly kind: "waits"; readonly features: readonly string[] };

const TAKES: Verdict = { kind: "takes" };

/** What one host's conditions say of the finished word (`verdictOf`); a phrase's word reads its host's phrase so (core `realisePhrase`). */
export const hostVerdict = (base: Lexeme, lexeme: Lexeme, c: MergeConditions, others: UdFeatures, word: UdFeatures, required: ReadonlySet<string>, blocking: boolean, ids: ReadonlySet<string> = new Set()): Verdict => {
  if (c.pos !== undefined && (base.pos === undefined || !c.pos.includes(base.pos))) return { kind: "refuses", error: { kind: "attach", lexeme: lexeme.id, pos: c.pos } };
  if (c.stored !== undefined && storesFor(base, lexeme, word, blocking) !== c.stored) return { kind: "refuses", error: { kind: "attach", lexeme: lexeme.id, stored: c.stored } };
  // Government by lexeme (#97): the host's base lists the word's base (yue 書 lists 本 under `classifiers`).
  if (c.listed !== undefined && !(base[c.listed] ?? []).some((id) => lexemeId(id) === lexemeId(lexeme.id))) return { kind: "refuses", error: { kind: "attach", lexeme: lexeme.id, listed: c.listed } };
  // A `lacks` names a feature another lexeme brings, or a lexeme the word has (`ids`: chg -dur never with -mu).
  if (c.lacks !== undefined && c.lacks.some((f) => (f.startsWith("lexeme:") ? ids.has(f) : others[f] !== undefined))) return { kind: "refuses", error: { kind: "attach", lexeme: lexeme.id, lacks: c.lacks } };
  const waits: string[] = [];
  for (const [f, v] of Object.entries(c.has ?? {})) {
    const value = others[f];
    if (value === undefined) waits.push(f);
    else if (!hasValues({ [f]: value }, { [f]: v })) return { kind: "refuses", error: { kind: "attach", lexeme: lexeme.id, has: c.has as UdFeatures } };
  }
  for (const f of c.needs ?? []) if (others[f] === undefined) waits.push(f);
  if (c.complete === true) for (const f of required) if (word[f] === undefined) waits.push(f);
  return waits.length === 0 ? TAKES : { kind: "waits", features: [...new Set(waits)] };
};

/** The host a lexeme merges by in a word: the first of its `on` and `or` that takes it, else the first that waits, else its `on`. */
const hostOf = (base: Lexeme, lexeme: Lexeme, others: UdFeatures, word: UdFeatures, required: ReadonlySet<string>, blocking = true, ids: ReadonlySet<string> = new Set()): { readonly host: MergeConditions; readonly verdict: Verdict } | undefined => {
  const on = lexeme.on;
  if (on === undefined) return undefined;
  const all = [on, ...(on.or ?? [])].map((host) => ({ host, verdict: hostVerdict(base, lexeme, host, others, word, required, blocking, ids) }));
  return all.find((h) => h.verdict.kind === "takes") ?? all.find((h) => h.verdict.kind === "waits") ?? all[0];
};

const verdictOf = (base: Lexeme, lexeme: Lexeme, others: UdFeatures, word: UdFeatures, required: ReadonlySet<string>, blocking: boolean, ids: ReadonlySet<string>): Verdict =>
  hostOf(base, lexeme, others, word, required, blocking, ids)?.verdict ?? TAKES;

/** The values of a word but those one of its lexemes brings: what that lexeme's `on` is read against. */
const othersOf = (cell: UdFeatures, by: Readonly<Record<string, string>>, lexeme: Lexeme): UdFeatures =>
  lexeme.realises === undefined ? cell : Object.fromEntries(Object.entries(cell).filter(([f]) => by[f] !== lexeme.id));

const outsideOf = new WeakMap<CompiledLanguage, Map<string, boolean>>();

/**
 * Whether the language writes a value of a feature outside a lexeme, on its base's category (ADR 0158, amended
 * 2026-12-01): some lexeme that brings the feature stands outside it there (states it, or its conditions on a host of
 * that category mention what the lexeme brings). A base's own values are innermost: a lexeme with such a feature
 * outside it cannot merge onto a base that has the feature of itself (es masc onto nos, whose number is its own: the
 * number is written outside the gender).
 */
const writtenOutside = (lang: CompiledLanguage, base: Lexeme, lexeme: Lexeme, feature: string): boolean => {
  if (lexeme.on === undefined || lexeme.realises === undefined) return false;
  let known = outsideOf.get(lang);
  if (known === undefined) {
    known = new Map();
    outsideOf.set(lang, known);
  }
  const key = `${base.pos ?? ""}\u0000${lexeme.id}\u0000${feature}`;
  const seen = known.get(key);
  if (seen !== undefined) return seen;
  const brings = Object.keys(lexeme.realises);
  const side = sideOf(lexeme);
  const found = [...lang.lexemes.values()].some((other) => {
    if (other === lexeme || other.on === undefined || other.realises?.[feature] === undefined || sideOf(other) !== side) return false;
    if (statesOutside(lexeme, other)) return false;
    if (statesOutside(other, lexeme)) return true;
    return [other.on, ...(other.on.or ?? [])].some(
      (c) => (c.pos === undefined || (base.pos !== undefined && c.pos.includes(base.pos))) && [...Object.keys(c.has ?? {}), ...(c.needs ?? [])].some((f) => brings.includes(f)),
    );
  });
  known.set(key, found);
  return found;
};

/** A word as its lexemes make it (ADR 0158): its values, what it requires, what is still to be met, and why not, where its lexemes cannot belong together. */
interface Assessed {
  /** The base's own values, its chosen ones and every value its lexemes bring. */
  readonly cell: UdFeatures;
  /** The values the lexemes bring, and which brought each. */
  readonly brought: Readonly<Record<string, string>>;
  readonly required: ReadonlySet<string>;
  /** What the word still lacks: its requirements no lexeme meets, then what a lexeme's `on` waits for. */
  readonly missing: readonly string[];
  /** Whether some lexeme's `on` waits (the word has not all it merges onto yet). */
  readonly waiting: boolean;
}

/**
 * A word assessed whole, whatever order its lexemes come in (ADR 0158, amended 2026-12-01): no value brought twice (by
 * two lexemes, or by a lexeme and the base of itself), then each lexeme's `on` read off the finished word (`verdictOf`)
 * and no own value of the base written outside it (`writtenOutside`), the first refusal an error. `lexemes`: the
 * word's lexemes but its base, as written (what they bring is read in that order); `checked`: the order their `on`s are
 * read in, so that of two that exclude each other the error names the one written outside. Last, the word is said where
 * every lexeme it is made of is said (ADR 0175): lexemes said in no register in common are `scope`, unless `unsaid`
 * asks for such words (`RealiseOptions.unsaid`).
 */
const assess = (
  lang: CompiledLanguage,
  base: Lexeme,
  chosen: UdFeatures,
  lexemes: readonly Lexeme[],
  checked: readonly Lexeme[] = lexemes,
  blocking = true,
  unsaid = false,
): Result<Assessed, RealiseError> => {
  const brought: Record<string, string> = {};
  const by: Record<string, string> = {};
  for (const lexeme of lexemes) {
    for (const [feature, value] of Object.entries(lexeme.realises ?? {})) {
      if (by[feature] !== undefined) return err({ kind: "twice", feature, lexemes: [by[feature], lexeme.id] });
      brought[feature] = value;
      by[feature] = lexeme.id;
    }
  }
  // The word's values are its base's own too (a noun's gender, a name's number): a lexeme may bring none of them again
  // (no feminine onto a feminine noun). One chosen on the base gives way to a lexeme's (apc's dual onto a singular).
  const own = lang.own.get(base.id) ?? base.feats ?? {};
  for (const f of Object.keys(brought)) if (own[f] !== undefined) return err({ kind: "twice", feature: f, lexemes: [base.id, by[f] as string] });
  const cell: UdFeatures = { ...own, ...chosen, ...brought };
  const required = requiredOf(lang, base, lexemes);
  const missing = [...required].filter((f) => cell[f] === undefined);
  let waiting = false;
  for (const lexeme of checked) {
    const ids = new Set([base.id, ...lexemes.filter((l) => l !== lexeme).map((l) => l.id)]);
    const verdict = verdictOf(base, lexeme, othersOf(cell, by, lexeme), cell, required, blocking, ids);
    if (verdict.kind === "refuses") return err(verdict.error);
    const inner = Object.keys(own).filter((f) => writtenOutside(lang, base, lexeme, f));
    if (inner.length > 0) return err({ kind: "attach", lexeme: lexeme.id, lacks: inner });
    if (verdict.kind === "waits") {
      waiting = true;
      for (const f of verdict.features) if (!missing.includes(f)) missing.push(f);
    }
  }
  // A word is said where every lexeme it is made of is said (ADR 0175): lexemes said in no register in common make none,
  // but where the forms a learner mixing registers builds are asked for (`RealiseOptions.unsaid`).
  const scoped = saidInNone(lang, [base, ...lexemes]);
  if (scoped !== undefined && !unsaid) return err({ kind: "scope", lexemes: scoped });
  // A word in a cell its base lacks (`cells`: a defective paradigm, #368), complete or not, is none of its words.
  if (!hasCell(base, cell)) return err({ kind: "no-rule", cell });
  return ok({ cell, brought, required, missing, waiting });
};

/**
 * Where a word's lexemes are said in no register in common (ADR 0175): those of them said in some registers only, which
 * share none. Undefined where the word is said in some register (each lexeme said everywhere, or one alone scoped).
 */
const saidInNone = (lang: CompiledLanguage, lexemes: readonly Lexeme[]): readonly string[] | undefined => {
  const scoped = lexemes.filter((l) => lang.saidIn.has(l.id));
  const [first, ...rest] = scoped.map((l) => lang.saidIn.get(l.id) ?? new Set<string>());
  if (first === undefined || rest.length === 0 || [...first].some((r) => rest.every((said) => said.has(r)))) return undefined;
  return scoped.map((l) => l.id);
};

/**
 * The features a lexeme's conditions mention in a word: those of the host it merges by there (`hostOf`), its `has`
 * and `needs`, and, where it asks the word `complete`, what the word requires.
 */
type Mentions = (lexeme: Lexeme) => ReadonlySet<string>;

/** What each lexeme of a word mentions (`Mentions`), the word made of its base, the values chosen on it and `lexemes`. */
const mentionsIn = (lang: CompiledLanguage, base: Lexeme, chosen: UdFeatures, lexemes: readonly (Lexeme | undefined)[]): Mentions => {
  const brought: Record<string, string> = {};
  const by: Record<string, string> = {};
  for (const l of lexemes) {
    for (const [f, v] of Object.entries(l?.realises ?? {})) {
      if (l === undefined || by[f] !== undefined) continue;
      brought[f] = v;
      by[f] = l.id;
    }
  }
  const cell: UdFeatures = { ...(lang.own.get(base.id) ?? base.feats ?? {}), ...chosen, ...brought };
  const required = requiredOf(lang, base, lexemes);
  const known = new Map<string, ReadonlySet<string>>();
  return (lexeme) => {
    let out = known.get(lexeme.id);
    if (out === undefined) {
      const host = hostOf(base, lexeme, othersOf(cell, by, lexeme), cell, required)?.host;
      const named = new Set<string>([...Object.keys(host?.has ?? {}), ...(host?.needs ?? []), ...(host?.complete === true ? required : [])]);
      out = named;
      known.set(lexeme.id, out);
    }
    return out;
  };
};

/** Whether a lexeme states it stands outside another (`on.outside`: the other's id, or a feature the other brings). */
const statesOutside = (lexeme: Lexeme, other: Lexeme): boolean =>
  (lexeme.on?.outside ?? []).some((x) => (x.startsWith("lexeme:") ? x === other.id : other.realises?.[x] !== undefined));

/**
 * Whether, on one side of the base, a lexeme is written outside another (ADR 0158, amended 2026-12-01): where its
 * conditions mention a feature the other brings (wayyiqtol `needs` Person: outside the person prefix; the perfect's
 * endings `has` Aspect=Perf: outside qatal; a lexeme onto the `complete` word: outside every lexeme that brings what
 * the word requires), unless the other states that it stands outside this one; or where it states so itself
 * (`on.outside`), which settles what its conditions do not.
 */
const isOutside = (lexeme: Lexeme | undefined, other: Lexeme | undefined, mentions: Mentions): boolean => {
  if (lexeme === undefined || other === undefined || lexeme === other) return false;
  if (statesOutside(lexeme, other)) return true;
  if (statesOutside(other, lexeme)) return false;
  const named = mentions(lexeme);
  return Object.keys(other.realises ?? {}).some((f) => named.has(f));
};

/**
 * The lexemes of one side of a base, nearest the base first, in the order they are written outward (ADR 0158,
 * amended 2026-12-01): each after every one it stands outside (`isOutside`), and otherwise as given. Where what
 * stands outside what goes round in a circle, the first given of them comes first.
 */
const arranged = <T>(items: readonly T[], lexemeOf: (item: T) => Lexeme | undefined, mentions: Mentions): T[] => {
  const rest = items.map((_, k) => k);
  const out: T[] = [];
  while (rest.length > 0) {
    const free = rest.findIndex((k) => !rest.some((j) => j !== k && isOutside(lexemeOf(items[k] as T), lexemeOf(items[j] as T), mentions)));
    const at = free < 0 ? 0 : free;
    out.push(items[rest[at] as number] as T);
    rest.splice(at, 1);
  }
  return out;
};

/** A lexeme's side of its base: the one its `on.at` names, after where it names none. */
const sideOf = (lexeme: Lexeme | undefined): "before" | "after" => (lexeme?.on?.at === "before" ? "before" : "after");

/**
 * The order a base's lexemes are written in, before and after it (ADR 0158, amended 2026-12-01: derived, never the
 * order they were added in): on each side outward from the base, each outside those it stands outside (`isOutside`);
 * where nothing settles it, as they were picked, read from the start of the word (arb wa- and sa-: wa picked first is
 * written first; after the base, the first picked nearer it). Each goes on the side its `on.at` names (after where it
 * names none).
 */
export const mergeOrder = (lang: CompiledLanguage, base: string, picked: readonly string[], feats: UdFeatures = {}): { readonly before: readonly string[]; readonly after: readonly string[] } => {
  const lexemeOf = (id: string): Lexeme | undefined => lang.lexemes.get(lexemeId(id));
  const baseLexeme = lexemeOf(base);
  const before = picked.filter((id) => sideOf(lexemeOf(id)) === "before").reverse();
  const after = picked.filter((id) => sideOf(lexemeOf(id)) === "after");
  if (baseLexeme === undefined) return { before: before.reverse(), after };
  const mentions = mentionsIn(lang, baseLexeme, feats, picked.map(lexemeOf));
  return { before: arranged(before, lexemeOf, mentions).reverse(), after: arranged(after, lexemeOf, mentions) };
};

/** A token's lexemes in the order they are written (`mergeOrder`'s), each kept on the side of its base it is written on. */
const inMergeOrder = (lang: CompiledLanguage, written: readonly WrittenLexeme[], baseAt: number): readonly WrittenLexeme[] => {
  const baseWritten = written[baseAt] as WrittenLexeme;
  const base = lang.lexemes.get(lexemeId(baseWritten.lexeme));
  if (base === undefined || written.length < 3) return written;
  const lexemeOf = (w: WrittenLexeme): Lexeme | undefined => lang.lexemes.get(lexemeId(w.lexeme));
  const mentions = mentionsIn(lang, base, baseWritten.feats ?? {}, written.filter((_, k) => k !== baseAt).map(lexemeOf));
  const before = arranged([...written.slice(0, baseAt)].reverse(), lexemeOf, mentions).reverse();
  const after = arranged(written.slice(baseAt + 1), lexemeOf, mentions);
  return [...before, baseWritten, ...after];
};

/** How many words the search for a completion (`mergeable`) may try for one request before it offers a lexeme unproved. */
const COMPLETION_BUDGET = 20_000;

/**
 * Of `candidates`, the lexemes that can belong to the word a base and its lexemes make (ADR 0158, amended 2026-12-01),
 * whatever was added first: those some completion of the word holds, the lexemes the token writes, the candidate and
 * others of the lexicon together refused by no lexeme's `on`, no value brought twice, nothing still to be met. The
 * token does not write them yet.
 */
export const mergeable = (lang: CompiledLanguage, base: string, feats: UdFeatures, written: readonly string[], candidates: readonly string[]): readonly string[] => {
  const baseLexeme = lang.lexemes.get(lexemeId(base));
  if (baseLexeme === undefined) return [];
  const pos = baseLexeme.pos;
  // What could fill a missing feature: a lexeme that brings values, onto some host of this part of speech.
  const pool = [...lang.lexemes.values()].filter(
    (l) => l.on !== undefined && l.realises !== undefined && [l.on, ...(l.on.or ?? [])].some((c) => c.pos === undefined || (pos !== undefined && c.pos.includes(pos))),
  );
  const known = new Map<string, boolean>();
  let budget = COMPLETION_BUDGET;
  const completes = (ids: readonly string[]): boolean => {
    const key = [...ids].sort().join(" ");
    const seen = known.get(key);
    if (seen !== undefined) return seen;
    const lexemes = ids.map((id) => lang.lexemes.get(id)).filter((l): l is Lexeme => l !== undefined);
    const word = assess(lang, baseLexeme, feats, lexemes);
    let found: boolean;
    if (!word.ok) found = false;
    else if (word.value.missing.length === 0) found = true;
    else if (--budget < 0) found = true;
    else {
      const feature = word.value.missing[0] as string;
      const cell = word.value.cell;
      found = pool.some((l) => !ids.includes(l.id) && l.realises?.[feature] !== undefined && Object.keys(l.realises).every((f) => cell[f] === undefined) && completes([...ids, l.id]));
    }
    known.set(key, found);
    return found;
  };
  const taken = written.map(lexemeId);
  return candidates.filter((id) => {
    const lexeme = lang.lexemes.get(lexemeId(id));
    return lexeme !== undefined && !taken.includes(lexeme.id) && completes([...taken, lexeme.id]);
  });
};

/**
 * The lexemes that, merged with a base, give it a cell (ADR 0158): the affixes whose values make
 * exactly the cell's values the base lacks of itself, each bringing values of the cell alone and none
 * brought twice, that all belong together (no `on` refuses or waits), in the order `mergeOrder` writes
 * them; the first such set found, trying the lexicon's lexemes in id order. A paradigm's cell, a
 * citation and a token's chosen values are realised so in a language that merges lexemes. Undefined
 * where no set gives the cell. `open` names features the cell leaves open: a lexeme bringing a value the cell asks for
 * may bring a value of one of them too, where the cell has none (a head marking what its subject brings: chg sizlär's
 * -siz, which also says Polite=Form, beside -lär). `unsaid`: the first set whose lexemes are said in no register in
 * common, which the merge otherwise refuses (ADR 0175: what a learner mixing registers builds), and none where the base
 * alone gives the cell.
 */
export const mergeFor = (
  lang: CompiledLanguage,
  base: string,
  cell: UdFeatures,
  options: Pick<RealiseOptions, "blocking" | "unsaid"> & { readonly open?: readonly string[] } = {},
): { readonly before: readonly string[]; readonly after: readonly string[] } | undefined => {
  const baseLexeme = lang.lexemes.get(lexemeId(base));
  if (baseLexeme === undefined) return undefined;
  const own = lang.own.get(baseLexeme.id) ?? baseLexeme.feats ?? {};
  const wanted = Object.fromEntries(Object.entries(cell).filter(([f, v]) => own[f] !== v)) as Record<string, string>;
  const unsaid = options.unsaid === true;
  if (Object.keys(wanted).length === 0) return unsaid ? undefined : { before: [], after: [] };
  const open = new Set((options.open ?? []).filter((f) => cell[f] === undefined && own[f] === undefined));
  const fits = (f: string, v: string): boolean => wanted[f] === v || (wanted[f] === undefined && open.has(f));
  const affixes = [...lang.lexemes.values()]
    .filter((l) => l.on !== undefined && l.realises !== undefined && Object.entries(l.realises).every(([f, v]) => fits(f, v)))
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const search = (left: readonly string[], chosen: readonly Lexeme[]): readonly Lexeme[] | undefined => {
    const feature = left[0];
    if (feature === undefined) {
      const word = assess(lang, baseLexeme, {}, chosen, chosen, options.blocking !== false, unsaid);
      return word.ok && !word.value.waiting && (!unsaid || saidInNone(lang, [baseLexeme, ...chosen]) !== undefined) ? chosen : undefined;
    }
    for (const affix of affixes) {
      const brings = Object.keys(affix.realises ?? {});
      if (!brings.includes(feature) || brings.some((f) => !left.includes(f) && !open.has(f))) continue;
      if (brings.some((f) => open.has(f) && chosen.some((c) => c.realises?.[f] !== undefined))) continue;
      const found = search(
        left.filter((f) => !brings.includes(f)),
        [...chosen, affix],
      );
      if (found !== undefined) return found;
    }
    return undefined;
  };
  const found = search(Object.keys(wanted).sort(), []);
  return found === undefined ? undefined : mergeOrder(lang, base, found.map((l) => l.id));
};

/** How many words the search for a base's paradigm (`paradigmMerges`) may try before it stops. */
const PARADIGM_BUDGET = 20_000;

/** A word a base makes with lexemes merged into it: those lexemes, in the order they are written, and its cell. */
export interface ParadigmMerge {
  readonly before: readonly string[];
  readonly after: readonly string[];
  readonly cell: UdFeatures;
}

/**
 * Every complete word the rules can make of a base by merging lexemes into it (ADR 0158): each set of lexemes that
 * bring values of its category's `dimensions` (language.yaml), merged onto it with no `on` refusing, no value brought
 * twice and nothing still to be met. Found from the bare base by filling what it still needs (`missing`), then from
 * each complete word by adding a lexeme that brings a value it has none of (a plural, a possessive, a negative) and
 * filling again. Lexemes that bring nothing (a clitic of its own) are left out: they make no cell. The words are
 * in the order found; `truncated` where the search stopped at its budget.
 */
export const paradigmMerges = (
  lang: CompiledLanguage,
  base: string,
  dimensions: readonly string[],
  budget = PARADIGM_BUDGET,
): { readonly merges: readonly ParadigmMerge[]; readonly truncated: boolean } => {
  const baseLexeme = lang.lexemes.get(lexemeId(base));
  if (baseLexeme === undefined) return { merges: [], truncated: false };
  const pos = baseLexeme.pos;
  const allowed = new Set(dimensions);
  const pool = [...lang.lexemes.values()]
    .filter(
      (l) =>
        l.on !== undefined &&
        l.realises !== undefined &&
        Object.keys(l.realises).length > 0 &&
        Object.keys(l.realises).every((f) => allowed.has(f)) &&
        [l.on, ...(l.on.or ?? [])].some((c) => c.pos === undefined || (pos !== undefined && c.pos.includes(pos))),
    )
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
  const seen = new Set<string>();
  const merges: ParadigmMerge[] = [];
  const found = new Set<string>();
  let left = budget;
  const visit = (chosen: readonly Lexeme[]): void => {
    const key = chosen.map((l) => l.id).sort().join(" ");
    if (seen.has(key)) return;
    seen.add(key);
    if (--left < 0) return;
    const word = assess(lang, baseLexeme, {}, chosen);
    if (!word.ok) return;
    const { cell, missing } = word.value;
    const fits = (l: Lexeme): boolean => !chosen.includes(l) && Object.keys(l.realises ?? {}).every((f) => cell[f] === undefined);
    if (missing.length > 0) {
      const feature = missing[0] as string;
      for (const l of pool) if (l.realises?.[feature] !== undefined && fits(l)) visit([...chosen, l]);
      return;
    }
    if (chosen.length > 0 && !found.has(key)) {
      found.add(key);
      const order = mergeOrder(lang, base, chosen.map((l) => l.id));
      merges.push({ before: order.before, after: order.after, cell });
    }
    for (const l of pool) if (fits(l)) visit([...chosen, l]);
  };
  visit([]);
  return { merges, truncated: left < 0 };
};

/** A stem choice tried first, then the choice it follows, where both name stem ids (a pattern's is its own). */
const fallingBackTo = (choice: StemChoice, before: StemChoice | undefined): StemChoice => {
  const ids = (c: StemChoice | undefined): readonly string[] | undefined => (c === undefined ? [] : typeof c === "string" ? [c] : Array.isArray(c) ? (c as readonly string[]) : undefined);
  const now = ids(choice);
  const then = ids(before);
  if (now === undefined || then === undefined || then.length === 0) return choice;
  return [...now, ...then.filter((id) => !now.includes(id))];
};

/**
 * What a token's lexemes make of its base (ADR 0158): its cell, the values its base chooses there with
 * every value its other lexemes bring (`realises`); the stem the last of them that selects one makes
 * the base take; and, in a language that merges lexemes (its `requires`), the checks of the merge:
 * each lexeme on the side its `on.at` names, the word assessed whole (`assess`: no value brought twice,
 * no `on` refusing), and what is still to be met (`missing`).
 */
const mergeOf = (
  lang: CompiledLanguage,
  written: readonly WrittenLexeme[],
  baseAt: number,
  blocking = true,
  unsaid = false,
): Result<{ readonly cell: UdFeatures; readonly merged?: Merged; readonly missing?: readonly string[] }, RealiseError> => {
  const base = written[baseAt] as WrittenLexeme;
  const baseLexeme = lang.lexemes.get(lexemeId(base.lexeme));
  // The last lexeme that selects a stem chooses it; where the base has no template of its ids, the choice of the one
  // before it stands (hbo's object suffixes: the stem before a suffix where the conjugation has one, else its own).
  let selects: StemChoice | undefined;
  for (const w of written) {
    const lexeme = lang.lexemes.get(lexemeId(w.lexeme));
    if (lexeme?.selects !== undefined) selects = fallingBackTo(lexeme.selects, selects);
  }
  const strict = lang.declared.requires !== undefined;
  if (!strict || baseLexeme === undefined) {
    const brought: Record<string, string> = {};
    for (let k = 0; k < written.length; k++) if (k !== baseAt) Object.assign(brought, lang.lexemes.get(lexemeId((written[k] as WrittenLexeme).lexeme))?.realises ?? {});
    if (Object.keys(brought).length === 0 && selects === undefined && !strict) return ok({ cell: { ...(base.feats ?? {}) } });
    return ok({ cell: { ...(base.feats ?? {}), ...brought }, merged: { brought, ...(selects !== undefined && { selects }) } });
  }
  const others: Lexeme[] = [];
  for (let k = 0; k < written.length; k++) {
    const lexeme = k === baseAt ? undefined : lang.lexemes.get(lexemeId((written[k] as WrittenLexeme).lexeme));
    if (lexeme === undefined) continue;
    const at = lexeme.on?.at;
    if (at !== undefined && (at === "before") !== k < baseAt) return err({ kind: "attach", lexeme: lexeme.id, at });
    others.push(lexeme);
  }
  // Outermost first: after the base from the word's end inward, then before it from the word's start inward.
  const outermost = [...written.slice(baseAt + 1).reverse(), ...written.slice(0, baseAt)].flatMap((w) => {
    const lexeme = lang.lexemes.get(lexemeId(w.lexeme));
    return lexeme === undefined ? [] : [lexeme];
  });
  const word = assess(lang, baseLexeme, base.feats ?? {}, others, outermost, blocking, unsaid);
  if (!word.ok) return word;
  const { cell, brought, required, missing } = word.value;
  return ok({ cell, merged: { brought, required, ...(selects !== undefined && { selects }) }, ...(missing.length > 0 && { missing }) });
};

/**
 * A word of its own in a token and the bound lexemes merged onto it (`ontoWordsOf`), as a word to merge: each lexeme on
 * the side of the word its `on.at` names, whatever its place in the token (merging is order-free), the word its base.
 */
const wordOnto = (lang: CompiledLanguage, given: readonly WrittenLexeme[], w: number, theirs: readonly number[]): { readonly word: readonly WrittenLexeme[]; readonly at: number } => {
  const before = theirs.filter((k) => lang.lexemes.get(lexemeId((given[k] as WrittenLexeme).lexeme))?.on?.at === "before");
  const after = theirs.filter((k) => !before.includes(k));
  return { word: [...before.map((k) => given[k] as WrittenLexeme), { ...(given[w] as WrittenLexeme), base: true }, ...after.map((k) => given[k] as WrittenLexeme)], at: before.length };
};

/**
 * In a language that merges lexemes, a token of several words (a base and words of their own written onto it: bar
 * afn, af with the article's n; geat's, the verb with the clitic 's; mr राहुलची, the genitive -ची on its owner): a
 * bound lexeme (an `on` and no part of speech of its own) may merge onto a word of its own in the token whose part of
 * speech its `on` (or an `on.or`) names, in place of the base's word: af + der + ms + acc, the gender and the case
 * the article's; rahul + obl.sg + ca + f + dir.sg, the second case -चा's. Order-free, as merging is (ADR 0158): every
 * way of sharing such lexemes among the base's word and those words is merged (`mergeOf`, each word as a base with its
 * lexemes), and the way taken is the one where every word merges, then the one that leaves the fewest values missing,
 * then the one that moves the fewest lexemes off the base's word (chg's cop.pl beside the copula -dur stays the
 * predicate's), then the one whose lexemes stand nearest their word on the side their `on.at` names (a tie the
 * lexicon does not settle). Each moved lexeme's place, to its word's; none where the base's word takes them all.
 */
const ontoWordsOf = (lang: CompiledLanguage, given: readonly WrittenLexeme[], baseAt: number, options: RealiseOptions = {}): ReadonlyMap<number, number> => {
  const lexemeAt = (k: number): Lexeme | undefined => lang.lexemes.get(lexemeId((given[k] as WrittenLexeme).lexeme));
  const words = given.flatMap((_, k) => (k !== baseAt && lexemeAt(k)?.pos !== undefined ? [k] : []));
  if (words.length === 0) return new Map();
  // Each bound lexeme with the words of their own it may merge onto.
  const hostsOf = new Map<number, readonly number[]>();
  for (let k = 0; k < given.length; k++) {
    const lexeme = k === baseAt ? undefined : lexemeAt(k);
    if (lexeme?.on === undefined || lexeme.pos !== undefined) continue;
    const conditions = [lexeme.on, ...(lexeme.on.or ?? [])];
    const hosts = words.filter((j) => {
      const pos = lexemeAt(j)?.pos;
      return pos !== undefined && conditions.some((c) => c.pos?.includes(pos) === true);
    });
    if (hosts.length > 0) hostsOf.set(k, hosts);
  }
  if (hostsOf.size === 0 || hostsOf.size > 6) return new Map();
  const movable = [...hostsOf.keys()];
  const blocking = options.blocking !== false;
  const unsaid = options.unsaid === true;
  const baseWord = (moved: ReadonlySet<number>) => {
    const places = given.flatMap((_, k) => (moved.has(k) ? [] : [k]));
    return mergeOf(lang, places.map((k) => given[k] as WrittenLexeme), places.indexOf(baseAt), blocking, unsaid);
  };
  /** How far a lexeme stands from its word, on the side its `on.at` names (a lexeme on the other side, farther). */
  const distance = (k: number, w: number): number => {
    const side = lexemeAt(k)?.on?.at === "before" ? w - k : k - w;
    return side > 0 ? side : given.length - side;
  };
  let best: { readonly onto: ReadonlyMap<number, number>; readonly score: readonly number[] } | undefined;
  const choose = (i: number, onto: Map<number, number>): void => {
    if (i < movable.length) {
      const k = movable[i] as number;
      choose(i + 1, onto);
      for (const w of hostsOf.get(k) ?? []) {
        onto.set(k, w);
        choose(i + 1, onto);
        onto.delete(k);
      }
      return;
    }
    if (onto.size === 0) return;
    const base = baseWord(new Set(onto.keys()));
    if (!base.ok) return;
    let missing = base.value.missing?.length ?? 0;
    for (const w of new Set(onto.values())) {
      const { word, at } = wordOnto(lang, given, w, [...onto].flatMap(([k, h]) => (h === w ? [k] : [])));
      const merged = mergeOf(lang, word, at, blocking, unsaid);
      if (!merged.ok) return;
      missing += merged.value.missing?.length ?? 0;
    }
    const score = [missing, onto.size, [...onto].reduce((sum, [k, w]) => sum + distance(k, w), 0)];
    const j = best === undefined ? -1 : score.findIndex((x, n) => x !== best?.score[n]);
    if (best === undefined || (j >= 0 && (score[j] as number) < (best.score[j] as number))) best = { onto: new Map(onto), score };
  };
  choose(0, new Map());
  if (best === undefined) return new Map();
  // Moving nothing beats every way that moves something and leaves as much missing or more.
  const whole = baseWord(new Set());
  if (whole.ok && (whole.value.missing?.length ?? 0) <= (best.score[0] as number)) return new Map();
  return best.onto;
};

/**
 * Where each lexeme of a token merges (`ontoWordsOf`): for each place, the place of the word of its own it merges onto,
 * or undefined where it is the base's (or a word itself). What the compiler folds a token by (core-cli `token-hosts`).
 */
export const tokenHosts = (lang: CompiledLanguage, given: readonly WrittenLexeme[], options: RealiseOptions = {}): readonly (number | undefined)[] => {
  const baseAt = given.findIndex((w) => w.base === true);
  const onto = lang.declared.requires === undefined || given.length < 3 || baseAt < 0 ? new Map<number, number>() : ontoWordsOf(lang, given, baseAt, options);
  return given.map((_, k) => onto.get(k));
};

/**
 * A token whose words of their own take bound lexemes (`ontoWordsOf`): each such word merged with its lexemes as a base
 * is (`mergeOf`: what it requires, what it is refused), standing in the values they bring, then the token realised with
 * those lexemes in their word; they write nothing apart from it (the word is realised in its cell: ची is -चा's form for
 * a feminine owned thing). A word of its own that merges onto nothing (no `on`: bar's 's) stands outside the lexemes
 * the base's word takes on its side, as it is written. Its `morphs` list them unwritten beside their word, its
 * `missing` what any word lacks.
 */
const ontoWords = (lang: CompiledLanguage, given: readonly WrittenLexeme[], onto: ReadonlyMap<number, number>, options: RealiseOptions): Result<Realisation, RealiseError> => {
  const words = new Map<number, WrittenLexeme>();
  const missing: string[] = [];
  const theirs = (w: number): number[] => [...onto].flatMap(([k, h]) => (h === w ? [k] : []));
  for (const w of new Set(onto.values())) {
    const { word, at } = wordOnto(lang, given, w, theirs(w));
    const merging = mergeOf(lang, word, at, options.blocking !== false, options.unsaid === true);
    if (!merging.ok) return merging;
    missing.push(...(merging.value.missing ?? []));
    const own = given[w] as WrittenLexeme;
    words.set(w, { lexeme: own.lexeme, feats: { ...(own.feats ?? {}), ...(merging.value.merged?.brought ?? {}) } });
  }
  const baseAt = given.findIndex((g) => g.base === true);
  const kept = given.flatMap((_, k) => (onto.has(k) ? [] : [k]));
  const unmerging = (k: number): boolean => words.has(k) && lang.lexemes.get(lexemeId((given[k] as WrittenLexeme).lexeme))?.on === undefined;
  const side = (places: readonly number[], outer: "start" | "end"): number[] => {
    const inner = places.filter((k) => !unmerging(k));
    const outside = places.filter(unmerging);
    return outer === "start" ? [...outside, ...inner] : [...inner, ...outside];
  };
  const order = [...side(kept.filter((k) => k < baseAt), "start"), baseAt, ...side(kept.filter((k) => k > baseAt), "end")];
  const made = realiseToken(
    lang,
    order.map((k) => words.get(k) ?? (given[k] as WrittenLexeme)),
    options,
  );
  if (!made.ok) return made;
  let morphs = made.value.morphs;
  if (morphs !== undefined) {
    const spliced: Morph[] = [];
    const placed = new Set<number>();
    const before = (k: number): boolean => lang.lexemes.get(lexemeId((given[k] as WrittenLexeme).lexeme))?.on?.at === "before";
    const unwritten = (places: readonly number[]): Morph[] => places.map((k) => ({ lexeme: lexemeId((given[k] as WrittenLexeme).lexeme), written: false }));
    for (const m of morphs) {
      const w = [...words.keys()].find((k) => !placed.has(k) && lexemeId((given[k] as WrittenLexeme).lexeme) === m.lexeme);
      if (w === undefined) {
        spliced.push(m);
        continue;
      }
      placed.add(w);
      spliced.push(...unwritten(theirs(w).filter(before)), m, ...unwritten(theirs(w).filter((k) => !before(k))));
    }
    morphs = spliced;
  }
  const lacking = [...new Set([...(made.value.missing ?? []), ...missing])];
  return ok({ ...made.value, ...(morphs !== undefined && { morphs }), ...(lacking.length > 0 && { missing: lacking }) });
};

/**
 * A token realised: its base lexeme in its cell, the token's other lexemes in their allomorphs, each
 * joined at a boundary, then the rewrite rules over the whole. Allomorphs are chosen twice over, so
 * each sees the others' choices: the lexemes after the base by what they follow and what stands after
 * them; the base's own form (where no rule made it) by what follows it in the token, or by the next
 * word (`options.next`) where nothing does; the lexemes before it, nearest first, by what they stand
 * before and follow; each of them also of the token's base (its cell; its lexeme, for a lexeme after
 * it: hbo's suffixed pronouns by their noun's number, -nî after a verb). A form of the base with
 * `before` holds where what follows it in the token, each lexeme in its own form, holds that (a stem
 * before a suffixed pronoun). Free allomorphs are never chosen: each one whose conditions hold where the
 * chosen forms put it gives the token an alternative (`alternatives`), every combination of them,
 * the token's other allomorphs chosen again around it (a scribe's ay- for eyt- takes -di, not -ti).
 * A lexeme beside the base that the token gives values, and that has no allomorph to choose, is
 * realised in them as a word of its own (es buscarlos: lo in the plural). A token of several lexemes,
 * none of them marked its base, is a token of equals (`equals`). In a language that merges lexemes (ADR 0158, amended
 * 2026-12-01) the order a token lists them in does not matter: each side of its base is written in the order
 * `mergeOrder` derives, ties as listed.
 */
/**
 * Where a realised form's stress falls, in syllables from its end (0: the last), by the notation's `stress` as the stress
 * rule reads it (its marks, else the last syllable); undefined for a language that states none, or a form with no
 * nucleus (#341).
 */
export const stressFromEnd = (lang: CompiledLanguage, form: string): number | undefined =>
  lang.stress === undefined ? undefined : syllablesAfterStress(placeStress(unitsOf(form.normalize("NFC")), lang.stress).units, lang.stress);

export const realiseToken = (lang: CompiledLanguage, given: readonly WrittenLexeme[], options: RealiseOptions = {}): Result<Realisation, RealiseError> => {
  const baseAt = given.length === 1 ? 0 : given.findIndex((w) => w.base === true);
  if (baseAt < 0) return given.length > 1 && options.word === undefined ? equals(lang, given, options) : err({ kind: "no-rule", cell: {} });
  const phrase = lang.lexemes.get(lexemeId((given[baseAt] as WrittenLexeme).lexeme));
  const parts = phrase === undefined ? undefined : lang.composites.get(phrase.id)?.phrase;
  if (phrase !== undefined && parts !== undefined) return phraseOfParts(lang, given, baseAt, phrase, parts, options);
  // A composite (ADR 0170: its parts merged) whose token lists all of its parts but one (apc's teens list -3sh, issue
  // #123) is that one part merged with the token's lexemes: what the token lists is chosen where the word stands (-3shar
  // before a noun), as a phrase's affixes are (`phraseOfParts`). What the realisation names is the composite's. Not a
  // composite that stores a form its parts do not give (chg näččä, ne + -čä, its č doubled: issue #263): its parts no
  // longer make it, so it merges as any lexeme with a form does.
  const madeOf = phrase?.lexemes?.map(lexemeId);
  const storesForm = phrase !== undefined && (lang.composites.get(phrase.id)?.findings ?? []).some((f) => f.kind === "override" && f.field === "form");
  if (phrase !== undefined && madeOf !== undefined && given.length > 1 && !storesForm) {
    const listed = new Set(given.flatMap((w, k) => (k === baseAt ? [] : [lexemeId(w.lexeme)])));
    const rest = madeOf.filter((id) => !listed.has(id));
    const [part] = rest;
    if (part !== undefined && rest.length === 1 && rest.length < madeOf.length) {
      const got = realiseToken(lang, given.map((w, k) => (k === baseAt ? { ...w, lexeme: part } : w)), options);
      if (!got.ok || got.value.morphs === undefined) return got;
      return ok({ ...got.value, morphs: got.value.morphs.map((m) => (m.lexeme === part ? { ...m, lexeme: phrase.id } : m)) });
    }
  }
  if (lang.declared.requires !== undefined && given.length > 2) {
    const onto = ontoWordsOf(lang, given, baseAt, options);
    if (onto.size > 0) return ontoWords(lang, given, onto, options);
  }
  const written = lang.declared.requires === undefined ? given : inMergeOrder(lang, given, baseAt);
  const base = written[baseAt] as WrittenLexeme;
  // What follows the base in the token, each lexeme in its own form, for a form of the base with
  // `before` (a stem before a suffixed pronoun): asked only of a base that has one. In a language that
  // merges lexemes, past the lexemes the form covers (`Following`).
  let following: Following | undefined;
  if ((lang.lexemes.get(lexemeId(base.lexeme))?.forms ?? []).some((f) => f.before !== undefined)) {
    const pieces: { readonly units: readonly Unit[]; readonly realises: UdFeatures | undefined }[] = [];
    for (let k = baseAt + 1; k < written.length; k++) {
      const lx = lang.lexemes.get(lexemeId((written[k] as WrittenLexeme).lexeme));
      const f = lx === undefined ? undefined : allomorphOf(lang, lx, [], []);
      if (f === undefined) {
        // A merging lexeme with no form of its own here (hbo's pl: the noun's stored plural stands for it) writes
        // nothing a form's `before` reads.
        if (lx?.on === undefined) break;
        pieces.push({ units: [], realises: lx.realises });
        continue;
      }
      pieces.push({ units: unitsOf(f), realises: lx?.realises });
    }
    const strict = lang.declared.requires !== undefined;
    following = (feats) => {
      let units: readonly Unit[] = [];
      for (const p of pieces) {
        const brings = Object.keys(p.realises ?? {});
        if (strict && feats !== undefined && brings.length > 0 && brings.every((f) => feats[f] !== undefined)) continue;
        units = units.length === 0 ? p.units : join(lang, units, p.units, "suffix");
      }
      return units;
    };
  }
  const merging = mergeOf(lang, written, baseAt, options.blocking !== false, options.unsaid === true);
  if (!merging.ok) return merging;
  const built = build(lang, base.lexeme, merging.value.cell, options, following, undefined, merging.value.merged);
  if (!built.ok) return built;
  let baseUnits = built.value.units;
  if (options.word !== undefined && built.value.ofWord !== true) {
    const words = wordsOf(baseUnits);
    const word = words[options.word];
    if (word === undefined) return err({ kind: "form", lexeme: base.lexeme });
    baseUnits = word;
  } else if (wordsOf(baseUnits).length > 1 && written.length > 1) return err({ kind: "form", lexeme: base.lexeme });
  const lexemes: Lexeme[] = [];
  for (const w of written) {
    const lexeme = lang.lexemes.get(lexemeId(w.lexeme));
    if (lexeme === undefined) return err({ kind: "unknown-lexeme", lexeme: w.lexeme });
    lexemes.push(lexeme);
  }
  const nextLexeme = options.next === undefined ? undefined : lang.lexemes.get(lexemeId(options.next));
  const next: NextWord | undefined =
    nextLexeme === undefined && options.nextText === undefined ? undefined : { ...(nextLexeme !== undefined && { lexeme: nextLexeme }), ...(options.nextText !== undefined && { units: unitsOf(options.nextText.normalize("NFC")) }) };
  // A word the token writes beside its base, given values there and with no allomorph to choose
  // (es buscarlos: lo in the plural), is realised in them as a word of its own, then joined.
  const partOptions: RealiseOptions = {
    ...(options.blocking !== undefined && { blocking: options.blocking }),
    ...(options.spellings !== undefined && { spellings: options.spellings }),
    ...(options.pinned !== undefined && { pinned: options.pinned }),
  };
  const own: (readonly Unit[] | undefined)[] = [];
  const ownSteps: Step[] = [];
  for (let k = 0; k < written.length; k++) {
    const lexeme = lexemes[k] as Lexeme;
    const feats = (written[k] as WrittenLexeme).feats ?? {};
    if (k === baseAt || sizeOf(feats) === 0 || lexeme.pos === undefined || (lexeme.allomorphs ?? []).some((a) => a.form !== undefined)) {
      own.push(undefined);
      continue;
    }
    const made = realise(lang, lexeme.id, feats, partOptions);
    if (!made.ok) return made;
    own.push(unitsOf(made.value.form));
    ownSteps.push(...made.value.steps);
  }
  // A lexeme whose values a whole form of the base covers is in that form (a broken plural): it writes nothing of its own.
  const covered = new Set(built.value.covers ?? []);
  const coveredAt = (k: number): boolean => {
    const realises = (lexemes[k] as Lexeme).realises;
    return k !== baseAt && covered.size > 0 && realises !== undefined && Object.keys(realises).every((f) => covered.has(f));
  };
  // Each lexeme's form, first with no context.
  const initial: (readonly Unit[])[] = [];
  for (let k = 0; k < written.length; k++) {
    if (k === baseAt) {
      initial.push(baseUnits);
      continue;
    }
    const realised = own[k];
    if (realised !== undefined) {
      initial.push(realised);
      continue;
    }
    if (coveredAt(k)) {
      initial.push([]);
      continue;
    }
    // A first guess, with no context: a lexeme whose every allomorph is chosen by its context (bar's plural by its
    // noun's class) starts with nothing, and `choose` finds its form or refuses it.
    const f = allomorphOf(lang, lexemes[k] as Lexeme, [], []);
    if (f === undefined) {
      // A lexeme each of whose forms is chosen by what stands beside it (hbo's cons: a zero after a noun whose
      // construct is its absolute; bar's plural by its noun's class) is chosen with the others, below.
      const allomorphs = (lexemes[k] as Lexeme).allomorphs ?? [];
      if (allomorphs.some((a) => (a.form !== undefined && a.free !== true) || conditioned(a))) {
        initial.push([]);
        continue;
      }
      return err({ kind: "form", lexeme: (lexemes[k] as Lexeme).id });
    }
    initial.push(unitsOf(f));
  }
  /** Whether the lexeme at place k is a clitic: its join to its neighbour toward the base is `=`. */
  const clitic = (k: number): boolean => lexemes[k]?.clitic === true;
  const joinedIn = (pieces: readonly (readonly Unit[])[], from: number, to: number): readonly Unit[] => {
    let units: readonly Unit[] = [];
    for (let k = from; k < to; k++) units = units.length === 0 ? (pieces[k] as readonly Unit[]) : join(lang, units, pieces[k] as readonly Unit[], k <= baseAt ? "prefix" : "suffix", k <= baseAt ? clitic(k - 1) : clitic(k));
    return units;
  };
  const baseLexeme = lexemes[baseAt] as Lexeme;
  const cell = merging.value.cell;
  const present: ReadonlySet<string> = new Set(lexemes.map((l) => l.id));
  const ownBase = !built.value.whole && built.value.steps.length === 0 && options.word === undefined && choosesByFollowing(baseLexeme);
  /**
   * What stands after place k in the token: the next piece that writes something (a zero writes nothing, so what follows
   * it is what follows: chg's šajarahʾ before nom ∅ and the ezafe), or the next word's base where none does.
   */
  const after = (pieces: readonly (readonly Unit[])[], k: number): { readonly units: readonly Unit[]; readonly next: NextWord | undefined } => {
    for (let j = k + 1; j < written.length; j++) if ((pieces[j] as readonly Unit[]).length > 0) return { units: pieces[j] as readonly Unit[], next: undefined };
    return { units: [], next };
  };
  /**
   * Every place's allomorph chosen by its conditions, twice over, but the places `fixed` keeps (a free variant's);
   * with the part before the base of each circumfix chosen (`around`: bar's participle g-…-t).
   */
  const choose = (
    start: readonly (readonly Unit[])[],
    fixed: ReadonlySet<number>,
  ): Result<{ readonly pieces: readonly (readonly Unit[])[]; readonly around: readonly (readonly Unit[])[]; readonly picked: readonly (Allomorph | undefined)[] }, RealiseError> => {
    const pieces = [...start];
    const around: (readonly Unit[])[] = start.map(() => []);
    const picked: (Allomorph | undefined)[] = start.map(() => undefined);
    for (let pass = 0; pass < 2; pass++) {
      for (let k = baseAt + 1; k < written.length; k++) {
        if (fixed.has(k) || own[k] !== undefined || coveredAt(k)) continue;
        const a = after(pieces, k);
        const of: TokenBase = { lexeme: baseLexeme, cell, lexemes: present, blocking: options.blocking ?? true, of: baseLexeme, ...(options.context !== undefined && { contexts: options.context }) };
        const f = allomorphOf(lang, lexemes[k] as Lexeme, joinedIn(pieces, 0, k), a.units, a.next, of);
        if (f === undefined) return err({ kind: "form", lexeme: (lexemes[k] as Lexeme).id });
        picked[k] = chosenAllomorph(lang, lexemes[k] as Lexeme, joinedIn(pieces, 0, k), a.units, a.next, of);
        pieces[k] = unitsOf(f);
        around[k] = prefixOf(lang, lexemes[k] as Lexeme, joinedIn(pieces, 0, k), a.units, a.next, of);
      }
      // The base's own form chosen by what follows (bad- before -na; 7da3shar before a noun).
      if (ownBase && !fixed.has(baseAt)) {
        const a = after(pieces, baseAt);
        const f = allomorphOf(lang, baseLexeme, [], a.units, a.next, { cell, lexemes: present, of: baseLexeme, ...(options.context !== undefined && { contexts: options.context }) });
        if (f !== undefined) pieces[baseAt] = unitsOf(f);
        if (f !== undefined) picked[baseAt] = chosenAllomorph(lang, baseLexeme, [], a.units, a.next, { cell, lexemes: present, of: baseLexeme, ...(options.context !== undefined && { contexts: options.context }) });
      }
      for (let k = baseAt - 1; k >= 0; k--) {
        if (fixed.has(k) || own[k] !== undefined || coveredAt(k)) continue;
        // A prefix's `before` reads the base it stands before (`ahead`).
        const of: TokenBase = { cell, lexemes: present, of: baseLexeme, ahead: baseLexeme, blocking: options.blocking ?? true, ...(options.context !== undefined && { contexts: options.context }) };
        const f = allomorphOf(lang, lexemes[k] as Lexeme, joinedIn(pieces, 0, k), joinedIn(pieces, k + 1, written.length), undefined, of);
        if (f === undefined) return err({ kind: "form", lexeme: (lexemes[k] as Lexeme).id });
        picked[k] = chosenAllomorph(lang, lexemes[k] as Lexeme, joinedIn(pieces, 0, k), joinedIn(pieces, k + 1, written.length), undefined, of);
        pieces[k] = unitsOf(f);
      }
    }
    return ok({ pieces, around, picked });
  };
  const settled = choose(initial, new Set());
  if (!settled.ok) return settled;
  const forms = settled.value.pieces;
  // Joined: the base and what follows it, each circumfix's part before the base as its lexeme merges, then each
  // lexeme before it, nearest first; then the rewrites.
  // A reduplication's piece (`copy`): the word made inside it, then its form (the hyphen) before it, or after it.
  const copied = (picked: readonly (Allomorph | undefined)[], k: number, piece: readonly Unit[], inner: readonly Unit[]): readonly Unit[] =>
    picked[k]?.copy !== true ? piece : k < baseAt ? [...inner, ...piece] : [...piece, ...inner];
  const assemble = (pieces: readonly (readonly Unit[])[], around: readonly (readonly Unit[])[], picked: readonly (Allomorph | undefined)[]): readonly Unit[] => {
    let units = pieces[baseAt] as readonly Unit[];
    for (let k = baseAt + 1; k < written.length; k++) {
      units = join(lang, units, copied(picked, k, pieces[k] as readonly Unit[], units), "suffix", clitic(k));
      if ((around[k]?.length ?? 0) > 0) units = join(lang, around[k] as readonly Unit[], units, "prefix", clitic(k));
    }
    for (let k = baseAt - 1; k >= 0; k--) units = join(lang, copied(picked, k, pieces[k] as readonly Unit[], units), units, "prefix", clitic(k));
    return units;
  };
  // A whole form from blocking is final where nothing is joined to it: no rule runs over it, as over a lexeme alone. In
  // a language that merges lexemes, its token's other lexemes may all write nothing here (the zeros and the lexemes it
  // covers: hbo's אֱכֹל, akhal with inf), and nothing is joined either.
  const alone = (pieces: readonly (readonly Unit[])[], around: readonly (readonly Unit[])[]): boolean =>
    written.length === 1 || (lang.declared.requires !== undefined && pieces.every((p, k) => k === baseAt || p.length === 0) && around.every((a) => a.length === 0));
  const finish = (pieces: readonly (readonly Unit[])[], around: readonly (readonly Unit[])[], picked: readonly (Allomorph | undefined)[]): { readonly units: readonly Unit[]; readonly steps: readonly Step[] } => {
    const units = assemble(pieces, around, picked);
    if (built.value.whole && alone(pieces, around)) return { units, steps: built.value.steps };
    const rewritten = rewrite(lang, units, built.value.lexeme, cell, options.blocking ?? true, options.context, present);
    return { units: rewritten.units, steps: [...built.value.steps, ...ownSteps, ...rewritten.steps] };
  };
  const chosen = finish(forms, settled.value.around, settled.value.picked);
  const morphs = written.length > 1 ? morphsOf(written, forms, settled.value.around, baseAt, textOf(chosen.units)) : undefined;
  // The allomorph each place chose, where its lexeme had more than one to choose among (ADR 0172's atoms).
  const allomorphs = settled.value.picked.flatMap((a, k) => (a !== undefined && choosable(lexemes[k] as Lexeme).length > 1 ? [allomorphAtom(lexemes[k] as Lexeme, a)] : []));
  // And the pattern each stands for, where its atom is chosen by class (lesson coverage counts per pattern).
  const patterns = settled.value.picked.flatMap((a, k) => {
    if (a === undefined || choosable(lexemes[k] as Lexeme).length <= 1) return [];
    const pattern = allomorphPattern(lexemes[k] as Lexeme, a);
    return pattern === undefined ? [] : [{ atom: allomorphAtom(lexemes[k] as Lexeme, a), pattern }];
  });
  const made: Realisation = {
    ...realisation(built.value, chosen.units, chosen.steps),
    ...(allomorphs !== undefined && allomorphs.length > 0 && { allomorphs }),
    ...(patterns !== undefined && patterns.length > 0 && { patterns }),
    ...(morphs !== undefined && { morphs }),
    ...(merging.value.missing !== undefined && { missing: merging.value.missing }),
    ...(lang.declared.requires !== undefined && { feats: cell }),
    // A lexeme merged with the base that writes letters here, chooses its stem, or stands in a zero beside forms
    // it writes elsewhere (apc's -e on an invariable akbar): the word is inflected (a paradigm's cell says
    // something), though no rewrite ran. A zero that is only ever a zero and chooses nothing says nothing (a
    // noun's singular, its plural).
    ...(lexemes.some((l, k) => k !== baseAt && l.on !== undefined && ((forms[k]?.length ?? 0) > 0 || l.selects !== undefined || writesSomewhere(l))) && { inflected: true as const }),
  };
  // Free variants: at each place, a free allomorph whose conditions hold where the chosen forms put it
  // (the base's only where its form is its own, no rule having made it).
  const ownForm = !built.value.whole && built.value.steps.length === 0 && options.word === undefined;
  const places = forms.map((f, k): readonly (readonly Unit[])[] => {
    if (k === baseAt && !ownForm) return [];
    const preceding = k === baseAt ? [] : joinedIn(forms, 0, k);
    const a = after(forms, k);
    const following = k < baseAt ? joinedIn(forms, k + 1, written.length) : a.units;
    const nextWord = k >= baseAt ? a.next : undefined;
    // The token's base, as `choose` gives it to each place.
    const of: TokenBase =
      k > baseAt
        ? { lexeme: baseLexeme, cell, lexemes: present, blocking: options.blocking ?? true, of: baseLexeme, ...(options.context !== undefined && { contexts: options.context }) }
        : { cell, lexemes: present, of: baseLexeme, ...(k < baseAt && { ahead: baseLexeme, blocking: options.blocking ?? true }), ...(options.context !== undefined && { contexts: options.context }) };
    return freeOf(lang, lexemes[k] as Lexeme, preceding, following, nextWord, of)
      .map(unitsOf)
      .filter((u) => textOf(u) !== textOf(f));
  });
  if (places.every((p) => p.length === 0)) return ok(made);
  // Every choice at every place, the chosen forms first (undefined: the place is chosen by its
  // conditions around the free ones, as the language would); past VARIANTS the later places keep theirs.
  let picks: (readonly Unit[] | undefined)[][] = [forms.map(() => undefined)];
  places.forEach((extra, k) => {
    if (extra.length === 0) return;
    const grown: (readonly Unit[] | undefined)[][] = [];
    for (const pick of picks) {
      for (const choice of [undefined, ...extra]) if (grown.length < VARIANTS) grown.push(pick.map((u, i) => (i === k ? choice : u)));
    }
    picks = grown;
  });
  const seen = new Set([made.form]);
  const alternatives: { readonly form: string; readonly steps: readonly Step[] }[] = [];
  for (const pick of picks.slice(1)) {
    const fixed = new Set(pick.flatMap((u, k) => (u === undefined ? [] : [k])));
    const around = choose(
      forms.map((f, k) => pick[k] ?? f),
      fixed,
    );
    if (!around.ok) continue;
    const variant = finish(around.value.pieces, around.value.around, around.value.picked);
    const form = textOf(variant.units);
    if (seen.has(form)) continue;
    seen.add(form);
    alternatives.push({ form, steps: variant.steps });
  }
  return ok(alternatives.length === 0 ? made : { ...made, alternatives });
};

/**
 * A token's lexemes as the pieces of its form, left to right (`Realisation.morphs`): those before the base, nearest
 * last; each circumfix's part before the base, the outermost first; the base; those after it. Undefined where the
 * lexemes that write letters are not as many as the pieces the form's boundaries part.
 */
const morphsOf = (written: readonly WrittenLexeme[], pieces: readonly (readonly Unit[])[], around: readonly (readonly Unit[])[], baseAt: number, form: string): readonly Morph[] | undefined => {
  const out: Morph[] = [];
  const at = (k: number, units: readonly Unit[]): void => {
    out.push({ lexeme: lexemeId((written[k] as WrittenLexeme).lexeme), written: units.length > 0 });
  };
  for (let k = 0; k < baseAt; k++) at(k, pieces[k] as readonly Unit[]);
  for (let k = written.length - 1; k > baseAt; k--) if ((around[k]?.length ?? 0) > 0) at(k, around[k] as readonly Unit[]);
  for (let k = baseAt; k < written.length; k++) at(k, pieces[k] as readonly Unit[]);
  // The joins, in the form's order: a clitic's `=`, an affix's `+`.
  const joins = Array.from(form.matchAll(/[+=]/gu), (m) => m[0]);
  const parts = form.split(/[+=]/u);
  const writes = out.filter((m) => m.written).length;
  if (parts.filter((p) => p !== "").length !== writes) {
    // A piece the rewrites emptied (hbo's energic nun gone into the suffix's first letter) writes nothing: where the
    // form's parts, empty ones too, stand one to a piece written before the rewrites, those whose part is empty are not.
    if (parts.length !== writes) return undefined;
    let k = 0;
    for (let i = 0; i < out.length; i++) {
      const m = out[i] as Morph;
      if (m.written && parts[k++] === "") out[i] = { ...m, written: false };
    }
  }
  // Each written piece takes the join before it; an empty part (a base that writes nothing here: es ir in ido) passes its join on.
  let piece = 0;
  let join: string | undefined;
  const clitics: boolean[] = [];
  for (let i = 0; i < parts.length; i++) {
    if (i > 0) join = joins[i - 1];
    if ((parts[i] as string) === "") continue;
    clitics[piece++] = join === "=";
    join = undefined;
  }
  piece = 0;
  return out.map((m) => (m.written && clitics[piece++] === true ? { ...m, clitic: true as const } : m));
};

/** A lexeme realised in each of `cells`. */
export const paradigm = (lang: CompiledLanguage, lexeme: string, cells: readonly UdFeatures[], options: RealiseOptions = {}): readonly Realised[] =>
  cells.map((cell) => ({ cell, result: realise(lang, lexeme, cell, options) }));
