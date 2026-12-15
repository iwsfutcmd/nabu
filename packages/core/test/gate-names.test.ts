/**
 * What a gate names (ADR 0173 §3a) for an ending as it sounds (ADR 0172: `form=ou;Gender=Fem`): the ending as the
 * gate sentence writes it, "no ending" for an empty one, and the gender by the language's own label. Never an id.
 */
import type { BundleSentence, TaggedText } from "@nabu/schema";
import { describe, expect, it } from "vitest";
import { gateNames, gateSentences, makeGate, type CourseView, type GateCondition } from "../src/lesson/index.ts";
import { surfaceOf } from "../src/text/index.ts";
import { loadCourse } from "./learner-fixtures.ts";

const sentenceOf = (course: CourseView, id: string): BundleSentence => {
  for (const unit of course.allUnits ?? course.units) for (const s of unit.sentences) if (s.id === id) return s;
  throw new Error(`no sentence ${id}`);
};

/** A condition with its texts as plain strings, to compare. */
const plain = (c: GateCondition | undefined): unknown => {
  if (c?.kind !== "form") return c;
  const ending = c.ending === undefined || c.ending === "none" ? c.ending : surfaceOf(c.ending);
  return { ending, gender: c.gender.map((g: TaggedText) => surfaceOf(g)) };
};

describe("an ending as it sounds", () => {
  it("is no ending where its form is empty (jv pass.kr), never form=", () => {
    const jv = loadCourse("jv");
    const names = gateNames(jv, "lexeme:pass.kr|form=");
    expect(names.rule.kind).toBe("label");
    expect(names.conditions.map(plain)).toEqual([{ ending: "none", gender: [] }]);
  });

  it("is no ending on mr's oblique, and names its gender by the language's label where the word does not part it out", () => {
    const mr = loadCourse("mr");
    expect(gateNames(mr, "lexeme:obl.sg|form=").conditions.map(plain)).toEqual([{ ending: "none", gender: [] }]);
    // अमितचा: the compiler writes the oblique's as nothing of its own there, so only the gender is named.
    const text = sentenceOf(mr, "s.cf04.4").forms["mr-Deva/standard"]?.text as TaggedText;
    expect(gateNames(mr, "lexeme:obl.sg|form=_yā;Gender=Masc", { text }).conditions.map(plain)).toEqual([{ gender: ["masculine"] }]);
  });

  it("is the ending as the sentence writes it, with its gender (sk -ou, feminine)", () => {
    const sk = loadCourse("sk");
    const text = sentenceOf(sk, "s.cf07.19").forms["sk-Latn/standard"]?.text as TaggedText;
    const names = gateNames(sk, "lexeme:ins.sg|form=ou;Gender=Fem", { text, tokens: [4] });
    expect(names.rule).toEqual({ kind: "label", label: "INS.SG" });
    expect(names.conditions.map(plain)).toEqual([{ ending: "-ou", gender: ["feminine"] }]);
    // A value the language gives no label of its own (sk's masculine) is left out, never shown as code.
    expect(gateNames(sk, "lexeme:acc.sg|form=;Gender=Masc").conditions.map(plain)).toEqual([{ ending: "none", gender: [] }]);
    expect(gateNames(sk, "lexeme:acc.pl|form=e;Gender=Fem").conditions.map(plain)).toEqual([{ gender: ["feminine"] }]);
  });

  it("is chg's ending in its Arabic script, read off the gate sentence's tested word", () => {
    const chg = loadCourse("chg", "chg-Arab/standard");
    const cards = gateSentences(chg).flatMap(({ sentence }) =>
      (sentence.tests ?? []).flatMap((test) => {
        const card = test.target === "lexeme:poss1s|form=Ŭm" ? makeGate(chg, sentence, test, "production") : undefined;
        return card?.template === "gate-produce" && card.tested.length > 0 ? [card] : [];
      }),
    );
    expect(cards.length).toBeGreaterThan(0);
    for (const card of cards) {
      const names = gateNames(chg, card.gate.target, { text: card.canonical, tokens: card.tested });
      const form = names.conditions[0];
      expect(form?.kind, card.item).toBe("form");
      if (form?.kind !== "form" || form.ending === undefined || form.ending === "none") continue;
      expect(form.ending.orthography).toBe("chg-Arab/standard");
      expect(surfaceOf(form.ending)).toMatch(/^-\p{Script=Arabic}/u);
    }
    expect(cards.some((card) => plain(gateNames(chg, card.gate.target, { text: card.canonical, tokens: card.tested }).conditions[0]) !== undefined)).toBe(true);
  });

  it("names no form= target with an id", () => {
    for (const [course, orth] of [["chg", "chg-Arab/standard"], ["jv", undefined]] as const) {
      const view = loadCourse(course, orth);
      for (const { sentence } of gateSentences(view))
        for (const test of sentence.tests ?? []) {
          if (!test.target.includes("|form=")) continue;
          for (const c of gateNames(view, test.target).conditions) expect(JSON.stringify(c)).not.toContain("form=");
        }
    }
  });
});
