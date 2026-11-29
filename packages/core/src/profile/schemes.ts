/**
 * Reading schemes (ADR 0109): how a token's pinned reading is written, such as Jyutping, Pinyin,
 * Baxter's Middle Chinese or sitelen Lasina. They are data (profiles/schemes, generated into
 * @nabu/schema/schemes by `pnpm codegen`), never tables in code: what a scheme can be used for
 * follows from what it gives. Asked for or offered as options where it has an `answer`
 * orthography, typed where it gives a syllable's shape (`typed`), heard as tones where it gives
 * `tones`. The pipeline reads the same files (nabu.schemes).
 */
import type { ReadingScheme, TaggedText } from "@nabu/schema";
import data from "@nabu/schema/schemes" with { type: "json" };
import { compileReadingProjection, type ReadingProjection } from "../project/reading.ts";

const SCHEMES: ReadonlyMap<string, ReadingScheme> = new Map((data as unknown as readonly ReadingScheme[]).map((s) => [s.id, s]));

/** A reading scheme by its id (a profile's reading layer, a token's `readings` key), if there is one. */
export const readingScheme = (id: string): ReadingScheme | undefined => SCHEMES.get(id);

/** Every reading scheme, by id. */
export const readingSchemes = (): readonly ReadingScheme[] => [...SCHEMES.values()];

/**
 * How a reading in the scheme stands as text on its own, where a card may offer it or ask for it
 * (its `lang` and `answer` orthography); undefined for a scheme that is only shown (Pinyin and
 * Baxter in Classical Chinese).
 */
export const readingTag = (id: string): Pick<TaggedText, "lang" | "orthography"> | undefined => {
  const scheme = SCHEMES.get(id);
  return scheme?.answer === undefined || scheme.lang === undefined ? undefined : { lang: scheme.lang, orthography: scheme.answer };
};

/**
 * How a reading in the scheme is tagged where it is shown as text of its own (the Data page, a
 * homograph's other readings): as its answer where it has one (`readingTag`); else in the scheme's
 * language, in its Latin orthography where it names one (fa's transcription: fa-Latn), else in the
 * orthography of the text it reads (hbo's tiberian: hbo-Latn over hbo-Hebr); a scheme that names no
 * language is tagged as that text. Never the text's language for a reading in another script: a
 * Latin reading tagged as Persian would be set right to left, in a Persian face.
 */
export const shownReadingTag = (id: string, text: Pick<TaggedText, "lang" | "orthography">): Pick<TaggedText, "lang" | "orthography"> => {
  const scheme = SCHEMES.get(id);
  if (scheme === undefined) return text;
  return readingTag(id) ?? (scheme.lang === undefined ? text : { lang: scheme.lang, orthography: scheme.latin ?? text.orthography });
};

const projections = new Map<string, ReadingProjection>();

/**
 * A scheme's statement of what the script it annotates writes of its readings (ADR 0148), compiled
 * once, on first use; undefined for an unknown scheme. A scheme that states nothing has no open pieces.
 */
export const readingProjection = (id: string): ReadingProjection | undefined => {
  let p = projections.get(id);
  if (p === undefined) {
    const scheme = SCHEMES.get(id);
    if (scheme === undefined) return undefined;
    p = compileReadingProjection(scheme);
    projections.set(id, p);
  }
  return p;
};
