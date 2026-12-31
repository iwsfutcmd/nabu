/**
 * What a gate names (ADR 0173 §3a): after a miss of what it tests, the rule; after a pass, the atom (the
 * rule with its condition). Internal ids are never shown. Every name is derived from the bundle and worded
 * by the UI through the catalogs; only what no data says is stored, in the language's `rules` (a rule's name,
 * a rewrite branch's) and `conditionNames` (a condition's value), drafted and REVIEW.
 *
 * - A bound lexeme (an affix, a clitic, the copula) is named by its gloss label's abbreviations, each read
 *   through `gloss.abbr.*` (dative; copula, third person, subject): never by its gloss, which cites its forms.
 * - A free lexeme (a closed-class word, or a word whose own allomorphs a gate tests) is the word itself.
 * - A written rule is its stored name; a spelling rule is writing its orthography; a reading rule, reading
 *   by its scheme. A phrase's rule is its relation and what it decides, worded by the catalogs.
 * - A condition is read off the target's id (`after.endsIn=…`, `before.startsIn=…`, `after.with=lexeme:…`,
 *   `else`) where the language names its value; a rewrite's branch by its stored name. A condition with no
 *   name is left out: the atom is then named as its rule (REVIEW: spelling and reading atoms are, for now).
 * - An ending as it sounds (`form=ou;Gender=Fem`, ADR 0172: `allomorphAtom`) is the ending as the course writes it
 *   on the gate sentence's tested word (the token's `morphs`, in the orthography the gate asked in: never spelled
 *   here), "no ending" where its form is empty, and the gender it is stated within by the language's own label for
 *   each value (`labelOf`). An ending no tested word parts out, or a gender value no label names, is left out.
 */
import type { LexemeId, SchemeId, TaggedText, Token } from "@nabu/schema";
import { readingScheme } from "../profile/schemes.ts";
import { readingTraditions } from "./traditions.ts";
import { labelOf, lexemesById, type CourseView } from "./course.ts";
import { lexemesOf } from "./lexemes.ts";

/** A rule's name, or what a condition names, before the catalogs word it. */
export type GateName =
  /** A bound lexeme: its gloss label (DAT, COP.3SG), each abbreviation worded by `gloss.abbr.<it>` (`labelParts`). */
  | { readonly kind: "label"; readonly label: string }
  /** A free lexeme: the word, cited as the lexicon spells it in the course's orthography. */
  | { readonly kind: "word"; readonly word: TaggedText }
  /** A name stored in the language's data, in the support language. */
  | { readonly kind: "text"; readonly text: TaggedText }
  /** Writing an orthography (its spelling rules); where it is a reading scheme's answer (chg's Schluessel), that scheme. */
  | { readonly kind: "writing"; readonly orthography: string; readonly scheme?: SchemeId | undefined }
  /** Reading by a scheme (its reading rules). */
  | { readonly kind: "reading"; readonly scheme: string }
  /** A rule of a phrase (ADR 0172, amendment of 2026-12-30): two words' relation (UD's: amod) and what it decides, a feature (Gender), `as` (a case) or `at` (a side). */
  | { readonly kind: "phrase"; readonly relation: string; readonly asks: string }
  /** A rule the data names nowhere. */
  | { readonly kind: "unnamed" };

/** Where an atom acts. */
export type GateCondition =
  | { readonly kind: "after" | "before"; readonly what: GateName }
  | { readonly kind: "elsewhere" }
  | { readonly kind: "branch"; readonly text: TaggedText }
  /**
   * An ending as it sounds (`form=`): `ending` as the gate sentence writes it (-ou, ng-), `none` where its form is
   * empty, absent where no tested word parts it out; `gender`, the labels of the gender values it is stated within
   * (feminine; masculine or neuter), empty where it states none or a value has no label.
   */
  | { readonly kind: "form"; readonly ending?: TaggedText | "none"; readonly gender: readonly TaggedText[] };

export interface GateNames {
  /** What a miss of the tested atom names. */
  readonly rule: GateName;
  /** What a pass adds to the rule's name: where the atom acts, in order; none where nothing names it. */
  readonly conditions: readonly GateCondition[];
}

/** A lexeme's name: its label's abbreviations where it has a label (a bound lexeme), else the word. */
const lexemeName = (course: CourseView, id: LexemeId): GateName => {
  const lexeme = lexemesById(course).get(id);
  if (lexeme === undefined) return { kind: "unnamed" };
  if (lexeme.label !== undefined) return { kind: "label", label: lexeme.label };
  const word = lexeme.forms?.[course.orthography]?.[0];
  return word === undefined ? { kind: "unnamed" } : { kind: "word", word };
};

/** One part of an allomorph's condition (`after.endsIn={VL}*`), named where the data names it. */
const conditionOf = (course: CourseView, part: string): GateCondition | undefined => {
  if (part === "else") return { kind: "elsewhere" };
  const match = /^(after|before)\.(endsIn|startsIn|with)=(.+)$/u.exec(part);
  if (match === null) return undefined;
  const side = match[1] as "after" | "before";
  const value = match[3] as string;
  if (match[2] === "with") {
    const name = lexemeName(course, value.split(",")[0] as LexemeId);
    return name.kind === "unnamed" ? undefined : { kind: side, what: name };
  }
  const text = course.lexicon.conditionNames?.[value]?.[course.supportKey];
  return text === undefined ? undefined : { kind: side, what: { kind: "text", text } };
};

/** The gate sentence's text in the course's orthography, and the words its test stands on (a production gate's `tested`). */
export interface GateText {
  readonly text: TaggedText;
  /** The tested words' token indexes; absent: every word writing the lexeme (on `host`, where given). */
  readonly tokens?: readonly number[] | undefined;
  readonly host?: LexemeId | undefined;
}

/** Whether a token gives evidence of a lexeme: writes it, or has it merged into its base. */
const writes = (token: Token, id: LexemeId): boolean => lexemesOf(token).some((l) => l.lexeme === id || (l.merged ?? []).includes(id));

/**
 * A bound lexeme's ending as the gate sentence writes it on a tested word: the pieces its `morphs` give the lexeme
 * there, marked as Leipzig marks an affix (-ou after its base, ng- before it, =ku a clitic; a circumfix's two pieces
 * around …). Undefined where no tested word parts it out (the compiler could not part the word).
 */
const endingIn = (course: CourseView, id: LexemeId, where: GateText): TaggedText | undefined => {
  const { text } = where;
  const indexes = where.tokens ?? text.tokens.map((_, i) => i);
  const before = lexemesById(course).get(id)?.at === "before";
  for (const i of indexes) {
    const token = text.tokens[i];
    if (token?.morphs === undefined || (where.host !== undefined && !writes(token, where.host))) continue;
    const pieces = token.morphs.filter((m) => m.lexeme === id && m.text !== "");
    const first = pieces[0];
    if (first === undefined) continue;
    const sign = first.clitic === true ? "=" : "-";
    const piece = (surface: string): Token => ({ kind: "lexical", surface });
    const mark: Token = { kind: "punct", surface: sign };
    const last = pieces.at(-1) ?? first;
    const tokens: Token[] =
      pieces.length > 1 ? [piece(first.text), mark, { kind: "punct", surface: "\u2026" }, mark, piece(last.text)] : before ? [piece(first.text), mark] : [mark, piece(first.text)];
    return { lang: text.lang, orthography: text.orthography, tokens };
  }
  return undefined;
};

/** The labels of the gender values an atom is stated within (Fem; Masc,Neut), by the language's own labels; none where one has no label. */
const genderOf = (course: CourseView, value: string): readonly TaggedText[] => {
  const whole = labelOf(course, { Gender: value })?.gloss[course.supportKey];
  if (whole !== undefined) return [whole];
  const each = value.split(",").map((v) => labelOf(course, { Gender: v })?.gloss[course.supportKey]);
  return each.every((g): g is TaggedText => g !== undefined) ? each : [];
};

/** An ending as it sounds (`form=ou;Gender=Fem`), named by what the gate sentence writes and the gender it is stated within. */
const formOf = (course: CourseView, id: LexemeId, rest: string, where: GateText | undefined): GateCondition | undefined => {
  const parts = rest.split(";");
  const form = (parts[0] as string).slice("form=".length);
  const gender = parts.find((p) => p.startsWith("Gender="))?.slice("Gender=".length);
  const ending = form === "" ? "none" : where === undefined ? undefined : endingIn(course, id, where);
  const genders = gender === undefined ? [] : genderOf(course, gender);
  if (ending === undefined && genders.length === 0) return undefined;
  return { kind: "form", ...(ending !== undefined && { ending }), gender: genders };
};

/**
 * What a gate on a target names: its rule, and where the atom acts (§3a). `where`, the gate sentence's text: an
 * ending as it sounds is named as it writes it.
 */
export const gateNames = (course: CourseView, target: string, where?: GateText): GateNames => {
  const bar = target.indexOf("|");
  const head = bar < 0 ? target : target.slice(0, bar);
  const rest = bar < 0 ? undefined : target.slice(bar + 1);
  if (head.startsWith("lexeme:")) {
    if (rest?.startsWith("form=") === true) {
      const form = formOf(course, head, rest, where);
      return { rule: lexemeName(course, head), conditions: form === undefined ? [] : [form] };
    }
    const conditions = rest === undefined ? [] : rest.split(";").flatMap((p) => conditionOf(course, p) ?? []);
    return { rule: lexemeName(course, head), conditions };
  }
  if (head.startsWith("rule:")) {
    const rule = course.lexicon.rules?.find((r) => r.id === head);
    const name = rule?.name?.[course.supportKey];
    const branch = rest === undefined ? undefined : rule?.branches?.[rest]?.[course.supportKey];
    return { rule: name === undefined ? { kind: "unnamed" } : { kind: "text", text: name }, conditions: branch === undefined ? [] : [{ kind: "branch", text: branch }] };
  }
  if (head.startsWith("spell:")) {
    const orthography = head.slice("spell:".length);
    const scheme = readingTraditions(course).find((id) => readingScheme(id)?.answer === orthography);
    return { rule: { kind: "writing", orthography, ...(scheme !== undefined && { scheme }) }, conditions: [] };
  }
  if (head.startsWith("phrase:") && rest !== undefined) return { rule: { kind: "phrase", relation: head.slice("phrase:".length), asks: rest }, conditions: [] };
  if (head.startsWith("reading:")) return { rule: { kind: "reading", scheme: head.slice("reading:".length) }, conditions: [] };
  return { rule: { kind: "unnamed" }, conditions: [] };
};
