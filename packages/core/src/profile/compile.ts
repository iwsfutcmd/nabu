/**
 * Profile compiler: an OrthographyProfile plus the data it refers to (tables,
 * keyboard layout, numbering systems) becomes a set of pure functions the
 * matcher uses. Data is passed in, never imported or fetched, so core stays
 * pure; the Node loader (core-cli) and the client both resolve it.
 */
import type { DataTable, FormCondition, KeyboardLayout, OrthographyProfile, Policy } from "@nabu/schema";
import { compileJoin, type CompiledJoin } from "../match/join.ts";
import type { OptionalBefore } from "../match/pronounce.ts";
import { compileNormalizer, literalMap, type StepFn } from "../normalize/steps.ts";
import { err, ok, type Result } from "../result.ts";
import { compileProjection, type Projection } from "katantra";
import { orthographyOf } from "./orthography.ts";
import { readingScheme } from "./schemes.ts";
import { asciiLowercase } from "../text/ascii.ts";
import { caseFold } from "../text/case.ts";
import { graphemes } from "../text/graphemes.ts";
import { letterSegmenter } from "../text/letters.ts";
import { parseExemplarSet } from "katantra/text/unicode-set";

export interface ProfileData {
  readonly numberingSystems: Readonly<Record<string, string>>;
  readonly tables: Readonly<Record<string, DataTable>>;
  readonly keyboards: Readonly<Record<string, KeyboardLayout>>;
}

/**
 * What answers are compared in (§6.5): tokens, the words between spaces; grapheme clusters, where a
 * script writes no spaces (Han); or words a script runs together, which its course's texts and accept
 * sets mark (`segmentation.wordMark` made a space by normalization, ADR 0174: aksara Jawa): an answer
 * typed without marks is cut into the words of the alternative it is closest to (grade).
 */
export type UnitKind = "token" | "grapheme" | "word";

/**
 * What joins an answer's units when it is shown again (feedback's diff, the closest wording): a space
 * only between tokens; nothing where the script writes no space between its words (Han, aksara Jawa).
 */
export const unitJoiner = (kind: UnitKind | undefined): string => (kind === "grapheme" || kind === "word" ? "" : " ");

interface Policied {
  readonly policy: Policy;
  readonly note?: string | undefined;
}

export interface CompiledEquivalence extends Policied {
  readonly id: string;
  readonly apply: StepFn;
}

export interface CompiledProfile {
  readonly id: string;
  readonly lang: string;
  readonly source: OrthographyProfile;
  readonly normalize: StepFn;
  /**
   * Tokens (split at spaces) when spaces survive normalization, else grapheme clusters (§6.5); words
   * (split at spaces, as tokens are) where the profile marks words a script runs together.
   */
  readonly unitKind: UnitKind;
  readonly units: (normalized: string) => readonly string[];
  /** Locale-aware case fold; identity for caseless orthographies. */
  readonly fold: StepFn;
  /** The orthography's letters (longest match), else grapheme clusters. */
  readonly letters: (text: string) => readonly string[];
  readonly equivalences: readonly CompiledEquivalence[];
  readonly marks?: Policied & {
    readonly strip: StepFn;
    /** The marks, one code point each (NFD). */
    readonly set: ReadonlySet<string>;
    /** Marks a learner supplying the vowel marks may write or leave out (ADR 0054). */
    readonly optional: ReadonlySet<string>;
    /**
     * Marks a learner supplying the vowel marks may write or leave out on a letter before another
     * (ADR 0054 as amended): the fatha before an alif, the kasra before a bare ya.
     */
    readonly optionalBefore: readonly OptionalBefore[];
    /** Marks a learner may write or leave out on a letter that already says them (the kasra under إ): by the letter (NFC). */
    readonly optionalOn: ReadonlyMap<string, ReadonlySet<string>>;
    /** Marks an answer must write as the expected word does: never folded, never a typo (ADR 0134). */
    readonly required: ReadonlySet<string>;
    readonly requiredNote?: string | undefined;
    /**
     * Marks required on one letter only (the profile's `requiredLetters`, ADR 0134 as amended): by the
     * letter, case folded and without its marks, the marks an answer must write on it (š: s and the caron).
     */
    readonly requiredOn: ReadonlyMap<string, ReadonlySet<string>>;
    readonly requiredLettersNote?: string | undefined;
    /** Marks that tell words apart (Spanish está/esta, ADR 0076): another word of the course is WRONG_WORD. */
    readonly distinguishes: boolean;
    readonly wordNote?: string | undefined;
  };
  readonly zwnj?: Policied & { readonly equivalents: readonly string[] };
  readonly variants?: Policied & { readonly key: StepFn };
  readonly homophones?: Policied & { readonly readings: (cluster: string) => readonly string[] | undefined };
  readonly scriptMismatch?: Policied & { readonly chars: ReadonlySet<string> };
  readonly typo?: {
    readonly model: "keyboard" | "marks" | "ime-homophone";
    readonly maxRatio: number;
    readonly minLength: number;
    readonly adjacent: (a: string, b: string) => boolean;
    /** What a slip's distance is counted in (`typo.unit`): the profile's letters, or code points. */
    readonly letters: (text: string) => readonly string[];
    /**
     * What contrasts are spelled and found in: grapheme clusters, or code points where slips are
     * counted in them (an affix of aksara Jawa can end inside a cluster: dak- in ꦢꦏ꧀ꦥꦔꦤ꧀, ADR 0174).
     */
    readonly pieces: (text: string) => readonly string[];
    /** A unit as contrasts compare it: case-folded, equivalences applied, marks stripped. */
    readonly key: StepFn;
    /** Sets of meaningful endings (erratum 46): each member's spellings, keyed, as `pieces`. */
    readonly contrasts: readonly CompiledContrast[];
  };
  readonly apostrophe?: Policied;
  /**
   * What the orthography writes of the sound (ADR 0148: its `sound`, `stress` and `correspondences`),
   * compiled: what a spelling says, two spellings compared by sound, a word's other spellings of its
   * sound. Absent where the profile states no `sound`: the sound question is never asked.
   */
  readonly projection?: Projection;
  /** Words written onto the next or apart in free forms (`match.joins`: Arabizi's article). */
  readonly joins?: readonly CompiledJoin[];
}

export interface CompiledContrast {
  readonly id: string;
  readonly note?: string | undefined;
  /** Each member's spellings, keyed, as the profile's `typo.pieces`; an empty spelling is no affix. */
  readonly members: readonly (readonly (readonly string[])[])[];
  /** Endings (stacking like suffixes) or prefixes. */
  readonly at: "end" | "start";
  /** For prefixes: proclitics that may come first (و), keyed, as graphemes. */
  readonly after: readonly (readonly string[])[];
  /** Only on words the grader is told are inflected (GradeOptions.inflected). */
  readonly inflected: boolean;
  /**
   * Only on words a token of the course writes in one of these forms (GradeOptions.forms):
   * narrower than `inflected` (ADR 0084).
   */
  readonly forms?: readonly FormCondition[] | undefined;
}

export type ProfileError =
  | { readonly code: "unknown-table"; readonly table: string }
  | { readonly code: "wrong-table-kind"; readonly table: string; readonly expected: DataTable["kind"] }
  | { readonly code: "unknown-keyboard"; readonly keyboard: string }
  | { readonly code: "unknown-scheme"; readonly scheme: string }
  | { readonly code: "bad-step"; readonly message: string }
  | { readonly code: "bad-unicode-set"; readonly message: string }
  | { readonly code: "bad-correspondence"; readonly message: string }
  | { readonly code: "bad-join"; readonly message: string };

const DEFAULT_MAX_RATIO = 0.2;
const CACHE_LIMIT = 4096;

/** Memoizes a pure string function (bounded; cleared when full). Invisible to callers. */
const memo = <T>(fn: (s: string) => T): ((s: string) => T) => {
  const cache = new Map<string, T>();
  return (s) => {
    let v = cache.get(s);
    if (v === undefined) {
      if (cache.size >= CACHE_LIMIT) cache.clear();
      v = fn(s);
      cache.set(s, v);
    }
    return v;
  };
};
const DEFAULT_MIN_LENGTH = 3;

/** Physical adjacency from row geometry: neighbours within one key width, same or next row. */
export const keyboardAdjacency = (layout: KeyboardLayout | undefined): ((a: string, b: string) => boolean) => {
  if (layout === undefined) return () => false;
  const positions = new Map<string, { x: number; y: number }[]>();
  layout.rows.forEach((row, y) => {
    row.keys.forEach((key, col) => {
      if (Array.from(key).length !== 1) return;
      const list = positions.get(key) ?? [];
      list.push({ x: (row.offset ?? 0) + col, y });
      positions.set(key, list);
    });
  });
  return (a, b) => {
    const pa = positions.get(a);
    const pb = positions.get(b);
    if (pa === undefined || pb === undefined || a === b) return false;
    return pa.some((p) => pb.some((q) => Math.abs(p.y - q.y) <= 1 && Math.abs(p.x - q.x) <= 1.01));
  };
};

export const compileProfile = (profile: OrthographyProfile, data: ProfileData): Result<CompiledProfile, readonly ProfileError[]> => {
  const errors: ProfileError[] = [];
  const table = (id: string, kind: DataTable["kind"]): DataTable | undefined => {
    const t = data.tables[id];
    if (t === undefined) errors.push({ code: "unknown-table", table: id });
    else if (t.kind !== kind) errors.push({ code: "wrong-table-kind", table: id, expected: kind });
    else return t;
    return undefined;
  };

  let normalize: StepFn = (t) => t.normalize("NFC");
  try {
    normalize = compileNormalizer(profile.normalize, data.numberingSystems);
  } catch (e) {
    errors.push({ code: "bad-step", message: (e as Error).message });
  }

  const graphemeUnits = profile.normalize.some((s) => typeof s === "object" && "whitespace" in s && s.whitespace === "remove");
  const match = profile.match ?? {};
  const caseLocale = match.case === "none" ? undefined : (match.case?.locale ?? profile.lang);
  const fold: StepFn = caseLocale === undefined ? (t) => t : memo((t) => caseFold(t, caseLocale));
  const letters = memo(letterSegmenter(profile.letters?.map(fold)));

  let marks: CompiledProfile["marks"];
  if (match.marks !== undefined) {
    try {
      const set = new Set(parseExemplarSet(match.marks.set));
      const optional = new Set(match.marks.optional === undefined ? [] : parseExemplarSet(match.marks.optional));
      const required = new Set(match.marks.required === undefined ? [] : parseExemplarSet(match.marks.required));
      // The marks a learner may write or not on a letter before one of `letters`, and when.
      const ofTheSet = (field: string, pattern: string): Set<string> => {
        const ms = parseExemplarSet(pattern);
        for (const m of ms) if (!set.has(m)) throw new Error(`${field} ${JSON.stringify(m)} is not a mark of the set`);
        return new Set(ms);
      };
      const optionalBefore: OptionalBefore[] = (match.marks.optionalBefore ?? []).map((rule) => {
        const letters = new Set<string>();
        for (const letter of parseExemplarSet(rule.letters)) {
          const key = letter.normalize("NFC");
          if (Array.from(key.normalize("NFD")).some((c) => set.has(c))) throw new Error(`optionalBefore: ${JSON.stringify(letter)} is not a letter without vowel marks`);
          letters.add(key);
        }
        return { marks: ofTheSet("optionalBefore mark", rule.marks), letters, bare: rule.bare === true, unless: rule.unless === undefined ? new Set() : ofTheSet("optionalBefore unless", rule.unless) };
      });
      const optionalOn = new Map<string, Set<string>>();
      for (const rule of match.marks.optionalOn ?? []) {
        const ms = ofTheSet("optionalOn mark", rule.marks);
        for (const letter of parseExemplarSet(rule.letters)) {
          const key = letter.normalize("NFC");
          if (Array.from(key.normalize("NFD")).some((c) => set.has(c))) throw new Error(`optionalOn: ${JSON.stringify(letter)} is not a letter without vowel marks`);
          optionalOn.set(key, new Set([...(optionalOn.get(key) ?? []), ...ms]));
        }
      }
      // A letter of `requiredLetters` is its bare letter and the marks of the set it carries.
      const requiredOn = new Map<string, Set<string>>();
      for (const letter of match.marks.requiredLetters === undefined ? [] : parseExemplarSet(match.marks.requiredLetters)) {
        const parts = Array.from(fold(letter).normalize("NFD"));
        const bare = parts.filter((c) => !set.has(c)).join("").normalize("NFC");
        const carried = parts.filter((c) => set.has(c));
        if (bare === "" || carried.length === 0) throw new Error(`requiredLetters: ${JSON.stringify(letter)} is not a letter with a mark of the set`);
        const on = requiredOn.get(bare) ?? new Set<string>();
        requiredOn.set(bare, on);
        for (const c of carried) on.add(c);
      }
      marks = {
        policy: match.marks.policy,
        note: match.marks.note,
        strip: (t) => Array.from(t.normalize("NFD")).filter((c) => !set.has(c)).join("").normalize("NFC"),
        set,
        optional,
        optionalBefore,
        optionalOn,
        required,
        requiredNote: match.marks.requiredNote,
        requiredOn,
        requiredLettersNote: match.marks.requiredLettersNote,
        distinguishes: match.marks.distinguishes === true,
        wordNote: match.marks.wordNote,
      };
    } catch (e) {
      errors.push({ code: "bad-unicode-set", message: (e as Error).message });
    }
  }

  let variants: CompiledProfile["variants"];
  if (match.variants !== undefined) {
    const t = table(match.variants.table, "variants");
    const rep = new Map<string, string>();
    for (const group of t?.groups ?? []) for (const form of group) rep.set(form, group[0] as string);
    // Variant groups are single code points (Han characters), so no segmentation is needed.
    variants = { policy: match.variants.policy, note: match.variants.note, key: memo((s) => Array.from(s, (c) => rep.get(c) ?? c).join("")) };
  }

  let homophones: CompiledProfile["homophones"];
  if (match.homophones !== undefined) {
    const t = table(match.homophones.table, "readings");
    const readings = t?.readings ?? {};
    homophones = { policy: match.homophones.policy, readings: (c) => readings[c] };
  }

  let scriptMismatch: CompiledProfile["scriptMismatch"];
  if (match.scriptMismatch !== undefined) {
    const t = table(match.scriptMismatch.table, "charset");
    scriptMismatch = { policy: match.scriptMismatch.policy, note: match.scriptMismatch.note, chars: new Set(Array.from(t?.chars ?? "")) };
  }

  const equivalences = (match.equivalences ?? []).map((e) => ({ id: e.id, policy: e.policy, note: e.note, apply: literalMap(e.map) }));
  // As compareUnits folds two units: case, then each equivalence, then the marks.
  const key: StepFn = memo((t) => {
    let k = fold(t);
    for (const eq of equivalences) k = eq.apply(k);
    return (marks?.strip(k) ?? k).normalize("NFC");
  });

  // A reading layer names a scheme whose data says how its readings are written (ADR 0109).
  for (const layer of profile.annotations ?? []) {
    if (layer.kind === "reading" && layer.scheme !== undefined && readingScheme(layer.scheme) === undefined) errors.push({ code: "unknown-scheme", scheme: layer.scheme });
  }

  let typo: CompiledProfile["typo"];
  if (match.typo !== undefined) {
    const kbdId = match.typo.layout === undefined ? undefined : asciiLowercase(match.typo.layout.replace(/^cldr-kbd:/u, ""));
    const layout = kbdId === undefined ? undefined : data.keyboards[kbdId];
    if (kbdId !== undefined && layout === undefined) errors.push({ code: "unknown-keyboard", keyboard: kbdId });
    const codePoints = match.typo.unit === "code-points";
    const pieces = codePoints ? (t: string): readonly string[] => Array.from(t) : (t: string): readonly string[] => graphemes(t);
    typo = {
      model: match.typo.model,
      maxRatio: match.typo.maxRatio ?? DEFAULT_MAX_RATIO,
      minLength: match.typo.minLength ?? DEFAULT_MIN_LENGTH,
      adjacent: keyboardAdjacency(layout),
      letters: codePoints ? pieces : letters,
      pieces,
      key,
      contrasts: (match.typo.contrasts ?? []).map((c) => ({
        id: c.id,
        note: c.note,
        members: c.members.map((m) => (typeof m === "string" ? [m] : m).map((spelling) => pieces(key(normalize(spelling))))),
        at: c.at ?? "end",
        after: (c.after ?? []).map((spelling) => pieces(key(normalize(spelling)))),
        inflected: c.inflected === true,
        forms: c.forms,
      })),
    };
  }

  const projected = compileProjection(orthographyOf(profile), fold, caseLocale);
  if (!projected.ok) for (const message of projected.error) errors.push({ code: "bad-correspondence", message });
  if (profile.sound?.from === "reading" && readingScheme(profile.sound.scheme) === undefined) errors.push({ code: "unknown-scheme", scheme: profile.sound.scheme });
  const projection = projected.ok ? projected.value : undefined;

  const joins: CompiledJoin[] = [];
  for (const j of match.joins ?? []) {
    const made = compileJoin(j, fold);
    if (made.ok) joins.push(made.value);
    else errors.push({ code: "bad-join", message: made.error });
  }

  if (errors.length > 0) return err(errors);
  return ok({
    id: profile.id,
    lang: profile.lang,
    source: profile,
    normalize,
    unitKind: graphemeUnits ? "grapheme" : profile.segmentation?.wordMark !== undefined ? "word" : "token",
    units: graphemeUnits ? (t) => graphemes(t) : (t) => t.split(" ").filter((u) => u !== ""),
    fold,
    letters,
    equivalences,
    ...(marks && { marks }),
    ...(match.zwnj && { zwnj: { policy: match.zwnj.policy, note: match.zwnj.note, equivalents: match.zwnj.equivalents } }),
    ...(variants && { variants }),
    ...(homophones && { homophones }),
    ...(scriptMismatch && { scriptMismatch }),
    ...(projection && { projection }),
    ...(joins.length > 0 && { joins }),
    ...(typo && { typo }),
    ...(match.apostrophe && { apostrophe: { policy: match.apostrophe.policy, note: match.apostrophe.note } }),
  });
};
