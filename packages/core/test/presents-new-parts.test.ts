/**
 * Every new part of a lesson is presented in it (ADR 0050, a hard constraint), whichever cards the seed
 * draws and whatever media its words have. A lesson that brings in many words can spend the places of
 * the templates that present them (each capped a session) on some of them and leave the others with no
 * card it can still take: Marathi's colours lesson, thirteen new words, left out one or two of them for
 * about one seed in thirteen, and once its word for colour lost its clip (a rejected take, #470) the
 * cards drawn changed and a simulated learner's lesson left out two. The planner takes, of the cards
 * presenting a missing part, one that leaves the rest presentable.
 */
import { describe, expect, it } from "vitest";
import { plan } from "../src/learner/index.ts";
import { creditedParts } from "../src/learner/credit.ts";
import { allSentences, lessonNodes, LISTENING } from "../src/lesson/index.ts";
import { loadCourse } from "./learner-fixtures.ts";
import { walkPath } from "./planned.ts";

/** Seeds to plan the lesson with: the old planner left a word out at seeds 2 and 14. */
const SEEDS = 24;

describe("a lesson bringing in many words presents every one", () => {
  const course = loadCourse("mr", undefined);
  const nodes = lessonNodes(course);
  const at = nodes.findIndex((n) => n.node.id === "mr.u06.colours");
  const carried = new Set(allSentences(course).flatMap((s) => s.parts));
  it.each([
    ["with every card", undefined],
    // As where its words have no clips: no listening card to fall back on.
    ["with no listening cards", LISTENING],
  ] as const)("mr.u06.colours, %s", (_, exclude) => {
    const session = walkPath(course, { lessons: at + 1, ...(exclude === undefined ? {} : { exclude }) }).filter((s) => s.request.mode === "lesson").at(-1);
    if (session === undefined) throw new Error("no lesson walked");
    const wanted = (nodes[at]?.node.introduces ?? []).filter((part) => carried.has(part));
    expect(wanted.length).toBeGreaterThan(10);
    const left: string[] = [];
    for (let seed = 0; seed < SEEDS; seed++) {
      const planned = plan(course, session.state, session.request, { ...session.options, seed });
      const presented = new Set(planned.exercises.flatMap((ex) => creditedParts(ex)));
      for (const part of wanted) if (!presented.has(part)) left.push(`seed ${seed}: ${part}`);
    }
    expect(left).toEqual([]);
  }, 300_000);
});
