/**
 * Dead ends: a link to a lesson or story the course no longer has (an old bookmark, a tab restored
 * after an update) says so and links back to the course, instead of a blank page; a course that
 * fails to load can be tried again; a course newer than the app (a deploy while it was open) reloads the page once.
 */
import { expect, test } from "@playwright/test";

// Requests the page makes, not the worker's: route interception sees them all.
test.use({ serviceWorkers: "block" });

test.describe("links and loads that fail", { tag: "@keyboard-only" }, () => {
  test("a lesson or story the course no longer has says so, and links back", async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(String(e)));
    await page.goto("/?sound=off#/fa/fa-Arab.standard/fa.no-such-lesson");
    await expect(page.locator("[data-missing-node]")).toBeVisible();
    await page.locator("main a").click();
    await expect(page.locator("[data-course-path]")).toBeVisible();
    await page.goto("/?sound=off#/fa/fa-Arab.standard/story/fa.no-such-story");
    await expect(page.locator("[data-missing-node]")).toBeVisible();
    expect(errors).toEqual([]);
  });

  test("a course that fails to load can be tried again", async ({ page }) => {
    let fail = true;
    let requests = 0;
    await page.route("**/bundles/fa/manifest.json", (route) => {
      requests += 1;
      return fail ? route.abort() : route.continue();
    });
    await page.goto("/?sound=off#/fa/fa-Arab.standard");
    await expect(page.locator("[data-load-error]")).toBeVisible();
    fail = false;
    await page.locator("[data-action=retry]").click();
    await expect(page.locator("[data-course-path]")).toBeVisible();
    // One load, then the learner's try: the app never tries again by itself while online.
    expect(requests).toBe(2);
  });

  test("a course newer than the app reloads the page once, then says a newer version is needed", async ({ page }) => {
    // The deployed manifest is one format ahead of this build, whatever this build reads.
    await page.route("**/bundles/fa/manifest.json", async (route) => {
      const response = await route.fetch();
      const manifest = (await response.json()) as { formatVersion: number };
      await route.fulfill({ response, json: { ...manifest, formatVersion: manifest.formatVersion + 1 } });
    });
    let loads = 0;
    page.on("load", () => (loads += 1));
    await page.goto("/?sound=off#/fa/fa-Arab.standard");
    await expect(page.locator("[data-load-error]")).toBeVisible();
    // The first failure reloaded the page; the second (still too old) stops and says why.
    expect(loads).toBe(2);
    await expect(page.locator("[data-load-error]")).toContainText("newer version");
  });
});
