# 0182. Feedback about the app or a course goes through the report intake

- Status: Accepted (the owner, 2026-12-22,
  [#552](https://github.com/iwsfutcmd/nabu/issues/552#issuecomment-7967359776): "Accept … 0182 …")
- Date: 2026-12-20
- Amends: [0055](0055-report-intake.md) (what the intake takes)
- Issues: #430 (a general channel), from #176

## Context

Learners can report one card: a correction ([0051](0051-corrections.md), [0057](0057-word-corrections.md)) or
a claim about their answer ([0052](0052-learner-claims.md)). The report intake ([0055](0055-report-intake.md))
now runs on the demo and files them as GitHub issues. There is nowhere to say anything else: the app
misbehaving, an idea, a course's content as a whole, or anything that isn't about one exercise.

## Decision

**Feedback is a fourth kind of submission, sent through the same intake as reports, and filed as an issue of
its own.**

- **What is sent** (`schemas/report.schema.json` `FeedbackSubmission`, @nabu/core/reports `feedbackOf`):
  - a topic the learner chooses: `bug`, `idea`, `content` or `other`;
  - their text, in any language: NFC, trimmed, never empty, at most 1,000 graphemes (2,000 code points in
    storage);
  - the interface's locale, the app's build, and the course they came from if they say it is about it;
  - the local date, and a random (v4) id.
  - No device, user or session id. The v4 id carries no time, as an event's v7 id would.
- **It is no learner event.** It changes nothing a projection reads, so it is not in the log, the outbox or
  an export. It waits in the intake's queue (localStorage) until it goes, like a report, and then it is gone
  from the device.
- **Only where there is an intake.** With no `reports.json` there is nowhere to send it, so Preferences
  offers no form. An API server takes no feedback.
- **The form** sits near the foot of Preferences (`apps/web/src/Feedback.tsx`): the topic; whether it is
  about the course the learner came from (offered only then); the text (`dir="auto"`, no `lang`: the
  learner's own words in any language; Send waits for an input method, [0118](0118-the-player-on-a-phone.md));
  and the line that reports go out as public issues. Its messages are `preferences.feedback.*`.
- **Security rules**: `kind` may be `feedback`, whose `course` may be empty. The rest is unchanged: one
  well-formed, bounded document, written once.
- **The filer** opens one issue per piece of feedback (key `feedback/<id>`), labelled `feedback`,
  `feedback:<topic>` and `course:<id>` if given; never `report`, so the reports' tally (#429) does not count
  it. No learner text in the title, since titles render issue references (`[feedback] bug · apc ·
  2026-12-20`). The text stands in a fenced block longer than any backtick run in it, so it cannot mention,
  link or inject markup, and `reportsIn` reads nothing inside a fence.

## Consequences

- **The rules must be published again** when this lands: `deploy/firebase/nabu-reports.rules` now takes
  `feedback`. They had not been on 2026-12-22: the live ruleset is of 2026-12-20 07:20 UTC and takes no
  `feedback` ([#596](https://github.com/iwsfutcmd/nabu/issues/596)). Until then, Firestore refuses feedback for
  good (a 403, which the queue drops), and reports go on as before.
- **Spam** is the same exposure as reports, with longer free text. The same levers apply: the schema check,
  the size bound, App Check and rate limits in the rules, and closing the intake.
- **Not yet:** replying to the learner. Feedback carries no way back by design (no account, no id); an
  answer is a change people see in the app.
- **Visual matrix:** the form shows only with an intake, which Storybook and the visual tests don't have,
  so it has no baseline yet.
