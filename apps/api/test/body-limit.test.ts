/**
 * Bodies are bounded (issue #24): a route refuses a body longer than it reads with 413, before the
 * body is read, whether the client says its length or streams it; the bound on uploads leaves room
 * for the largest batch the app sends.
 */
import { emptyLearnerState, plan } from "@nabu/core/learner";
import type { LearnerEvent } from "@nabu/schema";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eventFactory, loadCourse, manifestOf } from "../../../packages/core/test/learner-fixtures.ts";
import { createAccounts } from "../src/accounts.ts";
import { BODY_LIMIT, createApp, EVENTS_BODY_LIMIT, type App } from "../src/app.ts";
import type { Database } from "../src/db/index.ts";
import { MAX_BATCH } from "../src/log.ts";
import { SPEECH_BODY_LIMIT } from "../src/speech.ts";
import { testDatabase } from "./database.ts";

let database: Database;
let app: App;
let token: string;

beforeAll(async () => {
  database = await testDatabase();
  app = createApp({ db: database.db, accounts: createAccounts(database.db), log: () => undefined });
  const res = await app.request("/v1/auth/sign-up", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email: "bodies@example.com", password: "correct horse battery" }) });
  token = ((await res.json()) as { token: string }).token;
});
afterAll(async () => database.close());

const TEN_MB = 10 * 1000 * 1000;

/** A JSON body of `bytes` bytes: an upload whose one event is padding. */
const padded = (bytes: number): string => {
  const head = '{"events":[{"pad":"';
  const tail = '"}]}';
  return head + "x".repeat(bytes - head.length - tail.length) + tail;
};

const post = (path: string, body: string, headers: Record<string, string> = {}): Promise<Response> =>
  Promise.resolve(app.request(path, { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}`, ...headers }, body }));

/** A body streamed in 64 KiB chunks, with no Content-Length: the server only learns its size by reading. */
const streamed = (bytes: number): { body: ReadableStream<Uint8Array>; read: () => number } => {
  let read = 0;
  const chunk = new Uint8Array(64 * 1024).fill(0x78);
  const body = new ReadableStream<Uint8Array>({
    pull(controller) {
      if (read >= bytes) {
        controller.close();
        return;
      }
      read += chunk.length;
      controller.enqueue(chunk);
    },
  });
  return { body, read: () => read };
};

describe("body limits", () => {
  it("refuses a 10 MB upload with 413, by its Content-Length", async () => {
    const body = padded(TEN_MB);
    const res = await post("/v1/events", body, { "Content-Length": String(body.length) });
    expect(res.status).toBe(413);
    expect(await res.json()).toEqual({ error: "too-large", max: EVENTS_BODY_LIMIT });
  });

  it("refuses it before asking who sent it", async () => {
    const body = padded(TEN_MB);
    const res = await app.request("/v1/events", { method: "POST", headers: { "Content-Type": "application/json", "Content-Length": String(body.length) }, body });
    expect(res.status).toBe(413);
  });

  it("stops reading a streamed body once it passes the limit", async () => {
    const stream = streamed(TEN_MB);
    const res = await app.request("/v1/events", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` }, body: stream.body, duplex: "half" });
    expect(res.status).toBe(413);
    expect(stream.read()).toBeLessThan(EVENTS_BODY_LIMIT + 2 * 64 * 1024);
  });

  it("bounds every other route, the AI's and the review's too", async () => {
    for (const path of ["/v1/auth/sign-in", "/v1/auth/sign-up", "/v1/ai/judge", "/v1/review/accepts", "/admin/v1/reports/x", "/v1/speech/score"]) {
      const body = padded(TEN_MB);
      const res = await post(path, body, { "Content-Length": String(body.length) });
      expect(res.status, path).toBe(413);
    }
    const body = padded(BODY_LIMIT + 1);
    expect((await post("/v1/auth/sign-in", body, { "Content-Length": String(body.length) })).status).toBe(413);
  });

  it("lets a CORS client read the refusal", async () => {
    const body = padded(TEN_MB);
    const res = await post("/v1/events", body, { "Content-Length": String(body.length), Origin: "https://app.example" });
    expect(res.status).toBe(413);
    expect(res.headers.get("access-control-allow-origin")).toBe("*");
  });

  it("reads a body within the limit as before", async () => {
    const res = await post("/v1/events", JSON.stringify({ events: [] }));
    expect(res.status).toBe(200);
    // Over the default limit, under the upload's: read, and refused only for what it is.
    const big = padded(BODY_LIMIT + 1);
    expect((await post("/v1/events", big, { "Content-Length": String(big.length) })).status).toBe(200);
  });

  it("takes the longest recording the speech route scores", () => {
    // 30 s of 16-bit PCM at 48 kHz, in base64 (speech.ts `pcmOf`), and its JSON around it.
    expect(SPEECH_BODY_LIMIT).toBeGreaterThan(Math.ceil((30 * 48000 * 2) / 3) * 4 + 1024);
    expect(SPEECH_BODY_LIMIT).toBeLessThan(TEN_MB);
  });

  it("leaves room for a full batch of the largest events a lesson logs, twice over", () => {
    let largest = 0;
    for (const id of ["apc", "jv", "hbo", "chg", "es", "yue"]) {
      const course = loadCourse(id);
      const factory = eventFactory(course, manifestOf(id).id);
      // The last lesson of its main track: the longest sentences.
      const node = [...course.units].reverse().flatMap((u) => u.nodes).find((n) => n.kind === "lesson")?.id;
      expect(node, id).toBeDefined();
      const p = plan(course, emptyLearnerState(), { mode: "lesson", node: node ?? "" }, { now: "2026-03-01T09:00:00Z", seed: 1 });
      factory.session();
      factory.at("2026-03-01T09:00:00.000Z");
      const events: LearnerEvent[] = p.exercises.flatMap((ex) => [factory.presented(ex), factory.answer(ex, false, 1)]);
      for (const e of events) largest = Math.max(largest, Buffer.byteLength(JSON.stringify(e)));
    }
    expect(largest).toBeGreaterThan(500);
    expect(2 * MAX_BATCH * largest).toBeLessThan(EVENTS_BODY_LIMIT);
    expect(EVENTS_BODY_LIMIT).toBeLessThan(TEN_MB);
  });
});
