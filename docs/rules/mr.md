# Rules in a lexicon: mr (Marathi), as built (2026-12-03)

- Status: drafted with the course ([ADR 0169](../adr/0169-marathi.md)); written in the merge model from the start
  (ADR 0158, 0159); every line REVIEW.
- Sources: Deshpande & Salpekar, *Teach Yourself Marathi* (1991), cited by printed page; Pandharipande's "Marathi"
  in Cardona & Jain, *The Indo-Aryan Languages* (2007), and Masica, *The Indo-Aryan Languages* (1991), for the
  grammar's outline; Dhongade & Wali, *Marathi* (2009, London Oriental and African Language Library), cited by
  printed page, checked against the paradigms on 2026-12-04; where they are silent, Claude's knowledge of the standard language. Facts only: no example
  sentence of any book. Notes and the generator in the reference library, `nabu/notes/mr/`.

## Counts

- 273 lexemes (packages/katantra/languages/mr/lexemes.yaml): 75 nouns, 40 verbs, 28 adjectives, 29 adverbs, 12 names, 12 numerals,
  10 pronouns, 10 determiners (the possessives, कोणता, सगळा, थोडा, दुसरा, कसा), 16 postpositions and the rest; 22
  bound lexemes (a noun's case and number, an agreeing word's gender, a verb's form and person); 32 entries list
  forms the rules do not give (`status: listed`).
- 1,018 sentences and story lines in 29 units; the compiler's token check realises and spells all 4,092 word tokens
  (`form.unaccounted`: none).
- conformance/realise-mr.json (43 words the course writes) and spell-mr.json (86 spellings), written by the
  generator's `vectors.py` from words written by hand and checked against what core gives.

## The notation and the spellings

A lexeme's `form` is a phonemic Latin in ISO 15919's letters, written as the word is said: a schwa the spelling
writes and the word does not say is left out (mulgā मुलगा, karto करतो), one it says is written (kamaḷ, patra).

- **Signs.** `_` marks a conjunct where the Devanagari joins two consonants (tum_hī तुम्ही, ghoḍ_yā घोड्या, pat_ra
  पत्र); `ṁ` is the anusvara (āṁbā आंबा); `ṟ` the eyelash ra (ऱ्य); `ê`, `ô` the vowels of English words (बॅग,
  ऑफिस). `+` is a morph boundary in realised forms. language.yaml's `notation` names V and C.
- **mr-Deva/standard** (`spell`, nine rules): a vowel at a word's start or after a vowel is its letter (आई, पाऊस);
  a consonant is its letter, a vowel after it its sign, an a after it nothing (the inherent a); `_` is the virama;
  ai and au after a consonant are their signs at once (मैत्रीण).
- **mr-Latn/transcription** writes the form as it is, the boundaries and `_` dropped: the reading the course shows
  as ruby (scheme `marathi-transcription`), never typed or graded. `nabu readings ../courses/mr --scheme
  marathi-transcription` pins it on every token from its form; the compiler checks it (`form.reading`).

## The rules

A word is its base and the lexemes merged onto it (ADR 0158); each bound lexeme's allomorphs are written in the
order the rules read them, each with its condition.

- **A noun requires a case and a number**, which one lexeme brings: `dir.sg`, `dir.pl` (the direct case, as subject
  or object), `obl.sg`, `obl.pl` (the oblique, the stem a postposition takes: Deshpande pp. 45-52). Its ending is
  chosen by the noun's gender and the vowel its lemma is cited with; a class only where those do not decide
  (`i-plural`: बहीण, बहिणी; `invariable`: आई, बाबा, ऑफिस; `place`: भारतात; `shortens`: बहीण, बहिणी). The
  realisation rules only take the cited ending off (`strip`: घोडा → घोड-), as grc's do; the case and number lexeme
  puts its own in place (घोडे, घोड्या-, घोड्यां-).
- **The plural** (pp. 21-23): a masculine or neuter in -आ takes -ए (घोडा, घोडे), a feminine in -आ -आ (शाळा,
  शाळा), a feminine in -ई -या (खुर्ची, खुर्च्या), a masculine or neuter in -ई -ई, a neuter in -ए -ई (केळे, केळी), a
  feminine in a consonant -आ or, by class, -ई (बहिणी), a neuter in a consonant -ए (घर, घरे), a masculine in a
  consonant nothing. Listed: मुलगा's oblique मुला-; मुलगी, मुली. मूल and फूल are of class `shortens` (मुले, फुले, मुला-).
- **The oblique** (pp. 45-46): -या for a masculine or neuter in -आ (घोड्या-), -ए for a feminine in -आ (शाळे-), -आ
  for a masculine or neuter in a consonant (घरा-), nothing for a feminine in a consonant but by class; the plural's
  -आं (घोड्यां-, घरां-). A person's name keeps its form (राहुलला); a place takes -आ (भारतात) or, in -ए, -या
  (पुण्यात). Kinship words and words of respect are invariable, their oblique plural the honorific (बाबांना). A
  stem-final u is v before ā (भाऊ, भावा-; लाडू, लाडवा-: D&W pp. 27-28, 45), and so is a u between a vowel and a
  consonant before an ending in a vowel (पाऊस, पावसा-: D&W p. 28, which states it before ā; देऊळ, देवळे, देवळा-:
  Navalkar 1894 §40.9(c) states it for any inflection, and D&W p. 42 has गळू, गळवे; #376, REVIEW; words from English
  keep it, गाऊन). Before -या an s is ś and the glide goes (पैसा, पैशाला; कसा, कशाला: D&W p. 53); s is ś before the feminine's or the oblique's -ई too (कसा, कशी; म्हैस, म्हशी-: D&W
  p. 22); an r not
  joined to the consonant before it is the eyelash ra (दुसरा, दुसऱ्या), as the 1962 spelling rules write it. An
  invariable noun in a consonant takes -आं in the oblique plural (ऑफिसांत), one in a vowel ं (बाबांना). An English
  loanword in a consonant (ऑफिस, स्टेशन) takes no -आ before a postposition (ऑफिसला: D&W p. 137; डॉक्टरने, सरकारवर:
  p. 119) but -त and -तून (ऑफिसात, कॉलेजात: D&W p. 304; स्टेशनातून), an allomorph of the oblique `with` them; a
  neuter one takes the neuter's plural -ए (ऑफिसे, स्टेशने: p. 42 gives it for every neuter in a consonant), its bare
  plural (दोन ऑफिस, as speech says it) a free variant (#306, REVIEW).
- **Mass nouns** (class `mass`: दूध, पाणी, चहा, कॉफी, भात, भूक, तहान, थंडी) have no plural (D&W p. 41: abstract
  nouns, and पाणी's plural is rare); dir.pl and obl.pl are `none` after them.
- **The postpositions** -ला, -त, -ने, -चा, -वर, -मध्ये, -साठी, -कडे, -तून, -पासून, -पर्यंत, -बरोबर, -जवळ, -समोर,
  -मागे, -खाली are clitics (`clitic: true`) on the oblique (`on: {has: {Case: Obl}}`), written joined: words of
  their own (ADP) that bring no value (ADR 0166). -ला is -ना and -ने -नी after the plural's -आं. -चा agrees with
  the noun it qualifies, and its forms are listed (-ची, -चे, -च्या). Since 2026-12-15 (issue #17) the agreement is
  merged, never chosen: the token lists a gender zero and `dir.sg` or `dir.pl` after -चा (गणपतीची: गणपती + obl.sg +
  चा + f + dir.sg), or `obl` before a postposition (त्याच्याकडे); the zeros merge onto -चा, a word of its own in the
  token (core's `tokenHosts`), and -चा requires a case. The gender zeros and `obl` name ADP among their hosts: Dhongade &
  Wali (2009) gloss -c- as a bound adposition that declines, taking the gender and number of the possessed noun (p. 114),
  and oblique before a postposition (p. 44) or before another possessive's oblique (p. 115); confirmed in issue #106
  (the course's own: गणपतीची पूजा, अमितचा भाऊ, त्याच्याकडे).
- **A token lists its postposition with its own surface**, and its base with the letters before it (घरात: घरा + त,
  the oblique's `obl.sg` merged into the base with none), as apc lists its suffix pronouns (بيت + ك). A
  postposition so written stays a lexeme of the token, never folded into its base: a form question tells तिला from
  तिचे, and -चा keeps its own agreement in the bundle. Where the oblique writes a vowel sign (घरा-, शाळे-, मित्रां-),
  core's `segmentSpelling` cannot part the token's letters by its pieces, so the gloss line shows it whole.
- **An adjective or a possessive in -आ** takes a gender zero (`m`, `f`, `n`) and then its case and number (मोठा,
  मोठी, मोठे; मोठ्या before a noun in the oblique). One that never changes says `requires: []` (सुंदर, लहान).
- **A verb requires a form** (`requires: VERB: [VerbForm]`): `prs` -त- (does), `pst` -ल- (did), `fut` (∅: the
  ending alone), `inf` -णे, `ipfv` -त (the participle of आहे's progressive and नाही's present negative), `cvb`
  -ऊन, `sup` -आयला, `imp.sg` ∅ and `imp.pl` -आ. A finite tense then requires a person (`1sg` … `3pl`), whose
  allomorph reads the tense and the gender zero beside it: बोलतो, बोलते; बोललो, बोलले; बोलेन, बोलशील (pp. 24-30).
  The past agrees with its object where the doer takes -ने (p. 47): the generator writes that agreement, the rules
  only the form. With तू as the doer the verb takes -स after that agreement (#458): `2sg.subj`, which brings
  `Person[subj]` and `Number[subj]` and merges only onto the past of a verb with an object (खाल्लास, खाल्लीस, खाल्लेस,
  खाल्ल्यास); `2sg`, the verb's own agreement, no longer merges there. Dhongade & Wali (2009) pp. 183, 185 n. 2, 228;
  Masica (1991) p. 261; Pandharipande (2007) p. 775. REVIEW: Navalkar (1894) § 222 gives no -स with त्वां, and
  Pandharipande's example (46), p. 781, leaves it out, as does an adult's question in
  Dhongade & Wali's Appendix B (p. 305). So the course writes -स always and an answer may leave it out beside तू
  (`unmarked`: तू आंबा खाल्ला), never where तू is left out too.
- **The past's classes** (D&W p. 81, `pst`'s allomorphs, all REVIEW): `past-it` -इतल- (सांगणे, सांगितला),
  `past-t` -तल- (घेणे, घेतला), `past-a` -आल- (निघणे, निघाला; मिळणे, मिळाला), `past-i` -इल- (पाहणे, पाहिला;
  राहणे, राहिला: D&W's -i- is optional; the course writes it). Class `helping-i` puts an i after a stem's h before
  an ending in a consonant (लिहिणे, लिहितो, लिहिला, लिहिशील).
- **Stems the rules do not give** are listed on their verbs (`forms` with a `stem`), D&W p. 81's irregular
  perfectives: the past of जाणे (गे-), येणे (आ-), करणे (के-), पिणे (प्याय-), देणे (दि-), खाणे (खाल्ल-), म्हणणे
  (म्हट-), होणे (झा-); पिणे's command पी; पाहणे's and राहणे's command to one पाहा, राहा and future पाहीन, पाहील,
  राहीन, राहील; लिहिणे's command लिही, future लिहीन, लिहील and participle लिहीत; the participle of पिणे (पीत). असणे's present is आहे-, its past हो- (class `copula`: no -ल-), and नाही takes the person's
  ending as आहे does (p. 27).
- **Rewrites** (`phonology`, in order): a long ī or ū shortens before an ending in the words of class `shortens`
  (बहीण, बहिणी; दूध, दुधात; भूक, भुकेने); a
  final a after a conjunct falls before a vowel (मित्राला); two vowels meeting at a boundary are one or a glide (जाल,
  द्या, प्या, जात). Every rule is REVIEW.
- **नाही** has a present only (class `present-only`: the past and future lexemes are `none` after it; its past and
  future are other words, नव्हता, नसेल, which the course does not teach yet).
- **Pronouns and demonstratives** merge their case (`dir`, `obl`, case alone: the owner, 2026-12-08) and list their forms (मी, मला, माझ्या-; तो, त्या-,
  ती, तिला; हा, ह्या-), their number their own. मी and आम्ही take no -ने (मी खाल्ले).

## Irregulars to a minimum (2026-12-08)

Listed forms went from 93 to 71, tokens written by a listed form from 1,064 to 1,013 (of 4,092). What is left is
suppletion or a closed word: असणे's present आहे- with its own endings (502 tokens) and its past हो-; नाही (27); the
pronouns' and demonstratives' suppletive forms (मी, तू, आम्ही, तुम्ही, कोण; तो, हा); the irregular pasts of
D&W p. 81 (जा, हो, खा, कर, दे, ये, म्हण, पी); मुलगा's oblique मुला-, मुलगी's plural मुली; -चा's agreement.

## Rules ready for gates (2026-12-18, #79)

Every rewrite and realisation rule is named for learners in language.yaml `rules[]` (core `gateNames`; REVIEW). Atoms on
fewer than two lesson words went from 14 / 14 (main, closed-first) to 4 / 5, and class-chosen from 12 / 11 to 7 / 7:
- 39 lesson lines (`llm:claude@mr-atoms-v1`, draft) write a second word for an ending or a rule: the past's -ल्या and
  -लात, the future's -ईन and -आल on other verbs, भावाचा (u → v), पैशांसाठी, a masculine noun in -ā in the oblique
  singular (आंब्याचा, दिव्याचा, never written before), a feminine plural in -ā (शाळा, वेळा), its oblique plural
  (शिक्षिकांना, शाळांमध्ये), and बहीण, मैत्रीण in both obliques.
- New words, each a second host: देऊळ (u → v as पाऊस, पावसात), डॉक्टर (ॉ after a consonant, as कॉफी), मासा on main
  (s → श as पैसा) and तिसरा (the eyelash ra as दुसरा; first written in the oblique, तिसऱ्या खोलीत, which also
  opened adjectives' oblique cells, so पांढरा is the eyelash's other host on main). Where a track has two words for
  an atom, the lessons write one and the gate asks the other (#167).
- A word whose entry says `requires: []` (आजारी, आनंदी, नको) is asked in its own form alone (nabu.atoms): the
  category's cells (आजारीए, नकोआल) are no forms of its.
- Left as one word by nature: लिहिणे's i, रुपया's -या, कसा's कशी on closed-first, ऑफिस's initial ऑ, ऐकणे's ऐ;
  and the class-chosen pasts of असणे, घेणे, सांगणे, विद्यार्थी's plural, पाणी's oblique.

## A second word for each one-word atom (2026-12-19, #228)

The owner's ruling: an atom written on one lesson word by nature gets a second word, wherever the language has one;
where a track has only two words for it, the lessons write one and the gate asks the other (#167). Lesson lines
`llm:claude@mr-atoms-v2` (draft, REVIEW), on both tracks. Atoms on fewer than two lesson words 4 / 4 → 2 / 2,
class-chosen 6 / 6 → 0 / 0:
- Written on a second word: ऐंशी (ऐ at the start, beside ऐकणे; taught with the numbers, cf07 on closed-first), ऑटो
  (ऑ at the start, beside ऑफिस), शेतकरी (a masculine in a consonant and -ī: दोन शेतकरी, beside विद्यार्थी),
  दही (a neuter in -ī in the oblique: दह्याचा, beside पाण्यात, now written too), गवय्या (the y of -या once:
  गवय्याचे, beside रुपया), and an adjective's oblique plural (मोठ्या शहरांत, चांगल्या शाळांमध्ये), never
  written before.
- Taught in the present, asked in the past by the gates (two words for the class, #167): धुणे (`past-t`, धुतला;
  Dhongade & Wali 2009, p. 81 lists dhu and ghe alone) and मागणे (`past-it`, मागितला; बघणे, the third, would make
  every पाहणे line's accept set take it).
- धुणे keeps its u before -आ and takes v (धुवा, धुवायला, धुवाल): the u → v rewrite is a noun's (भावाला, लाडवा),
  and a verb's is a branch of its own (`uv`, REVIEW).
- The oblique plural's neuter in -ā was an atom with no word (the language has no such noun to teach): it is one row
  with the masculine's now (-्यां, घोड्यांना), so no word is lost and no gate waits for a word that cannot come.
- Left as one word by nature: लिहिणे's i (`helping-i`) and धुणे's -uv- (no other verb stem in u). कसा's कशी is
  the closed lexemes' own (#231).

## Gate pools (2026-12-19, #82)

- Main 475 gate sentences, closed-first 497 (`llm:claude@mr-gates-v1`, draft, REVIEW), built with `nabu gates build`
  from specs in the library (`nabu/notes/mr/gates/`). About 5,300 candidates were written from frames (subject, verb,
  object, place), then a matching of each target's two slots (production, understanding) to them kept one set and a
  spare a target, earliest unit and shortest first; the rest were unwritten. Starters on u01-u02 and cf01-cf04
  (`--at node`), lines of the words a learner knows first (हा विद्यार्थी नाही, मी प्रिया नाही), bring main's first gate
  to day 14.
- New hosts, so every rule atom has a word no lesson writes it on: अंडे (eggs, -ी plural), लोणी, पीठ (the shortening
  class), माळी (a plural like the singular), पाया (the y written once: पायात), पळणे, मांजर; each is taught in its
  unit's lessons in one form and asked in another.
- ā + ā (`aa`) has one word left that no lesson writes it on, होणे (व्हा, the command): its gates ask व्हा. पाया's oblique is spelled as पाय's
  (foot) would be; पाय is not in the course, so no lesson line reads otherwise.

## Agreement across words (2026-12-18, #80)

docs/rules/mr-phrases.md (generated by packages/core/scripts/mr-phrases.ts) states it and its vectors pin it.

## What waits for a reviewer

- The orthography's sound statement (profiles/mr-Deva.standard.yaml, `correspondences: []`): श and ष, ि and ी, ु
  and ू, the schwa written and not said, च ज said ts dz before back vowels. None is stated until a reviewer has
  measured what it would merge.
- The classes and the listed stems above; the honorific oblique plural of kinship words; the shortening class.
- The typo contrasts of the verb's endings (the profile's `contrasts`: present, past, future), which make a slip
  between persons a wrong word.
- The gloss labels OBL (Case=Obl) and SUP (VerbForm=Sup), added to packages/katantra/languages/gloss-labels.yaml for Marathi.
