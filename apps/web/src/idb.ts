/**
 * The on-device database (IndexedDB "nabu"): the event log, the outbox, when the server received
 * each synced event (the streak's grace window counts from there, §12.2) and settings. Shared by the
 * app (store.ts) and its service worker, which reads the outbox and the account to upload in the
 * background (Phase 10), so nothing here touches the window.
 */
import type { LearnerEvent } from "@nabu/schema";
import type { Outbox, SetAside } from "./outbox.ts";

export const DB_NAME = "nabu";
export const DB_VERSION = 4;
export const EVENTS = "events";
/**
 * The events of before the lexical model as they were, by id, kept aside when the log is rewritten
 * in the new shape (upgrade-log.ts): so a course rewritten without its alias table can be done
 * again once that is at hand. The release after next drops the store.
 */
export const BEFORE = "events-before-lexical";
export const META = "meta";
export const OUTBOX = "outbox";
/** Event id → when the server first received it (ISO). */
export const RECEIVED = "received";
/**
 * The META key of the events set aside: those the server rejected (outbox.ts), by id, with its
 * error code and when. They stay in the log; only sending them stops.
 */
export const HELD = "held";

export type Held = Readonly<Record<string, { readonly code: string; readonly at: string }>>;

export const promised = <T>(request: IDBRequest<T>): Promise<T> =>
  new Promise((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error("IndexedDB request failed"));
  });

export const done = (tx: IDBTransaction): Promise<void> =>
  new Promise((resolve, reject) => {
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error("IndexedDB transaction failed"));
    tx.onabort = () => reject(tx.error ?? new Error("IndexedDB transaction aborted"));
  });

/**
 * What the page hears while its database opens and while it holds it (ADR 0165). A request another
 * connection blocks waits for it (`blocked`); a connection a newer version asks for, or that the
 * browser takes away, is closed (`closed`), so it never holds up an upgrade.
 */
export interface DbWatch {
  /** An older connection (another tab, a worker) holds the database: the open waits until it lets go. */
  readonly blocked?: () => void;
  /** The connection was closed: a newer version opened the database elsewhere, or the browser closed it. */
  readonly closed?: () => void;
}

/** Closes the connection whenever a newer version asks for the database, and says so. */
const yieldToNewer = (db: IDBDatabase, closed?: () => void): IDBDatabase => {
  db.onversionchange = () => {
    db.close();
    closed?.();
  };
  db.onclose = () => closed?.();
  return db;
};

/**
 * The page's database at this build's version, upgraded if it is older. Rejects only where
 * IndexedDB cannot be had at all (none, or the browser refuses it); a blocked open waits and calls
 * `watch.blocked`, since the log is there, just held (ADR 0165).
 */
export const openDb = (watch: DbWatch = {}): Promise<IDBDatabase> =>
  new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = (e) => {
      const db = request.result;
      if (!db.objectStoreNames.contains(EVENTS)) db.createObjectStore(EVENTS, { keyPath: "id" }).createIndex("course", "course");
      if (!db.objectStoreNames.contains(META)) db.createObjectStore(META);
      if (!db.objectStoreNames.contains(BEFORE)) db.createObjectStore(BEFORE, { keyPath: "id" });
      if (!db.objectStoreNames.contains(RECEIVED)) {
        db.createObjectStore(RECEIVED);
        // Before version 3 receipt times were not kept: pull everything again to learn them.
        if (e.oldVersion >= 2) request.transaction?.objectStore(META).delete("cursor");
      }
      if (!db.objectStoreNames.contains(OUTBOX)) {
        const outbox = db.createObjectStore(OUTBOX);
        // Version 1 had no outbox and no accounts: nothing it recorded has been uploaded.
        if (e.oldVersion >= 1) {
          const cursor = request.transaction?.objectStore(EVENTS).openKeyCursor();
          if (cursor !== undefined)
            cursor.onsuccess = () => {
              const c = cursor.result;
              if (c === null) return;
              outbox.put(c.primaryKey, c.primaryKey);
              c.continue();
            };
        }
      }
    };
    request.onsuccess = () => resolve(yieldToNewer(request.result, watch.closed));
    request.onerror = () => reject(request.error ?? new Error("IndexedDB unavailable"));
    request.onblocked = () => watch.blocked?.();
  });

/**
 * The database as it is, for the service worker: never created, never upgraded (only a page does
 * that, ADR 0165), and given up on after `ms`. Undefined where there is none yet, where it is older
 * than this build's, or where it does not answer in time; a connection that answers late is closed.
 */
export const openExisting = (ms: number): Promise<IDBDatabase | undefined> =>
  new Promise((resolve) => {
    let settled = false;
    const settle = (db: IDBDatabase | undefined): void => {
      if (settled) {
        db?.close();
        return;
      }
      settled = true;
      clearTimeout(timer);
      resolve(db);
    };
    const timer = setTimeout(() => settle(undefined), ms);
    let request: IDBOpenDBRequest;
    try {
      request = indexedDB.open(DB_NAME);
    } catch {
      settle(undefined);
      return;
    }
    // No database yet: opening without a version would create an empty one. Leave that to the page.
    request.onupgradeneeded = () => request.transaction?.abort();
    request.onsuccess = () => {
      const db = request.result;
      if (db.version < DB_VERSION) {
        db.close();
        settle(undefined);
      } else settle(yieldToNewer(db));
    };
    request.onerror = () => settle(undefined);
  });

/** The outbox as the service worker sees it: the oldest unacknowledged events first. */
export const outboxOf = (db: IDBDatabase): Outbox => ({
  pending: async (limit) => {
    const tx = db.transaction([OUTBOX, EVENTS]);
    // Ids are UUIDv7: key order is time order, so the oldest go first.
    const ids = (await promised(tx.objectStore(OUTBOX).getAllKeys(null, limit))) as string[];
    const events = await Promise.all(ids.map((id) => promised(tx.objectStore(EVENTS).get(id)) as Promise<LearnerEvent | undefined>));
    return events.filter((e): e is LearnerEvent => e !== undefined);
  },
  acknowledge: async (ids, received = {}) => {
    const tx = db.transaction([OUTBOX, RECEIVED], "readwrite");
    for (const id of ids) {
      tx.objectStore(OUTBOX).delete(id);
      const at = received[id];
      if (at !== undefined) tx.objectStore(RECEIVED).put(at, id);
    }
    await done(tx);
  },
  setAside: async (events: readonly SetAside[]) => {
    const tx = db.transaction([OUTBOX, META], "readwrite");
    const meta = tx.objectStore(META);
    const held: Record<string, { code: string; at: string }> = { ...(((await promised(meta.get(HELD))) as Held | undefined) ?? {}) };
    const at = new Date().toISOString();
    for (const e of events) {
      tx.objectStore(OUTBOX).delete(e.id);
      held[e.id] = { code: e.code, at };
    }
    meta.put(held, HELD);
    await done(tx);
  },
});

/** The events set aside (HELD). */
export const heldOf = async (db: IDBDatabase): Promise<Held> => ((await readMeta(db, HELD)) as Held | undefined) ?? {};

/** Sends the events set aside again: back into the outbox (those still in the log). Returns how many. */
export const releaseHeld = async (db: IDBDatabase): Promise<number> => {
  const tx = db.transaction([OUTBOX, EVENTS, META], "readwrite");
  const held = ((await promised(tx.objectStore(META).get(HELD))) as Held | undefined) ?? {};
  let released = 0;
  for (const id of Object.keys(held)) {
    if ((await promised(tx.objectStore(EVENTS).getKey(id))) === undefined) continue;
    tx.objectStore(OUTBOX).put(id, id);
    released++;
  }
  tx.objectStore(META).delete(HELD);
  await done(tx);
  return released;
};

/**
 * Every event of the log back into the outbox, none set aside: what a new account takes, the
 * device's whole history (ADR 0123). Returns how many events the log holds.
 */
export const requeueLog = async (db: IDBDatabase): Promise<number> => {
  const tx = db.transaction([OUTBOX, EVENTS, META], "readwrite");
  const ids = (await promised(tx.objectStore(EVENTS).getAllKeys())) as string[];
  for (const id of ids) tx.objectStore(OUTBOX).put(id, id);
  tx.objectStore(META).delete(HELD);
  await done(tx);
  return ids.length;
};

/** When the server received each synced event (ids it has not acknowledged are absent). */
export const receivedTimes = async (db: IDBDatabase): Promise<ReadonlyMap<string, string>> => {
  const tx = db.transaction(RECEIVED);
  const [keys, values] = await Promise.all([promised(tx.objectStore(RECEIVED).getAllKeys()), promised(tx.objectStore(RECEIVED).getAll())]);
  return new Map(keys.map((k, i) => [k as string, values[i] as string]));
};

export const readMeta = async (db: IDBDatabase, key: string): Promise<unknown> => promised(db.transaction(META).objectStore(META).get(key)) as Promise<unknown>;

/** Asks the browser not to evict site data under storage pressure (windows only; it may say no). */
export const persist = async (): Promise<boolean> => {
  const storage = (globalThis.navigator as { storage?: { persist?: () => Promise<boolean> } } | undefined)?.storage;
  return (await storage?.persist?.().catch(() => false)) ?? false;
};

/** Whether the browser keeps this site's data under storage pressure (persist() granted), without asking. */
export const persisted = async (): Promise<boolean> => {
  const storage = (globalThis.navigator as { storage?: { persisted?: () => Promise<boolean> } } | undefined)?.storage;
  return (await storage?.persisted?.().catch(() => false)) ?? false;
};
