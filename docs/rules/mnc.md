# Rules in a lexicon: mnc (Manchu), as built (2026-12-03)

- Status: drafted with the course ([ADR 0168](../adr/0168-manchu.md)); written in the merge model from the start
  (ADR 0158, 0159); every line REVIEW.
- Sources: Gorelova, *Manchu Grammar* (2002), by printed page; Norman, *A Concise Manchu-English Lexicon* (1978)
  for principal parts; the transliteration as Norman (2013, pp. xv-xxv) writes Möllendorff's (1892). Notes in the
  reference library, `nabu/notes/mnc/`.

## Counts

- 353 lexemes (packages/katantra/languages/mnc/lexemes.yaml): 84 verbs, 103 nouns, 41 adjectives, 19 names, 30 adverbs, 17
  pronouns, 17 numerals, 14 adpositions, 6 particles and the rest; 13 bound lexemes (the verb's forms and the
  plural), and the four case words that merge onto a pronoun; 10 entries list forms the rules do not give
  (`status: listed`; 27 before the case words merged, the plural's n and bi, 2026-12-06).
- 563 sentences and story lines in 30 units; the compiler's token check realises and spells all 2,058 word tokens of
  the Manchu script and their Latin twins (`form.unaccounted`: none).
- conformance/realise-mnc.json (41 tokens) and spell-mnc.json (16 forms), first written by the generator's
  `vectors.py` from what core gives once a person has read the change (the pronoun, -su, plural and bi vectors since by hand); ten `normalize/mnc/*` vectors in normalize.json.

## The notation and the spellings

A lexeme's `form` is its Möllendorff transliteration as Norman writes it: a e i o u ū; n ng k g h b p s š t d l m
c j y r f w; and for words from Chinese k' g' h' ts' dz ž sy c'y jy. A verb's form is its stem (gene, hūla, je), its
citation the -mbi form (`citation: VERB: {Aspect: Imp, VerbForm: Fin}`), as dictionaries cite it. One sign of the
notation is not a letter: i̱ (i, U+0331 COMBINING MACRON BELOW) is the genitive's i, which the script writes apart
from its noun in the shape i has inside a word (below).

- **mnc-Latn/mollendorff** writes the form as it is, the U+0331 dropped (`spell`: one rule).
- **mnc-Mong/standard** writes each letter, longest first (ng before n, c'y before c), as the letter of the
  Unicode Mongolian block that Vovin et al. (2023, pp. xxiv-xxv) chart for it: the Manchu and Sibe letters where
  Manchu has its own (e U+185D, i U+1873, u U+1860, ū U+1861, k g h U+1874 U+1864 U+1865, t U+1868, d U+1869,
  r U+1875, f U+1876, š U+1867), the shared Mongolian ones elsewhere. The font chooses each letter's shape by its
  place in the word and its neighbours; the spelling names no shape but one.
- **The genitive's shape.** i̱ is spelled U+1873 U+180B (MONGOLIAN FREE VARIATION SELECTOR ONE): the i that stands
  alone is drawn as it is inside a word, the standardized variant the encoding gives Manchu i. Content keeps the
  selector; the script profile's `normalize` removes every variation selector and the vowel separator (U+180B-U+180F),
  so a learner who types plain i is right. The compiler's `text.non-canonical` check passes variation selectors over
  (`is_variation_selector` in pipeline/src/nabu/compiler/text.py, a Unicode property, not a list); nabu.yamlio writes
  them as escapes.

## The rules

language.yaml states no realisation blocks and no rewrites: every form the rules give is a base and the
allomorph of the one lexeme merged onto it.

- **A verb merges one lexeme that brings its form** (`requires: VERB: [VerbForm]`): impf -mbi (does, will do),
  impf.pst -mbihe (used to), prf -ha (did; the perfect participle), ipt -ra (does; the imperfect participle),
  neg.ipt -rakū, neg.prf -hakū, cvb.impf -me, cvb.prf -fi, cond -ci, opt -ki, jus -kini, imp ∅ (the bare stem).
  A stem cited bare is incomplete.
- **Vowel harmony** (Gorelova pp. 95-96, 117) is a class on the verb, never read off its letters: a stem whose
  first vowel is a, o or ū takes -ha, -ra; `e` takes -he, -re (gene-he, and the stems of i and u alone that do: ji-he,
  bi-he, bu-he); `o` (o alone) takes -ho, -ro. The imperfect participle is -re after any stem that ends in i or u
  (taci-re beside taci-ha: an allomorph's `after: {endsIn: "{I}"}`).
- **The -ka, -ke, -ko perfects** (Gorelova p. 256) are classes `ka`, `ke`, `ko` (dosi-ka, je-ke, tuci-ke), and
  their negative is -hakū or -hekū as for any other verb: a `ke` verb takes -hekū (tuci-hekū, Gorelova p. 261).
- **The question** -o (`lexeme:o`, a particle merged onto the word: `on: {at: after, outside: [VerbForm,
  Polarity]}`) is -n after -kū (generakūn, Gorelova p. 325).
- **The plural** of nouns of people (Gorelova pp. 134-137) is a class on the noun: -sa by default (niyalmasa),
  `pl-se`, `pl-si` (hahasi, hehesi), `pl-ta` (ahūta), `pl-te` (deote). Other nouns take none.
- **No case on a noun.** The case words i, be, de, ci, deri are words of their own (ADP), written apart
  (Gorelova pp. 175-176). A personal or demonstrative pronoun (and aibi, uba, tuba) writes its case as one word with
  it, so there the case word merges onto it (2026-12-06, the owner): i.gen, de, be.acc and ci each `realises` its
  `Case` with `on: {at: after, pos: [PRON]}`, and a token lists both (mini: bi + i.gen). Each case word has one
  form wherever it stands (i, de, be, ci: Gorelova pp. 214-219, tables 7 and 8): erei, esede, webe, aibici. si, i, ce
  and suwe end in an unstable n (the owner, 2026-12-06): their forms are sin, in, cen, suwen (class `unstable-n`),
  whose n is not written at the end of the word (`rule:mnc-unstable-n`: si) and stays before a case word (sin-i,
  sin-de, sin-ci); n is written m before b (`rule:mnc-mb`: sim-be, suwem-be). bi and be are min, men, unstable-n
  pronouns as si is (min-i, min-de, mim-be: the rules'); their nominative bi, be is listed, the one place they are
  irregular. Their stems never stand alone (`requires: [Case]` on the lexeme), so a token writing bi lists a zero
  nominative, `nom` (`realises: {Case: Nom}`), which merges only onto a pronoun storing a nominative of its own
  (`on.stored: true`, as es's `prep`); the listed form stands for bi + nom (the owner, 2026-12-09: a citation form has
  no bearing on grammar, so bi alone is never read as its citation). PRON is `stemmed`: a pronoun's lemma is its
  citation cell, the nominative, as the merge makes it (bi + nom, si alone). ere's ereni (gen.) and ede (dat.),
  tere's tede, are free forms beside the rules'. Their citation is the nominative, the pronoun alone.
- **The -su commands** (Gorelova p. 298): class `imp-su` takes -su as its command (gai-su, bai-su, bi-su,
  taka-su), -so after a stem in o by vowel harmony (o-so, be!, as -ro, -ho after o); others take the bare
  stem (gene!).
- **The plural's n.** A noun's final n is not written before the plural (`rule:mnc-n-drop`, a rewrite of `n+` where
  the word is plural; Gorelova pp. 134-136: amban, amba-sa; ahūn, ahū-ta; ejen, eje-te; eigen, eige-te). She says
  "in some words": every noun in -n she gives drops it (REVIEW).
- **bi, there is**, is a lexeme of its own (`bi.ex`, VERB, its own `Aspect=Imp, VerbForm=Fin`; the owner,
  2026-12-06): the present of bimbi, which no rule makes from bi-. bimbi is cited as dictionaries cite it, bimbi,
  and keeps its other forms (bi-he, bisi-re, bi-su).
- **Listed forms** for the verbs whose forms are not the rules' (Norman's principal parts; Gorelova pp. 255,
  296-299): bimbi (bisire), jembi (jetere, jefu), jimbi (jidere, jio), ombi (ojoro), gajimbi (gaju),
  bahambi (baha, not bahaha).

## Where the course and the rules part, and what waits for the owner

- **The genitive written as one word.** Gorelova (pp. 175-176) writes it apart "in most cases" and gives words
  that join it (abkai, booi, erei, niyalmai). The course always writes it apart (abka i, ten times), and the owner
  chose to keep it so (2026-12-03, ADR 0168): no join is stated, and a typed abkai is not taken.
- **ni after a consonant but n** (gurung ni): the course has no noun that ends so, and i.gen has no allomorph.
- **The classes** of the i-and-u stems (ji-he, bi-he, but aci-ha) are taken from Gorelova and Norman verb by verb;
  every `e`, `o`, `ka`, `ke` is REVIEW.
- **Loan letters** (k' g' h' ts' dz ž sy c'y jy) are spelled and normalized, but no lexeme uses them yet.
- No sentence has been read by a person who reads Manchu.

## Sources

- Gorelova, L. M. (2002). *Manchu Grammar*. Leiden: Brill (Handbook of Oriental Studies 8.7).
- Norman, J. (1978). *A Concise Manchu-English Lexicon*. Seattle: University of Washington Press.
- Norman, J. (2013). *A Comprehensive Manchu-English Dictionary*. Cambridge, MA: Harvard University Asia Center.
- von Möllendorff, P. G. (1892). *A Manchu Grammar, with Analysed Texts*. Shanghai.
- Vovin, A., et al., eds. (2023). *The Tungusic Languages*. London: Routledge.
