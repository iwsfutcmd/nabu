/**
 * A course the app cannot read because the app is older than the course (a deploy raised the bundle format while an
 * older build was open in a tab, or kept by the browser): the app updates itself instead of failing. It asks the
 * service worker to look for the new build, fetches the page past the HTTP cache, and reloads, once per format: if
 * the reload still runs an older build, the page says a newer version is needed and leaves the reload to the learner.
 * No React here: App.tsx calls it.
 */

const KEY = "nabu.reloaded-for-format";

/** Whether to reload for `needed`: not if this tab already reloaded for that format (no loop). */
export const shouldReload = (needed: number, reloadedFor: string | null): boolean => reloadedFor !== String(needed);

/** What this tab last reloaded for, if the browser lets the page keep it. */
const reloadedFor = (): string | null => {
  try {
    return sessionStorage.getItem(KEY);
  } catch {
    return null;
  }
};

/**
 * Updates the app for a course of format `needed`: true once a reload is under way, false where the tab already
 * reloaded for that format (the page then says so).
 */
export const updateFor = async (needed: number): Promise<boolean> => {
  if (!shouldReload(needed, reloadedFor())) return false;
  try {
    sessionStorage.setItem(KEY, String(needed));
  } catch {
    // A page that may keep nothing reloads all the same; a second failure then reloads again, as a learner would.
  }
  // The new worker installs and takes over at once (sw.ts skips waiting); this page's address is fetched past the
  // HTTP cache, so the reload's shell is the new build's whichever worker answers it.
  await Promise.allSettled([navigator.serviceWorker?.getRegistration().then((r) => r?.update()), fetch(window.location.href, { cache: "reload" })]);
  window.location.reload();
  return true;
};
