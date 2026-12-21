/**
 * Reports a learner makes, on their way to the course's reviewers (ADR 0055), pure:
 * - **What leaves the device** (`submissionOf`): a correction (sentence_reported) or a claim about
 *   an answer (answer_reported), with no device, user or session id, and only the local date.
 * - **The intake document** (`intakeDocumentOf`): the Firestore document the app creates, one per
 *   report, named by `reportIdOf` its event's id: the same each send, so a retry is the same
 *   document, and carrying no time (an event's v7 id would, #439).
 * - **The GitHub issue** (`issueOf`, `reportSection`): one issue per sentence or story line,
 *   quoting it from the bundle with its accept sets, and one section per report.
 *
 * - **What came of them** (`reportsOf`, status.ts, ADR 0115): each of a device's reports compared
 *   with the course its bundle has now, on the device.
 * - **Feedback** (`feedbackOf`, ADR 0182): about the app or a course as a whole, not one card. It is
 *   no learner event: one issue each, labelled `feedback`, never `report`.
 *
 * Learner text goes into issues inside code spans, so it cannot mention anyone, link an issue or
 * inject markup. Language data is bidi-isolated (FSI…PDI), so right-to-left text stays readable in
 * left-to-right Markdown.
 */
import type { AnswerReported, AnswerSubmission, CorrectionFields, CorrectionSubmission, FeedbackSubmission, ReportSubmission, SentenceCorrection, SentenceReported } from "@nabu/schema";
import { correctable } from "../corrections/index.ts";
import { type CourseView } from "../lesson/course.ts";
import { err, ok, type Result } from "../result.ts";
import { graphemeCount, graphemes } from "../text/graphemes.ts";
import { surfaceOf } from "../text/tagged-text.ts";
import { reportIdOf } from "./report-id.ts";
import { reportedSentence } from "./status.ts";

export { reportIdOf } from "./report-id.ts";

/** The Firestore collection the app writes reports to. */
export const REPORTS_COLLECTION = "nabu_reports";

/** A report as it leaves the device. */
export const submissionOf = (event: SentenceReported | AnswerReported): ReportSubmission => {
  const common = { v: 1 as const, id: reportIdOf(event.id), course: event.course, orthography: event.orthography, support: event.support, bundle: event.bundle, reportedOn: event.localDate };
  if (event.type === "sentence_reported") {
    const correction: CorrectionSubmission = {
      ...common,
      kind: "correction",
      item: event.item,
      ...(event.step === undefined ? {} : { step: event.step }),
      shown: event.shown,
      correction: event.correction,
      ...(event.note === undefined ? {} : { note: event.note }),
    };
    return correction;
  }
  const answer: AnswerSubmission = {
    ...common,
    kind: event.claim ?? "accept",
    item: event.exercise.item,
    template: event.exercise.template,
    text: event.text,
    ...(event.note === undefined ? {} : { note: event.note }),
  };
  return answer;
};

/** A Firestore field value (REST encoding). */
type Value = { readonly stringValue: string } | { readonly integerValue: string } | { readonly timestampValue: string };

/**
 * The intake document: a few fields to query and to check in the security rules, and the whole
 * submission as JSON. `createdAt` is the device's clock at sending (the rules hold it to a day of
 * the server's).
 */
/** What the feedback form holds. */
export interface FeedbackDraft {
  /** A random id (crypto.randomUUID): an event's v7 id would carry the time. */
  readonly id: string;
  readonly topic: FeedbackSubmission["topic"];
  readonly text: string;
  /** The interface's locale. */
  readonly ui: string;
  readonly build?: string | undefined;
  readonly course?: string | undefined;
  /** The learner's local date. */
  readonly localDate: string;
}

export type FeedbackError = { readonly code: "empty" } | { readonly code: "too-long" };

/** Longest feedback, in graphemes (what a learner sees). */
export const FEEDBACK_LIMIT = 1000;
/** The schema's maxLength, in code points: a UTF-16 length within it keeps every submission valid. */
const FEEDBACK_STORAGE = 2000;

/** The feedback a draft sends: its text NFC and trimmed, never empty or too long. */
export const feedbackOf = (draft: FeedbackDraft): Result<FeedbackSubmission, FeedbackError> => {
  const text = draft.text.normalize("NFC").trim();
  if (text === "") return err({ code: "empty" });
  if (graphemeCount(text) > FEEDBACK_LIMIT || text.length > FEEDBACK_STORAGE) return err({ code: "too-long" });
  return ok({
    v: 1,
    kind: "feedback",
    id: draft.id,
    topic: draft.topic,
    text,
    ui: draft.ui,
    ...(draft.build === undefined || draft.build === "" ? {} : { build: draft.build.slice(0, 64) }),
    ...(draft.course === undefined ? {} : { course: draft.course }),
    reportedOn: draft.localDate,
  });
};

export const intakeDocumentOf = (s: ReportSubmission, createdAt: string): { readonly fields: Readonly<Record<string, Value>> } => ({
  fields: {
    v: { integerValue: "1" },
    status: { stringValue: "new" },
    kind: { stringValue: s.kind },
    course: { stringValue: s.course ?? "" },
    payload: { stringValue: JSON.stringify(s) },
    createdAt: { timestampValue: createdAt },
  },
});

// ------------------------------------------------------------------------------------------ issues

const FSI = "\u2068";
const PDI = "\u2069";

/** Language data, isolated from the Markdown around it. */
const isolate = (text: string): string => `${FSI}${text}${PDI}`;

/**
 * Text someone typed, as an inline code span: no mentions, links or markup. The fence is longer
 * than any run of backticks inside, and line breaks become spaces.
 */
export const code = (text: string): string => {
  const flat = text.replace(/\s*[\r\n]+\s*/gu, " ");
  const longest = Math.max(0, ...Array.from(flat.matchAll(/`+/gu), (m) => m[0].length));
  const fence = "`".repeat(longest + 1);
  const pad = flat.startsWith("`") || flat.endsWith("`") ? " " : "";
  return `${fence}${pad}${isolate(flat)}${pad}${fence}`;
};

/** Accept-set notation as a fenced block (several lines), fenced longer than any backtick run. */
const block = (text: string): string => {
  const longest = Math.max(2, ...Array.from(text.matchAll(/`+/gu), (m) => m[0].length));
  const fence = "`".repeat(longest + 1);
  return `${fence}text\n${text}\n${fence}`;
};

/** One issue per sentence or story line. */
export const issueKeyOf = (s: ReportSubmission): string =>
  s.kind === "feedback" ? `feedback/${s.id}` : `${s.course}/${s.item}${s.kind === "correction" && s.step !== undefined ? `#${String(s.step)}` : ""}`;

const KIND_LABEL: Readonly<Record<Exclude<ReportSubmission["kind"], "feedback">, string>> = { correction: "correction", accept: "should-accept", reject: "should-reject" };

/** The labels an issue gets for a report; feedback is never a `report` (the tally counts those). */
export const labelsOf = (s: ReportSubmission): readonly string[] =>
  s.kind === "feedback" ? ["feedback", `feedback:${s.topic}`, ...(s.course === undefined ? [] : [`course:${s.course}`])] : ["report", `course:${s.course}`, KIND_LABEL[s.kind]];

/** A report about one item: a correction or a claim, never feedback. */
type ItemReport = Exclude<ReportSubmission, FeedbackSubmission>;

/** What the bundle says about the item: each orthography's text, the translation, the accept sets. */
interface ItemContext {
  /** A word (ADR 0057): its translation is its gloss, its meaning. */
  readonly word: boolean;
  readonly forms: Readonly<Record<string, string>>;
  readonly translation?: string | undefined;
  readonly reverse: Readonly<Record<string, string>>;
  readonly accept?: string | undefined;
  /** A sentence the rules composed (ADR 0171): what it was made from and the swap that made it. */
  readonly composed?: { readonly from: string; readonly kind: string; readonly replaced: string; readonly lexeme: string } | undefined;
}

const contextOf = (course: CourseView | undefined, s: ItemReport): ItemContext | undefined => {
  if (course === undefined) return undefined;
  const step = s.kind === "correction" ? s.step : undefined;
  const sentence = step === undefined ? reportedSentence(course, s.item) : undefined;
  // Every track's units (ADR 0162): the filer reads the course's main view, a report may come from any track.
  const whole = course.allUnits === undefined ? course : { ...course, units: course.allUnits };
  // A gate's sentence is no correctable (a gate offers no correction, ADR 0172), but a claim on a gate card names it (#479).
  const found =
    correctable(whole, s.item, step) ??
    (sentence === undefined
      ? undefined
      : { kind: "sentence" as const, item: sentence.id, forms: Object.fromEntries(Object.entries(sentence.forms).map(([o, f]) => [o, f.text])), translation: sentence.translations[course.supportKey]?.text });
  if (found === undefined) return undefined;
  const made = found.kind === "composed" ? whole.units.flatMap((u) => u.composed ?? []).find((c) => c.id === s.item) : undefined;
  const reverse = Object.fromEntries(Object.entries(made?.forms ?? sentence?.forms ?? {}).flatMap(([o, f]) => (f.reverse === undefined ? [] : [[o, f.reverse]])));
  return {
    word: found.kind === "word",
    forms: Object.fromEntries(Object.entries(found.forms).map(([o, t]) => [o, surfaceOf(t)])),
    translation: found.translation === undefined ? undefined : surfaceOf(found.translation),
    reverse,
    accept: sentence?.translations[course.supportKey]?.accept,
    ...(made === undefined ? {} : { composed: { from: made.from, kind: made.swap.kind, replaced: made.swap.replaced, lexeme: made.swap.lexeme } }),
  };
};

const where = (s: ItemReport): string => (s.kind === "correction" && s.step !== undefined ? `${s.item}, step ${String(s.step)}` : s.item);

/** The issue for the first report of an item. `course` is the bundle's view, when it has the course. */
export const issueOf = (s: ReportSubmission, course: CourseView | undefined): { readonly title: string; readonly body: string; readonly labels: readonly string[] } => {
  if (s.kind === "feedback") {
    // No learner text in the title: titles render issue references.
    const about = s.course === undefined ? "" : ` · ${s.course}`;
    const lines = [`<!-- nabu-report: ${issueKeyOf(s)} -->`, `A learner's feedback${s.course === undefined ? "" : ` about the **${s.course}** course`}, sent from the app (ADR 0182).`, "", reportSection(s)];
    return { title: `[feedback] ${s.topic}${about} · ${s.reportedOn}`, body: lines.join("\n"), labels: labelsOf(s) };
  }
  const context = contextOf(course, s);
  const quote = context?.forms[s.orthography] ?? (s.kind === "correction" ? s.shown.forms?.[s.orthography]?.text : undefined);
  const clusters = quote === undefined ? [] : graphemes(quote);
  const excerpt = quote === undefined ? "" : ` · ${isolate(clusters.length > 80 ? `${clusters.slice(0, 79).join("")}…` : quote)}`;
  const lines = [
    `<!-- nabu-report: ${issueKeyOf(s)} -->`,
    `Learners' reports about **${where(s)}** in the **${s.course}** course. Each report below is one learner's; nothing reaches the course until a reviewer applies it.`,
    "",
  ];
  if (context === undefined) {
    lines.push(`*The current bundle has no ${where(s)} in ${s.course}: the course may have changed since.*`, "");
  } else {
    const c = context.composed;
    if (c !== undefined)
      lines.push(`A sentence the course's rules composed from **${c.from}** (ADR 0171): a ${c.kind} swap putting ${code(c.lexeme)} in place of ${code(c.replaced)}. It has no source to edit: look at the swap or the rules that made it.`, "");
    lines.push("**As the course has it now:**", "");
    for (const [o, text] of Object.entries(context.forms)) lines.push(`- ${o}: ${code(text)}`);
    if (context.translation !== undefined) lines.push(`- ${context.word ? "meaning" : "translation"}: ${code(context.translation)}`);
    lines.push("");
    for (const [o, reverse] of Object.entries(context.reverse)) lines.push(`<details><summary>Accepted answers in ${o}</summary>`, "", block(reverse), "", "</details>", "");
    if (context.accept !== undefined) lines.push("<details><summary>Accepted translations</summary>", "", block(context.accept), "", "</details>", "");
  }
  lines.push(reportSection(s));
  return { title: `[${s.course}] ${where(s)}${excerpt}`, body: lines.join("\n"), labels: labelsOf(s) };
};

/** The item an issue is about: the key its body's first line names (`issueOf`), if it has one. */
export const issueKeyIn = (body: string): string | undefined => /^<!-- nabu-report: (\S+) -->/u.exec(body)?.[1];

/** A report as an issue or comment shows it (`reportSection`). */
export interface FiledReport {
  readonly id: string;
  readonly kind: ReportSubmission["kind"];
  readonly reportedOn: string;
}

/**
 * The reports an issue's body or comment holds, read back from `reportSection` (#429): each
 * section's heading and the id line under it. Both are matched at the start of a line outside a
 * fenced block, where no learner text stands (that is in code spans or fenced blocks).
 */
export const reportsIn = (text: string): readonly FiledReport[] => {
  const kinds = new Map(Object.entries(HEADINGS).map(([k, h]) => [h, k as ReportSubmission["kind"]]));
  const out: FiledReport[] = [];
  let open: { kind: ReportSubmission["kind"]; reportedOn: string } | undefined;
  // Inside a fenced block (`block`: feedback, accept sets) nothing is read.
  let fence: string | undefined;
  for (const line of text.split("\n")) {
    const run = /^(`{3,})/u.exec(line)?.[1];
    if (fence !== undefined) {
      if (run !== undefined && run.length >= fence.length && line.trim() === run) fence = undefined;
      continue;
    }
    if (run !== undefined) {
      fence = run;
      continue;
    }
    const heading = /^### (.+) · (\d{4}-\d{2}-\d{2})$/u.exec(line);
    const kind = heading === null ? undefined : kinds.get(heading[1] ?? "");
    if (heading !== null && kind !== undefined) {
      open = { kind, reportedOn: heading[2] ?? "" };
      continue;
    }
    const sub = /^<sub>report ([0-9a-f-]{36}) · /u.exec(line);
    if (sub !== null && open !== undefined) {
      out.push({ id: sub[1] ?? "", ...open });
      open = undefined;
    }
  }
  return out;
};

const changes = (shown: CorrectionFields, made: CorrectionFields): readonly string[] => {
  const out: string[] = [];
  for (const [o, f] of Object.entries(made.forms ?? {})) {
    const before = shown.forms?.[o];
    if (f.text !== undefined) out.push(`- ${o} text: ${code(before?.text ?? "")} → ${code(f.text)}`);
    for (const r of f.readings ?? []) {
      const was = before?.readings?.find((b) => b.token === r.token && b.scheme === r.scheme)?.reading ?? "";
      out.push(`- ${o} reading of ${code(r.surface)} (${r.scheme}): ${code(was)} → ${code(r.reading)}`);
    }
  }
  if (made.translation !== undefined) out.push(`- translation: ${code(shown.translation ?? "")} → ${code(made.translation)}`);
  return out;
};

/** The row `nabu corrections apply` reads, for a correction. */
export const correctionRowOf = (s: CorrectionSubmission): SentenceCorrection => ({
  id: s.id,
  course: s.course,
  orthography: s.orthography,
  support: s.support,
  bundle: s.bundle,
  item: s.item,
  ...(s.step === undefined ? {} : { step: s.step }),
  shown: s.shown,
  correction: s.correction,
  notes: s.note === undefined ? [] : [s.note],
  status: "pending",
  reports: 1,
  createdAt: `${s.reportedOn}T00:00:00.000Z`,
});

const HEADINGS: Readonly<Record<ReportSubmission["kind"], string>> = {
  correction: "Correction",
  accept: "Should have been accepted",
  reject: "Should have been wrong",
  feedback: "Feedback",
};

/** One report, as a section of the issue or as a comment on it. */
export const reportSection = (s: ReportSubmission): string => {
  const lines = [`### ${HEADINGS[s.kind]} · ${s.reportedOn}`, ""];
  if (s.kind === "feedback") {
    lines.push(`- topic: ${s.topic}`);
    if (s.course !== undefined) lines.push(`- course: ${code(s.course)}`);
    lines.push(`- interface: ${code(s.ui)}`);
    if (s.build !== undefined) lines.push(`- build: ${code(s.build)}`);
    lines.push("", block(s.text), "", `<sub>report ${s.id} · feedback</sub>`);
    return lines.join("\n");
  }
  if (s.kind === "correction") {
    const made = changes(s.shown, s.correction);
    lines.push(...(made.length === 0 ? ["*No change to the text: see the note.*"] : made));
  } else {
    lines.push(`- answer (${s.orthography}, \`${s.template}\`): ${code(s.text)}`);
  }
  if (s.note !== undefined) lines.push(`- note: ${code(s.note)}`);
  lines.push("", `<sub>report ${s.id} · bundle ${s.bundle.slice(0, 12)}</sub>`);
  if (s.kind === "correction") {
    lines.push("", "<details><summary>Row for <code>nabu corrections apply</code></summary>", "", "```json", JSON.stringify(correctionRowOf(s)), "```", "", "</details>");
  }
  return lines.join("\n");
};

export { claimStatus, reportedSentence, reportsOf, takenUp, type ClaimStatus, type ReportEntry } from "./status.ts";
