# jv: Javanese

A course in Javanese as Yogyakarta and Surakarta speak it (`jv-Java-ID`), for adult English speakers starting from
nothing, A1 to early A2 in fourteen units, in every speech level, in aksara Jawa and in Latin letters
([ADR 0174](../../docs/adr/0174-javanese.md) and [ADR 0175](../../docs/adr/0175-speech-levels.md), Proposed). This
file is the brief the drafts were written from, brought up to what was built. Every sentence, story line and lexeme is
an LLM's draft (`llm:claude@jv-draft-v1`, status draft) and compiles clean; [REVIEW.md](../REVIEW.md#jv-javanese)
lists what a reviewer who speaks Javanese should look at first.

The unit files and the lexicon were written by a generator kept in the reference library (`nabu/notes/jv/generator`:
one line a sentence, written once by concepts and spelled in each speech level it is taught in, each token realised
and spelled through @nabu/core and each aksara sentence checked against the owner's transliterator). Edit the units
here directly, or the specs there and run the generator over them (`python3 gen.py <repo>`): introductions are
counted across a track's units in order.

The grammar and the words come from the library's books (facts only, never their sentences, dialogues or
definitions):

- **W**: Wedhawati et al., *Tata Bahasa Jawa Mutakhir* (2001): the voices and their prefixes, the definite and
  possessive suffixes, the derivational suffixes (-i, -aké, -aken, -an), the speech levels.
- **R&W**: Robson & Wibisono, *Javanese-English Dictionary* (2002): every word's speech level (ng, kr, ki, ka) and
  its counterparts in the others; the course's words were checked against its headwords.
- Robson, *Javanese Grammar for Students* (1992), Horne, *Beginning Javanese* (1961), and Suharno, *A Descriptive
  Study of Javanese* (1982): the outline, and the order a beginner meets the grammar in.
- **PUJL**: *Pedoman Umum Ejaan Bahasa Jawa Huruf Latin yang Disempurnakan* (Balai Bahasa DIY, 2011): the Latin.
- **KAJ**: Tim Kongres Aksara Jawa I, *Tata Tulis Aksara Jawa: Simplified dan Tradisional* (2021): Simplified, as
  the owner's transliterator (transliterasi-jawa) writes it.

## Who it is for, and what follows from that

- **An English speaker who cannot read aksara Jawa.** Aksara is the course's first orthography: what a learner sees
  unless they choose Latin. The alphabet track (units/abc.yaml) teaches the carakan, its signs and its pasangan beside
  the units, and each word's Latin spelling can be shown over it (ruby, scheme `pujl`) until the script is read. A
  learner who would rather type Latin picks the Latin orthography; the aksara one is answered by choosing and building
  words and by typing aksara (a keyboard app's Javanese layout), the words run together or spaced as the learner
  likes: a slip, a word in another speech level and a word left out are found word by word (ADR 0174).
- **Every speech level.** Javanese says a thing differently to a friend and to an elder: ngoko lugu (plain), ngoko alus
  (plain, honouring the one spoken to), krama lugu (polite) and krama alus (polite, honouring the one spoken to and
  humbling oneself); someone honoured who is spoken about takes krama inggil in every level (Bapakku lagi dhahar). A
  sentence is written once by its meaning and spelled in each level it is taught in; its `register` tags are every
  level it is right in, and a prompt into Javanese says which (ADR 0175: 1,212 sentences are right in two levels, 476
  in one, 17 in all four). The levels come in together from unit 1, never ngoko first. A prompt names the level
  in the first units, then a situation that calls for it as often as the level (u05-u09, cf05-cf12), then the
  situation alone (u10 on, cv01-cv12): "to your teacher", answered "to your teacher: krama alus" (course.yaml
  `situations`, drafts).
- **Voices, not tenses.** A verb takes the active's nasal prefix (maca, nulis) or a passive's (diwaca, dipunwaos,
  dakwaca, kokwaca); time and aspect are words (wis, lagi, arep; sampun, saweg, badhé). Unit 8 teaches the passive.
- **No gender, no person on the verb.** Javanese marks neither: no `persons` tags. English accept sets give he, she and
  they for dhèwèké, piyambakipun and panjenenganipun, and the tenses English must choose and Javanese leaves open.

## The people

Friends, family and neighbours who come back from unit to unit; no stand-in for the learner.

| Who | |
|---|---|
| **Budi** | A schoolboy; the first voice of unit 1. Speaks krama alus to his elders and ngoko to Sari. |
| **Sari** | Budi's friend: her family (unit 2), the food stall (unit 3), a trip to Solo (unit 7), her lost bag (unit 8). |
| **Bu Wulan** | Budi's teacher (units 1, 2, 9); speaks krama lugu to Budi in greeting, ngoko in class. |
| **Bu Tutik** | Budi's mother (unit 5): asks in ngoko, is answered in krama alus. |
| **Pak Heri** | A fruit seller at the market (unit 6), in krama lugu with Budi. |
| **Pak Rudi** | A man in the street who shows Budi the way (unit 4). |
| **Simbah Slamet** | Budi's grandfather, visited in unit 10: answers his grandson in ngoko. |

## Conventions

- **Course:** `id: jv`, target `jv-Java-ID`, orthographies `jv-Java/simplified` (first) and `jv-Latn/pujl`, support
  `en`, lexicon `jv`, `registers` the four levels. `iPlusOne: 2`, `wordParts: true`, `consistentReadings: true`;
  `facets` recognize, produce, read-script and write-script (no clips yet).
- **Aksara** (`jv-Java/simplified`, profiles/jv-Java.simplified.yaml): Simplified's twenty letters and the swara of loans
  and names (Amérika ꦄꦩꦺꦫꦶꦏ, Inggris ꦆꦁꦒꦿꦶꦱ꧀: ˆ before the vowel in the lexical form), no murda or mahaprana. The source writes U+200B between words (`segmentation.wordMark`): the compiler checks them and drops them
  from texts, so no learner sees one (they would keep the font from joining a word's last pangkon to the next word's
  pasangan); the accept sets keep them, the words a typed answer is graded by (ADR 0174: an answer typed with or without
  spaces is cut into the words of the accepted answer it is closest to). A ZWNJ where KAJ keeps a third tier from a
  stack (never before panjingan la or wa, which KAJ lets stack: bapak mlaku). Never written by hand: the generator writes both orthographies from one spec line and checks the aksara against
  the transliterator.
- **Latin** (`jv-Latn/pujl`): PUJL, é and è with their accents as a dictionary writes them, and an answer must write
  them too (the owner, 2026-12-13: e, é and è are three vowels), dh and th, a doubled word with a hyphen (bocah-bocah). Every aksara token pins its PUJL spelling as its reading.
- **Units:** `units/uNN.yaml` (main), `units/cfNN.yaml` and `units/cvNN.yaml` (closed-first), `units/abc.yaml`
  (alphabet). Node ids `jv.uNN.<slug>`, sentence ids `s.uNN.<n>`, story nodes last.
- **Lexicon:** packages/katantra/languages/jv/lexemes.yaml (flat, sorted by id), packages/katantra/languages/jv/language.yaml (the levels and their scopes,
  the voice rules, labels, `closed`). A lexeme's `form` is its PUJL spelling with `+` where an affix joins; a lexeme
  that has a counterpart in another level stores its `Polite` and a `concept` they share (concept:eat: mangan, nedha,
  dhahar). packages/katantra/languages/jv/notes/rules.md says how the rules were built.
- **Tokens list the lexemes they write** (the merge model, ADR 0158): mangan is `{lexeme: av}, {lexeme: mangan, base:
  true}`; dipunwaos `{lexeme: dipun}, {lexeme: maos, base: true}`; bukuné `{lexeme: buku, base: true}, {lexeme: e}`;
  bukuku `buku` + `ku`. Never `feats` on a token.
- **Accept sets** (ADR 0085): a time word first, after the subject or last; a yes-or-no question with or without its
  apa (punapa); ana (wonten) before ing left out or not; kana (ngrika) for an English "there" and kaé for "that",
  beside the kono (ngriku) and kuwi the sentence says; other wordings a spec line lists (`+` lines). English: he or
  she, the tenses Javanese leaves open, "a" and "the" where Javanese says neither.
- **Stories:** one a unit on its last node, 5 to 7 lines, each line in the level its speaker uses to its listener,
  with `choose` questions, in five units one about the levels (why does Budi speak krama to Bu Wulan?).
- **Provenance and license:** the course default (`llm:claude@jv-draft-v1`, draft; CC-BY-SA-4.0). Pictures are the
  course library's (courses/images), shared with the other courses.

## The tracks

| Unit | Main track | Lessons |
|---|---|---|
| u01 | Hello | yes and no, greetings by the time of day, names, where from, how are you |
| u02 | My family | family words in every level, who, he and she, how old, young and old, whose name |
| u03 | Food and drink | eating and drinking (mangan, nedha, dhahar), tasty, wanting |
| u04 | Home and town | where, there is, the house, big and small, near and far, the town |
| u05 | My day | getting up, bathing (adus, siram), night, going, studying, already and not yet |
| u06 | At the market | the numbers in ngoko and krama, how many, buying, the price, paying |
| u07 | Plans | when, with whom, coming back, the weather |
| u08 | Done to it | the active prefix, fetching and sending, the passive di- and dipun-, dak- and kok-; verbs met in the passive alone (methik, nyimpen, nggoreng …), whose active a gate asks |
| u09 | Asking and telling | asking, knowing, can and must, because |
| u10 | A visit | at the door (kula nuwun, mangga), visiting, offering, taking leave |
| u11 | Around us | here, there and over there (kéné, kono, kana; ngriki, ngriku, ngrika), animals, trees, stars and fire, the body, new and old |
| u12 | All together | times of day and of the year, many and all, only and also, then, for, the one that, don't (aja, sampun), let's (ayo) |
| u13 | For others | derived verbs in every level: -aké and -aken (nukokaké, numbasaken), -i (nunggoni, ngirimi; mènèhi, nyukani, maringi, ngaturi), -an nouns (tulisan, seratan, dolanan) |
| u14 | Do it! | commands in ngoko: -a (mangana, tukua), -en (panganen, cekelen), -na and -ana on derived verbs (tukokna, tunggonana); krama's mangga with the passive or a verb of no voice |

**Grammar words first** (ADR 0162; docs/rules/jv-closed.md): cf01 to cf12 teach the pronouns in every level, the
demonstratives, the possessives, where and the prepositions, going and coming, the aspect words and negation, the
numbers, the time words, can and must, the passive's prefixes, the conjunctions and the commands over few open words
(51 lessons, 412 sentences, no stories); cv01 to cv12 then teach the main track's vocabulary with its lessons and
stories (72 lessons, 602 sentences, 12 stories).

**Aksara Jawa** (units/abc.yaml, ADR 0088, 0133): ten lessons, 33 letters and signs and the 22 pasangan: the carakan
in its order (ha na ca ra ka …) over four, with suku, wulu, taling and pangkon among them; then taling tarung, pepet,
cecak, layar and wignyan; then cakra, keret, pa cerek and nga lelet; then the pasangan over four, those a word writes
most first (ba ta da ja pa: mbekta, kondur, banjur, sampun), those only two words meeting write last (nga nya ya tha,
pa cerek's and nga lelet's: arep ngombé), whose lesson drills words met before. Each sign is taught on ꦏ and found in
words wherever it stands; each pasangan is taught on a bare ꦏ (ꦏ꧀ꦧ, asked as k-ba) and is a letter of its own, found
wherever a letter follows a pangkon (ꦲꦩ꧀ꦧꦺꦴꦠꦼꦤ꧀ mboten needs pasangan ba). The profile's `scriptTrack.marks` names the
sandhangan for the track alone, so grading never takes a vowel sign for a mark, and `scriptTrack.subjoins` the pangkon
before a pasangan (ADR 0174).

## Gate sentences

The course finishes learning by gates (ADR 0173): 847 sentences no lesson shows, 398 on the main track and 449 on the
closed-first track (256 in its closed phase, 193 in its vocabulary units), each on its unit's last lesson. Each says
with words the track has taught something no lesson, story line or other gate says, in each level it is right in. They
ask what a learner can only show by using it on something new: every closed word (the pronouns, the numbers, the
demonstratives, the conjunctions) in a sentence of its own; the voices on verbs no lesson writes with them (the
nasal prefix on methik, nyimpen, ngethok, mbuwang, njaluk, nggoreng, masak and nampa, which the lessons write only in
the passive; di-, dipun-, dak- and kok- on others); -é, -ipun, -ku and -mu on nouns no lesson writes with them; the
commands -a and -en on verbs no lesson commands (njupuka, mlakua; gawanen, kumbahen, ombénen); and the
aksara's spelling rules on words written that way for the first time (a consonant before a suffix, a vowel sign, the
nasal before a stop at a word's start; a final l or r doubled before -é and -ipun: sambelé, montoré; keret and nga
lelet after a consonant: bayaren, pikiren, cekelen). A rule taken only inside derived words (the suffix's vowel,
tukokaké, nunggoni) is theirs, and no gate asks it. `cd pipeline && uv run nabu gates ../courses/jv` measures the
pool; the compiler's `gate.missing` finds none short. The generator writes them from its `specs/gates/<unit>.txt` (one line a
sentence, as a lesson's; `llm:claude@jv-gates-v1`, status draft).

## Audio

One voice, MMS-TTS's Javanese (`facebook/mms-tts-jav`, pinned; CC-BY-NC-4.0), chosen by the owner after two rounds
of blind listening (ADR 0174, answer 3): only it said an open final a as [ɔ]. It reads the Latin; its vocabulary has
no é or è, so it is given e, and which e it says is its own guess. It reads every line, a woman's too (ADR 0078).
After changing a sentence: `cd pipeline && uv run nabu audio generate ../courses/jv` (the speech group; a few
minutes on a CPU), `uv run nabu audio align ../courses/jv` (word timings, by eSpeak NG's Indonesian phones), then
`pnpm bundles`. No round trip: Whisper's Javanese is too weak to judge a clip. Every clip awaits a listener in the
audio check (`#/jv/jv-Latn.pujl/audio`, debug mode).
