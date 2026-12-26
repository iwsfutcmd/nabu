# 0164. UD inside, one table of gloss labels, UniMorph's tables as a check

- Status: Accepted (2026-12-01, the owner: "OK that seems reasonable"). The line replaces the gloss dialog's parts
  list rather than sitting beside it (ADR 0157's note: the dialog is too busy).
- Built since: the table (lexicons/gloss-labels.yaml, schemas/gloss-labels.schema.json), a language's `glossLabels`
  and a lexeme's `label`, core `glossLabel`, the bundle lexeme's `label` (format 12), a `gloss.abbr.*` message per
  abbreviation, and the Leipzig line in the gloss dialog (core `leipzigLine`). Not built: the UniMorph check.
- Date: 2026-12-01
- Builds on [0158](0158-morphology-is-merging-lexemes.md) and [0159](0159-learning-merged-lexemes.md) (step 4's
  Leipzig line, which waits for this table); keeps the tagging decision of 2026-11-21 (docs/migration-design.md,
  "Tags and glosses").
- The owner, 2026-11-21: "ideally we use UD/Leipzig, unless we run into trouble". 2026-12-01: "I don't have a strong
  preference for UD/Leipzig/UniMorph as long as we're consistent and we don't have to heavily shoehorn anything".

## Context

Every lexicon stores Universal Dependencies' parts of speech and features (UD v2). ADR 0159's Leipzig line, a word
glossed morpheme by morpheme (tengo: teng-∅-o have-PRS-1SG), needs a label for every value a lexeme brings. Three
schemes could give one:

- **UD v2** is a feature inventory (`Tense=Past`), with values a language may add and features UD leaves to
  languages. It is what the lexicons, tokens, bundles, conformance vectors and the Data page already use. It has no
  glossing abbreviations.
- **The Leipzig Glossing Rules** (Comrie, Haspelmath & Bickel 2008) are conventions for interlinear glosses with a
  list of about 80 standard abbreviations. They are not an inventory. Of the 61 UD values our bound lexemes carry,
  21 have no standard abbreviation. Among them are the comparative (COMP is the complementizer), the jussive,
  equative, terminative, habitual and middle, the construct state, a formal person and the non-firsthand past. The
  rules say to define such labels where they are used.
- **UniMorph** (Sylak-Glassman 2016: 23 dimensions, over 212 features) is a flat set of labels per word form. Its
  labels follow Leipzig's where Leipzig has one and fill most of the gaps (CMPR, SPRL, EQTV, TERM, HAB, MID, NFH,
  FORM). Two of its values are pairs that our languages keep apart: IMP is imperative-jussive (hbo, arb and chg have
  both), OPT is optative-desiderative (uz has both). It also publishes paradigm tables, mostly from Wiktionary, under
  CC BY-SA 3.0.

McCarthy et al. (2018, *Marrying Universal Dependencies and Universal Morphology*) map UD v2 to UniMorph
deterministically: 140 value pairs, then post-edits in 31 languages. Converted UD tags were found in UniMorph's
tables at a macro-average recall of 64.13%. The two disagree in practice. Spanish's imperfect is one UD value
(`Tense=Imp`) but two UniMorph labels (PST;IPFV). UniMorph's schema gives the preterite *hablaste* PFV;PST, where
UD stores the past alone.

UniMorph's table of annotated languages (unimorph.github.io, read 2026-12-01; it may lag the latest release, and
the check reads what the release it pins has) covers our languages as follows:

| Ours | UniMorph | Forms | Paradigms | Nouns | Verbs | Adjectives |
|---|---|---|---|---|---|---|
| es | spa | 382,955 | 5,460 | | ✔ | |
| sk | slk | 28,428,612 | 366,183 | ✔ | ✔ | ✔ |
| grc | grc | 41,593 | 2,431 | ✔ | | ✔ |
| fa | fas | 37,128 | 273 | | ✔ | |
| uz | uzb | 37,291 | 443 | ✔ | ✔ | |
| arb (no course) | ara | 140,003 | 4,134 | ✔ | ✔ | ✔ |

Some of UniMorph's other tables look close to our languages but are not them, and must never be compared against
ours:

- `ara` is Modern Standard Arabic, not apc.
- `heb` is Modern Hebrew (13,818 forms), not hbo.
- `deu` is Standard German, not bar: Standard German answers are wrong there (ADR 0156).
- `tur` is Turkish, not chg.

UniMorph has nothing for yue, lzh or tok, none of which inflects.

## Decision

1. **UD stays the one scheme inside.** Lexicons, tokens, bundles, conformance vectors and the Data page store UD
   values. Nothing stores a UniMorph or Leipzig label. Departures stay where the lexicon states them:
   - values UD lacks: apc `Aspect=Part`, the participle, and hbo `VerbForm=InfAbs`;
   - features UD leaves to languages: `NounType`, `PartType`, `Variant`.
2. **A gloss label comes from one table, keyed by UD value.** The draft is
   [packages/katantra/languages/gloss-labels.md](../../packages/katantra/languages/gloss-labels.md); every row is REVIEW. The table takes Leipzig's
   abbreviation where Leipzig has one meaning that value, else UniMorph's, else the UD value in capitals. A row that
   departs from that order says why.
   - **No two values of one language share a label.** Where UniMorph's label covers two values a language keeps
     apart, the value Leipzig lacks takes UD's: `Mood=Jus` is JUS (hbo, arb, chg have IMP too), `Mood=Des` is DES
     (uz has OPT too).
   - **No label says more than the stored values.** es `pret` is PST, not UniMorph's PFV.PST: the lexicon stores no
     aspect there. es `Tense=Imp` is PST.IPFV: one value, two labels, as McCarthy et al. map it.
   - **A language overrides a row only where UD's value covers two meanings.** `Aspect=Perf` is UD's perfect and
     perfective alike: PFV in the shared table, PRF in grc, whose `perf` is the Greek perfect. The override lives in
     the language's language.yaml, with its reason.
3. **A lexeme's label is its values' labels** in the table's order, joined by "." (Leipzig's rule 4). Person and
   number run together (3SG.M). A possessor's values end in POSS and an object's in OBJ (1SG.POSS). Two other values
   are left out of a label beside another value: `VerbForm=Fin`, and `Mood=Ind` (es `pres` is PRS). Alone they are the
   label (apc's b- is IND). A value of several is its labels joined by "/" (grc's neuter `dir.sg`: NOM/ACC/VOC.SG).
   A bound lexeme that brings no value is labelled by its own features, where the table has them (apc -o his:
   3SG.M.POSS; the question particles' `PartType=Int`: Q). Otherwise it is glossed by its meaning in the support
   language (hbo הַ: the; apc b-: in). A lexeme may state a label of its own where neither its values nor its meaning
   give one: fa's and chg's ezafe EZ, arb's sa- FUT, chg's copula COP (COP.1SG). Free lexemes are glossed by their meaning, as Leipzig glosses
   lexical items. Examples from the courses' tokens:
   - es *hablaba*: habl-∅-aba, speak-PST.IPFV-SG. Our tokens leave out the person where the course does (`sg.verb`).
   - apc *byishrabo*: b-yi-shrab-o, IND-IPFV.3-drink-PL.
   - uz *keldim*: kel-di-m, come-PST-1SG.
4. **Labels are notation, their names are messages.** An abbreviation is shown as Leipzig writes it, in small
   capitals, in every support language, the way UD tags are shown as code on the Data page. Its expansion (DAT:
   dative) is a UI message (`gloss.abbr.<label>`), so a line's legend is translated.
5. **The compiler gives each bound lexeme its label in the bundle**, from the table, the language's overrides and
   the lexeme's own label. Core works the label out (`glossLabel`; core-cli for the compiler), never Python, with
   vectors in both harnesses. The device never reads the table.
6. **UniMorph's tables are a check, never a source.** `cd pipeline && uv run nabu unimorph ../courses/<id>`:
   - It fetches a pinned UniMorph release: a commit and a sha256 per language, kept in the repo. The tables go into
     a cache outside any git work tree (`NABU_UNIMORPH_DIR`, as `NABU_REFS_DIR`).
   - It asks core-cli for our paradigm of each lexeme both have, maps each cell's UD values to UniMorph's with a
     test-only mapping, and compares the forms.
   - The mapping starts from McCarthy et al.'s value pairs, then adds edits per language, each with its reason (es:
     the imperfect PST;IPFV and the preterite PST;PFV, as UniMorph tags them).
   - It reports agreements, disagreements, and cells only one side has.
   - An opt-in test (`NABU_UNIMORPH=1`) pins each language's disagreement count, as `EXPECTED_WARNINGS` pins the
     compiler's.
   - A disagreement is a review item. It is settled from a reference book or by the owner, never by taking
     UniMorph's form. UniMorph's tables are scraped and carry errors, which McCarthy et al. note. Never change a
     form or a rule to silence one.
   - UniMorph's data is never committed, never in a bundle, an issue or a commit message, and never quoted in a
     doc. Counts and our own forms may be.
   - It runs only for es (verbs), sk, grc (nouns and adjectives), fa (verbs), uz (nouns and verbs) and arb.

## Consequences

- Nothing was built when this was written (what is built now: the header).
- When built:
  - The lexicon schema gains a lexeme's `label`, language.yaml gains `glossLabels`, the bundle format is raised, and
    the en catalog gains one message per label.
  - The table moves from the draft into data that core reads, with a schema and examples.
- Of the 61 UD values our bound lexemes carry:
  - 40 take Leipzig's abbreviation, apc's participle among them (PTCP);
  - 12 take UniMorph's;
  - 9 take UD's in capitals (LAT, CONS, JUS, DES, GER, ORD, LONG, SHORT), which neither Leipzig nor UniMorph has,
    and hbo's absolute infinitive (INFABS: INF.ABS would read as Leipzig's absolutive).

  71 bound lexemes bring no value:
  - 41 are labelled by their own features;
  - 11 by a label of their own (6 of them with their features too);
  - 19 by their meaning.

  The draft lists every bound lexeme's label.
- In a right-to-left course the line follows the script, right to left: the primary orthography dictates the order,
  never the annotations (the owner, 2026-12-01). How it is set in vertical text is decided when it is built, in the
  visual matrix. Its labels never change direction.
- The owner's answers to the draft's questions (2026-12-01): PST.IPFV for es's imperfect; PFV and IPFV for the Semitic
  conjugations everywhere; PST for grc's aorist; a zero written ∅ with its label; case before number and gender after
  number (GEN.SG, 3SG.M, SG.F); CONS, LAT, GER, CLF; FUT for arb sa-; COP and its person for the copula (chg's: uz's endings are a present verb's person endings
  too, bor-a-man, so they stay 1SG, found while building);
  `VerbForm=Fin` and `Mood=Ind` left out beside another value. packages/katantra/languages/gloss-labels.md is written with them.
- A UniMorph check of hbo, apc, bar or chg needs data for those languages that UniMorph does not have. Comparing
  against a neighbour's table would test the wrong language.
