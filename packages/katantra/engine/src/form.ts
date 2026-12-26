/** A word's form as a statement's condition reads it: its part of speech and its features' values. */
import type { FormCondition } from "./generated/schema.ts";

export interface WordForm {
  readonly pos?: string | undefined;
  readonly feats: Readonly<Record<string, string>>;
}

/**
 * Whether a form is one a condition names: of one of its parts of speech (any, where it names none), with one of the
 * values it gives for each feature it names (`a,b` is either), and no value for a feature it `lacks`.
 */
export const inForm = (form: WordForm, condition: FormCondition): boolean => {
  if (condition.pos !== undefined && (form.pos === undefined || !(condition.pos as readonly string[]).includes(form.pos))) return false;
  if ((condition.lacks ?? []).some((name) => form.feats[name] !== undefined)) return false;
  return Object.entries(condition.feats ?? {}).every(([name, wanted]) => {
    const has = form.feats[name]?.split(",") ?? [];
    return wanted.split(",").some((value) => has.includes(value));
  });
};
