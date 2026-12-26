# 0159. Learning merged lexemes: lexemes only, each by contrast

- Status: Accepted (2026-11-28, the owner: "Let's do it")
- Date: 2026-11-28
- Builds on [0158](0158-morphology-is-merging-lexemes.md) (morphology is merging lexemes). Amends, once accepted:
  [0146](0146-what-is-learned.md) (a feature value as a part, its `read-off` and `choose` skills),
  [0132](0132-a-choice-asks-one-thing.md) (what a choice card credits), [0152](0152-a-word-and-its-parts.md) (a
  word's parts) and the credit rules of [0148](0148-projections-and-misses.md).
- The owner, 2026-11-28: "Lexemes only, btw. One can only learn a lexeme for a language, not some abstract
  feature." And: "zero lexeme by contrast. Honestly, all lexemes by contrast? That makes sense to me."

## Context

ADR 0158 made every value a word has the gift of a lexeme merged with it: arb's -tu brings the perfect, first person
and the singular at once; ms ∅ brings the masculine singular by being nothing. The learning side still counts what
the token-choice model counted: lexemes, and feature values (`feature:Tense=Past`, with the skills `read-off` and
`choose`). With lexemes doing all the work, a feature value no longer names anything a learner could meet: it is a
property several lexemes share. And a zero lexeme cannot be read off a word at all: ms ∅ is seen only beside -ū and
-ī.

## Decision (proposed)

### 1. Lexemes only

A learner learns lexemes: stems, clitics and affixes alike, zero ones included. Feature values stop being parts: no
card credits one, the fold keeps no memory of one, and `iPlusOne` counts lexemes (and rules) only. They stay as
names: a form's label ("past: I"), the word list's grouping, the words of feedback, the Data page. A rule branch an
affix takes (arb `ind`'s -na after -ū) is a memory under its lexeme (`lexeme:ind|<branch>`: the owner, 2026-11-23, a
memory per branch).

### 2. Every lexeme by contrast

A card credits a lexeme only where **the prompt decides it against the lexemes that could stand in its place, and the
answer could have held one of them.**

- Its **competitors** are the lexemes that merge onto the same word and bring the same features (arb `perf-3ms`
  beside `perf-3fs`, `perf-2ms` …; ms ∅ beside -ū, -ī, -ā, -na; a verb stem beside the other verbs). They come from
  the rules (`on`, `realises`), never from a list in code.
- **Typed answers** always contrast (the learner could have typed anything); a lexeme is credited where the prompt
  decides it. English "you wrote" does not decide -ta against -ti, so neither is credited: ADR 0085 seen from the
  other side (what the prompt does not decide, the learner may choose, and it is not credited).
- **Choice cards** credit only what their options tell apart (ADR 0132's one thing, stated as credit): an ending no
  option varies was not asked.
- **A zero lexeme** is credited only where the prompt sets it against an audible competitor (ms ∅ for "he writes"
  where "they write" is the alternative). Elsewhere it is given.
- A miss counts against the lexeme the answer put in its competitor's place, and against nothing it got right (the
  prefix and stem of a word whose ending was wrong).

### 3. What this needs (the order of work)

1. **arb's open questions that touch the model**, first the possessive suffix bringing `Definite=Cons` itself
   (packages/katantra/languages/arb/notes/rules.md, question 7), which also refuses al- with a possessive (`twice`). Done 2026-11-28: `on.complete`
   counts what the lexeme brings itself, so the suffix merges onto kitābu, which it completes.
2. **apc's tokens list lexemes** (ADR 0158 E): a converter from today's chosen values to the lexemes that bring them,
   each token proven by `realiseToken` to give the same form; the compiler derives values; the bundle format rises.
   Done 2026-11-28 (packages/katantra/languages/apc/notes/rules.md), with the owner's four rulings on apc's cuts: the compiler folds the merged
   lexemes back into the base's values, so bundles stayed byte-identical; the format rises with step 3, when what a
   learner is credited for becomes the lexemes.
   An old event's `feature:` parts map, through aliases.yaml, to the lexemes its own token wrote where that is known;
   the rest is re-learned. chg followed the same day (packages/katantra/languages/chg/notes/rules.md): its suffixes were lexemes already; they
   now say what they merge onto, its words what they require, and its unmarked cells are zeros (the nominative, the
   third person, the bare imperative), so every base has all its cells; its bundle gained paradigms and labels.
   uz followed (packages/katantra/languages/uz/notes/rules.md), as chg: its suffixes merge, its realisation rules are gone, its zeros are the
   nominative, the past's third person and the bare imperative, and its paradigms gained labels.
   fa followed (packages/katantra/languages/fa/notes/rules.md): its tokens' chosen tense became zero lexemes that choose the stem, the copula's
   negative and independent version lexemes, and its paradigms gained labels.
   hbo followed on 2026-11-29 (packages/katantra/languages/hbo/notes/rules.md): its realisation rules became lexemes (the conjugation, with the
   wayyiqtol's and weqatal's vavs; the person affixes; agreement; a noun's number and state), its stems name the
   values they hold of, and its bundle is as it was but for four wrong construct singulars no longer shipped.
   bar followed (packages/katantra/languages/bar/notes/rules.md, 2026-11-29): its realisation rules became affixes' allomorphs (a tense's or mood's
   zero and the person endings, a noun's number and a case zero, an adjective's and an article's gender and number);
   its participle is a circumfix (an allomorph's `prefix`), a defective cell an allomorph that is `none`; its units
   stayed byte-identical, and its nouns' paradigms are their number (a case zero says nothing).
   sk followed (packages/katantra/languages/sk/notes/rules.md, 2026-11-29): its realisation rules became affixes' allomorphs in their order (a case
   and number one ending by declension, an agreeing word's gender and animacy zeros, a tense's zero and the person by
   paradigm, the superlative a circumfix, the defective classes `none`); its units stayed byte-identical, and its
   pronouns still choose their values.
   grc followed (packages/katantra/languages/grc/notes/rules.md, 2026-11-29): its realisation rules became affixes' allomorphs in their order (a
   tense and mood, then the person; a case and number one ending by declension, an agreeing word's gender a zero before
   it; the comparative), chosen by the stem's class and by the ending its lemma is cited with (an allomorph's `base`,
   new: the stem a rule's `strip` leaves does not show it); the rules left take that ending off. Its units stayed
   byte-identical but for format 6's `merged`; its personal pronouns still choose their case, their number their own.
   es followed on 2026-12-01 (packages/katantra/languages/es/notes/rules.md), the last course language that inflects: its realisation rules became
   affixes' allomorphs in their order (a tense's or mood's zero, then the person's ending by a strong past's class and
   the lemma's -ar, -er or -ir; an agreeing word's gender, then its number), the tokens' every check as before; its
   lessons introduce the lexemes in place of the feature values, and its pronouns but lo and le still choose theirs.
3. **A typed word read back as lexemes**: the bundle's paradigm keyed by the lexemes merged, not by cell, so the
   device looks a word up and never realises (Rules notes). Credit and misses per lexeme; feedback names the lexeme
   that stood in another's place, and a word that breaks an `on` condition says which.
   Begun 2026-11-29 (bundle format 6): a token's base lists the lexemes merged into it (`merged`, zero ones included),
   the lexicon says what each paradigm cell is made of (`merges`), a prefix ships `at: before`; a grade's another-form
   pair carries the lexemes that differ (`AlignOp.lexemes`; conformance grade/paradigm/lexemes-that-differ), and
   feedback names them by gloss ("-na: we in place of -t: I", `lexemeSwaps`). A homograph's readings are all its
   lexemes (shrebt is perf-1sg and perf-2ms): the pairing takes the competitor of each typed lexeme. A typed word in
   another form misses only the lexemes that differ and the values they bring that the typed ones do not (the stem
   and the tense of shrebna for sherbo stay right). Still to do: a broken `on`.
   **Lexemes the only parts** (2026-11-29, bundle format 9: 8 was taken by the tracks, ADR 0162; the owner: "feature values shouldn't exist, except as a
   way to indicate which lexeme can/need to merge with which other ones"). In every language that merges (apc, chg,
   uz, fa, hbo, bar, sk, grc) no feature value is a part, a node introduces none (`curriculum.feature-value`), and a
   sentence's parts are its lexemes and those merged into its bases:
   - **Heard by contrast.** A zero merged into a word is a part unless no one can hear it there: the compiler has
     @nabu/core make the word with each of the zero's values changed for another, and where every word so made is
     the word itself (bar's case on a noun: Hund in every case) the zero is `silent` on that base, given. hbo's
     qatal against the yiqtol, a noun's singular against its plural, the jussive (whose cells name no person, so no
     other value makes a word of it) are heard.
   - **Taught where the course taught their values.** A merged lexeme is a part from the node that introduces it,
     as a value was: before, it is how the word is written (sk's genitive in zo Slovenska, met in unit 2, taught in
     unit 10). Each was introduced by the first lesson, at or after the one that introduced the value that marks it
     out (the value the fewest lexemes bring: the jussive's Mood=Jus, not the Aspect=Imp it shares), whose sentences
     use it; one whose values no lesson taught (apc's persons), by its first use. A heard merged lexeme no node
     introduces is `curriculum.never-introduced`.
   - **i+1 counts what writes something.** A zero comes in beside the lexemes that write in its place, which are
     counted; a zero is not. Four sentences were reordered within their lessons (sk), and bar's 3sg -t is taught with
     sein, after the greeting Wia geat's? met whole.
   - **A zero is never scheduled alone.** The bundle marks it (`zero`): credited where a card shows it, no skill
     asked of it (`skillsAsked`), never due (`askable`), met for a sentence to be shown (the planner's i+1, as the
     compiler's), and no tile of a word-parts card. Contrast cards (step 4) will ask zeros beside their competitors.
   - **What reads them.** Credit (typed and spoken words, a blank, a form question) reads a token's lexemes with the
     heard ones merged into it (core `partIdsOf`; a blank those its sentence teaches, `wordLexemesOf`); a card about
     a word's letters (its spelling, marks, reading) credits the lexemes it writes; the word-parts cards lay a merged word out as its lexemes (no form
     name), ask a word only where its sentence teaches every lexeme it carries, and offer lexemes beside it, a named
     one first; the word list's rules and forms list the affixes met (`ruleEntries`, kind `lexeme`). Paradigms keep
     every cell the tokens make (no cell waits for a value to be taught). aliases.yaml maps each old id that had
     become feature values to the lexemes that bring them in its own item. A log's `feature:` parts from before are
     left as they are: nothing plans or schedules them again.
   yue, lzh and tok merge too (2026-12-01; packages/katantra/languages/yue/notes/rules.md, lzh.md, tok.md): none inflects, so each states
   `requires: {}` (no category requires anything), and yue's 哋 says it merges onto a pronoun; their bundles stayed
   byte-identical. With es (step 2), every course language now merges.
4. **Cards from competitors**: a gap-fill asks which lexeme goes in a place, its distractors that place's
   competitors; the word-parts cards pick and build lexemes. The gloss dialog shows a word's lexemes, ∅ where a zero
   stands, and can give a Leipzig line from their glosses.
   Begun 2026-12-01: a gap-fill's form question about a word made by merging lexemes asks one place of it where it
   can (`GapFill.place`): its other options are forms the course writes in the unit or earlier (ADR 0050: adding a
   unit never changes earlier lessons, and nothing untaught is offered), each the answer's word with that merged
   lexeme alone traded for a competitor, one option a form; it credits that lexeme alone, a zero too where audible
   competitors stand beside it (bar's I beside mi and mir, uz men beside meni). A mistake on it is asked again at that
   place. Where the course writes no two competitors there, the card is the attested forms' question as before (apc,
   hbo, chg, fa, uz in their first lessons); a competitor the paradigm has and no sentence writes is not offered yet.
   The gloss dialog lists a tapped word's lexemes when it is made by merging (core `mergedParts`): its own word as the
   course writes it, then each lexeme merged with it in the word's order, an affix by its gloss, ∅ for a zero (tengo:
   tener + ∅ the present + -o I; hbo הַגָּן: הַ + גַּן + ∅ one). The Leipzig line waited for a table of UD values to the
   Leipzig Glossing Rules' abbreviations, whose choices (the Spanish imperfect as IPFV or PST.IPFV, a finite verb's
   unmarked values) are the owner's: [ADR 0164](0164-gloss-labels-and-unimorph.md) (accepted 2026-12-01) set it, and
   the line, built since (core `leipzigLine`), replaced this list of parts in the dialog.
5. **The planner and the simulation re-tuned**: affixes are in nearly every sentence and will dominate exposure and
   what is due unless the review weighs it (`CALIBRATION_WEIGHT`, the golden files, against test/simulation.test.ts).
   Begun with step 3's parts: zeros are never scheduled alone, which keeps every course's simulation in its band.
   Then es the same way.

## Consequences

- What a card credits becomes exact: a word typed with the right stem and the wrong ending credits the stem and
  misses only the ending; a learner who never met -ūna gets no credit for ms ∅.
- The learner's record is per lexeme and per branch, as the rules are; there is no second, abstract account to keep
  in step.
- Competitors must be computable for every place a lexeme stands. Where the rules are incomplete (a language not yet
  converted), nothing is credited by contrast until they are, and today's credit stands.
- Logs from before the switch lose what cannot be mapped to a lexeme; with no real learners yet, that is cheap now
  and dear later.
