/**
 * Where a report goes (ADR 0115), which its confirmation and Your reports say: to the course's
 * reviewers, to them once the learner signs in, or nowhere. And the intake's queue: one document a
 * report or piece of feedback, kept until it goes.
 */
import { describe, expect, it } from "vitest";
import type { FeedbackSubmission } from "@nabu/schema";
import { createReportSender, reachOf } from "../../src/reports.ts";
import type { Account } from "../../src/sync.ts";

const account: Account = { server: "https://nabu.example", token: "t", user: { id: "u", email: "learner@example.org" } };
const none = { server: undefined, account: undefined, ageRefused: false };

describe("where a report made now goes", () => {
  it("to the reviewers: through the deployment's intake, or with an account", () => {
    expect(reachOf(true, none)).toBe("reviewers");
    expect(reachOf(false, { server: account.server, account, ageRefused: false })).toBe("reviewers");
    expect(reachOf(true, { server: account.server, account: undefined, ageRefused: false })).toBe("reviewers");
  });

  it("to them once the learner signs in: a server, no account (the outbox uploads at sign-in)", () => {
    expect(reachOf(false, { server: account.server, account: undefined, ageRefused: false })).toBe("sign-in");
  });

  it("nowhere: no intake and no server, or a server whose age gate turned the person away (ADR 0069)", () => {
    expect(reachOf(false, none)).toBe("device");
    expect(reachOf(false, { server: account.server, account: undefined, ageRefused: true })).toBe("device");
  });
});

describe("the intake's queue", () => {
  const config = { project: "nabu-test", apiKey: "key", collection: "nabu_reports" };
  const urlOf = (input: RequestInfo | URL): string => (input instanceof Request ? input.url : input.toString());
  const feedback: FeedbackSubmission = { v: 1, kind: "feedback", id: "6f1c2b9a-0d3e-4c5f-8a7b-9c0d1e2f3a4b", topic: "idea", text: "More stories", ui: "en", reportedOn: "2026-12-20" };

  it("sends feedback as a document named by its id, its course empty (ADR 0182)", async () => {
    const sent: { url: string; body: unknown }[] = [];
    const send: typeof fetch = (input, init) => {
      sent.push({ url: urlOf(input), body: JSON.parse(typeof init?.body === "string" ? init.body : "null") as unknown });
      return Promise.resolve(new Response("{}", { status: 200 }));
    };
    const sender = createReportSender(config, send, () => new Date("2026-12-20T10:00:00Z"));
    sender.submitFeedback(feedback);
    sender.submitFeedback(feedback);
    await sender.flush();
    expect(sent).toHaveLength(1);
    expect(sent[0]?.url).toContain(`/documents/nabu_reports?documentId=${feedback.id}&key=key`);
    expect(sent[0]?.body).toMatchObject({ fields: { kind: { stringValue: "feedback" }, course: { stringValue: "" }, payload: { stringValue: JSON.stringify(feedback) } } });
  });

  it("keeps what could not go yet and sends it later", async () => {
    let online = false;
    const urls: string[] = [];
    const send: typeof fetch = (input) => {
      if (!online) return Promise.reject(new TypeError("offline"));
      urls.push(urlOf(input));
      return Promise.resolve(new Response("{}", { status: 200 }));
    };
    const sender = createReportSender(config, send);
    sender.submitFeedback({ ...feedback, id: "6f1c2b9a-0d3e-4c5f-8a7b-9c0d1e2f3a4c" });
    await sender.flush();
    expect(urls).toEqual([]);
    online = true;
    await sender.flush();
    expect(urls).toHaveLength(1);
  });
});
