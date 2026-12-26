# Rules in a lexicon: jv (Javanese), as built (2026-12-13, the suffixes the same day; the other affixes 2026-12-14)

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

- 441 lexemes (packages/katantra/languages/jv/lexemes.yaml): 116 nouns, 107 verbs, 40 adjectives, 34 adverbs, 20 names, 20 numerals, 16
  pronouns, 9 auxiliaries, 9 prepositions, 8 particles, 7 determiners, 5 interjections, 4 subordinators and 4
  coordinators. 20 bound lexemes: the voices `av`, `di`, `dipun`, `dak`, `kok`, `pass.kr`, `ke`, `ka` and `in`, the
  definite `e` and `ipun`, the possessors `ku` and `mu`, the commands `imp` and `imp.pass`, the irrealis `irr`, the
  doubled verb `dwi`, and the suffixes `i`, `ake` and `aken` (heads that merge) and `an`. 13 derived words (ADR 0170:
  `lexemes: [base, head]`: 8 with -i whose meaning is not their parts', 5 with -an) and 8 phrases (`lexemes:` of free
  words: matur nuwun, sugeng énjing …). One entry lists a form the rules do not give (adol's passive stem dol,
  `status: listed`).
- A speech level on 325 lexemes (`Polite`: 139 ngoko, 142 krama, 38 krama inggil, 6 krama andhap), the others said in
  all four; 150 concepts link 328 of them (concept:eat: mangan, nedha, dhahar; concept:giveto: mènèhi, nyukani,
  maringi, ngaturi).
- 1,840 sentences and 1,093 gate sentences (ADR 0173) in 42 units, with a story each but the closed units'; the
  compiler's token check realises and spells every word token of each orthography (`form.unaccounted`: none).
- conformance/realise-jv.json (96 vectors: words the course writes, words the rules make that it does not, and words
  no level says) and spell-jv.json (156 spellings), written by the generator's `vectors.py` from words written by hand
  and checked against what core gives and what the transliterator writes.

## The notation and the spellings

A lexeme's `form` is the word in PUJL's letters as a dictionary writes it, accents on é and è included: dh, th, ny and
ng one sound each; e alone the pepet (sega), é and è the two mid vowels. `+` joins a prefix or a suffix inside a word,
`=` a clitic (bukuku: buku=ku), `-` the halves of a doubled word (sami-sami). A name keeps its capital (Budi). A verb
cited in the active voice is stored as its base (`form: pangan`) with `citation: {Voice: Act}`: its lemma is what the
nasal prefix makes of it (mangan). language.yaml's `notation` names the vowels V `[aeéèiou]` and the consonants C.

- **jv-Latn/pujl** writes the form as it is, its boundaries dropped, and the ˆ and ː that only aksara write with them. Its `sound` states one
  correspondence (a and o at a word's end both say [ɔ], `fixed`: sega, never sego) and its marks policy requires
  the accents of é and è (the owner, 2026-12-13; as es, ADR 0148): one left out, added or traded is another vowel.
- **jv-Java/simplified** (`spell`, 30 rules): a capital is lower-cased (the script has none); a doubled word's
  halves are each spelled and written together; the root's last consonant is written twice before a suffix that begins
  with a vowel (KAJ pp. 39-51: omahé ꦲꦺꦴꦩꦃꦲꦺ, tulisan ꦠꦸꦭꦶꦱ꧀ꦱꦤ꧀; ng twice as nga, never ga); the n a form marks ː is
  written twice (rule:jv-suffix-pasangan, below: ngandhani ꦔꦤ꧀ꦝꦤ꧀ꦤꦶ, tekanana ꦠꦼꦏꦤ꧀ꦤꦤ), and so is the k of -kaké and
  -kaken after a vowel (macakaké ꦩꦕꦏ꧀ꦏꦏꦺ: the owner's choice, December 2026, as transliterasi-jawa writes it; KAJ
  mostly writes ꦏ꧀ꦲ there, pp. 54-55); -a after a vowel is ha; a
  vowel that begins a word is ha (aku ꦲꦏꦸ), and so is a nasal before a stop there (ndadi ꦲꦤ꧀ꦢꦢꦶ); vowels in a row are
  joined by ha after a and the pepet, ya after i é è, wa after u o (kaé ꦏꦲꦺ, keombé ꦏꦼꦲꦺꦴꦩ꧀ꦧꦺ); each consonant is its letter (f, v and z with cecak telu);
  re is keret after a consonant and pa cerek elsewhere, le la with pepet after one and nga lelet elsewhere; h, r and ng
  that close a syllable are wignyan, layar and cecak; r and y after a consonant are cakra and pengkal; a consonant with
  no vowel takes pangkon (the font draws the next letter as its pasangan); the vowels are their sandhangan, a nothing.
- The course's aksara is written with U+200B between words (`segmentation.wordMark`, ADR 0174): the compiler checks the
  marks against the tokens (`text.word-mark`) and drops them from texts, so no text shown carries one (the accept sets
  keep them: grading cuts a typed answer into their words), and the transliterator writes none. A ZWNJ after a word's
  last pangkon keeps a third tier from the stack, or a pasangan after a comma the pangkon replaced (KAJ's rule, as the
  transliterator has it), but for a third tier that is panjingan la or wa, which stacks as KAJ (2021) p. 126 lets it
  (bapak mlaku; the owner, 2026-12-15; the transliterator keeps it apart); grading removes both (`normalize`,
  `match.zwnj`).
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
- **Krama's passive by a person** is `pass.kr` (Horne § 10), the bare verb after the doer's word: bukunipun kula waos,
  sampéyan tumbas, panjenengan pirsani. It writes nothing (its allomorphs differ only by what they stand with: -i,
  -aken, or none on a verb of no voice); krama has no dak- or kok-.
- **Three other passives**, each `Voice=Pass` with a value of its own: `ke` (`Mood=Pot`, PASS.POT), what happens to the
  thing unmeant or as it can (kegawa, kecekel, kebuwang), said in every level; `ka` (`Style=Form`, PASS.FORM), formal
  speech and writing (kaserat, katampa, kaundang); and `in` (`Style=Arch`, PASS.ARCH), the literary infix, written
  before its base and moved after its first consonant by `rule:jv-infix` (tinulis, ginawé; dh and th are one sound:
  dhinahar). None has a form on a verb of no voice.
- **The active's nasal prefix** (Wedhawati et al. pp. 129-140) is `av`'s form N, which `rule:jv-nasal` rewrites by the
  stem's first sound, in order: N with p or w is m (pangan mangan, waca maca), with t or th n (tulis nulis, thuthuk nuthuk), with s or c ny
  (suwun nyuwun), with k ng (kirim ngirim); before b it is m (mbukak), before d, dh or j n (ndeleng, njupuk), before g,
  a vowel, l or r ng (nggawa, ngombé); before m or n, a stem already nasal, nothing (mireng, mlaku: `m`). Each branch
  is a memory under the rule (`p`, `t`, `s`, `k`, `b`, `d`, `g`, `m`).
- **Classes** say where a verb departs: `bare-active` (tuku, masak, tumbas, dhahar …: the active is the bare stem, `av`'s
  allomorph empty; the passives join it as any verb's) and `no-voice` (lunga, turu, lungguh, adus …: no voice at all,
  every voice's allomorph `none`; such a verb states `requires: []`, so it stands as it is). adol's passive stem dol is
  listed (didol, dakdol). `salin-swara` (mlaku, bali, wangsul, maca, lungguh, nulis, turu, tuku, takon, adus) is the
  verb whose doubling changes its vowels (below).
- **A noun's definite** is `e` in ngoko (-né after a vowel, -é after a consonant: bukuné, omahé) and `ipun` in krama
  (-nipun, -ipun: griyanipun, sekolahipun), after it; it says the, or his, her, its. **A possessor** is the clitic `ku`
  (my) or `mu` (your), ngoko only (bukuku, omahmu): krama says the pronoun after the noun (griya kula), as a word.
  Each is written by its one allomorph (as yue's 哋): a bound lexeme that writes nothing in any allomorph is a zero
  (`is_zero`), and a zero is never a part a card asks.
- **The suffixes -i, -aké and -aken** (Horne 1961, §§ 11, 13; Wedhawati et al.) are heads that merge (`head` with
  `on`): `i` (-ni after a vowel, -i after a consonant: the locative, nunggoni, ngirimi), `ake` (-kaké, -aké: the
  causative and benefactive, nukokaké, nulisaké, nurokaké; ngoko) and its krama `aken` (-kaken, -aken: numbasaken; one
  `concept:causative`). A learner applies them as rules to any verb (a gate asks them on a verb the lessons never wrote
  with one), and the voices join the word as any verb's (dituku, ditukokaké, dakkandhani, kokgawèkaké). A word whose
  meaning is not its parts' is a lexeme of its own (the owner), a composite (ADR 0170: `lexemes: [base, head]`, its part
  of speech the head's `makes`), learned whole: 8 with -i (nunggoni, nekani, nduwèni; ningali and mirsani, see, are
  tingal + -i and pirsa + -i) and the words of `an` (-n after a vowel, -an after a consonant: a noun, tulisan, wacan,
  dolanan). Before -ni, -kaké, -kaken, -nana, -kna and the noun's -n a last i is è, u o and é è
  (`rule:jv-suffix-vowel`, branches i, u, e: nunggoni, tukokaké, nggawèkaké, mbalèkaké, mènèhi). Levels pair as any
  lexemes: mènèhi, nyukani, maringi and ngaturi share `concept:giveto`.
- **The irrealis** `irr` (-a, `Mood=Irr`, ngoko; Horne § 19) merges onto a finished verb, active or passive: would, were
  to, even if (ngertia, udana, tukua, dipangana); after -i it is -ana and after -aké -na, as the command's. Krama has
  none (it says a word: upami, sanadyan).
- **The doubled verb with changed vowels** (dwilingga salin swara) is `dwi` (`Aspect=Iter`, ITER): its allomorph on a
  `salin-swara` verb is a copy (`copy: true`, the schema's reduplication: the word as made inside it written again
  before it, a hyphen between), and `rule:jv-salin-swara` changes the copy's vowels, a to o before the last syllable
  (`o`) and the last vowel to a (`a`): mloka-mlaku, bola-bali, wongsal-wangsul, moca-maca, lunggah-lungguh,
  nulas-nulis, tura-turu, tuka-tuku, tokan-takon, odas-adus. It merges onto a complete word (`on: {complete:
  true}`, as the command's -a), so a verb that takes a voice doubles with it (moca-maca) and one that takes none alone
  (tura-turu). On any other verb it has no form (`none`): a verb that doubles whole (mlaku-mlaku) is not modelled.
- **Commands** are ngoko only (Horne § 19; krama has none of its own: mangga with the passive, mangga dipundhahar, or
  with a verb of no voice, mangga lenggah). `imp` (-a) merges onto a finished active verb (`on: {complete: true,
  lacks: [di, dipun, dak, kok]}`): mangana, tukua, mbukaka, muliha. `imp.pass` (-en, -nen after a vowel) brings the
  passive itself and takes no prefix: panganen, wacanen, cekelen; it has no form after a verb of no voice (a gap), which
  is its own command (lunga!). On a derived verb `rule:jv-imperative` rewrites the suffixes together: -i + -a or -en is
  -ana, -ni + it -nana (kirimana, tunggonana); -aké + it -na, -kaké + it -kna (tulisna, tukokna, wacakna). In aksara,
  -a after u is wa (tukua ꦠꦸꦏꦸꦮ, as the transliterator writes it) and after a ha.
- **The n of a suffix written twice** (`rule:jv-suffix-pasangan`, 2026-12-15): Simplified aksara write the n of -i
  after a vowel twice in a word with a prefix (KAJ 2021, p. 46: the active's nasal, di-, dak-, kok-, dipun-, ka-, ke-,
  -in-; nunggoni ꦤꦸꦁꦒꦺꦴꦤ꧀ꦤꦶ, ditekani ꦢꦶꦠꦼꦏꦤ꧀ꦤꦶ, mirsani ꦩꦶꦂꦱꦤ꧀ꦤꦶ), and the n of -nana in every word but one with
  dak- or kok- (pp. 52-53, 68-69: tunggonana ꦠꦸꦁꦒꦺꦴꦤ꧀ꦤꦤ; dakcritanana, a condition's `notWith`). A word-level
  rewrite marks the n with ː (U+02D0), which jv-Latn/pujl leaves out: Latin, the sound and the clips are unchanged.
  It is a rewrite, not an allomorph of `i`, so that a word of its own (mirsani, nyukani: ADR 0170) takes it from the
  prefix of the token it stands in. Krama's passive by a person writes no prefix (kula pirsani ꦥꦶꦂꦱꦤꦶ). -né, -nipun
  and -nen after a vowel are written once (regané, tatanen: p. 46). The course's aksara are its own: transliterasi-jawa
  is a check the generator runs, never their source. REVIEW.
- No other rule: Javanese marks no person, number, tense or gender on a word; aspect and tense are words (wis, lagi,
  arep; sampun, saweg, badhé), and so are plural and number (akèh, kathah; a doubled noun).

## The speech levels

The four levels (ngoko lugu, ngoko alus, krama lugu, krama alus) are the language's `registers`; a lexeme's `Polite`
(UD's feature) says where it is said (`scopes`: a ngoko word with a krama of its own in the ngoko levels, a krama word
in the krama levels, krama inggil and krama andhap in all four: someone spoken about is honoured in every level, the
one spoken to in the alus levels alone, which the generator keeps and panjenengan's own `scope` says); one with none
is said in all four. A bound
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

Honour is head-marking (ADR 0174, answer 6): `phrase.PRON` has a subject pronoun before its verb or adjective make
it mark `Polite`, only `Elev` (`marksOnly`), by taking its base's counterpart of the same `concept` (dhèwèké turu →
panjenengané saré); given up, a counterpart with no honour (ngunjuk → ngombé). A pronoun stores `Person` and
`PronType` (the generator's `PRON_FEATS`), so a subject is swapped only for one of the same person, never an
interrogative or a relative. The course composes (`composed: true`): a composed sentence is tagged with the levels
all its words are said in, and a swap that crosses honour is made only where no other word of the phrase could
honour the same person and the head has the honour to take. Composed: 12, 8 of someone spoken about and 4 of the one
spoken to (panjenengan pundhut, dhahar, midhanget: the alus levels alone).

The generator writes the honour a line gives (its specs mark it): krama inggil for what someone honoured does and has,
in every level when spoken about, in the alus levels when spoken to; krama andhap for the speaker's own act toward
someone honoured (matur, sowan, ngaturi), in every level. In krama alus, spoken up to someone, the speaker's own family
is not honoured (bapak kula saweg nedha, never dhahar: Robson & Wibisono, Introduction; Errington 1988); whether krama
lugu and ngoko alus keep that honour is REVIEW (the course keeps it).

## Listed, and waiting for the owner

- Which verbs are `bare-active` and `no-voice`, and the passive stems that are not the active's (adol, dol), are
  Claude's reading of Wedhawati et al. and Robson & Wibisono's headwords: REVIEW, each.
- Not modelled yet: a verb doubled whole (mlaku-mlaku) or a noun doubled for a plural (as a lexeme's own form only),
  ka- and -in- with a suffix, and -an as a rule (each -an noun is listed). A sentence that needs one waits for it. Which
  verbs are `salin-swara`, and which take ke-, ka- or -in- in use, are Claude's reading of Wedhawati et al. and Robson &
  Wibisono's headwords: REVIEW.
- Tradisional (murda, mahaprana: ADR 0174's question 1) has no profile. The swara are not Tradisional's alone (the
  owner, 2026-12-14): Simplified writes them too, for a loan's or a name's vowel with no consonant before it (KAJ pp.
  6-7, 25). Which words take one no rule says: the lexical form marks the vowel with ˆ (U+02C6, as the owner's
  transforms read it: ˆAmérika, ˆInggris, maˆaf), which jv-Java/simplified writes as its swara (ꦄ ꦆ ꦈ ꦌ ꦎ, ꦄꦼ for a
  pepet) and jv-Latn/pujl leaves out; a Javanese word keeps ha. The course's are Amérika, Inggris, Indonésia, Éropah,
  Oktober and Umar (u15, and the alphabet track's last node), the words transliterasi-jawa's texts write so.
