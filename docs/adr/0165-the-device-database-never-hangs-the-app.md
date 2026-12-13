# 0165. The device's database never hangs the app: connections give way, the worker never upgrades, startup says what it waits for

- Status: Accepted (the owner, 2026-12-13; built 2026-12-01)
- Date: 2026-12-01
- Amends: [0047](0047-offline.md) (the service worker reads the database; it no longer opens it at the app's version)
- The owner, 2026-12-01, after the demo hung on its loading screen in Firefox: "Let's figure out a more holistic fix".
  Then, asked: an older tab a newer version takes over shows a notice with a Reload button (never reloads by itself);
  while the database is held or slow, the app waits and says so, and offers no way to go on without saving.

## Context

The owner's Firefox showed the demo's loading screen and nothing else; a private window loaded it. Read from the
console: the database `nabu` was at version 3 while the app asks for 4 (since `events-before-lexical`), and
`indexedDB.open("nabu")` itself never answered: no success, no error, no `blocked`. Five `nabu-shell-*` caches stood
where one should. Quitting Firefox freed it, and the log was intact.

What let it happen (apps/web/src/idb.ts, store.ts, App.tsx, sw/sw.ts):

1. **No connection gave way.** Neither the page nor the worker handled `versionchange`, so a tab or worker of an older
   build held the database at its version for as long as it lived, and an upgrade waited on it.
2. **The worker upgraded.** It opened the database with the app's `openDb`, at the build's version, while installing
   (to read which UI catalogs to keep) and for a background sync. Blocked, its upgrade request stayed queued, and every
   later open, the page's included, waited behind it.
3. **Held was taken for absent.** The page rejected a blocked open and fell back to the in-memory store: an empty app
   saying it cannot save, the learner's log on disk but out of reach.
4. **Startup had no limits and no failures.** Home waits for the store, sync and where the learner left off; a step
   that hung or rejected left the loading screen up for good, with nothing on it or in the console.
5. **The worker made its shell cache before the step that hung**, so every deploy whose install hung left one more.

## Decision

1. **Every connection gives way.** `openDb` and `openExisting` set `onversionchange` to close the connection (and
   `onclose` for one the browser takes away), and tell the page (`DbWatch.closed`).
2. **Only a page creates or upgrades the database.** The service worker and the projections check's worker use
   `openExisting(ms)`: the database as it is (no version asked), never created (an `upgradeneeded` there is aborted),
   none where it is older than the build's, and given up on after `ms` (the worker 3 s, the check 5 s). The install
   then keeps no UI catalogs (they are kept as fetched); a background sync throws, and the browser tries it again; the
   check answers `unavailable`, and the app checks itself.
3. **A blocked open waits.** The page's `openDb` no longer rejects on `blocked`; it calls `DbWatch.blocked` and
   resolves once the other connection lets go. The in-memory store is only for a browser where IndexedDB cannot be
   had at all (an error from `open`).
4. **Startup says where it is** (apps/web/src/startup.ts, `startUp`): `opening` (the loading screen), `blocked`
   ("Nabu is open in another tab … close it there"), `slow` (no answer in `SLOW_MS`, 5 s: "closing Nabu's other tabs or
   restarting the browser usually fixes it"), `ready`, `replaced` (a newer version took the database over: "Reload to
   keep going", a Reload button; nothing more is recorded) and `failed` (a step after opening failed, reported to the
   console: a Reload button). `blocked` and `slow` keep waiting and go on by themselves. The app shows the notice in
   place of every route. Home's "where you left off" that cannot be read leaves Home without Continue, never loading.
5. **The worker's install makes its shell cache once it knows its files**, and deletes it if the install fails.

## Consequences

- An older build's tab still open (built before this) cannot give way: the new app says it is held and waits; closing
  that tab lets it go on. From this build on, tabs give way by themselves.
- A browser whose storage wedges as the owner's did is not fixed by the app, only named: `slow` tells the learner what
  usually frees it, and the page goes on if it answers.
- A worker installed while the page has not yet upgraded the database keeps no UI catalogs with its shell; a catalog
  fetched later is kept then.
- Tests: tests/unit/startup.test.ts (the statuses), tests/e2e/storage.spec.ts (an old tab at version 3 blocking, a
  newer version taking over, the worker installing over no database and over version 3: all four fail on the code of
  before).
