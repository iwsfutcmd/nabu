/**
 * A tapped word's dialog (ADR 0157): the word as tapped, what it means, and each entry's forms: a
 * table of its paradigm's cells (apc) or of the forms the course writes, each named as the language
 * names it, the tapped word's own marked. Server-rendered: the dialog's body (`GlossContent`), as the
 * modal portals it out of the app.
 */
import { allSentences, formCellAt, lexemeForms, lexemesOf, type CourseView } from "@nabu/core/lesson";
import type { TaggedText } from "@nabu/schema";
import type { JSX } from "react";
import { describe, expect, it } from "vitest";
import { GlossContent, useGlosses } from "../src/player/Gloss.tsx";
import { loadCourse } from "./course.ts";
import { render } from "./render.tsx";

/** The first token of the course's sentences that writes the lexeme, and its text. */
const tapOf = (course: CourseView, lexeme: string): { readonly text: TaggedText; readonly token: number } => {
  for (const s of allSentences(course)) {
    const text = s.forms[course.orthography]?.text;
    const token = text?.tokens.findIndex((t) => lexemesOf(t).some((l) => l.lexeme === lexeme)) ?? -1;
    if (text !== undefined && token >= 0) return { text, token };
  }
  throw new Error(`no token writes ${lexeme}`);
};

const Content = ({ course, tap }: { readonly course: CourseView; readonly tap: { readonly text: TaggedText; readonly token: number } }): JSX.Element => (
  <GlossContent course={course} tap={tap} glosses={useGlosses(course, tap)} ruby={false} marks="show" onClose={() => undefined} />
);

describe("a tapped word's dialog (ADR 0157)", () => {
  const apc = loadCourse("apc", "apc-Arab/standard");

  it("lists a verb's paradigm, each form named, the tapped word's own marked", () => {
    const tap = tapOf(apc, "lexeme:shereb");
    const html = render(<Content course={apc} tap={tap} />);
    const rows = lexemeForms(apc, "lexeme:shereb")?.rows ?? [];
    expect(html).toContain('data-gloss-forms="lexeme:shereb"');
    expect(html).toContain('data-forms-source="paradigm"');
    expect([...html.matchAll(/data-form-cell="/gu)]).toHaveLength(rows.length);
    const he = html.slice(html.indexOf('data-form-cell="Aspect=Imp;Gender=Masc;Mood=Ind;Number=Sing;Person=3"'));
    expect(he.slice(0, he.indexOf("</tr>")).replace(/<[^>]+>/gu, "")).toContain("bi-: he (present)");
    // Exactly one row is the tapped word's, and it is the cell its token stands in.
    const current = [...html.matchAll(/data-form-cell="([^"]*)"[^>]*data-current=""/gu)].map((m) => m[1]);
    expect(current).toEqual([formCellAt(apc, tap.text, tap.token, "lexeme:shereb")]);
    expect(html).toContain('aria-current="true"');
    expect(html).toContain("this word");
    // The chrome's direction is the UI's; each form is a text of its own in its script's direction.
    expect(html).toMatch(/^<div[^>]*lang="en"[^>]*dir="ltr"/u);
    const table = html.slice(html.indexOf("data-gloss-forms"));
    expect(table).toMatch(/<span lang="apc-Arab-LB" dir="rtl"/u);
  });

  it("glosses a word made of several lexemes piece by piece, a zero with the piece that says it (ADR 0164: tengo)", () => {
    const es = loadCourse("es");
    const tap = tapOf(es, "lexeme:tener");
    const html = render(<Content course={es} tap={tap} />);
    const section = html.slice(html.indexOf("data-gloss-parts"));
    const line = section.slice(0, section.indexOf("</ol>"));
    const cells = [...line.matchAll(/data-line-cell="([^"]+)"/gu)].map((m) => m[1]);
    expect(cells[0]).toBe("lexeme:tener");
    // The present writes nothing in tengo: no ∅ of its own, its label with the ending's (PRS.1SG), each named.
    const present = cells.find((c) => c?.split(" ").includes("lexeme:pres"));
    expect(present).toBeDefined();
    const at = line.slice(line.indexOf(`data-line-cell="${present ?? ""}"`));
    const cell = at.slice(0, at.indexOf("</li>"));
    expect(cell).not.toContain("data-part-zero");
    expect(cell).toContain('<abbr title="present" aria-label="present">PRS</abbr>');
    // The line runs in the word's direction; its labels left to right.
    expect(section).toMatch(/<ol[^>]*dir="ltr"[^>]*data-leipzig=""/u);
    // A word of one lexeme has no line (bien); hbo הַגָּן: הַ "the" - גָּן garden.SG, right to left.
    expect(render(<Content course={es} tap={tapOf(es, "lexeme:bien")} />)).not.toContain("data-gloss-parts");
    const hbo = loadCourse("hbo");
    const garden = render(<Content course={hbo} tap={tapOf(hbo, "lexeme:gan")} />);
    const gardenLine = garden.slice(garden.indexOf("data-gloss-parts"));
    expect([...gardenLine.matchAll(/data-line-cell="([^"]+)"/gu)].map((m) => m[1])).toEqual(["lexeme:ha", "lexeme:gan lexeme:sg"]);
    expect(gardenLine).toMatch(/<ol[^>]*dir="rtl"[^>]*data-leipzig=""/u);
    expect(gardenLine).toContain(">SG</abbr>");
  });

  it("lists no forms for a word the course writes in one form only", () => {
    const hbo = loadCourse("hbo");
    // A name no rule inflects, written אַבְרָהָם only (every hbo noun has a paradigm since 2026-12-05, gan too).
    const html = render(<Content course={hbo} tap={tapOf(hbo, "lexeme:avraham")} />);
    expect(html).toContain("data-gloss-id");
    expect(html).not.toContain('data-gloss-forms="lexeme:avraham"');
  });

  it("names whose forms a table lists where the word writes several lexemes with forms (es échale: echar + le)", () => {
    const es = loadCourse("es");
    const tables = (html: string): readonly string[] => [...html.matchAll(/data-gloss-forms="([^"]*)"/gu)].map((m) => m[1] ?? "");
    // A word writing one lexeme: one table, unnamed.
    const tengo = render(<Content course={es} tap={tapOf(es, "lexeme:tener")} />);
    expect(tables(tengo)).toEqual(["lexeme:tener"]);
    expect(tengo).not.toContain("formsOf");
    // échale: echar's forms, then le's, each headed by its lexeme as written.
    const sentence = allSentences(es).find((s) => s.id === "s.u14.12")?.forms[es.orthography]?.text;
    if (sentence === undefined) throw new Error("no s.u14.12");
    const echale = render(<Content course={es} tap={{ text: sentence, token: sentence.tokens.findIndex((t) => t.surface === "échale") }} />);
    expect(tables(echale)).toEqual(["lexeme:echar", "lexeme:le"]);
    expect([...echale.matchAll(/formsOf/gu)]).toHaveLength(2);
  });

  it("runs a form's several spellings in their own direction, so the rule between them falls between them (hbo יַאֲרִיכוּ, יַאֲרִכוּן)", () => {
    const hbo = loadCourse("hbo");
    // הֶאֱרִיךְ's imperfect plural, with the paragogic nun and without (JM § 44e); הָלַךְ's imperative was the example
    // until its free forms went (2026-12-07).
    const html = render(<Content course={hbo} tap={tapOf(hbo, "lexeme:heerikh")} />);
    const ways = [...html.matchAll(/<span[^>]*data-form-ways="(\d+)"[^>]*>/gu)];
    const several = ways.filter((m) => Number(m[1]) > 1);
    expect(several.length).toBeGreaterThan(0);
    // Right to left inside left-to-right chrome: each run takes the script's direction, not the chrome's.
    for (const [tag] of ways) expect(tag).toContain('dir="rtl"');
    expect(html).toMatch(/^<div[^>]*dir="ltr"/u);
  });

  it("lists what a word is made of, in the word's direction (ADR 0163)", () => {
    const fa = loadCourse("fa", "fa-Arab/standard");
    const html = render(<Content course={fa} tap={tapOf(fa, "lexeme:daneshju")} />);
    expect(html).toContain('data-gloss-made-of="lexeme:daneshju"');
    const list = html.slice(html.indexOf("data-gloss-made-of"));
    expect(list).toContain("Made of");
    // دانش "knowledge" + جستن "to seek", in that order, the list right to left inside the chrome's left to right.
    const parts = [...list.matchAll(/data-part="([^"]*)"/gu)].map((m) => m[1]);
    expect(parts).toEqual(["lexeme:danesh", "lexeme:jostan"]);
    expect(list).toMatch(/<ul[^>]*dir="rtl"/u);
    expect(list.replace(/<[^>]+>/gu, " ")).toContain("knowledge");
    // A word the lexicon lists no parts for has none.
    expect(render(<Content course={fa} tap={tapOf(fa, "lexeme:ketab")} />)).not.toContain("data-gloss-made-of");
  });

  it("says where a word is said and lists the words said elsewhere for its meaning (ADR 0177: jv punika, iki)", () => {
    const jv = loadCourse("jv");
    const html = render(<Content course={jv} tap={tapOf(jv, "lexeme:punika")} />);
    const entry = html.slice(html.indexOf('data-gloss-id="lexeme:punika"'));
    expect(entry.slice(0, entry.indexOf("</dd>"))).toMatch(/data-gloss-where="named"[^>]*>(<[^>]+>)*krama</u);
    const others = html.slice(html.indexOf('data-gloss-counterparts="lexeme:punika"'));
    expect(others.slice(0, others.indexOf("</section>")).replace(/<[^>]+>/gu, "")).toContain("Said elsewhere");
    expect(others).toContain('data-gloss-counterpart="lexeme:iki"');
    const iki = others.slice(others.indexOf('data-gloss-counterpart="lexeme:iki"'));
    expect(iki.slice(0, iki.indexOf("</div>")).replace(/<[^>]+>/gu, "")).toContain("ngoko");
    // A course that says nothing of where its words are said shows nothing of it.
    const es = loadCourse("es");
    const bien = render(<Content course={es} tap={tapOf(es, "lexeme:bien")} />);
    expect(bien).not.toContain("data-gloss-where");
    expect(bien).not.toContain("data-gloss-counterparts");
  });
});

describe("a tapped word's dialog in debug mode (issue #115)", () => {
  const apc = loadCourse("apc", "apc-Arab/standard");
  const tap = tapOf(apc, "lexeme:shereb");
  const Linked = (): JSX.Element => (
    <GlossContent course={apc} tap={tap} glosses={useGlosses(apc, tap)} ruby={false} marks="show" onClose={() => undefined} entryLink={(id) => `#/data/${id}`} />
  );

  it("shows each entry's lexeme id, left to right, with a button that copies a link to it", () => {
    const html = render(<Linked />);
    const ids = [...html.matchAll(/data-gloss-id="([^"]*)"/gu)].map((m) => m[1]);
    expect(ids).toContain("lexeme:shereb");
    expect([...html.matchAll(/data-gloss-debug="([^"]*)"/gu)].map((m) => m[1])).toEqual(ids);
    expect(html).toMatch(/<code[^>]*dir="ltr"[^>]*>(<[^>]+>)*lexeme:shereb</u);
    expect([...html.matchAll(/data-action="copy-entry-link"/gu)]).toHaveLength(ids.length);
  });

  it("shows nothing of the kind outside debug mode", () => {
    const html = render(<Content course={apc} tap={tap} />);
    expect(html).not.toContain("data-gloss-debug");
    expect(html).not.toContain("copy-entry-link");
  });
});
