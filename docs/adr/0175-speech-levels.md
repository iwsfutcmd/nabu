# 0175. Speech levels: Javanese's four, every sentence in the levels it is said in, and the prompt that names them

- Status: Accepted (the owner, 2026-12-14: "accept both")
- Date: 2026-12-13
- Builds on: [ADR 0145](0145-lexical-model.md) (concepts and scopes: "all Javanese register is at the concept
  level"), [ADR 0147](0147-underspecification.md) (a tag names what the answer must say and the prompt leaves
  open; register among them), [ADR 0148](0148-projections-and-misses.md) (the `scope` label)
- The owner asked for a Javanese course with "support for all registers" ([ADR 0174](0174-javanese.md)).

## Context

Every Javanese sentence is said in a speech level (unggah-ungguh), chosen by who speaks to whom and of whom. The
schools and the grammars (Wedhawati et al. 2001, the Balai Bahasa's reference grammar) teach four:

- **ngoko lugu**, plain: to family, close friends, those younger;
- **ngoko alus**, plain with honorifics for the one spoken to: to someone close who is respected (Panjenengan
  wis kondur?, "Have you come home?": kondur, the krama inggil of mulih);
- **krama lugu**, polite: to those older or less familiar, with no honorifics for them (Sampéyan badhé kesah
  dhateng pundi?);
- **krama alus**, polite with honorifics: to elders, teachers, strangers one respects (Panjenengan badhé tindak
  dhateng pundi?), the speaker humbling their own acts toward them (kula badhé matur, "I want to say [to you]").

A word belongs to a level, or to none: mangan (ngoko), nedha (krama), dhahar (krama inggil) all mean "eat"; omah,
griya, dalem "house"; aku, kula "I"; -é, -ipun "the, his"; di-, dipun- (the passive). Most words have no level and
are said in all four (buku, kopi, Jogja). ADR 0145 decided how a lexicon holds this: a word of a level is a lexeme of
its own, linked to its counterparts by a concept (`concept:eat`), and the level is where it is said, a scope.

## Decision (proposed)

**1. A language declares its speech levels and where each word is said.**

- language.yaml's `registers` lists the levels (jv: `ngoko-lugu`, `ngoko-alus`, `krama-lugu`, `krama-alus`).
- A word's level is UD's lexical feature `Polite` on its lexeme (`Infm` ngoko, `Form` krama, `Elev` krama inggil,
  `Humb` krama andhap), stored where the word has one; a word with none is said everywhere.
- language.yaml's `scopes` says where each value is said (a new optional key of schemas/language.schema.json):
  Infm in the ngoko levels, Form in the krama levels, Elev and Humb in all four (someone spoken about is honoured
  in every level: the owner's answers, below). A lexeme's scope is derived from its feature, never stored (store
  little, derive much), but where the lexeme says otherwise: panjenengan ("you", krama inggil) is said in the alus
  levels alone, its entry's `scope`.
- A concept links a word to its counterparts in the other levels (ADR 0145: `concept:eat`), so a reviewer, the
  Data page and feedback can find them. It has no learning state.
- A bound lexeme of a level states its own `scope` (`registers`): -é, -ku, -mu, di-, dak- and kok- are said in the
  ngoko levels, -ipun and dipun- in the krama ones.
- **A word is said where every lexeme it is made of is said.** Lexemes said in no level in common make no word: the
  merge refuses them (core `assess`, the error `scope`), as it refuses a lexeme whose `on` its host fails. So a cell
  takes the first merge that makes a word, and has no form where none does. ulam (krama) is ulamipun in the definite,
  never ulamé, and has no -ku or -mu: krama says ulam kula, a word apart. maos is dipunwaos in the passive, never
  diwaos, and dak- and kok- make none of its cells: krama says kula waos. Krama inggil, said in ngoko too, takes
  the ngoko affixes there (socané, didhahar). A lexeme said everywhere constrains nothing. Vectors:
  packages/katantra/vectors/realise-jv.json (`noun/e/krama-noun`, `verb/dak/krama-verb` and the like).

**2. Every sentence is in the levels it is said in.**

- A sentence carries a `{register: …}` tag for each level its text is right in (ADR 0147's tags). A course writes a
  line's meaning once and the generator writes it in each level the line is for; where two levels say it alike, it
  is one sentence tagged with both; a sentence right in all four carries no tag.
- Ngoko alus is ngoko but for honour to the one spoken to, so a line written for the unit's own levels (ngoko
  lugu, krama lugu, krama alus) is taken for ngoko alus too where it reads there as in ngoko lugu and says every
  word there. Someone honoured who is spoken about (bapak, ibu, simbah, guru, pak, bu, or a pronoun marked so) is
  honoured in every level: their acts and things take krama inggil in ngoko lugu as well (Bapakku lagi dhahar,
  Simbah wis sepuh, never tuwa), so such a line is often one sentence for both ngoko levels. Of 1,705 sentences,
  1,212 are tagged with two levels, 476 with one and 17 with none.
- A story line says the level its speaker uses to its listener (`register` on the line, a new optional key of the
  course schema): Budi greets Bu Wulan in krama alus, she answers in krama lugu, he turns to Sari in ngoko.
- **The compiler checks the words against the tags** (`register.scope`, an error, where a language states
  `scopes`): no word of a sentence or story line is said outside a level it is tagged with (aku in a krama
  sentence, nedha in a ngoko one). It cannot tell whom a krama inggil word honours (a word's level does not say):
  that a ngoko lugu or krama lugu sentence honours no one spoken to is the generator's to keep, and a reviewer's to
  check.

**3. The prompt names the levels the answer is in.** Where the course teaches more than one register (the
manifest's `registers`) and a sentence is not right in all of them, a card whose answer writes the sentence's words
from a prompt in the learner's own language shows its levels beside the persons tags (ADR 0056): a translation into
Javanese, typed or from a word bank; completing one; a gap-fill (under its hint); a transform (ADR 0171); a gate's
production (ADR 0173). Core's `promptRegisters` gives them, in the course's order; the exercise carries them as
`registers`. Each level is named by the UI catalog (`player.register.<id>`), several as one tag joined by "or" in
the UI's language (`Intl.ListFormat`, disjunction): "ngoko lugu or ngoko alus". Never on a card whose answer is in
the learner's own language (there every rendering is right, ADR 0147), nor on one that asks a word's reading or
marks (the sentence shows its level). The accept set holds only the level's own sentence, since each level's
sentence is a sentence of its own. The AI judge is told every level a sentence is tagged with.

The tag names the level, not a situation, against ADR 0147's "tags name the situation": in Javanese the situation
does not fix the level (one family speaks to its grandmother in krama alus, another in ngoko alus), and the levels'
names are what every book and school teaches (the catalog's descriptions say the situation, for translators).

**4. A word of another level is the `scope` label** (ADR 0148: defined, never produced until now). Where a typed
word is a counterpart of the expected word (another lexeme of its concept, in another level: mangan for nedha;
dituku for dipuntumbas, a word one of whose lexemes is), the grade labels it `scope`, not `lexical`: the right
meaning in another way of speaking, and feedback says so with the pair ("Right meaning, another way of speaking:
nedha, not mangan."). The answer is still wrong (WRONG, never WRONG_WORD: the judge may be asked, and the label
waits for it as lexical does); credit misses the expected lexeme. A counterpart is never an attempt at the expected
word, so no "another sound" is said of it.

- An affix of one level has its counterpart too: -é and -ipun share `concept:definite`, di- and dipun-
  `concept:passive`. A typed word that is the expected word's own form, made with a counterpart in place of one of
  its lexemes, is `scope` as well: kopiné (ngoko -é) for kopinipun (krama -ipun). Credit then misses only the lexemes
  that differ (-ipun), and the noun is right. The grade carries the lexemes that differ on its pair, as it does for
  another form.
- So is a form said in no level, which the merge never makes (decision 1): ulamé (krama ulam with ngoko -é) for
  ulamipun, omahipun for omahé, diwaos for dipunwaos, dipunwaca for diwaca. A learner mixing levels builds exactly
  these, so grading must know them as the word's own form made with those lexemes, or it would call them another
  sound. The compiler asks core for them (`RealiseOptions.unsaid`: a cell made only of lexemes said in no level in
  common, `mergeFor`'s first such set) and ships each lexeme's as its `mixed` (per cell, the lexemes merged and the
  form in each orthography; bundle format 17); `paradigmWords` gives them to grading beside the paradigm's forms, and
  nothing shows them (no paradigm table, gloss dialog or principal part).
- A bundle lexeme ships its `concept` (bundle format 16); `createGrader` passes the course's concepts to `grade`
  (`GradeOptions.concepts`); a course whose lexicon links none grades as before. Vectors: conformance/grade.json
  `grade/labels/jv-*` (`jv-scope-affix`, `jv-scope-prefix`: a form made with a counterpart; `jv-scope-mixed`,
  `jv-scope-mixed-prefix`: one said in no level, known from `mixed`), packages/katantra/vectors/realise-jv.json `realise/jv/unsaid/*`.

## Consequences

- jv is the first course with speech levels; its 1,705 sentences, 847 gate sentences and 155 story lines are tagged
  by the generator.
  es, fa and uz keep their `register` tags as style notes, unshown (their courses teach no `registers`); apc's one
  register is never shown.
- A level is a scope, never a dimension (ADR 0145): no lexeme brings it, and no card asks it alone. It only keeps
  apart lexemes said in no level in common (decision 1): a paradigm and the gloss dialog's forms hold no form said in
  no level (ulamé, diwaos); grading knows them only as what a learner mixing levels builds (`mixed`, decision 4). The words of each level are learned as lexemes (nedha and
  dhahar each), and the levels are learned through the sentences that use them.
- The honouring a verb takes from its subject (dhahar for Bapak) is head-marking by concept since 2026-12-13
  (`marksOnly` on language.yaml's `phrase`: the head takes its base's counterpart of the same concept;
  [ADR 0174](0174-javanese.md), answer 6), read by the composer ([ADR 0171](0171-composed-sentences.md)) and never a
  check on authored sentences: the humbling a speaker takes (nedha for kula in krama alus) is not modelled. Not
  modelled either: krama madya and the other levels some grammars count (krama désa, basa kedhaton). The card that
  asks for the same sentence in another level is built (`level-change`, question 5 there).

## Questions for the owner

1. The four levels and their lines: krama lugu with no krama inggil at all (Sampéyan nedha), as the course writes
   it, or with krama inggil for the one spoken to (as some grammars allow)?
2. The prompt's wording for each level (catalog messages, REVIEW): the level's name alone, as built, or a situation
   beside it ("ngoko lugu, as to a friend")?
3. A card that gives a sentence in one level and asks for it in another ("say it to your teacher") is the exercise
   Javanese schools set most: wanted as a template of its own?

## The owner's answers (2026-12-13)

1. Krama lugu and krama inggil: "I'm not sure, check the references?" The references agree, and they settle more
   than was asked:
   - **Krama lugu has no krama inggil for the one spoken to.** Errington (1988, pp. 101-102) distinguishes krama
     with honorifics for the addressee (mudhakrama, the course's krama alus) from krama without them (kramantara,
     krama lugu), and ngoko with them (antyabasa, ngoko alus). The course wrote krama lugu so (Sampéyan nedha), and
     still does.
   - **Krama inggil for someone spoken about is said in every level.** Errington (1988, p. 89) and Horne (1961,
     § 14.10) both state that honorifics for a respected person who is talked about are used whether the speaker
     speaks ngoko or krama, and krama andhap for one's acts toward such a person likewise. What sets the alus levels
     apart is honour for the one spoken to. So decision 1's scopes changed: Elev and Humb are said in all four
     levels; panjenengan ("you") stays the alus levels' (its entry's `scope`); the third person's panjenengané is
     ngoko's and panjenenganipun krama's. The generator honours someone spoken about (bapak, ibu, simbah, guru …, not
     as a vocative) in every level, and the one spoken to in the alus levels alone: Bapakku lagi dhahar is ngoko
     lugu as well as ngoko alus. Whether one's own family is honoured before an addressee of higher standing (a
     courtesy some speakers keep: nedha, not dhahar, of one's own father to a superior) is not modelled (REVIEW).
   Amended 2026-12-14 (the owner: "honour: fix it"): it is, in krama alus (the generator's `own_family`: a line that
   honours only the speaker's own, bapak kula, gives them krama there: bapak kula saweg nedha); whether krama lugu and
   ngoko alus keep the honour is REVIEW (the course keeps it). The speaker humbles their own act toward someone
   honoured with krama andhap (matur, sowan, ngaturi) in every level, and the one spoken to is honoured in the alus
   levels (panjenengan … dhahar), in written and composed sentences alike (ADR 0174, the answers of 2026-12-14).
2. The prompt: "Mix them up. Start with level alone, then transition into situations (as to teach when to use which
   level)." Built: a course names situations that call for each level it teaches (course.yaml `situations`: id and
   register, shipped in the manifest; jv's eight are drafts, REVIEW: to a friend, to your younger brother or sister,
   ngoko lugu; to your older brother or sister, to an older friend you are close to, ngoko alus; to a stranger your
   own age, to a seller at the market, krama lugu; to your teacher, to your grandmother or grandfather, krama alus),
   and a unit says how its prompts name the level (`registerPrompt`: `level`, the default; `mixed`; `situation`).
   jv's generator sets it by place: the level in u01-u04 and cf01-cf04, either (by the sentence) in u05-u09 and
   cf05-cf12, a situation from u10 and in cv01-cv12. Core `promptLevel` picks the situation among those calling for
   a level the sentence is right in, seeded by the sentence's id (the same on every device and visit), and an
   exercise carries it as `situation` beside `registers`; the note under the prompt names it in the level's place
   (`player.situation.<id>`) and, once the card is answered, the level beside it (`player.situation.level`: "to your
   teacher: krama alus"). A situation the course names and no message does is shown by its id. The situation is
   picked by level, not by the line: a line that says "Bu" to a teacher may be asked "to your grandmother or
   grandfather" (REVIEW). The compiler's `course.situation` stops a situation of a register the course does not teach
   and a unit naming situations in a course with none. Bundle format 18.
3. The level card: wanted (ADR 0174, question 5: "yes, that's a great idea"). Built: `level-change` (ADR 0174's
   answers say how it finds a sentence's other levels and what it credits).
