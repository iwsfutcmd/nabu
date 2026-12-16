# 0178. Course bundles are built, never committed

- Status: Proposed
- Date: 2026-12-16
- Amends: [ADR 0035](0035-bundles-in-the-client.md) ("Committed bundles")
- Issue #138. The owner, 2026-12-15: "Seems like the smart thing is to stop committing bundles, since they're derived
  files, right? The longer CI is annoying, but maybe we can optimize by caching bundle builds in the CI, or something
  like that".

## Context

ADR 0035 committed `apps/web/public/bundles`, and CI rebuilt them and failed on any difference. Every course's
`manifest.json` and the shared `index.json` carry content hashes, so every PR that touches a course, a lexicon, a
profile or the bundle format changes them, and every other open course PR then conflicts on those lines. A hash
cannot be merged by hand: the fix was to merge main and rebuild all 15 courses (about five minutes), then run the
checks again. On 2026-12-15 one PR went through that twice in an hour.

The bundles had also grown far past ADR 0035's 950 KB: 243 MB with their audio and pictures, every rebuild adding to
the history.

ADR 0035 committed them because the Playwright container and Pages had no Python. CI can pass built files between
jobs, and Pages can build them.

## Decision

**Bundles are built output.** `apps/web/public/bundles` is git-ignored. `pnpm bundles` writes it as before.

**Builds are incremental.** `nabu build` writes beside each bundle the digest of what its compile read
(`.built-from`, pipeline/src/nabu/compiler/stamp.py), and leaves a bundle as it is while that digest is unchanged
(`--force` builds it anyway):
- the course's own folder (courses/<id>/);
- its lexicon (lexicons/<lexicon>/);
- what every course reads: the pipeline's code and lock, the packages core-cli runs on (schema, core, core-cli, i18n)
  and the pnpm lock, the schemas, every profile and scheme, the gloss labels, the shared pictures;
- the versions of Python, Node and ICU.

An audit of the files a compile opens (tok and chg, 2026-12-16) found nothing else. Other courses' lexicons are read
only by `image.meanings-across`, a lint that warns, never by what a bundle holds. A course built from a directory of
courses that no longer has it is removed from the output.

**Turbo builds them first.** `//#bundles` (the root `bundles` script, uncached: the stamps decide) is a dependency of
`test`, `dev`, `build-storybook`, `test:perf` and the web app's `build`. A fresh checkout's `pnpm test` builds them;
after that it costs a few seconds.

**CI builds them once a run** (`.github/actions/bundles`, the `bundles` job):
- It restores the newest build from the Actions cache, keyed by a hash of those inputs (an exact hit builds nothing),
  and builds the courses whose inputs changed.
- It uploads the result as an artifact for every job that reads bundles.
- That build is also the courses' compile check, as before.
- The nightly run also builds every course afresh and fails if that differs from the incremental build, so an input
  the stamp leaves out shows up.

Pages and the Android workflow use the same action.

**Images take the context's bundles, else build them.** `deploy/bundles.sh` (each image's `bundles` stage) uses
`apps/web/public/bundles` if the build context has them (CI's job does), and otherwise compiles every course, with
ICU. So the course audio is in the build context again. A self-hoster can run `pnpm bundles` first to skip that.

## Consequences

- No PR conflicts on bundle files. A PR is never red for stale bundles: CI builds what the branch says.
- A course PR's CI builds only its course (seconds to a minute). A change to a shared input (a profile, the pipeline,
  core) rebuilds all 15 (about five minutes), before the jobs that read bundles start. The other jobs wait for the
  `bundles` job in every run (an exact hit: about a minute).
- Nothing compares a build on one machine with a build on another, as the committed bundles did. The nightly fresh
  build compares only CI with itself; `test_builds_are_byte_for_byte_deterministic` still checks a build against
  itself.
- An image built without bundles in its context compiles them with Debian's ICU, not Ubuntu 24.04's. Its number
  drills may differ from the demo's.
- A fresh cloud session's first `pnpm test`, `pnpm dev` or Storybook build compiles every course first (about five
  minutes).
- The history keeps the bundles committed until now.
