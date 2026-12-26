# Manchu (mnc): the closed classes, and the closed-first track that teaches them

- Status: drafted 2026-12-03 for [ADR 0162](../adr/0162-tracks.md) (tracks) with the course
  ([ADR 0168](../adr/0168-manchu.md)); every line REVIEW.
- Sources: Gorelova, *Manchu Grammar* (2002), cited by her printed page (PDF page − 25); Norman, *A Concise
  Manchu-English Lexicon* (1978) for glosses and principal parts. Facts only (suffixes, their harmony, what a
  postposition governs, glosses); no example sentence of either book.

## What counts as closed

`packages/katantra/languages/mnc/language.yaml`'s `closed` (read by the compiler's `Language.is_closed`):

- every lexeme of the parts of speech ADP, AUX, CCONJ, DET, NUM, PART, PRON and SCONJ: the pronouns, which write
  their cases as one word with them (mini, mimbe, minde, minci: Gorelova pp. 214-217), the demonstratives, the case
  words (i, be, de, ci, deri: written apart, pp. 175-176), the postpositions, jai, aika, the question particles, kai
  and dere, waka;
- every bound lexeme: the verb's forms (-mbi, -mbihe, the participles -ha and -ra, -rakū and -hakū, the converbs
  -me, -fi, -ci, the optative -ki, the jussive -kini, the bare-stem command), the question's -o and -n and the
  plural of nouns of people;
- the words counted with them as in the other closed-first tracks: the existential verb bimbi and akū (there is,
  there is not); the auxiliaries ombi, mutembi and sembi (-ci ombi may, -me mutembi can, -ki sembi want); inu (yes,
  also); the pronominal and time adverbs and the words of degree (te, enenggi, cimari, sikse, jakan, teni, kemuni,
  uthai, absi, ainu, adarame, atanggi, ainci, uttu, tuttu, dule, damu, gemu, yooni, umesi, ambula, geli, hono).

## The track

`courses/mnc/course.yaml` `tracks: [closed-first]`: eleven units of its own (`courses/mnc/units/cf01.yaml` …
`cf11.yaml`), 45 lessons and 190 sentences, no stories. Written by the course's generator (reference library:
`nabu/notes/mnc/generator`: `gen.py closed-first` over `specs/cf01.txt` … `cf11.txt`, one line a sentence: its
Möllendorff text with each suffix after a hyphen, `stem-0` for the command, then its translations), which spells
each word in Manchu script and checks every token against the rules through @nabu/core (`realise-token`, `spell`)
before it writes a unit.

| Unit | What it teaches | Gorelova |
|---|---|---|
| cf01 | the personal pronouns bi, si, i; be (we, not you) and muse (we, you too), suwe, ce; a sentence of two nouns; waka (is not); nio and inu; ere, tere, ese, tese | pp. 214-217, 372-373, 324 |
| cf02 | the existential bi (there is) and akū; de (at, in); the question's -o; uba, tuba, aibi with de (ubade, tubade, aibide); we, ai | pp. 182-189, 219-222, 232, 255, 323, 328, 372-375 |
| cf03 | the pronouns' genitive (mini, sini, ini, meni, musei, suweni, ceni); i after a noun, written apart; jai (and); ningge (the one) | pp. 153-154, 175-176, 216-219, 352, 356 |
| cf04 | the verb in -mbi; ci (from), deri (by way of); baru (toward), emgi (with), after a genitive; absi; te, enenggi, cimari | pp. 190-194, 286-288, 345-350 |
| cf05 | be (the object); the pronouns' accusative, dative and ablative (mimbe, minde, minci); the command, the bare stem, and jio, gaisu | pp. 166-175, 216-217, 296-299 |
| cf06 | the perfect participle as a sentence's verb (-ha, -he, -ho; -ka, -ke for some stems); -rakū and -hakū or -hekū; -n asking after them; sikse, jakan, teni, kemuni; ainu | pp. 95-96, 254-256, 260-261, 325 |
| cf07 | -fi (having done); -me (while doing) and -me mutembi (can); -ci (if, when) and aika; -ci ombi (may), -ci ojorakū (may not); uthai | pp. 267-278, 306, 354 |
| cf08 | -ki (let me, let us) and -ki sembi (want to); -kini (let him); ume with -ra, -re, -ro (don't); -mbihe (used to); dule; uttu, tuttu | pp. 175, 184, 292, 295, 300-304 |
| cf09 | the numbers, before what they count, which stays singular; udu (how many); udu se oho (how old) | pp. 201-203, 219 |
| cf10 | the postpositions after a genitive or a participle: jalin, adali, gese, teile; dolo, amala, onggolo; damu; ya, eiten, ememu | pp. 223, 344-351 |
| cf11 | kai, dere; ni; ainci; atanggi, adarame; gemu, yooni; umesi, ambula; geli, hono; the plural of nouns of people (hahasi, hehesi, ahūta, deote, ambasa) | pp. 134-137, 322-327, 369-375 |

Then the vocabulary phase (`phase: vocabulary` from `cv01.yaml`): eight units, 29 lessons and 120 sentences over the
main track's vocabulary, each with a story taken from the main track (`cvspecs.py` writes their specs from the main
track's): cv01 people and family (u01's story), cv02 food and the market (u04's), cv03 going places (u03's), cv04 at
school (u06's), cv05 days and numbers (u07's), cv06 the weather and colours (u08's), cv07 the hunt (u09's), and cv08
the Manchus' foundation myth, the three heavenly maidens and Bukūri Yongšon (u10, its sentences and story as they
are). A story's `complete` steps are read as plain lines.

The open words the closed phase needs (the compiler's `track.open-lexeme` list, 37): the people (niyalma, haha,
hehe, ama, eme, ahūn, deo, jui, gucu, amban; Manju, Nikan), the places and things (boo, hecen, jugūn, bithe, hergen,
gisun, buda, morin, se), the adjectives sain, amba, ajige, and the verbs genembi, jimbi, tembi, tuwambi, sabumbi,
takambi, hūlambi, arambi, gisurembi, jembi, bumbi, gaimbi, weilembi: a back-vowel, a front-vowel and an i-or-u stem
for each suffix's harmony (gene-he, hūla-ha, taka-ha; ji-he), the irregular jimbi (jio!) and gaimbi (gaisu!), and jembi
(jeke, a -ke perfect).

## Not taught yet

- **The converbs** -cibe (although), -hai (while, continuously), -tala (until), -nggala (before): the track teaches
  onggolo after a participle instead; manggi and jakade (after, when) after a participle.
- **The voices**: the causative and passive -bu-, the cooperative -nu-, -ndu-; derived verbs are lexemes of their own
  (tacibumbi, teach, beside tacimbi).
- **The analytical forms** (-habi, -hebi: has done; -ha bihe: had done) and the epistemic -mbidere; bisire, the
  existential's participle (pp. 255, 292, 305-309).
- **The -ngge substantive** as a suffix (pp. 153-154); its form after a genitive, ningge, is taught as a word.
- **The plural** of nouns that are not people (the course says many with geren or labdu).
- **The vocative** and the honorific verbs.

## Changes to the lexicon it needed

- The postpositions jalin, adali, gese, teile, dolo, amala, onggolo, baru, emgi, deri; the determiners ya, eiten,
  ememu; the particles kai, dere, ni, ume; the adverbs of the list above.
- Two verbs' classes, from the rules' first run: tuhembi takes -ke ([e, ke]: tuheke) and ilambi -ka (ilaka); the
  negative perfect of a -ke verb is -hekū (tucike, tucihekū: Gorelova p. 261), which neg.prf's allomorphs say.

## Every closed lexeme

The genitive's i is written apart from its noun in the shape i has inside a word (U+1873 U+180B, FVS1).

| Class | Lexeme | Written | Gloss | Unit | Lesson |
|---|---|---|---|---|---|
| PRON | be | ᠪᡝ be | we (not you) | cf01 | mnc.cf01.we-they |
| PRON | bi | ᠪᡳ bi | I | cf01 | mnc.cf01.i-you |
| PRON | ce | ᠴᡝ ce | they | cf01 | mnc.cf01.we-they |
| PRON | ere | ᡝᡵᡝ ere | this; this one | cf01 | mnc.cf01.this-that |
| PRON | ese | ᡝᠰᡝ ese | these (people) | cf01 | mnc.cf01.this-that |
| PRON | i | ᡳ i | he, she | cf01 | mnc.cf01.i-you |
| PRON | muse | ᠮᡠᠰᡝ muse | we (you and I) | cf01 | mnc.cf01.we-they |
| PRON | si | ᠰᡳ si | you (one person) | cf01 | mnc.cf01.i-you |
| PRON | suwe | ᠰᡠᠸᡝ suwe | you (several) | cf01 | mnc.cf01.we-they |
| PRON | tere | ᡨᡝᡵᡝ tere | that; that one; he, she | cf01 | mnc.cf01.this-that |
| PRON | tese | ᡨᡝᠰᡝ tese | those (people); they | cf01 | mnc.cf01.this-that |
| PRON | ai | ᠠᡳ ai | what? | cf02 | mnc.cf02.who-what |
| PRON | aibi | ᠠᡳᠪᡳ aibi | where? | cf02 | mnc.cf02.here-there |
| PRON | tuba | ᡨᡠᠪᠠ tuba | that place, there | cf02 | mnc.cf02.here-there |
| PRON | uba | ᡠᠪᠠ uba | this place, here | cf02 | mnc.cf02.here-there |
| PRON | we | ᠸᡝ we | who? | cf02 | mnc.cf02.who-what |
| PRON | ningge | ᠨᡳᠩᡤᡝ ningge | the one, the one that is (after a word) | cf03 | mnc.cf03.mine |
| DET | eiten | ᡝᡳᡨᡝᠨ eiten | every, all | cf10 | mnc.cf10.which |
| DET | ememu | ᡝᠮᡝᠮᡠ ememu | some, a certain | cf10 | mnc.cf10.which |
| DET | ya | ᠶᠠ ya | which? | cf10 | mnc.cf10.which |
| ADP | de | ᡩᡝ de | to, at, in, on (the dative-locative); for; by | cf02 | mnc.cf02.there-is |
| ADP | i.gen | ᡳ i | of, 's (the genitive); with, by (an instrument) | cf03 | mnc.cf03.my |
| ADP | baru | ᠪᠠᡵᡠ baru | toward, to (a person) | cf04 | mnc.cf04.with |
| ADP | ci | ᠴᡳ ci | from; than (the ablative) | cf04 | mnc.cf04.come-from |
| ADP | deri | ᡩᡝᡵᡳ deri | from, through, by way of | cf04 | mnc.cf04.come-from |
| ADP | emgi | ᡝᠮᡤᡳ emgi | together with | cf04 | mnc.cf04.with |
| ADP | be.acc | ᠪᡝ be | the object marker (what is acted on) | cf05 | mnc.cf05.object |
| ADP | adali | ᠠᡩᠠᠯᡳ adali | like, the same as | cf10 | mnc.cf10.like |
| ADP | amala | ᠠᠮᠠᠯᠠ amala | after; behind | cf10 | mnc.cf10.in-after-before |
| ADP | dolo | ᡩᠣᠯᠣ dolo | in, inside, within | cf10 | mnc.cf10.in-after-before |
| ADP | gese | ᡤᡝᠰᡝ gese | like, as | cf10 | mnc.cf10.like |
| ADP | jalin | ᠵᠠᠯᡳᠨ jalin | for, for the sake of | cf10 | mnc.cf10.for |
| ADP | onggolo | ᠣᠩᡤᠣᠯᠣ onggolo | before | cf10 | mnc.cf10.in-after-before |
| ADP | teile | ᡨᡝᡳᠯᡝ teile | only | cf10 | mnc.cf10.only |
| CCONJ | jai | ᠵᠠᡳ jai | and; then; second | cf03 | mnc.cf03.and |
| SCONJ | aika | ᠠᡳᡴᠠ aika | if | cf07 | mnc.cf07.if |
| PART | nio | ᠨᡳᠣ nio | isn't it? (a yes-or-no question after a noun) | cf01 | mnc.cf01.yes |
| PART | o | -n, -o | -o, -n: a yes-or-no question | cf02 | mnc.cf02.there-is |
| PART | ume | ᡠᠮᡝ ume | don't (with -ra, -re, -ro) | cf08 | mnc.cf08.dont |
| PART | dere | ᡩᡝᡵᡝ dere | probably, surely (a guess) | cf11 | mnc.cf11.indeed |
| PART | kai | ᡴᠠᡳ kai | indeed, surely (stressing what is said) | cf11 | mnc.cf11.indeed |
| PART | ni | ᠨᡳ ni | what then? (a question or an exclamation) | cf11 | mnc.cf11.when-how |
| NUM | dehi | ᡩᡝᡥᡳ dehi | forty | cf09 | mnc.cf09.tens |
| NUM | duin | ᡩᡠᡳᠨ duin | four | cf09 | mnc.cf09.one-five |
| NUM | emu | ᡝᠮᡠ emu | one | cf09 | mnc.cf09.one-five |
| NUM | gūsin | ᡤᡡᠰᡳᠨ gūsin | thirty | cf09 | mnc.cf09.tens |
| NUM | ilan | ᡳᠯᠠᠨ ilan | three | cf09 | mnc.cf09.one-five |
| NUM | jakūn | ᠵᠠᡴᡡᠨ jakūn | eight | cf09 | mnc.cf09.six-ten |
| NUM | juwan | ᠵᡠᠸᠠᠨ juwan | ten | cf09 | mnc.cf09.six-ten |
| NUM | juwe | ᠵᡠᠸᡝ juwe | two | cf09 | mnc.cf09.one-five |
| NUM | minggan | ᠮᡳᠩᡤᠠᠨ minggan | thousand | cf09 | mnc.cf09.tens |
| NUM | nadan | ᠨᠠᡩᠠᠨ nadan | seven | cf09 | mnc.cf09.six-ten |
| NUM | ninggun | ᠨᡳᠩᡤᡠᠨ ninggun | six | cf09 | mnc.cf09.six-ten |
| NUM | orin | ᠣᡵᡳᠨ orin | twenty | cf09 | mnc.cf09.tens |
| NUM | sunja | ᠰᡠᠨᠵᠠ sunja | five | cf09 | mnc.cf09.one-five |
| NUM | susai | ᠰᡠᠰᠠᡳ susai | fifty | cf09 | mnc.cf09.tens |
| NUM | tanggū | ᡨᠠᠩᡤᡡ tanggū | hundred | cf09 | mnc.cf09.tens |
| NUM | udu | ᡠᡩᡠ udu | how many? how much?; some | cf09 | mnc.cf09.one-five |
| NUM | uyun | ᡠᠶᡠᠨ uyun | nine | cf09 | mnc.cf09.six-ten |
| AUX | waka | ᠸᠠᡴᠠ waka | is not, not (a thing or a person) | cf01 | mnc.cf01.not |
| VERB | bi.ex | ᠪᡳ bi | is, there is; is at (the present of bimbi) | cf02 | mnc.cf02.there-is |
| VERB | bimbi | ᠪᡳᠮᠪᡳ bimbi | to be, to exist; there is | cf06 | mnc.cf06.still |
| VERB | mutembi | ᠮᡠᡨᡝᠮᠪᡳ mutembi | to be able, can | cf07 | mnc.cf07.can |
| VERB | ombi | ᠣᠮᠪᡳ ombi | to become, to be; to be possible, may | cf07 | mnc.cf07.may |
| VERB | sembi | ᠰᡝᠮᠪᡳ sembi | to say; to call, to be called | cf08 | mnc.cf08.want |
| ADV | inu | ᡳᠨᡠ inu | also, too; yes; indeed | cf01 | mnc.cf01.yes |
| ADV | absi | ᠠᠪᠰᡳ absi | where to? which way? | cf04 | mnc.cf04.with |
| ADV | cimari | ᠴᡳᠮᠠᡵᡳ cimari | tomorrow; morning | cf04 | mnc.cf04.go |
| ADV | enenggi | ᡝᠨᡝᠩᡤᡳ enenggi | today | cf04 | mnc.cf04.go |
| ADV | te | ᡨᡝ te | now | cf04 | mnc.cf04.go |
| ADV | ainu | ᠠᡳᠨᡠ ainu | why? how? | cf06 | mnc.cf06.didnt |
| ADV | jakan | ᠵᠠᡴᠠᠨ jakan | just now, recently | cf06 | mnc.cf06.did |
| ADV | kemuni | ᡴᡝᠮᡠᠨᡳ kemuni | still, yet; always | cf06 | mnc.cf06.didnt |
| ADV | sikse | ᠰᡳᡴᠰᡝ sikse | yesterday | cf06 | mnc.cf06.did |
| ADV | teni | ᡨᡝᠨᡳ teni | just, only then | cf06 | mnc.cf06.did |
| ADV | uthai | ᡠᡨᡥᠠᡳ uthai | at once, then; that is | cf07 | mnc.cf07.then |
| ADV | dule | ᡩᡠᠯᡝ dule | so it is that (on finding out) | cf08 | mnc.cf08.like-this |
| ADV | tuttu | ᡨᡠᡨᡨᡠ tuttu | so, like that; thus | cf08 | mnc.cf08.like-this |
| ADV | uttu | ᡠᡨᡨᡠ uttu | so, like this | cf08 | mnc.cf08.like-this |
| ADV | damu | ᡩᠠᠮᡠ damu | only, just; but | cf10 | mnc.cf10.only |
| ADV | adarame | ᠠᡩᠠᡵᠠᠮᡝ adarame | how? | cf11 | mnc.cf11.when-how |
| ADV | ainci | ᠠᡳᠨᠴᡳ ainci | perhaps, probably | cf11 | mnc.cf11.indeed |
| ADV | ambula | ᠠᠮᠪᡠᠯᠠ ambula | greatly, very much | cf11 | mnc.cf11.all |
| ADV | atanggi | ᠠᡨᠠᠩᡤᡳ atanggi | when? | cf11 | mnc.cf11.when-how |
| ADV | geli | ᡤᡝᠯᡳ geli | again; also | cf11 | mnc.cf11.all |
| ADV | gemu | ᡤᡝᠮᡠ gemu | all, everyone, both | cf11 | mnc.cf11.all |
| ADV | hono | ᡥᠣᠨᠣ hono | still, even | cf11 | mnc.cf11.all |
| ADV | umesi | ᡠᠮᡝᠰᡳ umesi | very | cf11 | mnc.cf11.all |
| ADV | yooni | ᠶᠣᠣᠨᡳ yooni | all, entirely | cf11 | mnc.cf11.all |
| ADJ | akū | ᠠᡴᡡ akū | there is not, is not (there); no | cf02 | mnc.cf02.there-is |
| bound | impf | -mbi | -mbi: does, will do (the present and the future) | cf04 | mnc.cf04.go |
| bound | imp | -so, -su | the command: the bare stem (gene! go!) | cf05 | mnc.cf05.command |
| bound | neg.ipt | -rakū | -rakū: does not, will not | cf06 | mnc.cf06.not |
| bound | neg.prf | -hekū, -hakū | -hakū, -hekū: did not, has not | cf06 | mnc.cf06.didnt |
| bound | prf | -ka, -ke, -ko, -he, -ho, -ha | -ha, -he, -ho: did, has done; who did (the perfect participle) | cf06 | mnc.cf06.did |
| bound | cond | -ci | -ci: if, when | cf07 | mnc.cf07.if |
| bound | cvb.impf | -me | -me: doing, while doing; and | cf07 | mnc.cf07.can |
| bound | cvb.prf | -fi | -fi: having done; did ... and then | cf07 | mnc.cf07.then |
| bound | impf.pst | -mbihe | -mbihe: was doing, used to do | cf08 | mnc.cf08.used-to |
| bound | ipt | -re, -ro, -ra | -ra, -re, -ro: does, will do; who does (the imperfect participle) | cf08 | mnc.cf08.dont |
| bound | jus | -kini | -kini: let him, may she, may they | cf08 | mnc.cf08.let |
| bound | opt | -ki | -ki: let me, let us; with sembi: want to | cf08 | mnc.cf08.want |
| bound | pl | -se, -si, -ta, -te, -sa | -sa, -se, -si, -ta, -te: plural (of people) | cf11 | mnc.cf11.plural |

103 closed lexemes.
