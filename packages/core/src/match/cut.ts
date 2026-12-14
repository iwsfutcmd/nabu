/**
 * Words a script runs together (ADR 0174: aksara Jawa), as grading compares them. The course's
 * texts and accept sets mark the words (the profile's `segmentation.wordMark`, made a space by its
 * normalization); a learner types none, or spaces where a Latin habit puts them, which the script's
 * writers leave to taste. An answer is cut into the words of the accepted answer it is closest to:
 * never by a dictionary, which varies by version and would make grades depend on it (gameplan §6.5),
 * only by the accept set's own words, which the course pins.
 *
 * The cut is between code points, where the course's own marks stand: Unicode's grapheme clusters
 * join a pangkon to the next letter (GB9c), so ꦱꦒꦼꦢ꧀ꦫꦮꦸꦃ (saged rawuh) is the clusters ꦱ ꦒꦼ ꦢ꧀ꦫ ꦮꦸꦃ,
 * its words parting inside the third. No text is shown cut: each word is compared whole, as a token is.
 */
import type { Lattice } from "../accept/lattice.ts";
import { graphemes } from "../text/graphemes.ts";

/** What a piece of the answer may differ from its word by and still be a slip: the profile's `typo`. */
export interface SlipBound {
  readonly maxRatio: number;
  readonly minLength: number;
}

/** An answer cut into words, and the accepted answer it was cut by. */
export interface Cut {
  readonly units: readonly string[];
  /** The index of the alternative it was cut by; undefined where the set has none. */
  readonly alternative: number | undefined;
}

// A cut is scored in one number: the words not typed exactly (a slip, a word typed wrong, left out
// or added) first, then the words typed exactly (the more the better), then the misses among the
// first (a slip is closer), then the code points apart. A word never takes in a neighbour as a slip
// of its own (ꦲꦥꦥꦤ꧀ꦗꦼꦤꦼꦔꦤ꧀ is apa and panjenengan): the neighbour would no longer be typed exactly.
const OFF = 1_000_000_000;
const EXACT = 1_000_000;
const MISS = 1_000;

/** Code points as the cut aligns them: never shown, each word compared whole afterwards. */
const codePoints = (text: string): readonly string[] => Array.from(text);

const MARK = /^\p{M}$/u;
const LETTER = /^\p{L}$/u;

/**
 * Where the answer may be cut, by code point: between grapheme clusters, and inside one only where
 * Unicode joins a conjunct across it, after a sign and before a letter (GB9c: ꦢ꧀ꦫ). Never before a
 * vowel sign or a cecak: no word begins with one (kanggo is ꦏꦁꦒꦺꦴ, never kanggé and a ꦴ).
 */
const cutPoints = (text: string): readonly boolean[] => {
  const points: boolean[] = [true];
  for (const cluster of graphemes(text)) {
    const cps = codePoints(cluster);
    for (let k = 1; k < cps.length; k++) points.push(MARK.test(cps[k - 1] as string) && LETTER.test(cps[k] as string));
    points.push(true);
  }
  return points;
};

type Step =
  | { readonly kind: "piece"; readonly from: number }
  | { readonly kind: "left-out" }
  | { readonly kind: "added" };

/**
 * The best cut of `typed` by one alternative's words, by its score: each word given a piece of the
 * answer, or left out, and pieces of the answer no word has between them (added words). A piece is
 * at most twice its word's length and two more; a longer run is a word added.
 */
const cutBy = (typed: readonly string[], cuts: readonly boolean[], words: readonly (readonly string[])[], slip: SlipBound | undefined): { readonly pieces: readonly string[]; readonly score: number } => {
  const n = typed.length;
  const k = words.length;
  const cols = k + 1;
  // done[i * cols + j]: the best score of typed[0, i) cut by words[0, j), its last piece closed;
  // open[…]: the same where the last piece is an added word that may go on.
  const done = new Array<number>((n + 1) * cols).fill(Infinity);
  const open = new Array<number>((n + 1) * cols).fill(Infinity);
  const how = new Array<Step | undefined>((n + 1) * cols);
  const openFrom = new Array<boolean>((n + 1) * cols).fill(false);
  const costOf = (word: readonly string[], d: number): number => {
    if (d === 0) return -EXACT;
    if (slip !== undefined && word.length >= slip.minLength && d <= word.length * slip.maxRatio) return OFF + d;
    return OFF + MISS + d;
  };
  for (let j = 0; j <= k; j++) {
    if (j === 0) done[0] = 0;
    else {
      const word = words[j - 1] as readonly string[];
      const len = word.length;
      // The word left out.
      for (let i = 0; i <= n; i++) {
        const v = (done[i * cols + j - 1] as number) + OFF + MISS + len;
        if (v < (done[i * cols + j] as number)) {
          done[i * cols + j] = v;
          how[i * cols + j] = { kind: "left-out" };
        }
      }
      // The word given typed[from, to): Levenshtein's rows over the piece as it grows.
      const cap = 2 * len + 2;
      let prev = new Array<number>(len + 1);
      let row = new Array<number>(len + 1);
      for (let from = 0; from < n; from++) {
        // Nothing ends where the answer cannot be cut: no score stands there.
        const base = done[from * cols + j - 1] as number;
        if (base === Infinity) continue;
        for (let c = 0; c <= len; c++) prev[c] = c;
        for (let to = from + 1; to <= n && to - from <= cap; to++) {
          const ch = typed[to - 1];
          row[0] = to - from;
          for (let c = 1; c <= len; c++) {
            const sub = (prev[c - 1] as number) + (word[c - 1] === ch ? 0 : 1);
            const del = (prev[c] as number) + 1;
            const ins = (row[c - 1] as number) + 1;
            row[c] = sub < del ? (sub < ins ? sub : ins) : del < ins ? del : ins;
          }
          const v = base + costOf(word, row[len] as number);
          if (cuts[to] === true && v < (done[to * cols + j] as number)) {
            done[to * cols + j] = v;
            how[to * cols + j] = { kind: "piece", from };
          }
          [prev, row] = [row, prev];
        }
      }
    }
    // Added words: a run of the answer no word has, one word however long.
    for (let i = 1; i <= n; i++) {
      const start = (done[(i - 1) * cols + j] as number) + OFF + MISS + 1;
      const go = (open[(i - 1) * cols + j] as number) + 1;
      const v = Math.min(start, go);
      open[i * cols + j] = v;
      openFrom[i * cols + j] = go <= start;
      if (cuts[i] === true && v < (done[i * cols + j] as number)) {
        done[i * cols + j] = v;
        how[i * cols + j] = { kind: "added" };
      }
    }
  }
  // Back from the end.
  const pieces: string[] = [];
  let i = n;
  let j = k;
  while (i > 0 || j > 0) {
    const step = how[i * cols + j];
    if (step === undefined) break;
    if (step.kind === "left-out") {
      j--;
    } else if (step.kind === "piece") {
      pieces.push(typed.slice(step.from, i).join(""));
      i = step.from;
      j--;
    } else {
      // An added word: back to where it started.
      let at = i;
      while (at > 0 && openFrom[at * cols + j] === true) at--;
      pieces.push(typed.slice(at - 1, i).join(""));
      i = at - 1;
    }
  }
  return { pieces: pieces.reverse(), score: done[n * cols + k] as number };
};

/**
 * The typed answer as the words of an alternative in another order, where it is just those words:
 * order is then all that differs, and the grade says so (its step 5). The search stops at the first
 * tiling.
 */
const tiledBy = (typed: string, words: readonly string[]): readonly string[] | undefined => {
  const left = new Map<string, number>();
  for (const w of words) left.set(w, (left.get(w) ?? 0) + 1);
  const distinct = [...left.keys()].sort((a, b) => b.length - a.length);
  const out: string[] = [];
  const go = (at: number): boolean => {
    if (at === typed.length) return out.length === words.length;
    for (const w of distinct) {
      const count = left.get(w) as number;
      if (count === 0 || !typed.startsWith(w, at)) continue;
      left.set(w, count - 1);
      out.push(w);
      if (go(at + w.length)) return true;
      out.pop();
      left.set(w, count);
    }
    return false;
  };
  return go(0) ? out : undefined;
};

/**
 * An answer (normalized: word marks made spaces) cut into words by the lattice's alternatives: the
 * best cut by the closest one, the first of those equally close. Spaces the learner typed are passed
 * over (the script's writers leave them to taste: the profile's statement), so typing words apart or
 * together grades the same.
 */
export const cutIntoWords = (lattice: Lattice, normalized: string, slip?: SlipBound): Cut => {
  const joined = normalized.replaceAll(" ", "");
  if (joined === "") return { units: [], alternative: undefined };
  const typed = codePoints(joined);
  const cuts = cutPoints(joined);
  let best: { readonly cut: Cut; readonly score: number } | undefined;
  for (const [index, alt] of lattice.alternatives.entries()) {
    const words = alt.units.map(codePoints);
    const found = cutBy(typed, cuts, words, slip);
    if (best === undefined || found.score < best.score) best = { cut: { units: found.pieces, alternative: index }, score: found.score };
    // Every word typed as it is: nothing can be closer.
    if (found.score === -EXACT * words.length) return best.cut;
  }
  // The words of an alternative in another order: cut as those words, so the grade can say order alone.
  const tried = new Set<string>();
  for (const [index, alt] of lattice.alternatives.entries()) {
    const key = [...alt.units].sort().join(" ");
    if (tried.has(key)) continue;
    tried.add(key);
    const tiled = tiledBy(joined, alt.units);
    if (tiled !== undefined) return { units: tiled, alternative: index };
  }
  return best?.cut ?? { units: [joined], alternative: undefined };
};
