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
| bar | 5 | Waiting on the owner: hoaßt/hoasch, törggelen/törggeln (check Moser) | https://claude.ai/artifact/2teQTTwSTCa1gvaREfbPWs |
| es | 2 | *tener que* done (2026-12-04) as a listed item whose form is its parts' (ADR 0145); left: *palmas reales* (both words agree) | https://claude.ai/artifact/X8NpecLW8kcTAP4B4yY62a |
| grc | 17 + 12 patch stems | Waiting on a modelling decision (below) | https://claude.ai/artifact/Wz6iqUs3pqaxsDrmm3TnNc |
| apc | 0 | Done 2026-12-04: colours, 7abibi, the phrases, broken plurals as classes | https://claude.ai/artifact/CT831rG3651Ty61QdrMjVo |
| hbo | 32 pinned, from 1,066: all verbs | Every noun given or listed (docs/rules/hbo.md, "The last nouns"); verbs' object suffixes, jussives and cohortatives by rule ("Object suffixes on verbs", "Jussives and cohortatives"); the verbs left (docs/rules/hbo.md, "Provisional to zero"); the rest planned | https://claude.ai/artifact/9123wy37FEh5T8hsT95WYS |

All other course languages have none.

### grc's gap

The aorist has no Aspect value (lexicons/grc/language.yaml, about line 50). So the stored aorist stems, keyed
`{Tense: Past}`, also catch the imperfect. As a patch, 12 stored imperfect stems exist. An experiment that removed
them made θέω's imperfect ἔθευον unaccounted, and it was reverted.

The `aor` lexeme also brings Mood=Ind, so there is no aorist imperative or infinitive cell (πρόσελθε, περιμεῖναι).
`ptcp` has the allomorph `none`.

The plan:
1. Give the aorist an aspect value. Check what the UD Ancient Greek treebanks use first.
2. Split `aor` from mood.
3. Decline the participles.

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
   docs/rules/hbo.md, "Pause and nesiga"); the maqaf's stress loss not yet.
4. **Prepositions with suffixes:** done (docs/rules/hbo.md, "Prepositions with suffixes": plural-series, geminate-prep,
   the irregular stems listed).
5. **Vowel reduction:** the propretonic reduction reads the computed stress, and the plural takes -îm or -ôṯ by the
   noun's class (docs/rules/hbo.md, "Vowel reduction and the plural"). The pretonic lengthening is not written.
6. **Noun classes:** the construct, diphthong, doubling and qamets-kept nouns and the plural noun's suffixes done
   (docs/rules/hbo.md, "The construct and noun classes"); the segolates, short-tsere nouns and the irregular nouns
   (listed, JM § 98-99) done ("Segolates and irregular nouns"); the last nouns done ("The last nouns").
7. **Weak verbs:** from Van Pelt & Pratico's *Charts*. Object suffixes on verbs done (docs/rules/hbo.md, "Object
   suffixes on verbs"), jussives and cohortatives done ("Jussives and cohortatives"); short wayyiqtols, stated classes and pausal verbs done ("Short wayyiqtols, stated classes and pausal verbs"); the rest next.
8. **Prune** after each piece.

## The owner's answers (2026-12-04)

- hbo stress: computed, with an option to override by a cantillation mark, as Phonikud does. Done (docs/rules/hbo.md, Stress): the ole marks a stressed vowel, the mahapakh an unstressed suffix (both REVIEW).

- Order: the small languages first (apc colours and 7abibi, es tener que, grc aorist), then apc's broken plurals, then hbo.
- es *tener que*: first words + `rule:tener-que`; then, on reflection, a lexeme whose form is its parts (ADR 0145's listed item: `form: {parts, inflects}`). Done.
- grc: give the aorist the Aspect value UD's Ancient Greek treebanks use, and split `aor` from mood.
- apc: broken plurals as radicals + pattern classes (Kline); 7abibi as 7abib + poss-1sg (done).

## Open questions for the owner (unanswered as of this handoff)

- **hbo:**
  - Is it fine for plurals like bāttîm, bānîm and ʾănāšîm to stay irregular?
  - Should hbo go first, or the small languages?
- **apc:**
  - Broken plurals as pattern classes, or left irregular?
  - 7abibi as 7abib + poss-1sg?
- **grc:** an aspect value for the aorist (after checking UD AG)?
- **es:**
  - *tener que* as words + a rule, or a phrase?
  - es pronouns: one lexeme per form (now) or per person like sk (mine offered, not answered).
- **bar:** the two spellings.

## Tasks

- Provisional → 0, small items: uz is done, apc's colours and 7abibi are done; bar waits on an answer; grc is answered.
- Phrases: es tener-que done; palma-real left; apc's 3a-albak, shu-bak, 3mol-ma3rouf and salemtak done (2026-12-04);
  allah-ybarek a fixed lexeme (its feminine listed), kell-sene its words + rule:kell-sene (the owner, 2026-12-04).
- apc broken plurals (done 2026-12-04).
- hbo.
- Then irregular → minimum, per language.

## Done earlier in this chat (on main)

- **es article regularised:** el's stem is l-; un and el take the class `article`; agua, alma, ave and hambre take
  `stressed-a`; fem's first allomorph is empty after an article before a stressed-a noun (el agua, un alma). The
  listed la, los and las are gone, and u26 and u27 tokens were changed masc → fem. docs/rules/es.md has the details.
  es now: simple 5,573, regular 6,567, irregular 875 (101 forms), provisional 36.
- **Terminology:** both explainers rewritten to simple/regular/irregular/provisional, with an examples table.

## Working rules agreed in this chat

- Push to main.
- On a rejected push: fetch and merge (never rebase, never force), push, then tell the owner. Stop and ask if the
  merge conflicts, if the incoming commits touch the same files, or if history looks rewritten.
- Read test output before pushing. A conformance vector once went red because of that.
- Every new or changed rule: vectors in conformance/realise-<lang>.json (both harnesses: `pnpm conformance`),
  `pnpm bundles`, and the fixture courses green.
