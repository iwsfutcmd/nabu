/**
 * One issue that tallies learners' reports (#429): the Reports workflow rewrites it after filing.
 *
 * It is a view of the issues labelled `report`, worked out afresh every run and never stored
 * anywhere else:
 * - per course, the open items, the reports waiting on them by kind, and the items closed as fixed
 *   (completed) or dismissed (not planned);
 * - the open items, most reported first.
 * Reports are counted from each open issue's body and comments (`reportsIn`), so a reviewer's own
 * comments are not counted. Closed items are only counted, so their comments are never fetched.
 * The issue is edited only when its text changes.
 */
import { issueKeyIn, reportsIn, type FiledReport } from "@nabu/core/reports";

export const SUMMARY_LABEL = "report-summary";
const MARKER = "<!-- nabu-report-summary -->";
/** Rows of the open-items table: an issue body must stay under GitHub's 65,536 characters. */
const TOP = 100;

export interface SummaryEnv {
  /** owner/name of the repository. */
  readonly repository: string;
  readonly githubToken: string;
}

export interface SummaryDeps {
  readonly fetch: typeof fetch;
  readonly log: (line: string) => void;
}

/** A report issue as the summary reads it. */
export interface ReportItem {
  readonly number: number;
  /** The item's key (`fa/s.6`), from the issue body's marker. */
  readonly key: string;
  readonly state: "open" | "fixed" | "dismissed";
  /** The reports it holds; read only for open items. */
  readonly reports: readonly FiledReport[];
}

const KINDS: readonly FiledReport["kind"][] = ["correction", "accept", "reject"];
const KIND_NAME: Readonly<Record<FiledReport["kind"], string>> = { correction: "correction", accept: "should accept", reject: "should reject", feedback: "feedback" };

const courseOf = (key: string): string => key.split("/")[0] ?? key;
const itemOf = (key: string): string => key.slice(courseOf(key).length + 1);
const tick = (s: string): string => `\`${s.replaceAll("`", "'")}\``;

/** The summary issue's body. */
export const summaryBody = (items: readonly ReportItem[], repository: string): string => {
  const search = (q: string): string => `https://github.com/${repository}/issues?q=${encodeURIComponent(q)}`;
  const courses = [...new Set(items.map((i) => courseOf(i.key)))].sort();
  const lines = [
    MARKER,
    "Learners' reports, tallied from the issues labelled `report` (docs/reports.md). The Reports workflow rewrites this issue whenever the tally changes: edits here are lost.",
    "",
  ];
  if (items.length === 0) return [...lines, "No reports yet."].join("\n");

  lines.push(
    "## By course",
    "",
    "| Course | Open items | Reports waiting | Corrections | Should accept | Should reject | Fixed | Dismissed |",
    "|---|--:|--:|--:|--:|--:|--:|--:|",
  );
  for (const course of courses) {
    const mine = items.filter((i) => courseOf(i.key) === course);
    const open = mine.filter((i) => i.state === "open");
    const waiting = open.flatMap((i) => i.reports);
    const count = (k: FiledReport["kind"]): number => waiting.filter((r) => r.kind === k).length;
    const openLink = `[${String(open.length)}](${search(`is:issue is:open label:report label:course:${course}`)})`;
    lines.push(
      `| ${tick(course)} | ${openLink} | ${String(waiting.length)} | ${KINDS.map((k) => String(count(k))).join(" | ")} | ${String(mine.filter((i) => i.state === "fixed").length)} | ${String(mine.filter((i) => i.state === "dismissed").length)} |`,
    );
  }

  const latest = (i: ReportItem): string => i.reports.reduce((m, r) => (r.reportedOn > m ? r.reportedOn : m), "");
  const open = items
    .filter((i) => i.state === "open")
    .toSorted((a, b) => b.reports.length - a.reports.length || latest(b).localeCompare(latest(a)) || a.number - b.number);
  lines.push("", "## Open items, most reported first", "");
  if (open.length === 0) {
    lines.push("None: every item has been dealt with.");
  } else {
    lines.push("| Reports | Course | Item | Kinds | Latest |", "|--:|---|---|---|---|");
    for (const i of open.slice(0, TOP)) {
      const kinds = KINDS.filter((k) => i.reports.some((r) => r.kind === k)).map((k) => KIND_NAME[k]);
      lines.push(`| ${String(i.reports.length)} | ${tick(courseOf(i.key))} | #${String(i.number)} ${tick(itemOf(i.key))} | ${kinds.join(", ")} | ${latest(i)} |`);
    }
    if (open.length > TOP) lines.push("", `…and ${String(open.length - TOP)} more: [every open item](${search("is:issue is:open label:report")}).`);
  }
  return lines.join("\n");
};

interface Issue {
  readonly number: number;
  readonly state: "open" | "closed";
  readonly state_reason?: string | null;
  readonly body?: string | null;
  readonly comments: number;
  readonly pull_request?: unknown;
}

/** Reads every report issue, then creates or edits the summary issue. Returns what it did. */
export const updateSummary = async (env: SummaryEnv, deps: SummaryDeps): Promise<"created" | "edited" | "unchanged"> => {
  const github = async <T>(path: string, init: RequestInit = {}): Promise<T> => {
    const res = await deps.fetch(`https://api.github.com/repos/${env.repository}${path}`, {
      ...init,
      headers: { authorization: `Bearer ${env.githubToken}`, accept: "application/vnd.github+json", "x-github-api-version": "2022-11-28", "content-type": "application/json" },
    });
    if (!res.ok) throw new Error(`GitHub ${init.method ?? "GET"} ${path}: ${String(res.status)} ${await res.text()}`);
    return (await res.json()) as T;
  };
  const all = async <T>(path: string): Promise<T[]> => {
    const out: T[] = [];
    for (let page = 1; ; page++) {
      const batch = await github<T[]>(`${path}${path.includes("?") ? "&" : "?"}per_page=100&page=${String(page)}`);
      out.push(...batch);
      if (batch.length < 100) return out;
    }
  };

  const items: ReportItem[] = [];
  for (const issue of await all<Issue>("/issues?labels=report&state=all")) {
    const key = issue.pull_request === undefined ? issueKeyIn(issue.body ?? "") : undefined;
    if (key === undefined) continue;
    if (issue.state === "closed") {
      items.push({ number: issue.number, key, state: issue.state_reason === "not_planned" ? "dismissed" : "fixed", reports: [] });
      continue;
    }
    const texts = [issue.body ?? ""];
    if (issue.comments > 0) texts.push(...(await all<{ body?: string | null }>(`/issues/${String(issue.number)}/comments`)).map((c) => c.body ?? ""));
    const seen = new Set<string>();
    const reports = texts.flatMap(reportsIn).filter((r) => !seen.has(r.id) && Boolean(seen.add(r.id)));
    items.push({ number: issue.number, key, state: "open", reports });
  }

  const body = summaryBody(items, env.repository);
  const existing = (await github<Issue[]>(`/issues?labels=${SUMMARY_LABEL}&state=open&per_page=100`)).filter((i) => i.pull_request === undefined);
  const current = existing.find((i) => (i.body ?? "").startsWith(MARKER));
  if (current === undefined) {
    const created = await github<{ number: number }>("/issues", { method: "POST", body: JSON.stringify({ title: "Reports: the tally", labels: [SUMMARY_LABEL], body }) });
    deps.log(`Opened the summary issue #${String(created.number)} (${String(items.length)} report issues).`);
    return "created";
  }
  if (current.body === body) {
    deps.log(`The summary #${String(current.number)} is up to date (${String(items.length)} report issues).`);
    return "unchanged";
  }
  await github(`/issues/${String(current.number)}`, { method: "PATCH", body: JSON.stringify({ body }) });
  deps.log(`Updated the summary #${String(current.number)} (${String(items.length)} report issues).`);
  return "edited";
};
