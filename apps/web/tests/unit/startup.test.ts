/**
 * The app's start says where it waits and never hangs on a loading screen (ADR 0165): a database
 * another tab holds is `blocked`, one that does not answer is `slow`, both still waiting and going
 * on by themselves; a step that fails is `failed`; a connection a newer version takes over is
 * `replaced`, after which the start never reports ready.
 */
import { describe, expect, it } from "vitest";
import type { DbWatch } from "../../src/idb.ts";
import { startUp, type StartupStatus } from "../../src/startup.ts";

/** An open the test settles by hand, with the watch the start gave it and a clock it fires. */
const harness = <T = string>(then: (store: string) => Promise<T> = (s) => Promise.resolve(s as T)) => {
  let watch: DbWatch = {};
  let open: { resolve: (s: string) => void; reject: (e: unknown) => void } | undefined;
  const timers: (() => void)[] = [];
  const reported: unknown[] = [];
  const startup = startUp<string, T>({
    open: (w) => {
      watch = w;
      return new Promise((resolve, reject) => (open = { resolve, reject }));
    },
    then,
    setTimer: (f) => void timers.push(f),
    report: (e) => reported.push(e),
  });
  const seen: StartupStatus[] = [];
  startup.subscribe(() => seen.push(startup.get()));
  let readyWith: T | undefined;
  void startup.ready.then((v) => (readyWith = v));
  return {
    startup,
    seen,
    reported,
    watch: () => watch,
    open: () => open!,
    tick: () => timers.forEach((f) => f()),
    readyWith: () => readyWith,
  };
};

const settle = (): Promise<void> => new Promise((r) => setTimeout(r, 0));

describe("startUp", () => {
  it("is ready once the store opens and what comes first is done", async () => {
    const h = harness();
    expect(h.startup.get()).toBe("opening");
    h.open().resolve("store");
    await settle();
    expect(h.startup.get()).toBe("ready");
    expect(h.readyWith()).toBe("store");
  });

  it("says the database is held, and goes on by itself once it is let go", async () => {
    const h = harness();
    h.watch().blocked?.();
    expect(h.startup.get()).toBe("blocked");
    // The slow timer firing later does not hide the more telling reason.
    h.tick();
    expect(h.startup.get()).toBe("blocked");
    h.open().resolve("store");
    await settle();
    expect(h.seen).toEqual(["blocked", "ready"]);
  });

  it("says the database is not answering, and goes on by itself if it does", async () => {
    const h = harness();
    h.tick();
    expect(h.startup.get()).toBe("slow");
    h.open().resolve("store");
    await settle();
    expect(h.seen).toEqual(["slow", "ready"]);
  });

  it("fails, reporting why, when a step after opening fails; never ready", async () => {
    const boom = new Error("sync");
    const h = harness(() => Promise.reject(boom));
    h.open().resolve("store");
    await settle();
    expect(h.startup.get()).toBe("failed");
    expect(h.reported).toEqual([boom]);
    expect(h.readyWith()).toBeUndefined();
  });

  it("is replaced when a newer version takes the database over, ready or not", async () => {
    const ready = harness();
    ready.open().resolve("store");
    await settle();
    ready.watch().closed?.();
    expect(ready.startup.get()).toBe("replaced");

    // Taken over while the log was still being rewritten: the start never reports ready.
    let finish: (v: string) => void = () => undefined;
    const midway = harness(() => new Promise<string>((r) => (finish = r)));
    midway.open().resolve("store");
    await settle();
    midway.watch().closed?.();
    finish("store");
    await settle();
    expect(midway.seen).toEqual(["replaced"]);
    expect(midway.readyWith()).toBeUndefined();
  });
});
