/**
 * A word as the pieces its lexemes write (ADR 0164: the gloss line's object line), in the orthography the course
 * writes it in. The realised form's boundaries (`+`, `=`) part its pieces; the orthography spells the word whole, so
 * where one piece ends in what is written is read off the spelling of each run of pieces from the start: every such
 * spelling must begin the word as the course writes it, letter for letter, and cut it at a character's edge. Letters
 * are compared without their marks or joiners and case folded (a shadda, a vowel point or a ZWNJ is the writer's or
 * the vocalization's, not a piece's edge). A run may be spelled in a free spelling that leaves letters out (a defective spelling) and
 * may end in a letter's final shape the word writes inside it; a piece that a free spelling of the run writes as a mark
 * alone writes nothing here (""). Where none does (a piece the statement's own spelling writes as a mark on its
 * neighbour's letter: the ezafe), the word is not parted.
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
  // Each run of pieces from the start as the form writes it, its boundaries kept: an orthography may spell a letter
  // only before a boundary (chg's ه and ZWNJ after a final -a: qaṣaba+si, never qaṣabasi).
  const runOf = (k: number): string => {
    let seen = 0;
    let end = 0;
    for (const m of form.matchAll(/[^+=]+/gu)) {
      seen++;
      end = (m.index ?? 0) + m[0].length;
      if (seen === k) break;
    }
    return form.slice(0, end);
  };
  const written = graphemes(surface.normalize("NFC"));
  if (pieces.length <= 1) return pieces.length === 1 ? [surface.normalize("NFC")] : undefined;
  const keys = written.map(bare);
  const shapes = positionalShapes(speller);
  // A spelling's letters, a lone mark (a character with no letters of its own) passed over.
  const lettersIn = (spelling: string): readonly string[] => graphemes(spelling).map(bare).filter((c) => c !== "");
  // Every spelling of a text: the statement's, then those of its free ones that leave letters of it out (a defective
  // spelling: Hebrew's אֲדֹנִי for the lexical אֲדוֹן), never one that writes a letter otherwise. A piece's vowel written
  // as a mark on the letter before it (apc وينِ+ك) is a letter of its own in another orthography (Arabizi wen-ik):
  // a run spelled with it in another letter (weni) would take the next piece's letter.
  const spellingsOf = (text: string): readonly (readonly string[])[] => {
    const spelled = spell(speller, text);
    const own = lettersIn(spelled.spelling);
    const free = spelled.alternatives.map((a) => lettersIn(a.spelling)).filter((l) => l.length < own.length && within(l, own, shapes));
    return [own, ...free];
  };
  // The whole word's spellings that write what the course writes: where a run of pieces spelled alone ends in a
  // letter's final shape (Hebrew ן for the נ the word writes inside it), the run is that many of the word's own letters.
  let wholes: readonly (readonly string[])[] | undefined;
  const writtenLetters = keys.filter((c) => c !== "").join("\u0000");
  const cuts: number[] = [];
  let from = 0;
  for (let k = 1; k < pieces.length; k++) {
    const runs = spellingsOf(runOf(k));
    let cut: number | undefined;
    // A piece that a free spelling of the run writes as a mark alone (Hebrew's -û written defectively, the qibbuts on
    // the letter before it: תְּמִיתֻהוּ) writes no letters of its own here: it ends where the run before it ended.
    let markOnly = false;
    for (const [i, alone] of runs.entries()) {
      cut = cutAt(keys, alone);
      if (cut !== undefined && cut > from) break;
      if (cut !== undefined && k > 1 && i > 0 && cut === from) {
        markOnly = true;
        break;
      }
      cut = undefined;
    }
    if (cut === undefined) {
      if (wholes === undefined) {
        const all = spellingsOf(form);
        const same = all.filter((w) => w.join("\u0000") === writtenLetters);
        wholes = same.length > 0 ? same : all;
      }
      search: for (const whole of wholes)
        for (const [j, alone] of runs.entries()) {
          const inWord = whole.slice(0, alone.length);
          if (inWord.length === alone.length && alone.every((c, i) => c === inWord[i] || shapes.get(c) === inWord[i])) {
            const at = cutAt(keys, inWord);
            if (at !== undefined && (at > from || (k > 1 && j > 0 && at === from))) {
              cut = at;
              markOnly = at === from;
              break search;
            }
          }
        }
    }
    if (cut === undefined || cut < from || (cut === from && !markOnly) || cut >= written.length) return undefined;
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

/** Whether `part`'s letters are `all`'s with some left out, in order (a letter in another positional shape the same). */
const within = (part: readonly string[], all: readonly string[], shapes: ReadonlyMap<string, string>): boolean => {
  let i = 0;
  for (const c of all) if (i < part.length && (part[i] === c || shapes.get(part[i] as string) === c)) i++;
  return i === part.length;
};

/** Where `want`'s letters end in `keys` (the written word's characters as letters), if the word begins with them. */
const cutAt = (keys: readonly string[], want: readonly string[]): number | undefined => {
  let cut = 0;
  let matched = 0;
  for (let i = 0; i < keys.length && matched < want.length; i++) {
    const c = keys[i] as string;
    if (c === "") continue;
    if (c !== want[matched]) return undefined;
    matched++;
    cut = i + 1;
  }
  return matched < want.length ? undefined : cut;
};

/**
 * The letters the orthography writes as one another by where they stand (a spelling rule's `map`: Hebrew's final
 * ך ם ן ף ץ and their medial shapes), each way, as letters (`bare`): what a run spelled alone may write in place of
 * what the word writes there.
 */
const positionalShapes = (speller: Speller): ReadonlyMap<string, string> => {
  const out = new Map<string, string>();
  for (const rule of speller.rules)
    for (const [from, to] of rule.map ?? []) {
      out.set(bare(from), bare(to));
      out.set(bare(to), bare(from));
    }
  return out;
};
