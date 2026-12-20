/**
 * node apps/api/scripts/intake-alert.ts <success|failure>
 *
 * The Reports workflow's last step (#431): opens an `intake-down` issue when the run failed, closes
 * it when a run succeeds (src/intake-alert.ts). From the environment: GITHUB_TOKEN,
 * GITHUB_REPOSITORY, GITHUB_SERVER_URL and GITHUB_RUN_ID, which every workflow run has.
 */
import { intakeAlert } from "../src/intake-alert.ts";

const status = process.argv[2];
const { GITHUB_TOKEN, GITHUB_REPOSITORY, GITHUB_SERVER_URL, GITHUB_RUN_ID } = process.env;
if (status !== "success" && status !== "failure") {
  console.error("usage: intake-alert.ts <success|failure>");
  process.exit(2);
}
if (!GITHUB_TOKEN || !GITHUB_REPOSITORY || !GITHUB_SERVER_URL || !GITHUB_RUN_ID) {
  console.error("GITHUB_TOKEN, GITHUB_REPOSITORY, GITHUB_SERVER_URL and GITHUB_RUN_ID are needed.");
  process.exit(2);
}
await intakeAlert(
  { repository: GITHUB_REPOSITORY, githubToken: GITHUB_TOKEN },
  { fetch: (...args) => fetch(...args), log: (line) => console.info(line) },
  { ok: status === "success", run: `${GITHUB_SERVER_URL}/${GITHUB_REPOSITORY}/actions/runs/${GITHUB_RUN_ID}` },
);
