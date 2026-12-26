# Javanese (courses/jv)

Notes for this language only; the root CLAUDE.md applies too. Its lexicon is packages/katantra/languages/jv, its rules in notes/ there (docs/rules/jv-closed.md: the closed-first track).

## The course (see docs/adr/0174-0175)
- courses/jv is Javanese as Yogyakarta and Surakarta speak it (jv-Java-ID) for English speakers, A1 to early A2, in
  every speech level; the brief is courses/jv/README.md, the rules packages/katantra/languages/jv/notes/rules.md and jv-closed.md. Facts from
  Wedhawati et al. (2001), Robson & Wibisono (2002: every word's level), Robson (1992), Horne (1961), the PUJL (2011)
  and KAJ (2021); notes and the generator in `nabu/notes/jv/`. Every sentence is an LLM's draft (REVIEW).
- The voice (ADR 0174, answer 3; the owner, 2026-12-14, over OmniVoice, which said an open final a as [a]): MMS-TTS's
  Javanese (provider `mms`, a pinned facebook/mms-tts-<iso> checkpoint, CC-BY-NC-4.0), one voice, reading the Latin
  with é and è given as e (`mms_text`). `nabu audio generate ../courses/jv` (speech group; CPU is enough), then
  `nabu audio align` (eSpeak NG's Indonesian phones: jv-Latn/pujl's `speech.phones`; eSpeak has no Javanese). No
  round trip (Whisper's Javanese cannot judge it); every clip awaits a listener in the audio check.
- Two orthographies, every sentence pinned in both: jv-Java/simplified (first), aksara Jawa as KAJ's Simplified and
  the owner's transliterator (transliterasi-jawa) write it, in Noto Sans Javanese, each token's PUJL pinned as word
  ruby (scheme `pujl`); and jv-Latn/pujl. The aksara source writes U+200B between words (`segmentation.wordMark`): the
  compiler checks them (`text.word-mark`) and drops them from texts, so no text shown carries one (it would keep a
  word's last pangkon from the next word's pasangan); the accept sets keep them, the words grading compares. Typed
  aksara is graded word by word (ADR 0174, `unitKind: "word"`): what the learner typed, run together or spaced, is cut
  into the closest accepted answer's words (core `cutIntoWords`), never by a dictionary; a slip is counted in code
  points (`typo.unit: code-points`). Show an answer again with `unitJoiner` (no spaces). Never write aksara by hand:
  the generator spells it through core and checks it against the transliterator, which is only a check: the course's
  aksara are its own (2026-12-15). A suffix's n written twice after a vowel (-ni after a prefix, -nana but after dak-
  or kok-) is `rule:jv-suffix-pasangan`, ː in the form, which jv-Java writes as a second na and jv-Latn leaves out;
  -kaké's k after a vowel is written twice by jv-Java's `spell`. The swara are Simplified's too (the owner, 2026-12-14):
  a loan's or a name's vowel with no consonant before it is marked ˆ in its lexical form (as the
  owner's transforms read it: ˆInggris ꦆꦁꦒꦿꦶꦱ꧀), which jv-Latn leaves out; a Javanese word keeps ha.
- Speech levels (ADR 0175): the four are language.yaml's `registers` (ngoko-lugu, ngoko-alus, krama-lugu,
  krama-alus); a lexeme's `Polite` (Infm, Form, Elev, Humb) says where it is said (`scopes`), a bound lexeme's
  `scope` likewise, and lexemes differing only in level share a `concept` (mangan, nedha, dhahar). A sentence is
  written once by concepts and spelled in each level it is taught in; its `register` tags are every level it is right
  in (`register.scope` stops a word said elsewhere). Krama inggil and andhap are said in every level (someone spoken
  about is honoured in all four; the one spoken to in the alus levels alone: panjenengan's own `scope`, and the
  generator's choice, which no lint can check). A word is said where all its lexemes are: lexemes said in no
  level in common make no word (core `assess`'s error `scope`: ulamipun, never ulamé; no ulamku). Affixes of a level
  share a concept too (-é and -ipun, di- and dipun-): a word made with a counterpart affix is `scope` (kopiné for
  kopinipun), and credit misses that affix alone. The forms said in no level (ulamé, dipunwaca), which the merge
  never makes, are a bundle lexeme's `mixed` (core `RealiseOptions.unsaid`, format 17): grading knows them, so a
  learner mixing levels hears "another way of speaking", never "another sound"; nothing shows them. Never teach
  ngoko first: every lesson brings in both.
- Honour is head-marking by concept (ADR 0174, answer 6): language.yaml's `phrase` has a subject pronoun make its verb
  or adjective take its counterpart with `Polite=Elev` (`marksOnly`: the head's base swapped by `concept`, never a
  lexeme it lists), or give it up. Only the composer reads it (jv `composed: true`): a swap that crosses honour is not
  made while another word could honour the same person (kersa, putra, rama), nor where the head has counterparts but
  no honorific. Pronouns store `Person` and `PronType`; question words are
  never swapped.
- Merges from the start: a verb requires a voice (`av`, the nasal prefix, `rule:jv-nasal` by the stem's first sound;
  `di`, `dipun`, `dak`, `kok`), classes `bare-active` (tuku) and `no-voice` (lunga, `requires: []`); a noun takes
  `e`/`ipun` (the definite) and the clitics `ku`, `mu`. A verb is stored as its base (pangan) and cited in the
  active (`citation: {Voice: Act}`: mangan). A new token lists its lexemes, never `feats`.
- Every unit, the lexicon and packages/katantra/vectors/realise-jv.json, spell-jv.json are the generator's (library:
  `nabu/notes/jv/generator`, its README gives the order: build_lex, cvspecs, gen, abc, vectors). Edit the specs and
  run it, or edit the YAML directly (then the specs are stale: say so in the library).
- Affixes (packages/katantra/languages/jv/notes/rules.md): -i, -aké and -aken are heads that merge onto any verb (a learner's rule; gates ask them
  on new hosts); a word whose meaning is not its parts' is a composite of its own (`lexemes: [tuku, i]`, ADR 0170), as
  are the nouns of -an. The vowel a suffix changes is `rule:jv-suffix-vowel` (tukokaké, nunggoni). Commands are ngoko
  alone: `imp` (-a) onto a finished active verb, `imp.pass` (-en, -nen) with no prefix; on a derived verb
  `rule:jv-imperative` makes -na, -kna, -ana, -nana; the irrealis `irr` (-a, ngoko) onto any finished verb. Krama
  commands with mangga, and its passive by a person is `pass.kr`, the bare verb after the doer (kula waos). `ke`
  (PASS.POT), `ka` (PASS.FORM) and the infix `in` (PASS.ARCH, `rule:jv-infix`: tinulis) are passives of their own.
  The doubled verb with changed vowels is `dwi` on a `salin-swara` verb: a `copy` allomorph (the schema's
  reduplication) and `rule:jv-salin-swara` (mloka-mlaku); on any other verb it is `none`. A rule taken only inside
  derived words is theirs: nabu.gates gates it on no word of its own.
- Gate sentences (ADR 0173) from the start: 526 on the main track, 567 on the closed-first, the generator's
  specs/gates/<unit>.txt (`llm:claude@jv-gates-v1`), each on its unit's last lesson; `gate.missing` finds none short.
  New ones come from `nabu gates build` (Gate notes): one spec line a level, its lexemes named, `register=` tags.
  The lessons write methik, nyimpen, nggoreng … in the passive alone so a gate asks their active (`rule:jv-nasal`'s
  branches). A voice's `none` before a no-voice verb is a gap (core `atomInventory`'s `gaps`): never gated. A bound
  lexeme writes through its `allomorphs` (ku, mu: one each), or it is taken for a zero.

## Closed-first track
- jv's closed-first track: units/cf01-cf13 and cv01-cv13 (each cv a main-track unit's lessons and story), written with
  the main track by the course's generator (`nabu/notes/jv/generator`: `gen.py` over one spec a unit, every level of a
  line from one spec); docs/rules/jv-closed.md lists every closed lexeme, ngoko and krama taught together.
- The infix after dh or th (`rule:jv-infix|h`; #30, `llm:claude@jv-second-words-30`): lessons write *dhinahar*, the gates
  ask *thinuthuk* (nuthuk, taught in the active), which no lesson line may write. Their clips are #654.
