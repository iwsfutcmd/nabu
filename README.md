# Nabu

An open-source, script-first, Duolingo-style language-learning app. Writing systems are data:
the courses (RTL, ZWNJ, ruby, vertical text, vowel points, private-use logographs,
modifier-letter apostrophes, unstandardized spelling) shape the architecture before any Latin-only
shortcut can.

- Try it: [iwsfutcmd.github.io/nabu](https://iwsfutcmd.github.io/nabu/) (the app, every course, Storybook and the
  audio check; the page is written from the bundles at each deploy, `apps/web/landing.ts`)
- Android: mothballed for now (2026-12-01): CI no longer builds it and the preview APK is no longer updated
  ([apps/mobile/README.md](apps/mobile/README.md#preview-apk))
- Architecture and roadmap: [docs/gameplan.md](docs/gameplan.md)
- Decisions: [docs/adr/](docs/adr/) (0001–0012 are gameplan §1; 0013 onward came out of building the phases and the courses)
- Working agreement for contributors and agents: [CLAUDE.md](CLAUDE.md)
- Terms (lexeme, ADR, facet, accept set, fold …): [docs/glossary.md](docs/glossary.md)

## Status: Phase 10 (offline and mobile) on top of Phases 0–9

The gameplan's ten phases are built. Fifteen courses run on them, in 21 orthographies: Persian, Cantonese
(characters and Jyutping), Uzbek (Latin and Cyrillic), Lebanese Arabic (Arabic script and Arabizi), Classical
Chinese, Cuban Spanish, Biblical Hebrew, Toki Pona (Latin letters and sitelen pona), Attic Greek, Chaghatay, Slovak,
South Tyrolean, Manchu (Manchu script and Möllendorff's transliteration), Marathi and Javanese (aksara Jawa and
Latin), from ten to thirty units each; twelve of them also have a closed-first track (ADR 0162).
What comes next, and what needs people rather than code, is in [docs/next-steps.md](docs/next-steps.md).

| Path | What |
|---|---|
| `schemas/` | JSON Schema 2020-12: TaggedText, Token, RubySegment, OrthographyProfile, ReadingScheme, MessageCatalog, CourseSource, Lexicon, Language, GlossLabels, BundleManifest, AudioIndex, LearnerEvent (and its schema 1, read only by `upgrade`), Aliases, corrections, reports and sign-offs, AI outputs (judge, explanations, roleplay, reports, evaluations) |
| `packages/schema` | TS types generated from `schemas/` (branded, deeply readonly) |
| `pipeline/` | uv project: Pydantic v2 models generated from `schemas/`; the course compiler (`nabu build`, 106 lints with fixtures, stories, roleplay scenarios, gate and composed sentences, deterministic content-addressed bundles); review tools over the lexicon and its rules (`nabu forms`, `projections`, `gates`, `compose`, `variants`), analyzer adapters (PyCantonese, hazm), CLDR RBNF number drills (PyICU), a LibreLingo importer; DuckDB calibration of the performance model (`nabu calibration`, `notebooks/calibration.py`); audio (`nabu audio`: synthesis from pinned readings by eSpeak NG, Piper, MMS-TTS and OmniVoice, Navoiy and VoxCPM2 in runtimes of their own, or hosted ElevenLabs / Cartesia voices with keys from the environment; GPU runs on Kaggle or Modal; forced alignment, Whisper round-trip QA, human-recording ingestion); `nabu reports promote` (approved answers into accept sets, with the pull request's description), `nabu corrections apply` (learners' corrections to sentences and story lines into the unit files, value by value, with what needs a person listed by file:line) and `nabu author draft` (LLM-drafted sentences, linted, for review); `nabu refs` (the reference library: a private Drive folder through its relay, ADR 0079); `nabu speech serve` (tiers 1–2: unprompted faster-whisper and wav2vec2 phones, audio never kept) |
| `packages/i18n` | Generated CLDR 49 tables (script metadata, likely subtags, parent locales, exemplars) and Unicode 16 security data (confusables, identifier status), locale negotiation, MF2 catalogs (`en`; drafts in ar, fa, uz, uz-Cyrl and zh-Hant-HK await review) and pseudo-locales (`en-XA`, `ar-XB`), font stacks |
| `packages/ui` | `<T>` (the only way language data reaches the DOM; tappable words for glossing), the lesson player (templates, word bank, IME-safe input, feedback, ruby and harakat toggles), the story reader (dialogue, tap-for-gloss, questions, vertical reading), Explain My Answer and the roleplay chat (every segment in its own language and direction), scored speaking and tone choice, Storybook, visual matrix |
| `packages/lint` | Custom ESLint rules (§11.9) and strict logical-properties stylelint config, with fixtures |
| `packages/core` | Pure core: TaggedText checks, letters and case folding, the normalization engine, profile compiler, accept-set notation → lattice, closest-path matcher, typo models, grading, the runtime glossary (longest match, exact and folded passes); the lexicon engine (Katantra's; core-cli serves it to the compiler); lessons (templates, the candidates a session chooses among, player state machine); the learner model (event projection: FSRS-6 facets, Elo performance model, XP, mistakes, path) and the seeded session planner, which makes every session; gate sentences; stories (scripts and the reader state machine); game rules (streaks with freezes and date-line bridging, quests, achievements, gates, league XP) and UTS #39 username checks; AI rules (the judge's gates and retroactive revisions, explanations as language-tagged segments, roleplay turn checks); speech (YIN pitch tracking, Cantonese tone scoring with self-calibration, off on devices since ADR 0093, speech grading as feedback, the tone evaluation); offline courses (what a device must keep, download plans, a course restricted to the media it has) |
| `packages/katantra` | [Katantra](https://github.com/iwsfutcmd/katantra), a Git submodule (ADR 0195): each language's words, rules and orthographies, and the grammar engine that runs them: lexemes merged into words and phrases, realisation, spelling, sound |
| `packages/core-cli` | JSON-lines CLI over core (the Python pipeline's only way in), profile loader, conformance and property tests, throttled grading benchmark |
| `apps/web` | Vite + React client: course list, the streak and quests panel, the course path (lessons and stories unlock in order), placement, review and mistakes sessions, listening exercises with karaoke, XP; every learner event kept in an on-device IndexedDB log, with optional account sync, a profile, the weekly league and practice reminders (service worker); a sentence list where any sentence or story line can be marked wrong with a correction (also from a lesson's feedback and a story line; downloadable for `nabu corrections apply`); reporting a wrong answer (lessons and stories), and with a model on the server a second check by the judge, Explain My Answer and roleplay conversations; scored speaking (words and phones on the server; tone scoring on the device is off, ADR 0093) with voice privacy settings; offline use: a TypeScript service worker (the app shell, course files, audio ranges, push, Background Sync of the outbox) and per-unit downloads of audio and pictures; reads the bundles `pnpm bundles` builds (`public/bundles`, git-ignored); Playwright e2e |
| `apps/mobile` | Capacitor 8 shell for Android and iOS around the web build, every course inside; native practice reminders; mothballed since 2026-12-01: CI no longer builds it, and the Android workflow runs only by hand (`apps/mobile/README.md`) |
| `apps/api` | Hono server: optional accounts, the learner event log (Postgres via Drizzle, or PGlite with no setup), idempotent uploads, sync by cursor, server projections by the same core replay; profiles (UTS #39 usernames), opt-in leagues with an idempotent weekly rollover, opt-in Web Push reminders (RFC 8291/8292 on node:crypto); the LLM gateway (Ollama, OpenAI-compatible or Anthropic, from the environment; schema-validated, cached, budgeted, with provenance), the judge behind per-language gates, Explain My Answer, roleplay, the review queue; speech scoring through the speech service; the game state projected from the log with each event's receipt time (`/v1/game`), which devices check against their own; reminders to the Android and iOS apps through FCM and APNs |
| `apps/references` | The reference library relay (ADR 0079): a Cloudflare Worker that reaches one private Google Drive folder of grammars, dictionaries and notes for course authors, through `nabu refs`; never part of the app (`apps/references/README.md`) |
| `profiles/` | Orthography profiles, each the half that is Nabu's (policies, typo model, fonts, speech); what is true of the orthography is Katantra's, `packages/katantra/languages/<lang>/orthographies/` (ADR 0193): fa-Arab, fa-Latn (transcription), yue-Hant-HK, yue-Latn (Jyutping), lzh-Hant, zh-Latn (Pinyin), ltc-Latn (Baxter), uz-Latn, uz-Cyrl, ar-Arab, arb-Arab, apc-Arab, apc-Latn (Arabizi), es-Latn, hbo-Hebr (Tiberian), tok-Latn, tok-Qaap (sitelen pona), grc-Grek (polytonic), grc-Latn (romanized), chg-Arab, chg-Latn (Schluessel), sk-Latn, bar-Latn (Moser), mnc-Mong, mnc-Latn (Möllendorff), mr-Deva, mr-Latn (transcription), jv-Java (Simplified), jv-Latn (PUJL), en-Latn, tg-Cyrl, tr-Latn |
| `courses/` | The courses, with their audio (`audio/`, clips and index): `fa` (ZWNJ plurals, ezafe, می&zwnj; present, subjunctive, past), `yue` (characters with Jyutping ruby, or Jyutping with the characters as ruby, ADR 0126; particles, classifiers, aspect), `uz` (Latin + Cyrillic, suffix morphology), `apc` (Arabic script or Arabizi, the b- present; thirty units to B1, checked against a reference grammar, ADR 0080), `lzh` (Classical Chinese, read and written only, with Pinyin, Jyutping and Middle Chinese readings, ADR 0071), `es` (Cuban Spanish for heritage speakers, thirty units A1–B2, ADR 0076), `hbo` (Biblical Hebrew, Tiberian-pointed, voiced from pinned Tiberian readings, ADR 0082), `tok` (Toki Pona in Latin letters and sitelen pona, ADR 0086), `grc` (Attic Greek with an alphabet track, ADR 0087–0088), `chg` (Chaghatay in Nastaliq with Schluessel's reading, read and written only, sentences composed by the rules, ADR 0128–0129), `sk` (Slovak, marks as spelling, twenty units to early B1, ADR 0155), `bar` (the South Tyrolean dialect, spelled after Moser, ADR 0156), `mnc` (written Manchu of the Qing, set vertically, with Möllendorff's transliteration, read and written only, ADR 0168), `mr` (Marathi in Devanagari with a transcription ruby, ADR 0169), `jv` (Javanese in aksara Jawa and Latin, in all four speech levels, ADR 0174–0175); twelve with a closed-first track (ADR 0162); stories in each, roleplay scenarios in all but mnc and jv. LLM-drafted, awaiting review (`courses/REVIEW.md`) |
| `prompts/`, `evals/` | Prompt templates (referenced by hash); the judge's golden sets (191 items for fa, yue, uz and apc: adversarial near misses and paraphrases per orthography) and gates (`pnpm --filter @nabu/api evals`); tone sets (`pnpm --filter @nabu/core tone-eval`; the committed one is synthetic) |
| `conformance/` | About 5,000 shared test vectors in 54 files (graphemes, UnicodeSets, direction, case folding, normalization, segmentation, accept sets, grading, TaggedText, glossing, sound and reading projections, and each language's realisation and spelling), run in TS and Python (`conformance/README.md`) |

## Getting started

Requirements: Node ≥ 22.18 (with corepack), [uv](https://docs.astral.sh/uv/), and Docker for the
pixel half of the visual tests.

```sh
corepack enable
pnpm install
(cd pipeline && uv sync)        # add --all-groups for PyICU (needs libicu-dev, pkg-config)
# or, in a fresh Debian/Ubuntu container, all of the above at once:
bash scripts/setup-cloud.sh    # --no-torch skips CPU PyTorch
pnpm lint && pnpm typecheck && pnpm test
pnpm courses                   # compile every course
pnpm dev                       # the web app and the API (PGlite: no database server needed)
pnpm test:e2e                  # lessons by keyboard and by touch, IME, axe, progress, placement, sync
pnpm --filter @nabu/core simulate --out /tmp/sim.jsonl && (cd pipeline && uv run nabu calibration /tmp/sim.jsonl)
pnpm storybook                 # http://localhost:6006
pnpm test:visual:docker        # the visual matrix, in the same container CI uses
```

## Licence

Code: [MIT](LICENSE-MIT) OR [Apache-2.0](LICENSE-APACHE), at your option. Course content
defaults to CC BY-SA 4.0. The languages' words, rules and orthographies are
[Katantra](https://github.com/iwsfutcmd/katantra)'s, CC BY 4.0: whoever ships Nabu's bundles credits it. Bundled fonts are OFL-1.1, and CLDR data is Unicode-3.0.
