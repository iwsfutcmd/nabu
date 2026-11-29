/**
 * Another form of the expected word told as the lexemes that differ (ADR 0159, step 3): the grade
 * reads each word back as the lexemes it is made of (an alignment op's `lexemes`); feedback names
 * the piece the learner used in place of the one the answer has, each by its gloss (apc shrebna for
 * sherbo: "-na: we (past)" in place of "-o: they (past)").
 *
 * Pure: the course is passed in.
 */
import type { BundleLexeme, TaggedText } from "@nabu/schema";
import type { AlignOp } from "../match/grade.ts";
import { lexemesById, type CourseView } from "./course.ts";
import { cardGloss } from "./templates.ts";

/** A lexeme the learner used where the answer has another, each with its gloss in the course's support language. */
export interface LexemeSwapped {
  readonly expected: BundleLexeme;
  readonly typed: BundleLexeme;
  readonly expectedGloss: TaggedText;
  readonly typedGloss: TaggedText;
}

/** Whether two lexemes stand in one place: they bring values of a feature in common (perf-1pl and perf-3pl, Person and Number). */
const competing = (a: BundleLexeme, b: BundleLexeme): boolean => Object.keys(a.realises ?? {}).some((f) => b.realises?.[f] !== undefined);

/**
 * The lexemes an op's typed word has in place of the expected word's (its `lexemes`), paired by the
 * place they stand in (each typed lexeme with the expected one that brings a value of the same
 * feature), each glossed. None where the op says nothing of lexemes, or no pair glosses: a lexeme
 * the language does not merge, or one with no gloss in the support language.
 */
export const lexemeSwaps = (course: CourseView, op: AlignOp): readonly LexemeSwapped[] => {
  if ((op.op !== "match" && op.op !== "substitute") || op.lexemes === undefined) return [];
  const byId = lexemesById(course);
  const lexemes = (ids: readonly string[]): readonly BundleLexeme[] => ids.flatMap((id) => byId.get(id) ?? []);
  const expected = lexemes(op.lexemes.expected);
  const taken = new Set<string>();
  return lexemes(op.lexemes.typed).flatMap((typed): LexemeSwapped[] => {
    const own = expected.find((e) => !taken.has(e.id) && competing(e, typed));
    const expectedGloss = own?.gloss?.[course.supportKey];
    const typedGloss = typed.gloss?.[course.supportKey];
    if (own === undefined || expectedGloss === undefined || typedGloss === undefined) return [];
    taken.add(own.id);
    return [{ expected: own, typed, expectedGloss: cardGloss(expectedGloss), typedGloss: cardGloss(typedGloss) }];
  });
};
