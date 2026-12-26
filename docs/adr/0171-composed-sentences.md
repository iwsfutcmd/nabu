# 0171. Sentences composed by the rules, and two cards that ask them

- Status: Accepted (the owner, 2026-12-14); its amendment of 2026-12-14 (another lexeme in a noun's place) accepted for
  every course on 2026-12-15 (issue #34; Rulings of 2026-12-15, at the end)
- Amended by [0183](0183-binding-guard-first-person.md) (Proposed, 2026-12-20, issue #307): the binding guard of #104
  is the first person's, by person alone; a second person is never refused
- Amended by [0184](0184-lexical-swap-sample-rule.md) (2026-12-20, issue #135): a release keeps lexical
  swaps with at least 20 read as still composed, stale entries dropped, rejections kept and blocking
- Amended by [0186](0186-valency-frames.md) (2026-12-20, issue #161): a lexeme's valency frame blocks a swap
  that breaks its grammar and marks one that breaks only its sense (`absurd`, shipped with a note)
- Amendment of 2026-12-22 (Proposed, issue #560): lines with a preposition compose in es and apc; what the composer
  passes over is reported (at the end)
- Amendment of 2026-12-23 (Proposed, issue #588): a noun that nothing determines is swapped only within its class
  (at the end)
- Date: 2026-12-08
- The owner asked for recombination: cards on sentences no one wrote, made by the rules, "chg first". Their rulings
  (2026-12-03 to 2026-12-08): glosses stand in for a composed sentence's English; an absurd but grammatical sentence
  is welcome, marked (later); audio is never a blocker; both card kinds are wanted; one merge across words; chg is
  pro-drop.
- Built 2026-12-08 for chg (`composed: true`), and since for jv ([ADR 0174](0174-javanese.md), answer 6); every
  composed sentence is a draft no person has read. The amendment's `lexicalSwaps` is built (chg: `NOUN`, one each).

## Context

A course teaches lexemes and the rules that merge them (ADR 0158, 0159), but every sentence a learner meets was
written by hand. A learner who knows bar- "go", the past and every person ending has met only the persons the
authored sentences happen to use. The phrase merge (packages/katantra/languages/chg/notes/phrases.md: a subject merges onto its verb or
predicate, the head marking its person) can make the others: swap the subject, and core makes the verb or the copula
again. `nabu compose` (nabu/compose.py, core `swapsAt` and `phraseVariants`) has listed those sentences since
2026-12-07, with what each needs untaught at its sentence's place.

## Decision

**1. The compiler composes sentences and ships them in the bundle (format 13).**

- A course switches it on with `composed: true` (course.yaml; the manifest's `composed`). The compiler composes
  every sentence of every unit (`nabu.compiler.composed.compose_into`), each swap core proposes, and compiles each
  one through the same `compile_form` as an authored sentence: its unchanged words are the source's own tokens, a
  changed word the course already writes is that token, any other a token built from the lexemes core put in,
  its pieces parted by core `token-morphs` where core can part them.
- A composed sentence ships (a unit's `composed`: id `<source>.c<n>-<lexeme>`, `from`, `node`, `swap`, per
  orthography `text`, `reverse` and the indexes of the `changed` tokens, `parts`, provenance
  `generated:compose@1`, draft) only where every orthography composes it, no authored sentence has its text, no
  lexeme it needs is untaught at its source's place, and its own accept set takes its text. Its accept set is
  `phraseVariants`' (pro-drop, an unmarked plural), so it takes what the course's own sentences take.
- Release builds keep a composed sentence wherever they keep the sentence it was made from, though no person has
  read it (the owner, 2026-12-08: "it's ok to teach composed sentences at this point. we're still very alpha").

**2. Two cards, each a sentence template made from the source sentence.**

- `transform` shows the source sentence, what it means and the word to change marked, then what it is now about
  (the lexeme put in, by its gloss: `distinctGloss` gives the full gloss where two lexemes share a card gloss,
  sän and siz). The learner types the composed sentence. It asks only what the change makes: the lexemes of the
  changed tokens (those merged into a base too, ADR 0159), of what the sentence teaches; the rest is given.
- `compose-gloss` shows the composed sentence's words by their glosses in its order and direction (the Leipzig
  line's pieces: a meaning, a bound lexeme's label, joined by - or = for a clitic, ADR 0164), standing in for a
  translation the course cannot write. The learner types the sentence; it is credited word by word as a typed
  translation is.
  Interlinear slots (issue 114): each word is a column, an empty box in the sentence's order and direction over
  that word's glosses in theirs, so the boxes say where the sentence starts and how many words it has, which a row
  of Latin glosses under an Arabic-script sentence could not. Once answered, each box shows its word.
- Both are production (`facet: produce`), typed, graded by the composed sentence's accept set. Neither has a clip
  (a composed sentence has none; the source's would give nothing away but would say another sentence).
  `courseExclusions` rules both out where the course has not switched composition on (`composedExclusions`).
- Card ids name the composed sentence (`transform:<composed id>`); events carry it as `exercise.composed`.

**3. Where -mu stands is rule data, checked against Schluessel (the owner asked, 2026-12-08).** On a predicate
chg's question -mu stands after the copula's first person and before its second (-män-mu, -miz-mu; -mu-sän, -mu-siz,
-mu-sizlär: S 4.3.4, p. 21), and takes the place of -dur (u mullāmu, never mullā·durmu: S 4.2); on a verb it comes
last, after the person and -lar (köräsizmu, yediŋlarmu: S 5.2.3, 6.3.3, 15.3). This is the lexemes' `on.outside` and
`dur`'s `on.lacks`, which may now name a lexeme as `outside` does (packages/katantra/vectors/realise-merge.json
`realise/merge/lacks-lexeme`); the composer needs them where it makes a word the course does not write. The check
corrected three authored sentences: kätämusän and külämusiz (cf04) are kätäsänmu and küläsizmu, and siz kimmusiz
(cf02) is siz kimsiz, since a question with a question word has no -mu (S 5.7).

## Consequences

- chg ships some 1,270 composed sentences from about 900 authored ones. Composing a token core cannot part leaves it
  whole (its lexemes folded into its base, as apc's are), so its Leipzig line stands whole.
- The planner chooses the cards as it chooses any sentence template (prior and novelty); nothing in the planner
  knows they are composed. A course that switches composition on changes its lessons and its golden files.
- Not built: composed English (glosses stand in), marking absurd sentences, swaps of words other than a subject or a
  listed part of speech (the amendment below), a card that asks a word breaking an `on` condition, review of composed
  sentences in the review workspace.

## Amendment: another lexeme in a noun's place (2026-12-14; accepted 2026-12-15)

The owner asked to keep going after accepting the ADR (2026-12-14); the next swap is lexical, not grammatical. A course
may list parts of speech whose words the composer also gives another lexeme (`lexicalSwaps: {pos, each}` in
course.yaml; chg lists `NOUN`, one each): män pičaqni ačamän "I open the knife" becomes män inini ačamän, the -ni kept
and made again by the merge on the new stem.

- Core decides what may stand there (`putsAt`, core-cli `phrase-puts`; packages/katantra/vectors/realise-chg-phrases.json
  `phrase-puts/…`): a lexeme of the same part of speech, the same values of its own (a noun's stored gender, a pronoun's
  person), another gloss, which the one merge accepts with the word's merged lexemes kept. Nothing in Python realises.
- The pipeline chooses which lexemes a word tries (`nabu.compose.candidates`): those of the part of speech the
  sentence's place has taught, never closed-class, a zero or the word's own, in an order fixed by a hash of the
  sentence, the word and the lexeme (the same in every build and orthography, no lexeme favoured everywhere); it asks
  core about four times `each` and keeps the first `each` core accepts.
- Meaning is not checked: an absurd sentence is welcome (the owner, 2026-12-07). Valency is not stated in the rules, so
  no course should list verbs yet; nouns can still make an ungrammatical line where a construction's noun is fixed (a
  light verb's noun: riwāyat qil- "tell" given another noun: siŋil qildilar) or where a clitic's `on` admits a host it should not (the
  ezafe on a Turkic noun: aṭ-i kahf). Both are the rules' to state, never the composer's to special-case: REVIEW.
  The same day (the owner: "ezafe constructions may have to be seen as atomic, as they're likely frozen in chg … Same
  with light verb construction"): a light verb (šukr qïl-) and a set ezafe phrase (dargāh-i ḥaqq) are phrase lexemes
  (ADR 0170), so their words are the phrase's and never swapped, and `putsAt` puts no phrase in; a phrase may list an
  affix beside a word (the ezafe after the first word's nominative), which joins it (core `phraseWords`), so the case
  goes to the last word; a token of a phrase is realised as its word in a phrase (`realisePhrase`), so a sentence with
  one is composed. A bound lexeme whose hosts the rules cannot yet tell apart is listed in `lexicalSwaps.attested`
  (chg: the ezafe): a word carrying it takes only a lexeme the course writes with it. The productive ezafe (ḥażrat-i +
  a name) stays free (packages/katantra/languages/chg/notes/rules.md).
- The composer now also leaves out a sentence that says what a gate sentence says (ADR 0173 `gate.seen`, the same
  comparison: `nabu.compiler.gates.gate_texts`, `says`); with nouns swapped, some would.
- The transformation card marks the word to change at a place the composed sentence changed, where its lexeme
  stands more than once.
- A transformation types only what its change makes and is given the rest, as a word built from its parts is (ADR
  0152): the planner treats both alike (`PART_TYPED`). Neither takes a sentence's typing slot; both wait while a
  sentence could still take one, and they share one slot of their own a session. With nouns swapped, nearly every
  sentence had a transformation bringing in a new noun. Transformations then took the typing slots (a simulated month
  of chg: 45 of them, no typed translation, no gate card). With the change: 9, and five gates.

## Rulings of 2026-12-15 (the owner, issue #34, questions 3 and 5)

- **Noun swaps for every course** (answer A): a course switches `lexicalSwaps` on as part of its composed stage, after
  its phrase statement (without one nothing composes: es, sk and yue gave 0 sentences in a trial), once a sample of its
  swaps has been read and what they show cannot be made is stated in its rules (yue: which classifier a noun takes,
  before 一隻貓 can become 一本書 and never 一隻書). Nouns only, one each, as chg; verbs wait for valency.
- **Releases, by kind** (answer C, replacing the ruling of 2026-12-08 for noun swaps): a composed sentence whose swap is
  grammatical (a subject, its head made again) ships with its reviewed source sentence, unread; one whose swap is
  lexical ships only once a read sample of that course's noun swaps has been signed off. Built (issue #103, bundle
  format 22): a composed sentence's `swap.kind` is `grammatical` (core `swapsAt`) or `lexical` (`putsAt`); the sample
  is courses/<id>/composed-review.yaml (schemas/composed-review.schema.json), which `nabu review apply` writes from
  sign-offs of kind `composed` (each pins the sha256 of core `composedSignoffText`: id, source, swap, forms, levels;
  `nabu review sample` prints a spread of lexical swaps to read and writes their sign-offs). `release` keeps a
  course's lexical swaps while the sample signs off at least one lexical swap and every sentence it names is still
  composed as it was read; how large a sample must be is not ruled (one is enough, for now). Superseded by ADR 0184
  (2026-12-20): twenty, stale entries dropped, rejections kept.
- Two composer faults the explainer found: a noun swap that gives a word the noun the sentence already has (*ini ini
  tilädi* from *ini pičaq tilädi*), and a subject swap onto the object's person where a reflexive must stand (*sän sän
  učun käläsän* from *män sän učun kälämän*: *özüŋ učun*). Rules data, never a special case in the composer.
  Fixed (issue #104) in core's general mechanism: `putsAt` puts in no lexeme another word of the phrase writes, and
  `swapsAt` puts in no first or second person (UD Person 1, 2) of the person and number of a personal pronoun no head
  marks in the phrase (an object, a postposition's complement) unless the base had them already; a third person names
  anyone (*ular ular bilä kätädurlar* stays). The phrase stands for the clause: until language.yaml states binding and
  clauses, a pronoun of another clause that no head marks also counts (one chg sentence lost, *män munda, ammā män
  anda·män*). In chg's `nabu compose`, 31 noun swaps that repeated a noun took another noun, and 9 subject swaps were
  dropped (8 bindings, every one beside its subject: the course has none apart, which a vector pins; and the one
  across clauses); jv unchanged (packages/katantra/vectors/realise-chg-phrases.json).

## Amendment: clauses and binding in the phrase statement (2026-12-17, Proposed; issue #118)

The fix of #104 let the phrase stand for the clause, so a first or second person was refused wherever a personal pronoun
of its person and number stood unmarked anywhere in the sentence, other clauses included (*män munda, ammā ul anda·dur*
never gave *…, ammā män anda·män*). Two statements join a part of speech's `phrase` role in language.yaml, beside `on`
and `realises` (what a word of that part of speech does in a phrase; no rule beside `on`, nothing course-specific in
core):

- `clause`: a lexeme of it joins clauses (a conjunction: chg *ammā*, *kim*; the bound *-ke* after a verb of saying),
  so the word it stands in ends a clause and the next word begins another. `true`, or `{lacks: [...]}` (as `on.lacks`:
  a lexeme the word must not have, a feature the lexeme must not have) for those of the part of speech that join words,
  not clauses, or where a place cannot tell (chg *wa* and *taqi* "and" join words and clauses both, Eckmann 1966 §137,
  §164; left out, a clause they join is not split, which only refuses more). Core `clausesOf`: a language that states none has one
  clause a phrase. A clause is read by place, since the merge joins no object or complement to its verb yet: a
  sentence-initial subordinator (*agar sän kälsäŋ, män kälämän*) leaves its clause and the next together, which only
  refuses more.
- `binding: {reflexive}`: a pronoun of it is free in its clause; where its clause's subject is its referent, the
  reflexive stands (the word with these values: chg *öz*, UD Reflex=Yes). Core `swapsAt` then reads the binding domain
  as the swapped word's clause: a first or second person is refused only where a personal pronoun of that part of
  speech, unmarked, in the same clause has its person and number. Unstated, every personal pronoun of the phrase counts
  and the reflexive is UD Reflex=Yes, as before: no other course's composed sentences move.

A phrase with a reflexive anywhere is still not swapped: a Turkic reflexive may take its antecedent from a clause
above (long-distance *öz*), which the merge does not join. chg states both (REVIEW): *män munda, ammā män anda·män*
composes again, the eight bindings beside their subjects stay refused (packages/katantra/vectors/realise-chg-phrases.json, a
vector across clauses and one with the pronoun in the second clause).

Note (2026-12-20, issue #442; the owner's way 1, an implementation note that changes no statement above): a conjunction
whose token states `head` and `rel: cc` is read as UD reads it, whatever its role's `clause` says. A cc attaches to the
conjunct after it, so it joins clauses where that conjunct is a predicate (a VERB or AUX, a word with a copula among
its lexemes, or a word with an `nsubj` or `cop` dependent) and words where it is not. With no head stated the role
decides, as above, so #118's choice stands wherever no token places the conjunction. chg's CCONJ role states
`on: {rel: cc, at: before}` (any host: a cc attaches to a conjunct of any category), so the merge takes the relation;
it marks nothing, so `findHeads` never finds one and tokens state it. chg marks its clause-joining wa and taqi so
(Eckmann 1966 §137a, §164; REVIEW).

## Ruling of 2026-12-20: what agrees with a swapped subject (the owner, issues #453 and #318)

A swapped subject remakes its head, and now what agrees with the phrase that changed: core `realisePhrase` takes
`remake` in a swap (`swapsAt`, `putsAt`), and a word whose lexemes bring another value of a feature it `agrees` in than
its host's phrase now has gives them up and is merged again with the host's (sk *ja som brat* → *my sme bratia*), as a
head's lexemes are for what it `marks`. A value its base has of itself (a noun's gender) or its token chooses is not
remade, so the swap is refused there. An authored sentence is realised without `remake`, so the compiler still reports
an agreement slip (`twice`).

The owner's ruling on #453 (option 2): a predicate noun takes its subject's number too, unless it names a group (es
*familia*, sk *rodina*), which keeps its own (*somos familia*, *sme rodina*). The group is a class of meaning in the
lexicon, never a list in code: it is one of a language's semantic classes (ADR 0186, language.yaml `semanticClasses`),
its nouns state it (`semantic: [group]`), and a phrase role reads it off the word that merges (`on.semantic`,
`on.notSemantic`). es and sk state the predicate as `xcomp` of the copula, agreeing in number unless
`notSemantic: group`; another host for the class agrees in nothing. The predicate's relation is stated on its tokens (as sk did, #86), in es so far only
where a pronoun subject says who. Every class, marking and role is REVIEW. es's predicate gender waits on its pronouns'
gender (#465). The other composing courses whose predicates do not depend on the copula (apc and hbo, where the
predicate heads its clause; grc's `amod` on the subject) take `remake` with no change of statement.

## Amendment of 2026-12-22 (Proposed): lines with a preposition, and what is passed over (issue #560)

The composer swaps nothing in a line core cannot realise as it is written, and said nothing of the lines it left. es and
apc stated `case` on their prepositions with no phrase role for it, so every such line was left. Both now have an `ADP`
role (`rel: case`, before its host, no agreement; Kline 2022, p. 50, for apc; REVIEW), apc a `DET` role too, for Arabizi's
article, a word apart. `nabu compose` now ends with how many lines core refuses in each orthography, and why.

Reading the new sentences showed five ways a line with a preposition went wrong, each settled in the rules:

- A word with a `case` word of its own is no head's dependent by agreement (`findHeads`): *Daniel va a ir con él* has
  Daniel for its subject, never él.
  So too sk *Lucka je ako Samko*, Lucka is like Samko: *ako* is Samko's `case`, so Lucka is the subject, where ADR 0190
  left both nouns open.
- es's subject role takes a verb that says one person and not which (*yo iría*), with no `drop`. Such a verb had been
  passed over, and the next one in the line took its subject (*Ellos iría con ustedes, pero hoy trabajan*).
- A clitic pronoun (a `PRON` lexeme with `on`) is no subject by agreement, so es me and te can store their person. The
  first-person guard (ADR 0183) now sees them: no *nosotros me levantamos*, which had shipped.
- `on.fits`: a value a word has of its own must be its host's. es al and del store the gender and number of the article
  they hold, so no feminine noun is put after one.
- An orthography profile's `writing.never`: two words it never writes side by side (es *de el*, written del). The
  composer makes no sentence that would.

A lexeme written as a word of its own brings what it `realises` (Arabizi *el* its Definite=Def), and an agreeing word has
a value that a word of its own brings (*el bet el kbir*).

## Amendment: a noun with nothing that determines it (2026-12-23; Proposed)

Spanish writes *Abuela tendrá regalos* with no article, and *Mata tendrá regalos* is no Spanish. The composer put any
noun of the same gender in either (#588): of the 336 or so es lines with a bare noun put in a bare noun's place, about 250
were ungrammatical by one reading of them all. The owner (2026-12-23) read family words as a grammatical subclass that
does without an article, and asked for the logical class if it has other members, names perhaps.

It does. In the course's lines *abuela, abuelo, mami* and *papi* stand bare where a person's name does; *tía* only before
a name, *primo, asere, señora* only as an address, *hermano, hijo, nieto* never. So the class is not kin: it is the words
that refer by themselves, as a person's name does. Other nouns stand bare as something else: a substance (*quiero
café*), a language (*hablo español*), a day (*hoy es lunes*).

- A part of speech in language.yaml's `phrase` may state **`bare`**: `where`, the values that call for a determiner (es
  Number=Sing); `determined`, what determines a word (a dependent by `rel`, with the values of `has`, and not of the
  class `notSemantic`: es's determiners but *mucho*, which only says how much, and *al*, *del*, which hold the article);
  `stands`, the semantic classes (ADR 0186) whose words stand without it; `beside`, the parts of speech a word right
  beside it may be one name with (*abuela Cachita*, *tía Marisol*, *don Pepe*).
- Core `putsAt` gives a bare word only a lexeme of a class of `stands` that both are of, whatever that lexeme's part of
  speech: *Abuela* gives *Mami* and *Marisol*, *Daniel* gives *Yasiel* and *Abuelo*. A word of no class takes none, so
  an address (*señora*), a predicate noun (*era mecánico*) and a set phrase (*tener hambre, en avión*) are left alone,
  and so is a place's or a month's name. Beside a name nothing says which words are one name, so nothing is swapped.
- A determined word is swapped as before (*mi abuela, mi mata*). A determiner that states no head still counts, where
  only words that agree with the noun stand between.
- Between a noun and a name the word's lexemes follow the part of speech's `default`: a name is singular with no lexeme.
- Unlike `expects` (ADR 0186), which only marks what makes little sense, `stands` refuses: it is grammar.
- es lists `PROPN` in `lexicalSwaps`, so a person's name is swapped too. A language that states no `bare` composes as
  before: every other course's composed sentences are unchanged. bar has the same trouble (*Trink Kind!*, *Mir essn
  Familie*) and states nothing yet.

Every class and mark is REVIEW. No Spanish grammar is in the reference library, so no page is cited: the marks rest on
the course's own lines. Vectors: packages/katantra/vectors/realise-es-phrases.json `phrase-puts/…`.

## Amendment of 2026-12-24 (Proposed): clauses settle heads, and guard what may be left out (issue #472, epic #30)

`clause` (the amendment of 2026-12-17) was read only by a swap's binding. Core `findHeads` did not read it, so in *Lucka
je doma, lebo prší* the name was left unsettled between *je* and *prší*, and most of the words es and sk left unsettled
were of this kind, not a matter of valency.

- **A word its own clause has a head for takes that head.** Where heads in several clauses could take a word, those in
  other clauses are set aside. A word whose every head is in another clause keeps them, unsettled if there are several.
- **What was set aside is told**, `across` on the found head. A verb it could also serve that has no subject of its own
  shares it (*yo era pobre, pero soy rico*), so the composer swaps no such word, as it already did where the source
  states the head. A head the source states no longer hides the second verb: apc's *I want a hot coffee, I'm cold* gave *I want
  a hot coffee, you're cold*, and 14 such lines of two sentences are gone.
- **A subject is never left out where an earlier one would be taken for it** (core `phraseVariants`): *él sabe que ella
  está aquí* is not *él sabe que está aquí*, where he is the one who is here. The test is the merge's: an earlier word
  under another head by the same relation, of another lexeme, that the verb as written would take. *Yo quiero ir, pero yo
  no puedo* may lose its second *yo*. This holds in every language, whether or not it states `clause`.
- es and sk state `clause` on their subordinators and on *pero* and *ale*. The conjunctions that join words as often as
  clauses (*y, o, a, alebo*) are left out, as chg's *wa* is.
- es's NOUN has a host for an object (`rel: obj`). It marks nothing, so none is found: it is stated on the token where a
  verb whose ending says no person would take the noun for its subject (*tenía un patio grande*).

Every relation this adds was read (2026-12-24): 29 in es, two of them objects taken for subjects and now stated; 33 in sk
and 4 in chg, all right. None found before is lost. Every `clause` is REVIEW. Not reached: a clause that opens with its
subordinator (*Ak prší, Lucka je doma*) is not told apart from the next, since the merge does not see the comma.

## Amendment of 2026-12-24 (Proposed): no word left unsettled (epic #30)

The owner ruled on #30 (2026-12-24) that unsettled heads go to zero, but for kinds with no single right head.

- **Joined words are told apart.** Words a conjunction joins under one head (*Tu je stôl a stolička*; *Do isch Speck, Kas
  und Brot*) are its subject together. Core `findHeads` marks them `joined`; `nabu heads` and the parity record count
  them beside `unsettled`, not in it.
- **A relation a head is marked for, or a slot of its frame, is one word's.** Where the source states that word, no other
  is offered it: in *הָאָדָם מִתְהַלֵּךְ בְּתוֹךְ הַגָּן*, its subject stated, the garden is none.
- **Relations stated on tokens, which mark nothing:** `obj` for grc's pronouns, `vocative` and `obl` for es's nouns.
  Each is REVIEW. A noun said of the subject (bar, grc) is stated `xcomp`, the copula's own frame having the slot.
- The compiler checks the numbers of story lines' tokens as it does sentences' (`parse.token-relation`).
