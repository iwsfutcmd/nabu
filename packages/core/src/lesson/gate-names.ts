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
 *   by its scheme.
 * - A condition is read off the target's id (`after.endsIn=…`, `before.startsIn=…`, `after.with=lexeme:…`,
 *   `else`) where the language names its value; a rewrite's branch by its stored name. A condition with no
 *   name is left out: the atom is then named as its rule (REVIEW: spelling and reading atoms are, for now).
 */
import type { LexemeId, SchemeId, TaggedText } from "@nabu/schema";
import { readingScheme } from "../profile/schemes.ts";
import { readingTraditions } from "./traditions.ts";
import { lexemesById, type CourseView } from "./course.ts";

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
  /** A rule the data names nowhere. */
  | { readonly kind: "unnamed" };

/** Where an atom acts. */
export type GateCondition =
  | { readonly kind: "after" | "before"; readonly what: GateName }
  | { readonly kind: "elsewhere" }
  | { readonly kind: "branch"; readonly text: TaggedText };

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

/** What a gate on a target names: its rule, and where the atom acts (§3a). */
export const gateNames = (course: CourseView, target: string): GateNames => {
  const bar = target.indexOf("|");
  const head = bar < 0 ? target : target.slice(0, bar);
  const rest = bar < 0 ? undefined : target.slice(bar + 1);
  if (head.startsWith("lexeme:")) {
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
  if (head.startsWith("reading:")) return { rule: { kind: "reading", scheme: head.slice("reading:".length) }, conditions: [] };
  return { rule: { kind: "unnamed" }, conditions: [] };
};
