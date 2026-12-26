# Rules in a lexicon: grc, as built (2026-11-25)

Attic Greek taken through stages 1 to 4 of docs/rules-design.md, as apc was: every lexeme has a lexical form,
`grc-Grek/polytonic` spells it, rules realise every cell the course writes, every token is accounted for, and the
bundle carries each lexeme's paradigm. Everything here is REVIEW (drafted, `llm:` provenance, status draft) until the
owner signs it off. Sources: van Emde Boas, Rijksbaron, Huitink and de Bakker, *The Cambridge Grammar of Classical
Greek* (2019), cited by section (CGCG 24.16 is chapter 24, section 16: sections are what the book is cited by, and
every rule's comment in `packages/katantra/languages/grc/language.yaml` names its own), and the course where it writes a form the rules
do not give (said so). Nothing a learner sees of the course changed: no token, accent, breathing, spelling, lemma,
reading, accept set or clip. What a learner gets new is stage 4's: a verb shown with its aorist and future beside its
lemma, and the paradigms grading and the Data page read.

Since 2026-11-29 grc merges lexemes (ADR 0158; the last section): the realisation rules described below are the
allomorphs of its affix lexemes now, and its tokens list those lexemes. The counts below are as built on 2026-11-25.

## Counts

- **Lexemes:** 170, every one with a form (all strings: Greek has no radical forms). `form.projection` is at zero:
  each form spells as the lexicon writes its lemma.
- **Rules:** 35 realisation rules (20 verbal, 15 nominal) and 88 phonology entries (rewrites and accent rules), 328
  rule-and-branch pairs in all; 18 classes. Every branch is REVIEW.
- **Tokens:** 1,282 (sentences and story lines; one orthography): 839 given exactly by the rules, 443 by a listed or
  pinned form of the lexeme, none unaccounted.
- **Listed forms:** 162 on 59 lexemes (81 stems, 81 whole forms), each with its statement (`llm:claude@grc-rules-v1`,
  draft). **Pinned:** 21 on 15 lexemes (rule debt, `form.rule-debt` reports them).
- **Paradigms:** 112 lexemes (NOUN 34, VERB 31, PROPN 20, ADJ 15, PRON 10, DET 2) over 66 cells (VERB 18, DET 15,
  ADJ 9, NOUN 9, PRON 9, PROPN 6), 1,045 spelled cells; `regularised` on 35 lexemes (217 cells). The lexicon file
  grew from 183,432 to 226,139 bytes (11.4 to 18.4 KB gzipped). No `form.spelling-script`: five letters with a
  breathing or the iota subscript that only paradigm spellings use (ῳ ὠ ᾠ ᾤ ῄ) joined the profile's
  `exemplarsExtra` (CLDR's Greek exemplars lack them; REVIEW, as the others there).
- **Vectors:** `conformance/realise-grc.json` 344 (17 on zz, 327 `realise/grc/*`), `conformance/spell-grc.json` 25
  (3 on zz, 22 `spell/grc/*`). Both harnesses pass (1,626 and 1,627 vectors).
- **Warnings:** none (the course builds with 0 errors and 0 warnings; `EXPECTED_WARNINGS` for grc stays empty);
  one info, `form.rule-debt` (the 21 pinned forms).
- **apc** is byte for byte what it was: its bundle built with these changes matches the committed one.

## Stage 1: the lexical form, and how grc writes it

A lexeme's form is its lemma as its Attic reading writes it (`profiles/schemes/attic.yaml`): every α, ι, υ outside a
diphthong marked long (ᾱ) or short (ᾰ) unless a circumflex or the subscript settles it, the breathings, and the
accent the lemma has. Three signs are the notation's own: `-` where a verb's augment goes (first, or after a
compound's preverb: περῐ-μένω), `(ν)` the movable ν, and a grave for an accent a clitic has only from its neighbours.

**Why the accent is in the form.** Greek's accent is lexical: a noun's or adjective's stays where the lemma has it
as far as the last syllable allows (persistent, CGCG 24.14, 24.21), and where that is cannot be told from the letters
(ἄνθρωπος, ἀδελφός, Ἀθηναῖος; 24.25 calls the placement rules "complex"). So the form carries it, and rules move it
only where Greek moves it by rule: a finite verb's and a comparative's is recessive (24.16-24.19, 24.32), a first- or
second-declension oxytone's genitive and dative take it on the ending (24.22), a one-syllable third-declension stem's
too (24.23), and contraction places its own (24.12). Lengths are in the form for the same reason: they decide the
accent (a long last syllable keeps it off the third from the end) and the reading has them already.

**Graves.** A final acute is written grave before another word (CGCG 24.2): a spelling, not a word's accent. Forms
carry the acute; the spell statement's last rule offers the grave as a free alternative for a final acute only, so
σοφὸς is a spelling of σοφός and σόφος is none (vector `spell/grc/none/accent-moved`). An enclitic's or proclitic's
own accent, which it has only before an enclitic or at a clause's end (24.33-24.39), is a grave in the form (εἰμῐ̀,
ἐστῐ̀(ν), οὒ, εἲ, and the article's ἣ): spelled as nothing, or as an acute. It is written only where the course writes
the clitic accented (ἥ once, before an enclitic in the story not-one-woman); ἐν, εἰς, ὁ, γε, τις carry none.

**The statement** (`profiles/grc-Grek.polytonic.yaml`, `spell`, `decompose: true`, 12 rules; the compiler strips it
from the shipped profile): (1) `-` is not written; (2-5) four words the course writes otherwise before what follows,
as whole-word alternatives: οὐ / οὐκ / οὐχ (keeping the grave for rule 6: οὔκ before an enclitic, 24.39), ἐκ / ἐξ, ἐστι(ν) / ἔστι(ν), ἐνταῦθα / ἐνταυθοῖ; (6) the clitic's grave:
nothing, or an acute; (7, 8) a final short ε, ο, ᾰ, ῐ elided (’); (9) the movable ν written or not; (10) length marks
not written; (11) the acute a word takes on its last syllable before an enclitic (an acute on the third syllable
from the end, or a circumflex on the second: Ἀθηναῖός, οἴεταί; its last two syllables in hiatus after ι or υ too:
οἰκίδιόν; 24.38); (12) the final acute's grave. Alternatives
are read only by the compiler's token check; grading reads the profile's correspondences, as before. They
over-generate a little (ἐξέρχομαὶ: the enclitic's acute then made grave), which only loosens the token check.

## Stage 2: the rules

`packages/katantra/languages/grc/language.yaml`, after the declarations: the classes, the notation (with `prosody`, the facts the accent
rules read: which letters are vowels, which diphthongs, which are long, which marks lengthen, that final -αι and -οι
count short, CGCG 24.7-24.10), then `realisation` and `phonology`.

- **Verbs (20 rules), CGCG 11-15.** A verb's form is its lemma (-ω or -ομαι, `-` at the augment); each rule's `strip`
  takes the cited ending off. The present (active, middle, and an active verb's middle-passive where the cell says
  Voice=Mid), the imperfect (active, middle), the imperative and infinitive (active, middle), the future (sigmatic;
  a middle verb's; an active verb's middle future, class `future-middle`; the contracted Attic future and its middle),
  and the aorist (sigmatic active and middle; thematic active and middle, `second-aorist`, `second-aorist-middle`;
  root and passive-form aorists in -ην, `root-aorist`; the liquid aorist, `liquid-aorist`), with the aorist
  subjunctive where the course has it. Stems Greek has no rule for (εἶπον, ἐρῶ, εἶδον, ὄψομαι, ἔσχον, ἕξω, ἦλθον,
  μαθήσομαι, ἐγενόμην) are listed on each verb. The augment is a rewrite at `-` (syllabic, temporal, a preverb's
  elided vowel; CGCG 11.35-11.51), and the recessive accent goes no further back than the syllable before `-`
  (24.19: κατέβην, περιεμείναμεν).
- **Nominals (15 rules), CGCG 4-7.** First declension (-η/-ᾱ, short -ᾰ, masculine -ης/-ᾱς with the -της vocative
  in -ᾰ), second (masculine/feminine, neuter), third (a listed stem, the genitive's; the neuter; σ-stem names,
  `sigma-name`: Σωκράτης, no plural), adjectives (three endings, two endings, σ-stems, contracted -οῦς, comparatives
  in -ότερος/-ώτερος for the class `comparable`), and pronominal declension (αὐτός, ἄλλος, the article on τ-). They
  name no part of speech: a class, the lemma's ending (`ends`, `endsIn`) and the cell choose them. An adjective not
  stated comparable has no comparative: `rule:grc-no-comparative` takes its cells and names none (its one branch
  names Degree=Sup, a value the language does not declare, so it is never taken).
- **Phonology (88 entries).** The augment (21), stops and ν before σ (4: CGCG 1.91, 4.37, 4.42, 4.51), a contract
  stem's long vowel before σ (13.16, 15.16), ᾱ after ε ι ρ (2: 4.5), the -της vocative (4.12), -ώτερος after a short
  syllable (5.38), the accent (17: recessive for verbs and comparatives, a σ-stem name's vocative, the genitive and
  dative on the ending, the oxytone's acute on a new ending where its cited one carried it (an enclitic's notation
  grave there, prosody `grave`: τῐ̀ς, τῐνὸς; #339), persistent for every
  other nominal), contraction (40: CGCG 1.58-1.63, 12.15-12.17, the accent as 24.12 places it; εε and εει in every
  verb, the rest in class `contract`; a contracted 3sg takes no movable ν), and a final stop dropped in a vocative
  (παῖ: 1.73, 4.44).
- **Classes (21):** third, third-neuter, long-nominative, delta-stem, kappa-stem, mobile, syncopated (πατήρ, μήτηρ, θυγάτηρ: πατρός, 4.62-4.63), contract,
  second-aorist, second-aorist-middle, root-aorist, liquid-aorist, future-middle, attic-future, attic-future-middle,
  pronominal, two-ending, sigma-stem, sigma-name, contracted, comparable.
- **Listed (162):** third-declension stems (Ἕλληνος, νυκτός, ἀνδρός, γυναικός, πατρός and πατέρα: CGCG 4.33, the
  stem not derivable from the nominative); the irregular vocatives (ἄνερ, πάτερ, μῆτερ, θύγατερ: 4.62-4.64; γύναι:
  4.38; θεός: 4.29; ἄδελφε, not in CGCG); παίδων (24.23 n.1); the syncopated datives plural (πατράσι: 4.63); ἄστυ's
  and Πειραιεύς's forms (4.83, 4.85-4.86); the pronouns' forms (ἐγώ, σύ, ἡμεῖς, ὑμεῖς, οὗτος, ὅδε, πᾶς, οὐδείς, τις:
  CGCG 7); the article's nominatives (3.1); verb stems Greek has no rule for (the second aorists, the liquid aorist's
  μειν-, the passive-form aorists, the futures in -ήσω/-ήσομαι of χαίρω, μανθάνω, γίγνομαι, ὀφείλω, the Attic
  futures' stems, ἀφίξομαι: each as CGCG 22.9 lists it), ὁράω's εἶδον/ἰδ- and ἑώρων and ἔχω's εἶχον; whole forms
  of εἰμί (12.36), πάρειμι, φημί's ἔφη, ἠμί's ἦ, οἶδα's (οἶσθα, εἰδέναι, εἰδώς: 18.23), ἀποδίδωμι's imperatives,
  ἐξέρχομαι's and προσέρχομαι's Attic forms from εἶμι (ἔξειμι, ἔξιμεν, ἐξῇα, ἔξιθι, ἐξιέναι: 12.36, 22.9 no. 66),
  and two perfects (ἀφῖξαι, συντετάραξαι). The vocatives are the paradigm's (the course writes none of these).

**Engine changes**, each in a commit of its own, additive (a language without the keys realises and spells as
before; apc's bundle is unchanged), with vectors on zz, an invented language:

1. `feat(core): accent rules, a rule's strip, a decomposed spell statement` (`packages/core/src/lexicon/accent.ts`,
   `realise.ts`, `spell.ts`; `schemas/language.schema.json`, `schemas/orthography-profile.schema.json`):
   - a phonology entry may be an **accent rule** (`accent` in place of `find`), placing the accent by counting
     syllables as the notation's new optional **`prosody`** says what a syllable's nucleus is and what is long.
     Data cannot say "the third syllable from the end, or the second where the last is long": a rewrite matches
     letters, not syllables, and the count depends on every vowel's length.
   - a realisation rule's **`strip`**: endings taken off a string form before the blocks (the first that ends it);
     such a rule also realises the citation cell. grc's lemmas are words, cited with their ending (ὁράω, σοφός), and
     the ending says something the stem does not: an oxytone's accent (σοφός, σοφή) and, in a contract verb, the
     uncontracted dictionary form that no cell has (ὁράω, but ὁρῶ).
   - a spell statement's **`decompose: true`**: its rules read the form as NFD, so a mark NFC composes into its
     letter (ά) is a mark a rule can find; the result is NFC again.
2. `feat(core): the accent rules oxytone and ultima`: two more modes (24.22-24.23).

**`strip` and `stemmed`** (bar's, commit `b443262`, cherry-picked here as asked): both make a category's string
form be realised in its citation cell. `stemmed` (per category) says the form *is* a stem (bar's red, kemm) and the
citation cell gets the rules' endings. `strip` (per rule) says the form is a word with an ending that the rule takes
off first; the lemma check stays "the form spells as the first spelling" without realising anything, and a rule
whose endings are not the cited one's still finds its stem. grc could not use `stemmed`: a contract verb's lemma is
no cell's form, and the lemma check would realise it as ὁρῶ.

Also cherry-picked as asked: `e36bedd` (the coordinator's: a notation whose vowels are letters, a spell statement
with no rules).

## Stage 3: every token accounted for

`form.unaccounted` is an error and there are none. `nabu forms ../courses/grc`: 839 tokens given exactly, 443 by a
listed or pinned form. `uv run nabu forms prune ../packages/katantra/languages/grc` removed 195 of the course's 200 spelled-only pinned
forms the first time (the rules give them) and removes none now. It keeps 21:

- **5 spelled-only forms of the course's own** (βοώντων, ἔχον, περιμεῖναι, πρόσελθε, ἔθεον), each beside a pinned
  copy with a lexical form (the next two items) or, for ἔθεον, a pinned stem. The rules alone do not give them, so
  prune keeps them; they could go once the forms below are rules.
- **4 pinned forms** in cells that do not say what they are: two participles in a cell that is VerbForm=Part alone
  (βοώντων is a genitive plural, ἔχον a neuter: no rule can choose an ending without case, gender and number), and
  two aorists in cells that name no aspect (περιμεῖναι, an aorist infinitive in VerbForm=Inf; πρόσελθε, an aorist
  imperative in the present imperative's cell).
- **12 pinned imperfect stems** (ἀφικνέομαι, χαίρω, γίγνομαι, καταβαίνω, λέγω, μανθάνω, οἴομαι, ὀφείλω, περιμένω,
  πορεύομαι, συνταράττω, θέω). The course tags its aorist Tense=Past with no Aspect and its imperfect Aspect=Imp
  Tense=Past, so every value of an aorist cell is also in the imperfect's: a verb's listed aorist stem (keyed
  Tense=Past) would win in the imperfect too (εἶπον for ἔλεγον). A pinned present stem keyed Aspect=Imp, Mood=Ind,
  Tense=Past is more specific and wins there. They go if the aorist is tagged Aspect=Perf (UD's way for the Greek
  aorist), the aorist stems keyed by it.

## Stage 4: paradigms

`principalParts` (VERB): the aorist and the future 1sg indicative, after the lemma, in CGCG's order (22.1: present,
aorist, future). The rules (and listed stems) give both for every verb that has them, read by hand (the irregular
ones against CGCG's list, 22.9): ἤκουσα ἀκούσομαι, εἶπον ἐρῶ, εἶδον ὄψομαι, ἐξῆλθον ἔξειμι, ἐγενόμην γενήσομαι, κατέβην καταβήσομαι,
ἔθευσα θεύσομαι, …; οἶδα, φημί, πάρειμι and ἀποδίδωμι show none (their listed forms have neither), and εἰμί, the
one AUX, has no paradigm at all (no rule covers AUX; its forms are listed). REVIEW: whether a beginner should see
them beside every verb; the perfect and the passives are not taught, so they are not shown.

Paradigms were read over by hand for every lexeme; what was wrong was fixed in the rules, or by a listed form where
Greek has no rule (suppletion): τις took an acute (`oxytone` now runs only after a lemma's accented ending),
Σωκράτης had a plural (now `rule:grc-sigma-name`, singular only as CGCG gives it), διπλοῦς's listed feminine stood
in the comparative's cell (now `rule:grc-contracted`), πατρός lost its accent (class `syncopated`), and
ἐξέρχομαι's future was ἐξέρξομαι (ἔξειμι listed). `regularised` is what blocking off gives (a class or a listed
stem ignored): many are what a learner would over-regularise (βαρβάρα, ὀνόμης), some are not Greek at all
(γιγνσόμεθα, a σ after ν no rule handles); they ship as apc's do, for stage 6's label.

## Where the course's tags and the rules disagree (the course stands)

1. **The aorist has no Aspect** (Tense=Past alone; the imperfect is Aspect=Imp): 12 pinned imperfect stems
   (above). Suggest Aspect=Perf on aorist tokens.
2. **Imperatives and infinitives name no aspect:** πρόσελθε (aorist) shares προσέρχομαι's imperative cell with
   πρόσιτε (present, from εἶμι); περιμεῖναι (aorist) is in the infinitive cell; ἀπόδος, ἀπόδοτε are listed in the
   imperative cells of a verb whose present imperative is ἀπόδιδου. A paradigm row then mixes aspects.
3. **Participles are VerbForm=Part alone** (βοώντων, ἔχον, εἰδώς): no case, gender, number, tense or voice, so no
   participle rule can be written.
4. **οἶσθα is Aspect=Perf with no Tense, οἶδα Tense=Pres:** one paradigm, two ways of tagging the perfect-as-present.
   Settled 2026-12-20 (the owner, #266): both are perfects, tagged by form as the treebanks do (οἶδα
   `oida+perf+1sg`, Aspect=Perf with no Tense).
5. **Voice=Mid** is on some tokens only: a deponent's forms carry none (the rules read -ομαι), an active verb's
   middle-passive carries it (`rule:grc-present-mp`).
6. **ἐνταῦθα and ἐνταυθοῖ** (there; thither) are one lexeme: spelled as a whole-word alternative (REVIEW: two
   words).
7. **The article ἡ** is written ἥ once (before an enclitic), so its form carries the clitic's grave; ὁ, οἱ, αἱ do
   not, since the course never writes them accented.

## For the owner

- The rules, classes, listed forms and the 21 pinned forms: every one REVIEW.
- The course's tags (the list above): the aorist's Aspect above all; each change removes rule debt.
- Principal parts: aorist and future beside every verb, or none?
- Whether every proclitic and enclitic should carry its grave in the form (now only where the course writes it
  accented).
- `regularised` forms that are not Greek (γιγνσόμεθα): keep them, or say which over-regularisations grc wants.

## Not done

- Participle, perfect, optative and passive rules (no course cell names them fully).
- A rule for the stops and ν before the dative plural's σ beyond what the course's lexemes need, and for ν before σ
  in a verb (γιγνσόμεθα in `regularised`).
- `pnpm bundles` was not run in this branch: the committed grc bundle is stale (its lexicon and its profile's
  `exemplarsExtra` change; units and audio do not).

## grc merges lexemes (ADR 0158; 2026-11-29)

grc is the eighth course language in the merge model, after apc, chg, uz, fa, hbo, bar and sk. Its tokens chose every
value on their base; now lexemes merged with the base bring them, and the 35 realisation rules are cut to the stems
they took off: their exponents are the allomorphs of 32 affix lexemes (376 allomorphs), written from the rules by a
converter, rule by rule in the order they were tried, each allomorph with its rule's condition (its class, its part of
speech, the lemma's ending, the cell's values) and its exponent's values; a rule that held with no exponent for a
lexeme's values is an allomorph that is `none`, and a row an earlier one always shadows is left out. Each line names the
rule and branch it was, with its CGCG sections. The 88 rewrites and accent rules stay, as they were. Every line is
REVIEW (drafted, as everything here: the owner has not signed off the rules).

- **The engine** (its own commit, additive): an allomorph's `base` reads its token's base lexeme's own lexical form, the
  lemma (`ends`, `endsIn`), as a rule's `when` reads a lexeme's. grc's endings are chosen by the ending a lemma is
  cited with (the middle endings after -ομαι; a declension by -ος, -ον, -η/-ᾱ, -ᾰ, -ης/-ᾱς), which the stem a rule's
  `strip` leaves no longer shows (παιδευ-), and which a listed stem never did. It holds with blocking off as a rule's
  `ends` does: a lemma's ending is no class to pass over, so every regularised form stayed. Vectors on zz
  (conformance/realise-allomorphs.json, `realise/allomorphs/base/*`); every other course's token check and bundle are
  byte for byte what they were.
- **What a word requires** (language.yaml `requires`): a verb or εἰμί its form (VerbForm), and a finite one, which its
  tense lexeme brings, a person and number; a noun, a name or a pronoun a case and number; an adjective or a
  determiner a gender too, which a zero brings. τί is τίς's neuter, `tis` + `neut` + `dir.sg` (its listed form τῐ́), as
  the indefinite τι is `tis.indef` + `neut` + `dir.sg`: CGCG 7.24 (p. 97) gives τίς, τί as one pronoun of two endings,
  τί its neuter nominative and accusative, and 38.11 (p. 478) τί; for why? as well (issue #106, 2026-12-15; issue #17
  had made it a lexeme `ti` with a neuter gender of its own, and before that it chose its case and number). The
  alphabet track's first node lost τί (τίς, with σ, is the second's).
- **The stems** (`realisation`, ten rules that add nothing): a verb cited in -ομαι or -ω in a finite or infinitive cell,
  a contracted adjective's -οῦς, a nominal's -ος, -η/-ᾱ, -ᾰ, -ης/-ᾱς/-ής, -ον taken off; the third declension's
  nominative is its lemma and its other stems are listed (nothing taken off). They are the old rules' strips, one where
  several took the same ending off (the comparative's, the pronominal and the two-ending adjective's -ος are the second
  declension's; a σ-stem's -ής is the first declension's -ης), so every stem is what it was.
- **Verbs** (CGCG 11-15): a tense and mood lexeme, then the person. `pres` and `impf` are zeros (the augment is still
  the past indicative's rewrite); `aor` and `aor.sub` are -σ-, nothing after a second, root or liquid aorist (the verb's
  class: its stem is listed), and `fut` -σ-, nothing after an Attic future; `perf` brings the perfect (Aspect=Perf, no
  tense, as the course tags it) and has no form of its own: the course stores each perfect it writes. The person,
  `1sg` … `3pl`, has its endings by tense, mood, class, voice and the lemma's -ομαι (`base`), 22 allomorphs each, as
  the rules had them. The command is `imp.2sg` and `imp.2pl` (-ε, -ετε; -ου, -εσθε after -ομαι), the infinitive `inf`
  (-ειν, -εσθαι), the participle `ptcp` (VerbForm=Part, stored forms only: no rule makes one yet), the middle-passive of
  an active verb `mid`, a zero (the course's Voice=Mid: the person's middle ending says it).
- **Nominals** (CGCG 4-7): a case and number is one ending, `nom.sg`, `voc.sg`, `acc.sg`, `gen.sg`, `dat.sg`, `nom.pl`
  (the course's Nom,Voc), `acc.pl`, `gen.pl`, `dat.pl`, and a neuter's one form as subject, object and when called
  is a lexeme of its own, `dir.sg` (Acc,Nom,Voc) and `dir.pl` (Acc,Nom), merging only onto a neuter. Their allomorphs
  go by declension: a class (third, third-neuter, comparable, pronominal, sigma-stem, sigma-name, contracted,
  two-ending) or the lemma's ending (`base`), and on an agreeing word by its gender, a zero merged before the ending
  (`masc`, `fem`, `neut`: an adjective's, a determiner's, a pronoun's, and παῖς's, which is a boy or a girl). `cmp` is
  -οτερ- after a comparable adjective, `none` after any other (what `rule:grc-no-comparative` did); the case's ending
  follows it. A case on an agreeing word needs its gender, so it stands outside it; on a noun that chooses its gender
  (παῖς) it states so (`outside: [Gender, Degree]`), as the gender stands outside `cmp` (`outside: [Degree]`). The
  order is derived, never the order lexemes are added in (ADR 0158, amended 2026-12-01); the person endings stand
  outside the middle (`outside: [Voice]`).
- **ὁδός**: once a language merges, a noun's own gender is in its cell, and the adjective's rule in -ος (chosen by a
  gender and the lemma's -ος) would have declined ὁδός, a feminine of the second declension, as an adjective's
  feminine (ὁδή, ὁδῇ). The second declension's allomorphs are for a word with a gender of its own (a noun or a name:
  `own`), and stand before the adjective's; an agreeing word in -ος, which has none, takes the adjective's as before.
- **Where no declension takes a word**, the old engine gave its lemma in its citation cell. So does `nom.sg`, after
  every declension: nothing after a masculine or feminine noun or an agreeing word in the masculine (βαθύς, ὅδε,
  οὐδείς, τίς), `none` for an agreeing word in the feminine or neuter, or a neuter noun; and `dir.sg` nothing after a
  neuter noun (ἄστυ, cited so).
- **Still choosing** (REVIEW): the personal pronouns ἐγώ, σύ, ἡμεῖς, ὑμεῖς, 40 tokens. They have no gender, so no case
  merges onto them, their number is their own (stored now: ἐγώ and σύ singular, ἡμεῖς and ὑμεῖς plural), and no ending
  gives their forms (each nominative is the lemma, the rest listed: με, μοι, ἡμᾶς).
- **The tokens**: a converter asked core's `mergeFor` which lexemes bring each set of values a token chose (263 sets)
  and rewrote 903 tokens (VERB 218, NOUN 207, DET 162, PROPN 111, AUX 99, ADJ 61, PRON 45), a token's `n`, `head`
  and `rel` moving to its base. The token check gives the same report, every token's form, status, verdict and
  spellings as before, only the realisation rules' steps gone: **1,282 tokens, 839 given exactly, 443 by a listed or
  pinned form, 0 unaccounted**. Every token is complete, and every token's lexemes, picked in any order, merge back as
  written (packages/core/test/merge-order-grc.test.ts). No pinned reading or clip changed.
- **What ships**: the units are byte-identical but for format 6's `merged` on each base. The lexicon gained the
  affixes and, with them, a few paradigm cells, all of them forms the course stores: εἰμί's eight (its forms are
  listed; AUX merges now), and the perfect's you (one person) for ἀφικνέομαι, οἶδα and συνταράττω. The personal
  pronouns, choosing, have no paradigm (ἐγώ's and σύ's were their lemma in two nominative cells and με, σε as a
  feminine and a masculine accusative); the other pronouns no longer show their lemma in a nominative cell with no
  gender, a cell only ἐγώ's tokens made (nor αὐτός's and οὗτος's regularised forms there). No other paradigm or
  regularised form changed. Five labels were added, so every paradigm cell a form stands in is named: the nominative
  and the vocative singular, the genitive singular and plural (each with no gender of its own), the future's I.
- **conformance/realise-grc.json**: each `realise/grc/*` vector (one per old branch) lists the lexemes its cell is made
  of; nine cells tagged a plural's Nom take `nom.pl`'s Nom,Voc. Every expected form and status is unchanged.

### For the owner

1. A case and number as one ending (`gen.sg`), shared by nouns, adjectives, the article and the pronouns, its
   allomorphs by declension and by the agreeing word's gender, a zero (`masc`, `fem`, `neut`); and a neuter's
   subject-and-object form as a lexeme of its own (`dir.sg`, `dir.pl`), as the course tags it (Acc,Nom,Voc).
2. The tense and mood lexemes: `pres`, `impf`, `aor`, `aor.sub`, `fut`, `perf`; the aorist's and the future's σ as
   theirs, nothing where a class says the stem is the verb's own; the augment still a rule of the past indicative.
3. The personal pronouns still choosing, their number their own.
4. The lemma as the nominative where no declension takes a word (βαθύς, ὅδε, οὐδείς, τίς): an allomorph after them all.
5. The second declension's endings for a word with a gender of its own, before the adjective's.
6. εἰμί's paradigm (its stored forms), the five new labels.

The owner left these to Claude (2026-11-29); each was checked against CGCG (notes: `nabu/notes/grc/merge-review-2026-11-29.md`).
1 to 5 stand. 6 changed: the enclitic present is cited accented, as CGCG's table gives it (12.36; 24.34), so each of
its five cells lists the accented form first (εἰμῐ́, ἐστῐ́(ν), ἐσμέν, ἐστέ, εἰσῐ́(ν)) and the notation's grave form
beside it, both `free`: the forms table shows εἰμί, ἐστίν, ἐσμέν, ἐστέ, εἰσίν (it showed them bare, beside the
lemma εἰμί), and every token is accounted for as before. The genitive plural's label now says its example, τῶν
ἀδελφῶν, is the brothers' or the sisters'.

## Provisional at zero (2026-12-05)

The owner's answer: give the aorist the Aspect value UD's Ancient Greek treebanks use. They differ. PROIEL tags the
aorist Aspect=Perf with Tense=Past (and its perfect Aspect=Perf too); Perseus gives the aorist no Aspect (UD's
treebank pages for Aspect and Tense, grc_proiel and grc_perseus). grc follows PROIEL for the aorist and keeps its
perfect as it was, Aspect=Perf with no Tense, so the two stay apart. **Pinned: 0** (the 21 forms and the 12 imperfect
stems above are gone); 847 tokens given, 435 listed. Every change REVIEW.

- **The aorist is Aspect=Perf, Tense=Past.** `aor` and `aor.sub` bring Aspect=Perf; the aorist stems (and εἰδ-) are
  keyed by both values, so they no longer catch the imperfect (Aspect=Imp, Tense=Past), and the patch stems went.
  `principalParts` and the aorist's labels name Aspect=Perf. The perfect's listed forms (ἀφῖξαι, οἶσθα,
  συντετάραξαι) and the present's suppletive ones (ἔξῐθι, ἔξῐτε, ἐξῐέναι, πρόσῐτε, προσῐέναι) hold only where a
  cell has no Tense: a listed form's new `lacks` (lexicon schema, LexemeForm), read by blocking, so neither stands in
  an aorist cell.
- **The aorist outside the indicative** is `aor.stem` (Aspect=Perf, Tense=Past, no mood), onto an imperative or an
  infinitive; introduced at grc.u04.come-here. The imperative and infinitive endings stand outside it and have
  aorist allomorphs (-θι, -ε, -ου, -ον, -αι; -τε, -ετε, -εσθε, -ατε, -ασθε; -ναι, -εσθαι, -ειν, -αι, -ασθαι) by the
  aorist's class (CGCG 13–14). πρόσελθε, περιμεῖναι, ἀπόδος and ἀπόδοτε list it. The thematic aorist middle takes the
  present's middle endings on its stem (ἀφικοῦ, γένεσθε: 13.28; #354).
- **Accent:** a new accent mode, `penult` (an acute on the penult, a circumflex where it is long and the ultima
  short), for the sigmatic aorist infinitive (περιμεῖναι) and the second aorist middle's; `ultima` for the second
  aorist's (-εῖν), the thematic aorist middle's 2sg imperative (-οῦ: ἀφικοῦ, γενοῦ, CGCG 24.17; #354, REVIEW) and a
  feminine participle's genitive plural.
- **Participles decline.** `ptcp` brings VerbForm=Part and requires gender, case and number; the case lexemes have the
  present active participle's endings (-ων, -οντος, …; -ουσα, -ουσης, …) after a verb in -ω, and the gender zeros
  merge onto it. βοώντων is masc + gen.pl, ἔχον neut + dir.sg, εἰδώς (listed, now keyed by its cell) masc + nom.sg.
  Only the present active is written; other participles are listed until the course writes one.
- **Gloss label:** a language's `glossLabels` may label several values together (`Tense=Past+Aspect=Perf: AOR`, new
  `gloss.abbr.aor`), so the aorist is glossed AOR and the perfect PRF.

## Irregulars to a minimum (2026-12-08)

Listed forms went from 167 to 120, tokens written by a listed form from 435 to 374 (of 1,282), none unaccounted.
Every change is REVIEW; CGCG's sections are in language.yaml beside each rule.

- **A third-declension stem from its nominative** (`rule:grc-third-stem`; CGCG 4.33 says the genitive is needed, so
  a class says what the nominative hides): a stem in ν keeps the lemma (Κρίτων, Κρίτωνος; Ἕλλην, Ἕλλησι: no class,
  4.50-4.51); class `long-nominative` shortens its vowel before an ending (ἀλεκτρυών, ἀλεκτρυόνος: 4.51); class
  `delta-stem` reads the nominative's ς as δ (Παρύσατις, Παρυσάτιδος; παῖς, παῖδες: 4.41-4.42), takes -ιν in the
  accusative where the lemma is barytone (γυναικωνῖτιν: 4.43) and loses the δ in the vocative (παῖ, Παρύσατι:
  4.44); class `kappa-stem` reads ξ as κ and σ (ὀπισθοφύλαξ, ὀπισθοφύλακες: 4.37); a neuter in -μα has a stem in -ματ
  (ὀνόματος: 4.41-4.42) and one in -ος a stem in -εσ (τείχους, ὄρει: 4.66-4.67); the -τηρ nouns (class `syncopated`)
  take their three grades (πατήρ, πατέρα, πατρός: 4.63), the e-grade accented on its ε.
- **The Attic future** (`fut`'s ε, contracted: CGCG 15.32-15.33): περιμενοῦμεν, ἑλληνιῶ, βαδιοῦμαι (a stem in -ιδ-
  loses its ζ before the ε); λέγω's future stem ἐρ- (15.34) stays listed.
- **The liquid aorist** lengthens its stem's ε to ει (CGCG 13.24: περιέμεινα, περιμεῖναι).
- **What stays listed**: suppletion and closed words. The article's τ- stem and its four nominatives; εἰμί, πάρειμι,
  οἶδα, φημί's ἔφη, ἠμί's ἦ; the second and root aorists' and other irregular principal parts (κατέβην, ἐγενόμην,
  ἐλθ-, ἀφικ-, εἰπ-, ἀποδίδωμι's imperatives); γυνή (4.38), ἀνήρ (4.64), Πειραιεύς, ἄστυ; the -τηρ nouns' vocative
  and dative plural; παίδων (24.23 n.1); the pronouns' suppletive forms (ἐγώ, σύ, ἡμεῖς, ὑμεῖς, οὗτος, ὅδε,
  πᾶς, οὐδείς, τις).
- The personal pronouns merge their case (the owner, 2026-12-08): `nom`, `gen`, `dat`, `acc`, `voc` bring the case
  alone onto a pronoun with no gender (`on.lacks: [Gender]`), since its number is its own (ἐγώ με: ego + `acc`; CGCG
  7.1; REVIEW). The others take a gender zero and a case and number, as nouns do.

## Rules ready for gates (2026-12-18, #58)

Every rewrite has a branch: the four that had none are `grc-contract-length|long`, `grc-alpha|pure`,
`grc-first-vocative|short-a` and `grc-final-stop|drop` (their 35 vector steps name them). `rules[]` names every
rewrite and realisation rule, each rewrite's branches by where they act, for the gate's feedback (core `gateNames`);
all REVIEW.

The 27 sound-chosen atoms a lesson wrote on fewer than two words are each on two now, or paired (one written, the other
left for its gate, the owner's ruling on #167). 35 lesson lines (`llm:claude@grc-atoms-v1`, draft, REVIEW) in u10,
on a new lesson `grc.u10.up-and-down`, e.g. τὸν πατέρα ὁρῶ (e-grade), ἐβάδισα οἴκαδε (σ after a dental), κελεύω σε
γράψαι (after a labial), νυκτὸς ἀφικνεῖται (a one-syllable stem's genitive; ε+ε), μὴ καταβῆτε (the root aorist's
subjunctive), ὁ γείτων βοᾷ (α+ει). Seven new words give atoms with one host a second: Ἱπποκράτης (a name in -κράτης,
called Ἱππόκρατες), ἀναβαίνω (ἀνέβην, the prefix's vowel lost to the augment), μένω (ἔμεινα), φύλαξ (a stem in κ),
γείτων (ω long only in the nominative), πολίτης (ὦ πολῖτα) and γράμμα (-ματ-). Each stands in a lesson in a form
that does not write its atom, so its gates have a new host (paired); CGCG sections are in their notes.

The profile's `writing` (for the gate builder) keeps lines in lower case and writes ? as ;. The builder writes no
grave: the lines were given their graves, the enclitic accents (ἑτοιμότερός ἐστι) and their Attic readings by hand.
The class-chosen cells (134) are #102's patterns, left to the gate pool.
