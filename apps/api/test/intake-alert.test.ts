/**
 * Whether the report intake is filing (#431), against a fake GitHub: a failed run opens one
 * `intake-down` issue and no more while it is open; a run that succeeds closes it.
 */
import { describe, expect, it } from "vitest";
import { INTAKE_DOWN_LABEL, intakeAlert } from "../src/intake-alert.ts";

interface Call {
  readonly method: string;
  readonly url: string;
  readonly body: unknown;
}

const RUN = "https://github.com/iwsfutcmd/nabu/actions/runs/1";
const ENV = { repository: "iwsfutcmd/nabu", githubToken: "t" };

const fakeGithub = (open: readonly { number: number; pull_request?: unknown }[]) => {
  const calls: Call[] = [];
  const json = (body: unknown): Response => new Response(JSON.stringify(body), { status: 200, headers: { "content-type": "application/json" } });
  const fetchFake: typeof fetch = (input, init) => {
    const url = typeof input === "string" ? input : input instanceof URL ? input.href : input.url;
    const method = init?.method ?? "GET";
    calls.push({ method, url, body: typeof init?.body === "string" ? (JSON.parse(init.body) as unknown) : undefined });
    if (method === "GET") return Promise.resolve(json(open));
    if (method === "POST" && url.endsWith("/issues")) return Promise.resolve(json({ number: 500 }));
    return Promise.resolve(json({}));
  };
  return { calls, deps: { fetch: fetchFake, log: () => undefined } };
};

describe("intakeAlert", () => {
  it("opens an intake-down issue when a run fails and none is open", async () => {
    const { calls, deps } = fakeGithub([]);
    expect(await intakeAlert(ENV, deps, { ok: false, run: RUN })).toBe("opened");
    expect(calls[0]?.url).toBe(`https://api.github.com/repos/iwsfutcmd/nabu/issues?labels=${INTAKE_DOWN_LABEL}&state=open&per_page=100`);
    const created = calls.find((c) => c.method === "POST");
    expect(created?.body).toMatchObject({ labels: [INTAKE_DOWN_LABEL] });
    expect((created?.body as { body: string }).body).toContain(RUN);
  });

  it("opens no second issue while one is open", async () => {
    const { calls, deps } = fakeGithub([{ number: 7 }]);
    expect(await intakeAlert(ENV, deps, { ok: false, run: RUN })).toBe("unchanged");
    expect(calls.map((c) => c.method)).toEqual(["GET"]);
  });

  it("closes the open issue, naming the run, when a run succeeds", async () => {
    const { calls, deps } = fakeGithub([{ number: 7 }]);
    expect(await intakeAlert(ENV, deps, { ok: true, run: RUN })).toBe("closed");
    expect(calls.slice(1)).toEqual([
      { method: "POST", url: "https://api.github.com/repos/iwsfutcmd/nabu/issues/7/comments", body: { body: `Filing again: ${RUN}` } },
      { method: "PATCH", url: "https://api.github.com/repos/iwsfutcmd/nabu/issues/7", body: { state: "closed", state_reason: "completed" } },
    ]);
  });

  it("does nothing when a run succeeds and nothing is open, and passes over pull requests", async () => {
    const { calls, deps } = fakeGithub([{ number: 8, pull_request: {} }]);
    expect(await intakeAlert(ENV, deps, { ok: true, run: RUN })).toBe("unchanged");
    expect(calls.map((c) => c.method)).toEqual(["GET"]);
  });
});
