/**
 * Whether the report intake is filing (#431): the Reports workflow's last step.
 *
 * A run that fails opens one issue labelled `intake-down`, with a link to the run, unless one is
 * already open (no issue every 30 minutes). A run that succeeds closes any that is open, with a
 * comment naming the run. So a rotated key, a revoked role or a Firestore outage shows up in the
 * issue list, not only as a red run nobody looks at.
 *
 * It imports nothing, so the workflow can run it even when installing the filer's dependencies
 * was what failed. It names no NABU_ setting: test/compose.test.ts reads every one in src/ as a
 * server setting, and the intake's variables are the workflow's.
 */

export const INTAKE_DOWN_LABEL = "intake-down";

export interface AlertEnv {
  /** owner/name of the repository. */
  readonly repository: string;
  readonly githubToken: string;
}

export interface AlertDeps {
  readonly fetch: typeof fetch;
  readonly log: (line: string) => void;
}

export interface Outcome {
  readonly ok: boolean;
  /** The workflow run's URL. */
  readonly run: string;
}

export type AlertAction = "opened" | "closed" | "unchanged";

export const intakeAlert = async (env: AlertEnv, deps: AlertDeps, outcome: Outcome): Promise<AlertAction> => {
  const github = async <T>(path: string, init: RequestInit = {}): Promise<T> => {
    const res = await deps.fetch(`https://api.github.com/repos/${env.repository}${path}`, {
      ...init,
      headers: { authorization: `Bearer ${env.githubToken}`, accept: "application/vnd.github+json", "x-github-api-version": "2022-11-28", "content-type": "application/json" },
    });
    if (!res.ok) throw new Error(`GitHub ${init.method ?? "GET"} ${path}: ${String(res.status)} ${await res.text()}`);
    return (await res.json()) as T;
  };
  const open = await github<readonly { readonly number: number; readonly pull_request?: unknown }[]>(
    `/issues?labels=${INTAKE_DOWN_LABEL}&state=open&per_page=100`,
  );
  const issues = open.filter((i) => i.pull_request === undefined);

  if (!outcome.ok) {
    if (issues.length > 0) {
      deps.log(`The intake is still down: #${issues.map((i) => String(i.number)).join(", #")} is open.`);
      return "unchanged";
    }
    const created = await github<{ number: number }>("/issues", {
      method: "POST",
      body: JSON.stringify({
        title: "Report intake: the Reports workflow is failing",
        labels: [INTAKE_DOWN_LABEL],
        body: [
          `The Reports workflow failed: ${outcome.run}`,
          "",
          "Learners' reports wait in Firestore with status `new` until a run succeeds; none is lost.",
          "Check the run's log, then docs/reports.md (Is it working?): a rotated or deleted service-account key",
          "(`FIREBASE_SERVICE_ACCOUNT`), the account's role (Cloud Datastore User), the repository variable",
          "naming the Firebase project, or an outage at Google or GitHub.",
          "",
          "The next run that succeeds closes this issue.",
        ].join("\n"),
      }),
    });
    deps.log(`The intake is down: opened #${String(created.number)}.`);
    return "opened";
  }

  for (const issue of issues) {
    await github(`/issues/${String(issue.number)}/comments`, { method: "POST", body: JSON.stringify({ body: `Filing again: ${outcome.run}` }) });
    await github(`/issues/${String(issue.number)}`, { method: "PATCH", body: JSON.stringify({ state: "closed", state_reason: "completed" }) });
    deps.log(`The intake is filing again: closed #${String(issue.number)}.`);
  }
  return issues.length > 0 ? "closed" : "unchanged";
};
