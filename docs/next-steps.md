# Next steps

- Date: 2026-12-15, counted at commit `0fca2c58` (the branch that closed issues #4–#28)
- Status: the plan in force. The work itself is listed in [docs/workplan-2026-12-14.md](workplan-2026-12-14.md)
  (four groups, explained with examples in docs/explainers/loose-ends.html) and in the GitHub issues linked below.
- Replaces the plan of 2026-11-04 (Phases 11–16). Those phases are kept at the end, with what became of each,
  because ADRs 0067–0074 cite them.

## Where things stand

- **Courses.** Fifteen courses: fa, yue, uz, apc, lzh, es, hbo, tok, grc, chg, sk, bar, mnc, mr and jv. Their
  bundles hold 14,170 sentences, 1,984 gate sentences (chg 891, jv 1,093), 326 stories and 124 roleplay scenarios,
  in 470 unit files; chg and jv also ship 2,445 sentences the rules compose (chg 2,431, jv 14). Every course but
  bar, grc and tok has a closed-first track beside its main one. Modern Standard Arabic (`arb`) has a lexicon and
  rules but no course.
- **Review.** No sentence, story or scenario has been reviewed by a person. Every one is an LLM draft
  (`status: draft`). The only reviewed items are fa's and yue's generated number drills. Of 17,201 synthetic
  clips, 158 have been heard by a person (apc 89, fa 39, uz 29, sk 1).
- **The model.** Every course language merges lexemes (ADR 0158): a word is its base and the lexemes merged into
  it, and the only thing a learner learns is a lexeme (ADR 0159). Every token of every course is accounted for by
  the rules or by a stored form, and no course has a provisional form (a stored form waiting for a rule). The
  irregular forms left are counted per course in docs/explainers/rules-and-stored-forms.html.
- **chg's architecture.** chg runs the full model: named rules, the merge across words, sentences composed from
  taught parts (ADR 0171) and gate sentences that test what a learner can build (ADR 0173). jv has most of it.
  Bringing every course there is the owner's first goal (below).
- **Interface.** Only English ships (1,220 messages). Five LLM-drafted catalogs (ar, fa, uz, uz-Cyrl, zh-Hant-HK)
  each have 560 of them and wait for review.
- **Running it.** The demo on GitHub Pages is local-only. `deploy/compose.yaml` runs a full instance, and CI checks
  it end to end; no instance is deployed anywhere. The Android app is mothballed (2026-12-01).
- **Decisions.** 161 ADRs (0013–0177): 155 Accepted, 6 Proposed (0167, 0169, 0172, 0173, 0176, 0177), and
  0171's amendment of 2026-12-14 Proposed.

## What is done

### Phases 0–10 and the model (to 2026-12-14)

- Phases 0–10 of the gameplan, and most of Phases 11–13 (the table at the end).
- The lexical model (ADRs 0145–0153), merging lexemes in every course language (ADRs 0158–0159), lexical forms
  and rules for every language with the token check, clitic slots (0166), lexemes made of lexemes (0170).
- Tracks (0162), with closed-first tracks in twelve courses.
- The gate (0173): chg's and jv's gate pools, the core projections, the gate cards and their feedback.
- Composed sentences (0171) in chg and jv, with the `transform` and `compose-gloss` cards.
- Javanese (0174) with its four speech levels (0175) and the `level-change` card; where a word is said, in the
  gloss dialog (0177's first part, bundle format 20).

### The wave of 2026-12-15: issues #4–#28, all closed

Bugs (workplan group 1):

- [#4](https://github.com/iwsfutcmd/nabu/issues/4) A word the accept set makes optional and the learner left out
  gets no produce credit and no debit (`Grade.omitted`).
- [#5](https://github.com/iwsfutcmd/nabu/issues/5) A form the regular rule builds where the word has its own
  (es *decido* for *dicho*) is labelled `regularised`.
- [#6](https://github.com/iwsfutcmd/nabu/issues/6) A whole-parts answer credits each part by the tile picked.
- [#7](https://github.com/iwsfutcmd/nabu/issues/7) One picture, one meaning in a course: the `image.meanings`
  error, and four pictures redrawn or dropped.
- [#8](https://github.com/iwsfutcmd/nabu/issues/8) A sign-off hashes the sentence's tags too.
- [#9](https://github.com/iwsfutcmd/nabu/issues/9) yue 嘅 is one linker, glossed LK.
- [#10](https://github.com/iwsfutcmd/nabu/issues/10) One failed Web Push no longer stops the reminders after it.
- [#11](https://github.com/iwsfutcmd/nabu/issues/11) The account export includes `push_log`, and a test holds export
  and delete to every learner table.
- [#12](https://github.com/iwsfutcmd/nabu/issues/12) deploy/compose.yaml passes the API every setting it reads.
- [#13](https://github.com/iwsfutcmd/nabu/issues/13) core-cli's answers and sync's requests have deadlines.
- [#14](https://github.com/iwsfutcmd/nabu/issues/14) The schema and core accept the same `foldWidth` values.

Tech debt (workplan group 3):

- [#15](https://github.com/iwsfutcmd/nabu/issues/15) One meaning per picture across courses
  (`image.meanings-across`, a warning).
- [#16](https://github.com/iwsfutcmd/nabu/issues/16) Authentic passages carry their `source` and their own licence
  (LicenseRef-PublicDomain for public-domain texts; bundle format 21).
- [#17](https://github.com/iwsfutcmd/nabu/issues/17) Tokens no longer choose values a lexeme should bring
  (`token.chosen-value` covers every lexeme of a token).
- [#18](https://github.com/iwsfutcmd/nabu/issues/18) sk's, bar's and es's phrases are tuples of their words' lexemes.
- [#19](https://github.com/iwsfutcmd/nabu/issues/19) bar's and sk's polite "you" is the addressee's `address`.
- [#20](https://github.com/iwsfutcmd/nabu/issues/20) hbo's maqaf stress loss, pretonic lengthening and pausal
  wayyomer are rules.
- [#21](https://github.com/iwsfutcmd/nabu/issues/21) uz's Cyrillic is checked against uz-Cyrl's own `spell`;
  `enrich.transliteration-mismatch` is an error.
- [#22](https://github.com/iwsfutcmd/nabu/issues/22) Tests that passed when they shouldn't now fail.
- [#23](https://github.com/iwsfutcmd/nabu/issues/23) The licence check covers the speech image's Python packages
  and the shipped fonts; Piper moved to a `tts` group of its own.
- [#24](https://github.com/iwsfutcmd/nabu/issues/24) The API bounds request bodies, Caddy sends a CSP, expired
  sessions are swept.
- [#25](https://github.com/iwsfutcmd/nabu/issues/25) Fonts are built from a pinned manifest, never committed
  (ADR 0151).
- [#26](https://github.com/iwsfutcmd/nabu/issues/26) ADR status lines and index rows say what is built.
- [#27](https://github.com/iwsfutcmd/nabu/issues/27) CLAUDE.md no longer contradicts the code.
- [#28](https://github.com/iwsfutcmd/nabu/issues/28) "KC" wording, tileGroups advice and dead exports removed.
- [#29](https://github.com/iwsfutcmd/nabu/issues/29) This document and the two architecture explainers.

## Open streams

### 1. Every course at chg's architecture (the owner's first goal)

Milestone [Architecture parity with chg](https://github.com/iwsfutcmd/nabu/milestone/1), epic
[#30](https://github.com/iwsfutcmd/nabu/issues/30). "At chg's level" means five stages: **R** every rule named and
written on at least two lesson words; **P** the phrase merge stated, with vectors; **C** composed sentences;
**G** gate pools; **T** a closed-first track. R and P come first, C after P, G last.

Shared groundwork, taken first:

- [#31](https://github.com/iwsfutcmd/nabu/issues/31) `nabu parity`: a report of each course against chg's level,
  and a test that holds it.
- [#32](https://github.com/iwsfutcmd/nabu/issues/32) The gate simulation for every course with gate sentences.
- [#33](https://github.com/iwsfutcmd/nabu/issues/33) One gate-pool builder in the pipeline, for every course.
- [#34](https://github.com/iwsfutcmd/nabu/issues/34) The owner's decisions the target rests on (needs the owner).

Per course (the course's issue, then its stages):

| Course | Issue | T | R | P | C | G |
|---|---|---|---|---|---|---|
| apc | [#35](https://github.com/iwsfutcmd/nabu/issues/35) | has one | [#36](https://github.com/iwsfutcmd/nabu/issues/36) | [#37](https://github.com/iwsfutcmd/nabu/issues/37) | [#38](https://github.com/iwsfutcmd/nabu/issues/38) | [#39](https://github.com/iwsfutcmd/nabu/issues/39) |
| bar | [#40](https://github.com/iwsfutcmd/nabu/issues/40) | [#41](https://github.com/iwsfutcmd/nabu/issues/41) | [#42](https://github.com/iwsfutcmd/nabu/issues/42) | [#43](https://github.com/iwsfutcmd/nabu/issues/43) | [#44](https://github.com/iwsfutcmd/nabu/issues/44) | [#45](https://github.com/iwsfutcmd/nabu/issues/45) |
| es | [#46](https://github.com/iwsfutcmd/nabu/issues/46) | has one | [#47](https://github.com/iwsfutcmd/nabu/issues/47) | [#48](https://github.com/iwsfutcmd/nabu/issues/48) | [#49](https://github.com/iwsfutcmd/nabu/issues/49) | [#50](https://github.com/iwsfutcmd/nabu/issues/50) |
| fa | [#51](https://github.com/iwsfutcmd/nabu/issues/51) | has one | [#52](https://github.com/iwsfutcmd/nabu/issues/52) | [#53](https://github.com/iwsfutcmd/nabu/issues/53) | [#54](https://github.com/iwsfutcmd/nabu/issues/54) | [#55](https://github.com/iwsfutcmd/nabu/issues/55) |
| grc | [#56](https://github.com/iwsfutcmd/nabu/issues/56) | [#57](https://github.com/iwsfutcmd/nabu/issues/57) | [#58](https://github.com/iwsfutcmd/nabu/issues/58) | [#59](https://github.com/iwsfutcmd/nabu/issues/59) | [#60](https://github.com/iwsfutcmd/nabu/issues/60) | [#61](https://github.com/iwsfutcmd/nabu/issues/61) |
| hbo | [#62](https://github.com/iwsfutcmd/nabu/issues/62) | has one | [#63](https://github.com/iwsfutcmd/nabu/issues/63) | [#64](https://github.com/iwsfutcmd/nabu/issues/64) | [#65](https://github.com/iwsfutcmd/nabu/issues/65) | [#66](https://github.com/iwsfutcmd/nabu/issues/66) |
| jv | [#67](https://github.com/iwsfutcmd/nabu/issues/67) | has one | done | vectors and checks: [#68](https://github.com/iwsfutcmd/nabu/issues/68) | [#69](https://github.com/iwsfutcmd/nabu/issues/69) (14 now; waits on the krama inggil words) | has a pool |
| lzh | [#70](https://github.com/iwsfutcmd/nabu/issues/70) | has one | no rules | nothing marked | [#71](https://github.com/iwsfutcmd/nabu/issues/71) | [#72](https://github.com/iwsfutcmd/nabu/issues/72) |
| mnc | [#73](https://github.com/iwsfutcmd/nabu/issues/73) | has one | [#74](https://github.com/iwsfutcmd/nabu/issues/74) | [#75](https://github.com/iwsfutcmd/nabu/issues/75) | [#76](https://github.com/iwsfutcmd/nabu/issues/76) | [#77](https://github.com/iwsfutcmd/nabu/issues/77) |
| mr | [#78](https://github.com/iwsfutcmd/nabu/issues/78) | has one | [#79](https://github.com/iwsfutcmd/nabu/issues/79) | [#80](https://github.com/iwsfutcmd/nabu/issues/80) | [#81](https://github.com/iwsfutcmd/nabu/issues/81) | [#82](https://github.com/iwsfutcmd/nabu/issues/82) |
| sk | [#83](https://github.com/iwsfutcmd/nabu/issues/83) | has one | [#84](https://github.com/iwsfutcmd/nabu/issues/84) | [#85](https://github.com/iwsfutcmd/nabu/issues/85) | [#86](https://github.com/iwsfutcmd/nabu/issues/86) | [#87](https://github.com/iwsfutcmd/nabu/issues/87) |
| tok | [#88](https://github.com/iwsfutcmd/nabu/issues/88) | none by design | no rules | nothing marked | [#89](https://github.com/iwsfutcmd/nabu/issues/89) | [#90](https://github.com/iwsfutcmd/nabu/issues/90) |
| uz | [#91](https://github.com/iwsfutcmd/nabu/issues/91) | has one | [#92](https://github.com/iwsfutcmd/nabu/issues/92) | [#93](https://github.com/iwsfutcmd/nabu/issues/93) | [#94](https://github.com/iwsfutcmd/nabu/issues/94) | [#95](https://github.com/iwsfutcmd/nabu/issues/95) |
| yue | [#96](https://github.com/iwsfutcmd/nabu/issues/96) | has one | no rewrites | [#97](https://github.com/iwsfutcmd/nabu/issues/97) | [#98](https://github.com/iwsfutcmd/nabu/issues/98) | [#99](https://github.com/iwsfutcmd/nabu/issues/99) |

Four issues in the milestone are closed (#9, #17, #18, #20: this wave). Several workplan items are the same work
as a parity stage: 2.5 and 2.6 are uz's #92 and #95, 2.7 is the R stages (and #34's first question), 2.13's
closed-first tracks are #41 and #57, 2.3's jv gate simulation is #32, and 4.3 is #34's fourth question.

### 2. Coverage: what the best course has and the others lack (workplan group 2, not yet filed)

- 2.1 Stories that ask a typed or arranged line in every course; test_stories.py over all fifteen.
- 2.2 A visual-matrix cell for every course orthography (four today: fa, yue, uz-Latn, apc-Arab).
- 2.3 Tests that skip courses: grc in lesson.spec.ts; es, sk, mr and jv in listening.spec.ts; jv's phrase merge
  vectors; gallery skips that should fail.
- 2.4 The 660 messages each draft catalog lacks, drafted and stamped.
- 2.8 apc's and hbo's pronoun suffixes bringing `Person[psor]` and `Person[obj]`, as fa's do.
- 2.9 A grc mark builder, then strict accents.
- 2.10 `consistentReadings` for yue, sk and bar; mr-Deva's `speech` statement; a jv keyboard layout.
- 2.11 `segmentSpelling` parting a vowel sign from its consonant (mr, jv gloss pieces).
- 2.12 Alphabet tracks for fa, hbo, apc-Arab and uz-Cyrl.
- 2.13 Roleplay scenarios for jv and mnc.
- 2.14 ADR 0167 in es, uz and hbo, with `form.neighbour` (needs the owner: accept the ADR and its three rulings).
- 2.15 hbo's and grc's Piper voices pinned; word timings and the clips still missing (es, sk and bar have no
  timings; uz's closed-first track has no clips).

### 3. Features (workplan group 4, not yet filed)

- 4.1 The lints `rule.unexercised`, `rule.single-host` and `rule.repeated-alternation` (ADR 0172).
- 4.2 Gate loose ends: the name lint, a report or claim on a gate, learned/ready/learning shown in the app,
  `gate.missing` an error in chg and jv.
- 4.3 The gate pool runs out before every target is learned: simulate spares and one-pass-for-all (#34).
- 4.4 Run the convert nodes (uz Latin→Cyrillic, apc Arabic→Arabizi); show `missedLetters`.
- 4.5 Feedback for a broken `on`, a place card from the paradigm, a card for how two words join (ADR 0159).
- 4.6 ADR 0147's accept-set lint and story `asks: use`.
- 4.7 The learner-facing lexicon notes (about 2,800 lines), once the owner says where they are shown.
- 4.8 jv: whole reduplication, the noun plural, ka- and -in- with a suffix, -an as a rule.
- 4.9 ADR 0144, read first then write, chg first.
- 4.10 `nabu unimorph`, the opt-in cross-check (ADR 0164 §6).
- 4.11 ADR 0150's pattern slots (fonts are built now, #25), after the owner's two parked choices.
- 4.12 Email verification (ADR 0038).
- 4.13 Captions, a dyslexia-friendly font, storage estimates, prefetching the next unit, CLDR person-name order.

### Also open, outside the workplan

- One fault the workplan missed: a release build drops fa's and yue's number drills. Their unit has only a practice
  node, and `release.py` keeps a practice node only beside a lesson.
- README.md's status section still describes nine courses.

## What needs people

These cannot be done in code.

| What | Who | Why it matters |
|---|---|---|
| The five decisions in [#34](https://github.com/iwsfutcmd/nabu/issues/34): class-conditioned atoms, ADR 0173, 0171's amendment, how the gate pool finishes, composed sentences in releases | the owner | The parity work builds on them across thirteen courses |
| The other workplan calls: ADR 0167 and its three rulings (2.14), where lexicon notes are shown (4.7), ADR 0150's two choices (4.11) | the owner | Each blocks one item |
| The Proposed ADRs: 0167, 0169 (and its question 3), 0172, 0173, 0176, 0177, and 0171's amendment | the owner | 0172 and 0173 are built and shipping in chg and jv |
| The owner-gated items in the workplan: subject drop by rule beyond chg, jv's composed sentences (the krama inggil words), jv's [ɔ], Tradisional aksara, a redesign of the gloss dialog, device tone scoring | the owner | Each waits on a ruling |
| The REVIEW markers: 3,014 in the YAML (lexicons 2,499: sk 491, grc 461, chg 345, mr 297), most of them allomorph conditions, plus every profile's sound statement | the owner, or a linguist per language | Linguistic policy is the owner's to set |
| Native review of the courses, starting with `courses/REVIEW.md`; marks go through the sentence list (ADR 0051) and sign-off (ADR 0072) | native speakers and scholars | Nothing is reviewed, so a release build keeps nothing |
| Listening in the audio check: held clips (sk 361, apc 342, mr 258, uz 175, es 109, fa 102, yue 95), every clip of jv, bar, hbo and tok, which no recognizer checks | listeners per language | 158 of 17,201 clips have been heard |
| Review of the five UI catalogs, once complete | native speakers | Only English ships |
| Recordings of native Cantonese speakers saying each tone (`evals/tones/README.md`) | Cantonese speakers | Tone scoring stays off without them |
| A model for the judge, then `pnpm --filter @nabu/api evals -- --run` | the owner | No judge gate has ever opened |
| Push credentials, test phones and a Mac with Xcode | the owner | Phone reminders have never been delivered; iOS has never been built |
| Renovate installed, the report intake configured, a decision on hosted TTS | the owner | Each is a switch the code already has |
| A real exported log opened in the app | anyone with an old install | `upgrade` (schema 1 → 2) has only met simulated logs; real logs are also the only way to tune the planner |

## Phases 11–16, as planned on 2026-11-04

| Phase | What it asked for | What became of it |
|---|---|---|
| 11 Correct grading, and an instance anyone can run | Meaningful endings (erratum 46); compose deployment; migrations and backups; export, delete, age gate; rate limits; the API on Postgres in CI; a licence check; Renovate | Built (ADRs 0066–0069). This wave added the body limit, the CSP and the session sweep (#24), every API setting in compose (#12), the export of `push_log` (#11), and the speech image and fonts in the licence check (#23). Renovate waits for the app to be installed |
| 12 The interface in the learners' own languages | Catalogs for ar, fa, zh-Hant-HK, uz, uz-Cyrl; a catalog check; native digits, calendars, week starts, name order; native app strings; the visual matrix per locale | The catalog check is built (ADR 0070); the five catalogs are drafts at 560 of 1,220 messages and none ships. Locale calendars, name order and native app strings are not verified as built; the visual matrix runs no locale but `en` and the pseudo-locales |
| 13 Reviewers, and courses that grow | A review workspace; sign-off; release builds; 8–10 unit courses; one stretch course | Built (ADRs 0072–0074). Courses grew to fifteen, ten to thirty units each, with tracks. No unit is reviewed |
| 14 Learning quality and accessibility | Per-learner FSRS parameters; experiments; opt-in observability; a dyslexia font, captions, a screen-reader pass; storage estimates and prefetch | Not started, but for pacing and known words (ADRs 0100–0105). Needs real learner data; the accessibility and offline items are workplan 4.13 |
| 15 Deeper speech and input | On-screen keyboards; per-sound feedback; an on-device recognizer; more tone systems; yue stroke order | Not started; waits on native tone recordings |
| 16 Social | Follows, friend quests, shared streaks | Not started |
