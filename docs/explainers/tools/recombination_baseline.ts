/**
 * Baseline for recombination: simulated learners (packages/core/test/simulator.ts) follow Continue
 * for N days; every card's first presentation is logged. A sentence card is "on a seen sentence"
 * when an earlier card was built from the same sentence; a "novel recombination" is a card on a
 * sentence never shown before whose every lexeme part was already in an earlier card.
 * The simulated learner learns parts, never chunks: this measures exposure, not learning.
 * Run from packages/core: node ../../docs/explainers/tools/recombination_baseline.ts 30 /tmp/learners.json
 */
import { writeFileSync } from "node:fs";
import { simulate } from "../../../packages/core/test/simulator.ts";
import { loadCourse } from "../../../packages/core/test/learner-fixtures.ts";

const TYPED = new Set(["translate-type.l1-l2", "complete-translation", "parts-whole"]);
const BUILD = new Set([...TYPED, "translate-tap.l1-l2", "speak", "speak.tier-0", "listen-speak"]);
const COMPREHEND = new Set(["choose-translation", "translate-tap.l2-l1", "gap-fill", "listen-select", "listen-tap", "listen-type", "whole-parts"]);
const COURSES: [string, string | undefined][] = [["es", undefined], ["apc", "apc-Latn/arabizi"], ["fa", undefined], ["sk", undefined], ["hbo", undefined], ["uz", "uz-Latn/standard"], ["mr", undefined], ["yue", undefined], ["grc", undefined], ["bar", undefined]];
const ABILITIES = [1.0, 1.3, 1.6];
const days = Number(process.argv[2] ?? 30);
const rows: Record<string, unknown>[] = [];
const median = (a: number[]): number => { const s = [...a].sort((x, y) => x - y); return s.length ? s[Math.floor(s.length / 2)]! : 0; };
for (const [ci, [id, orth]] of COURSES.entries()) {
  const course = loadCourse(id, orth);
  const sentenceIds = new Set<string>();
  for (const u of course.allUnits ?? course.units) for (const s of u.sentences) sentenceIds.add(s.id);
  for (const [ai, ability] of ABILITIES.entries()) {
    const first = new Set<string>();
    const exposures = new Map<string, number>();
    const lexSent = new Map<string, Set<string>>();
    const lexBuilt = new Map<string, Set<string>>();
    const c = { sentenceCards: 0, otherCards: 0, buildCards: 0, buildOnSeen: 0, buildNovel: 0, typedCards: 0, typedOnSeen: 0, typedNovel: 0, compCards: 0, compOnSeen: 0, compNovel: 0, buildExp1: 0, buildExp2: 0, buildExp3to5: 0, buildExp6plus: 0 };
    simulate(id, orth, 900 + ci * 10 + ai, ability, (e) => {
      if (e.type !== "exercise_presented") return;
      const ex = e.exercise;
      if (first.has(ex.id)) return;
      first.add(ex.id);
      if (!sentenceIds.has(ex.item)) { c.otherCards++; return; }
      c.sentenceCards++;
      const n = (exposures.get(ex.item) ?? 0) + 1;
      exposures.set(ex.item, n);
      const lex = ex.parts.filter((p) => p.startsWith("lexeme:"));
      const novel = n === 1 && lex.every((p) => lexSent.has(p));
      if (BUILD.has(ex.template)) {
        c.buildCards++; if (n > 1) c.buildOnSeen++; if (novel) c.buildNovel++;
        if (n === 1) c.buildExp1++; else if (n === 2) c.buildExp2++; else if (n <= 5) c.buildExp3to5++; else c.buildExp6plus++;
        for (const p of lex) (lexBuilt.get(p) ?? lexBuilt.set(p, new Set()).get(p)!).add(ex.item);
      }
      if (TYPED.has(ex.template)) { c.typedCards++; if (n > 1) c.typedOnSeen++; if (novel) c.typedNovel++; }
      if (COMPREHEND.has(ex.template)) { c.compCards++; if (n > 1) c.compOnSeen++; if (novel) c.compNovel++; }
      for (const p of lex) (lexSent.get(p) ?? lexSent.set(p, new Set()).get(p)!).add(ex.item);
    }, { days, follow: "continue" });
    const per = [...lexSent.values()].map((s) => s.size);
    const built = [...lexBuilt.values()].map((s) => s.size);
    rows.push({
      course: id, learner: `ability ${ability}`, days, ...c,
      distinctSentences: exposures.size, maxCardsOnOneSentence: Math.max(...exposures.values()),
      lexemesMet: per.length, medianSentencesPerLexeme: median(per), lexemesInOneSentence: per.filter((x) => x === 1).length,
      lexemesBuilt: built.length, medianSentencesBuiltPerLexeme: median(built), lexemesBuiltInOneSentence: built.filter((x) => x === 1).length,
    });
    console.error(id, ability, JSON.stringify(c));
  }
}
writeFileSync(process.argv[3]!, JSON.stringify(rows));
