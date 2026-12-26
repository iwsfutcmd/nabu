# Handoff: provisional to zero, irregular to the minimum

Written 2026-12-04 to carry this work into a new chat. Read CLAUDE.md first (Rules notes, Merging lexemes notes).

## The goal (the owner's)

1. Reduce **provisional** forms to zero in every language.
2. Then reduce **irregular** forms as far as the language allows.

## Terms (the owner's, 2026-12-03; used in both explainers)

A token is checked by `nabu forms` (pipeline/src/nabu/forms.py `check_tokens`, `TokenCheck`: verdict
`given` / `form` / `unaccounted`, `status` given / listed / pinned, `steps` the rewrites run). The four kinds are:

| Term | What it is | In the data |
|---|---|---|
| **Simple** | one lexeme, its own form, no rule run | verdict `given`, one lexeme, no steps |
| **Regular** | the rules predict it from the merged lexemes | the rest of `given` (hbo's 199 single lexemes with a rule step count here) |
| **Irregular** | a stored form blocks what the rules would give (suppletion, blocking), kept for good | `status: listed` |
| **Provisional** | a stored form stands in until a rule is written (rule debt) | `status: pinned` |

`cd pipeline && uv run nabu forms ../courses/<id>` prints the report. `nabu forms prune ../lexicons/<lang>` removes
stored copies the rules already give: run it after every piece of work, never prune by hand.

## The documents

These are standalone HTML pages, published as private artifacts. To change one, edit the HTML in the repo and
republish it. The generator script was session scratch and is gone.

- docs/explainers/architecture.html: "How Nabu Works" (artifact https://claude.ai/artifact/VKH3sr5mdThwQdL7QVsoP5)
- docs/explainers/rules-and-stored-forms.html: "How each word is accounted for". It has the counts per language and
  §3, examples of each kind per language (artifact https://claude.ai/artifact/EenLUt7wy85obpZiep381W)
- docs/explainers/provisional/<lang>.html: the plan per language (below)

## Where each language stands (provisional)

| Lang | Provisional tokens | State | Plan page |
|---|---|---|---|
| uz | 0 | **Done**: hammasi is hamma + poss-3 by the rules (c90261c5, vector fixed in bdabb339) | none |
| bar | 0 | Done 2026-12-05 by Moser: hoasch by the rule (u01 rewritten, clips remade), törggelen listed (his headword) | https://claude.ai/artifact/2teQTTwSTCa1gvaREfbPWs |
| es | 0 | Done 2026-12-05: *tener que* and *palma real* are listed items whose form is their parts' (ADR 0145) | https://claude.ai/artifact/X8NpecLW8kcTAP4B4yY62a |
| grc | 0 | Done 2026-12-05: the aorist is Aspect=Perf + Tense=Past (UD PROIEL), `aor.stem` for its imperative and infinitive, participles decline (packages/katantra/languages/grc/notes/rules.md, "Provisional at zero") | https://claude.ai/artifact/Wz6iqUs3pqaxsDrmm3TnNc |
| apc | 0 | Done 2026-12-04: colours, 7abibi, the phrases, broken plurals as classes; 0 pinned in the lexicon (2026-12-05: nise by rule) | https://claude.ai/artifact/CT831rG3651Ty61QdrMjVo |
| hbo | 0, from 1,066 (2026-12-05); 0 pinned in the lexicon | Every noun and verb given or listed (packages/katantra/languages/hbo/notes/rules.md, "The last nouns", "The last verbs", "The free variants"); irregulars to a minimum done 2026-12-07: 269 to 57 listed ("Irregulars to a minimum") | https://claude.ai/artifact/9123wy37FEh5T8hsT95WYS |

All other course languages have none.

### grc's gap

Closed 2026-12-05 (packages/katantra/languages/grc/notes/rules.md, "Provisional at zero").

### apc's plan

- **Broken plurals (96):** radicals plus pattern classes from Kline. Nouns and adjectives are strings today, not
  RadicalForms like the verbs.
- **Phrases (59):** split into words + rules. Note that salem, salame, ma3rouf and 7abib would be **new** lexemes:
  they don't exist yet.
- **Colours (10):** a class `colour` for aCCaC / CaCCa / CuCuC.
- **7abibi (2):** 7abib + poss-1sg.

### hbo's eight pieces (cheapest first)

1. **Spellings and qere** to the Tiberian scheme's statement (about 100 tokens).
2. **Annotation fixes:** אַחַת is ehad + fem; לְמַעַן is le + maan (maan is a **new** lexeme); אֵין in a bound context.
3. **Pause and maqaf:** rewrites on the token's `context`. Pause and nesiga done (82 tokens labelled from the Codex;
   packages/katantra/languages/hbo/notes/rules.md, "Pause and nesiga"); the maqaf's stress loss not yet.
4. **Prepositions with suffixes:** done (packages/katantra/languages/hbo/notes/rules.md, "Prepositions with suffixes": plural-series, geminate-prep,
   the irregular stems listed).
5. **Vowel reduction:** the propretonic reduction reads the computed stress, and the plural takes -îm or -ôṯ by the
   noun's class (packages/katantra/languages/hbo/notes/rules.md, "Vowel reduction and the plural"). The pretonic lengthening is not written.
6. **Noun classes:** the construct, diphthong, doubling and qamets-kept nouns and the plural noun's suffixes done
   (packages/katantra/languages/hbo/notes/rules.md, "The construct and noun classes"); the segolates, short-tsere nouns and the irregular nouns
   (listed, JM § 98-99) done ("Segolates and irregular nouns"); the last nouns done ("The last nouns").
7. **Weak verbs:** from Van Pelt & Pratico's *Charts*. Object suffixes on verbs done (packages/katantra/languages/hbo/notes/rules.md, "Object
   suffixes on verbs"), jussives and cohortatives done ("Jussives and cohortatives"); short wayyiqtols, stated classes and pausal verbs done ("Short wayyiqtols, stated classes and pausal verbs"); the rest next.
8. **Prune** after each piece.

## Irregulars (listed), started 2026-12-06

Listed tokens (each orthography counted) before: apc 38, bar 400, chg 13, es 877, fa 327, grc 435, hbo 269, mnc 560,
mr 1,064, sk 1,185, uz 2; lzh, tok, yue none.

- **mnc** (plan page https://claude.ai/artifact/84639fd5-5db6-4207-b5e2-c37428d6e086; every word split:
  https://claude.ai/artifact/MnG2eXqJjyUoxu4drchfUN): 560 to 144 listed tokens, listed lines in the lexicon 76 to 14
  (2026-12-06, the owner's A, B, C and bi). A: the case words merge onto a pronoun, one form each (si, i, ce, suwe end in
  an unstable n, class `unstable-n`; n as m before b; bi's and be's stems min-, men- listed); B: the -su commands are class `imp-su`; C: a noun's final n drops before the plural (a
  rewrite); bi (there is) a lexeme of its own, `bi.ex` (packages/katantra/languages/mnc/notes/rules.md). Left: the pronoun stems min-, men- (126),
  jimbi, jembi, gajimbi, bahambi, bimbi's bisi- (the floor: suppletive stems). The generator in the library
  (nabu/notes/mnc/generator) writes all of it again (2026-12-08); cf06 gained bihe (bimbi taught in the closed phase).
- **es** (2026-12-08): 877 to 702 listed tokens: the short futures are two classes (fut-dr: tendr-, vendr-, pondr-,
  saldr-, valdr-; fut-syncope: podr-, querr-, sabr-, habr-), estar's present and subjunctive two (oy, end-stress).
  Left, the floor: ser, ir, haber's present, doña, the strong pasts, haré and diré, four participles, sé, veo, hay's
  tenses (packages/katantra/languages/es/notes/rules.md, "Irregulars to a minimum").
- **sk** (2026-12-08, the session alone: the owner left it to Claude): 1,185 to 1,023 listed tokens: the pronominal
  declensions are classes (ten; pronominal-soft: môj, tvoj, náš, váš; pronominal-hard: jeden, všetok) and so are the
  numerals 2 to 4 (dva; tri: tri, štyri), from Mistrík p. 58-63. Left, the floor: byť, ísť and its compounds, the
  personal pronouns (their case merged since 2026-12-08), kto and čo, tento, the verbs' present stems, the suppletive
  comparatives, človek, dieťa (packages/katantra/languages/sk/notes/rules.md, "Irregulars to a minimum").
- **hbo** (explainer https://claude.ai/artifact/a68cbab0-da36-45d7-b170-a62e6d9d9249): 269 to 177 listed tokens
  (2026-12-06): הָלַךְ states `i-yod`; the owner's A to D: the article listed in its tokens, אָב/אָח class `construct-i`,
  מָה chosen by the next word (`nextText`), לָ before a stressed syllable a rule; free variants 101 to 3
  (packages/katantra/languages/hbo/notes/rules.md, "Irregulars to a minimum").
  E (2026-12-07): הִנְנִי, in pause הִנֵּנִי, an allomorph by context; 166 listed. F: הָלַךְ's imperative, the
  lengthened imperative a lexeme (`impv.long`); 144 listed. G (2026-12-07): every regular one left: 63 listed. H: the energic nun a
  lexeme (`energic`), s.07.12 the Codex's הִנֶּנִּי בְנִי: 58 listed. The gentilic's plural -îm (-iyyîm free): 57, the rest real irregulars (packages/katantra/languages/hbo/notes/rules.md). Was: G to I (the round-two page,
  https://claude.ai/artifact/MZqw4Gv2AbWQQULbT3ooQC).

## The owner's answers (2026-12-04)

- hbo stress: computed, with an option to override by a cantillation mark, as Phonikud does. Done (packages/katantra/languages/hbo/notes/rules.md, Stress): the ole marks a stressed vowel, the mahapakh an unstressed suffix (both REVIEW).

- Order: the small languages first (apc colours and 7abibi, es tener que, grc aorist), then apc's broken plurals, then hbo.
- es *tener que*: first words + `rule:tener-que`; then, on reflection, a lexeme whose form is its parts (ADR 0145's listed item: `form: {parts, inflects}`). Done.
- grc: give the aorist the Aspect value UD's Ancient Greek treebanks use, and split `aor` from mood.
- apc: broken plurals as radicals + pattern classes (Kline); 7abibi as 7abib + poss-1sg (done).

## Open questions for the owner

Updated 2026-12-07. Answered since 2026-12-04 and done: hbo's irregular plurals stay listed (bāttîm, bānîm,
ʾănāšîm: suppletive), the small languages went first, apc's broken plurals are pattern classes and 7abibi is 7abib +
poss-1sg, grc's aorist is Aspect=Perf + Tense=Past, es *tener que* is a listed item whose form is its parts, bar's two
spellings by Moser.

- **es:** pronouns as one lexeme per form (now) or per person, as sk's are (offered, not answered).

## Tasks

- Provisional → 0: done in every language (the table above).
- Irregular → minimum (above, "Irregulars (listed)"): done in every language. mnc (144 listed tokens; 312 once bi, be became the irregular nominative of min-, men-, 2026-12-08: the pronoun stems min-, men-,
  and five verbs); hbo done (57 listed, all suppletive or old forms; packages/katantra/languages/hbo/notes/rules.md). es done (702 listed, packages/katantra/languages/es/notes/rules.md). sk done (1,023 listed, packages/katantra/languages/sk/notes/rules.md). mr done (1,013 listed, packages/katantra/languages/mr/notes/rules.md). grc done (374 listed, packages/katantra/languages/grc/notes/rules.md). bar done (377 listed, packages/katantra/languages/bar/notes/rules.md). fa done (131 listed, packages/katantra/languages/fa/notes/rules.md). Next, the others by size:
  apc 38, chg 13, uz 2 (listed tokens on 2026-12-06). Done 2026-12-08: chg 13 to 0 (män and sän's oblique stems as
  allomorphs), uz 2 and apc 38 left as they are (singil's singli-; stanna, 3mol, b3at, allah ybarek fiki: each one
  word's); after the pronoun case merge sk 969 (966 with kto and čo by class) and bar 376; es's yo and tú merge their case (mí, ti, conmigo, contigo: 728). Every figure and REVIEW item of these days:
  docs/review-2026-12-08-irregulars.md. mr's generator is up to date again (the library's README).

## Done earlier in this chat (on main)

- **es article regularised:** el's stem is l-; un and el take the class `article`; agua, alma, ave and hambre take
  `stressed-a`; fem's first allomorph is empty after an article before a stressed-a noun (el agua, un alma). The
  listed la, los and las are gone, and u26 and u27 tokens were changed masc → fem. packages/katantra/languages/es/notes/rules.md has the details.
  es now: simple 5,573, regular 6,567, irregular 875 (101 forms), provisional 36.
- **Terminology:** both explainers rewritten to simple/regular/irregular/provisional, with an examples table.

## Working rules agreed in this chat

- Push to main.
- On a rejected push: fetch and merge (never rebase, never force), push, then tell the owner. Stop and ask if the
  merge conflicts, if the incoming commits touch the same files, or if history looks rewritten.
- Read test output before pushing. A conformance vector once went red because of that.
- Every new or changed rule: vectors in packages/katantra/vectors/realise-<lang>.json (both harnesses: `pnpm conformance`),
  `pnpm bundles`, and the fixture courses green.
