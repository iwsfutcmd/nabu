# Working a parity issue

This is the brief for an agent picking up an issue of milestone 1, *Architecture parity with chg* (epic #30). It is
written so that a new chat needs only one line from the owner:

> Work the next parity issue in iwsfutcmd/nabu, following docs/parity/README.md.

or, for a given issue:

> Work issue #N in iwsfutcmd/nabu, following docs/parity/README.md.

## 1. Read first

1. `CLAUDE.md`, all of it. It is the project's law. The sections that matter most here are "Merging lexemes notes"
   (and its "Merging across words"), "Composite lexemes notes", "Gate notes", "Composed sentences notes", "Tracks
   notes", "Rules notes" and the notes of the course you are working on.
2. The epic, #30: what R, P, C, G and T mean, and the rules for every issue.
3. Your issue and its parent (the course's "reach chg's architecture" issue). Read the comments too: an earlier
   agent may have left notes.
4. The ADRs it names. chg is the model for everything: `packages/katantra/languages/chg/language.yaml`, `packages/katantra/languages/chg/notes/rules.md`,
   `packages/katantra/languages/chg/notes/phrases.md`, `courses/chg/course.yaml`.
5. The course's notes in the reference library (`cd pipeline && uv run nabu refs find …`; `nabu/notes/<course>/`):
   its generator and what earlier sessions learned. The library is private: never copy its text into the repo,
   issues or commits.

## 2. Pick and claim an issue

```sh
docs/parity/next.sh          # open issues whose blockers are all closed, lowest wave first
```

It lists only issues that are ready: open, in the milestone, not a parent, not labelled `needs owner` or
`in progress`, and every *blocked by* issue closed. Take the first one unless the owner named another. If you were
given an issue that the script does not list, check why (a blocker still open, `needs owner`) and stop to say so.

Claim it before any work, so a second chat does not take it:

```sh
gh api -X POST repos/iwsfutcmd/nabu/issues/N/labels -f 'labels[]=in progress'
```

If you stop without finishing, remove the label and leave a comment saying where you stopped.

## 3. The waves

Labels `wave 1` … `wave 11` give the order (`docs/parity/next.sh` sorts by them). *Blocked by* links enforce what
must come first; the waves are the recommended order among what is ready.

| Wave | Issues | Why this order |
|---|---|---|
| 1 | #31 parity report, #100 gate credit, #102 atoms by sound, #104 composer faults | groundwork every stage uses |
| 2 | #32 gate simulation for every course, then #101 one pass counts for every ready target, then #33 the general gate builder; #103 release by kind (independent) | pool sizes shrink before anyone writes pools |
| 3 | uz (#92–#95, the pilot), jv (#68, #69); bar #41 and grc #57 (closed-first tracks) may run here too | uz is closest to chg (sound-chosen, Turkic); each later course's stage waits on uz's same stage; all wait on #31, since *Done when* is read off its report |
| 4 | yue, lzh, tok | no inflection: mostly the phrase merge and composition |
| 5 | fa, mnc, bar (bar's closed-first track #41 first) | sound-chosen or simpler |
| 6 | es, mr, apc, hbo, grc, sk (grc's closed-first track #57) | class-chosen endings (#102); sk has the largest pool |
| 7 | what is in flight (#57, #65, #81, #86, #160), the CI fixes (#257, #258, #265, #272), the clips (#212, #220, #229, #243) | flaky CI taxes every PR; every clip's lesson lines are on main |
| 8 | shared tool fixes: #249, #260, #251 before C; #231, #263, #226, #254, #241 before G; bar #252, #253 | fix a tool once, before the stages that would trip over it |
| 9 | the owner's rulings, batched by question (epic #30 lists them) | one ruling can settle several courses |
| 10 | the remaining C stages: #38 apc, #49 es, #60 grc | after #249, and best after a ruling on #161 |
| 11 | the remaining G stages (#39, #50, #61, #66, #82, #87), then the course parents | each waits on its course's ruling, clips and tool fixes |

Waves 7–11 (2026-12-18) regroup what was left of wave 6 and every other open issue by what it waits on. The
ones outside milestone 1 (CI, clips, rulings) carry a wave label too but `next.sh` does not list them.

Waves 12–21 (2026-12-19) are listed on epic #30. Wave 19 (2026-12-20) is split into chunks, labelled `wave 19a` …
`wave 19j` (`next.sh` sorts them after `wave 19`, which keeps only the issues already in progress). Nothing in it is
blocked by another issue; chunks that touch the same course wait for each other's pull requests.

| Chunk | Theme | Issues |
|---|---|---|
| 19a | main and CI health | #322 chg placement bound (#332 closed by #417) |
| 19b | the gate builder | #374, #370, #359, #355, #339 |
| 19c | the composer and variants | #307 (ruled), #318, #291, #292, #260, #338 |
| 19d | heads and phrases | #249, #261 apc (ruled), #245 mr (ruled), #251 sk |
| 19e | hbo forms and readings | #390 (ruled: keep), #388, #382, #341, #298 |
| 19f | grc forms | #354, #337, #266 (Claude's calls, REVIEW) |
| 19g | sk | #366 (ruled: cover them all), #363, #319 |
| 19h | es, apc, mr content | #368 es hay (ruled: a defective paradigm), #293, #373, #313, #306 |
| 19i | reference checks | #222 bar, #207 chg (ruled: check the references) |
| 19j | product and design | #161 (ruled: verb valency classes; an ADR), #283, #135, #176 (all ruled) |

The pilot (uz) is how the stages are learned. Whoever works a uz stage adds what they learned to section 5 below:
commands that were missing, traps, what took longest. Later agents read it.

## 4. Doing the work

- Set up a fresh container as CLAUDE.md says ("Fresh cloud container setup"). `--no-group speech` is enough unless
  your stage touches audio.
- Mechanisms are general: never a special case for one course in core, the compiler, the composer or the builder.
  If the general mechanism cannot state what the course needs, extend it for every language (with conformance
  vectors in both harnesses) or stop and ask.
- Realising, spelling, merging, matching and finding heads are core's (core-cli from Python). Never in Python.
- New sentences are drafts: `llm:` provenance, `status: draft`, REVIEW. Facts from references, never their example
  sentences.
- A linguistic call you cannot make from the course's references and notes goes to the owner: comment on the
  issue with the question (examples, options, your lean), add the label `needs owner`, remove `in progress`, and
  stop that part. Do the rest if it does not depend on the answer.
- After changing a course: `pnpm bundles`. Golden files only with `UPDATE_GOLDEN=1` for a deliberate change, each
  explained in the commit.
- Check the stage with `cd pipeline && uv run nabu parity <course>` (#31). The issue's *Done when* is read off it.
  Regenerate the committed parity record with the command its test names, in the same commit.

## 5. What the pilot learned

(The uz and jv agents fill this in.)

**R, uz (#92, 2026-12-16).** Small: about an hour of work, most of it reading.
- `nabu parity <course>` takes a course directory (`../courses/uz`), not an id. `nabu parity <dir> --write` rewrites
  the record (`UPDATE` in nabu/parity.py); `nabu build` writes to dist/ (it has no `-o`).
- Which atoms are short and on which words: `nabu atoms <dir> --json f.json`, then each atom's `tracks.<track>`
  (`written`, `askable`, `hosts`). The `!` lines of `nabu atoms` are what the R line counts; `nabu gates` lists
  "one new host" / "no new host" too, but those are the G stage's pool, not R's: writing a lesson word on the only
  askable host uses that host up for the gate pool. Leave them for G (where they need another lexeme introduced).
- An atom whose hosts are all closed-class lexemes (uz's acc and gen after men, sen) is not short: it is those
  lexemes' own, gated anywhere. `nabu atoms` marks it `closed` and the R line leaves it out (#231).
- A rewrite that only fires still needs a branch (uz vowel drop: `drop`); adding one changes the `steps` of every
  realise vector naming the rule: give them the branch (the JSON round-trips with `json.dumps(indent=2,
  ensure_ascii=False)`).
- Put each new sentence on the node that introduces its host noun, using only words that node's sentences already
  use; the compiler's i+1 and untaught lints then pass first time. A `rules[]` entry in YAML flow style needs its
  branch text quoted when it has commas.

**P, uz (#93, 2026-12-16).** About two hours; most of it the doc script and one merge clash.
- A personal pronoun needs its own `Person`, `Number` (and `Polite`) stored, or a head's `marks` has nothing to mark.
- A value both a pronoun stores and a possessive brings clashes in the merge (`attach ... lacks: [Polite]` on sizlar):
  core reads the possessive's value as written outside the plural. The possessor's values are a layer of their own
  (`Polite[psor]`, as `Person[psor]`); a layered feature needs a `features` entry in language.yaml and its vectors'
  cells updated.
- `or` alternatives in a `phrase` `on` cannot carry `at` (the schema refuses it); they inherit the first's.
- `unmarked` without `beside: true` lets a variant drop both the pronoun and the third person's -lar (keldi for
  "they came"), which translates otherwise (ADR 0085). `nabu variants --write` only adds: after tightening a rule,
  check out the units and write the variants again.
- `nabu heads` reads a head a token states (`n`, `head`, `rel` on its lexeme, since jv #68): an unsettled word is
  settled in the source. None is left unsettled but es s.u12.34's two (stating them would compose *Cuando él era niña*,
  #465); words a conjunction joins (*stôl a stolička*) are counted apart, as `joined` (the owner on #30, 2026-12-24).
- A stated `n` counts the compiled token's lexemes, after a zero folds into its base (jv's `av`): numbering the
  source's list gives `parse.token-relation` errors whose message names the lexeme each `n` is. A first clause's
  subject (*Yèn aku bisa, aku teka*) is a rival of the main clause's for one head: state both.
- The doc and vectors: copy Katantra's tools/notes/chg-phrases.ts per language (uz-phrases.ts) and run it from
  packages/core; the conformance harnesses pick the new JSON up by its name.

**C, uz (#94, 2026-12-16).** Short once P was in: set the two keys, read `nabu compose`, build.
- `nabu compose` takes a few minutes on uz (1,400 sentences); run it in the background and read the file.
- A cased script was new to lexical swaps: a noun that opens a sentence was put in lower case (*ism qani?* for
  *Kitob qani?*), since the composer takes case only from how the course writes the word. The composer now drops a
  sentence whose changed word replaces a capitalized one and is never written capitalized (compose.py; test in
  tests/test_compose.py). The "(the course writes U, core u)" lines are that case alone; check for anything else.
- To see the cards a walk plans, a throwaway vitest file over `walkPath` and `plannedCards` (test/planned.ts) with
  `loadCourse` counts `ex.template` (uz: 47 transform, 51 compose-gloss); run `pnpm bundles` first.
- No golden file names uz; the simulation (CI, one learner a course) is what may move.

**C, jv (#69, 2026-12-16).** One key and a test: jv was already `composed`, its stated heads (#68) in.
- Why only 14 subject swaps ship: a subject pronoun's others of its person are mostly another level's (aku, kula),
  so the words share no level and the compiler drops the sentence (`_levels`, ADR 0175). Only honour swaps
  (dhèwèké → panjenengané) survive. A noun swap asks the same own values (`putsAt`, Polite included), so its words
  share levels: 962 shipped, 976 in all. Its tags are its words' levels, which may be wider than an author's
  (*Panjenengané guru*, ngoko alus; *Panjenengané anak*, both ngoko).
- A noun swapped in an untagged line (said in every level) is untagged too; composed.test.ts allows that only where
  its source is.
- Lexical swaps here make lines that are true to the grammar and absurd (*Tas gerah*, a bag honoured as ill): release
  builds hold them until the course's read sample signs them off (`nabu review sample`).
- Walk (Latin, aksara): main 117/75 transform, 30/32 compose-gloss; closed-first 92/68, 104/94.

**G, uz (#95, 2026-12-16).** The longest stage: half a day, most of it the spec generator and the shortfalls after it.
- Draft the spec by a script over `nabu gates measure`'s targets (a throwaway generator: word tables with English,
  frames per target kind), then `nabu gates build <dir> <spec>` without `--write` to see what core builds, then with
  it. A first pass of ~790 lines wrote 720; the rest were `gate.seen`. `gate.seen` reaches across tracks, so a
  frame that writes the same sentence on both tracks loses the second: draft each track's lines apart.
- Write `+nom` on every noun and pronoun (uz requires a case; the builder refuses the word otherwise), tags
  space-separated (`addressee=sg address=polite`), lexeme ids as the lexicon has them (bormoq, never bor).
- The compiler's `lexeme.inflected-form` read a composed token's folded values as its own and failed doʻstim;
  `cited()` in compiler/build.py now counts folded values as brought.
- An allomorph whose every host is closed-class (acc, gen after men, sen) is those lexemes' own; `nabu gates`
  only did this for rules. It now does it for allomorphs too (gates.py `measure` and `analyse`).
- A target with "no new host" or one new host needs a lexeme introduced in a lesson where it stands bare (uz: eshik
  on the main track, *Oshxonada eshik bor*; oʻgʻil on the closed-first, *Bobur oʻgʻil bola*), then gates on it.
- Then read `gate.missing` and write a short second spec by hand for what is left (uz: 56 lines, then 1); repeat
  until it is silent. Read every built English line: the generator's superlatives came out "most small".
- The specs, the generator and a note are in the library (`nabu/notes/uz/gates`).

**C, lzh (#71, 2026-12-16).** Short: one general fix, then the two keys.
- A language with no `phrase` composed nothing: nabu.heads `find` returned no forms, and the compiler skipped
  composition. It now gives every form with only the heads its source states, so lexical swaps run (no subject is
  swapped); `nabu heads` still says the language states no `phrase`.
- The composer copies a changed word as the course writes the same lexeme, readings and all: every composed token pins
  its Pinyin, Jyutping and Baxter (composed.test.ts checks it). 1,008 ship; walk (main, closed-first): 41/55 transform,
  38/83 compose-gloss.
- To count a walk's cards, a throwaway vitest file must write to a file: the runner swallows `console.log` of a pass.

**G, lzh (#72, 2026-12-16).** About three hours, nearly all of it drafting ~640 lines of Classical Chinese.
- The builder spaced Han words: a profile now states `writing.space` (`""` for lzh; schema, codegen, a test). Its
  `writing.punctuation` writes the spec's marks full-width.
- No rules, no bound lexemes: the pool is closed-class lexemes alone, two sentences each per track. Draft each target's
  lines by hand from the track's own vocabulary (a script checking every id against the lexemes its lessons use saves
  a build per typo), with `{a|b}` groups for the accept set's other wordings (吾/我, 汝/爾, 此/是, 於/于).
- The trap was homographs: a spec's plain id is the other lexeme and builds without complaint (從 "follow" for 從.from,
  是 "this" for 是.cop), and `gate.missing` then reports the right one at 0. Grep the spec for every suffixed id.
- `nabu gates unwrite --author` and a rebuild of the whole spec is simpler than patching: three rounds took the
  shortfalls from 7 + 18 lexemes to none. About an eighth of the lines are `gate.seen` (a lesson or the other track says
  it).

**C, tok (#89, 2026-12-16).** Short, after lzh's fix: the two keys and one more general fix.
- The composer spells every changed word in each orthography, and sitelen pona states no `spell` (a logograph is
  lexical): core refused. An orthography with no `spell` now takes a changed word only as the course writes the same
  lexemes, and a sentence needing a word it never writes is not composed (compose.py). 454 ship in both orthographies.
- tok's nouns are open class (the owner on #90, 2026-12-16: content words open, so the composer swaps them as elsewhere).

**G, tok (#90, part, 2026-12-16).** An hour. The issue's key (every lexeme closed) would end #89's lexical swaps, so it
is asked on the issue (`needs owner`); this lands the function words, which are closed either way.
- `closed` in language.yaml: the function-word parts of speech and ala, kin, taso. `nabu gates` then asks 23 lexemes,
  46 sentences; 68 drafted lines wrote 50 (18 `gate.seen`: Toki Pona's short sentences repeat the lessons'), and 9 more
  by hand for the three `gate.missing` left. 59 ship.
- The builder spelled every word in each orthography: sitelen pona states no `spell`, so it now copies the course's
  token there or refuses the word (gate_builder `word`). `writing.space: ""` and `. , ! ?` written as nothing give
  Common Sitelen Pona; `writing.capitalise: false` (new, schema and codegen) keeps tok-Latn in lower case, or the
  compiler reads a capitalised first word as a name with no cartouche.
- Never `li` after a bare mi or sina: the draft had two such lines.
- The owner's answer (2026-12-16): tok's content words are open class, as option 1 proposed; nothing more to build.
  Content-word gates wait for the composer, as in chg's.

**G, yue (#99, 2026-12-16).** Two hours. Main 0 → 224 of at least 178, closed-first 0 → 314 of at least 272,
`gate.missing` 0.
- yue-Hant-HK's profile gains `writing` (no space, full-width 。，？！：) and yue-Latn's `capitalise: false`. A
  demonstrative alone (呢, 嗰) is no word: the specs write it with its classifier (`呢+本`).
- The builder spells a ruby layer whose scheme has no `answer` (`characters`) in the course orthography of its `lang`.
- The 哋 plural merges only onto pronouns, all closed: `nabu gates` counted it as a bound lexeme needing new hosts it
  can never have. A bound lexeme whose every host is closed-class is now those lexemes' own (gates.py), as rules were.
- Built multi-lexeme Jyutping tokens need `nabu jyutping` after the build, which refuses a Han `reverse` with "，"
  (the course's own drop it). Three lines writing 飲 and 茶 apart were taken out: `glossary.shadowed` (飲茶).
- The first walk offered no gate in 120 days: a gate opens only once its sentence's other targets are learned, and
  yue's sentences hold three or four closed lexemes (lzh's mostly one). The first one-target gates stood in u09 and
  cv02. 27 starters a track, one closed lexeme among open words (我飲奶茶, 媽媽喺屋企), begin the chain early.
  Its open words wait for listening too (a good voice), so the first gate still comes on day 121 (main) and 140
  (closed-first): the walk's `HORIZON` is 180.
- 嗰位 joins test_courses' expected reading mismatches, as 呢位 and 幾位 (位 wai2 as a classifier).

**P, yue (#97, 2026-12-16).** The owner chose government by lexeme over a `NounClass` feature (which acted as gender in
form signatures and story distractors, 8 errors, and left a classifier question no other classifier to offer).
- A noun lists its classifiers and measure words (lexemes.yaml `classifiers`, new in the schema); `phrase.NOUN.on` has
  `listed: classifiers` (new: core `hostVerdict` refuses a word the head's entry does not list). 38 nouns listed.
- `findHeads` took only a head that `marks` its word as evidence; a head that lists it is evidence too. A word stated
  under the same head by the same relation is a rival now where only the head's list proves the found one, or a
  classifier standing alone beside a stated one would be found as a second. A relation the head marks stands beside a
  stated one (jv's 8 clefts, Sapa sing ana ing kono?: `sing` stated, sapa found, both ana's subjects; unsettled 0).
- 呢本-type tokens re-parted with the classifier as base (286 tokens, both orthographies; `nabu jyutping` after), so the
  token's relation is read off the classifier. 11 forms where a classifier could govern two nouns state it on their
  tokens; 1 stays unsettled (嗰架係邊架巴士: 嗰架 stands alone). 53 vectors, `scripts/yue-phrases.ts`.
- `nabu parity` counts `listed` among a phrase's mechanisms.

**C, yue (#98, 2026-12-16).** Short, after #97: the two keys and one general fix. composed no → yes, shipped 0 → 450.
- yue has no subjects to swap (its phrase states no `marks`), so every composed sentence is a lexical swap (NOUN, 1).
- A noun put in a classifier's noun's place failed the merge where it does not take that classifier (`listed`), so
  only nouns sharing it stood in. Core `putsAt` now gives each dependent governed by lexeme the new noun's first-listed
  one (一隻貓 → 一本書, 呢隻貓 → 呢本書), reported as a word changed (`added`, `removed`), which compose.py respells and
  counts as needed; a noun that lists none is not put in. 2 `phrase-puts` vectors in `scripts/yue-phrases.ts`.
- Many swaps are odd (飲隻雞啦, 聽日可能會落日): lexical swaps ship in release builds only once the read sample signs
  them off (ADR 0171 amendment, `nabu review sample`), as chg's. A walk plans 33 transform and 44 compose-gloss cards
  in Han (55 and 8 in Jyutping).

**R, fa (#52, 2026-12-16).** Two hours: the names took minutes, the sentences the rest. Short atoms 28/26 → 6/6.
- Realisation rules are named in `rules[]` too (the R line counts them): give each its branches as rewrites have.
- A script over the atoms JSON (`nabu atoms <dir> --json`) listed each short atom with its hosts; drafting by atom
  (an ending after ه۟ and after ا/و, on two nouns each) wrote some sixty sentences in one pass. Write tokens without
  readings, then `nabu readings <dir> --scheme persian-transcription` fills them; the compiler names what is wrong.
- Main had no present perfect, so the person endings after ه۟ were `no-word`: a node `fa.past.perfect` (ptcp) now
  teaches it. Main also had no imperative zero (`2sg.imp`): introduce it where the first imperative stands.
- `grading.duplicate` fires on optional parts that normalize away: an ezafe kasra (marks are compared without
  marks), an optional comma, `[pronoun]` lines that differ only by the dropped pronoun. Accept sets here have no
  empty alternative `(a|)`: use `[a]`.
- What stays short is one word by nature: budan's own allomorphs, the classes ah (khāstan) and is (neveshtan), and
  -ostan on main (shostan; jostan and rostan are literary), *va*, and shalvār's v before ā. A second host needs
  a rare verb or a new word for one spelling: left for the owner.

**P, fa (#53, 2026-12-16).** A subject marks its verb's person and number (`phrase`: PRON drops, NOUN and PROPN do not;
Yousef p. 178); packages/katantra/languages/fa/notes/phrases.md and 36 vectors from Katantra's tools/notes/fa-phrases.ts (a copy of uz's).
- Pronouns stored no Person or Number, so only او found a head: store them on the personal pronouns first.
- fa has no singular zero on nouns, so a bare noun left Number open and the verb took 3pl. A phrase role's new `default`
  (schema; core `phraseValue`, after the word's own) makes it singular; `realises` would override -hā's plural. A
  default counts as no evidence for `findHeads`, as `realises` does, or every predicate noun becomes a second subject.
- Inanimate plurals may take a singular verb (`unmarked: leave Number`, an `Animacy` lexical feature defaulting to Inan,
  Anim stored on people and animals). Every person ending says a number, so core now tries the left feature's other
  values when no lexeme leaves it without one (chg's number-less p3 still wins first).
- Heads: `nabu heads` left the pronouns of two-verb sentences unsettled (21); a script stated each on the first verb
  after it. State `n`/`head`/`rel` on the base lexeme of a token of several lexemes, never at token level (ignored
  silently). `n` counts lexemes with zeros folded: let the compiler's message correct it.

**C, fa (#54, 2026-12-16).** composed no → yes, shipped 0 → 1,480; one general fix and three of fa's own.
- A course whose bundle adds vowel marks (fa, apc) composed almost nothing (33): the composer read each sentence from
  the compiled units (marked: مَن مَریَم هَستَم) and looked for the source's surfaces (من مریم هستم) in it. It now
  reads the source text where `compiled.written` has it (compose.py `_texts`; test in tests/test_compose.py), and
  the composed form is compiled with its marks as an authored one is.
- Light verbs swapped their noun (کار می‌کنم → آب می‌کنم, قهوه دوست دارم → قهوه پزشک دارم): the lexicalized ones are
  phrase lexemes now (ADR 0170: کار کردن, یاد گرفتن, درس خواندن, صحبت کردن, سفر کردن; دوست داشتن was one already,
  named only in `uses`), their tokens naming the phrase. Productive ones stay free (باز کردن, an adjective and "make";
  پول دادن, عکس گرفتن). A closed verb used only inside phrases on a track needs a sentence of its own there
  (`track.closed-untaught`): cf08 got کاوه نامه را گرفت.
- مالِ is closed (`closed.also`, Yousef p. 56): as a swapped-in noun it made nonsense (نامه در مال است).
- The possessive after a vowel ی is written apart (صندلی‌ام); after ای/وی it joins (چایم). Two allomorphs a suffix,
  ordered, since patterns have no negated sets (REVIEW).
- Read `nabu compose` by base lexeme (`awk` on the swap lines, `uniq -c`): a word swapped far more than its share
  (کار, دوست) is the sign of a phrase.

**G, fa (#55, 2026-12-16).** gate sentences 0 → 1,157, `llm:claude@fa-gates-v1`, REVIEW, from a generator in the
library (`nabu/notes/fa/gates`). Four general fixes to the builder (tests in tests/test_gate_builder.py):
- A lexeme that merges before its base (`on.at: before`: mi-, na-, be-) is put before it whatever its place in the spec
  (`sided`): core reads which side a lexeme stands on off the list's order.
- A copied token drops the relations its sentence stated (`n`, `head`, `rel`): they name that sentence's words.
- Readings are keyed by scheme, and a scheme no one types is spelled by its `latin` orthography where that states
  `spell` (fa's transcription, as `nabu readings` pins it); yue and lzh name layers by their scheme, so nothing moved.
- A built token pins `vocalized` where the course keeps a vocalization file: the file marks a word as lessons write
  it, so an ezafe on a word no lesson gives one (علی کوچک) failed the token check (عَلیِ, never عَلی).
- The profile's `writing` writes ? , ; as ؟ ، ؛.
- A target needs a host its lessons do not already give it. Where the course had none, words were added (the owner,
  2026-12-16), each taught in the past or the singular on both tracks (u10, cv08), its gates asking the form it
  hosts: رسیدن and پرسیدن (-idan), شایستن (-estan), رساندن (-āndan), کاشتن (-āštan), پژمردن (-dan), فرمودن (the
  glide y), آموختن (be-, na- before ā), راهنما (-yān), with گل beside them. Each entry says why it is there (REVIEW).
- The -estan stem has شایستن (to befit), literary but Yousef's "normal verb" (section 11.10.3, the owner: a
  literary verb will do to show the pattern): taught as شایست, asked as می‌شاید، نمی‌شاید. fa builds with no warning.
- Same text, any track, is `gate.seen`: a second track's gates need sentences of their own, not main's copied.
- A gate is placed only where its track's lessons write every allomorph and branch it takes, else dropped in silence;
  and a word untaught on a track (لطفاً on closed-first) refuses the line.

**R, fa: the short atoms (#167, 2026-12-16).** atoms on fewer than two lesson words 6 / 6 → 4 / 4. The owner's
ruling: **where a track has only two words for an atom, the lessons teach it on one and the gate asks the other**.
Persian has two regular verbs of the -āstan → -āh class (خواستن، کاستن) and two of the -eštan → -is class (نوشتن،
رشتن, Yousef 2018 section 11.13); with both in lessons no new host would be left for a gate. nabu.atoms' `status`
names this `paired` (two candidates on the track, one written, the other in no story), which parity does not count
short. Each new verb is taught in the past (چای از درد کاست، مادر پشم رشت، او کار جست) and asked in the present by
its gates: کاستن on both tracks, رشتن on closed-first (where نوشتن is the present's one word), جستن (literary) on
main (where شستن is). جستن's gates also test the ū of و on a new site, so main has four of them. The four left are
a lexeme's own (budan's else and هست, the word و) or a spelling no second taught word has (the v of شَلْوار after a
consonant with no vowel; جَواب does not take it). fa still builds with no warning, gate.missing 0.

**R, bar: the short atoms (#42, 2026-12-17).** atoms on fewer than two lesson words 15 → 4 (and class-chosen 1 → 0).
Eleven took a second word from Moser (2015) or a lesson line for one already there: Fuaß (Fiaß, ua → ia), Maus (Meis),
nemmen (nimp, beside kimp), Schelle (Schelln), stian (as gian), woschn (du wosch, -sch after sch), vergessn (ver- with
no g-, and du vergisch), tiwaggnen (tiwaggnet, beside regnet), and lines writing hot welln and hobm kinnen (the
participle after a modal), gfundn and gsungen, Heiser and Tattn. Maus's plural, stian's participle and vergessn are
Claude's (REVIEW). The four left have no second host in Moser: ablaut o (only helfn, gholfn), ua → ia before n (only
tian), b+t → p (gebm the only e-i verb in b; werfn is f, hebm weak) and st → scht before a vowel (Moser writes
glụschtn with scht throughout, so it does not take the rule). Sentences have no clips yet: `nabu audio generate`
(OmniVoice, on Kaggle) is left for the next audio run.

**R, mr (#79, 2026-12-18).** Atoms on fewer than two lesson words 14 / 14 → 4 / 5 (class-chosen 12 / 11 → 7 / 7).
- The rewrites already had branches: naming the 5 rewrites and 7 realisation rules in `rules[]` took minutes.
- Some short atoms were no atoms: an invariable word (`requires: []`: आजारी, नको) was asked in its category's cells
  (आजारीए, नकोआल), a vowel letter after a vowel. nabu.atoms now asks such a word in its own form alone (general).
- Lesson lines through the gate builder (the es tool, with `teach:` lines): a `- id: <node>` with `introduces: []`
  needs its own case in the script. A line placed before its words are taught is refused with the unit it needs.
- Writing a category's first oblique (an adjective's: तिसऱ्या) opens its oblique cells on every word of it, so a new
  short atom may appear on main (the eyelash on पांढरा): re-list after each batch.
- A masculine -ā noun's oblique singular (आंब्याचा) was never written in mr's lessons: class-chosen atoms with
  `w: []` and many candidates are often such gaps, cheap to fill.

**R, sk (#84, 2026-12-18).** Short atoms 34 / 35 → 16 / 14; rules 0 → 17 named, unbranched 7 → 0. Half a day.
- Naming branches can make atoms: sk-shortening split by vowel (o, a, ie) would have been three atoms of one word
  each. A rule whose branches differ only by the sound they act on is one branch (`short`). Run `nabu parity` after
  naming, before drafting lines.
- Teaching a word on a second track opens what it alone takes there (televízia on closed-first opened sk-soft|ia; a
  second -ia noun, lotéria, closed it; dedko opened chlap's -ami). Re-list after each batch.
- The builder copies a spelled variant as the course first writes it (`zo` of z, from *zo Žiliny*), whatever the next
  word, and spells a phrase lexeme whole (`sadla si` for sadnúť-si): fix both by hand and build.
- A pronoun's case allomorph `else` counted on, ona, ono as askable: their paradigm cells without a number (they
  `choose` it) gave the bare lemma. A cell leaving open a value the lexeme chooses is now skipped (#231); its real
  hosts are sa and si, closed words' own (`closed`, out of the R line: sk 16 / 14 → 10 / 8).
- sk's Piper voice runs here: `nabu audio generate ../courses/sk` made the new lines' clips in minutes.

**P, sk (#85, 2026-12-18).** phrase no → yes (agrees, as, drop, marks, realises); unsettled 0; 133 vectors.
- A past participle marks its subject's gender and number, a present verb its person and number: two `on` roles for one
  relation, the first with `has: {Tense: Past}`, the second its `or`. An `or` without Animacy serves the feminine and
  neuter (which have none). Store Person on personal pronouns, or a 2sg verb finds ty as a subject only by luck.
- Core learned three things (phrase.ts): a word another word depends on is never dropped (ani ja, i ja); a drop can be
  refused before a word whose values match `drop.notBefore` (sa, si, by: *Sa volám*); a word marked by its subject keeps
  its other values and is first tried as written (ja robila stays feminine). The second re-found chg's and uz's
  optatives after a dropped subject: `nabu variants --write` added them (8 in chg, 14 in uz, mr's तुम्ही इथे या →
  इथे या). The third reads only a feature `lexical` to the dependent's category (a value of its own left unstored:
  ja's gender); unlimited, hbo's nouns, which have no person, fitted any verb (62 unsettled). So a pronoun stores
  every lexical value it has: es nos stored no Person and was found as the subject of *Nos gustan los libros* (now
  Person 1). hbo's אָתָּה of *עַם אָתָּה* is stated (nsubj of עַם).
- A pronoun subject is not dropped before the clitics mi, ti, ho or past som either, but notBefore cannot see those
  yet: left open (#251).

**P, mr (#80, 2026-12-18).** The phrase: subjects mark person and number (nouns gender too); a past verb with an object
agrees with the object (`Subcat: Tran`, a lexical feature stored on 16 verbs, in `has`); adjectives and possessives agree.
- A role with marking and non-marking alternatives (mr's subject of a past transitive, which marks nothing) cycled in core:
  a non-marking host read the head's phrase, which waits on what the word marks. `hostFor` now reads every host off the
  head as written once any of the relation's hosts marks (phrase.ts, general; every other course's vectors unchanged).
- `has: {Mood: Imp}` on an alternative makes a past verb *wait* (it has no Mood), and a wait beats a refusal: give each
  verb form an alternative that takes it, or the merge reports `incomplete Mood`.
- `drop: true` dropped demonstratives and nouns' subjects too (124 variants like राहुल आहे.): `drop: {where: {PronType:
  Prs}}` keeps only personal pronouns' (124 → 0 errors after `nabu variants --write`).
- A pronoun marks no gender: मी and तू have none (the `persons` tag says it), so marking it clashed with the verb's zero.
- 25 subjects before two verbs settled by a script stating `n`/`head`/`rel` to the first verb; the head's `n` too.

**R, es (#47, 2026-12-18).** Short atoms 19 / 21 → 6 / 6; rules 0 → 17 named, unbranched 8 → 0. Half a day.
- The gate builder writes lesson lines too: give each spec line a `unit:` (an atom no lesson writes yet is then only
  a warning), write, then drop `gate: true` on the lines written. A word new to a track is refused as untaught until a
  sentence uses it: seed the builder's `Placing.first` with it at the unit's last lesson and add it to that node's
  `introduces` (a throwaway script; nothing in the repo).
- Teaching a word on a second track can open atoms it alone takes there (decir on closed-first: e → i and dijeron's j).
  Read the short list again after each batch.
- The builder left an opening ¡ or ¿ on reverse lines; `unpunctuated` drops it now (a quote that opens a line stays).
- Write the accept sets by hand afterwards in the course's style (`[Yo]`, `(Nosotros|Nosotras)`, the ir a future):
  the builder's reverse is only the wordings the spec lists.

**R, hbo (#63, 2026-12-18).** Names and branches in an hour; sentences the rest. 41 lines: main 59 → 54, closed-first
82 → 62 (class-chosen 5, 23).
- The gate builder could not write hbo: it spelled words without their points and wrote `.` and a space after אֶת.
  A course whose text carries its vowel marks (a vocalization layer that spells, no vocalization file) now gets its
  words pointed and its reverse sets plain; `writing.joins` takes `bound: true` (schema, codegen) for a join that ties
  two words with no space, outside both tokens (hbo's maqaf). Tests in tests/test_gate_builder.py.
- Write a spec's prefixes after their base (`sadeh+sg+be+ha`, never `be+ha+sadeh+sg`): the token comes out the same,
  but the plain spelling of the reverse set read the article's he (הבשדה).
- The builder gives hbo no readings: the session's script filled them from nabu.audio.pointing, whose stress by
  rule is often wrong (-ēhem, segolate-like -énâ, weqatal's -tî): read each one. A token copied from a maqaf-bound
  place keeps its "-" (`reading.bound` names it).
- Read every form: the rules still give some wrong (listed in packages/katantra/languages/hbo/notes/rules.md); such a line is dropped, never the
  rule bent. Most of what is left is one word by nature (מָה, הִנֵּה, אֶת's and מִן's own allomorphs, the qere, the
  pausal forms) or a suffix allomorph whose second host the course has not taught.

**R, grc (#58, 2026-12-18).** Atoms on fewer than two lesson words 27 → 0 (class-chosen 149 → 134); rules 0 → 22
named, unbranched 5 → 0. About three hours.
- The builder writes lesson lines as well as gates (a `unit:` on each line; seed a new word as taught at the unit's
  last lesson), but grc needs a pass after it: it writes no grave (ὁ πατὴρ κελεύει), no enclitic accent
  (σοφώτερός ἐστι) and no Attic reading on a form the course never wrote (the attic scheme has no `spell`, so
  `nabu readings` cannot fill them). Re-dump each new sentence with `nabu.yamlio` (tokens as `Flow`), not the file.
- A one-host atom takes a new word, introduced in a form that does not write it, so the atom is `paired` and its
  gate keeps a host. Put the new words on a lesson of their own, not on the unit's last.
- `askable` can name a word that never writes the step: πατέρα takes `grc-accent|e-grade` without moving the accent,
  so core records no step; μητέρα moves it.
- After the new lines the build warned of a regularised cell spelled outside the exemplars (ὡράσαμεν,
  `form.spelling-script`): ὡ is an Attic letter, so the profile's `exemplarsExtra` takes it (REVIEW).

**P, grc (#59, 2026-12-18).** About two hours. phrase no → yes (agrees, as, drop, marks, realises, unmarked); unsettled
0; 93 vectors (`scripts/grc-phrases.ts`).
- A preposition storing its `Case` became a nominal to the stem rules (πρός read as an o-stem, πρ): a class
  `preposition` and `notClass` on the stem rules keep them off it.
- A neuter's dir.sg (Acc,Nom,Voc) failed a subject's `as: {Case: Nom}`: core `fitsGiven` now lets a lexeme's
  multi-value fit any of its values, as a base's did. `drop.where` may be a multi-value (`Person: '1,2'`) and reads the
  base's own values (a pronoun's Person).
- `nabu variants --write` dropped ἐγώ before μέν and σύ before δέ, leaving the particle first: a lexeme may be
  `postpositive` (lexicon schema), and a variant never leaves out the word one leans on. Check every added variant.
- `findHeads` skips a word whose own lexemes bring a marked feature (nom.sg brings Number), so grc's noun subjects are
  never found; only pronouns are. Making nouns searchable (only words of a marking host's part of speech count as
  "marked") turned bar's copular sentences (Hannes isch Bruader) into 91 unsettled heads, so it was left (#249).

**P, es (#48, 2026-12-18).** A subject marks its verb's person and number (PRON drops; NOUN and PROPN do not); DET and
ADJ agree in gender and number; mismo agrees with a pronoun in number. 71 vectors, `scripts/es-phrases.ts`; 58 variants
written; unsettled 50 → 0.
- Storing Person on the pronouns broke a story gap's form signature (`story.distractor-form`): state the pronoun's
  Person in `lexical` (`PRON: [Person]`) and choose a gap whose options share a part of speech.
- Core's `drop` now keeps a pronoun with words of its own (yo mismo): a general guard, in every language.
- Not every wrong drop is a missing guard: state the clitic before a finite verb (`expl:pv`) and a pronoun after
  comparative como or a preposition (`obl`, with its `case`) on its tokens. Read every variant before `--write`.
- An `or` host inherits `at` from the first: a role whose alternatives stand on different sides states no side.
- Unsettled subjects of two clauses: a throwaway script stated each on the nearest verb, its clause's; read the ones
  in subordinate clauses and after prepositions by hand (4 of 50 were wrong).

**P, hbo (#64, 2026-12-18).** About two hours, on fa's and bar's model. A subject marks person, gender and number on
a finite verb, gender and number on a participle or adjective predicate (`or`); PRON drops, NOUN and PROPN bring
Person 3 (`realises`) and stay; SCONJ bounds a clause; an attributive adjective stands after its noun and agrees, a
dual's taking the plural (`as`). The personal pronouns now store their person as well as gender and number.
- A noun subject and an attributive adjective are never found by `findHeads` (their own number and gender lexemes
  count as marked: #249, shared with grc and bar); counting a part of speech's `requires` as its own leaves hbo with
  116 unsettled, bar 91 (the copula), so it was left. Sentences where two verbs could take a subject state it.
- Give an attributive adjective bare in a vector (`tov>1:amod`): given `ms`, it clashes with a feminine noun's
  gender. Nouns whose plural is stored as two spellings (נָשִׁים) tie with spellings on; left out of the tables.

**C, grc (#60, 2026-12-18).** composed no → yes, shipped 0 → 60; one general mechanism.
- Greek's accents are sandhi: a final acute is grave before another word, an enclitic's accent is chosen by the word
  before it, οὐ is οὐκ or οὐχ by the next word. The composer copied a word as the course most often writes it (ὁ πατὴρ.
  before a full stop) or as core spells it alone (ὁ υἱός καὶ, οὐχ νύξ, νύξ ἐστίν): 350 would have shipped, many wrong.
- A spell alternative may be `beside` (profile schema, codegen): chosen by the words beside it, not free. Where a
  profile marks one, a changed word and each word beside it are written only as the course writes them side by side,
  else the sentence is not composed (compose.py `beside_choice`, tests in tests/test_compose.py). grc marks grave,
  accented, enclitic, ouk, ek, esti, elision and nu (REVIEW); no other profile marks any, so no other course moved.
- What the check drops (350 → 84 composed; 60 ship, since a word the course never writes has no Attic reading:
  #65's `_pinned`) waits for sandhi stated as data, which the gate builder needs too (#226): conditions on the
  neighbour, so the composer can write a pair the course never wrote, and a `spell` for the attic layer.

**C, hbo (#65, 2026-12-18).** composed no → yes, shipped 0 → 376 (107 subject swaps, 269 lexical); two general fixes,
some of hbo's own. A walk plans 18 transform and 20 compose-gloss cards on main, 41 and 47 on closed-first.
- The composer spelled a changed word without its points (הטובה beside הָאִישׁ): core spelled the plain orthography. A
  course that writes its marks in its text (no vocalization file, a vocalization layer that `spell`s: the compiler's
  `pointed_layer`, now `Compiled.pointed`) has its changed words spelled in that layer (compose.py). `nabu compose`'s
  "the course writes" lines went from 705 to 5.
- The rules make no tiberian reading (no `latin` orthography spells one), so a word the course never writes would ship
  with none. A composed word not written by the course now needs every scheme that all the course's words pin in that
  orthography, else the sentence is not composed (compiler/composed.py `_pinned`). No other course moved (bar, chg,
  fa, jv, lzh, mnc, tok, uz, yue shipped as recorded). What ships is the course's own words, readings and all.
- Read the swaps by sentence: four subjects were found wrongly, a name in a construct or after אֶת taken as the verb's
  subject (וַיִּשְׁמְעוּ אֶת־קוֹל יְהוָה, נִסָּה אֶת־אַבְרָהָם, בְּשֵׁם יְהוָה twice) since noun subjects are not found
  (#249); they state `nmod`, `obj` and the noun subject now. וְאָנֹכִי בָא is a participle (it was qatal 3ms, which
  the merge refused with אָנֹכִי). Twelve construct nouns whose form is the absolute (קוֹל יְהוָה, אֶרֶץ מִצְרַיִם, עֵד
  שֶׁקֶר) did not list `cons`, so a swap put an absolute in (אֱלֹהִים שֶׁקֶר): they list it now.
- Open: accept sets of composed sentences take only the text (and subject variants), never the plene or defective
  spellings the authored `reverse` lists (אנכי|אנוכי); a copied word keeps the context it was written in (בָאת's
  spirant after אַתְּ, a pausal form).

**C, mr (#81, 2026-12-18).** composed no → yes, shipped 0 → 717; one general fix, five phrase lexemes, two issues.
- Read by base lexeme (`uniq -c`, as fa's note says): काम, जेवण (with करणे), भूक, तहान (with लागणे) and पाऊस (with पडणे)
  swapped into nonsense (*मला पोळी लागली आहे*, *आजोबा पडत आहे*). They are phrase lexemes now (ADR 0170: kam-kar,
  jevan-kar, bhuk-lag, tahan-lag, paus-pad; REVIEW), both tokens naming the phrase, the noun keeping its case lexeme
  and the verb its agreement; the nodes introduce the phrase (lag and pad live only in phrases now). The verb still
  agrees with the noun: the phrase's word realises with the token's lexemes as any word does.
- A phrase's token is first tried as the whole phrase spelled as one word of it, and that realisation carried no
  `allomorphs`, so its atoms vanished from `nabu atoms` (mr's main R line 4 → 5). Core's whole-phrase realisation now
  carries the atoms of its inflecting word (realise.ts `phraseOfParts`; two vectors in realise-mr.json); every other
  course's parity record unchanged.
- Left open: स्टेशनत, -त straight onto an invariable loanword (#306), and *तुम्ही तुला सांगाल*, a subject swap onto the
  object's person in the other number, which the binding guard keys on person and number (#307: a proposal to key it
  on person alone, which moves chg's vectors). Ruled 2026-12-20 (ADR 0183): the guard is the first person's alone, by
  person; a second person is never refused (another addressee), so तुम्ही तुला सांगाल stays. Shipped moved: bar
  1202 → 1208, chg 2413 → 2415, mr 781 → 784, fa 1431 → 1429, uz 1095 → 1094.
- Walk: main 28 transform, 39 compose-gloss; closed-first 29, 103.

**C, es (#49, 2026-12-18).** composed no → yes, shipped 0 → 1,632; two general fixes. A walk plans 64 transform and
107 compose-gloss cards on main, 68 and 69 on closed-first.
- Clitics stood in as subjects (*Nos volvimos el domingo*, *¿Cómo estamos nos?*, *¿Qué hacían me…?*): nos stores
  the values nosotros does, and me and te store none the verb marks. Core `swapsAt` now never puts a lexeme with
  `on` (a clitic) in place of one without, or the other way round. es lost about 230 sentences this way. No other
  course moved (bar, chg, fa, grc, hbo, jv, lzh, mnc, mr, tok, uz, yue shipped as recorded).
- An article was kept as the course wrote it beside a noun put in (*La agua de Pepe*, *Una agua*): its lexemes were
  unchanged, but its allomorph is chosen by the next word (`before: {class: stressed-a}`). The composer now realises
  each form unchanged (`realise-phrase`) and respells a word the rules now realise otherwise (*Hay un agua allá*, *entre
  la casa y el agua*). It also looks up how the course writes a word by its lexemes and that form (`written_key`), or
  the course's *la* would come back for el + fem + sg. A capitalized article that core spells in lower case drops the
  sentence, as before.
- Lexical swaps are often absurd (*Yo volví el ventilador*, vocatives: *¿Qué haría usted, ropa?*). Release builds hold
  them until the read sample is signed off. maduro is a NOUN used as an adjective in *plátanos maduros*, so it is
  swapped as a noun (*plátanos padres*): #293.
- ella never stands in for él: its stored Gender is no value the verb marks, so `swapsAt` reads it as another word.

**C, apc (#38, 2026-12-19).** composed no → yes, shipped 0 → 714 (355 subject swaps, 359 lexical); three general fixes.
- A noun or a name that stores its gender (teta, Nour, Beirut) differed from every other noun only in what its verb
  marks, so core offered all of them as subject swaps (*2amis mrid?* for *teta mrida?*, *Beirut 2alet*). A grammatical
  swap now puts only a closed-class word for another (a pronoun; compose.py): an open-class word of another gender is
  another meaning, for `lexicalSwaps`. hbo's 13 such (*הַבְּאֵר יָדְעָה*, *כֹּה אָמְרָה חֶבְרוֹן*) went too: 376 → 363; every
  other course's record unchanged.
- ana says no gender (the speaker's), and a composed sentence has no persons tag, so the merge chose *ana fer7ane* and
  graded *ana fer7an* wrong. Core `phraseVariants` takes `open` (core-cli `phrase-variants`), which only the composer
  passes: a word that leaves open a value its host marks and its category has (`dimensions`, `lexical`) gives its host
  each value, and the accept set takes them all (3 vectors in realise-apc-phrases.json). Authored sentences say the
  speaker with their tag.
- A course with a vocalization file (apc, fa) showed a composed word it lacks unmarked (مريضين beside مْنيح): a word no
  sentence writes now pins `vocalized` as the layer spells its form, as the gate builder does (composed.py
  `_vocalized`), where those are its letters. Two of the layer's spellings are wrong (#313).
- Heads and binding: one predicate after a comma took the subject of the next clause (s.cv07.15, stated now); la7al
  is a reflexive (`Reflex=Yes`), so *ento seknin la7alo* is not made. A swap away from the addressee another clause
  still addresses (*hiyye mrida? salemtak!*) is left for the owner (#314).
- Walk (Arabic, Arabizi): main 37/41 transform, 52/55 compose-gloss; closed-first 42/28, 62/62.

**C, sk (#86, 2026-12-19).** composed no → yes, shipped 0 → 517; two general composer fixes, one of sk's own.
- sk drops its subjects, so only overt pronouns are swapped (68 forms); most composed lines are noun swaps.
- A nationality is capitalized inside a sentence (Tereza je tiež Slovenka), and the composer gave pani the capital
  (Pani). A capital inside a sentence on a word the course never writes in lower case is the word's own: the word put
  in its place is written as the course writes it inside a sentence (compose.py `own_capital`).
- v/vo, k/ku, s/so, z/zo are spelled variants chosen by the next word's sound, which no rule states: the composer
  kept the source's (v farbe, K káve, so izbou). A word before a changed one that the course writes several ways now
  stays only as the course writes it before the new word's first letter, and only where that letter differs from the
  old word's (`_before_written`). It also drops a few lines elsewhere (jv's aksara joins the next word):
  with es's composer in, chg 2425 → 2413, jv 976 → 967, fa 1432 → 1431, hbo 376 → 374.
- My sme brat: a predicate noun keeps its number. sk's NOUN role gained `xcomp` of AUX with `agrees: [Number]`,
  stated on the tokens of pronoun + byť + noun lines, so the merge refuses a number swap (polite vy ste brat too).
  findHeads never finds it (agreement is no evidence), so it is stated. Every course has this gap (es somos
  estudiante): no course states predicates yet.

**G, grc (#61, 2026-12-19).** gate sentences 228 → 934 (main) and 228 → 931 (closed-first), each against at least
646; `llm:claude@grc-gates-v1`, REVIEW. It took about three hours, after #225's second words (u10's the-king,
golden, i-received, more-forms) had given the class-chosen cells their hosts.
- The spec generator is in the library (`nabu/notes/grc/gates`: gen.py, tables.py, closed.py, the specs and a note),
  on uz's model. It frames lines per target kind:
  - a verb by tense, imperative, μή + subjunctive, or the infinitive after κελεύω;
  - a noun's case by a frame: πάρεστιν, ὁρῶ, the house of, ἐκ/ἔξω, λέγω/ἐν, χαῖρε ὦ;
  - an adjective attributive, predicative or comparative.

  The first pass wrote 1,541 lines across the tracks. Then came six lines for each closed lexeme, alternated between
  the tracks (288), and about 60 by hand for what `gate.missing` still listed.
- `gate.seen` reaches across tracks and between gates. A main batch written after a closed-first one can make an
  earlier closed-first gate fail the next compile. Delete the newer line by hand.
- Every bound lexeme's label already had its `gloss.abbr.*` message: none was added.
- `gate.missing` is 167, every one with no gate of its own because no lesson writes it:
  - #225's (b) cells: a neuter's nom/acc/voc is `dir.*`; participle, subjunctive and aorist-2pl endings; adjective
    cells no adjective is written in;
  - τάς on main;
  - πατήρ's Acc,Nom Plur accent cell.

  `measure` counts an allomorph as a target whenever its lexeme is introduced, even though the builder refuses every
  line that takes an atom no lesson writes (#359). The gate simulation passes on both tracks: the first gate is tried
  on day 10 (main) and day 22 (closed-first).

**G, mr (#82, 2026-12-19).** gate sentences 0 → 475 (main, at least 320) and 0 → 497 (closed-first, at least 354),
`llm:claude@mr-gates-v1`, REVIEW; `gate.missing` 0. It came after #228's second words (#350).
- New hosts first: seven lexemes taught in one form and asked in another: अंडे, लोणी, पीठ, माळी, पाया, पळणे,
  मांजर. 28 lesson lines carry them. Their clips and #350's were made on Kaggle.
- The library's generator (`nabu/notes/mr/gates`: gen.py, the specs, select.py) frames subject, verb, object and
  place. It wrote about 5,300 candidates. Some 180 lines by hand covered what `gate.missing` still listed: closed
  lexemes, numbers, possessives, व्हा (ā + ā on होणे), पाया's y.
- A pool that large is not kept. select.py runs the compiler's own matching over each target's slots (rarest
  targets first, then earliest unit, then shortest sentence) and keeps one spare per target. `nabu gates unwrite`'s
  function took out the other 4,630. Matching leaves some targets short where candidates are shared (jar … tar, a
  closed lexeme beside a spelling atom). Each such target got three or four more lines.
- Every vowel sign is a spelling atom, so every sentence holds six to twelve gated atoms. A gate waits until every
  part of its sentence is known, and the abc script unit takes the first two weeks of the walk. By day 18 a main
  learner knows only राहुल, सीमा, प्रिया, विद्यार्थी, मी, हा, तो, आहे and नाही. So 38 starters went on u01–u02 (22 on cf01–cf04) with
  `--at node`, made of those words alone (हा राहुल नाही, मी प्रिया नाही). Main's first gate moved from day 55 to day 14.
  Closed-first's is on day 59: its walk knows no open word by day 48, so no starter can open (#375).
- Every bound lexeme's label already had its `gloss.abbr.*` message. `gate.circular` is 337 infos: nearly every
  target's gates hold another's spelling atom, so those stand at ready.

**G, sk (#87, 2026-12-19).** Gate sentences went from 0 to 1094 on main (minimum 748) and from 0 to 1002 on closed-first
(minimum 770). They are drafted by `llm:claude@sk-gates-v1` and marked REVIEW. The generator, frames and specs are in
the library (`nabu/notes/sk/gates/`). `gate.missing` went from 516 to 118: those are on #366 and in `EXPECTED_WARNINGS`.
- The pool needs a sentence of its own for each target and direction (`_unmatched`: one sentence serves one gate). So
  a line that also tests another target does not count for both. Closed lexemes take the largest share: 109 on main,
  124 on closed-first.
- The compiler's `cells` list only the cells the course writes. So the measure found no host for endings that no
  lesson writes yet, such as the adjective dative. The spec's dump asks core for every case, number and gender cell
  of each adjective, determiner, numeral and pronoun, and the gates found hosts there.
- A track's own words matter: closed-first never writes `pije`, `je` or `vie` (third singular). Lines with those
  words, or with a lexeme the track does not teach, were dropped for it (`BLOCK`, `refused.json`).
- The rules do not yet make pronouns after prepositions (`k nemu`, `pre ňu`, `ku mne`, `so mnou`), so the builder wrote
  `k mu` and `s mnou`. Those lines are left out until that lands (#363).
- Left on #366: endings the track's lessons write on no word (47); every host already written (17); no host taught
  (32); a closed word's own form no lesson writes (4); and 18 that a hand-written line could still reach.

**G, apc (#39, 2026-12-19).** Gate sentences went from 0 to 382 on main (minimum 386) and from 0 to 438 on
closed-first (minimum 440). They are drafted by `llm:claude@apc-gates-v1` and marked REVIEW. Six new words have 21
lesson sentences (`llm:claude@apc-39-hosts-v1`) and clips from Kaggle. The generator, `select.py` and the specs are in
the library (`nabu/notes/apc/gates/`). `gate.missing` is 3, all in `EXPECTED_WARNINGS`:
- the Arabizi hamza on both tracks, pending the owner's spelling ruling (#345). Since ruled (2026-12-20: مأخود, the
  hamza on alef after a fatha, a `spell` rule in apc-Arab.standard): a lesson writes ma2khude on each track, two gates
  each ask ma2kul(e), and `gate.missing` is 1;
- Arabizi q on main. Its only site no lesson writes is 2a3ed's passive participle, which an intransitive verb lacks (#373).

What I learned:
- One general fix, in gates.py `measure`. A bound lexeme's allomorph that only one lexeme takes is that lexeme's own,
  as a rule branch of one word already was (#247: the owner, 2026-12-19). apc's -ki of `biki` is the case that
  prompted it. The same fix took targets off other courses' pools: grc 2 (`gate.missing` 167 → 165), mnc 2 (jeke's
  -ke, 9 → 7), sk 17 (names' endings, 118 → 101), hbo 4 (fem-et and gentilic -t, 154 → 150). Their stale `EXPECTED_WARNINGS` are gone.
- A target with no fresh host needs a new lexeme. Six were added, each introduced on both tracks with lessons of its own
  (REVIEW): souri, 2asir, m3attal, khalla, ejtime3 and bayda. The pools then test the forms the lessons leave out
  (sureyye, 2sire, m3attle, khallayt, bayedti).
- `gate.seen` reaches across tracks. Main and closed-first need different lines for the same target, so drop the
  second with `nabu gates unwrite` (or `drop.py`).
- `select.py` keeps a maximum matching of sentences to slots, since one sentence serves one slot. It unwrites the rest
  of a round's lines, so each batch can be generous: 820 lines were kept across the rounds.
- The builder has three faults, worked around in the specs (#374):
  - An Arabizi plural verb with an object or la- comes out mixed-script, and the whole compile fails.
  - wesel's command is written with its joining carrier (ـوصلوا).
  - A token written alone (tna3sh) is copied where the noun-bound form is needed.
- `nabu heads` found 15 words unsettled in the gates: a pronoun beside a verb and an adjective, or in a cleft.
  Their heads are now stated on the tokens, as the lessons state them; `n` counts lexemes, not tokens.
- The gate simulation passes on both tracks. Every bound lexeme's
  label already had its `gloss.abbr.*` message.

## 6. Landing

1. Run here only the quick checks on what changed (the owner, 2026-12-16): compile the course, `nabu parity`,
   `pnpm conformance` if you touched rules or vectors, and the tests of what you touched; CI runs the full suites,
   planner walks, simulation and e2e on the PR. Goldens you expect to move: `UPDATE_GOLDEN=1` here first. The fixture
   courses must stay green.
2. Commit with conventional commits. Every commit message ends with the attribution lines the session gives you.
   No model names in commits, code or docs.
3. Stack it (the owner, 2026-12-17, 2026-12-18; CLAUDE.md "Working in this repo" has the commands): merge the top
   branch of the open stack into yours (or `git rebase` onto it if you have not pushed yet). Records conflict often:
   re-run the parity record's update after, then `pnpm bundles` and the tests (bundles are built, never committed: ADR
   0178). Push your branch, open a pull request whose base is that top branch (`gh api repos/iwsfutcmd/nabu/pulls
   -f head=<branch> -f base=<top branch> -f title=… -f body=…`) and append it to the stack. Its body says `Closes #N`,
   what it stacks on, the parity line before and after, and what is left open. Target main only for a reason the body
   gives. Never push to main (the owner, 2026-12-16): the owner merges. Once the stack has merged, close the issues of
   every PR above its lowest by hand (their `Closes #N` does not fire).
   Anything you find outside the stage, or that needs the owner (a ruling, an upload to the library, a run you cannot
   make), goes in a new issue in the milestone, labelled and linked, not in chat: a step another session or the owner's
   personal Claude account can take later says exactly what to run (the owner, 2026-12-17).
4. Comment on the issue with the PR's link: what was done, the parity line before and after, anything left open (each open thing as a
   new issue in the milestone, labelled and linked). End every GitHub comment with:

   ```
   ---
   _Generated by [Claude Code](https://claude.ai/code)_
   ```
5. Leave `in progress` on until the PR is merged: `Closes #N` closes the issue then; remove the label after. If it
   was the parent's last open stage, close the parent too with the course's parity line once the PR is merged.
6. Update CLAUDE.md where a mechanism or a course's conventions changed, in a line, in the section it belongs to.
   Never mark an ADR Accepted: only the owner does.
