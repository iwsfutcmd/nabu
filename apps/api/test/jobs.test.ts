/**
 * The periodic jobs (jobs.ts): expired sessions are swept on every run, whatever else the instance
 * has on (issue #24); live ones stay.
 */
import { DEFAULT_GAME } from "@nabu/core/game";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createAccounts } from "../src/accounts.ts";
import type { Database } from "../src/db/index.ts";
import { authSessions } from "../src/db/schema.ts";
import { createJobs } from "../src/jobs.ts";
import { testDatabase } from "./database.ts";

let database: Database;
beforeAll(async () => {
  database = await testDatabase();
});
afterAll(async () => database.close());

const DAY = 86_400_000;

describe("jobs", () => {
  it("sweeps expired sessions and keeps live ones", async () => {
    const start = Date.parse("2026-01-01T00:00:00Z");
    let clock = start;
    const accounts = createAccounts(database.db, () => new Date(clock));
    const signedUp = await accounts.signUp("sweep@example.com", "correct horse battery");
    if (!signedUp.ok) throw new Error(signedUp.error);
    const old = signedUp.value.token;
    // A second session, signed in 200 days later: the first (180 days) has expired by then.
    clock = start + 200 * DAY;
    const signedIn = await accounts.signIn("sweep@example.com", "correct horse battery");
    if (!signedIn.ok) throw new Error(signedIn.error);
    expect(await database.db.select().from(authSessions)).toHaveLength(2);
    expect(await accounts.userOf(old)).toBeUndefined();

    // No leagues, no reminders: the sweep runs all the same.
    const run = createJobs({ db: database.db, game: DEFAULT_GAME });
    expect(await run(clock)).toEqual({ rolled: [], sent: 0, failed: 0, swept: 1 });
    const left = await database.db.select({ expiresAt: authSessions.expiresAt }).from(authSessions);
    expect(left).toHaveLength(1);
    expect(left[0]?.expiresAt.getTime()).toBeGreaterThan(clock);
    expect((await accounts.userOf(signedIn.value.token))?.email).toBe("sweep@example.com");

    // A second run finds nothing more; the live session goes once it too expires.
    expect((await run(clock)).swept).toBe(0);
    expect((await run(start + 400 * DAY)).swept).toBe(1);
    expect(await database.db.select().from(authSessions)).toHaveLength(0);
  });
});
