/**
 * A reminder pass that meets a failing push service (issue #10): the send that throws, or that the
 * service never answers, is counted as failed, and every other learner is still reminded.
 */
import { createECDH, randomUUID } from "node:crypto";
import { DEFAULT_GAME } from "@nabu/core/game";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Database } from "../src/db/index.ts";
import { pushLog, pushSubscriptions, users } from "../src/db/schema.ts";
import { sendReminders, type Notification } from "../src/reminders.ts";
import { base64url, sendPush, vapidKeys, type Fetch, type Subscription } from "../src/webpush.ts";
import { testDatabase } from "./database.ts";

let database: Database;
beforeAll(async () => {
  database = await testDatabase();
});
afterAll(async () => database.close());

/** An evening with nothing practised: a learner with no log is due at 19:00 UTC. */
const EVENING = Date.parse("2026-09-01T19:30:00Z");

/** A learner with one browser subscription (a real key pair, so the message can be encrypted), and their endpoint. */
const learner = async (name: string): Promise<{ id: string; endpoint: string }> => {
  const id = randomUUID();
  await database.db.insert(users).values({ id, email: `${name}-${id}@example.org`, passwordHash: "x" });
  const ua = createECDH("prime256v1");
  ua.generateKeys();
  const endpoint = `https://push.example.net/${name}/${id}`;
  await database.db.insert(pushSubscriptions).values({ endpoint, userId: id, p256dh: base64url(ua.getPublicKey()), auth: base64url(Buffer.from("0123456789abcdef")) });
  return { id, endpoint };
};

const clear = async (): Promise<void> => {
  await database.db.delete(users);
};

describe("a reminder pass with a failing push service", () => {
  it("reminds the other learners when one send throws, and reports one failure", async () => {
    await clear();
    const a = await learner("a");
    const b = await learner("b");
    const c = await learner("c");
    const delivered: string[] = [];
    const send = (sub: Subscription, _: Notification): Promise<number> => {
      if (sub.endpoint === b.endpoint) return Promise.reject(new Error("read ECONNRESET"));
      delivered.push(sub.endpoint);
      return Promise.resolve(201);
    };
    const pass = await sendReminders(database.db, EVENING, { send, game: DEFAULT_GAME });
    expect(pass).toEqual({ sent: 2, decisions: 3, failed: 1 });
    expect(delivered.sort()).toEqual([a.endpoint, c.endpoint].sort());
    // B's day stays claimed: the push service may have taken the message before failing.
    expect(await database.db.select({ template: pushLog.template }).from(pushLog).where(eq(pushLog.userId, b.id))).toHaveLength(1);
    // B's subscription is kept: a failure is not a gone endpoint.
    expect(await database.db.select().from(pushSubscriptions).where(eq(pushSubscriptions.userId, b.id))).toHaveLength(1);
  });

  it("gives up on a push service that never answers, and goes on", async () => {
    await clear();
    const a = await learner("a");
    const b = await learner("b");
    const c = await learner("c");
    const vapid = await vapidKeys(database.db, "mailto:test@example.org", "");
    const delivered: string[] = [];
    // B's push service takes the connection and never answers; the send's own deadline ends it.
    const fetchImpl: Fetch = (url, init) => {
      if (url !== b.endpoint) {
        delivered.push(url);
        return Promise.resolve({ status: 201 });
      }
      return new Promise((_, reject) => init.signal.addEventListener("abort", () => reject(init.signal.reason as Error)));
    };
    const send = (sub: Subscription, payload: Notification): Promise<number> => sendPush(sub, payload, vapid, EVENING, fetchImpl, 50);
    const started = Date.now();
    const pass = await sendReminders(database.db, EVENING, { send, game: DEFAULT_GAME });
    expect(Date.now() - started).toBeLessThan(5_000);
    expect(pass).toEqual({ sent: 2, decisions: 3, failed: 1 });
    expect(delivered.sort()).toEqual([a.endpoint, c.endpoint].sort());
  });

  it("gives the Web Push post a deadline by default", async () => {
    const vapid = await vapidKeys(database.db, "mailto:test@example.org", "");
    const ua = createECDH("prime256v1");
    ua.generateKeys();
    const sub = { endpoint: "https://push.example.net/silent", p256dh: base64url(ua.getPublicKey()), auth: base64url(Buffer.from("0123456789abcdef")) };
    let signal: AbortSignal | undefined;
    await sendPush(sub, { title: "t" }, vapid, EVENING, (_, init) => {
      signal = init.signal;
      return Promise.resolve({ status: 201 });
    });
    expect(signal).toBeInstanceOf(AbortSignal);
    expect(signal?.aborted).toBe(false);
  });
});
