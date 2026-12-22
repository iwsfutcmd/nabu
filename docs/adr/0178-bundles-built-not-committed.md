# 0178. Course bundles are built, never committed

- Status: Accepted (the owner, 2026-12-21, asked whether building them in CI was still right after a day of
  full rebuilds: "Yep, and do whatever you need to do to the ADR"), with the amendment below.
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

## Amendment (2026-12-21): what a full rebuild costs, and four ways it costs less

Measured on CI on 2026-12-21:
- A full rebuild of all 15 courses took **9.2 minutes**, inside a bundles job of 10 to 17 minutes. This ADR estimated about five.
- The bundles job is on the critical path: every job that reads bundles waits for it. #535's own run was 10 minutes
  of bundles, then 12 of pytest.
- In a stack, each pull request above a shared-input change rebuilt everything relative to main, on every merge upward.
  That day, 12 pull requests sat above such a change (#516, `packages/core/src/lexicon/phrase.ts`).

The decision stands: the conflicts it removed would be worse with 15-pull-request stacks from parallel sessions. The
cost is cut four ways:
1. **Only a stack's top builds** (#535). A pull request below the top whose head the top's head contains runs no
   job but `changes` and one that says so (.github/scripts/ci-changes.sh); its `CI passed` comes from the
   top's run (ci-cover.sh). Main's push runs everything.
2. **The UI catalogs are no longer inputs** (#536). core-cli took two functions from `@nabu/i18n`'s index, which put
   every UI catalog in its import graph, so a UI string edit rebuilt every course. It imports `@nabu/i18n/locale` and
   `/script` now (test_stamp holds it).
3. **Courses build side by side** (`nabu build --jobs`, compiler/batch.py). Each course compiles in a process of its
   own with its own core-cli, about 0.8 GB at its peak, one a CPU core by default. A course writes only its own
   files; the parent prints each course's lines in course order and writes the index. The bundles are byte for byte a
   one-at-a-time build's.
4. The stamp digests core-cli's code as esbuild bundles it, whitespace and syntax minified (#537; `inputs.ts --digest`),
   not its source files: an edit that leaves what the compiler runs as it was (a comment, a type, layout, a file moved
   or an import's path) rebuilds nothing. Names stay, so a rename still rebuilds: esbuild's short names follow the
   source's character counts, comments included. Without Node, every file of core's packages is digested as before.

