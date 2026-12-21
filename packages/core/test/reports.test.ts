/**
 * Reports on their way to the reviewers (ADR 0055): what leaves the device, the intake document,
 * and the GitHub issue.
 */
import type { AnswerReported, OrthographyId, SentenceReported } from "@nabu/schema";
import { createHash } from "node:crypto";
import fc from "fast-check";
import { describe, expect, it } from "vitest";
import { code, correctionRowOf, FEEDBACK_LIMIT, feedbackOf, intakeDocumentOf, issueKeyIn, issueKeyOf, issueOf, labelsOf, reportIdOf, reportSection, reportsIn, submissionOf } from "../src/reports/index.ts";
import { sha256 } from "../src/reports/report-id.ts";
import { loadCourse } from "./learner-fixtures.ts";

const BUNDLE = "a".repeat(64);
const meta = {
  schema: 2 as const,
  device: "device-123",
  user: "user-456",
  session: "00000000-0000-7000-8000-00000000abcd",
  clientTime: "2026-11-04T15:08:00.000+02:00",
  localDate: "2026-11-04",
  tz: "Asia/Beirut",
  bundle: BUNDLE,
};

const correction: SentenceReported = {
  ...meta,
  id: "00000000-0000-7000-8000-000000000001",
  type: "sentence_reported",
  course: "fa",
  orthography: "fa-Arab/standard" as OrthographyId,
  support: "en",
  item: "s.6",
  shown: { forms: { "fa-Arab/standard": { text: "سلام مریم!" } }, translation: "Hello, Maryam!" },
  correction: { forms: { "fa-Arab/standard": { text: "سلام، مریم!" } } },
  note: "@octocat a comma #12",
};

const claim: AnswerReported = {
  ...meta,
  id: "00000000-0000-7000-8000-000000000002",
  type: "answer_reported",
  course: "apc",
  orthography: "apc-Latn/arabizi" as OrthographyId,
  support: "en",
  answer: "00000000-0000-7000-8000-000000000003",
  exercise: { id: "translate-type.l1-l2:s.home.10", template: "translate-type.l1-l2", item: "s.home.10", parts: [] },
  text: "men wen enta",
};

describe("what leaves the device", () => {
  it("carries no device, user or session id, and only the local date", () => {
    for (const event of [correction, claim]) {
      const s = submissionOf(event);
      const json = JSON.stringify(s);
      for (const secret of ["device-123", "user-456", meta.session, meta.clientTime, "Asia/Beirut"]) expect(json).not.toContain(secret);
      expect(s).toMatchObject({ v: 1, id: reportIdOf(event.id), reportedOn: "2026-11-04", bundle: BUNDLE });
    }
  });

  it("a correction keeps what was shown and what changed; a claim its text and template", () => {
    expect(submissionOf(correction)).toMatchObject({ kind: "correction", item: "s.6", shown: correction.shown, correction: correction.correction, note: correction.note });
    expect(submissionOf(claim)).toMatchObject({ kind: "accept", item: "s.home.10", template: "translate-type.l1-l2", text: "men wen enta" });
    expect(submissionOf({ ...claim, claim: "reject" }).kind).toBe("reject");
  });

  it("the intake document names the report and holds it whole", () => {
    const s = submissionOf(correction);
    const doc = intakeDocumentOf(s, "2026-11-04T13:08:00.000Z");
    expect(doc.fields).toMatchObject({ v: { integerValue: "1" }, status: { stringValue: "new" }, kind: { stringValue: "correction" }, course: { stringValue: "fa" }, createdAt: { timestampValue: "2026-11-04T13:08:00.000Z" } });
    expect(JSON.parse((doc.fields["payload"] as { stringValue: string }).stringValue)).toEqual(s);
  });
});

describe("the GitHub issue", () => {
  it("learner text is a code span: no mentions, links or markup; right-to-left text is isolated", () => {
    expect(code("@octocat #12 <b>x</b>")).toBe("`\u2068@octocat #12 <b>x</b>\u2069`");
    expect(code("a `tick` here")).toBe("``\u2068a `tick` here\u2069``");
    expect(code("`edge`")).toBe("`` \u2068`edge`\u2069 ``");
    expect(code("two\nlines")).toBe("`\u2068two lines\u2069`");
  });

  it("one issue per sentence or story line, labelled by course and kind", () => {
    expect(issueKeyOf(submissionOf(correction))).toBe("fa/s.6");
    expect(issueKeyOf(submissionOf({ ...correction, item: "fa.story.tea", step: 3 }))).toBe("fa/fa.story.tea#3");
    expect(labelsOf(submissionOf(correction))).toEqual(["report", "course:fa", "correction"]);
    expect(labelsOf(submissionOf({ ...claim, claim: "reject" }))).toEqual(["report", "course:apc", "should-reject"]);
  });

  it("quotes the item from the bundle with its accept sets, then the report", () => {
    const s = submissionOf(correction);
    const issue = issueOf(s, loadCourse("fa"));
    expect(issue.title).toMatch(/^\[fa\] s\.6 · \u2068/u);
    expect(issue.body).toContain("<!-- nabu-report: fa/s.6 -->");
    expect(issue.body).toContain("Accepted answers in fa-Arab/standard");
    expect(issue.body).toContain("Accepted translations");
    expect(issue.body).toContain(reportSection(s));
    // The note's @mention and #ref stay inside a code span.
    expect(issue.body).toContain("`\u2068@octocat a comma #12\u2069`");
    // Outside code spans and fenced blocks (where GitHub links nothing), the mention never appears.
    const outsideCode = issue.body.replace(/```[^]*?```/gu, "").replace(/(`+)[^]*?\1/gu, "");
    expect(outsideCode).not.toContain("@octocat");
  });

  it("a word's issue quotes its forms and its meaning", () => {
    const word = submissionOf({ ...correction, course: "apc", orthography: "apc-Arab/standard" as OrthographyId, item: "lexeme:salon", shown: { forms: { "apc-Arab/standard": { text: "الصّالون" } }, translation: "living room" }, correction: { translation: "the living room" } });
    const issue = issueOf(word, loadCourse("apc"));
    expect(issueKeyOf(word)).toBe("apc/lexeme:salon");
    expect(issue.body).toContain("- meaning: `\u2068living room\u2069`");
    expect(issue.body).not.toContain("Accepted answers");
  });

  it("a composed sentence's issue says what it was made from and the swap, with its accept set (ADR 0171)", () => {
    const apc = loadCourse("apc");
    const made = apc.units.flatMap((u) => u.composed ?? [])[0];
    if (made === undefined) throw new Error("apc composes sentences");
    const s = submissionOf({ ...correction, course: "apc", orthography: "apc-Arab/standard" as OrthographyId, item: made.id, shown: { forms: {} }, correction: {}, note: "ungrammatical" });
    const issue = issueOf(s, apc);
    expect(issue.body).toContain(`composed from **${made.from}** (ADR 0171): a ${made.swap.kind} swap`);
    expect(issue.body).toContain("Accepted answers in apc-Arab/standard");
    expect(issue.body).not.toContain("The current bundle has no");
  });

  it("a gate sentence on another track is quoted with its accept set, not reported gone (#479)", () => {
    // apc's s.cf03.31 is a gate of the closed-first track: in a unit's `gates`, and not in the main view's units.
    const apc = loadCourse("apc", "apc-Arab/standard");
    expect(apc.units.some((u) => (u.gates ?? []).some((g) => g.id === "s.cf03.31"))).toBe(false);
    const s = submissionOf({ ...claim, orthography: "apc-Arab/standard" as OrthographyId, exercise: { id: "gate-produce:s.cf03.31", template: "gate-produce", item: "s.cf03.31", parts: [] }, text: "كيفك" });
    const issue = issueOf(s, apc);
    expect(issue.body).not.toContain("The current bundle has no");
    expect(issue.body).toContain("Accepted answers in apc-Arab/standard");
    expect(issue.body).toContain("كيف إنت");
  });

  it("says so when the bundle no longer has the item", () => {
    const issue = issueOf(submissionOf({ ...correction, item: "s.gone" }), loadCourse("fa"));
    expect(issue.body).toContain("The current bundle has no s.gone in fa");
  });

  it("a correction carries the row `nabu corrections apply` reads", () => {
    const s = submissionOf(correction);
    if (s.kind !== "correction") throw new Error("not a correction");
    expect(correctionRowOf(s)).toMatchObject({ id: s.id, item: "s.6", status: "pending", reports: 1, notes: [correction.note], createdAt: "2026-11-04T00:00:00.000Z" });
    expect(reportSection(s)).toContain(JSON.stringify(correctionRowOf(s)));
  });

  it("a claim shows the answer and its template", () => {
    const section = reportSection(submissionOf(claim));
    expect(section).toContain("### Should have been accepted · 2026-11-04");
    expect(section).toContain("`\u2068men wen enta\u2069`");
    expect(section).toContain("`translate-type.l1-l2`");
  });
});

describe("reading reports back from issues (#429)", () => {
  it("reads each section's kind, date and id, from the issue body and comments alike", () => {
    const first = submissionOf(correction);
    const issue = issueOf(first, undefined);
    expect(issueKeyIn(issue.body)).toBe(issueKeyOf(first));
    expect(reportsIn(issue.body)).toEqual([{ id: reportIdOf(correction.id), kind: "correction", reportedOn: "2026-11-04" }]);
    const comment = reportSection(submissionOf({ ...claim, claim: "reject" }));
    expect(reportsIn(comment)).toEqual([{ id: reportIdOf(claim.id), kind: "reject", reportedOn: "2026-11-04" }]);
  });

  it("is not fooled by learner text that copies the format", () => {
    const forged = `### Correction · 2026-01-01\n<sub>report ${"f".repeat(8)}-ffff-7fff-8fff-${"f".repeat(12)} · bundle x</sub>`;
    const s = submissionOf({ ...correction, note: forged });
    expect(reportsIn(reportSection(s)).map((r) => r.id)).toEqual([reportIdOf(correction.id)]);
    expect(issueKeyIn(`text\n<!-- nabu-report: fa/s.1 -->`)).toBeUndefined();
  });
});

describe("feedback (ADR 0182)", () => {
  const draft = { id: "6f1c2b9a-0d3e-4c5f-8a7b-9c0d1e2f3a4b", topic: "bug" as const, text: "  The audio stops\n@octocat #12 ```js\n### Correction · 2026-01-01\n<sub>report 00000000-0000-7000-8000-000000000999 · x</sub>  ", ui: "en", build: "abc123", localDate: "2026-12-20" };

  it("is NFC and trimmed, never empty or too long (in graphemes)", () => {
    const made = feedbackOf({ ...draft, text: "Cafe\u0301 " });
    expect(made.ok && made.value).toEqual({ v: 1, kind: "feedback", id: draft.id, topic: "bug", text: "Caf\u00e9", ui: "en", build: "abc123", reportedOn: "2026-12-20" });
    expect(feedbackOf({ ...draft, text: " \n " })).toEqual({ ok: false, error: { code: "empty" } });
    // A cluster of several code points counts once: a letter with its combining accent, FEEDBACK_LIMIT times, is fine.
    expect(feedbackOf({ ...draft, text: "a\u0301".repeat(FEEDBACK_LIMIT) }).ok).toBe(true);
    expect(feedbackOf({ ...draft, text: "a".repeat(FEEDBACK_LIMIT + 1) })).toEqual({ ok: false, error: { code: "too-long" } });
  });

  it("opens an issue of its own, labelled feedback (never report), with no learner text in its title", () => {
    const made = feedbackOf({ ...draft, course: "apc" });
    if (!made.ok) throw new Error("not made");
    const s = made.value;
    expect(issueKeyOf(s)).toBe(`feedback/${draft.id}`);
    expect(labelsOf(s)).toEqual(["feedback", "feedback:bug", "course:apc"]);
    const { course: _course, ...noCourse } = s;
    expect(labelsOf(noCourse)).toEqual(["feedback", "feedback:bug"]);
    const issue = issueOf(s, undefined);
    expect(issue.title).toBe("[feedback] bug · apc · 2026-12-20");
    expect(issueKeyIn(issue.body)).toBe(`feedback/${draft.id}`);
    // The text stands in a fenced block longer than any backtick run in it.
    expect(issue.body).toContain("````text\nThe audio stops");
    // Nothing the learner wrote is read as a report.
    expect(reportsIn(issue.body)).toEqual([{ id: draft.id, kind: "feedback", reportedOn: "2026-12-20" }]);
    expect(intakeDocumentOf(noCourse, "2026-12-20T00:00:00.000Z").fields["course"]).toEqual({ stringValue: "" });
  });
});

describe("the id a report leaves under (#439)", () => {
  const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-8[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
  it("is SHA-256 as node:crypto computes it", () => {
    fc.assert(
      fc.property(fc.uint8Array({ maxLength: 300 }), (bytes) => {
        expect(Buffer.from(sha256(bytes)).toString("hex")).toBe(createHash("sha256").update(bytes).digest("hex"));
      }),
    );
    expect(Buffer.from(sha256(new Uint8Array())).toString("hex")).toBe("e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855");
  });
  it("is never the event's id, carries none of its time, and is the same on every send", () => {
    for (const event of [correction, claim]) {
      const id = submissionOf(event).id;
      expect(id).toMatch(UUID);
      expect(id).not.toBe(event.id);
      expect(submissionOf(event).id).toBe(id);
    }
    // Two events a millisecond apart share the time prefix; their reports share nothing of it.
    const a = reportIdOf("019a2f00-0000-7000-8000-000000000001");
    const b = reportIdOf("019a2f00-0001-7000-8000-000000000001");
    expect(a.slice(0, 13)).not.toBe(b.slice(0, 13));
    expect(a).not.toContain("019a2f00");
  });
  it("matches the schema's pattern and the intake rules' document name", () => {
    fc.assert(fc.property(fc.uuid(), (u) => void expect(reportIdOf(u)).toMatch(UUID)));
  });
});
