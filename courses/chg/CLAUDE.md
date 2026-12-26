# Chaghatay (courses/chg)

Notes for this language only; the root CLAUDE.md applies too. Its lexicon is packages/katantra/languages/chg, its rules in notes/ there (docs/rules/chg-closed.md: the closed-first track).

## The course (see docs/adr/0128-0129)
- courses/chg is Chaghatay (literary Turki), read and written only (no audio; the script facets are its alphabet track's). One
  orthography, chg-Arab/standard, set in Nastaliq (Noto Nastaliq Urdu). Every word token pins `readings: {schluessel:
  …}`, Schluessel's transliteration (2018), shown as ruby over the whole word (the scheme's `ruby: word`), over new words until the learner chooses, and asked by
  char-read cards whose wrong options trade a vowel the script leaves open (the scheme's statement, REVIEW), then typed
  (transcribe, `typedByProfile`: graded by chg-Latn/schluessel) once a choice card has shown it (ADR 0131): a vowel's
  marks are `required` there (ä ö ü ā ī ū ē à: left out or moved, wrong) and so are those of š ž ḫ ǧ
  (`requiredLetters`: s for š is another sound; the letter traded for another is still a slip), another consonant's
  noted (ADR 0134 and its amendment);
  every lexeme pins its own in the lexicon (a verb's stem never stands alone). Never a second, Latin orthography (ADR
  0129).
  A line's readings stand level, a gap over its tallest word's ink, inside their box (ruby-lift.ts, ADR 0131 amendments).
- Arabic as Schluessel's typescript spells it: ک ی, ŋ as نک, the copula -dur after a ZWNJ (\u200c), other suffixes
  joined, a ZWNJ after a final vowel ه; Persian punctuation added. The Latin is his reading, not letter for letter.
- A lexeme's form is Schluessel's reading (the owner, 2026-11-28), with signs for what only the Arabic writes (a vowel
  written or not where the default says otherwise, آ, a twin letter, a letter written and not said, a shadda, a damma;
  · for the ZWNJ, in the readings too: širin·dur) and suffixes in archiphonemes (A U D G K Ğ); chg-Arab/standard's and
  chg-Latn/schluessel's `spell` give the Arabic and the reading from it (packages/katantra/languages/chg/notes/rules.md, the table; all REVIEW). The
  compiler checks a token's reading against its form (`form.reading`). packages/katantra/vectors/realise-chg.json and spell-chg.json
  are written by packages/core-cli/scripts/chg-vectors.ts: after a change, run it and read the diff.
- Suffixes are affix lexemes (`realises` a feature value, `allomorphs` by spelling: dat, past, pres, mis …) in a
  token's `lexemes`, one per morpheme: bardim is bar- + past -di + pp1s -m (ADR 0128 amendment; the past and the
  conditional take the possessive-type person endings pp1s pp2s pp2 pp1p (-ŋlar: pp2s + p3pl), the present -män … p1s …; -lar is p3pl); verbs are cited as stems with a hyphen (bar-). Homographs take a suffix (bar.go, at.name,
  kim.that, yuz.face). A derived word is a lexeme of its own (the owner, 2026-11-28: its meaning is not wholly its
  parts'): qoychi, never qoy + ci; its entry lists the lexemes it is made of (`lexemes`, ADR 0170), its form is the rules' for them
  (packages/katantra/languages/chg/notes/rules.md).
- chg merges (2026-11-28, packages/katantra/languages/chg/notes/rules.md): its suffixes say what they merge onto (`on`, `outside` for the order: stem +
  plural + possessive + case, S 3.4), a noun, name or pronoun requires a case, a verb a form, a finite tense a person;
  the unmarked cells are zeros a token lists with no surface (`nom`, `p3`, `imp.sg`), folded into the base's values;
  each a part where it is heard (ADR 0159: Merging lexemes notes), never scheduled alone. The present's -dur is the verb's person (`p3.dur`); a predicate's person is the copula's, a word of
  its own (`dur`, `cop.1s` …), bringing the subject's person under UD's [subj] layer (the predicate's own Number stays its own); you or they to several is that copula + `cop.pl` -lAr (-siz+lar, -dur+lar; 2026-12-03), and on a verb -siz or -dur + `p3pl` -lAr; -iŋizlar is `poss2` + `poss.pl` -lar (`Number[psor]`); a -lAr after -siz is -lär, after -ŋ, -ŋiz -lar, whatever the stem (Schluessel). A new chg token lists its zeros. Its labels
  (language.yaml) name every paradigm cell: a new cell needs one.
- Schluessel's book is CC BY-NC-ND: take facts from it (letters, suffixes, spellings, glosses), never his example
  sentences or the documents he composed (ch. 7). Stories are public-domain passages (Babur, the Tadhkira, Abu
  'l-Ghazi, Navai, Qasim Beg, the Prophets, a risāla) as he types them, in the source's spellings (فادشاه, پز, tep),
  with his reading in the Latin. PDF page = book page + 35; check Arabic on page images. Notes in `nabu/notes/chg/`.
- "You": sän tagged to one person, sizlär to several, siz (polite or plural) untagged; accept sets take the forms
  that fit. No gender: he/she in English accept sets.
- chg is pro-drop (the owner, 2026-12-08; S 4.3.3): accept sets take a sentence without its subject pronoun where a
  later word marks its person, a third person's -lAr left out (S 5.2.1, 6.3.1) and a copula's person left out beside
  its pronoun; biz and bizlär (a lexeme of its own) are both "we". These are language.yaml's `drop` and `unmarked`:
  after a new sentence, `nabu variants ../courses/chg --write` (packages/katantra/languages/chg/notes/rules.md, "Accept sets by rule"). Its
  subject merges onto its verb or predicate in the phrase merge, the head marking its person
  (language.yaml `phrase`, `marks`; packages/katantra/languages/chg/notes/phrases.md, packages/katantra/vectors/realise-chg-phrases.json). ul before a
  noun ("that") is `lexeme:ul.that`, a determiner, never the pronoun: no accept set drops it.
- Where Schluessel reads a scribe's spelling otherwise than its letters give (موغالستان Moǧulistān, شهریکه šahargä,
  صندوقدا ṣandūqta), the scheme lists it word by word, free, under REVIEW (as tiberian lists its qeres), and the
  reading stays his; a lexeme is spelled as his glossary spells it (موغولستان). An ezafe after a final ه is read as he
  writes it (شجرهٔ šajarah-i).
- balke is a conjunction (`CCONJ`, issue #207, owner's ruling 2026-12-20 "check the references"; REVIEW): Eckmann
  (1966, *Chagatay Manual*) §137a lists balki among the coordinating conjunctions joining words and clauses, §166 among
  those opening an adversative clause, and his glossary gives only "but; rather, on the contrary". Schluessel's (2018)
  glossary calls it an adverb (perhaps, even), but his one text use (ch. 16, the giant's story) opens a clause that
  outbids the one before, a conjunction's place. So it is one lexeme, a conjunction that ends the clause before it
  (language.yaml `CCONJ.clause`); "perhaps" (Uyghur belki) is not taught.
- Clause-joining wa and taqi (issue #442, the owner's way 1; Eckmann 1966 §137a, §164; REVIEW) state `head` (the
  conjunct after them) and `rel: cc` on their token, as UD attaches a cc; core `clausesOf` ends a clause there where that
  conjunct is a predicate (a verb, a word with a copula or a subject). A word-joining one (nan wä čay) states nothing,
  nor does a sentence-opening one (it has no clause before it in the line); one with no head never splits a clause
  (#118's choice). A new sentence whose wa or taqi joins clauses states it (s.cf01.27, s.cf09.20, s.cf09.40,
  s.cv02.78, s.03.17 and its story lines).
- The Arabic alphabet track (units/abc.yaml) asks a word as its lexeme's pinned Schluessel reading, a letter as its
  grapheme's chg-Latn/schluessel form (the scheme's `latin`, ADR 0133; that profile is the track's Latin side, not a
  course orthography); no verb stems (their hyphen).

## Closed-first track
- chg's closed-first track: units/cf01-cf11 and cv01-cv08, a vocabulary unit's story copied from a main-track
  passage; docs/rules/chg-closed.md lists every closed lexeme with Schluessel's page.

## Gate pool
- chg's pool (gate: true in every unit; `llm:` drafts, REVIEW) was written from its specs in the reference library
  (`nabu/notes/chg/gates/specs`; `nabu gates build --at node` rebuilds them); edit the specs and rebuild, or edit
  the YAML (then say so in the library).
