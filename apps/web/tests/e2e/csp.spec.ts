/**
 * The app under the deployment's Content-Security-Policy (issue #24; deploy/Caddyfile, csp.ts): the
 * suite's preview sends it, and the app's own paths go without a violation: its first paint (no
 * inline script or style), the Han fonts that load with their text (data: faces), a lesson's card,
 * and restoring a download, whose validators the build compiled (no eval).
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { lessonNodes } from "@nabu/core/lesson";
import { expect, test, type Page } from "@playwright/test";
import { deploymentCsp, withConnect } from "./csp.ts";
import { API_PORT } from "./ports.ts";
import { historyBefore, loadCourse, sessionUrl } from "./solver.ts";

declare global {
  interface Window {
    __cspViolations?: string[];
  }
}

/** Every violation the page reports, as "directive blocked-uri". */
const watch = async (page: Page): Promise<() => Promise<string[]>> => {
  await page.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (e) => (window.__cspViolations ??= []).push(`${e.effectiveDirective} ${e.blockedURI}`));
  });
  const logged: string[] = [];
  page.on("console", (m) => {
    if (m.type() === "error" && m.text().includes("Content Security Policy")) logged.push(m.text());
  });
  return async () => [...(await page.evaluate(() => window.__cspViolations ?? [])), ...logged];
};

test("the app runs under the deployment's Content-Security-Policy", { tag: "@keyboard-only" }, async ({ page }, info) => {
  const violations = await watch(page);
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(String(e)));

  // The preview sends the Caddyfile's policy, the e2e API added: every other test runs under it too.
  const res = await page.goto("/?sound=off#/");
  expect(res?.headers()["content-security-policy"]).toBe(withConnect(deploymentCsp(), [`http://127.0.0.1:${API_PORT}`]));
  expect(deploymentCsp()).not.toMatch(/unsafe-(inline|eval)/u);
  await expect(page.locator("[data-course-list]")).toBeVisible();

  // A Cantonese path: its words bring the Han faces, some of them inlined as data:.
  await page.locator('[data-course="yue"] [data-course-link]').click();
  await expect(page.locator("[data-course-path=yue]")).toBeVisible();
  await expect
    .poll(() => page.evaluate(() => [...document.fonts].some((f) => f.family.replace(/"/gu, "") === "Noto Sans HK" && f.status === "loaded")))
    .toBe(true);

  // A lesson's first card.
  const fa = loadCourse("fa", "fa-Arab/standard");
  const [first, , third] = lessonNodes(fa).map((n) => n.node.id);
  if (first === undefined || third === undefined) throw new Error("fa needs three lessons");
  await page.goto(sessionUrl(fa, { mode: "lesson", node: first }, 1));
  await expect(page.locator("[data-lesson-player]")).toBeVisible();

  // Restoring a download: two lessons' events, and a line that is not one.
  const log = historyBefore(fa, third, new Date("2026-03-14T10:00:00Z"));
  mkdirSync(info.outputDir, { recursive: true });
  const file = join(info.outputDir, "events.jsonl");
  writeFileSync(file, `${[...log.map((e) => JSON.stringify(e)), '{"type":"not-an-event"}'].join("\n")}\n`);
  await page.goto("/?sound=off#/");
  const chooser = page.waitForEvent("filechooser");
  await page.locator("[data-action=restore]").click();
  await (await chooser).setFiles(file);
  const found = page.locator("[data-restore-found]");
  await expect(found).toHaveAttribute("data-restore-found", String(log.length));
  await expect(found).toHaveAttribute("data-restore-invalid", "1");

  expect(await violations()).toEqual([]);
  expect(errors).toEqual([]);
});
