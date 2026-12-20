/**
 * The issue that tallies learners' reports (#429): counts per course and open items, most
 * reported first, read from the `report` issues against a fake GitHub; edited only on a change.
 */
import { issueOf, reportSection, submissionOf } from "@nabu/core/reports";
import type { AnswerReported, OrthographyId, SentenceReported } from "@nabu/schema";
import { describe, expect, it } from "vitest";
import { SUMMARY_LABEL, summaryBody, updateSummary } from "../src/report-summary.ts";

const meta = { schema: 2 as const, device: "d", session: "00000000-0000-7000-8000-00000000abcd", clientTime: "2026-11-04T15:08:00.000+02:00", localDate: "2026-11-04", tz: "Asia/Beirut", bundle: "b".repeat(64) };
const id = (n: number): string => `00000000-0000-7000-8000-${String(n).padStart(12, "0")}`;
const correction = (n: number, item: string, localDate = "2026-11-04"): SentenceReported => ({
  ...meta,
  localDate,
  id: id(n),
  type: "sentence_reported",
  course: "fa",
  orthography: "fa-Arab/standard" as OrthographyId,
  support: "en",
  item,
  shown: { forms: { "fa-Arab/standard": { text: "سلام مریم!" } } },
  correction: { forms: { "fa-Arab/standard": { text: "سلام، مریم!" } } },
});
const claim = (n: number): AnswerReported => ({
  ...meta,
  id: id(n),
  type: "answer_reported",
  course: "apc",
  orthography: "apc-Latn/arabizi" as OrthographyId,
  support: "en",
  answer: id(900 + n),
  exercise: { id: "translate-type.l1-l2:s.home.10", template: "translate-type.l1-l2", item: "s.home.10", parts: [] },
  text: "men wen enta",
});

interface FakeIssue {
  number: number;
  state: "open" | "closed";
  state_reason?: string;
  body: string;
  comments: string[];
  labels: string[];
}

const fakeGithub = (issues: FakeIssue[]) => {
  const calls: { method: string; url: string; body?: unknown }[] = [];
  const json = (body: unknown): Response => new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
  const fetchFake: typeof fetch = (input, init) => {
    const url = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
    const method = init?.method ?? "GET";
    const body = typeof init?.body === "string" ? (JSON.parse(init.body) as Record<string, unknown>) : undefined;
    calls.push({ method, url: url.pathname + url.search, body });
    const page = Number(url.searchParams.get("page") ?? "1");
    if (method === "GET" && url.pathname.endsWith("/issues")) {
      const label = url.searchParams.get("labels") ?? "";
      const state = url.searchParams.get("state") ?? "open";
      const found = issues.filter((i) => i.labels.includes(label) && (state === "all" || i.state === state));
      return Promise.resolve(json(page > 1 ? [] : found.map((i) => ({ number: i.number, state: i.state, state_reason: i.state_reason ?? null, body: i.body, comments: i.comments.length }))));
    }
    const comments = /\/issues\/(\d+)\/comments$/u.exec(url.pathname);
    if (method === "GET" && comments !== null) return Promise.resolve(json(page > 1 ? [] : (issues.find((i) => i.number === Number(comments[1]))?.comments ?? []).map((c) => ({ body: c }))));
    if (method === "POST" && url.pathname.endsWith("/issues")) {
      issues.push({ number: 999, state: "open", body: String(body?.["body"]), comments: [], labels: [SUMMARY_LABEL] });
      return Promise.resolve(json({ number: 999 }));
    }
    const edit = /\/issues\/(\d+)$/u.exec(url.pathname);
    if (method === "PATCH" && edit !== null) {
      const issue = issues.find((i) => i.number === Number(edit[1]));
      if (issue !== undefined) issue.body = String(body?.["body"]);
      return Promise.resolve(json({}));
    }
    return Promise.resolve(json({}));
  };
  return { calls, deps: { fetch: fetchFake, log: () => undefined } };
};

const reportIssue = (number: number, first: SentenceReported | AnswerReported, later: readonly (SentenceReported | AnswerReported)[] = [], extra: readonly string[] = []): FakeIssue => ({
  number,
  state: "open",
  body: issueOf(submissionOf(first), undefined).body,
  comments: [...later.map((e) => reportSection(submissionOf(e))), ...extra],
  labels: ["report"],
});

describe("the report tally", () => {
  it("counts reports per course and lists open items, most reported first", async () => {
    const issues = [
      reportIssue(10, correction(1, "s.1")),
      reportIssue(11, correction(2, "s.2"), [correction(3, "s.2", "2026-11-09"), { ...claim(4), course: "fa", exercise: { ...claim(4).exercise, item: "s.2" } }], ["A reviewer: looking at it."]),
      reportIssue(12, claim(5)),
      { ...reportIssue(13, correction(6, "s.3")), state: "closed" as const, state_reason: "completed" },
      { ...reportIssue(14, correction(7, "s.4")), state: "closed" as const, state_reason: "not_planned" },
    ];
    const { calls, deps } = fakeGithub(issues);
    expect(await updateSummary({ repository: "iwsfutcmd/nabu", githubToken: "t" }, deps)).toBe("created");
    const body = issues.find((i) => i.number === 999)?.body ?? "";
    expect(body).toContain("| `apc` | [1](");
    expect(body).toMatch(/\| `fa` \| \[2\]\([^)]+\) \| 4 \| 3 \| 1 \| 0 \| 1 \| 1 \|/u);
    const rows = body.split("\n").filter((l) => /^\| \d+ \| /u.test(l));
    expect(rows[0]).toBe("| 3 | `fa` | #11 `s.2` | correction, should accept | 2026-11-09 |");
    expect(rows.map((r) => r.split(" | ")[2])).toEqual(["#11 `s.2`", "#10 `s.1`", "#12 `s.home.10`"]);
    // Closed items are counted, never read.
    expect(calls.some((c) => c.url.includes("/issues/13/comments") || c.url.includes("/issues/14/comments"))).toBe(false);
  });

  it("edits the summary only when the tally changes", async () => {
    const issues = [reportIssue(10, correction(1, "s.1"))];
    const { calls, deps } = fakeGithub(issues);
    const env = { repository: "iwsfutcmd/nabu", githubToken: "t" };
    expect(await updateSummary(env, deps)).toBe("created");
    expect(await updateSummary(env, deps)).toBe("unchanged");
    issues[0]?.comments.push(reportSection(submissionOf(correction(2, "s.1"))));
    expect(await updateSummary(env, deps)).toBe("edited");
    expect(calls.filter((c) => c.method !== "GET").map((c) => c.method)).toEqual(["POST", "PATCH"]);
  });

  it("says so when there are no reports, and counts a repeated comment once", async () => {
    expect(summaryBody([], "iwsfutcmd/nabu")).toContain("No reports yet.");
    // A run that fails partway may post one comment twice (report-issues.ts).
    const issues = [reportIssue(10, correction(1, "s.1"), [correction(2, "s.1"), correction(2, "s.1")])];
    const { deps } = fakeGithub(issues);
    await updateSummary({ repository: "iwsfutcmd/nabu", githubToken: "t" }, deps);
    expect(issues.find((i) => i.number === 999)?.body).toContain("| 2 | `fa` | #10 `s.1` |");
  });
});
