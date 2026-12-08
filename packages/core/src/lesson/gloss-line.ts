/**
 * The Leipzig line of a tapped word (ADR 0164): the word as the pieces its lexemes write, each glossed below it. A
 * bound lexeme by its label (the bundle's `label`: PST.IPFV, 3SG.M.POSS), any other by its meaning (its gloss's first
 * sense); a lexeme that writes nothing in the word with the piece that says it (below). The pieces are the token's `morphs`, which the compiler parted as the
 * orthography spells the word; where it could not (a defective spelling, an ezafe written only as a mark), the word
 * stands whole over its glosses joined by "." (a portmanteau, Leipzig's rule 4), its base's first.
 */
import type { LexemeId, RubySegment, TaggedText, Token } from "@nabu/schema";
import { asciiLowercase, graphemes } from "../text/index.ts";
import { textOfSurface } from "../text/tagged-text.ts";
import { lexemesById, type CourseView } from "./course.ts";
import { lexemesOfToken } from "./paradigms.ts";
import { baseIdOf, lexemesOf } from "./lexemes.ts";
import { cardGloss } from "./templates.ts";

/**
 * A piece of the word at token `at` of `text` (`surface`, written by `lexeme`; the token's `morph`th piece where it is
 * one) as a text of its own, with the readings its word gives it: the piece's own (a morph's `readings`, a reading
 * spelled from the form and parted with it: chg's Schluessel), else the run of its word's ruby whose bases are exactly
 * the piece (a character's Jyutping). A tapped word's gloss shows its pieces so (an entry's form, the Leipzig line):
 * readings are never hidden there. A piece no reading reaches is shown bare.
 */
export const pieceOf = (text: TaggedText, at: number, surface: string, lexeme?: LexemeId, morph?: number): TaggedText => {
  const piece = textOfSurface(text, surface);
  const token = text.tokens[at];
  const [shown] = piece.tokens;
  if (token === undefined || shown === undefined) return piece;
  const nfc = surface.normalize("NFC");
  const same = (t: string | undefined): boolean => t?.normalize("NFC") === nfc;
  const length = (t: string): number => graphemes(t.normalize("NFC")).length;
  // Where the piece starts in its word, in graphemes: after the pieces written before it.
  const after = (texts: readonly string[], k: number): number => texts.slice(0, k).reduce((n, t) => n + length(t), 0);
  const readings: Record<string, string> = {};
  const ruby: Record<string, readonly RubySegment[]> = {};
  let from: number | undefined;
  const morphs = token.morphs ?? [];
  const m = morph !== undefined && same(morphs[morph]?.text) ? morph : morphs.findIndex((p) => (lexeme === undefined || p.lexeme === lexeme) && same(p.text));
  const written = lexemesOf(token).flatMap((l) => (l.surface === undefined || l.surface === "" ? [] : [{ lexeme: l.lexeme, surface: l.surface }]));
  const w = written.findIndex((l) => (lexeme === undefined || l.lexeme === lexeme) && same(l.surface));
  if (m >= 0) {
    from = after(
      morphs.map((p) => p.text),
      m,
    );
    for (const [scheme, reading] of Object.entries(morphs[m]?.readings ?? {})) {
      if (reading === "") continue;
      readings[scheme] = reading;
      ruby[scheme] = [{ base: surface, text: reading }];
    }
  } else if (w >= 0 && written.map((l) => l.surface).join("").normalize("NFC") === token.surface.normalize("NFC")) {
    from = after(
      written.map((l) => l.surface),
      w,
    );
  } else if (same(token.surface)) from = 0;
  if (from !== undefined) {
    const end = from + length(surface);
    for (const [scheme, segments] of Object.entries(token.ruby ?? {})) {
      if (scheme in ruby) continue;
      let k = 0;
      const run: RubySegment[] = [];
      for (const segment of segments) {
        const n = length(segment.base);
        if (k >= from && k + n <= end) run.push(segment);
        k += n;
      }
      if (run.length === 0 || !same(run.map((r) => r.base).join(""))) continue;
      const texts = run.map((r) => r.text).filter((t) => t !== "");
      if (texts.length === 0) continue;
      ruby[scheme] = run;
      readings[scheme] = texts.join(" ");
    }
  }
  if (Object.keys(readings).length === 0) return piece;
  return { ...piece, tokens: [{ ...shown, readings: readings as Token["readings"] & object, ruby: ruby as Token["ruby"] & object }] };
};

/** A lexeme's gloss in the line: its label, or what it means. */
export type LeipzigPiece = { readonly label: string } | { readonly meaning: TaggedText };

/** One piece of the word, and its gloss: one lexeme's, or the whole word's where it is not parted. */
export interface LeipzigCell {
  readonly lexemes: readonly LexemeId[];
  /** What it writes, in the word's orthography; absent for a zero (shown ∅). */
  readonly text?: TaggedText;
  /** It joins the word as a clitic (=); else an affix (-), or it is the first. */
  readonly clitic?: true;
  /** Its gloss, the pieces joined by "." (one, but where the word stands whole). */
  readonly gloss: readonly LeipzigPiece[];
}

export interface LeipzigLine {
  readonly cells: readonly LeipzigCell[];
  /** The word stands whole: the compiler could not part what it writes. */
  readonly whole?: true;
}

/**
 * The Leipzig line of the word at token `at` of `text`, where it is made of several lexemes and each has a label or a
 * meaning in the course's support language. Undefined for a word of one lexeme.
 */
export const leipzigLine = (course: CourseView, text: TaggedText, at: number): LeipzigLine | undefined => {
  const token: Token | undefined = text.tokens[at];
  if (token === undefined) return undefined;
  const byId = lexemesById(course);
  const piece = (id: LexemeId): LeipzigPiece | undefined => {
    const entry = byId.get(id);
    if (entry === undefined) return undefined;
    if (entry.label !== undefined) return { label: entry.label };
    const gloss = entry.gloss?.[course.supportKey];
    return gloss === undefined ? undefined : { meaning: cardGloss(gloss) };
  };
  if (token.morphs !== undefined) {
    // A lexeme that writes nothing here is glossed with a piece that is written (Leipzig's rule 4), never as a ∅ of
    // its own. One the lexicon gives a form elsewhere is written by the piece before it, a stored form or a stem
    // (mr आहेस be.PRS.2SG, राहुल-चे Rahul.OBL.SG-GEN). A zero (`zero`) is said by an affix's allomorph beside it: the
    // affix before it (जा-ते-स go-PRS.F-2SG), else the ending after the stem (es habl-aba speak-PST.IPFV.SG, mr
    // जा-ईन go-FUT.1SG). Where no piece is on that side, the other.
    const base = baseIdOf(token);
    const cells: { lexemes: LexemeId[]; text?: TaggedText; clitic?: true; gloss: LeipzigPiece[] }[] = [];
    const pending: { lexemes: LexemeId[]; gloss: LeipzigPiece[] } = { lexemes: [], gloss: [] };
    for (const [k, m] of token.morphs.entries()) {
      const gloss = piece(m.lexeme);
      if (gloss === undefined) return undefined;
      if (m.text === "") {
        const host = cells.at(-1);
        const zero = byId.get(m.lexeme)?.zero === true;
        if (host !== undefined && pending.lexemes.length === 0 && (!zero || host.lexemes[0] !== base)) {
          host.lexemes.push(m.lexeme);
          host.gloss.push(gloss);
        } else {
          pending.lexemes.push(m.lexeme);
          pending.gloss.push(gloss);
        }
        continue;
      }
      cells.push({
        lexemes: [...pending.lexemes.splice(0), m.lexeme],
        text: pieceOf(text, at, m.text, m.lexeme, k),
        ...(m.clitic === true && { clitic: true as const }),
        gloss: [...pending.gloss.splice(0), gloss],
      });
    }
    const last = cells.at(-1);
    if (last === undefined) return undefined;
    last.lexemes.push(...pending.lexemes);
    last.gloss.push(...pending.gloss);
    if (cells.length === 1) return { cells, whole: true };
    return { cells };
  }
  const ids = lexemesOfToken(token, (id) => byId.get(id)?.at === "before");
  if (ids.length < 2 || lexemesOf(token).length === 0) return undefined;
  const base = baseIdOf(token);
  const ordered = base === undefined ? ids : [base, ...ids.filter((id) => id !== base)];
  const gloss: LeipzigPiece[] = [];
  for (const id of ordered) {
    const p = piece(id);
    if (p === undefined) return undefined;
    gloss.push(p);
  }
  return { cells: [{ lexemes: ordered, text: pieceOf(text, at, token.surface), gloss }], whole: true };
};

/** A label's abbreviations and the signs between them (3SG.F.POSS: 3, SG, ., F, ., POSS), each with its name's message key. */
export type LabelPart = { readonly abbr: string; readonly key: string } | { readonly sign: string };

/** A gloss label as its abbreviations (a person and number run together are two: 3SG), each named by `gloss.abbr.<it>`. */
export const labelParts = (label: string): readonly LabelPart[] =>
  Array.from(label.matchAll(/[0-9]+(?=[A-Z])|[A-Z0-9]+|[./]/gu), (m): LabelPart => (m[0] === "." || m[0] === "/" ? { sign: m[0] } : { abbr: m[0], key: `gloss.abbr.${asciiLowercase(m[0])}` }));
