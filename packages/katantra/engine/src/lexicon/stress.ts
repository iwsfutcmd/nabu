/**
 * The stress rule (a rewrite's `accent: stress`; the notation's `stress`): a word's stress computed, a form
 * overriding it with a mark (hbo, the owner, 2026-12-04, as Phonikud marks stress). A syllable's nucleus is a letter
 * carrying one of the notation's `nuclei` (a vowel sign), or one of its `letters` (a long vowel written with its
 * letter alone) where the letter before carries none. What follows the last letter marked `unstressed` (an unstressed
 * suffix, from the letter it marks) takes no stress. Before it, the stress falls on the last stress mark (on a letter
 * that is no nucleus, the nucleus before it), else on the last nucleus. Every mark goes, and the stress mark is left on
 * that nucleus's letter.
 *
 * Pure. No letter or mark of a language is named here: they are the notation's.
 */
import type { LexicalStress } from "../generated/schema.ts";
import { err, ok, type Result } from "../result.ts";
import { parseExemplarSet } from "../text/unicode-set.ts";
import { unitsOf, type Unit } from "./realise-pattern.ts";

const MARK = /^\p{M}$/u;

/** The notation's stress as the stress rule reads it. */
export interface CompiledStress {
  readonly mark: string;
  readonly unstressed: string | undefined;
  readonly nuclei: ReadonlySet<string>;
  /** Letters with their marks, each as base letter and sorted marks (`key`). */
  readonly letters: ReadonlySet<string>;
}

type Letter = Unit & { readonly kind: "letter" };

const keyOf = (u: Letter, s: { readonly mark: string; readonly unstressed: string | undefined }): string => u.base + [...u.marks].filter((m) => m !== s.mark && m !== s.unstressed).sort().join("");

export const compileStress = (stress: LexicalStress): Result<CompiledStress, readonly string[]> => {
  const errors: string[] = [];
  const mark = stress.mark.normalize("NFC");
  if (!(Array.from(mark).length === 1 && MARK.test(mark))) errors.push(`notation.stress.mark is one mark (${JSON.stringify(stress.mark)})`);
  const unstressed = stress.unstressed?.normalize("NFC");
  if (unstressed !== undefined && !(Array.from(unstressed).length === 1 && MARK.test(unstressed))) errors.push(`notation.stress.unstressed is one mark (${JSON.stringify(stress.unstressed)})`);
  const read = (name: string, pattern: string | undefined): readonly string[] => {
    if (pattern === undefined) return [];
    try {
      return parseExemplarSet(pattern).map((m) => m.normalize("NFC"));
    } catch (e) {
      errors.push(`notation.stress.${name}: ${(e as Error).message}`);
      return [];
    }
  };
  const nuclei = read("nuclei", stress.nuclei);
  for (const m of nuclei) if (!(Array.from(m).length === 1 && MARK.test(m))) errors.push(`notation.stress.nuclei: ${JSON.stringify(m)} is not one mark`);
  const letters = new Set<string>();
  for (const text of read("letters", stress.letters)) {
    const units = unitsOf(text);
    const u = units[0];
    if (units.length !== 1 || u === undefined || u.kind !== "letter") errors.push(`notation.stress.letters: ${JSON.stringify(text)} is not one letter`);
    else letters.add(keyOf(u, { mark, unstressed }));
  }
  return errors.length > 0 ? err(errors) : ok({ mark, unstressed, nuclei: new Set(nuclei), letters });
};

/** The indices of the form's nuclei, in order. */
export const nucleiOf = (units: readonly Unit[], s: CompiledStress): readonly number[] => {
  const out: number[] = [];
  let previousVowel = false;
  units.forEach((u, i) => {
    if (u.kind !== "letter") return;
    const vowel = u.marks.some((m) => s.nuclei.has(m));
    if (vowel || (!previousVowel && s.letters.has(keyOf(u, s)))) out.push(i);
    previousVowel = vowel;
  });
  return out;
};

/** A form with its stress placed; whether that changed it. */
export const placeStress = (units: readonly Unit[], s: CompiledStress): { readonly units: readonly Unit[]; readonly changed: boolean } => {
  const has = (u: Unit, m: string | undefined): boolean => m !== undefined && u.kind === "letter" && u.marks.includes(m);
  const cut = units.findLastIndex((u) => has(u, s.unstressed));
  const nuclei = nucleiOf(units, s).filter((n) => cut < 0 || n < cut);
  const marked = units.findLastIndex((u, i) => (cut < 0 || i < cut) && has(u, s.mark));
  const target = marked < 0 ? nuclei.at(-1) : (nuclei.findLast((n) => n <= marked) ?? nuclei.at(-1));
  const out = units.map((u, i): Unit => {
    if (u.kind !== "letter") return u;
    const others = u.marks.filter((m) => m !== s.mark && m !== s.unstressed);
    return { kind: "letter", base: u.base, marks: (i === target ? [...others, s.mark] : others).sort() };
  });
  const changed = out.some((u, i) => {
    const v = units[i] as Unit;
    return u.kind === "letter" && v.kind === "letter" && u.marks.join("") !== [...v.marks].sort().join("");
  });
  return { units: changed ? out : units, changed };
};

/**
 * Each nucleus's distance before the stressed one, by its index in the form (0 the stressed, 1 the pretonic): read off
 * the stress mark the stress rule left. Empty where no nucleus carries it.
 */
export const syllablesBeforeStress = (units: readonly Unit[], s: CompiledStress): ReadonlyMap<number, number> => {
  const nuclei = nucleiOf(units, s);
  const stressed = nuclei.findIndex((n) => {
    const u = units[n];
    return u !== undefined && u.kind === "letter" && u.marks.includes(s.mark);
  });
  return new Map(stressed < 0 ? [] : nuclei.slice(0, stressed + 1).map((n, k) => [n, stressed - k] as const));
};

/**
 * How many nuclei follow the stressed one (0: the last syllable is stressed), read off the stress mark the stress rule
 * left on a realised form; undefined where no nucleus carries it. What a reading scheme needs to place the stress of a
 * word the rules made (`stress-from-end`, #341).
 */
export const syllablesAfterStress = (units: readonly Unit[], s: CompiledStress): number | undefined => {
  const nuclei = nucleiOf(units, s);
  const stressed = nuclei.findIndex((n) => {
    const u = units[n];
    return u !== undefined && u.kind === "letter" && u.marks.includes(s.mark);
  });
  return stressed < 0 ? undefined : nuclei.length - 1 - stressed;
};

/**
 * The stress moved back one syllable (a rewrite's `accent: retract`, after the stress rule): its mark taken off the
 * stressed nucleus and left on the one before it. Unchanged where nothing is stressed or no nucleus stands before it
 * (hbo's nesiga, and the pausal stress of a few words: JM §§ 31c, 32c).
 */
export const retractStress = (units: readonly Unit[], s: CompiledStress): { readonly units: readonly Unit[]; readonly changed: boolean } => {
  const nuclei = nucleiOf(units, s);
  const at = nuclei.findIndex((n) => {
    const u = units[n];
    return u !== undefined && u.kind === "letter" && u.marks.includes(s.mark);
  });
  const to = at > 0 ? nuclei[at - 1] : undefined;
  if (to === undefined) return { units, changed: false };
  const from = nuclei[at] as number;
  const out = units.map((u, i): Unit => {
    if (u.kind !== "letter" || (i !== from && i !== to)) return u;
    const others = u.marks.filter((m) => m !== s.mark);
    return { kind: "letter", base: u.base, marks: (i === to ? [...others, s.mark] : others).sort() };
  });
  return { units: out, changed: true };
};

/**
 * The stress taken off (a rewrite's `accent: none`, after the rules that read it): every stress and unstressed mark
 * goes, and the word stands with no stress of its own, said with the next word as a proclitic (hbo's word bound by a
 * maqaf: JM § 13a). Unchanged where nothing carried either mark.
 */
export const removeStress = (units: readonly Unit[], s: CompiledStress): { readonly units: readonly Unit[]; readonly changed: boolean } => {
  const drop = (m: string): boolean => m === s.mark || m === s.unstressed;
  if (!units.some((u) => u.kind === "letter" && u.marks.some(drop))) return { units, changed: false };
  return { units: units.map((u): Unit => (u.kind === "letter" && u.marks.some(drop) ? { kind: "letter", base: u.base, marks: u.marks.filter((m) => !drop(m)) } : u)), changed: true };
};

/** The accent rules the notation's `stress` serves (a rewrite's `accent`), each with what it does to a form. */
export type StressMode = "stress" | "retract" | "none";
export const STRESS_RULES: Readonly<Record<StressMode, (units: readonly Unit[], s: CompiledStress) => { readonly units: readonly Unit[]; readonly changed: boolean }>> = { stress: placeStress, retract: retractStress, none: removeStress };
export const isStressMode = (mode: string): mode is StressMode => Object.hasOwn(STRESS_RULES, mode);
