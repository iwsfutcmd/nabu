/**
 * node apps/api/scripts/report-summary.ts
 *
 * Rewrites the issue that tallies learners' reports (#429, src/report-summary.ts). The Reports
 * workflow runs it after filing. From the environment: GITHUB_TOKEN and GITHUB_REPOSITORY.
 */
import { updateSummary } from "../src/report-summary.ts";

const { GITHUB_TOKEN, GITHUB_REPOSITORY } = process.env;
if (!GITHUB_TOKEN || !GITHUB_REPOSITORY) {
  console.error("GITHUB_TOKEN and GITHUB_REPOSITORY are needed.");
  process.exit(2);
}
await updateSummary({ repository: GITHUB_REPOSITORY, githubToken: GITHUB_TOKEN }, { fetch: (...args) => fetch(...args), log: (line) => console.info(line) });
