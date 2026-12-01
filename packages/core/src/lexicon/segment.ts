/**
 * A word as the pieces its lexemes write (ADR 0164: the gloss line's object line), in the orthography the course
 * writes it in. The realised form's boundaries (`+`, `=`) part its pieces; the orthography spells the word whole, so
 * where one piece ends in what is written is read off the spelling of each run of pieces from the start: every such
 * spelling must begin the word as the course writes it, letter for letter, and cut it at a character's edge. Letters
 * are compared without their marks or joiners and case folded (a shadda, a vowel point or a ZWNJ is the writer's or
 * the vocalization's, not a piece's edge). Where one does not (a word-final shape inside the word, a defective
 * spelling, a piece written only as a mark on its neighbour's letter: the ezafe), the word is not parted.
 */
import { caseFold } from "../text/case.ts";
import { graphemes } from "../text/graphemes.ts";
import { spell, type Speller } from "./spell.ts";

/** A character as its letters, without marks or joiners, case folded: what is compared. */
const bare = (cluster: string): string => caseFold(cluster.normalize("NFD").replace(/[\p{M}\p{Cf}]/gu, ""), "und");

/**
 * The texts the pieces of a realised form write in `surface` (what the course writes, in the orthography `speller`
 * spells), in order: as many as the form has pieces with letters. Undefined where `surface` cannot be parted so.
 */
export const segmentSpelling = (speller: Speller, form: string, surface: string): readonly string[] | undefined => {
  const pieces = form.split(/[+=]/u).filter((p) => p !== "");
  const written = graphemes(surface.normalize("NFC"));
  if (pieces.length <= 1) return pieces.length === 1 ? [surface.normalize("NFC")] : undefined;
  const keys = written.map(bare);
  const cuts: number[] = [];
  let from = 0;
  for (let k = 1; k < pieces.length; k++) {
    const prefix = graphemes(spell(speller, pieces.slice(0, k).join("")).spelling).map(bare);
    // A character with no letters of its own (a lone mark) is passed over in both.
    const want = prefix.filter((c) => c !== "");
    let cut = 0;
    let matched = 0;
    for (let i = 0; i < keys.length && matched < want.length; i++) {
      const c = keys[i] as string;
      if (c === "") continue;
      if (c !== want[matched]) return undefined;
      matched++;
      cut = i + 1;
    }
    if (matched < want.length || cut <= from || cut >= written.length) return undefined;
    cuts.push(cut);
    from = cut;
  }
  const out: string[] = [];
  let at = 0;
  for (const cut of [...cuts, written.length]) {
    out.push(written.slice(at, cut).join(""));
    at = cut;
  }
  return out;
};
