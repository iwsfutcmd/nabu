/**
 * The device's database never holds the app on its loading screen (ADR 0165), against the
 * production build:
 *
 * - A tab of an older build holding the database (at version 3, with no handler that lets go)
 *   blocks the upgrade: the app says so and waits, never running without the log, and goes on by
 *   itself once that tab lets go.
 * - A newer version opening the database elsewhere is never blocked by this page: its connection
 *   closes, and the page says it was updated in another tab and offers a reload.
 * - The service worker never creates or upgrades the database: installed where there is none, or
 *   where an older build's is, it leaves it as it was, and leaves one shell cache.
 */
import { expect, test, type Page } from "@playwright/test";

/** Opens the database at `version` from a page of the app's origin that is not the app (a bundle file). */
const openAt = (page: Page, version: number, hold: boolean): Promise<void> =>
  page.evaluate(
    ({ version, hold }) =>
      new Promise<void>((done, fail) => {
        const request = indexedDB.open("nabu", version);
        request.onupgradeneeded = () => {
          const db = request.result;
          for (const name of ["events", "meta", "received", "outbox"])
            if (!db.objectStoreNames.contains(name)) {
              const store = name === "events" ? db.createObjectStore(name, { keyPath: "id" }) : db.createObjectStore(name);
              if (name === "events") store.createIndex("course", "course");
            }
        };
        request.onerror = () => fail(request.error ?? new Error("the database did not open"));
        request.onblocked = () => fail(new Error("blocked"));
        request.onsuccess = () => {
          // An older build's tab: it keeps its connection and has no versionchange handler.
          if (hold) (window as unknown as { held: IDBDatabase }).held = request.result;
          else request.result.close();
          done();
        };
      }),
    { version, hold },
  );

/** The database's version (0 where there is none) and the shell caches, read without opening it. */
const deviceOf = (page: Page) =>
  page.evaluate(async () => ({
    version: (await indexedDB.databases()).find((d) => d.name === "nabu")?.version ?? 0,
    shells: (await caches.keys()).filter((k) => k.startsWith("nabu-shell-")).length,
  }));

test.describe("the device's database", () => {
  test.beforeEach(({ page: _ }, info) => {
    test.skip(info.project.name !== "keyboard", "storage is the same on every device");
  });

  test("a tab of an older build holding it: the app waits, says why, and goes on once it lets go", async ({ context, page }) => {
    const old = await context.newPage();
    await old.goto("/bundles/index.json");
    await openAt(old, 3, true);

    await page.goto("/?sound=off#/");
    await expect(page.locator('[data-startup="blocked"]')).toBeVisible();
    // Never the in-memory store while the real log is held.
    expect(await page.evaluate(() => window.nabu)).toBeUndefined();

    await old.evaluate(() => (window as unknown as { held: IDBDatabase }).held.close());
    await expect(page.locator("[data-home-intro]")).toBeVisible();
    expect(await page.evaluate(() => window.nabu?.persistent)).toBe(true);
    expect((await deviceOf(page)).version).toBe(4);
  });

  test("a newer version opening it elsewhere: this page lets go and asks to be reloaded", async ({ context, page }) => {
    await page.goto("/?sound=off#/");
    await expect(page.locator("[data-home-intro]")).toBeVisible();

    const newer = await context.newPage();
    await newer.goto("/bundles/index.json");
    // Rejects with "blocked" if the app kept its connection.
    await openAt(newer, 5, false);

    await expect(page.locator('[data-startup="replaced"]')).toBeVisible();
    await expect(page.locator('[data-startup="replaced"] ~ p [data-action="reload"]')).toBeVisible();
  });

  for (const before of [0, 3]) {
    test(`the service worker installs without making or upgrading it (version ${String(before)} before)`, async ({ page }) => {
      await page.goto("/bundles/index.json");
      if (before > 0) await openAt(page, before, false);
      await page.evaluate(async () => {
        await navigator.serviceWorker.register("/sw.js");
        await navigator.serviceWorker.ready;
      });
      expect(await deviceOf(page)).toEqual({ version: before, shells: 1 });
    });
  }
});
