# Rules in a lexicon: jv (Javanese), as built (2026-12-13)

- Status: drafted with the course ([ADR 0174](../adr/0174-javanese.md)), written in the merge model from the start
  (ADR 0158, 0159), the speech levels as [ADR 0175](../adr/0175-speech-levels.md) states them; every line REVIEW.
- Sources: Wedhawati et al., *Tata Bahasa Jawa Mutakhir* (2001), for the voices and the affixes, cited by printed page;
  Horne, *Beginning Javanese* (1961), and Robson, *Javanese Grammar for Students* (1992), for the outline; Robson &
  Wibisono, *Javanese-English Dictionary* (2002), for the headwords, their speech levels and their krama and krama
  inggil counterparts; the PUJL (Balai Bahasa DIY, 2011) for the Latin spelling; the First Javanese Script Congress's
  *Tata Tulis Aksara Jawa: Simplified dan Tradisional* (2021, "KAJ") for Simplified, as the owner's transliterator
  (transliterasi-jawa, with cldr-rbt's `jv-Latn-t-jv-java`) writes it. Where they are silent, Claude's knowledge of the
  standard language. Facts only: no example sentence of any book. Notes and the generator are in the reference library,
  `nabu/notes/jv/`.

## Counts

- 407 lexemes (lexicons/jv/lexemes.yaml): 116 nouns, 98 verbs, 40 adjectives, 34 adverbs, 20 names, 20 numerals, 16
  pronouns, 13 interjections, 9 auxiliaries, 9 prepositions, 8 particles, 7 determiners, 4 subordinators and 4
  coordinators. 9 bound lexemes: the active's nasal prefix `av`, the passives `di`, `dipun`, `dak` and `kok`, the
  definite `e` and `ipun`, the possessors `ku` and `mu`. 8 phrases (`lexemes:` of free words, ADR 0170: matur nuwun,
  sugeng énjing …). One entry lists a form the rules do not give (adol's passive stem dol, `status: listed`).
- A speech level on 304 lexemes (`Polite`: 134 ngoko, 136 krama, 30 krama inggil, 4 krama andhap), the others said in
  all four; 142 concepts link 303 of them (concept:eat: mangan, nedha, dhahar).
- 1,637 sentences, 817 gate sentences (ADR 0173) and 135 story lines in 34 units; the compiler's token check realises
  and spells all 8,892 word tokens of each orthography (`form.unaccounted`: none).
- conformance/realise-jv.json (34 words the course writes) and spell-jv.json (64 spellings), written by the generator's
  `vectors.py` from words written by hand and checked against what core gives and what the transliterator writes.

## The notation and the spellings

A lexeme's `form` is the word in PUJL's letters as a dictionary writes it, accents on é and è included: dh, th, ny and
ng one sound each; e alone the pepet (sega), é and è the two mid vowels. `+` joins a prefix or a suffix inside a word,
`=` a clitic (bukuku: buku=ku), `-` the halves of a doubled word (sami-sami). A name keeps its capital (Budi). A verb
cited in the active voice is stored as its base (`form: pangan`) with `citation: {Voice: Act}`: its lemma is what the
nasal prefix makes of it (mangan). language.yaml's `notation` names the vowels V `[aeéèiou]` and the consonants C.

- **jv-Latn/pujl** writes the form as it is, its boundaries dropped (`spell` with no rules). Its `sound` states one
  correspondence (a and o at a word's end both say [ɔ], `fixed`: sega, never sego) and its marks policy requires
  the accents of é and è (the owner, 2026-12-13; as es, ADR 0148): one left out, added or traded is another vowel.
- **jv-Java/simplified** (`spell`, 26 rules): a capital is lower-cased (the script has none); a doubled word's
  halves are each spelled and written together; the root's last consonant is written twice before a suffix that begins
  with a vowel (KAJ pp. 39-51: omahé ꦲꦺꦴꦩꦃꦲꦺ, tulisan ꦠꦸꦭꦶꦱ꧀ꦱꦤ꧀; ng twice as nga, never ga); -a after a vowel is ha; a
  vowel that begins a word is ha (aku ꦲꦏꦸ), and so is a nasal before a stop there (ndadi ꦲꦤ꧀ꦢꦢꦶ); vowels in a row are
  joined by ha after a, ya after i é è, wa after u o (kaé ꦏꦲꦺ); each consonant is its letter (f, v and z with cecak telu);
  re is keret after a consonant and pa cerek elsewhere, le la with pepet after one and nga lelet elsewhere; h, r and ng
  that close a syllable are wignyan, layar and cecak; r and y after a consonant are cakra and pengkal; a consonant with
  no vowel takes pangkon (the font draws the next letter as its pasangan); the vowels are their sandhangan, a nothing.
- The course's aksara is written with U+200B between words (`segmentation.wordMark`, ADR 0174): the compiler checks the
  marks against the tokens (`text.word-mark`) and drops them from texts, so no text shown carries one (the accept sets
  keep them: grading cuts a typed answer into their words), and the transliterator writes none. A ZWNJ after a word's
  last pangkon keeps a third tier from the stack, or a pasangan after a comma the pangkon replaced (KAJ's rule, as the
  transliterator has it); grading removes both (`normalize`, `match.zwnj`).
- Every word token of jv-Java/simplified pins its PUJL spelling (`readings: {pujl: …}`, the scheme `pujl`): the ruby
  over the word and what the alphabet track asks a word as (ADR 0133); the compiler checks it against the form.
- The alphabet track reads the profile's letters (ADR 0124): a letter after a pangkon is its pasangan, a letter of its
  own (`scriptTrack.subjoins`: ꦲꦩ꧀ꦧꦺꦴꦠꦼꦤ꧀ mboten needs pasangan ba taught, and shows no pangkon there), and a sign of
  two marks is found whole (ꦮꦺꦴꦁ wong has the taling tarung, never the taling; ADR 0174).

## The rules

A word is its base and the lexemes merged onto it (ADR 0158); each bound lexeme's allomorphs are written in the order
the rules read them, each with its condition.

- **A verb requires a voice** (`requires: {VERB: [Voice]}`), which one lexeme brings, before it (`on: {at: before, pos:
  [VERB]}`): the active `av`, the passives `di` (ngoko) and `dipun` (krama), and `dak` and `kok`, the passive done by me
  and by you (ngoko). The citation cell is the active (`stemmed: [VERB]`).
- **The active's nasal prefix** (Wedhawati et al. pp. 129-140) is `av`'s form N, which `rule:jv-nasal` rewrites by the
  stem's first sound, in order: N with p or w is m (pangan mangan, waca maca), with t n (tulis nulis), with s or c ny
  (suwun nyuwun), with k ng (kirim ngirim); before b it is m (mbukak), before d, dh or j n (ndeleng, njupuk), before g,
  a vowel, l or r ng (nggawa, ngombé). Each branch is a memory under the rule (`p`, `t`, `s`, `k`, `b`, `d`, `g`).
- **Classes** say where a verb departs: `bare-active` (tuku, masak, tumbas, dhahar …: the active is the bare stem, `av`'s
  allomorph empty; the passives join it as any verb's) and `no-voice` (lunga, turu, lungguh, adus …: no voice at all,
  every voice's allomorph `none`; such a verb states `requires: []`, so it stands as it is). adol's passive stem dol is
  listed (didol, dakdol).
- **A noun's definite** is `e` in ngoko (-né after a vowel, -é after a consonant: bukuné, omahé) and `ipun` in krama
  (-nipun, -ipun: griyanipun, sekolahipun), after it; it says the, or his, her, its. **A possessor** is the clitic `ku`
  (my) or `mu` (your), ngoko only (bukuku, omahmu): krama says the pronoun after the noun (griya kula), as a word.
  Each is written by its one allomorph (as yue's 哋): a bound lexeme that writes nothing in any allomorph is a zero
  (`is_zero`), and a zero is never a part a card asks.
- No other rule: Javanese marks no person, number, tense or gender on a word; aspect and tense are words (wis, lagi,
  arep; sampun, saweg, badhé), and so are plural and number (akèh, kathah; a doubled noun).

## The speech levels

The four levels (ngoko lugu, ngoko alus, krama lugu, krama alus) are the language's `registers`; a lexeme's `Polite`
(UD's feature) says where it is said (`scopes`: a ngoko word with a krama of its own in the ngoko levels, a krama word
in the krama levels, krama inggil and krama andhap in the alus levels); one with none is said in all four. A bound
lexeme states its own `scope` (di-, dak-, kok-, -é, -ku and -mu ngoko; dipun- and -ipun krama). A word is said where
every lexeme it is made of is said: lexemes said in no level in common make no word (core `assess`, the error
`scope`). So a krama noun's definite is -ipun alone (ulamipun, never ulamé), and -ku and -mu give it no form (krama
says ulam kula). A krama verb's passive is dipun- alone (dipunwaos), and dak- and kok- give it no form (kula waos). A
sentence's `register` tags are the levels it is right in; the compiler's `register.scope` stops a sentence that writes
a word not said in a level it is tagged with. Lexemes that differ only in level share a `concept`, affixes too (-é and
-ipun `concept:definite`, di- and dipun- `concept:passive`). A typed counterpart is the `scope` label (ADR 0175), and
so is the expected word's form made with a counterpart affix (kopiné for kopinipun: credit misses -ipun alone), the
forms said in no level included (ulamé for ulamipun, dipunwaca for diwaca): the compiler ships those as a lexeme's
`mixed` (core's `unsaid`), what grading knows of a learner mixing levels, and nothing shows them.

## Listed, and waiting for the owner

- Which verbs are `bare-active` and `no-voice`, and the passive stems that are not the active's (adol, dol), are
  Claude's reading of Wedhawati et al. and Robson & Wibisono's headwords: REVIEW, each.
- Not modelled yet: the suffixes -i, -aké (-aken), -an and -a (the applicative, the causative, the irrealis), the
  nasal prefix with a suffix (nukokaké), ka- and -in- (the literary passive), krama's other affixes (dipun- and -ipun are the
  only ones), and a doubled verb's changed vowel (mloka-mlaku). A sentence that needs one waits for it.
- Tradisional (murda, mahaprana, swara: ADR 0174's question 2) has no profile.
