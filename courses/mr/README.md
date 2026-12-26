# mr: Marathi

A course in standard Marathi (`mr-Deva-IN`) for adult English speakers starting from nothing, A1 to early A2 in ten
units ([ADR 0169](../../docs/adr/0169-marathi.md), Proposed). This file is the brief the drafts were written from,
brought up to what was built. Every sentence, story line and scenario is an LLM's draft (`llm:claude@mr-draft-v1`,
status draft) and compiles clean; [REVIEW.md](../REVIEW.md#mr-marathi) lists what a reviewer who speaks Marathi
should look at first.

The unit files and the lexicon were written by a generator kept in the reference library
(`nabu/notes/mr/generator`: one line a sentence in a compact notation, each token realised and spelled through
@nabu/core and checked against the rules). Edit the units here directly, or the specs there and run the generator
over them in order (`python3 gen.py <repo> main`, `closed-first`): introductions are counted across units.

The grammar comes from the library's books (facts only, never their sentences, dialogues or translations):

- **DS**: Deshpande & Salpekar, *Teach Yourself Marathi* (1991): the endings, what a postposition stands on, the
  order of the grammar. Its text layer is OCR of uneven quality: read Devanagari from page images.
- **P**: Pandharipande, "Marathi", in Cardona & Jain, *The Indo-Aryan Languages* (2007), and Masica, *The Indo-Aryan
  Languages* (1991): the outline.
- **DW**: Dhongade & Wali, *Marathi* (2009): a reference grammar with a clean text layer in a phonemic
  transcription; the noun's plural and oblique by gender and final sound (pp. 41-47), the pronouns (pp. 48-55), the
  verb's tenses and moods (pp. 61-104), agreement (ch. 5). The paradigms were checked against it on 2026-12-04.
- Navalkar, *The Student's Marathi Grammar* (3rd ed., 1894): an OCR'd scan in the spelling before the 1962 rules;
  not used for forms.

The library's English-Marathi dictionary (1997) is a scan whose text layer is unreadable, so the words, their
spellings and glosses are still Claude's knowledge of the standard language, checked against the grammars where they
speak; a doubtful word can be looked up on its page image.

## Who it is for, and what follows from that

- **An English speaker who cannot read Devanagari.** The alphabet track (units/abc.yaml) teaches the letters and the
  vowel signs beside the units, as Marathi primers do (the barakhadi: क का कि की …), and a transcription can be shown
  over every word (below) until the script is read.
- **A verb that says who speaks.** मी जातो is a man going, मी जाते a woman; तू जातोस, जातेस. Sentences where the verb
  marks a speaker's or a listener's gender are drafted for both and tagged (ADR 0075): a woman speaks 35 of them, a
  man 34. तू (one person, familiar) and तुम्ही (several, or one politely) are tagged `addressee: sg|pl` and `address`.
- **A past that agrees with its object.** With a transitive verb the doer takes -ने and the verb agrees with what was
  done (मी आंबा खाल्ला, मी पोळी खाल्ली): unit 8 teaches it, after the intransitive past of unit 7.
- **Postpositions written joined** (घरात, आईने, शाळेत): each is a word of its own on the noun's oblique stem, so a
  tap glosses it and its noun apart, and the gloss dialog's Leipzig line shows the oblique (OBL).

## The people

Friends and neighbours who come back from unit to unit; no stand-in for the learner.

| Who | |
|---|---|
| **Priya** (प्रिया) | A student; gets up early and learns English in the evening (unit 5), plans a trip to the village (unit 9). |
| **Amit** (अमित) | Priya's older brother, a teacher (unit 2); hungry in unit 3. |
| **Rahul** (राहुल) | Priya's friend; the first voice of unit 1; a guest at Ganpati (unit 10). |
| **Neha** (नेहा) | A friend; ill on a rainy day (unit 7), a day in Pune with Seema (unit 8). |
| **Seema** (सीमा) | Looks at Priya's family photograph (unit 2); lives in front of the temple (unit 4); buys mangoes (unit 6). |
| **Sunil** (सुनील) | Asks the way to the temple (unit 4); sells mangoes (unit 6); late for school in the rain (unit 7). |

The roleplay scenarios (one a unit) bring people of their own: Vidya, Kulkarni aaji, Sunanda, Mr Joshi, Meera,
Shantabai, Anil, Nirmala, Prakash and Mrs Deshmukh, in Pune, Mumbai, Nagpur and Satara.

## Conventions

- **Course:** `id: mr`, target `mr-Deva-IN`, one orthography `mr-Deva/standard`, support `en`, lexicon `mr`.
  `iPlusOne: 2`, `wordParts: true`, `consistentReadings: true`.
- **The transcription** (scheme `marathi-transcription`, profiles/mr-Latn.transcription.yaml): ISO 15919's letters as
  the word is said, with no schwa the word does not say (मुलगा mulgā, करतो karto; ṁ for the anusvara). Pinned on every
  token by `cd pipeline && uv run nabu readings ../courses/mr --scheme marathi-transcription` from the token's form,
  never by hand; shown as ruby, never typed or graded.
- **Units:** `units/uNN.yaml` (main), `units/cfNN.yaml` and `units/cvNN.yaml` (closed-first), `units/abc.yaml`
  (alphabet). Node ids `mr.uNN.<slug>`, sentence ids `s.uNN.<n>`, story nodes last.
- **Lexicon:** packages/katantra/languages/mr/lexemes.yaml (flat, sorted by id), packages/katantra/languages/mr/language.yaml (the dimensions, the rules,
  labels, `closed`). A lexeme's `form` is the transcription's notation, `_` marking a conjunct (packages/katantra/languages/mr/notes/rules.md).
- **Tokens list the lexemes they write** (the merge model, ADR 0158): घोडे is `{lexeme: ghoda, base: true}, {lexeme:
  dir.pl}`; मोठी is `motha` + `f` + `dir.sg`; उठते is `uth` + `prs` + `f` + `1sg`; घरात is `{lexeme: ghar,
  surface: घरा, base: true}, {lexeme: obl.sg}, {lexeme: ta, surface: त}`: a postposition carries its own surface and
  the base the letters before it. Never `feats` on a noun, adjective or verb; the pronouns and demonstratives
  still choose their case (मी, मला; तो, त्याने).
- **Accept sets** (ADR 0085): the subject pronoun the verb names may be left out; a time word may stand before or
  after the subject (सकाळी मी उठते); आम्ही or आपण for an English "we"; ते, त्या, ती for "they" whatever the gender;
  the English takes "a" and "the" wherever Marathi says neither.
- **Stories:** one a unit on its last node, 9 to 12 lines, with `choose`, `arrange` and `complete` questions (ADR 0132).
- **Scenarios:** one a unit, after its last lesson (the generator's `scenarios.py`).
- **Provenance and license:** the course default (`llm:claude@mr-draft-v1`, draft; CC-BY-SA-4.0). Pictures are the
  course library's (courses/images), shared with the other courses.

## The tracks

| Unit | Main track | Lessons |
|---|---|---|
| u01 | Hello | names, who, a student, yes and no, this and that |
| u02 | My family | family, children, grandparents, big and small, liking, whose |
| u03 | Food and drink | drinking, eating, liking, wanting, hunger and thirst, sweets |
| u04 | Where is it? | where, going, living, places, on and in, in front and behind |
| u05 | Every day | morning, night, reading and writing, languages, work, now |
| u06 | At the market | numbers, how many, buying and selling, giving, having, colours |
| u07 | Yesterday | went, came, was, sat and slept, rain, what happened (the intransitive past) |
| u08 | What did you do? | ate, saw, did, brought, said (the past with -ने) |
| u09 | Tomorrow | will go, will do, weather, if, meeting, plans (the future) |
| u10 | Ganpati at home | the festival, welcome (the command), to do (-आयला), having done (-ऊन), for, because |

**Grammar words first** (ADR 0162; docs/rules/mr-closed.md): cf01 to cf11 teach the pronouns, the copula, the
possessives, the oblique and the postpositions, the verb's tenses and forms, the numbers and the conjunctions over 36
open words (47 lessons, 196 sentences, no stories); cv01 to cv08 then teach the main track's vocabulary with its
lessons and stories (61 lessons, 325 sentences, 8 stories).

**Devanagari** (units/abc.yaml, ADR 0088, 0133): eight lessons of letters and vowel signs, each sign taught on क and
found in words wherever it stands; a conjunct is read as its letters (त्र is त and र). The profile's
`scriptTrack.marks` names the signs for the track alone, so grading never takes a vowel sign for a mark.

## Audio

Two OmniVoice voices designed from speaker attributes (ADR 0169, question 4, the owner's choice by ear): mr-f, a young
woman, and mr-m, a middle-aged man, each a reference every clip clones (courses/mr/audio/voices). Every sentence, story
line, word and letter has a clip, 1,285 items in 1,054 files (items said alike share one), made on a Modal T4
(pipeline/modal/audio_gpu.py, 2026-12-04) and given word timings by `nabu audio align`. Clips are CC-BY-NC-4.0 (the
weights). Whisper reads Marathi poorly, so its round trip holds back 258 clips (all but five of the lone letters among
them) and leaves 738 in review; a listener passes or rejects them in the audio check (debug mode, `#/mr/<orth>/audio`;
`nabu audio verdicts`). After a sentence changes: `nabu audio generate ../courses/mr` on a GPU, align, `pnpm bundles`.
