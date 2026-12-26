# Slovak (courses/sk)

Notes for this language only; the root CLAUDE.md applies too. Its lexicon is packages/katantra/languages/sk, its rules in notes/ there (docs/rules/sk-closed.md: the closed-first track).

## The course (see docs/adr/0155)
- courses/sk is standard Slovak for English speakers, A1 to early B1 in twenty units: forms from Mistrík (1988), the
  order from Krížom-krážom A1 (2009) and Naughton (2012); notes in `nabu/notes/sk/`; the brief is courses/sk/README.md.
  Everyday scenes in Žilina with people of its own (Lucka, Tereza, Dominik, Simona, Rudo, Samko, babka, Liam).
- Marks are spelling: a missing acute is length, a missing caron another consonant, both wrong (as es, ADR 0148).
  d' for ď is a missing caron, never folded (the owner). The profile states i/y, soft d t n l before e and i, ä,
  voicing and v said as u as sound-alike spellings (REVIEW); d t n l that stay hard before e or i (teraz, ten) are its cost.
- Lexemes as es's: aspect partners are two lexemes, each storing `Aspect` (robiť / urobiť); a perfective's present
  says the future (its label's note); reflexives cited with their clitic (`volať-sa`, spelled `volať sa`); a
  pronoun is one lexeme with every form (ja: mňa, ma, mi, mne, mnou). After a preposition a personal pronoun's token
  chooses `PrepCase: Pre` (UD's; #363): on's, ona's and ono's n- forms (k nemu, pre ňu), ja's and ty's long forms
  (ku mne, pre teba), never a clitic. Vocalized prepositions (so, zo, vo, ku, odo …) are the profile's `beside`
  spellings, chosen by the next word (`writing.beside`: before s z š ž, v f, k g, and ja's mne, mňa, mnou). REVIEW.
  A short pronoun (mi, ma, ti, ťa, mu, ho, ju) chooses `Variant: Short` (UD's; #251): the subject is never left
  out before one (`notBefore`). The past auxiliary (som, si, sme, ste beside an -l form, also
  in the conditional: by som) states `n`, `head` (the -l form) and `rel: aux` on its token, and the drop names `{rel: aux}`
  (#251): its values are the copula's, which may open a clause (som doma). A new past sentence states it too. REVIEW.
  A masculine noun stores its animacy (no ending gives it); animals decline as things in the plural.
- A token's values are as es's (brought by lexemes since sk merges: Merging lexemes notes): a noun's case and
  number; an agreeing word's gender, case, number and, in the masculine, animacy. Comparatives and superlatives are the adjective's (or adverb's) forms (`Degree`); the passive
  participle is its verb's, declined (`VerbForm: Part, Voice: Pass` with the agreement); `by` is AUX
  `{Mood: Cnd}`, the -l form beside it keeps `Tense: Past` (UD's way). Accept sets keep the clitics second.
- The voice is Piper's `sk_SK-lili-medium` (CC-BY-4.0, one woman's voice for every line). After a sentence changes,
  `cd pipeline && uv run nabu audio generate ../courses/sk`, then `pnpm bundles`. No listener has heard it yet;
  the round trip failed 353 clips (275 lone words), held back until a listener passes them.
- Unit 17's story is the start of Dobšinský's *Ako šlo vajce na vandrovku* (1881, public domain): the page's
  words in today's spelling, each change in the unit's header. The tale's *kde* (where to) and *rečie* stay; the
  lessons teach *kam*. Kozliatka and the twelve months were too dialectal; a new passage only from a page image.
- The units and lexicon were first written by a generator (library: `nabu/notes/sk/generator`); they are sources
  now, edited directly. Draft sentences: every case form a reviewer should check is on the Data page.

- One-word atoms have a second word (the owner, 2026-12-19, #232): the lessons write the atom on one, the gate asks
  the other (`paired`). ochorieť (rozumieť's 3pl, commands), vešať (vraciam), báť sa (stoja), tunel (v hoteli), strýko
  (dedkami), srdce (vajec's -ce, main); vajec's inserted e stays vajce's own (no other neuter in -jce). REVIEW.
  #366 B/C (llm:claude@sk-lessons-366, library lessons366.txt's second part): šiť (zut 1sg/2sg, main), zmúdrieť (+ie+ť
  commands, both tracks; rozumieť's are odd and stay unwritten), balážová (zero nominative, its accusative on main),
  tenký (-ký comparative, main), žiak (k → c plural, both), október (stroj, main), priniesť (niesť's root, main),
  telefonovať (-uj-, main); on closed-first žiť, povedať, prečítať, ľahký, angličan, prísť, pomôcť, cestovať, mráz
  (shortening). prečítať has `passive-ny`. Their gates: extra5.txt, extra6.txt. REVIEW.
- Gate pools (#87): `llm:claude@sk-gates-v1`, written by `nabu gates build` from the library's specs
  (`nabu/notes/sk/gates/`: README, gen.py, closed.py, words.py, dump.py, sk.txt, extra*.txt). Rebuild with `nabu gates
  unwrite ... --author llm:claude@sk-gates-v1` and then build again. The specs are the source, not the gate YAML.
  Every gate target has its gates (#366). Lesson lines written for gates (`llm:claude@sk-lessons-366`, library
  `lessons366.txt`): an ending one track's lessons write, every track's lessons must write (the builder refuses the
  other track's gates as untaught), so a one-word ending goes on both tracks' lessons or neither. Pronouns after prepositions take `@PrepCase=Pre`
  in the specs.

## Closed-first track
- sk's closed-first track: units/cf01-cf12 and cv01-cv08; docs/rules/sk-closed.md lists every closed lexeme with
  Mistrík's pages.

## Merging
- sk merges (2026-11-29, packages/katantra/languages/sk/notes/rules.md): its 38 realisation rules are affixes' allomorphs, written from them in the
  rules' order, each with its rule's condition (`own` is read by an allomorph now). A case and number is one ending
  (`nom.sg` … `ins.pl`) by declension, or by an agreeing word's gender (`masc`, `fem`, `neut`) and a masculine's
  animacy (`anim`, `inan`), zeros before it; `cmp` -š-, `sup` naj- … -š- (a circumfix). A verb takes `pres` or `fut`
  (byť, ísť) and a person ending by paradigm, or `imp.2sg`/`imp.2pl`/`imp.1pl`, `pst.m`/`f`/`n`/`pl`, `pass`, `inf`;
  `neg` ne- before it (no rewrite); by `cnd`. A defective class is `none` (plural-only, no-degree, no-imperative; poď
  is `imperative-only`). A pronoun merges its case (`nom` … `ins`, case alone: its number is its own, stored or
  in `chooses`: on, ona, ono; the owner, 2026-12-08). A new sk token lists its lexemes, never `feats` on its base.

## Composed sentences (#86)
- `composed: true`, `lexicalSwaps: {pos: [NOUN], each: 1}`. Only overt subject pronouns are swapped (a dropped subject
  is not), so most composed lines are noun swaps. A common noun said of a pronoun subject after byť is stated on its
  token (`n`, `head`, `rel: xcomp`; language.yaml NOUN `or`, `agrees: [Number]`): the merge refuses my sme brat.
  The noun reads its subject's number (`controller: nsubj`, ADR 0187):
  a vy addressing one person states `feats: {Polite: Form}` on its token (vy `chooses: [Polite]`) and takes either number
  (vy ste brat, #319); the composer offers the polite swap too (*Vy nie ste brat*). A new polite line states it. REVIEW. Names are not stated.
- Verbs in -ieť like rozumieť (`llm:claude@sk-second-words-v3`): lessons write rozumejú and zmúdrejú, and the commands of
  ochorieť and rozumieť; the gates ask ochorejú and zmúdrej(te, me), which no lesson line may write.
