/**
 * Every table that names a learner is in both the export and the delete (CLAUDE.md, Account data
 * notes): walks src/db/schema.ts for each table with a user id or a subject column, and checks that
 * `exportOf` reads it and that `deleteAccount` deletes from it, or that the database deletes its rows
 * with the user's (a foreign key on the user id with `on delete cascade`, as the migrations made it).
 * No table is excused: a new one fails here until both name it.
 */
import { randomUUID } from "node:crypto";
import { PGlite } from "@electric-sql/pglite";
import { DEFAULT_GAME } from "@nabu/core/game";
import { is } from "drizzle-orm";
import { getTableConfig, PgTable } from "drizzle-orm/pg-core";
import { drizzle } from "drizzle-orm/pglite";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { migrate, type Db } from "../src/db/index.ts";
import * as schema from "../src/db/schema.ts";
import { deleteAccount, exportOf } from "../src/privacy.ts";

/** The columns that name a learner: their user id, or the salted hash of it (ADR 0045). */
const NAMING: readonly string[] = ["user_id", "subject"];

const tables = (Object.values(schema) as unknown[]).flatMap((v) => (is(v, PgTable) ? [getTableConfig(v)] : []));
const naming = tables.filter((t) => t.columns.some((c) => NAMING.includes(c.name)));
const byUser = naming.filter((t) => t.columns.some((c) => c.name === "user_id"));

let client: PGlite;
let db: Db;
let queries: string[] = [];

beforeAll(async () => {
  client = new PGlite();
  db = drizzle(client, { schema, logger: { logQuery: (query) => queries.push(query) } });
  await migrate(db);
});
afterAll(async () => client.close());

/** The SQL a run of `f` sent, every statement. */
const sqlOf = async (f: () => Promise<unknown>): Promise<string[]> => {
  queries = [];
  await f();
  const sent = queries;
  queries = [];
  return sent;
};

/** Whether a statement reads from or joins the table (Drizzle quotes every table name). */
const reads = (statement: string, table: string): boolean => new RegExp(`\\b(from|join) "${table}"`, "u").test(statement);

describe("tables that name a learner", () => {
  it("are found in the schema, and the migrated database has no others", async () => {
    expect(byUser.map((t) => t.name)).toContain("push_log");
    expect(naming.map((t) => t.name)).toContain("llm_usage");
    const columns = await client.query<{ table_name: string }>(
      "select distinct table_name from information_schema.columns where table_schema = current_schema() and column_name in ('user_id', 'subject') order by table_name",
    );
    expect(columns.rows.map((r) => r.table_name)).toEqual(naming.map((t) => t.name).sort());
  });

  it("are every one read by the export", async () => {
    const user = randomUUID();
    await db.insert(schema.users).values({ id: user, email: `${user}@example.com`, passwordHash: "x" });
    const sent = await sqlOf(() => exportOf(db, user, "subject-of-the-learner", DEFAULT_GAME, new Date("2026-03-01T00:00:00Z")));
    const missing = naming.filter((t) => !sent.some((s) => reads(s, t.name))).map((t) => t.name);
    expect(missing).toEqual([]);
  });

  it("are every one emptied by deleting the account", async () => {
    const user = randomUUID();
    await db.insert(schema.users).values({ id: user, email: `${user}@example.com`, passwordHash: "x" });
    const sent = await sqlOf(() => deleteAccount(db, user, "subject-of-the-learner"));
    const deleted = (table: string): boolean => sent.some((s) => s.startsWith(`delete from "${table}"`));
    // What the database deletes with the user: the foreign keys on user_id to users that cascade, as migrated.
    const cascades = await client.query<{ table_name: string }>(`
      select distinct kcu.table_name
      from information_schema.referential_constraints rc
      join information_schema.key_column_usage kcu on kcu.constraint_name = rc.constraint_name and kcu.constraint_schema = rc.constraint_schema
      join information_schema.constraint_column_usage ccu on ccu.constraint_name = rc.constraint_name and ccu.constraint_schema = rc.constraint_schema
      where kcu.column_name = 'user_id' and ccu.table_name = 'users' and ccu.column_name = 'id' and rc.delete_rule = 'CASCADE'`);
    const cascading = new Set(cascades.rows.map((r) => r.table_name));
    expect(deleted("users")).toBe(true);
    const missing = naming.filter((t) => !deleted(t.name) && !(byUser.includes(t) && cascading.has(t.name))).map((t) => t.name);
    expect(missing).toEqual([]);
  });
});
