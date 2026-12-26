# 0174. Javanese: aksara Jawa (Simplified) and PUJL Latin, words marked in the source and never shown

- Status: Accepted (the owner, 2026-12-14: "accept both")
- Date: 2026-12-13
- The owner asked for "a new Javanese course, built from the ground up" with a closed-first track and the main one,
  built for ADRs 0171, 0172 and 0173, every speech level, aksara Jawa and Latin, and a script track that teaches
  aksara Jawa: "the Latn orthography should be PUJL; the Java orthography should be Simplified (see the
  transliterasi library); the 'underlying' orthography should be jv-Java, but with U+200B separating words (which
  are not displayed in the text presented to the learner, as they break shaping)".
- Built 2026-12-13: fourteen units on the main track (A1 to early A2: 75 lessons, 691 sentences, fourteen stories), a
  closed-first track of twenty-four (cf01-cf12, 51 lessons and 412 sentences; cv01-cv12, 72 lessons, 602 sentences and
  twelve stories), an alphabet track of ten lessons (33 letters and signs, then the 22 pasangan); 448 lexemes. The
  suffixes (u13, u14, cf12) were added the same day, at the owner's word ("You should model the suffixes. That's
  important"). Every
  sentence, story line and lexeme is an LLM's draft awaiting a reviewer who speaks Javanese. Audio: MMS-TTS (below,
  answer 3; 2026-12-14). The
  speech levels are [ADR 0175](0175-speech-levels.md).

## Context

Javanese is the language of Central and East Java, spoken by some 80 million people: the largest language of
Indonesia and one without a state of its own. It is written today in Latin letters (the Pedoman Umum Ejaan Bahasa
Jawa Huruf Latin yang Disempurnakan, PUJL: schools, the press, Robson and Wibisono's dictionary) and taught and
written, in schools, on street signs and by a growing community online, in aksara Jawa, the Brahmic script of the
Javanese court tradition, in Unicode since 5.2 (U+A980-U+A9DF). The First Javanese Script Congress (Kongres Aksara
Jawa I, Yogyakarta 2021) set out two ways of writing it: Tradisional, with the murda, the mahaprana and the swara
as the old manuscripts use them, and Simplified (Prasaja), which spells a word from its sounds with the twenty
letters of the carakan and shows where a derived word's root ends.

The owner's library (ADR 0079) has: Wedhawati et al., *Tata Bahasa Jawa Mutakhir* (2001: the reference grammar of
the Balai Bahasa); Robson, *Javanese Grammar for Students* (1992); Horne, *Beginning Javanese* (1961); Suharno, *A
Descriptive Study of Javanese* (1982); Robson & Wibisono, *Javanese-English Dictionary* (2002: the speech level of
every headword); the PUJL (Balai Bahasa DIY, 2011); and the Congress's *Tata Tulis Aksara Jawa: Simplified dan
Tradisional* (2021, "KAJ"). The owner's own transliterator, transliterasi-jawa (and the cldr-rbt transforms it
drives), writes Simplified aksara from PUJL Latin.

## Decision (proposed)

**A course `jv`, Javanese as Yogyakarta and Surakarta speak it (`jv-Java-ID`, variety `jv-ID`), for English
speakers, in two orthographies, aksara first.**

- **`jv-Java/simplified`** (profiles/jv-Java.simplified.yaml): Simplified as KAJ writes it and as transliterasi-jawa
  writes it (every aksara spelling of the course was checked against the transliterator): the carakan's twenty
  letters, a word-initial vowel on ha, ha/ya/wa between vowels, wignyan, layar and cecak, cakra and keret, pa cerek
  and nga lelet, a root's last consonant written twice before a vowel-initial suffix (ꦠꦱ꧀ꦱꦺ tasé), a word-initial
  nasal before a stop written after ha (ꦲꦩ꧀ꦧꦺꦴꦠꦼꦤ꧀ mboten), pada lingsa and pada lungsi. Set in Noto Sans Javanese
  (OFL-1.1, `@fontsource/noto-sans-javanese`, one file for the block) at 1.25 times Latin text, line height 2.2.
  Typed answers are graded word by word, whatever spaces the learner types (below). It is the course's first
  orthography: what a learner sees unless they choose Latin.
- **`jv-Latn/pujl`** (profiles/jv-Latn.pujl.yaml): PUJL, é and è written as a dictionary writes them, their
  accents required in an answer (the owner's answer to question 2); the [ɔ] of a word-final a or o a fixed correspondence
  (sega, never sego: an orthographic miss, ADR 0148); the possessor's -ku, -mu, -é and the passive's dak-, kok-, di-
  are contrast sets (ADR 0066: a slip from one to another is another word).
- **PUJL as ruby over aksara** (scheme `pujl`): every aksara token pins its PUJL spelling, shown over the whole word
  when the learner turns it on, then over every word or the words still new (ADR 0131). Never asked or graded in the
  aksara orthography: a learner who wants to type Latin picks the Latin orthography.
- **Words marked in the source, never shown.** Aksara Jawa runs its words together, and the shaping engine joins a
  word's last consonant (with its pangkon) to the next word's first, which takes its pasangan form. The source text of
  every aksara form marks each boundary between words with U+200B: a profile's `segmentation.wordMark` (a new optional
  key of schemas/orthography-profile.schema.json). The compiler checks the marks (`text.word-mark`, an error: a mark
  that does not stand alone between two words, or two words that meet without one) and drops them from every text: no
  text a learner is shown carries one, since a mark between words would keep the font from joining them (the owner's
  rule in transliterasi-jawa: "No U+200B in the aksara it writes"). Core's token check (`checkTaggedText`'s `wordMark`)
  lets a token boundary fall inside a shaped cluster where the source marks a word there, and the glossary matcher keeps
  to the marked words (a tap never glosses the end of one word with the start of the next). Where a word's last pangkon
  stands before a word whose first letter carries a pasangan of its own, the text has a ZWNJ after it (KAJ's rule, as
  the transliterator writes it); answers are graded without the ZWNJ. The accept sets (`reverse`, never shown) keep the
  marks: they are the words grading compares.
- **Typed aksara is graded word by word.** Graded cluster by cluster, as a script with no word marks is (Han), every
  slip was another word and another speech level was never seen: ꦱꦒꦼꦠ꧀ for ꦱꦒꦼꦢ꧀ (saget for saged) was wrong, and
  ꦏꦺꦴꦮꦺ kowé for ꦥꦚ꧀ꦗꦼꦤꦼꦔꦤ꧀ panjenengan was not "another way of speaking" (ADR 0175's `scope`). A profile with a
  `wordMark` whose spaces survive normalization is graded in word mode (core `unitKind: "word"`): jv-Java's normalize
  makes the mark a space, so the accepted answers' units are their words, and what the learner typed, run together as
  Simplified writes it or with spaces where a Latin habit puts them, is cut into the words of the accepted answer it
  is closest to (core `cutIntoWords`, match/cut.ts): a segmentation over each alternative's words that takes, in
  order, the fewest pieces not typed exactly, the most typed exactly, the fewest that are not a slip and the fewest
  edits, the typed spaces ignored; failing a close cut, the alternative's words in another order. A cut falls between
  grapheme clusters or, inside one, after a mark and before a letter: a word's last pangkon and the next word's first
  letter are one cluster (Unicode 17's conjunct rule, GB9c). This is not the dictionary segmentation gameplan §6.5
  forbids: the words are the accepted answer's own, pinned in the course. The cut words are then aligned and labelled
  as any language's: a slip (counted in code points, `typo.unit: code-points`, at most one in five: a cluster can hold
  a syllable of three letters, ꦤ꧀ꦗꦶꦁ), another word, another level, a word left out or added, another order; the
  possessor's -ku, -mu, -né and the passive's dak-, kok-, di- are contrast sets as in the Latin. A typed level's
  counterpart that is also a slip away from the word (banget for sanget) is WRONG_WORD, as in the Latin. Feedback
  shows the answer with its words run together (core `unitJoiner`), a report's key and the judge's tokens read the
  same mode, and the grader's lexicon of the course's words (a typo that spells another word is that word) is its
  tokens' (core `buildSpellings`).
- **The lexicon** (`lexicons/jv`, the merge model from the start, ADR 0158-0159; packages/katantra/languages/jv/notes/rules.md): a lexeme's form
  is the word in PUJL's letters, `+` where a prefix or suffix joins, `-` between a doubled word's halves; each
  profile's `spell` writes it (packages/katantra/vectors/spell-jv.json, 64 vectors). A verb is stored as its base (pangan) and
  cited in the active (mangan, `citation: {Voice: Act}`); it requires a voice: the active's nasal prefix (`av`: a
  rewrite with a branch per initial, `rule:jv-nasal`), the passive's di- (ngoko) or dipun- (krama), dak- and kok-
  (done by me, by you); a noun takes -é/-né (ngoko) or -ipun/-nipun (krama), -ku and -mu (clitics, ADR 0166).
  Verbs fall in three classes: most take the nasal prefix; a bare-active verb's active is its base (tuku, masak,
  dhahar: `bare-active`); a verb with no voice takes none (lunga, turu: `no-voice`, `requires: []`)
  (packages/katantra/vectors/realise-jv.json, 34 vectors, two of them errors: av on lunga, di- on turu).
- **An engine change: a prefix reads its base.** An allomorph's `before` condition now reads the base lexeme's
  part of speech, class and own values (`TokenBase.ahead` in core's realiser), as a suffix's `after` always has:
  the active prefix has no form before a bare-active verb, none at all before a no-voice one. Every other course's
  bundle is byte-identical.
- **Tracks.** The main track (u01-u12): greetings and names, the family, food and drink, home and town, the day
  (and an elder's day, in krama inggil), the market, plans (when, where to, with whom), the passive, asking and
  telling (can, must, because), a visit (a guest, illness, having), what is around us (here and there, animals, the
  body, new and old), then times and the small words a main-track learner has not met yet (many, all, only, also,
  then, for, the one that, don't), doing for others (the derived verbs and nouns) and commands; a story a unit, each line in the level its
  speaker uses to its listener (Budi greets Bu Wulan in krama alus, she answers in krama lugu, he turns to Sari in
  ngoko). A closed-first track (ADR 0162; docs/rules/jv-closed.md): the pronouns
  in every level, the demonstratives, the question words, the prepositions, the voice prefixes and suffixes, the
  aspect words (wis, lagi, arep and their krama), the numbers, the conjunctions and the commands, twelve units over
  few open words, then twelve vocabulary units with the main track's lessons and stories. An alphabet track (units/abc.yaml,
  ADR 0088, 0133): six lessons of the carakan in its order with the sandhangan, then cakra, keret, pa cerek and nga
  lelet, then four of the pasangan; a sign taught on ꦏ and found wherever it stands (`scriptTrack.marks`, ADR 0169);
  each word with its PUJL reading.
- **A pasangan is a letter of its own on the track.** A reader who knows ꦧ ba does not yet know ꧀ꦧ, the shape ba takes
  under a letter whose pangkon it stands for (ꦲꦩ꧀ꦧꦺꦴꦠꦼꦤ꧀ mboten), and most pasangan look little like their letters. A
  profile's `scriptTrack.subjoins` (a new optional key, read only by the compiler's alphabet track) names the marks
  after which a letter takes a form of its own: jv-Java's pangkon (Khmer's coeng would be another). The track reads
  such a letter with the mark before it as one letter (꧀ꦧ), so a word with ꦩ꧀ꦧ needs pasangan ba taught, and the
  pangkon there is no mark of the word (ꦔꦺꦴꦩ꧀ꦧꦺ ngombé shows no pangkon); a grapheme written as a bare ꦏ carrying a
  pasangan (ꦏ꧀ꦧ, asked as k-ba) is that pasangan, as a sign is taught on ꦏ. The four lessons teach first the pasangan
  the course's words write most (ba, ta, da, ja, pa: mbekta, kondur, banjur, sampun), then the others written inside
  words (dha, ca, la, sa, ma: kandha, réncang, mlaku, peksi, asma), then those mostly a doubled letter, a suffix or
  two words write (ka, na, ga, wa, ha, ra: piyambakipun, panganan), last those only two words meeting write (nga, nya,
  ya, tha, pa cerek's and nga lelet's: ꦲꦉꦥ꧀ꦔꦺꦴꦩ꧀ꦧꦺ arep ngombé is two words), whose lesson drills words met before:
  those pasangan are met in the lessons' sentences. KAJ's shapes: ha, sa and pa stand beside the letter, the others
  under it; pa cerek's, pa's with its hook, stands beside it in the course's font, nga lelet's under it (ꦏ꧀ꦉ, ꦏ꧀ꦊ). A
  letter-read card offers its node's own letters first (core `makeLetterRead`): ICU (Unicode 17) reads ꦏ꧀ꦧ as one
  grapheme cluster, as long as ꦧ, so letters of its own length put k-ba among plain letters, where its shape gave it
  away.
- **A sign in two parts is found whole.** The taling (ꦺ) writes é and è; the taling with the tarung after the letter
  (ꦺ…ꦴ) writes o. The track found a sign wherever the word had its marks, so ꦮꦺꦴꦁ wong credited the taling and
  ꦠꦺꦃ tèh the taling tarung. A sign is now found on a letter that carries all of its marks, unless a sign of more
  marks taught by then takes them there: wong has the taling tarung alone, tèh the taling alone. No other course's
  track has a sign of two marks, and no other bundle changes.
- **The suffixes: derived words, and commands** (packages/katantra/languages/jv/notes/rules.md). A word made with -i (the locative: nunggoni,
  ngirimi), -aké and its krama -aken (the causative and benefactive: nukokaké, numbasaken) or -an (a noun: tulisan,
  dolanan) is a lexeme of its own (the owner's ruling for derived words, ADR 0170): a composite of its base and a head
  that `makes` its part of speech, its form what core makes of them, a level and a concept of its own (mènèhi,
  nyukani, maringi, ngaturi: give to), the voices merging onto it as onto any verb (ditukokaké, dipuntumbasaken). The
  vowel a suffix changes (tuku tukokaké, tunggu nunggoni, gawé nggawèkaké) is a phonology rule (`rule:jv-suffix-vowel`,
  Horne 1961, § 13). Commands are bound lexemes of ngoko alone (krama has none, Horne § 19.10: mangga with the passive
  or with a verb of no voice): `imp` (-a) onto a finished active verb, `imp.pass` (-en, -nen) bringing the passive
  itself with no prefix; on a derived verb a rule rewrites the two suffixes as one (`rule:jv-imperative`: tukokna,
  tunggonana, kirimana). A rule taken only inside derived words is theirs: core-cli's atoms find it, and nabu.gates
  sets it aside as it does a rule of one lexeme (a learner learns each derived word whole), so no gate asks it. Not
  built: a learner applying a suffix to a word the lexicon lacks, ka- and -in-, the irrealis beyond the command.
- **ADR 0172 from the start:** every allomorph, rule branch and spelling rule the course writes stands on at least
  two words of each track's lessons (`nabu atoms`). A voice prefix has no form before a verb with no voice (lunga,
  turu: the allomorph `none`); such an allomorph is a gap, which core's `atomInventory` names apart (`gaps`): no word
  writes it, `nabu atoms` reports it as `gap`, and no gate asks for it.
- **ADR 0173 from the start: a gate pool on both tracks.** 847 gate sentences (`gate: true`, on each unit's last
  lesson), 398 on the main track and 449 on the closed-first track (256 in its closed phase, 193 in its vocabulary
  units), each a line of the generator's `specs/gates/<unit>.txt` spelled in every level it is right in, saying
  nothing a lesson, story line or other gate says (`gate.seen`) with nothing a lesson of its track has not used by then
  (`gate.new-part`). Every target the pool must hold (`nabu gates ../courses/jv`) has its two sentences, one a
  direction (`gate.missing`: none): each closed word; the voices on verbs no lesson writes with them (the lessons write
  methik, nampa and nampi, nyimpen, ngethok, mbuwang and mbucal, njaluk, nggoreng and masak in the passive alone, and a
  gate asks their active: each branch of `rule:jv-nasal` and the bare active's empty prefix on a verb not seen with
  it); -é, -ipun, -ku and -mu on nouns not seen with them; the commands on verbs not commanded (njupuka, gawanen); and
  the aksara's spelling rules on words not seen spelled that way (a final l or r doubled before -é and -ipun: sambelé,
  montoré; keret and nga lelet after a consonant: bayaren, cekelen). Drafts (`llm:claude@jv-gates-v1`), REVIEW.
- **ADR 0171: nothing to compose yet.** The composer swaps a word whose head marks its values with bound lexemes
  (chg's subject and its verb's person). No Javanese head marks a dependent so: a verb says no person, number or
  gender of its subject, and a possessor is a clitic of its noun's own word (bukuku) or, in krama, a word that changes
  nothing (buku kula), so `nabu compose ../courses/jv` composes nothing and `composed` stays off. What the levels
  do agree in is honour, by choosing another lexeme of the same concept: a verb whose subject is honoured is its krama
  inggil counterpart (Panjenengan kudu saré, you must sleep, beside Dhèwèké lagi turu; Bapakku isih saré in every
  level, ADR 0175's answers). A composer that swapped a subject for one of another honour and the verb for
  its concept's counterpart would compose that agreement: question 6. What Javanese would also transform is the speech
  level (ngoko to krama: the same meaning, every word in its counterpart), which the generator already writes as
  sentences of their own: a card that asks it is question 5.
- **Sources.** Facts only (forms, speech levels, glosses, the spelling rules); no sentence, dialogue or definition
  of any book. Robson and Wibisono's dictionary checks each word's level and gloss. Every sentence is an LLM's draft
  (`llm:claude@jv-draft-v1`, status draft); the course's generator (reference library, `nabu/notes/jv/generator`)
  writes the lexicon and every unit from one line a sentence and checks each token against the rules through
  @nabu/core. The lexicon has 448 lexemes; the units 1,705 sentences, 847 gate sentences and 155 story lines.

## Consequences

- The first course whose primary orthography runs its words together in a script whose clusters join across them:
  a profile may now mark words in its source (`wordMark`), and the token check, the glossary and grading read it
  (word mode: a third `unitKind` beside tokens and grapheme clusters, and a typo `unit` of code points).
- A script track may teach subjoined letters (`scriptTrack.subjoins`), and a sign of several marks is found only
  where one letter carries them all: both in the compiler's alphabet reader (pipeline/src/nabu/compiler/script.py)
  alone; core's templates read the letters it lists, unchanged.
- <T> renders a token as its own run where it must (ruby, a tap, a mark): there a word's last pangkon cannot take the
  next word's first letter as its pasangan, and the word shows its pangkon. Plain text keeps the joins.
- No clips at first: the course's `facets` left out listening and speaking until a voice was cast (question 3; MMS
  since 2026-12-14).
- A Javanese a word-finally, and before such an a, is said [ɔ]: the Latin's one correspondence states the first and
  leaves the second for a reviewer (a correspondence reads the next letter, not the next syllable). Amended
  2026-12-14: both are stated (Open questions, below).

## Questions for the owner

1. Tradisional: Simplified writes no murda, mahaprana or swara. A second aksara orthography (`jv-Java/traditional`,
   transliterasi-jawa's Traditional output with the murda for names the owner lists) could be added beside it: is it
   wanted, and as a choice or a later track?
2. The Latin's é and è: accepted without their accents (everyday writing), or required (the dictionary's spelling,
   as es requires its accents, ADR 0148)?
3. A voice: MMS-TTS's Javanese (`facebook/mms-tts-jav`, CC-BY-NC-4.0) is a model of the language; OmniVoice may
   clone a Javanese speaker. Which should be heard first?
4. Dialects: the course is the standard of Yogyakarta and Surakarta. Should East Javanese (Surabaya) or Banyumasan
   forms be accepted where they differ?
5. A level card: Javanese schools drill "change it into krama" (owahana dadi basa krama). The sentences of one spec
   line are the same meaning in each level; a card could show one and ask the learner to type another level's (ADR
   0171's `transform`, with the level in place of the word). Is it wanted, and should it count as producing every
   word it changes?
6. Honour in composed sentences: the alus levels put a verb (or a possessed noun) in its krama inggil counterpart
   where its subject (or owner) is honoured (Bapakku isih saré, ngoko alus). ADR 0171's composer could swap a subject
   together with its verb's counterpart, by `concept`, in the alus levels alone: a swap the merge does not make, since
   no bound lexeme carries the honour. Is it wanted for jv, beside or instead of question 5's card?

## The owner's answers (2026-12-13)

1. Tradisional: "no, we can skip tradisional for now". No `jv-Java/traditional`. Corrected 2026-12-14 (the owner:
   "swara isn't 'traditional', it's a normal part of spelling and should be accounted for"): the question lumped the
   swara with the murda and mahaprana, but KAJ's Simplified writes them too, for loans and names. Built: a lexical
   form marks such a vowel with ˆ (as the owner's transforms do), jv-Java/simplified writes its swara, the course
   teaches six such words (u15) and the alphabet track a node of the five swara (packages/katantra/languages/jv/notes/rules.md).
2. é and è: "yes, they should be required". Built: jv-Latn/pujl's marks policy requires them (an accent left out,
   added or traded is another vowel, as es's, ADR 0148).
3. A voice: "let's try both, and see what sounds better". The bench is made (2026-12-13; the reference library's
   `nabu/notes/jv/voice-bench`: its README, clips and scripts): twelve of the course's sentences, every level, said
   by MMS-TTS's Javanese (one voice; its vocabulary has no é or è, so it says them as e) and by OmniVoice (language
   jv) cloning a woman and a man of OpenSLR 41 (Javanese, CC BY-SA 4.0). Whisper's round trip (as jw: its Javanese is
   weak) gives a mean CER of 0.23 for MMS, 0.15 and 0.13 for OmniVoice's woman and man; but Whisper writes the [ɔ] of
   an open final a as o (Dino, Puniko, kulo), which MMS says and the CER counts against it, while OmniVoice is
   heard as Dina, Punika (an Indonesian-like [a]?). The ear decides.

   The owner listened blind (2026-12-14, the bench as an artifact: each sentence's three clips in random order,
   right, passable or wrong, and whether a final a was [ɔ]): MMS 9 right, 2 passable, 1 wrong, the [ɔ] heard in all
   five sentences that have one; OmniVoice's woman 8, 1, 3 (2 of 5), its man 5, 1, 6 (0 of 5). Every OmniVoice
   clip judged wrong was a sentence whose open final a it said [a]. A second round (the library's
   `nabu/notes/jv/voice-bench/round-2`) gave OmniVoice six more OpenSLR 41 speakers and the text respelled with -o
   where Javanese says [ɔ] (apa as opo, the reference's transcript too): Whisper then heard o, as written, from every
   speaker, and a from the same speakers given the spelling as it is. The spelling did it, not the speaker; the
   owner: "that's just not reliable. I think we'll need MMS."

   Built (2026-12-14): provider `mms` (nabu.audio.providers `MmsProvider`: a pinned facebook/mms-tts-<iso>
   checkpoint, seeded, 0.15 s of silence before the speech, without which the first sound is clipped); one voice
   reads every line (ADR 0078), the Latin, its é and è given as e (`mms_text`: a letter its vocabulary lacks is read
   without its marks). Clips are CC-BY-NC-4.0, made without the round trip (`--no-check`: Whisper's Javanese cannot
   judge them) and timed by forced alignment over eSpeak NG's Indonesian (jv-Latn/pujl's `speech.phones`: eSpeak NG
   has no Javanese). Its quality is `good` (a model of the language, ADR 0091); every clip waits for a listener in
   the audio check. The course's `facets` are all of them now.
4. Dialects: "no, just standard, Central Javanese". No regional forms are accepted.
5. The level card: "yes, that's a great idea". Built (template `level-change`, core `makeLevelChange`): a sentence
   of a node is shown in its levels with what it means, and the learner types the same line where it is right in
   levels it is not (`levelCounterparts`: the same node, translations and persons, disjoint levels; nothing in the
   bundle links them). The level asked is named as any prompt into Javanese names it (a situation where the unit's
   `registerPrompt` says so). It asks and credits only the words whose lexemes the sentence shown does not write
   (kula and badhé of "Aku arep ngombé kopi." → "Kula badhé ngombé kopi."), as `transform` does. A sentence written
   once (right in every level) has none. On a walk of the path it is 69 of 1,431 cards on the main track and 146 of
   2,325 on the closed-first (`perSession: 1`, prior 0.6, a guess: REVIEW on real logs).
6. Honour in composed sentences: "yes, exploring all of the levels is important". Built (2026-12-13; jv's
   `composed: true`, bundle format 19). Honour is head-marking by concept: language.yaml's `phrase` has a subject
   pronoun make its verb or adjective mark its `Polite`, but only the value `marksOnly` names (`{Polite: [Elev]}`),
   and the head marks it by taking its base's counterpart of the same `concept` that has it (turu → saré), or,
   the honour given up, one that has none of those values (ngunjuk → ngombé, which has no level of its own); a
   counterpart is never a lexeme it lists. A pronoun stores its person and kind (`Person`, `PronType`), so the
   composer swaps a subject only for another of the same person: never sapa for apa (an interrogative or a relative
   is not swapped at all). A composed sentence is tagged with the levels every word of it is said in
   (`BundleComposed.tags`); a swap whose words share none makes nothing, and `transform` and `compose-gloss` name
   the composed sentence's levels, not its source's. Two cautions keep it from teaching a mixed line. A swap that
   gives honour or gives it up is not made while another word of the phrase has a counterpart on the other side of
   it (kersa, putra, rama may honour the same person: no kowé kersa ngunjuk). And it is not made where the head has
   counterparts but none with the honour (krungu and mireng, and no midhanget in the lexicon; bali, whose kondur is
   mulih's): a word with no counterparts at all (nulis) honours as it is. So the course composes 8 sentences, all of
   someone spoken about (Panjenengané lagi dhahar, Dhèwèké takon apa?, Piyambakipun takèn punapa?). The second
   caution is the lexicon's gap: adding the krama inggil the references give (midhanget, ndangu, ngasta, mundhut,
   ngentosi, kondur for bali) to a unit would let the alus levels' sentences for the one spoken to through
   (REVIEW: which, and in which unit).

And: "You should model the suffixes. That's important." Built the same day (above: the suffixes).

## The owner's answers (2026-12-14)

1. The lexicon's gap for honour (answer 6's last caution): "fix that". Built: the krama inggil the references give
   (midhanget, ndangu, ngasta, mundhut, kondur) are taught, so the composer makes sentences that honour the one
   spoken to in the alus levels (panjenengan pundhut, dhahar, midhanget): 12 composed sentences, 4 of them so.
2. Grammar: "fix it", every affix the course lacked (packages/katantra/languages/jv/notes/rules.md, "The rules"). Built: krama's passive by a
   person (`pass.kr`: kula waos); ke- (PASS.POT, `Mood=Pot`), ka- (PASS.FORM, `Style=Form`) and the infix -in-
   (PASS.ARCH, `Style=Arch`, `rule:jv-infix`); the irrealis -a beyond the command (`irr`, `Mood=Irr`, ngoko); the
   doubled verb with changed vowels (`dwi`, `Aspect=Iter`: mloka-mlaku), by a new allomorph key, `copy` (the schema's
   reduplication: the word as made inside the lexeme written again on its side, its form between; vectors in
   packages/katantra/vectors/realise-merge.json), on the verbs of class `salin-swara` alone, with `rule:jv-salin-swara`; and -i,
   -aké and -aken as heads that merge onto any verb, so a learner applies them as rules (gates ask them on verbs the
   lessons never wrote with them), a word whose meaning is not its parts' still a lexeme of its own. The nasal prefix
   writes nothing before a stem already nasal (`rule:jv-nasal|m`: mireng, mlaku). A unit more on each track (u15,
   cf13, cv13) teaches them; gate.missing finds none short. Every line REVIEW.
3. The [ɔ] in jv-Latn's sound statement: asked what there is to fix (below, "Open questions").
4. Tradisional and native review: deferred.

### Open questions

- (Settled, the owner, 2026-12-14: "seems good".) The [ɔ] of the syllable before a last [ɔ]: jv-Latn/pujl states it
  with a correspondence context of its own, `rest` (what follows, to the word's end: a consonant or more, then a or
  o), so opo for apa is orthographic twice over. Its cost: the statement reads an o there as [ɔ] too, so lara and
  loro, kana and kono say the same (all four are words of the course, so typing one for another is still another word).

The owner's "not sure yet, leave those as open questions" (2026-12-14), each Claude's drafting:

- Which verbs double with changed vowels (class `salin-swara`: mlaku, bali, wangsul, maca, lungguh, nulis, turu,
  tuku, takon, adus), and which take ke-, ka- or -in- in use.
- Which verbs take no voice prefix (`no-voice`: lunga) or a bare active (`bare-active`: tuku), and the passive stems
  that are not the active's (adol, dol).
- Whether krama lugu and ngoko alus keep honouring the speaker's own family before an addressee of standing (the
  course keeps it; krama alus gives them krama: bapak kula saweg nedha).
- The eight situations that stand in for a level's name in prompts and the level each is given (course.yaml
  `situations`: a friend and a younger sibling ngoko lugu, an older sibling and an older friend ngoko alus, a stranger
  and a seller krama lugu, a teacher and a grandparent krama alus).
