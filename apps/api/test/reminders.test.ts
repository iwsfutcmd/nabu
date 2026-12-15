/**
 * A reminder pass that meets a failing push service (issue #10): the send that throws, or that the
 * service never answers, is counted as failed, and every other learner is still reminded. The same
 * for the Android and iOS apps' push services (issue #111): FCM and APNs stood in for by local
 * servers that take the request and never answer.
 */
import { createECDH, generateKeyPairSync, randomUUID } from "node:crypto";
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { createServer as createHttp2Server, type Http2Server, type ServerHttp2Session } from "node:http2";
import type { AddressInfo } from "node:net";
import { DEFAULT_GAME } from "@nabu/core/game";
import { eq } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import type { Database } from "../src/db/index.ts";
import { nativePushTokens, pushLog, pushSubscriptions, users } from "../src/db/schema.ts";
import { apnsSender, fcmSender, fetchHttp, http2, type Http, type NativeSenders } from "../src/nativepush.ts";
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

/** A learner with one device token on the Android or iOS app. */
const device = async (name: string, platform: "android" | "ios"): Promise<{ id: string; token: string }> => {
  const id = randomUUID();
  await database.db.insert(users).values({ id, email: `${name}-${id}@example.org`, passwordHash: "x" });
  const token = platform === "ios" ? randomUUID().replaceAll("-", "").repeat(2) : `fcm-${id}`;
  await database.db.insert(nativePushTokens).values({ token, userId: id, platform });
  return { id, token };
};

/** Sends `url`'s requests for `from` to the local origin `to` instead. */
const redirect = (http: Http, from: string, to: string): Http => (r) => http({ ...r, url: r.url.startsWith(from) ? `${to}${r.url.slice(from.length)}` : r.url });

/** Resolves once `happened` is true, or rejects after `ms`. */
const until = async (happened: () => boolean, ms: number): Promise<void> => {
  const end = Date.now() + ms;
  while (!happened()) {
    if (Date.now() > end) throw new Error("timed out waiting");
    await new Promise((r) => setTimeout(r, 10));
  }
};

describe("a reminder pass with a silent native push service", () => {
  // Short, but long enough for a loaded machine to reach a local server: the tests check it was reached.
  const DEADLINE = 1_000;
  // FCM: the access token is granted; the message is taken and never answered.
  const fcmCalls: string[] = [];
  const fcmClosed: string[] = [];
  let fcm: Server;
  // APNs: an HTTP/2 server that takes every stream and never answers it.
  const apnsStreams: string[] = [];
  const apnsSessions: ServerHttp2Session[] = [];
  let apns: Http2Server;
  const origin = (address: AddressInfo | string | null): string => `http://127.0.0.1:${(address as AddressInfo).port}`;

  beforeAll(async () => {
    fcm = createServer((req: IncomingMessage, res: ServerResponse) => {
      fcmCalls.push(req.url ?? "");
      req.resume();
      if (req.url === "/token") {
        req.on("end", () => res.writeHead(200, { "Content-Type": "application/json" }).end(JSON.stringify({ access_token: "ya29.test", expires_in: 3600 })));
        return;
      }
      req.on("close", () => fcmClosed.push(req.url ?? ""));
    });
    apns = createHttp2Server();
    apns.on("session", (session) => apnsSessions.push(session));
    apns.on("stream", (stream, headers) => {
      apnsStreams.push(String(headers[":path"]));
      stream.on("error", () => undefined);
      stream.resume();
    });
    await Promise.all([new Promise<void>((r) => fcm.listen(0, "127.0.0.1", r)), new Promise<void>((r) => apns.listen(0, "127.0.0.1", r))]);
  });
  afterAll(async () => {
    fcm.closeAllConnections();
    for (const s of apnsSessions) s.destroy();
    await Promise.all([new Promise((r) => fcm.close(r)), new Promise((r) => apns.close(r))]);
  });

  const fcmKey = generateKeyPairSync("rsa", { modulusLength: 2048 }).privateKey.export({ type: "pkcs8", format: "pem" }).toString();
  const apnsKey = generateKeyPairSync("ec", { namedCurve: "prime256v1" }).privateKey.export({ type: "pkcs8", format: "pem" }).toString();

  /** A pass over one silent device and one browser that answers: given up on in bounded time, one failure, the browser reminded. */
  const silentPass = async (platform: "android" | "ios", native: NativeSenders): Promise<{ id: string; token: string }> => {
    await clear();
    const silent = await device(platform, platform);
    const web = await learner("web");
    const delivered: string[] = [];
    const send = (sub: Subscription): Promise<number> => (delivered.push(sub.endpoint), Promise.resolve(201));
    const started = Date.now();
    const pass = await sendReminders(database.db, EVENING, { send, native, game: DEFAULT_GAME });
    expect(Date.now() - started).toBeLessThan(10_000);
    expect(pass).toEqual({ sent: 1, decisions: 2, failed: 1 });
    expect(delivered).toEqual([web.endpoint]);
    // The token is kept (a silence is not a dead token), and the day stays claimed.
    expect(await database.db.select().from(nativePushTokens)).toHaveLength(1);
    expect(await database.db.select().from(pushLog).where(eq(pushLog.userId, silent.id))).toHaveLength(1);
    return silent;
  };

  it("gives up on FCM when it never answers, and goes on", async () => {
    fcmCalls.length = 0;
    fcmClosed.length = 0;
    const fcmOrigin = origin(fcm.address());
    // The real transport, with a short deadline, pointed at the local server.
    const android = fcmSender({ project_id: "nabu-test", client_email: "push@nabu-test.iam.gserviceaccount.com", private_key: fcmKey, token_uri: `${fcmOrigin}/token` }, redirect(fetchHttp(DEADLINE), "https://fcm.googleapis.com", fcmOrigin));
    await silentPass("android", { android });
    // The service really took the message: the send was given up on, not refused.
    expect(fcmCalls).toEqual(["/token", "/v1/projects/nabu-test/messages:send"]);
    // Nothing is left open: the client dropped the request's connection.
    await until(() => fcmClosed.length === 1, 2_000);
  });

  it("gives up on APNs when it never answers, closes the session, and goes on", async () => {
    const apnsOrigin = origin(apns.address());
    const ios = apnsSender({ key: apnsKey, keyId: "ABC123DEFG", teamId: "TEAM123456", topic: "org.nabu.app", sandbox: false }, redirect(http2(DEADLINE), "https://api.push.apple.com", apnsOrigin));
    const silent = await silentPass("ios", { ios });
    expect(apnsStreams).toEqual([`/3/device/${silent.token}`]);
    // Nothing is left open: the client destroyed the HTTP/2 session and its socket.
    await until(() => apnsSessions.length === 1 && apnsSessions.every((s) => s.closed || s.destroyed), 2_000);
  });
});
