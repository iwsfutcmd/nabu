# Biblical Hebrew (courses/hbo)

Notes for this language only; the root CLAUDE.md applies too. Its lexicon is packages/katantra/languages/hbo, its rules in notes/ there (docs/rules/hbo-closed.md: the closed-first track).

## The course (see docs/adr/0082–0084, 0089)
- courses/hbo is Biblical Hebrew, never Modern: no voice may read its text. Voices read the pinned `tiberian`
  reading (SBL transliteration, acute on non-final stress, final "-" for maqaf-bound words), which
  packages/katantra/schemes/tiberian.yaml says in IPA (`rewrites.ipa`). The voice is Piper's Arabic `ar_JO-kareem-medium` (ADR 0089), given
  that IPA in its own signs (pipeline/src/nabu/audio/phonemes.yaml): Khan's vowels and stress, Arabic-bent
  consonants (vav [w], alveolar [r], ṭ ṣ as the voice's t̪ s̪, [jj], no aspiration). After a reading changes,
  `nabu audio generate ../courses/hbo` (speech and tts groups; minutes; MIT), `nabu audio align ../courses/hbo` (word
  timings), then `pnpm bundles`. It is read, not heard: its `facets` leave out listen and its voice is iffy (ADR 0091:
  no listening exercises; clips still play once a card is answered).
- Text is written pointed (WLC pointing, no accents, no meteg); `reverse` unpointed. The profile's marks set is
  the points only (what "Show vowel marks" hides and a vocalize card asks for); accents and meteg are removed in
  normalization. Write points and escapes in profiles with Python (chr(92)), never a heredoc.
- Every word token pins `readings: {tiberian: …}`, taken from the same pointed form in the Westminster Leningrad
  Codex (stress from its accent), or, for a form the Codex does not have (a new sentence: drafted sentences are fine
  for hbo, the owner, 2026-12-01), from a printed paradigm table (Pratico & Van Pelt's Charts, Lambdin; REVIEW,
  the table's page in the unit's header): never guess one. A regular paradigm form the Codex never attests may be
  used (the owner, 2026-12-20, #390: the gates s.cf11.63 אֲמַרְתֶּן and s.cf11.64 שְׁמַעְתֶּן keep perf-2fp's gate), marked
  REVIEW, its reading from the paradigm. A word in pause or with its stress drawn back reads otherwise than
  the same word elsewhere: label it `context: pause` or `context: nesiga` (ADR 0135); a maqaf-bound word's "-" must
  match the maqaf (`reading.bound`). Copy the word with its accents from the WLC and run
  `cd pipeline && uv run nabu tiberian <word>` (the scheme's `rewrites.reading`); keep a verse's ׃ on its last word (its
  meteg sign is then silluq). The divine name is ʾăḏōnāy (its qere).
- Readings stay SBL's (šāmərû); the scheme's `rewrites.ipa` says them as Khan, vol. I, describes (ADR 0084: silent shewa after a long
  vowel, the echo vowel, uvular resh, [ɟɟ]). A sound rule changes only with a page of Khan; listed rules are not modelled.
  The voice's Arabic consonants (ADR 0089) are Ben's choice, not Khan's: keep them in phonemes.yaml, never in the scheme.
- References (ADR 0084; notes in nabu/notes/hbo): Khan for sounds, Joüon–Muraoka for forms and stems,
  Holladay for glosses; for new sentences, paradigms from Van Pelt & Pratico's *Charts* (2007), Pratico & Van Pelt
  (2007) and Lambdin (1971), syntax from Waltke & O'Connor (1990) and van der Merwe et al. (1999). Contrast sets limited by `forms` (words whose tokens stand in those forms: a part of speech and
  feature values, `FormCondition`) carry the verb's person prefixes and endings and agreement; a noun's first letter
  and an infinitive's -ôṯ stay typos.
- A noun's gender is its lexeme's, stored only where language.yaml's `defaults` (-â, -t feminine) do not give it; its
  token lists its number and state (ADR 0132 amendment, ADR 0158): `sg`, `pl`, `du`, or bound to an owner `sg.cons`,
  `pl.cons`, `du.cons`, before a pronoun too (ADR 0167); nouns always plural list `pl` (מַיִם), אֱלֹהִים as God `sg`. הִיא, אַתְּ, זֹאת still choose `{Gender: Fem, Number:
  Sing}`; הֵם, אֵלֶּה plural. A new sentence's nouns need them; the agreement contrast (`forms: [{pos: [NOUN, …], feats:
  {Gender: Fem}}, …]`) reaches them.
- Units read a Bible passage (the WLC, public domain) as their story; lessons teach its words. Verbs are lexemes by
  stem (hithallekh beside halakh); prefixes and suffixes are lexemes the token writes (הַ ha in הַשָּׁמַיִם); a verb's
  form is the lexemes merged into it, the conjugation's and the person's, each taught where the course taught its
  values (iPlusOne 2).
- A sentence's `reverse` lists its own order, then the other order of subject and predicate where Biblical Hebrew has
  both and the English translation would be the same (ADR 0084): nominal and participle clauses, plain qatal/yiqtol,
  a distinct jussive. Never a subject before wayyiqtol or weqatal; not identity clauses (קין אחי), the blessing
  formula, a wish in a plain yiqtol, or an order that reads unpointed as a construct chain (בגן האדם). Keep it so.
- Then the forms the English cannot tell apart (ADR 0085): a wayyiqtol's X-qatal (האשה אמרה, והאשה אמרה) or bare
  qatal with or without its pronoun (ברח, הוא ברח, והוא ברח; never וברח), a weqatal's yiqtol, a pronoun before a plain
  qatal/yiqtol; only Codex-attested forms; vav forms only where every English line has its "and".
- The gate builder writes hbo's words pointed and its reverse sets plain, sof pasuq at the end, maqaf after אֶת, אֶל, עַל,
  כָּל, מִן, and after מַה, whose next letter it doubles (מַה־זֹּאת; the profile's `writing`, #436; gates
  `llm:claude@hbo-gates-v7`); a new word's reading is drafted
  from its points by the tiberian scheme's `rewrites.reading` (its `drafted` plug-in, #370), bound or not as the maqaf
  says. `nabu readings ../courses/hbo --scheme tiberian --fill` (#341) pins readings with each word's stress where the
  rules put it (core-cli `stress-from-end`) on tokens that have none, keeping pinned ones and leaving pausal words to
  you. Review each: a qamets before a shewa (gadol or qatan) is pointing's guess. Write a spec's prefixes after their base (`sadeh+sg+be+ha`). Lesson lines of issue #63: `llm:claude@hbo-atoms-v1`.
  Second words of #357 (`llm:claude@hbo-second-words-v2`): new nouns taught bare (no article, prefix or plural) so
  the gates have hosts for those atoms; keep them so in lessons.
- Gate pools (#66): `llm:claude@hbo-gates-v1`, specs and generator in the library at nabu/notes/hbo/gates-v1/ (its README
  says how to rerun it). Closed-first's gates must differ from main's, because gate.seen looks across tracks. The
  reverse is the text's letters. A one-verb wayyiqtol line also takes (vav-)pronoun + qatal, and a weqatal line takes
  vav + (pronoun) yiqtol. A second pass (`llm:claude@hbo-gates-v2`, nabu/notes/hbo/gates-v2/) asks #357's new
  hosts. A third (`llm:claude@hbo-gates-v3`, nabu/notes/hbo/gates-v3/) brings both tracks to their minimum, with lesson
  lines giving one-word atoms a second host (`llm:claude@hbo-second-words-v3`, the owner's ruling of 2026-12-19); its
  pausal gate words are put in pause by hand after building (`context: pause`, the reading's pausal stress); write a
  spec's prefixes `+be+ha`, never `+ha+be` (#370). What no pool can fill yet is in test_courses `EXPECTED_WARNINGS`. Two starters on main's first node
  (`llm:claude@hbo-gates-v4`, nabu/notes/hbo/gates-v4/starters.spec; the spec's other lines are refused or seen) test
  the article with stress at ready (ADR 0181, #414).
  Second words v4 (#242, `llm:claude@hbo-second-words-v4`): closed-first lesson node hbo.cv08.second-words copies
  main-track lines (each Codex-attested) that write an atom on its main-track host; it introduces hirah, hemit, sur.
  A lesson line on a word a closed-first gate asks uses that host up: check `gate.missing` (לֶאֱכֹל was dropped so
  `rule:hbo-preposition|hataf` keeps its gate). A second batch (2026-12-21; specs, scripts and a WLC index recipe in
  the library at nabu/notes/hbo/second-words-v4/) adds lines on both tracks, each word Codex-attested, and introduces
  et.time, nicham, laqach, raah.evil on closed-first. Where only two words take an atom, lessons write one and the
  other stays the gate's new host (ADR 0172 `paired`): עֵת and יָם are `doubling` (עִתּוֹ, יַמִּים), written bare in
  lessons, their suffixed and plural forms asked by gates (`llm:claude@hbo-gates-v5`), as are closed-first's אַדְמָתוֹ,
  אַדְמָתִי. A lesson line that writes a gate's new host (הֶחָכָם, נְתַתִּיךְ on main, יִשְׁלַח on closed-first) costs that
  gate: diff the bundle's gate `tests` before and after, not only `gate.missing`.
  Rule gaps of #501 (`llm:claude@hbo-rule-gaps-501`, packages/katantra/languages/hbo/notes/rules.md): lesson lines on both tracks host the
  III-he apparent plurals (-hem by `rule:hbo-iii-he-noun`, #512, and -ehā with no yod, #557: מִקְנֵיהֶם, מִקְנֶהָ, שָׂדֶהָ, never מַרְאֶהָ, whose gates it would cost; מִקְנֶה introduced at u10 and, with מַרְאֶה, on cv08) and -hā after -û,
  whose gates (`llm:claude@hbo-gates-v6`) are יִרְאוּהָ, תִּשְׁמָעוּהָ (main) and אִכְלוּהָ, שְׁמָעוּהָ (closed-first);
  specs in the library at nabu/notes/hbo/rule-gaps-501/. A form the Codex lacks may be deduced from Joüon–Muraoka's
  paradigms (the owner, 2026-12-21), REVIEW; later Hebrew (Ben Sira, Qumran, medieval grammarians) only confirms one.
  Second words v5 (#242, `llm:claude@hbo-second-words-v5`; specs in the library at nabu/notes/hbo/second-words-v5/):
  חָלָב (הֶחָלָב, the article before ḥā), שָׁפַט (pausal אֶשְׁפְּטֶךָ), צְדָקָה (taught bare; gates `llm:claude@hbo-gates-v6` ask
  צִדְקָתְךָ, צִדְקָתוֹ, צִדְקָתִי), pausal יִתְהַלָּךְ, and nesiga (`context: nesiga`) on תֹּ֫אכַל לֶחֶם and Gn 1:5's קָ֫רָא.
  Gates v11 (#616) and v12 (#242; `llm:claude@hbo-gates-v11`, `-v12`, lessons `llm:claude@hbo-second-words-v9`): what only verbs take, and the
  last targets with a second word. Where there are two words lessons write one and gates the other (test_atoms.py
  `paired`): never put יָדַיִם with a suffix, מִקְנֵיהֶם, אַדְמַת (closed-first), הָעָם (main) or כֻּלָּם back in lessons. Three targets
  have none (test_courses.py). עָב (closed-first) is there for הָעָב. Forms the Codex lacks are REVIEW.
  Second words v6 (#242, `llm:claude@hbo-second-words-v6`, gates `llm:claude@hbo-gates-v8`; specs and README in the
  library at nabu/notes/hbo/second-words-v6/) host -ehā, -ēm, -ḵem on nouns in -eh, their construct -ēh, the pretonic
  qamets (נְתָנוֹ), -tāh, pausal תֹּאמֵר (`context: pause` by hand) and חַוָּה (its doubled vav). On closed-first the lessons
  write -ēm on הָרַג and מָצָא: written on נָתַן or שָׁלַח it costs their wayyiqtol gates.
  Second words v7 (#242, `llm:claude@hbo-second-words-v7`, gates `llm:claude@hbo-gates-v9`; specs in the library at
  nabu/notes/hbo/second-words-v7/): רוּחֲךָ beside רֵעֲךָ, its gates כֹּחֲךָ (כֹּחַ taught bare); אֲדַמְדָּם beside אַחֵר for the feminine
  -eṯ, `paired`: main's lessons write אַחֶרֶת and its gates ask אֲדַמְדֶּמֶת, closed-first's the other way round. Search for a
  second word over the whole scope a rule could have, not only its present condition. The suffix -î's elsewhere
  allomorph is -î as well, no atom of its own (הִנְנִי takes -nî). Not short though on one word (the owner,
  2026-12-22; ADR 0172's amendment): יהוה's qere and readings, its own by its entry's `quirks` (a word gets one
  only by the owner's call; נתן's nun into the ת, `rule:hbo-assimilation|nun`, is another: 2026-12-23; בֵּן and שֵׁם share `rule:hbo-short-tsere|suffix`: 2026-12-25), and ך = k (וַיֵּבְךְּ), one atom with כ = k by the profile's `shapes` (all five final forms).
  The lexicon writes no final letter anywhere (the owner, 2026-12-30, #780): the `spell` rule makes them, and one left out is
  an error, never a typo (ADR 0198). Course sources (sentences, glosses, specs) are text and keep them.
  It is taught and gated (gates `llm:claude@hbo-gates-v14`): lessons never write כַּף alone, עֵין or הִרְבִּיץ, whose final letters those gates ask.
  Second words v8 (#242, `llm:claude@hbo-second-words-v8`, gates `llm:claude@hbo-gates-v10`; specs in the library at
  nabu/notes/hbo/second-words-v8/): the article before עָ (הֶעָרִים; הָעָם was there), a verb's last ת into its ending (מַתִּי,
  gates כָּרַתִּי, כָּרַתָּ with new כָּרַת and בְּרִית), וַיֵּשְׁתְּ (cv04 had the unattested וַיִּשֶׁת). On main רָאִיתִי, בָּאתִי and אָמַרְתְּ are
  gates' new hosts: no lesson line may write them.
  אֱלֹהִים takes `sg` where it is God (אֱלֹהֵי אַבְרָהָם too) and `pl` where it is gods (אֱלֹהִים אֲחֵרִים); מַיִם, שָׁמַיִם, פָּנִים and
  רַחֲמִים have `cells: [{Number: Plur}]`, so their silent plural is no gate's (ADR 0172, amended 2026-12-25).
  Gentilics in the plural (`llm:claude@hbo-gentilics-v1`, REVIEW): said of a subject they take `mp`, `fp` (עִבְרִים, עִבְרִיּוֹת), as
  nouns `pl`; an accept set takes both written plurals (עברים, עבריים).
  Second words v9 (#242, `llm:claude@hbo-second-words-v9`; library: nabu/notes/hbo/second-words-v9/): the same letter
  written once (`rule:hbo-ending-once`, split from נתן's nun) on כָּרַתָּ (main) and נָתַנּוּ (closed-first) beside מַתִּי.
  Katantra#29's verb rules (lessons `llm:claude@hbo-undoubled-v1`, gates `llm:claude@hbo-gates-v13`): lessons write לָקַח for the
  nun that leaves no doubling (וַיִּקְחוּ), gates נָשָׂא (וַיִּשְׂאוּ; taught on closed-first only as נָשָׂא), so no lesson may write יִשְׂאוּ;
  לִהְיוֹת is asked by gates of its own. ברך's hataf (`rule:hbo-hataf|resh`) is that verb's own (`quirks`; the owner, 2026-12-31, #723).
  One ending for number and state (ADR 0167; gates `llm:claude@hbo-one-ending-gates-v1`): lessons write -ôṯ before an owner on
  צָבָא and gates ask גּוֹרָל (closed-first; main's gates ask צָבָא), צִדְקַת is a gate's alone. The -î of אֲבִי, אֲחִי is those two words' own (`quirks`; the owner, 2026-12-31, #738), so no gate is asked for.

## Closed-first track
- hbo's closed-first track: units/cf01-cf11 and cv01-cv08, drafted sentences (the owner, 2026-12-01); readings the
  main track's for the same word, else `nabu tiberian`'s, corrected where the rules err (REVIEW);
  docs/rules/hbo-closed.md lists every closed lexeme and the forms the rules do not give yet.

## Merging
- hbo merges (2026-11-29, packages/katantra/languages/hbo/notes/rules.md): the conjugation is a lexeme of its own (the wayyiqtol perfective and
  past, the weqatal imperfective and future: JM § 117-119): `qatal` ∅ or the weqatal's וְ before the perfect's endings (`perf-1cs` … `perf-3cp`),
  `yiqtol` ∅ or the wayyiqtol's וַ with the prefixes (`impf-1cs`, `impf-1cp`, `impf-2`, `impf-3`, `impf-3fs`, `impf-3fp`) and the
  endings the imperfect and the imperative share (`fs.verb`, `mp.verb`, `fp.verb`, `ms.verb` ∅); `impv`, `inf`, `ptc`,
  `pass` zeros; agreement `fs`, `mp`, `fp`, `ms`; a noun's `sg` ∅, `pl`, `du`, and bound `sg.cons` ∅,
  `pl.cons`, `du.cons` -ay (`rule:hbo-ay`). The stems name the values they hold of (wayy Tense=Past, impv Mood=Imp). The perfect's
  shape is named apart from the wayyiqtol's: its endings and dagesh lene onto Aspect=Perf with no tense or Tense=Fut
  (`lacks`, rewrites' `with`), the profile's contrasts by a form condition's `lacks`; the prefixes likewise onto the
  yiqtol or the wayyiqtol only (`has: {Aspect: Imp, Mood: Ind}`, no tense, or Tense=Past), whose vav states `outside:
  [Person]`. `jus`, `coh` stand for whole stored forms (no person named); a pronoun's person, gender and number
  are its own (stored); demonstratives still choose values (REVIEW).
- Phrases (issue #64, packages/katantra/languages/hbo/notes/phrases.md from Katantra's tools/notes/hbo-phrases.ts, REVIEW): language.yaml
  `phrase`. Noun subjects are not found (#249): state `n`, `head`, `rel` where two verbs could take one, and where a
  name in a construct or after אֶת would be found as a verb's subject (`nmod`, `obj`). A construct noun lists `sg.cons`
  even where its form is the absolute (קוֹל יְהוָה), or a swap puts an absolute in its place.
- Composed sentences (issue #65): `composed: true`, nouns swapped. The rules make no tiberian reading, so only words the
  course writes stand in them (with its readings); a sentence needing another is not composed.
  Of the pointing variations, only the spirant and the dagesh conjunctive are the word before's choice (`beside` in the
  profile, REVIEW); וָ is the word's own stress's, so a word the course writes with it (וָיוֹם) is copied so (#461).
