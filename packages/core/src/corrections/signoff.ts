/**
 * Sign-off (ADR 0072), pure: a reviewer reads a sentence or a whole story and finds it right.
 * What they saw is pinned by `signoffText`, which the app hashes (sha256) into the sign-off's
 * `shown`; `nabu review apply` builds the same text from its own compile of the course and applies
 * a sign-off only while the two agree. The text is every orthography's form and every
 * translation, as compiled (vowel marks and all), one line each, NFC, and a sentence's prompt tags
 * (ADR 0147: who speaks, to whom, in which register, situation or variety), since they change what
 * it says (kifak to a man, kifik to a woman):
 *
 *   sentence <id>                         story <id>
 *   form <orthography> <text>             line <step>
 *   translation <support> <text>          form <orthography> <text>
 *   tag persons <key> <value>             translation <support> <text>
 *   tag register <id>                     line <step> …
 *   tag situation <support> <text>
 *   tag variety <tag>
 *
 * A composed sentence (ADR 0171) has no translation: its words' glosses stand in. What a reviewer reads of one is its
 * id, its source sentence, its swap (kind, the lexeme replaced, the lexeme put in), its forms and its speech levels:
 *
 *   composed <id>
 *   from <sentence id>
 *   swap <grammatical|lexical> <replaced> <lexeme>
 *   form <orthography> <text>
 *   tag register <id>
 *
 * `nabu review apply` records its sign-off in the course's composed-review.yaml, the read sample a release asks of
 * the course's lexical swaps.
 *
 * Fields are separated by tabs, lines by "\n"; orthographies and supports in code-point order.
 * Tags come in that order of kinds, each kind's lines in code-point order (their order in the
 * source says nothing); an untagged sentence has none, so its text is as it was before tags
 * counted. Story lines carry no tags.
 * pipeline/src/nabu/review keeps the Python twin: change both, with the test that pins them.
 */
import type { BundleComposed, BundleSentence, BundleStory, BundleTag, BundleUnit, Persons, Provenance, TaggedText } from "@nabu/schema";
import { surfaceOf } from "../text/tagged-text.ts";

/** What the app's sentence list and review workspace sign off (a composed sentence is signed off through `nabu review apply` alone, for now). */
export type SignOffKind = "sentence" | "story";

const byKey = <T>(record: Readonly<Record<string, T>>): [string, T][] => Object.entries(record).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));

const text = (t: TaggedText): string => surfaceOf(t).normalize("NFC");

const block = (forms: Readonly<Record<string, TaggedText>>, translations: Readonly<Record<string, TaggedText>>): string[] => [
  ...byKey(forms).map(([orthography, form]) => `form\t${orthography}\t${text(form)}`),
  ...byKey(translations).map(([support, translation]) => `translation\t${support}\t${text(translation)}`),
];

/** Code-point order, as Python's: JavaScript's `<` compares UTF-16 units, which put U+10000 and up before U+E000. */
const byCodePoint = (a: string, b: string): number => {
  const x = Array.from(a, (c) => c.codePointAt(0) ?? 0);
  const y = Array.from(b, (c) => c.codePointAt(0) ?? 0);
  for (let i = 0; i < Math.min(x.length, y.length); i += 1) if (x[i] !== y[i]) return (x[i] ?? 0) - (y[i] ?? 0);
  return x.length - y.length;
};

const sorted = (lines: readonly string[]): string[] => [...lines].sort(byCodePoint);

/** Every key a persons tag may have (a record, so a key the schema adds must be named here; sorted with the lines). */
const PERSONS_KEYS: Readonly<Record<keyof Persons, true>> = { speaker: true, addressee: true, address: true };
const PERSONS = Object.keys(PERSONS_KEYS) as (keyof Persons)[];

/** A sentence's prompt tags (ADR 0147), one line each: persons, then registers, situations and varieties. */
const tagLines = (tags: readonly BundleTag[]): string[] => {
  const persons: string[] = [];
  const registers: string[] = [];
  const situations: string[] = [];
  const varieties: string[] = [];
  for (const tag of tags) {
    if ("persons" in tag) {
      for (const key of PERSONS) {
        const value = tag.persons[key];
        if (value !== undefined) persons.push(`tag\tpersons\t${key}\t${value}`);
      }
    } else if ("register" in tag) registers.push(`tag\tregister\t${tag.register}`);
    else if ("situation" in tag) for (const [support, t] of Object.entries(tag.situation)) situations.push(`tag\tsituation\t${support}\t${text(t)}`);
    else varieties.push(`tag\tvariety\t${tag.variety}`);
  }
  return [...sorted(persons), ...sorted(registers), ...sorted(situations), ...sorted(varieties)];
};

/** What a reviewer saw of a sentence, as the text its sign-off fingerprints: its prompt tags too. */
export const sentenceSignoffText = (s: BundleSentence): string =>
  [
    `sentence\t${s.id}`,
    ...block(
      Object.fromEntries(Object.entries(s.forms).map(([o, f]) => [o, f.text])),
      Object.fromEntries(Object.entries(s.translations).map(([k, t]) => [k, t.text])),
    ),
    ...tagLines(s.tags ?? []),
  ].join("\n");

/** What a reviewer saw of a story: every line, in order (its questions are not content to sign off). */
export const storySignoffText = (story: BundleStory): string =>
  [`story\t${story.id}`, ...story.steps.flatMap((step, i) => (step.line === undefined ? [] : [`line\t${String(i)}`, ...block(step.line.forms, step.line.translations)]))].join("\n");

/** What a reviewer saw of a composed sentence (ADR 0171): its source, its swap, its forms and its speech levels. */
export const composedSignoffText = (c: BundleComposed): string =>
  [
    `composed\t${c.id}`,
    `from\t${c.from}`,
    `swap\t${c.swap.kind}\t${c.swap.replaced}\t${c.swap.lexeme}`,
    ...block(Object.fromEntries(Object.entries(c.forms).map(([o, f]) => [o, f.text])), {}),
    ...tagLines(c.tags ?? []),
  ].join("\n");

/** Whether an item's provenance says a reviewer has signed it off already. */
export const signedOff = (provenance: Provenance | undefined): boolean => provenance?.status === "reviewed" || provenance?.status === "published";

/**
 * How much of a course no reviewer has signed off yet, in sentences: its own, and its stories'
 * lines (a story is signed off whole). A release build (ADR 0073) has none; the demo shows the count.
 */
export const draftCount = (units: readonly BundleUnit[]): { readonly drafts: number; readonly total: number } => {
  let drafts = 0;
  let total = 0;
  for (const unit of units) {
    for (const s of unit.sentences) {
      total += 1;
      if (!signedOff(s.provenance)) drafts += 1;
    }
    for (const story of unit.stories ?? []) {
      const lines = story.steps.filter((step) => step.line !== undefined).length;
      total += lines;
      if (!signedOff(story.provenance)) drafts += lines;
    }
  }
  return { drafts, total };
};
