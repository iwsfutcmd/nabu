/**
 * Visual matrix (gameplan §15, §16 Phase 0). Runs against the static Storybook
 * build. Screenshots are only comparable inside the pinned Playwright image
 * (same Chromium, same fontconfig), so pixel comparison is enabled only when
 * NABU_VISUAL_ENV=container; the DOM, font and ink checks run everywhere.
 *
 *   pnpm test:visual:docker   # build Storybook, run inside mcr.microsoft.com/playwright:v1.63.0-noble
 *   pnpm test:visual:update   # same, rewriting baselines
 */
import { defineConfig } from "@playwright/test";

const PORT = 6007;

export default defineConfig({
  testDir: "tests/visual",
  snapshotPathTemplate: "{testDir}/__screenshots__/{projectName}/{arg}{ext}",
  fullyParallel: true,
  forbidOnly: Boolean(process.env["CI"]),
  retries: 0,
  // A screenshot can take most of the default 30 s on a loaded runner (below): room for the rest of a test.
  timeout: 60_000,
  reporter: process.env["CI"] ? [["list"], ["html", { open: "never" }]] : "list",
  expect: {
    // 20 s, not the 5 s default (#305), for toHaveScreenshot above all (its config takes no timeout of its
    // own): it takes at least two captures, and the tallest stories (data--language: fa's language file,
    // 1248 x 17,489 px) take about 8 s a capture at 8x CPU throttling, against 0.5 s at 1x to 4x. A shared
    // CI runner timed out there with nothing moving.
    timeout: 20_000,
    toHaveScreenshot: { maxDiffPixelRatio: 0.002, animations: "disabled", caret: "hide", scale: "css" },
  },
  use: {
    baseURL: `http://127.0.0.1:${PORT}`,
    browserName: "chromium",
    deviceScaleFactor: 1,
    colorScheme: "light",
    reducedMotion: "reduce",
    locale: "en-US",
    timezoneId: "UTC",
  },
  projects: [
    // The story walk, the check fixtures and the dark pass run on one viewport (desktop): left out of mobile's
    // collection, not skipped in it, since a skipped test still takes its place in a shard (one of four shards
    // ran 322 skips and 54 tests on 2026-12-21).
    {
      name: "mobile",
      use: { viewport: { width: 390, height: 844 }, isMobile: false, hasTouch: true },
      testIgnore: ["**/stories.spec.ts", "**/checks.spec.ts", "**/theme.spec.ts"],
    },
    { name: "desktop", use: { viewport: { width: 1280, height: 900 } } },
  ],
  webServer: {
    command: `node tests/visual/serve.mjs storybook-static ${PORT}`,
    url: `http://127.0.0.1:${PORT}/index.json`,
    reuseExistingServer: !process.env["CI"],
  },
});
