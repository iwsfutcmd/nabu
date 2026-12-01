/**
 * How the app's start is going, for the screen to say (ADR 0165). The device's log is opened, then
 * whatever must happen before anything reads it (the log's rewrite, sync); until then the app shows
 * where it is waiting, never an endless loading screen:
 *
 * - `opening`: the database is being opened (the ordinary loading screen).
 * - `blocked`: an older connection (another tab, a worker of an older build) holds the database. The
 *   open waits, and the app goes on by itself once it lets go.
 * - `slow`: the database has not answered in `slowMs`. Still waiting: a browser whose storage is stuck
 *   is freed by closing the app's other tabs or restarting it.
 * - `ready`: started.
 * - `replaced`: a newer version opened the database in another tab and this page's connection was
 *   closed for it. Nothing more is recorded here; the page asks to be reloaded.
 * - `failed`: a step after opening failed. The page asks to be reloaded.
 *
 * Never a fallback to memory while the database is held or slow: the learner's log is in it.
 * No window, no React: the app calls it as it starts, tests with a fake open and clock.
 */
import type { DbWatch } from "./idb.ts";

export type StartupStatus = "opening" | "blocked" | "slow" | "ready" | "replaced" | "failed";

/** How long the database may take before the app says it is not answering. */
export const SLOW_MS = 5000;

export interface Startup<T> {
  readonly subscribe: (listener: () => void) => () => void;
  readonly get: () => StartupStatus;
  /** What `then` made of the opened store, once started; never settles if the start failed. */
  readonly ready: Promise<T>;
}

export interface StartupOptions<S, T> {
  /** Opens the store; a blocked open waits and calls `watch.blocked`, a closed connection `watch.closed`. */
  readonly open: (watch: DbWatch) => Promise<S>;
  /** What must happen before anything reads the store. */
  readonly then: (store: S) => Promise<T>;
  readonly slowMs?: number;
  readonly setTimer?: (f: () => void, ms: number) => void;
  /** Told of a failed step (the console by default): the screen says only that the start failed. */
  readonly report?: (error: unknown) => void;
}

export const startUp = <S, T>(options: StartupOptions<S, T>): Startup<T> => {
  let status: StartupStatus = "opening";
  const listeners = new Set<() => void>();
  const set = (next: StartupStatus): void => {
    if (next === status) return;
    status = next;
    for (const l of listeners) l();
  };
  const report = options.report ?? ((error: unknown) => console.error("Nabu could not start", error));
  // Waiting statuses give way to what comes after them; replaced and failed are final.
  const waiting = (): boolean => status === "opening" || status === "blocked" || status === "slow";
  (options.setTimer ?? ((f, ms) => void setTimeout(f, ms)))(() => {
    if (status === "opening") set("slow");
  }, options.slowMs ?? SLOW_MS);
  const watch: DbWatch = {
    blocked: () => {
      if (waiting()) set("blocked");
    },
    closed: () => {
      if (status !== "failed") set("replaced");
    },
  };
  const ready = new Promise<T>((resolve) => {
    options
      .open(watch)
      .then(options.then)
      .then(
        (value) => {
          if (!waiting()) return;
          set("ready");
          resolve(value);
        },
        (error: unknown) => {
          report(error);
          if (waiting()) set("failed");
        },
      );
  });
  return {
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    get: () => status,
    ready,
  };
};
