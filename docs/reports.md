# Reports: from the app to GitHub issues

Learners report problems in the app:
- **"This sentence is wrong"**, **"This word is wrong"** or, under match-the-pairs, **"One of these
  is wrong"**: a correction (ADR 0051, 0057);
- **"My answer should have been accepted"** or **"This should have been wrong"**: a claim
  (ADR 0052);
- **Send feedback**, at the foot of Preferences: about the app or a course as a whole, not one
  card ([ADR 0182](adr/0182-feedback-through-the-intake.md)). It is offered only where there is
  an intake.

With a report intake configured, each report reaches the course's reviewers as a GitHub issue
in this repository, with no account needed ([ADR 0055](adr/0055-report-intake.md)):

1. **The app writes it to Firestore.** It goes to the `nabu_reports` collection the moment the
   learner sends it, as one document named by the report's id.
   - **No ids.** It carries no device, user or session id, and only the local date.
   - **Offline.** It waits on the device and goes once the device is back online.
2. **A workflow files it.** Every 30 minutes, the **Reports** workflow
   (`.github/workflows/reports.yml`) reads new reports with a service account.
   - **One issue per sentence, story line or word.** It quotes the item from the bundle, with its
     accepted answers (a word: its forms and its meaning). The first report opens the issue; later ones are comments, and a closed
     issue is reopened.
   - **Labels:** `report`, `course:<id>`, and `correction`, `should-accept` or `should-reject`.
   - **Feedback** opens an issue of its own each time, labelled `feedback`, `feedback:<topic>`
     (`bug`, `idea`, `content`, `other`) and `course:<id>` if the learner named one. It is never a
     `report`, so the tally leaves it out.
   - **Applying a correction.** A correction's comment holds the row
     `nabu corrections apply` reads.
3. **The report is marked `filed`** with its issue number. A malformed one is marked
   `rejected`, with the reason.

**Reports are public.** The app says so where a report is made.

**What the learner is told** ([ADR 0115](adr/0115-reports-come-back.md)):
- **Where it goes.** The confirmation says it: to the reviewers (an intake, or an account), to them
  once the learner signs in (a server, but no account), or nowhere (neither).
- **What came of it.** Each course's **Your reports** page (`#/<course>/<orthography>/reports`,
  linked from the course page) lists the device's reports. The device compares each with the
  course it has: a correction in the course now, or an answer the grader now accepts. The sentence
  list marks a correction the course took up, too. So a learner hears back once a bundle with the
  fix reaches them: applying a correction or promoting an answer is the reply.

## Setting it up (once)

The intake can share a Firebase project with another app. It uses its own two collections and
needs no Cloud Functions, so the free Spark plan is enough. Never paste a key or the
service-account file into a chat, an issue or a commit: they go only into the settings below.

1. **Firestore rules.**
   - In the Firebase console, open **Firestore Database → Rules**.
   - Merge the two blocks from `deploy/firebase/nabu-reports.rules` into the existing rules,
     inside `match /databases/{database}/documents`, then **Publish**.
   - Merge, don't replace: publishing replaces every rule in the project, including the other
     app's.
2. **The app's settings**, in GitHub under **Settings → Secrets and variables → Actions →
   Variables**:
   - `NABU_FIREBASE_PROJECT`: the project id (**Project settings → General**).
   - `NABU_FIREBASE_API_KEY`: a browser API key for the project.

   A browser key identifies the project; the rules are what protect it. If the key is
   restricted to certain websites, add `https://iwsfutcmd.github.io/*`. Better: create a key
   just for Nabu in **Google Cloud console → APIs & Services → Credentials**, restricted to the
   Cloud Firestore API and that website.

   The next Pages deploy then writes `reports.json` beside the demo, and the app starts sending
   reports. A self-hosted instance serves its own `reports.json` beside the app; its
   Content-Security-Policy (deploy/Caddyfile) lets the app reach `https://firestore.googleapis.com`
   and nothing else outside its own origin.
3. **The filing job's service account.**
   - In **Google Cloud console → IAM & Admin → Service accounts**, create one (e.g.
     `nabu-report-filer`) with the role **Cloud Datastore User**.
   - Under **Keys → Add key → JSON**, download its key.
   - Put the whole file into a repository secret, **Settings → Secrets and variables → Actions →
     Secrets**: `FIREBASE_SERVICE_ACCOUNT`.
   - Then delete the downloaded file.
4. **Try it.**
   - Make a report in the demo.
   - Run **Actions → Reports → Run workflow**.
   - The issue appears, and the job's log says what it filed.

The job uses the workflow's own `GITHUB_TOKEN` to write issues, so it needs no GitHub token of
its own.

## Is it working?

- **A run that fails opens an issue.** The Reports workflow's last step opens one issue labelled
  `intake-down`, linking the failed run, and no second one while it is open. The next run that
  succeeds closes it with a comment. Nothing is lost meanwhile: reports wait in Firestore with
  status `new`.
- **A half-configured intake fails, never skips.** With `NABU_FIREBASE_PROJECT` set, a missing
  `FIREBASE_SERVICE_ACCOUNT` fails the run, since the app is sending reports that nothing can
  file. A missing `NABU_FIREBASE_API_KEY` makes the Pages build warn and write no `reports.json`,
  so the app says reports go nowhere.
- **Usual causes:** a rotated or deleted service-account key, the account's role removed, the
  project id changed, or an outage at Google or GitHub.
- **What this cannot see:** a schedule that has stopped. GitHub turns off scheduled workflows in
  a public repository after 60 days without a commit; **Actions → Reports** then shows no recent
  runs. Removing `NABU_FIREBASE_PROJECT` turns the intake off on purpose, and every run is then
  `skipped`.

## Looking them over

- **The tally:** one issue labelled `report-summary`, which the Reports workflow rewrites
  whenever the count changes (`apps/api/src/report-summary.ts`): per course, the open items, the
  reports waiting on them by kind, and the items fixed (closed as completed) or dismissed (closed
  as not planned); then the open items, most reported first. It reads the `report` issues every
  run and keeps nothing else, so close an issue as completed or not planned and the tally follows.
  Pin it for easy reach.
- **Issues:** filter on the `report` label, or `course:apc`.
- **Corrections:**
  - collect the rows from the issues into a `.jsonl` file;
  - run `cd pipeline && uv run nabu corrections apply <file>`;
  - close the issue when the fix is in.
- **Claims:** edit the accept sets in `courses/<id>/units/*.yaml`.
- **A device's own log.** Reports made before the intake existed are still in each device's
  log; export it from the app's account page. A Claude session can read either the issues or
  the export.

## Costs and abuse

- **Costs.** One document write per report, and a few reads and writes per run. That is far
  inside Firestore's free quota.
- **Abuse.**
  - Anyone can write a report, but the rules allow only well-formed documents of bounded size
    and nothing else.
  - The job validates each report against `schemas/report.schema.json` before filing it.
  - Learner text in issues sits in code spans, so it cannot mention people, link issues or
    inject markup.
  - Spam: Firebase App Check, rate limits in the rules, and closing the intake (removing the
    variable) are the levers.
