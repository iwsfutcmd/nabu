/**
 * node apps/api/scripts/file-reports.ts
 *
 * Files new reports from the Firestore intake as GitHub issues (ADR 0055). The Reports workflow
 * runs it on a schedule. Everything comes from the environment:
 * - FIREBASE_SERVICE_ACCOUNT: the service account's key file, as JSON (a repository secret);
 * - NABU_FIREBASE_PROJECT: the Firebase project id (a repository variable);
 * - GITHUB_TOKEN, GITHUB_REPOSITORY: the workflow's own token and repository.
 *
 * With no intake configured (no NABU_FIREBASE_PROJECT), it says so and exits cleanly. With a project
 * but no service account, it fails (#431): the app is sending reports that nothing will file.
 */
import { createCourses } from "../src/ai/courses.ts";
import { fileReports, type ServiceAccount } from "../src/report-issues.ts";

const { FIREBASE_SERVICE_ACCOUNT, NABU_FIREBASE_PROJECT, GITHUB_TOKEN, GITHUB_REPOSITORY } = process.env;
if (!NABU_FIREBASE_PROJECT) {
  console.info("No report intake configured (NABU_FIREBASE_PROJECT): nothing to file.");
  process.exit(0);
}
if (!FIREBASE_SERVICE_ACCOUNT || !GITHUB_TOKEN || !GITHUB_REPOSITORY) {
  console.error("NABU_FIREBASE_PROJECT is set, so the app sends reports, but FIREBASE_SERVICE_ACCOUNT (or GITHUB_TOKEN, GITHUB_REPOSITORY) is missing: nothing can file them.");
  process.exit(1);
}

const courses = createCourses();
const result = await fileReports(
  {
    project: NABU_FIREBASE_PROJECT,
    serviceAccount: JSON.parse(FIREBASE_SERVICE_ACCOUNT) as ServiceAccount,
    repository: GITHUB_REPOSITORY,
    githubToken: GITHUB_TOKEN,
  },
  { fetch: (...args) => fetch(...args), now: () => Date.now() / 1000, course: (c, o) => courses.get(c, o), log: (line) => console.info(line) },
);
console.info(`${String(result.opened)} issues opened, ${String(result.commented)} reports added to open issues, ${String(result.rejected)} rejected`);
