# CLAUDE.md: Nabu

Open-source, script-first, Duolingo-style language-learning app.
Architecture and roadmap: docs/gameplan.md (Phases 0–10, built; errata in docs/gameplan-errata.md). Next: docs/next-steps.md.
§1 lists the decisions; any change to one needs an ADR in docs/adr/.

**Per-course notes live in courses/<id>/CLAUDE.md**. Read the course's file before touching its units, its language
(packages/katantra/languages/<lang>/), profiles, audio, rules doc or generator, even when you only run `nabu` commands from
pipeline/ or edit in packages/katantra. No course uses Modern Standard Arabic (`arb`): it opens in the rules explorer from
Home in debug mode, and its notes are languages/arb/notes/rules.md.

## Non-negotiables
- Language data is never a bare string. Use `TaggedText` (a BCP 47 tag with script, plus tokens) and render it only through `<T>`.
- No physical CSS (left/right, margin-left, text-align: left, width/height in components). Use logical properties.
  stylelint enforces this. Never disable the rule.
- No user-facing string literals. Add MF2 messages in packages/i18n/messages/.
- Never index, slice, reverse or count user-visible text by UTF-16 unit or code point. Use the grapheme utilities in @nabu/core/text.
- NFC at every boundary. NFKC only through a named orthography-profile step.
- No toLowerCase()/toUpperCase() on language data without a locale. Prefer the profile's case folding.
- packages/core is pure: no I/O, no Date.now(), no Math.random(). Inject the clock and a seeded RNG.
- packages/katantra is a Git submodule (ADR 0195), iwsfutcmd/katantra: the grammar engine (realise, merge, phrases, spell, sound and
  reading projections; ADR 0191) and what is known of a language (ADR 0192, 0193): words, rules, gloss labels, vowel marks and
  orthographies in packages/katantra/languages/ (**languages/** below), with how its rules were settled
  (languages/<lang>/notes/rules.md) and their tables (phrases.md, ...); reading schemes, keyboards and character tables beside
  it; the grammar's vectors in packages/katantra/vectors/ (ADR 0194), run by `pnpm conformance` beside conformance/, the app's own.
- Edit it in place, on a branch off the top of Katantra's open stack, or of its main where none is open (a fresh checkout is on no
  branch); after a rule changed `npm run notes <lang>` there, then `npm test`, commit, push the branch and open a pull request
  there, stacked as here (its CLAUDE.md, "Pull requests"; the owner, 2026-12-29). Then `git add packages/katantra` here names the
  new commit. `pnpm precheck` and CI fail (.github/scripts/katantra-on-main.sh) while it has uncommitted edits or a commit not on
  Katantra's main: a pull request here that needs one there is a draft, linked to it, until that one is merged. In a cloud session `add_repo` iwsfutcmd/katantra to push. Its data
  is CC BY 4.0. It tests itself, on its own copy of every course's sentences (its `texts/`, CC BY-SA), and never waits for Nabu's tests;
  once a course has grown, `cd pipeline && uv run nabu texts ../courses/<id>`, then there `npm run texts -- --write`. Nabu's own choices never go there: a lexeme's picture is in courses/images/lexemes/<lang>.yaml.
- After a pull or a switch of branch: `git submodule update` (or once, `git config submodule.recurse true`). A new worktree or a
  plain clone has an empty packages/katantra until `pnpm i` or `git submodule update --init`.
- An orthography profile is two files (ADR 0193): languages/<lang>/orthographies/<id>.yaml says what is so (`spell`, sound,
  variants, marks, contrasts), profiles/<id>.yaml what Nabu does with it (policies, notes, typo model, fading, fonts, speech),
  naming the first's entries by id. Read a profile with `readProfile` (@nabu/core/read-profile) or `nabu.profiles`, never one
  file alone. "The profile's …" below means the two joined.
- Direction comes from the script subtag (our own CLDR-built maximize plus generated script metadata; Intl.Locale#maximize
  only cross-checks, ADR 0017), never from a language name.
- During IME composition: never submit, never normalize, never reset the input value.
- Every new normalization, matching or grading behavior needs vectors in conformance/ (the engine's: Katantra's vectors/) that pass in BOTH the TS and Python harnesses.
- Every content item and asset needs provenance and an SPDX license.
- What the prompt does not decide, the learner may choose (ADR 0085): accept sets take every order, word choice,
  optional word and form whose translation would be the prompt, in both directions; never one that would translate
  otherwise. The grader stays literal: the answers are listed in the accept set.
- The fixture courses (fa, yue-Hant-HK, uz, apc, lzh, es, hbo, tok, grc, chg, sk, bar, mnc, mr, jv) must stay green, and UI
  changes must pass the visual matrix (LTR, RTL, vertical).
- Never hand-edit packages/schema or the Pydantic models. Edit schemas/ (a language file's schema: Katantra's) and regenerate.
- Never realise, spell, match glosses, compute projections or find heads in Python: core does it (core-cli ops), Python asks.
- Never put a list of letters, marks, tones, forms, endings, genders or levels in code: they come from profile, scheme or lexicon data.
- Profile and lexicon policies marked REVIEW await the owner's (Ben's) linguistic sign-off.

## Style
- TypeScript: strict; functional; discriminated unions; Result types for expected failures; no classes in core.
- Python: uv; generated Pydantic models; Typer CLIs; pytest + Hypothesis; type-checked with pyright.
- Conventional commits. Small PRs, one roadmap deliverable each.

## Commands
- pnpm i && pnpm dev               # web + api (API on PGlite in apps/api/.data; no database server needed)
- pnpm lint · pnpm typecheck · pnpm test   # all packages incl. the Python pipeline (via turbo)
- pnpm test:visual:docker          # visual matrix in the pinned Playwright image (needs Docker)
- pnpm test:visual:update          # same, rewriting baselines: review every changed PNG
- pnpm storybook                   # toolbar: UI locale, pseudo-locale, target, dir, writing mode
- git submodule update --init      # packages/katantra at the commit this branch names (ADR 0195)
- pnpm codegen                     # schemas/ and Katantra's → packages/schema (TS) + pipeline (Pydantic); CSS module types
- pnpm cldr                        # regenerate packages/i18n/src/generated from the pinned CLDR packages
- pnpm conformance                 # TS + Python harnesses over conformance/ and Katantra's vectors
- pnpm test:perf                   # grading p95 < 5 ms, 4× CPU throttling, cold caches (Chromium)
- pnpm courses                     # compile every course in courses/ (lint only; diagnostics as file:line)
- cd pipeline && uv run nabu build ../courses/<id>   # write the bundle to dist/<id>; `uv run nabu lints` lists lints
- pnpm bundles                     # build apps/web/public/bundles (git-ignored, ADR 0178; only courses whose inputs changed)
- pnpm test:e2e                    # lesson per course by keyboard and touch, IME composition, axe
- pnpm license-check               # what ships (web, API, mobile, the speech image's Python, fonts) has only allowed licenses
- pnpm fonts                       # build derived fonts from packages/ui/src/fonts/manifest.json (ADR 0151; never committed)
- pnpm check:catalogs              # every UI catalog in packages/i18n/messages passes the catalog check (ADR 0070)
- pnpm precheck                    # the fast checks the changes since the upstream can break (#405); the pre-PR step
- pnpm regen                       # rewrite the lint fixtures and core goldens content moves (#404); review the diff

## Working in this repo
- Changes land through pull requests: push a branch, open a PR on top of the open stack (below), leave merging to the
  owner. Never push to main. One deliverable a PR; a PR that finishes an issue says `Closes #N`. CI
  (.github/workflows/ci.yml) stays green.
  A pull request that changes only Markdown outside prompts/ runs no CI job but `changes` and `CI passed` (ci.yml); nor
  does one below its stack's top once the top contains its head: the top's run tests it, and posts `CI passed` on it on
  passing (.github/scripts/ci-cover.sh). Until then it shows `Covered by #N` and cannot merge; if #N is closed, re-run
  its CI. Pytest and core's tests run only where something they read changed (.github/scripts/ci-changes.sh): since main,
  or since the PR beneath where that has passed. Main's pushes run everything.
- A PR you open you watch until it is merged or closed (the owner, 2026-12-18): subscribe to its activity at once,
  unasked, and fix every CI failure it shows by a new commit on its branch.
- Stack PRs by default (the owner, 2026-12-17, 2026-12-18), dependent or not: a new PR's base is the head branch of the
  top PR of the open stack, never main; only a stack's lowest PR targets main. Stacks are GitHub's own (REST only):
  find the open one (`gh api repos/iwsfutcmd/nabu/stacks`), merge its top branch into yours, open your PR on it, then
  append it (`echo '{"pull_requests":[<n>]}' | gh api -X POST repos/iwsfutcmd/nabu/stacks/<stack>/add --input -`).
  `<stack>` is the stack's `number` (the list's `id` gives 404): `gh api repos/iwsfutcmd/nabu/stacks --jq '.[] |
  select(.open) | .number'`.
  With no open stack, base on the newest open PR and create one (`POST …/stacks`, at least two PRs, bottom first).
  Never start a second stack while one is open (the owner, 2026-12-20; #332: two stacks, each green on its own base, broke main's
  cross-course goldens once both merged). Check right before opening the PR, not at the session's start: the list also
  holds merged stacks, so a stack is open while any of its PRs is (`gh api repos/iwsfutcmd/nabu/pulls?state=open`).
  Append to the open one; finding two open, file an issue.
  A PR in a stack cannot change its base (`POST …/stacks/<stack>/unstack` first). When a lower branch moves, merge it
  upward branch by branch, and push each by itself, lowest first, never within seconds of a change of its base (#732: that can
  start two CI runs, and the check later posted on the cancelled one does not count); never rebase or force-push a pushed branch.
  Parallel sessions all append to the one stack.
  Target main directly only for a good reason, said in the PR body: an urgent fix the owner wants alone, or work that
  must not wait on the stack. A stack merges into main whole, but `Closes #N` fires only for the lowest PR: close the
  rest's issues by hand, with a comment naming the PR.
- Found something outside the issue you are working on, or something that needs the owner's input or action (a
  decision, an upload, access)? File a new GitHub issue for it (labelled, linked from your PR or issue) and carry on;
  never stop to ask in chat. Work this session cannot do but another can later (the library relay, Kaggle, the owner's
  personal Claude account) is an issue too, saying exactly what to run (the owner, 2026-12-17).
  An issue about a language or the engine (a wrong form or rule, a word's features, frames, spelling) is filed in
  iwsfutcmd/katantra; where lessons, tokens or gates must follow, one here links to it (the owner, 2026-12-26).
- Before a PR the one step is `pnpm precheck` (#405): it maps the changed paths to the fast checks they can break (the
  course's compile (every course's when code `nabu build` runs changed), course and parity tests, placement bounds,
  core goldens, conformance, codegen, catalogs, the lint fixtures, packages/katantra's
  commit, ESLint and ruff on the changed files, the tests you touched) and runs
  only those. A Claude Code hook (.claude/settings.json) runs it
  before `git push` and blocks the push while one fails (`NABU_PRECHECK=off git push` skips it; say why in the PR).
  Leave full suites, planner walks, simulation, e2e and the visual matrix to CI. A pin your change moves: `pnpm regen`
  (lint fixtures, core goldens), Katantra's `npm run notes` (vectors, tables), `nabu parity --write`. Write long output to a file; read its tail.
- Heavy compute (a course's clips, voice benches, GPU or hours-long jobs) runs on Kaggle, never on a session's CPU.
  Cloud sessions have the Kaggle API (the proxy adds credentials; `uvx --with six kaggle` with placeholders
  `KAGGLE_USERNAME=iwsfutcmd` and a 32-hex `KAGGLE_KEY`). pipeline/kaggle/audio_gpu.py makes a course's clips on a T4
  (its docstring says how). When Kaggle stalls: pipeline/modal/audio.sh start|wait|status|clips|stop <course>.
- Agents: shell heredocs can turn a typed `\uXXXX` into the literal character. Build escapes in code (chr(92)), then grep
  for literal invisibles before committing.
- ADRs are Proposed until the owner accepts them; the owner's approval in any GitHub comment accepts one (mark it
  Accepted quoting and linking it, docs/adr/README.md). An ADR's header gives its status and what it amends.
- Self-hosting: deploy/compose.yaml (deploy/README.md). Images keep the workspace layout (Node runs TS source);
  `VITE_NABU_API=/` means this origin; CI runs deploy/smoke.sh. Caddy sends a CSP (deploy/Caddyfile): no inline script
  or style and no eval in the app (index.html loads public/theme.js; Ajv validators compiled at build time,
  vite-event-schema.ts; react-aria's pressable rule is public/react-aria-pressable.css); e2e runs under the same policy
  (tests/e2e/csp.ts). The API bounds every body (app.ts `BODY_LIMIT`, `EVENTS_BODY_LIMIT`: 413). Locally, build with
  `--network host`, the proxy build args and `--secret id=ca,src=/root/.ccr/ca-bundle.crt`.
- GitHub Pages (pages.yml) publishes Storybook and the demo on every push to main under a landing page written from the
  bundles and catalog (apps/web/landing.ts, `landing.*` messages): never hand-edit it.
- Fresh cloud container: `bash scripts/setup-cloud.sh` (apt packages, `pnpm i`, `uv sync --all-groups`; `--no-torch`
  skips CPU PyTorch; tts is Piper, GPL, never in the speech image). It is the one list of a container's packages: add a
  new system dependency there. For `pnpm test:visual:docker` in a container start dockerd first:
  `(dockerd > /tmp/dockerd.log 2>&1 &)`.

## Foundations (ADR 0013–0026)
- TypeScript is pinned to 6.0.x: typescript-eslint's type-aware rules need the JS compiler API, which TS 7 lacks.
- Workspace packages ship TS source; relative imports carry `.ts` extensions; Node ≥ 22.18 runs scripts directly.
- One Node (#531): .node-version, .npmrc `use-node-version` (pnpm runs every command on it, downloading it where the
  machine's node differs) and the images' tags, kept equal by packages/lint/test/node-version.test.ts. Run scripts
  through pnpm, never a bare `node` that may be another version; `pnpm run` installs first where deps are stale.
- Generated, never hand-edited (CI fails if stale): packages/schema/src/generated, pipeline/src/nabu/schema/models.py,
  packages/i18n/src/generated, **/*.module.d.css.ts.
- Visual baselines are only valid from the pinned container; never update them from a bare host run.
- The debug pages' stories (Data, Data/Rules explorer) render frozen courses (packages/ui/src/data/frozen, #403), never
  live bundles, so content changes never move their baselines. Refreeze (`node scripts/freeze-data.ts` in packages/ui)
  only when test/frozen.test.ts says the bundle format moved past them, then update the baselines in the pinned image.
- Lint rules and their fixtures live in packages/lint. A new rule needs a fixture that proves it fires.
- Write invisible characters (ZWNJ, bidi controls) as \u escapes in source, never literally.
- Text in another language quoting the taught one (an English form name citing Persian, was (بود-): we) carries it as a
  token's `quote` (ADR 0161), which the compiler sets; <T> isolates each run in that orthography's face and direction.
  An orthography's faces are for its script only; a reading shown as text is tagged by core `shownReadingTag`
  (fa's transcription is fa-Latn, never fa-Arab).
- Italics only where the script has them (@nabu/i18n `italicAllowed`, data/script-overlay.json: Latin, Cyrillic, Greek,
  Armenian); <T> sets others upright (`data-upright`). Chrome italics are `font-style: var(--nabu-italic, normal)`;
  stylelint rejects a literal italic or oblique.
- Grading lives in @nabu/core (accept/, match/, normalize/, profile/); profiles get their data passed in.
- Endings that carry meaning (ADR 0066, 0081): a profile's `typo.contrasts` (person, possessive, case endings, pronouns;
  REVIEW). A slip trading one member for another is WRONG_WORD, not a typo; group allomorphs (ga, ka, qa) in one member.
  Contrast sets can be prefixes (`at: start`, `after` proclitics), limited to inflected words (`inflected`) or to forms
  (`forms`: a `FormCondition`). A slip that makes a word ungrammatical is WRONG_WORD; a noun's first letter stays a typo.
- A typo that spells another word of the course is WRONG_WORD (the lexicon). Key lexicon words and lookups with
  `lexiconKey` (profile-ignored marks stripped), or a vocalized course's marked words never match typed answers.

## Course sources (ADR 0027–0033)
- courses/<id>/course.yaml + units/*.yaml (schemas/course-source.schema.json), lexemes in languages/<lang>/. Every
  orthography's form is pinned; tokens are aligned to `text`; translations and `reverse` are accept sets.
- Courses are LLM-drafted (`llm:` provenance, status draft) and await native review; courses/REVIEW.md says what to check
  first. Tests pin fa/yue/uz/apc intro.yaml's sentences, readings and glossary forms: change them with care.
- A new lint needs a registry entry (pipeline/src/nabu/compiler/diagnostics.py) and a fixture: add a mutation to
  pipeline/tests/fixtures/make_lint_fixtures.py and run it. clean.yaml must stay diagnostic-free.
- Write course YAML with nabu.yamlio.dump (keeps invisibles as \u escapes), never yaml.safe_dump; read YAML with
  nabu.yamlio.load (libyaml, about six times as fast), never yaml.safe_load (tests/test_yamlio.py).
- Quote YAML values like "on"/"off"/"yes": PyYAML reads them as booleans; the JS parser does not.
- Analyzers (PyCantonese, hazm) are a default uv group; PyICU is the `icu` group. NABU_REQUIRE_TOOLS=1 turns
  tool-dependent skips into failures (CI sets it).
- CLDR exemplar gaps go in a profile's `exemplarsExtra` (REVIEW), never by loosening the script audit.
- Generators: where a course's units were written by a generator in the reference library, its course notes say whether
  the YAML or the generator's specs are now the source. Generators still write spellings: run `nabu forms prune` after.

## Lessons and the player (ADR 0034–0035)
- Lessons: pure @nabu/core/lesson. Every session is @nabu/core/learner `plan`'s; there is no other builder (ADR 0125).
  Test lessons on what plan() plans (test/planned.ts); the card gallery and `sampleExercise` show the planner's
  candidates (`lessonCandidates`). Walk checks are planned-suite.ts, spread over planned*.test.ts (`GROUPS`): a new
  course joins a group. Distractors come from the item's own unit or earlier (ADR 0050), so a new unit never changes
  earlier lessons. The player is @nabu/ui/player; views render state and dispatch PlayerEvents, never grade or advance.
- Bundles are built, never committed (ADR 0178): `pnpm bundles` builds only courses whose inputs changed (a digest beside
  each, pipeline/src/nabu/compiler/stamp.py: a new input a compile reads goes there). turbo runs it before test, dev and
  build-storybook; run it yourself before `pnpm storybook` and `pnpm test:e2e`. CI builds them once a run and shares
  them as an artifact; nightly it also builds afresh and compares. It also keeps each course's compile in
  pipeline/.compiled (git-ignored, never shipped; compiler/saved.py), which pytest's `compiled_course` reads while the
  digest matches instead of compiling again (`NABU_FRESH_COMPILES=1` compiles anyway; CI does nightly).
- Typing is left to the device keyboard or IME (ADR 0034). A new text field for language text spreads `keyboardHint`.
- IME (ADR 0118): Check stays enabled while composing; a press is held until compositionend (core `queued`); Enter never
  checks while composing. Other buttons that submit typed text use `useSettledSubmit`; never disable one while composing.
- Distractors must not give the answer away: rank them (`pickRanked`) by final punctuation, length, shared words and
  capital. Match-pairs show `cardGloss`; tap-for-gloss the full gloss. A word-bank distractor is never a word some
  accepted answer writes (`acceptedWordsOf`), checked lazily as distractors are picked.
- A lexeme's picture shows what it means: courses/images/README.md lists every file with its lexemes and glosses. Never
  reuse a picture for another meaning (`image.meanings` within a course, `image.meanings-across` across courses).
- A gap-fill asks one thing (ADR 0132, `asks`): which lexeme (options share the answer's `formSignature` and UD `pos`;
  none the accept set takes in the gap, none sharing a gloss meaning) or which form (the answer's lexeme in other
  attested forms). A mistake keeps `asks`. Of a merged word, a form question asks one place (ADR 0159, `GapFill.place`):
  two other forms the course writes by then, each differing in that merged lexeme alone, crediting it alone.
- A choice's words are shown alike (`ChoiceWords`, core `choiceWords`): no homograph mark, readings and vowel marks kept
  on all where any would keep its own. Pass `texts` to `Options` where options are text.
- Letters placed to build a word (word-write) show as the word they spell, one run (`data-spelled-word`); never tiles
  side by side. Pressing the word or Backspace takes back the last letter.
- Word-bank and story-arrange tiles come from `tilesOf` (ADR 0130), never `tileGroups`: lower case but for words that
  must be capitalized, so a capital never gives away the first tile or the distractors.
- Debug mode labels each card with its `cardId` and copies a link (`#/<course>/<orth>/card/<code>`, apps/web/src/
  card-link.ts) that opens that card alone, nothing recorded. Raise `FORMAT` when an exercise's shape changes. Read a
  pasted link with `decodeCard`.
- Keyboard shortcuts live in one capturing window listener, `usePlayerKeys` (player/Shell.tsx); views register
  digit/Backspace handlers.
- Bring an action into view with `focusInReach` (player/shared.ts), never a bare focus(); pages hosting the player keep
  `--nabu-space-reach` below the card.

## Learner state (ADR 0036–0039)
- State is a projection: @nabu/core/learner `replay(events)`. Never store derived state; change the fold. The fold
  mutates its private draft (`learn`, ADR 0119): never pass it a state's own objects, and mirror a deliberate fold change
  in test/fold-before-r2.ts.
- Ratings come from the answer, never the learner (except tier-0 speaking): pace per unit of length decides Hard and Easy
  (`PACE_*`, ADR 0096); tune on real logs, never the simulator's latency model. Never delete events: starting over is a
  `progress_reset` event (ADR 0049).
- A lesson's review (ADR 0097): earlier sentences picked by need (`reviewSentences`), at most a quarter of its cards
  (the nearest gates' `GATE.pullSlots` cards aside, #563), `review: true`. Never pick review in course order.
- The planner is pure: (request, state, bundle, now, seed) → plan. Re-tune CALIBRATION_WEIGHT only against
  test/simulation*.test.ts with NABU_FULL_SIMULATION=1 (every course within ±5pp of 85%, no lesson dropping a new part);
  golden files: UPDATE_GOLDEN=1. Every new part of a lesson is presented in it (hard constraint, ADR 0050).
- Card keys: "part|skill", and "part|skill|orthography" for read-script/write-script.
- The web app stamps events (apps/web/src/clock.ts, session.ts) and keeps them in IndexedDB (store.ts).
- A running session holds the route against Back/Forward (navigation.ts, ADR 0108): Back asks as quit does; a new
  navigation goes ahead. Leave with `leave()`, never `location.hash =`. Sessions are keyed by route and visit
  (`routeVisit`). A reload resumes: the plan is kept until it ends (open-session.ts) and core `resume` folds logged
  answers through the player. Never re-plan a session under way.
- Placement (ADR 0039, 0077, 0108, 0111, 0180, 0185) says what it does before and what it placed after; stopped part-way it
  still places what the answers placed (D9). Offered until every node is done; it only adds nodes. A finished placement
  seeds what the placed nodes introduce (`seeded`, `placedParts`), with ease only what its right answers wrote
  (`evidenced`). It is adaptive (a block per unit, its probes covering what the unit introduces, gallop then bisect,
  skipped units confirmed by evidence or a check, then node steps); `placement: {production: typed}` types production.
  A unit's gate sentences probe first (ADR 0185: once, no hint); their answers count as any gate's, so the test takes
  only sentences new to the learner that the pool can spare (`takeGate`). `gate.placement` marks old logs only.
  The test is data and `runTest` pure. test/placement-simulation.test.ts measures it on simulated learners: every track
  meets #277's bounds (`BOUNDS`, properties, never pinned numbers; `UNMET` excuses with a reason, #404);
  NABU_PLACEMENT_REPORT=<file> writes the numbers.
- e2e sessions: fix the clock (page.clock.setFixedTime), seed history through window.nabu, plan with the solver's
  `planned()`. Seeded history that gets uploaded needs `freshIds()`.
- The API (apps/api) runs on PGlite unless DATABASE_URL is set; migrations are SQL in src/db/migrations.ts (append,
  never edit). Events are validated against schemas/learner-event.schema.json with Ajv. API tests open their database
  with test/database.ts (PGlite, or a fresh Postgres database per file with NABU_TEST_DATABASE_URL).
- Sync is optional (VITE_NABU_API, dev .env.development, or ?api=). Every event enters the IndexedDB outbox. Signing up
  re-queues the whole log (`store.requeue`); signing in sends the outbox. A 401 signs out and remembers who (meta
  `signed-out`). `offline` is `navigator.onLine` false; `unreachable` is no answer while online, or 502–504. Never derive
  state on the server differently from core's replay.
- One bad event never holds back a batch: POST /v1/events takes the valid ones and names the rest (`rejected`, logged by
  code, id and error, never values). The device sets those aside (outbox.ts, meta `held`), says so in Your progress, and
  resends them on request, on sign-in, or on a new build (`__NABU_BUILD__`).
- Your progress says what keeps the log (EventStore.durable) and restores a download (restore.ts: each event checked as
  the API checks uploads, ids dedupe, added events enter the outbox).
- Calibration: `pnpm --filter @nabu/core simulate --out f.jsonl`, then `cd pipeline && uv run nabu calibration f.jsonl`.
- Count open mistakes with `practicableMistakes`, never `state.mistakes`. A card about one word of its sentence keeps it
  (`Mistake.ask`); only an answer about that word closes the mistake.
- The word list (`#/<course>/<orth>/words`): `learnedWords`, `orderWords`, `wordMatcher`; @nabu/ui/words WordList.
  It opens a word to what is asked of it (`partsOf`) and lists rules and forms met (`ruleEntries`, `ruleMatcher`).
  It reads the log and records nothing.
- Home leads with where the learner left off (ADR 0120): `studiedCourses` over `EventStore.latestStarts` (never the
  whole log). The course page marks where it opens (`data-arrival`; focus stays on the h1); finished units fold.

## Known words and pacing (ADR 0100–0101, 0105, 0131)
- Known: every skill `skillsAsked(course)` asks of a word is in the fold's `shown` (first try right, not self-rated, on a
  later local date than `met` and its last `missed`). Never store known status.
- A miss counts against a word only where grading pins it (a one-word card, `askedParts`, word-level credit). Gap-fill
  is recognition; production is typing. A new word is presented only by a card credited to it (`creditedParts`).
- Sessions aim at the skills words lack (`NEED_GAIN`, typing/listening slots, `focus` blanks; one a session until
  `SKILL_START` words show the skill). Callers pass `today`, the learner's local date (web `localDate(now)`; e2e UTC).
- The simulator logs credits as the player does (`creditsOf` calls `creditOf`).
- Pace (`paceOf`: consolidate, steady, accelerate) sets the retention target, review share and when `continueOf` offers
  practice. Pass the band to `plan` everywhere plans are made. Never block a lesson; tune `PACE` only on the simulation.
- Due means a facet's recall is below target and the course can make a card crediting it (`dueFacets`, `askable`),
  never a FSRS due date; never a letter. What a card credits is `creditedKeys`. A review session has a card per word
  needing one (5–15), found from sentences carrying its part (`cardCrediting`), and always its most forgotten due facet.
  Reviews answered right clear what is due in every course (test/due.test.ts): keep it so.
- Readings on new words only (ADR 0131): <T> fades ruby only inside `FadeReadings` by `readingsShown` (pass it wherever
  `known` goes); never in a gloss, the word list, or on a word pressed, highlighted or asked about. Reading cards hide the
  asked word's reading until answered (`answerReadingHidden`). A reading is typed only once
  read right by choice, in every scheme. A gloss always shows a reading (`glossRuby`). The
  feedback's right answer and an answered word bank's tiles are tappable.
- Writing side (ADR 0142, 0148): a typed word that says the expected one by a fixed correspondence has the right sound
  and wrong letter (orthographic, never a typo). `spelling-choice` offers the word among its other spellings
  (`otherSpellings`; yue: `courseHomophones`); one other spelling is enough. A homophone typing is wrong, however common.
- Reading side (ADR 0139–0141): `reading-feature` asks one place a script leaves open (`readingFeatures`); homographs
  (`homographsOf`) are marked in lessons and stories and a tap lists other readings; Unwritten keeps `openLetters` over
  words read before. All from scheme data.
- Listening or speaking turned off for good (Preferences; never a break) is asked of no word and never due: pass
  `facetsOff` (web `facetsOffOf`) wherever `skillsAsked`, `learnedWords`, `dueFacets`, `paceOf` or `plan` is called.

## Audio (ADR 0040–0042, 0058–0065, 0091)
- Audio is committed source: courses/<id>/audio/{index.yaml,clips/}. `cd pipeline && uv run nabu audio generate
  ../courses/<id> [--check]` writes it (espeak-ng, ffmpeg; --check needs the speech group). The compiler only reads it;
  after changing a reading regenerate (`audio.stale` warns), then `pnpm bundles`.
- Synthesize from pinned readings, never raw characters, unless the voice reads only characters (yue).
  Human recordings: `nabu audio ingest`.
- A word's reading is the one the compiler pins on its lexeme's spelling (`nabu.compiler.readings`, ADR 0117); card,
  clip and minimal pairs all read it; never look one up by spelling.
- Readings are fixed by their words (ADR 0135): tokens annotated alike read alike. With `consistentReadings: true` a form
  read two ways is an error, else a warning: annotate what tells them apart (lexeme, feature value, `context`) or mark
  a free variant `readingVariant`; never change a reading to hide it. Pin a form once.
- One clip an item at normal speed; "slow" is the player (0.75×, ADR 0062). A recorded slow take plays as it is.
- `finalStop: true` on a voice ends unpunctuated text with its script's full stop (nabu/audio/punctuation.py).
- OmniVoice clips are trimmed (`trim_edges`); a clip cloned from a recording credits it. A voice's `pauseTime` adds time
  per inner pause. `nabu audio align` gives untimed clips (OmniVoice, Navoiy) word timings.
- Items said alike share one clip; a clip is kept only if its file matches its sha256. `--check` runs Whisper (GPU if it can).
- `nabu audio retake <course>` tries further takes of doubtful clips nobody has judged and keeps the one heard best (ADR 0200); align after.
  A slow voice is split over machines: `generate --shard k/n`, then `nabu audio join` (ADR 0201).
- Clips failing the round trip stay out of bundles until reviewed (`nabu audio report`). No card says a form alone:
  form clips never ship; `nabu audio prune <course> --forms` drops synthesized ones.
- Audio check (`#/<course>/<orth>/audio`, debug) plays every clip from courses/ (apps/web/audio-check.ts), never bundles.
  Verdicts go through `nabu audio verdicts <course> <file> --reviewer human:<id>`; a rejected clip is retaken next generate.
- Speech tests need NABU_SPEECH=1 and the speech group; CI runs only the espeak-ng tests.
- Listening templates exist only where a clip does; "Can't listen now" and Preferences' lasting switches use the
  planner's LISTENING exclude (apps/web/src/breaks.ts). Once answered, a listening card shows the translation or gloss.
- Every card says its clip once answered (`useSayWhenAnswered`, `AnswerAudio`); each view owns its clip. A card asking
  what a target sentence means also says it on open (`sayOnOpen`); never one whose answer the clip would give.
- A clip on answering waits for the feedback sound (`SAY_AFTER_ANSWER_MS`). Clip elements load with the card and are
  reused (`useClipElements`), never `new Audio()` at play time; play on `canplaythrough` (else `READY_WAIT_MS`); the
  feedback AudioContext is suspended after (Bluetooth stutter).
- Hosted voices (provider elevenlabs/cartesia): keys only from the environment (ELEVENLABS_API_KEY, CARTESIA_API_KEY),
  never in files, commits or chat. `pronounce: jyutping` sends IPA where characters do not settle the reading.
- A voice's `spoken` may name only items it reads (two-voice casts reassign items; generate refuses).
- A course's voices share its items (ADR 0078): each item gets one voice seeded by its id, except where grammar says who
  speaks (a `persons` speaker, a story character's `speaker`, set only where the text fixes it). Adding a voice
  re-draws about half the items: regenerate.
- `audio.quality` (ADR 0091): good (default), iffy (only where the text is shown; `courseExclusions` drops LISTENING),
  bad (no clips ship; audio check only). Rate good only a model of that language. Changing it needs `pnpm bundles`.
  Rule templates out through `courseExclusions`, never in one caller.

## Stories (ADR 0043)
- `stories:` in a unit, each on a node of kind story; lines compile like sentence forms in every orthography; questions
  are `choose` steps or lines with `ask: complete|arrange`.
- A story question asks one thing (ADR 0132): `complete` asks which lexeme (`asks: lexeme`, distractors of the gap's
  `pos`) or which form (`asks: form`). A wrong word makes the line false or absurd, never another sensible line; a wrong
  form makes it ungrammatical. Nothing else may mark the answer. `story.distractor-form` and `-pos` are errors.
- One glossary matcher: core `glossTokens` (the app and the compiler via core-cli `gloss`). A tapped word glosses its
  token's lexeme (`glossAt`). Tappable words: `<T onTokenPress>`; never wrap tokens by hand.
- The story reader nests the lesson player per question (@nabu/core/story); sessions are mode "story". `pathNodes`
  drives the path; placement and the planner use lessons only.
- A tapped word opens `GlossDialog` (body `GlossContent`): its reading, entries, forms from core `lexemeForms` (cell
  marked by `formCellAt`), never worked out in UI code. A word of several lexemes shows its Leipzig line (ADR 0164,
  `leipzigLine`, `LeipzigLine`): pieces from the token's `morphs`, in the word's direction, over a label or meaning; an
  unwritten lexeme is glossed with the piece that says it (Leipzig rule 4). It says where each entry is said and its
  counterparts (ADR 0177, `whereSaid`, `counterparts`), from the lexicon alone: never a level in code.

## Game, AI, speech (ADR 0044–0046, 0093)
- Game state is a projection: `replayGame(events, config, clock)`; deployments configure `game.json`; the gate
  (hearts/energy) is off unless set there. It never counts placement answers or learners' own claims.
- Streak tests are properties: physically possible timelines within the anti-gaming caps (`withinZoneCap`).
- Usernames go through `checkUsername` (UTS #39 data; `pnpm --filter @nabu/i18n generate:security`). Render every
  user-chosen name inside <bdi>.
- API options: NABU_LEAGUES=1, NABU_PUSH=1, NABU_TEST_HOOKS=1 (tests only). Leagues can be declined (in export and delete).
  Web Push is our own RFC 8291/8292 code (webpush.ts); its test pins the RFC's bytes.
- AI goes through the gateway (apps/api/src/ai): providers from the environment only, outputs validated against
  schemas/ai.schema.json, provenance on every output; no model, AI off. Prompts live in prompts/*.md by hash; learner
  text goes in as data (`asData`). Changing judge.md closes every judge gate until `pnpm --filter @nabu/api evals -- --run`
  writes new ones; never hand-write evals/gates.json. Golden items stay real judge cases.
- A judge accept is an `outcome_revised` event the server issues; projections fold logs through withRevisions. A claim or
  accept revises the running session too (`revise`, ADR 0113); the end screen's progress is computed (session-end.ts).
  A learner's answer_reported is their own revision and counts at once.
- Reports are answer_reported events; review at /admin/v1; `nabu reports promote` edits accept sets.
- Roleplay scenarios are content (`scenarios:`); model turns are checked before shown. Explanations render through <T>
  in the support language's direction. Tests' scripted provider is plumbing only: never present it as a model's output.
- Device tone scoring is OFF (`DEVICE_TONE_SCORING`, ADR 0093); without a speech server speaking is self-rated. Turn it on
  only after native-speaker acceptance (evals/tones). Never tune templates on synthetic speech.
- Tiers 1–2: `nabu speech serve`, API NABU_SPEECH_URL. Never prompt the recognizer with the sentence. Scoring comes from
  the profile's `speech` (`tiers`, `recognizer`, `phones`); a language Whisper/eSpeak lacks is heard as its
  macrolanguage. Never key speech settings by course id in code.
- Recordings are never stored or logged. A scored speaking card can be claimed right; the claim's text is the prompt.
  `speak`/`listen-speak` replace tier 0 only with SpeechSupport (`speechSupportOf`). `tone-identify` needs a person-confirmed one-syllable clip (never TTS alone). Speech never changes a lesson's length.

## Offline and native (ADR 0047–0048, 0165)
- @nabu/core/offline (coreFiles, downloadPlan, restrictMedia). Never make a template depend on media without checking
  course.audio or lexeme.image.
- The service worker is apps/web/sw/sw.ts (own tsconfig). Code shared with the app (idb.ts, outbox.ts, http.ts,
  caches.ts) must not touch window or import React. It precaches only `ui-catalogs`; Han font faces live only in
  `@nabu/ui/fonts-han.css`. Course files are cached in "nabu-bundles"; downloads check sha256 and store the manifest last.
- A bundle newer than the build updates the app (`newerFormatNeeded`, apps/web/src/update.ts), once per format. The
  worker fetches pages `no-cache`.
- Only a page creates or upgrades the database (`openDb`); workers use `openExisting(ms)`. Connections close on
  `versionchange`. Startup status (`startUp`) is shown in place of every route.
- Game state on the server: GET /v1/game; devices replay with server receipt times. NABU_GAME matches the web's game.json.
- e2e needing Background Sync uses `channel: "chromium"`. Tests import projection helpers from src/compare.ts; sync.ts
  imports no React.
- Native (apps/mobile, Capacitor) is mothballed: CI does not build it; android.yml runs by hand only. Never sign a store
  release with the committed preview key (apps/mobile/README.md says how to resurrect it). Credentials only as file paths in the environment. Keyboard hints:
  `keyboardHint` → `EditorInfo#hintLocales` (ADR 0143).

## Corrections, reports, account data (ADR 0051, 0055, 0057, 0067, 0069)
- A correction is a `sentence_reported` event (`shown`, `correction`); build with @nabu/core/corrections. Words are
  addressed by index among a form's words plus surface; lexemes by id (old KC ids via aliases.yaml).
  `correctablesOf(course, ex)` gives what an exercise offers. Each correction field has its own lang/dir/font.
- Modal content renders outside UiRoot: wrap it with `useChrome()` and `chromeClass`.
- `nabu corrections apply <jsonl>` edits in place, skips anything whose `shown` no longer matches, lists changes needing
  new tokens with file:line. Regenerate audio after. "My answer should be accepted" covers story questions too
  (`answerTextOf`); promote skips them.
- Reports also go to the Firestore intake (`reports.json`); what leaves the device is `submissionOf`, never ids. Firebase
  keys only in repo settings. Learner text in filed issues stays in code spans. What came of a report is the device's own
  comparison with its bundle (`correctionStatus`, `claimStatus`): never a server route.
- `GET /v1/export` and `DELETE /v1/account` (src/privacy.ts): a new table naming a learner must be in both.
- Abuse limits (src/limits.ts, 429 + Retry-After); `NABU_RATE_LIMITS=off` in e2e; `NABU_TRUST_PROXY=1` only behind your proxy.
- Age gate (`NABU_MIN_AGE`): keep nothing of the answer, never show the threshold, parse with `parseDigits`, never Number().

## Sign-off and review (ADR 0072–0074)
- Reviewers' files go through `nabu review apply ../courses/<id> <file> --reviewer human:<id>`. A sign-off pins the
  sha256 of `signoffText` (core) / nabu/review (Python): change both with their pinned tests.
- Release builds (`--release`) keep only reviewed content and script tracks; the demo stays full. Summary counts go
  through `count()` (compiler/counts.py).
- The review workspace (`#/review`, /v1/review/*) checks every route against the reviewer's courses; its tables are in
  export and delete.

## UI catalogs (ADR 0070)
- A translated catalog carries `provenance`; it ships (CATALOGS) only when reviewed, complete and clean; until then it is
  in DRAFTS (`?ui=<locale>&drafts=1`).
- Each message records `source`, the English fingerprint (`check-catalogs.ts --stamp`). A change of meaning needs a new key.
- Plural selectors cover the locale's CLDR categories. Invisibles are JSON escapes; bidi controls never.
- Course and orthography names, blurbs and hints are course data (`names`), read through @nabu/i18n names.ts; never in catalogs.

## Persons and register (ADR 0056, 0075, 0175)
- A `persons` tag (`{persons: {addressee: m}}`: speaker m/f; addressee m/f, sg, du, pl; `address: polite`) shows under
  l1-l2 prompts and gap-fill hints. Tag where the target marks it and English cannot; keep the accept set to what fits.
  Untagged means every form is accepted; likewise "it" and a bare "this" take both genders unless the thing is named.
- What no closed set says is an authored situation, `{situation: {en: "of someone you respect"}}` (ADR 0147): course data in
  the support language, carried as `notes` by every card `persons` reaches but a composed sentence's (`toldOf`), shown
  beside the person tags through <T>, and told to the judge. It names the situation, never the answer's form.
- Exercise every person the language marks, never one default: draft the set together and check the spread before committing.
- `register` tags are style; the judge is told them (`sentenceRegisters`). Where a course teaches several speech levels
  (jv), a prompt into the target names the levels it is right in (`promptRegisters`, `PersonsNote`) or a situation
  (`registerPrompt`, `promptLevel`); `level-change` cards (`levelCounterparts`) ask a line in other levels. Elsewhere
  no prompt shows a register and no accept set is held to it.

## Vowel marks and readings (ADR 0053–0054, 0095, 0098, 0109, 0137–0138)
- Course sources stay as written; languages/<lang>/vocalizations/ gives words marks at compile time (a course.yaml
  names the orthographies it wants marked: `vocalization`) (a token pins `vocalized` where
  `ambiguous`). Compare letters, never marks. Voices read `Compiled.written`.
- Pronunciation cards ask one word of a sentence (`<T emphasis>`), crediting only it: `vocalize` (choice among attested
  variants), `transcribe` (typed; a scheme with a syllable shape), `char-read` (its choice twin). Optional marks are
  profile data (`match.marks.optional`, `optionalBefore`, `optionalOn`, `spelledIn`). Reading cards show `persons` tags.
- `vocalize-build` (where `input.markBuilder` is set) puts marks on letters from buttons once shown; graded by
  `gradeVowels`. Never a text field for marks.
- Reading schemes are data (`packages/katantra/schemes/<id>.yaml`, `reading-*` vectors). Never hard-code a scheme id. How a
  reading is said (IPA), romanized, spelled or cited, and got from a written word, is the scheme's `rewrites` (ADR 0196; core-cli
  `rewrite`, `nabu.rewriting`): never in Python. A voice's own signs are made from the IPA in pipeline/src/nabu/audio/phonemes.yaml.
- Reading traditions (ADR 0138): an orthography's ruby layers with an `answer`. Cards ask the learner's (web
  `storedTradition`, passed as `reading`); with several, keys carry the scheme (`part|read-script|orth|scheme`).
- A course's `facets` rule out every template of another facet (`facetExclusions`, wherever speechExclusions applies).
- Target text is scaled by a profile's `fonts.scale` times the learner's size (`--nabu-target-scale` on `data-target`);
  render course pages inside `CourseUiProvider`.

## Reference library (ADR 0079, 0090)
- Grammars and dictionaries are copyrighted: they live in the owner's Drive behind the relay (apps/references), never in
  the repo, bundles, issues or commits, nor text extracted from them. Courses take facts, never example sentences or
  definitions verbatim; they cite books by author, title and year.
- `books/` is the library; `nabu/` the work folder (`nabu/notes/<course>/`: read it first). Find by name:
  `cd pipeline && uv run nabu refs find kline lebanese`. `pull <path>` into NABU_REFS_DIR (default ~/nabu-references),
  `put <file> nabu/notes/<course>/<name>.md --parents`. Extract text there, not here. Uploads stop at 25 MB.
- Cloud sessions: NABU_REFS_URL in the environment; the key is the relay host's network secret (never chat).
- PDF text layers garble Arabic and Han: check every such spelling on a page image (`pdftoppm -png -f N -l N`).

## Script tracks (ADR 0088, 0124, 0133, 0169, 0174)
- A `script` node with `alphabet: {orthography, lexemes}` teaches an orthography's letters (the unit's `graphemes`); a
  word is asked as its lexeme's pinned reading in Latin (the profile's `scriptTrack.reading`, the scheme's
  `rewrites.latin`), never a romanization of the spelling. `script.untaught-letter` stops a word with untaught letters; a word
  no sentence spells needs its entry's `readings` (`script.missing-reading`).
- Its templates (letter-read, letter-pairs, word-read, word-write; lesson/script.ts) are built only for script nodes:
  never add them to SENTENCE_TEMPLATES. Letter-read distractors: the node's letters first, then same cluster length.
- Session mode `script` (ADR 0199, Proposed; `scriptPractice`) mixes the done nodes' letters and words, known least first; never due, never offered by Continue.
- The row (`scriptPathOf`) never gates units; a script node is planned as a lesson. Letters are not glossary entries.
- Letters and marks come from the profile (core-cli `letters`, `unicode-set`); a form with no letter is `script.no-letter`.
  An abugida's signs are `scriptTrack.marks` (never `match.marks`); `scriptTrack.subjoins` makes the next letter its own.

## Tracks (ADR 0162)
- `tracks:` in course.yaml are other paths through a course (`units` is `main`); they share lexicon, profiles, voices,
  audio and learner state, never units, nodes or sentences. Ids are unique across the course.
- "Taught by then", i+1, `introduced-late`, `story.ahead` and distractor pools look only at the item's own track
  (`Taught.introduced_at`). Core reads a track through `onTrack(course, track)`: pass the view, never a track id (web
  `onLearnersTrack`).
- The choice is a `track_chosen` event (test `"session" in e`); the fold keeps `state.track`, which a reset keeps.
- Closed classes are language.yaml's `closed`. A `kind: closed-first` track's units before its first `phase: vocabulary`
  unit are its closed phase (`track.closed-late`, `track.closed-untaught`, `track.open-lexeme`). Each course's
  closed-first units, generator and docs/rules/<id>-closed.md are in its course notes.

## Word parts (ADR 0152)
- `parts-whole` (typed) and `whole-parts` (parts picked) ask a word by its parts; on where course.yaml has `wordParts: true`.
- Parts come from tokens (`wordPartsOf`) and labels from language.yaml (`labelOf`, `formPart`, `ownFormsOf`). The cards
  ask and credit forms only (`formsOf`, `askedParts`). A merged word's tiles are its heard merged lexemes (`partIdsOf`),
  asked only where its sentence teaches every one. Never credit a part whose text the card shows.
- Parts list as a sum (`PartsList`): one a line, + before each after the first, one box, the word's direction.
- Other parts offered (`otherParts`): unit or earlier, at least one a form, never one overlapping (`overlapping`).
- A built word is read first, never takes a sentence's typing slot, and has its own slot (planner `builds`). Priors are REVIEW.

## Debug pages: Data, rules explorer, paradigms, phrases
- Data page (`#/<course>/<orth>/data`): core `courseData`, @nabu/ui/data `DataBrowser`; reads the bundle, records nothing.
  Layout is core's, never UI code (`nabu/no-manual-tagged-text`); ids and tags are code, left to right.
- One search matcher: core `textMatcher` (`wordMatcher` and `dataMatcher` call it). Sentences are found by parts
  (feature:Case=Dat, lexeme:dat) and tags (speaker=f).
- Lexicon view (`lexiconData`, filtered by `lexiconFacets`/`lexiconFilter`/`FACET_COMBINE`); files come from
  lexicon-source/<course>.json (apps/web/lexicon-source.ts), never a bundle. Records are `DataNode` trees; name a new
  field's kind in core (lexicon-data.test.ts checks every key).
- Rules explorer (`#/<course>/<orth>/rules[/<request>]`, own lazy chunk): runs core's `rulesExplorer`, `explore`,
  `waysOf`, `explorerParadigm`: the one place a device realises or spells, debug only. Request in the address (`encodeExplore`).
- Paradigm tables (`…/paradigms`, `#/lexicon/<lang>/paradigms`; core `paradigmMerges`, `paradigmTable`, `nameCell`,
  `realiseRow`; `encodeParadigms`) and the phrase explorer (`…/phrases`; core `explorePhrase`; `encodePhrase`) are laid
  out in core and record nothing. A lexicon no course uses opens from Home in debug mode (`lexiconCourse`).

## Lexical model (docs/migration-design.md, ADR 0145–0151)
- There are no KCs. Units: the lexeme (`lexeme:tener`: stems, clitics and affixes alike), the feature value
  (`feature:Tense=Past`), the rule (`rule:used-to`), the letter (`grapheme:α`), the part (any of these, or
  `lexeme:mano|Gender`), the label (`labelOf`) and the form key (`lexeme:ra7|form:…`, `+` joining lexemes).
- Lexemes: languages/<lang>/lexemes.yaml (packages/katantra/schemas/lexicon.schema.json), flat, one list a language, sorted by id; no entry
  names a unit. Language data (dimensions, `citation`, `bare`, `defaults`, `labels`, `rules`, `closed`): language.yaml.
  A token names its `lexeme` or its `lexemes` (each with `surface`, `base`, `feats`), with `n`, `head`, `rel` where
  agreement or government matters. Words follow the order nodes introduce them (`lexemesInOrder`).
- A node's `introduces` holds lexemes, rules and letters (feature values only in a language that does not merge: none
  now). The compiler lists a sentence's `parts`; `iPlusOne` counts new parts.
- Events are schema 2. `upgrade(event, aliases)` (learner/upgrade.ts) is the one reader of schema 1 (the device, the
  server, old downloads). courses/<id>/aliases.yaml records old KC ids: renaming or removing a lexeme, rule or taught
  value updates its right-hand sides (tests/test_aliases.py). A lexeme cut otherwise (ADR 0167) is listed in its `moved`
  with what it became; `replayFor(course, events)` reads old credits by it (learner/moved.ts), the log unchanged.
- Seen is logged (ADR 0146): `displayed` on presented and answered events, `story_line_read`; core `displayedBefore`/
  `displayedWith` say what, never the UI. The fold's `seen` (`seenIn`, `formsSeen`) is exposure, never a card.
- Token kinds: `lexical`, `punct`, `space`, `number`, `symbol` (`data-kind`). Raise `BUNDLE_FORMAT` (core) and
  `FORMAT_VERSION` (compiler) together whenever a bundle's or a token's shape changes.
- Tags, features and relations are UD's; gloss abbreviations Leipzig's. State a departure where it is made. A lexeme takes
  one tag: the one whose dimensions it inflects for, else its distribution in its own language; never its English gloss's.
- Nothing inside is a "word": the units are lexeme, form, feature, part, token. Never add a level between token and
  lexeme. "Word" is for what a learner is shown.
- Schema files are compact and hand-written: add a definition as text, never re-dump with a JSON library. Examples in
  schemas/examples/<dir>/{valid,invalid}, listed in `EXAMPLES`: a new schema gets both kinds.
- Languages and units are sources, edited directly. docs/migration/ and docs/lexical-forms/ are frozen records.

## Rules (docs/rules-design.md, languages/<lang>/notes/rules.md)
- A lexeme's lexical form is its `form`: a string in the language's notation (language.yaml `notation`; signs as escapes)
  or a verb's radicals (`RadicalForm`). Each profile's `spell` (and its vocalized layer's) writes it; core runs it
  (`compileSpeller`, `spell`; packages/katantra/vectors/spell.json).
- Rules are data in language.yaml (`rootClasses`, `stems`, `realisation`, `phonology`); core `realise`, `realiseToken`,
  `paradigm` give each `{rule, branch}` taken (packages/katantra/vectors/realise.json). Patterns name every boundary (`+`, `+?`, `#`).
  Branch names are lower-case ASCII and stable (they enter card keys).
- Bundles carry no rule, notation, form or `spell`; they carry what the compiler works out (nabu/paradigms.py via
  core-cli): `cells`, `principalParts`, each inflecting lexeme's `paradigm`, `regularised`, `mixed`. A form spelled
  outside its script or starting with a joining carrier is not shipped. Never realise or spell on the device (the
  debug explorers excepted). Grading knows every paradigm spelling (`paradigmWords`).
- A word shown as itself goes through `Headword` with `principalParts` (never options, tiles or pairs); parts shown are
  logged as seen (`LessonEvent.beside`).
- The compiler checks every token: core-cli `realise-token` then `spell` per orthography. A miss is `form.unaccounted`,
  an error: never fix one by bending a rule. An uninflected word stands in its citation cell, given by its form. Also `form.pinned-differs`, `form.redundant`, `form.rule-debt`,
  `form.projection` (the review list). Never change a form, spelling or rule to silence one. `nabu forms` reports
  (`--paradigm <lexeme>`); `nabu forms prune ../packages/katantra/languages/<lang>` removes redundant pins: never by hand.
- An entry stores no spelling its form gives: the compiler derives it (`nabu.forms.derive_spellings`); a stored equal
  one is `lexicon.redundant` (error). Store a spelling only where it differs or beside variants. Defaults read the
  lexical form (`Language.shown`), never a spelling.
- A `spell` rule's `alternatives` are free spellings read only by the compiler; grading reads `correspondences`.
  spell.test.ts pins every alternative that does not compare free. State a variation free one at a time.
- Extend the engine's existing keys (`stemmed`, `strip`, `Exponent.lexeme`, `Condition.own`/`.context`,
  `LexemeForm.free`/`before`, `Allomorph.free`, `accent`, `spell.decompose`/`boundaries`, `unmarked`, `vowelDefaults`);
  never a second mechanism for the same thing.
- Clitics are lexemes with forms; a join's sound change is a rewrite naming the boundary. An allomorph's `before` reads
  the rest of the token or the next word's base. A phrase lexeme's token is one word of it.
- A typed word no token writes, whose forms stand only in other forms of the expected word's pos, is grammatical
  (`pinnedElsewhere`), never a free variant.
- Joined/apart/assimilated articles are `match.joins` (match/join.ts). Never split words in code or list article
  spellings in new accept sets.

## Merging lexemes (ADR 0158, 0159, 0166)
- Morphology is merging lexemes: a lexeme has its category and form, never a switch for person, tense or case; every value
  a word has is brought by a lexeme (`realises`), zeros included (an empty allomorph). A bound lexeme says what it
  merges onto (`on`: pos, `at`, `has`, `needs`, `complete`, `lacks`, `or`, `outside`, `stored`, `listed`), what the word
  then `requires`, and which stem it `selects`.
- Merging is order-free: each `on` is read off the finished word. Written order is derived (`mergeOrder`): outside what
  brings a value its conditions mention, else `on.outside` (stated wins), else as written. `lacks` only excludes; never
  use it to order. A base's own values are innermost. A citation form has no bearing on grammar: a word has only the
  values its lexemes bring.
- A language that states `requires` merges: incomplete tokens (`Realisation.missing`), `attach`, `twice` errors. Every
  course language merges. A new token lists its lexemes (zeros included), never `feats` on its base (but a pronoun's
  own values, stored or in `chooses`); a pronoun merges its case like any word. A form stored for the merged word
  covers the lexemes whose values it has (a broken plural); a category whose lemma the rules make is `stemmed`. The compiler's `token.chosen-value` and
  `form.incomplete` (errors) enforce it; demonstratives and phrase lexemes are let through.
- What is learned is lexemes only, zeros included, never a feature value (values are names: labels, feedback). A rule
  branch is a memory under its lexeme. A card credits a lexeme only where the prompt decides it against its competitors;
  a zero only beside an audible one. A zero (`zero`: has `on`, writes nothing) is credited where shown, never asked or
  due alone, no word-parts tile; a silent zero (`silent`) is never a part. It is the unmarked
  default, given from the start: no node need introduce it (`Taught.introduced_at`). A merged lexeme is a part from the node that
  introduces it. Credit reads a token's heard merged lexemes (`partIdsOf`). Feedback names swapped lexemes
  (`lexemeSwaps`); credit misses only them (`swappedValues`).
- Merging across words is the same merge (`realisePhrase`): a word merges onto its head's phrase by language.yaml
  `phrase` (`agrees`, `as`, `marks`, `marksOnly`, `brings`, `drop`, `unmarked`, `opens`). Never a phrase rule beside `on`.
  A head's lexeme taken away for what it marks keeps asking its other values (apc perf-3ms: Aspect=Perf beside the person).
  Heads not stated are found by `findHeads` (`nabu heads <course>`); unsettled ones are stated on tokens,
  but for words a conjunction joins under one head (`joined`, the owner on #30, counted apart). A
  word two verbs could take is its own clause's (`clause`, #472; the other told as `across`). Never guess a head in
  Python. A sentence's `reverse` must take every phrase variant (`grading.variant-missing`): `nabu variants
  <course> --write`, never by hand; so must it take every demonstrative the prompt fits (`Deixis`, `said`; ADR 0085,
  amended: "that" is jv kuwi and kaé, "that (near you)" kuwi alone). A role's `clause` (conjunctions joining clauses; `clausesOf`) and `binding`
  (`reflexive`) bound where `swapsAt` looks for a pronoun a subject swap would bind (ADR 0171, 2026-12-17).
  A `postpositive` lexeme (grc μέν, δέ) leans on the word before it: a variant never leaves that word out.
  A role's `controller` (ADR 0187) reads its `has`, `lacks`, `needs` and `agrees` off its head's dependent by that
  relation, else off the head (sk's predicate noun reads its subject: a polite vy, Polite=Form, takes a singular). With
  `required: true` a head its conditions hold of must have that dependent (ADR 0188: sk ja som bola, never ja bola).
- Agreement finds no head, so `findHeads` says nothing of an adjective in the wrong form. One between an article or a preposition
  and its noun can only be the noun's: core `disagreements` names it where those two refuse it, and the compiler stops
  (`phrase.disagrees`, #770: bar 's kloans Haus). One after its noun is not checked. Correct the word, never the check.
- Clitic slots (ADR 0166): a slot is a feature a clitic brings (UD layered: `Person[psor]`, `Person[obj]`), never a key
  of its own; a clitic may have `pos` and `realises` both, read by the merge alone. A clitic's join (=) is a word edge.

## Composite lexemes (ADR 0170)
- A lexeme is terminal (own form) or composite (`lexemes: [...]`): each part's role read off the part; a composite stores
  no field its parts give (form, pos via the head's `makes`, features via `sets`); a stored one is an override.
- Semitic roots are lexemes (`lexeme:√كتب`); Forms, binyanim and patterns are heads named as grammarians do, in the
  script (`lexeme:افتعل`); a Form's open vowels are a lexeme per combination. A verb is `[root, Form, vowels]`.
- A phrase is a tuple of free words with no head and no stored form; its parts' cells follow `phraseOfParts`. A word
  whose meaning is not its parts' is a lexeme of its own listing its `lexemes`; the bundle's `madeOf` (one level) lists
  them in the gloss dialog (`PartsList`). Synchronic formations only; REVIEW.
- Core derives composites once (`compileLanguage`); Python takes them from core-cli `composites`. Read `lang.lexemes`.
  Lints: `lexeme.derivable`, `lexeme.override`, `lexeme.head-takes`, `lexeme.underivable`; vectors packages/katantra/vectors/compose.json.

## Gates (ADR 0172–0173)
- A gate credits a target only where the answer writes it on its tested words (`testedTokens`, `gateWrites`); an
  accepted line leaving it out (pro-drop, a dropped copula) is `outcome.gate.unwritten`: right, neither passed nor
  missed. One pass counts for every open target its sentence tests (`gateAlsoOf`).
- Gate sentences (`gate: true`) ship in a unit's `gates`, never `sentences`, never shown outside a gate. They teach
  nothing (`gate.new-part`) and repeat nothing seen (`gate.seen`). The compiler analyses the pool (`gate.missing`,
  `gate.circular`; cycles read in course order, ADR 0181: a target no gate on or before a node opens is `ready` there);
  `nabu gates ../courses/<id>` measures what a pool must hold.
- An atom is an ending as it sounds (core `allomorphAtom`, `atomInventory`; `nabu atoms`). Every atom is written on two
  words of each track's lessons; where a track has only two words for it, lessons write one and gates ask the other.
  The compiler warns where one is short (`rule.unexercised`, `rule.single-host`; counts in docs/parity/record.json).
- One builder: `nabu gates build ../courses/<id> <specs> [--write] [--at node]` (nabu/gate_builder.py docstring has the
  spec format); `nabu gates unwrite`. Specs stay in the library. Marks and spacing between words are the profile's
  `writing` (`space`, `capitalise`, `joins`: `bound` for hbo's maqaf; REVIEW); an orthography with no `spell` takes a word only as the course writes it;
  a ruby layer with no `answer` is spelled in the orthography of its `lang`. A bound lexeme or rule whose every host is
  closed-class is those lexemes' own; so is an atom an entry's `quirks` names (hbo's יהוה and נתן; בן and שם share one; the owner's call, never to
  drop a count). An ending that writes nothing (core `silent`) on words never without it (`cells`) has no gate.
  A reading scheme's orthography nobody types (`latin`, no `answer`: fa's, mr's) names no atom. A profile's `shapes` makes a letter's two shapes (ך, כ) one in reading atoms (ADR 0172, amended).
- Gates for the rules of phrases (`phrase:amod|Gender`: agreement, government, order; #756) carry `llm:claude@<course>-gates-phrases-v1`, their
  specs in the library (`nabu/notes/<course>/gates/phrases.txt`). A lesson that writes such a pair of words takes the gate's test away.
- Core: `gateSentences`, `makeGate`, `readyOf`, `learnedOf`, `openGates`, `gateCards`, `standingOf` (projections). The
  fold keeps `supplied`, `gates`, `gateSentences`, `suspended`; events carry `exercise.gate` and `outcome.gate`, so the
  fold reads no bundle. Settings: `GATE` (learner/gate-settings.ts, never from pacing.ts), `PACE[band].gateRetry`.
  Simulated for every course whose bundle ships gates (test/gate.test.ts).
- A rule's atom has a memory (ADR 0172 step 5): core `replayAtoms(course, log)`, a projection beside the fold, never a field of
  the learner state (which is copied at every event). Two words never seen with it, on two dates, establish it.
- Rules of phrases (ADR 0172, amendment of 2026-12-30: `phrase:amod|Gender`, `phrase:nsubj|at`) are kept there too: a form's `phrases` in the
  bundle (nabu/compiler/phrases.py, core `phraseAtoms`), what a typed answer says of each in `outcome.phrases` (learner/phrases.ts). A new
  instance is a pair of words; a gender miss is the noun's (`lexeme:mano|Gender`) until its gender was shown. Heads: `nabu heads`; counts: `nabu atoms`.
  A gate tests one (kind `phrase`, `host` and `with`) in production alone (`directionsOf`), after every other target, mostly beside another's (`also`);
  read what it missed with `gateMiss`, `gateAlso` (learner/phrases.ts), never `gateMissOf` alone.
- UI: `GateView`, `GateFeedback` (never the answer; no report or claim beyond the gate's own). Names come from core
  `gateNames`, never an internal id. Colour `--nabu-color-gate-bg`.

## Composed sentences (ADR 0171, 0197)
- The engine writes a composed sentence whole or says why not (core-cli `sentence-swaps`, `sentence-variants`; Katantra's
  spec/sentences.md), given the course's sentences as the body whose ways of writing it follows. `nabu.compose` says which
  words are asked, which lexemes each tries and what is untaught. What a sentence looks like is mended in Katantra, with a vector.
- With `composed: true` the compiler ships sentences the rules make by swapping a subject (`nabu.compiler.composed`, as
  `nabu compose`), kept only where every orthography makes it, nothing untaught is needed, no authored sentence has its
  text, and its accept set takes it. Provenance `generated:compose@1`. Release builds keep grammatical swaps, and
  lexical ones only while the course's read sample holds (composed-review.yaml via `nabu review apply`/`sample`/`reject`: 20 read as still composed, no rejection standing; ADR 0184).
- Templates `transform` and `compose-gloss` (`composedFrom`; no clip; `composedExclusions`). They are part-typed
  (`PART_TYPED`): never a sentence's typing slot.
- A word the composer makes that the course never writes needs its bound lexemes' order in the rules (`on.outside`);
  never fix one in the composer. A pointed course's words are spelled with its points (`Compiled.pointed`); a word the
  course never writes needs every reading scheme all its words pin (hbo's tiberian), else no sentence: never guessed.
- A word that comes to open a sentence takes the capital the orthography gives there (katantra#27); its `uncapitalised` form is what an
  accept set's lines write (Ona je brat; je brat). Nothing else the engine cannot see is guessed (`refused`: `before`): a word put in place of one capitalized
  inside a sentence that the course never writes in lower case (sk Slovenka) is written as the course writes it inside
  one; a word before a changed one that the course writes several ways (sk v, vo) stays only as the course writes it
  before the new word's first letter, else no sentence. A noun or adjective said of a subject is stated `xcomp` of
  the copula (sk, es) and agrees in number; a swap remakes what agrees with what changed (`remake`, #318), but a noun of
  the semantic class `group` keeps its number (`on.notSemantic`, read off the word itself; the owner on #453: familia, rodina).
- `nabu compose` ends with the lines core refuses, so the composer passes over, and why (#560): a relation with no phrase
  role is the usual cause. A word with a `case` word of its own, or a clitic pronoun, is never
  found as a subject. `on.fits`: a value a word has
  of its own must be its host's (es al, del). A profile's `writing.never`: two words never written side by side (de el).
- `lexicalSwaps: {pos, each}`: Python picks candidates, core decides (`putsAt`). The composer drops a sentence
  that says what a gate says, and one that writes the word a gate asks (`spare_gates`). Valency is a lexeme's `frame` (ADR 0186, REVIEW): its grammatical slots (`required`, `has`,
  `lacks`) block a swap; `expects` against a noun's `semantic` classes (language.yaml `semanticClasses`) only marks it
  `absurd`, shipped with a note on the card (core `frameFindings`). Never list verbs until their frames are stated.
  A slot's theta role (agent, theme, ...) is worked out by language.yaml `roles` (ADR 0190, REVIEW; core `frameRoles`); a
  slot's own `role` is an override. A copula gives no role: its predicate slot (`of: nsubj`) is said of its subject, and
  language.yaml `predication` says which of two nouns is the subject (the more referential one); a token's `rel` wins.
- A noun nothing determines is swapped only within its class (`phrase` role's `bare`, #588, REVIEW): es abuela, mami and
  people's names (`name`), café and arroz (`mass`); bar foods, drinks, days (katantra#6); of no class, never. Mark a noun by how the course writes it bare.
- A grammatical swap puts a closed-class word for another (a pronoun); an open-class one is a lexical swap. A composed
  sentence's variants take every value its new subject leaves open (`phraseVariants` `open`: apc ana, either gender).
- A spelling alternative marked `beside` (profile `spell`; grc's grave, enclitic accents, οὐκ) is chosen by the words
  beside it, and no other is, wherever in the word it stands (#461: the course's free writings are copied): where the profile states `writing.beside` (grc, sk), a changed word and its neighbours are written by it,
  as the gate builder writes them (the engine, through core-cli's `write-*` and `nabu.writing`, #338), their readings in a scheme that spells taking the same
  variations, and an `optional` one's plain line accepted too; elsewhere only as the course writes them side by side,
  else the sentence is not composed (`refused`: `beside`). Never guess sandhi in code (#226).

- `builds: true` (ADR 0172 §4; chg, uz) ships words the course never writes, to be built from their parts
  (`nabu.compiler.builds`, a unit's `builds`): made by the rules alone, never a pair a gate asks, with endings the
  lessons write on another word of its kind, and only where the orthography shows the atom. None in a release build. It
  also ships words the lessons write beside what each would be with one atom come out otherwise (a unit's `contrasts`;
  the engine's `rivals`, never worked out in Python). The cards are `word-build` (core `wordsToBuild`) and `tell-apart`
  (`wordsToTell`: before the rule is first shown; credits no lexeme, only the atom's `told`; over it other words that
  take the atom and one that does not, `like`/`unlike`), one of each a session; a composed sentence that uses a rule on
  a new word (its `atoms`; `sentencesToUse`, once a word built has shown the rule), or a rule of a phrase on a new pair of words (in every
  course that composes), shares the built word's slot. `plan`
  asks them only where given `atoms` (`replayAtoms` of the course's log, where `remembersRules` says so; the web's `atomsFor`, the e2e solver, the
  simulator). Tune them only against the simulated learner who learns rules (`rules` in test/simulator.ts,
  test/rules-simulation.test.ts).

## Losses and labels (ADR 0148, 0153)
- A profile states what its orthography writes of the sound (`sound`, `stress`, `correspondences`; Katantra's spec/sound.md):
  `kind: fixed` (another spelling is an orthographic miss) or `free`; `rare` ways are read alike, never offered. No
  `sound`: the sound question is never asked. A scheme states the reading's side (`of`, `loses`, `ignores`;
  `sound: {from: reading}`). Every statement is REVIEW.
- Core runs them (`project`, `readingProjection`; core-cli `sound-*`, `reading-*`). `nabu projections ../courses/<id>`
  lists what the relation cannot account for (`projection.unaccounted`; tests/test_courses.py `EXPECTED_WARNINGS`).
- A grade carries `labels` (worst first: lexical, grammatical, regularised, rule, scope, order, phonemic, orthographic, slip)
  and `correspondences`, per alignment pair too. Slips are decided by lexeme and form, never by string.
- A word with one of its rules left out (`skipped` in the lexicon bundle, nabu/compiler/skipped.py; the engine's `rivals`) is an error of
  that rule (`rule`), never a slip, taught or not (ADR 0198). Never list such forms by hand: state the rule.
- Verdicts are views of labels: slip alone is `CORRECT_WITH_TYPO`; `PARTIAL` only homophone characters; `WRONG_WORD` a
  miss a slip, sound or marks explain (never the judge's); the rest `WRONG`.
- Feedback lists every label, worst first, with its words (`feedback.label.<label>`); "That's a different word." only
  where lexical and WRONG_WORD; lexical, grammatical and order wait while the judge may accept (`judgeMayAccept`).
  Never tell a learner "another word" and then "right".
- Credit follows the labels (learner/credit.ts): right sound, wrong letter misses `write-script` where the word has a
  spelling leftover; another form misses the form. The fold counts misses per correspondence (`state.letters`).
- A new correspondence needs vectors in packages/katantra/vectors/projection.json and conformance/grade.json, its courses' bundles rebuilt and their
  lessons looked at.

## Gloss labels (ADR 0164)
- UD is the one scheme inside. A bound lexeme's label comes from languages/gloss-labels.yaml (Leipzig, else UniMorph,
  else the UD value; REVIEW), a language's `glossLabels` or the entry's `label`: core `glossLabel`, shipped as `label`.
  A value no row labels stops the build. Each abbreviation needs an en message `gloss.abbr.<it>`.
- A token's `morphs` come from core-cli `token-morphs` (`segmentSpelling`); the line follows the primary script's direction.
- UniMorph tables are a check only: never committed, shipped or a source.

## Themes (ADR 0083)
- Colours come only from tokens (packages/ui/src/tokens.css): light on :root, dark in two matching blocks. A new colour
  gets both themes and, if it carries text, an AA pairing in packages/ui/test/tokens.test.ts. No colours in components.
- Pictures are drawn for a light page; dark sets them on `--nabu-color-picture`. Every story is in the dark visual pass.
