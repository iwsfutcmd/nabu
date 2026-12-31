# Marathi (courses/mr)

Notes for this language only; the root CLAUDE.md applies too. Its lexicon is packages/katantra/languages/mr, its rules in notes/ there (docs/rules/mr-closed.md: the closed-first track).

## The course (see docs/adr/0169)
- courses/mr is standard Marathi (mr-Deva-IN) for English speakers, A1 to early A2; the brief is courses/mr/README.md,
  the rules packages/katantra/languages/mr/notes/rules.md. Facts from Deshpande & Salpekar (1991; its text layer is OCR: read Devanagari from page
  images), Dhongade & Wali (2009: clean text; the paradigms are checked against it), Pandharipande (2007) and Masica
  (1991); the library's dictionary is a scan without a text layer, so the words are Claude's. Notes in
  `nabu/notes/mr/`. Every sentence is an LLM's draft (REVIEW). Voices (ADR 0169, the owner, 2026-12-03): OmniVoice designing
  two (mr-f, mr-m: `nabu audio cast --instruct`), cloned for every clip, CC-BY-NC-4.0; clips are made on a GPU
  (Kaggle, or Modal through pipeline/modal/audio.sh when Kaggle's queue stalls), then `nabu audio align`.
- One orthography, mr-Deva/standard, in Noto Sans Devanagari (@nabu/ui fonts.css). Vowel length is not contrastive
  (the owner, 2026-12-13): ि/ी and ु/ू are fixed correspondences, free in proper nouns (`freeIn`, 2026-12-19: अमित or
  अमीत, never a spelling card), the vowel signs read as units of their own
  (`sound.splits`); श/ष are not stated. A transcription (scheme
  `marathi-transcription`, ISO 15919 as said, but c j for ts dz and č ǰ for ch j: mulgā, cālto, čār) is ruby, never typed or graded; `cd pipeline && uv run nabu
  readings ../courses/mr --scheme marathi-transcription` pins it from each token's form, never by hand.
- A lexeme's form is that Latin (`_` a conjunct, `ṁ` the anusvara); the profiles' `spell` writes it. Merges from the
  start: a noun takes one lexeme for its case and number (`dir.sg`, `dir.pl`, `obl.sg`, `obl.pl`), an agreeing word a
  gender zero first (`m`, `f`, `n`), a verb its form (`prs`, `pst`, `fut`, `inf`, `ipfv`, `cvb`, `sup`, `imp.sg`,
  `imp.pl`) and, if finite, its person (`1sg` … `3pl`); a postposition (-ला, -त, -ने, -चा …) is a clitic word on the
  oblique (ADR 0166), listed with its own surface and its base with the letters before it (घरात: घरा + त), so it
  stays a lexeme of the token; the genitive -चा takes its agreement from zeros merged onto it (`m` + `dir.sg`, `obl`
  before a postposition). A pronoun merges its case (`dir`, `obl`; the owner, 2026-12-08). Case=Obl glosses OBL, VerbForm=Sup SUP (packages/katantra/languages/gloss-labels.yaml).
- The verb says a speaker's and a listener's gender (मी जातो, जाते): such sentences are tagged and drafted for both,
  तू and तुम्ही `addressee: sg|pl`. A past with -ने agrees with its object (मी आंबा खाल्ला, पोळी खाल्ली); मी and आम्ही
  take no -ने. That is language.yaml `phrase` (packages/katantra/languages/mr/notes/phrases.md, written by Katantra's `npm run notes mr`): a verb that takes an
  object stores `Subcat: Tran`; a past one agrees with its `obj`, any other finite verb with its `nsubj` (a pronoun its
  person and number only, a noun its gender too); adjectives and possessives `agrees` with their noun. An object with
  -ला, or none, leaves a past verb neutral (n + 3sg; an oblique `obj` merges only onto that: Dhongade & Wali pp.
  179-182). तू alone of the doers is marked there too, by `2sg.subj` (-स, UD's [subj] layer) after the object's agreement
  or the neutral ending (तू आंबा खाल्लास, पोळी खाल्लीस, मुलाला पाहिलेस; #458, REVIEW), never `2sg`; in a negative it is on
  नाही (केले नाहीस). Write -स in every line; an answer may leave it out beside तू (`unmarked`; `nabu variants` adds it),
  never with तू left out too. तुम्ही's -त there (`2pl.subj`: तुम्ही आंबा खाल्लात) is optional: lessons write it (mr.u08.you-all, mr.cf09.you-all; #714), and an
  answer may leave it out. A subject pronoun drops where its verb marks it: a personal one or the distal तो/ती/ते (`Deixis: Remt`),
  never हा (`Prox`) nor a noun (#245; `nabu variants ../courses/mr --write`).
- An animate object takes -ला (nouns of the class `animate`: people, कुत्रा, मांजर; #603): beside a past verb a bare one is
  refused, and so is a thing with -ला. `whom` (u08, cv06) teaches it against a bare thing; `was-doing` and `has-done` there the
  past progressive (करत होता) and the perfects (गेला आहे, गेला होता). In a perfect the participle and the auxiliary both
  agree, so state the subject's or object's head on the token, always the participle.
- आपण is two lexemes, said and written alike (#776): `apan`, we (you and I), with आम्ही's verb, and `apan.formal`, you, with
  तुम्ही's (आपण जातो, आपण जाता). A line with the second is tagged `address: polite`, to one person or to several (`addressee: sg|pl`); one
  with the first has no `address`. It is taught in mr.u09.plans, after "we" (mr.u09.meet), and in mr.cf02.who. "To one person,
  polite" fits तुम्ही and आपण alike, so every line so tagged takes both (and आपले beside तुमचे). A plain `addressee: pl` is तुम्ही
  alone: to a group आपण is for formal occasions (Berntsen & Nimbkar 1975, p. 43), which the tag then says with `address: polite`.
- The subject's own thing is आपला (`apla.own`), taught in mr.u06.own and mr.cf09.own (#699). माझा, तुमचा or तिचा there is
  not wrong (Dhongade & Wali 2009, pp. 265-266), so an answer may have it: `(आपले|माझे)` in every such line and gate.
- Composed sentences (ADR 0171, #81): `composed: true`, noun swaps one each. Idioms whose noun a swap would make
  nonsense are phrase lexemes (ADR 0170): काम करणे, जेवण करणे, भूक लागणे, तहान लागणे, पाऊस पडणे (kam-kar, jevan-kar,
  bhuk-lag, tahan-lag, paus-pad), both tokens naming the phrase; a new idiom of a noun and a verb joins them, never a
  bare noun beside its verb. Read `nabu compose ../courses/mr` by base lexeme after adding sentences.
- Every unit, the lexicon and packages/katantra/vectors/realise-mr.json, spell-mr.json were first the generator's (library:
  `nabu/notes/mr/generator`), which is superseded: the YAML is the source since 2026-12-15 (#17, #112). Edit it
  directly; never rerun the generator (its README says what it would undo).

## Closed-first track
- mr's closed-first track: units/cf01-cf11 and cv01-cv08 (each cv a main-track unit's lessons and story), written with
  the main track by the course's generator (superseded, above; `nabu/notes/mr/generator`: `gen.py` over one spec a unit, `cvspecs.py`
  writes the cv specs from the main track's); docs/rules/mr-closed.md lists every closed lexeme with Deshpande &
  Salpekar's pages (`closed_table.py`).
