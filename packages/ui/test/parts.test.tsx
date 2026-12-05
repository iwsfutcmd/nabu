/**
 * A word's parts on a card (ADR 0152): a whole-parts tile shows a bound lexeme as a word's tile is shown, what it
 * writes over a short name (-וֹ over 3SG.M), never its gloss whole; a list that builds a word never shows the piece.
 */
import { allSentences, makeWholeParts, seededRng, type WholeParts, type WordPart } from "@nabu/core/lesson";
import { describe, expect, it } from "vitest";
import { PartLabel } from "../src/player/Parts.tsx";
import { loadCourse } from "./course.ts";
import { render } from "./render.tsx";

const hbo = loadCourse("hbo");

/** The first whole-parts card of the course with a suffix the word writes, and that part. */
const boundPart = (): { readonly ex: WholeParts; readonly part: WordPart } => {
  for (const [i, s] of allSentences(hbo).entries()) {
    const ex = makeWholeParts({ course: hbo, rng: seededRng(i + 1), introduced: [] }, s);
    const part = ex?.options.find((p, k) => ex.solution.includes(k) && p.piece !== undefined && p.label !== undefined && p.before !== true);
    if (ex !== undefined && part !== undefined) return { ex, part };
  }
  throw new Error("no hbo word writes a suffix with a label");
};

describe("a bound lexeme on a parts card", () => {
  it("shows its piece with its join on its base's side, in the word's direction, over its label", () => {
    const { part } = boundPart();
    const html = render(<PartLabel part={part} ruby={false} marks="show" pieces />);
    expect(html).toMatch(/<span[^>]*dir="rtl"[^>]*data-part-piece="">/u);
    // A suffix's join comes first in its own (right-to-left) order: on its right, toward the base.
    const piece = html.slice(html.indexOf("data-part-piece"));
    expect(piece.indexOf("-</span>")).toBeLessThan(piece.indexOf('lang="hbo-Hebr"'));
    expect(html).toContain(`data-gloss-label="${part.label ?? ""}"`);
    expect(html).not.toContain('lang="en-Latn"');
  });

  it("never shows the piece where the word is built from its parts", () => {
    const { part } = boundPart();
    const html = render(<PartLabel part={part} ruby={false} marks="show" />);
    expect(html).not.toContain("data-part-piece");
  });
});
