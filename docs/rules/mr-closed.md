# Marathi (mr): the closed classes, and the closed-first track that teaches them

- Status: drafted 2026-12-03 for [ADR 0162](../adr/0162-tracks.md) (tracks) with the course
  ([ADR 0169](../adr/0169-marathi.md)); every line REVIEW.
- Sources: Deshpande & Salpekar, *Teach Yourself Marathi* (1991), cited by printed page; Pandharipande's "Marathi"
  in Cardona & Jain, *The Indo-Aryan Languages* (2007). Facts only (endings, what a postposition stands on, glosses);
  no example sentence of either book.

## What counts as closed

`packages/katantra/languages/mr/language.yaml`'s `closed` (read by the compiler's `Language.is_closed`):

- every lexeme of the parts of speech ADP, AUX, CCONJ, DET, NUM, PART, PRON and SCONJ: the personal pronouns and
  the demonstratives (whose case is the lexemes `dir` and `obl`: मला is mi + obl + la), the possessives (माझा, तुझा, आमचा, आपला,
  तुमचा), कोणता, सगळा, थोडा, दुसरा, कसा, the postpositions (-ला, -त, -ने, -चा, -वर, -मध्ये, -साठी, -कडे, -तून,
  -पासून, -पर्यंत, -बरोबर, -जवळ, -समोर, -मागे, -खाली), the copula असणे and नाही, the conjunctions, the numbers, का
  (the question) and the particles;
- every bound lexeme: a noun's case and number (dir.sg, dir.pl, obl.sg, obl.pl), an agreeing word's gender (m, f, n),
  a verb's form (prs, pst, fut, inf, ipfv, cvb, sup, imp.sg, imp.pl) and its person (1sg … 3pl);
- the words counted with them as in the other closed-first tracks: the verbs of wanting and needing (हवा, पाहिजे,
  नको) and होणे; the pronominal adverbs (इथे, तिथे, कुठे, कधी, का, असे) and the words of time and degree (आज, काल,
  उद्या, आता, नंतर, नेहमी, अजून, किती, खूप, जरा, लगेच).

## The track

`courses/mr/course.yaml` `tracks: [closed-first]`: eleven units of its own (`courses/mr/units/cf01.yaml` …
`cf11.yaml`), 47 lessons, no stories. First written by the course's generator, superseded: the
units are the source (courses/mr/CLAUDE.md). It was (reference library:
`nabu/notes/mr/generator`: `gen.py <repo> closed-first` over `specs/cf01.txt` … `cf11.txt`, one line a sentence: its
words' lexemes in the spec notation, `ja.prs.1sg.m` for जातो, `ghar=ta` for घरात, then its translations), which asks
@nabu/core for every word (`realise-token`, `spell`) before it writes a unit.

| Unit | What it teaches | Deshpande & Salpekar |
|---|---|---|
| cf01 | the personal pronouns मी, तू, तो, ती, ते, आम्ही, आपण, तुम्ही; the copula आहे with its persons (आहे, आहेस, आहोत, आहात, आहेत); का, the question | pp. 24-27 |
| cf02 | नाही, the copula's negative with its persons (नाहीस, नाहीत); हा, ही, हे, this; कोण, who; आपण, you, politer than तुम्ही (Berntsen & Nimbkar 1975, p. 43); काय, what | pp. 27, 68 |
| cf03 | the possessives माझा, तुझा, आमचा, आपला, तुमचा, agreeing with what is had as an adjective in -आ does; कोणता, which | pp. 49-51, 60-62, 68 |
| cf04 | the oblique a noun takes before a postposition (मित्रा-, शाळे-; plural मित्रां-); -चा, of, agreeing with what is had; त्याचा, तिचा, त्यांचा, कोणाचा | pp. 45-51 |
| cf05 | इथे, तिथे, कुठे; -त and -मध्ये, in; -वर, on; -खाली, under; -जवळ, near; -समोर, in front of; -मागे, behind | pp. 51-52 |
| cf06 | a verb's present (जातो, जाते, जातात); -ला, to; -तून and -पासून, from; -पर्यंत, as far as; -बरोबर, with; -साठी, for; -कडे, at someone's (माझ्याकडे पुस्तक आहे) | pp. 26, 48-49 |
| cf07 | the numbers एक to दहा, वीस, शंभर; किती; सगळा, थोडा, दुसरा | pp. 63-64, 68, 70 |
| cf08 | आज, काल, उद्या, आता, नंतर, नेहमी, कधी, खूप, अजून; the past of going and coming (गेलो, आली) and of the copula (होतो, होती); the future (जाईन, येईल, येऊ) | pp. 28, 30 |
| cf09 | -ने on the doer of a verb with an object in the past (त्याने, तिने; मी and आम्ही take none), the verb agreeing with its object; काही; कसा; असे; का, why | pp. 47, 68 |
| cf10 | हवा, पाहिजे, नको (मला पाणी हवे आहे); -आयला (जायला पाहिजे: must go); -णे; -त, going on (वाचत आहे); -ऊन, having (खाऊन); होणे | p. 37 |
| cf11 | आणि, किंवा, पण, कारण, म्हणून, सुद्धा, फक्त, जर … तर; की, that; the command (ये, या); जरा, लगेच | pp. 65-67 |

Then the vocabulary phase (`phase: vocabulary` from `cv01.yaml`): eight units, the
main track's lessons as they are (`cvspecs.py` writes their specs from the main track's), each with the main track's
story: cv01 the family (u02's lessons and story), cv02 food and drink (u03), cv03 places in town (u04), cv04 the day
(u05), cv05 the market (u06), cv06 the past (u07 and u08, u08's story), cv07 the future (u09), cv08 Ganpati at home
(u10). u01's greetings and names are in the closed phase already.

The open words the closed phase needs (the compiler's `track.open-lexeme` list, 36): people and names (विद्यार्थी,
विद्यार्थिनी, शिक्षक, शिक्षिका, मित्र, मैत्रीण, भाऊ, बहीण; राहुल, सीमा, अमित, प्रिया; मुंबई, पुणे), things (घर, शाळा,
पुस्तक, टेबल, पाणी, चहा, आंबा, नाव, रुपया), नमस्कार, हो and नाही (yes, no), आजारी, and the verbs जाणे, येणे, बोलणे,
करणे, खाणे, वाचणे, सांगणे, थांबणे, आवडणे: a verb whose past stem is listed (गेला, आला, केला, खाल्ला, सांगितले) and
one whose past is regular (बोलला, वाचले), a verb of motion for -ला, -तून and -पासून, and आवडणे for -ला's experiencer.

## Not taught yet

- **Of the compound tenses**, the habitual past (करायचो) and the conditional (केले असते); cv06 teaches the progressive past
  (करत होतो) and the perfects (केले आहे, केले होते).
- **The moods**: the optative and the obligative (करावे, करायला हवे beside जायला पाहिजे), the subjunctive in -ओ.
- **The passive and the causative** (केले जाते; करवणे, शिकवणे: derived verbs are lexemes of their own).
- **The compound verbs** (खाऊन टाकणे, बसून राहणे) and the relative-correlative pair जो … तो.
- **The clitics** -ही (also, even) and -च (just, only), and the vocative.
- **-ला on an object** that is a person (मी राहुलला पाहिले): the track writes it only as the experiencer's -ला (मला
  आवडते) and the indirect object's (मला दिले).

## Changes to the lexicon it needed

- The closed words the main track does not write: अजून, आपला, असे, दुसरा, का (why), कसा, कोणता, किंवा, पण, फक्त, नेहमी,
  लगेच, -खाली, -पर्यंत, -पासून, and the infinitive's -णे as a lesson of its own.

## Every closed lexeme

| Class | Lexeme | Written | Gloss | Unit | Lesson |
|---|---|---|---|---|---|
| PRON | amhi | आम्ही | we (not you) | cf01 | mr.cf01.we-they |
| PRON | apan | आपण | we (you and I); let's | cf01 | mr.cf01.we-they |
| PRON | mi | मी | I | cf01 | mr.cf01.i |
| PRON | to | तो | he; that; it | cf01 | mr.cf01.he-she |
| PRON | tu | तू | you (to one person you know well, a child, a friend) | cf01 | mr.cf01.you |
| PRON | tumhi | तुम्ही | you (to several, or politely to one) | cf01 | mr.cf01.you |
| PRON | apan.formal | आपण | you (very politely, to one or several) | cf02 | mr.cf02.who |
| PRON | ha | हा | this; he, she, it (here) | cf02 | mr.cf02.this |
| PRON | kay | काय | what | cf02 | mr.cf02.what |
| PRON | kon | कोण | who | cf02 | mr.cf02.who |
| PRON | kahi | काही | something, some; (with a negative) nothing | cf09 | mr.cf09.something |
| DET | amca | आमचा | our (not yours) | cf03 | mr.cf03.our |
| DET | apla | आपला | our (yours and mine); one's own | cf03 | mr.cf03.our |
| DET | apla.own | आपला | one's own (the subject's); written as our (Dhongade & Wali 2009, pp. 265-266) | cf09 | mr.cf09.own |
| DET | konta | कोणता | which | cf03 | mr.cf03.which |
| DET | maza | माझा | my | cf03 | mr.cf03.my |
| DET | tumca | तुमचा | your (तुम्ही's) | cf03 | mr.cf03.your |
| DET | tuza | तुझा | your (तू's) | cf03 | mr.cf03.your |
| DET | dusra | दुसरा | other; second | cf07 | mr.cf07.all-some |
| DET | sagla | सगळा | all, whole | cf07 | mr.cf07.all-some |
| DET | thoda | थोडा | a little, some, a few | cf07 | mr.cf07.all-some |
| DET | kasa | कसा | how; what kind of | cf09 | mr.cf09.how |
| ADP | ca | -cā | of, 's (-चा): agrees with the thing owned (-चा, -ची, -चे, -च्या) | cf04 | mr.cf04.names |
| ADP | javal | -javaḷ | near (-जवळ) | cf05 | mr.cf05.near |
| ADP | khali | -khālī | under, below (-खाली) | cf05 | mr.cf05.on-under |
| ADP | madhye | -madh_ye | in, inside, among (-मध्ये) | cf05 | mr.cf05.in |
| ADP | mage | -māge | behind (-मागे) | cf05 | mr.cf05.near |
| ADP | samor | -samor | in front of, opposite (-समोर) | cf05 | mr.cf05.near |
| ADP | ta | -t | in, at (-त) | cf05 | mr.cf05.in |
| ADP | var | -var | on (-वर) | cf05 | mr.cf05.on-under |
| ADP | barobar | -barobar | with, together with (-बरोबर) | cf06 | mr.cf06.with-for |
| ADP | kade | -kaḍe | towards; at someone's; with (-कडे) | cf06 | mr.cf06.at-someones |
| ADP | la | -lā, -nā | to, for (-ला): the dative; a person who is the object | cf06 | mr.cf06.go |
| ADP | paryant | -par_yaṁt | up to, until (-पर्यंत) | cf06 | mr.cf06.with-for |
| ADP | pasun | -pāsūn | from, since (-पासून) | cf06 | mr.cf06.with-for |
| ADP | sathi | -sāṭhī | for (-साठी) | cf06 | mr.cf06.with-for |
| ADP | tun | -tūn | out of, from (inside) (-तून) | cf06 | mr.cf06.come |
| ADP | ne | -ne, -nī | by (-ने): the doer of a past action that has an object; with (an instrument) | cf09 | mr.cf09.ate |
| CCONJ | ani | आणि | and | cf11 | mr.cf11.and-or |
| CCONJ | kinva | किंवा | or | cf11 | mr.cf11.and-or |
| CCONJ | pan | पण | but | cf11 | mr.cf11.but-because |
| SCONJ | jar | जर | if | cf11 | mr.cf11.if |
| SCONJ | karan | कारण | because | cf11 | mr.cf11.but-because |
| SCONJ | ki | की | that (after say, know, think) | cf11 | mr.cf11.said |
| SCONJ | mhanun | म्हणून | so, therefore | cf11 | mr.cf11.but-because |
| SCONJ | tar | तर | then (after जर) | cf11 | mr.cf11.if |
| PART | ka.q | का | the question's mark (at the end: …?) | cf01 | mr.cf01.you |
| PART | phakta | फक्त | only | cf11 | mr.cf11.and-or |
| PART | suddha | सुद्धा | too, also, even | cf11 | mr.cf11.and-or |
| NUM | ainshi | ऐंशी | eighty | cf07 | mr.cf07.all-some |
| NUM | ath | आठ | eight | cf07 | mr.cf07.six-ten |
| NUM | car | चार | four | cf07 | mr.cf07.one-five |
| NUM | daha | दहा | ten | cf07 | mr.cf07.six-ten |
| NUM | don | दोन | two | cf07 | mr.cf07.one-five |
| NUM | ek | एक | one; a | cf07 | mr.cf07.one-five |
| NUM | nau | नऊ | nine | cf07 | mr.cf07.six-ten |
| NUM | pac | पाच | five | cf07 | mr.cf07.one-five |
| NUM | saha | सहा | six | cf07 | mr.cf07.six-ten |
| NUM | sat | सात | seven | cf07 | mr.cf07.six-ten |
| NUM | shambhar | शंभर | a hundred | cf07 | mr.cf07.many |
| NUM | tin | तीन | three | cf07 | mr.cf07.one-five |
| NUM | vis | वीस | twenty | cf07 | mr.cf07.many |
| AUX | as | असणे | to be (आहे: is, am, are) | cf01 | mr.cf01.i |
| AUX | nahi | नाही | is not, am not, are not; (after -त) does not | cf02 | mr.cf02.not |
| VERB | ho | होणे | to become; to happen; to be done | cf10 | mr.cf10.become |
| VERB | nako | नको | is not wanted (मला … नको: I don't want …); don't | cf10 | mr.cf10.want |
| VERB | pahije | पाहिजे | is wanted, is needed (मला … पाहिजे: I want …, I need …) | cf10 | mr.cf10.want |
| ADV | ithe | इथे | here | cf05 | mr.cf05.here-there |
| ADV | kuthe | कुठे | where | cf05 | mr.cf05.here-there |
| ADV | tithe | तिथे | there | cf05 | mr.cf05.here-there |
| ADV | kiti | किती | how much, how many | cf07 | mr.cf07.many |
| ADV | aj | आज | today | cf08 | mr.cf08.now |
| ADV | ajun | अजून | still; yet; more | cf08 | mr.cf08.now |
| ADV | ata | आता | now | cf08 | mr.cf08.now |
| ADV | kadhi | कधी | when | cf08 | mr.cf08.tomorrow |
| ADV | kal | काल | yesterday | cf08 | mr.cf08.yesterday |
| ADV | khup | खूप | very; a lot | cf08 | mr.cf08.always |
| ADV | nantar | नंतर | later, afterwards | cf08 | mr.cf08.tomorrow |
| ADV | nehmi | नेहमी | always | cf08 | mr.cf08.always |
| ADV | udya | उद्या | tomorrow | cf08 | mr.cf08.tomorrow |
| ADV | ase | असे | like this, so | cf09 | mr.cf09.why |
| ADV | ka.why | का | why | cf09 | mr.cf09.why |
| ADV | jara | जरा | a little, a bit; please (softening a request) | cf11 | mr.cf11.commands |
| ADV | lagec | लगेच | at once, right away | cf11 | mr.cf11.commands |
| ADJ | hava | हवा | wanted (agrees: हवा, हवी, हवे) | cf10 | mr.cf10.want |
| bound | 1pl | -ū, -o | we (आम्ही, आपण): the verb's ending | cf01 | mr.cf01.we-they |
| bound | 3pl | -tīl, -_yā, -ī, -e, -āt | they: the verb's ending | cf01 | mr.cf01.we-they |
| bound | dir | ∅ | the direct case: the subject (a pronoun's case) | cf01 | mr.cf01.i |
| bound | dir.pl | -e, -_yā, -ī, -ā | the direct case, several: the plural's ending | cf01 | mr.cf01.you |
| bound | dir.sg | -ā, -ī, -e | the direct case, one: the lemma's own ending | cf01 | mr.cf01.i |
| bound | prs | -t | -त-: the present (does, is doing; usually does) | cf01 | mr.cf01.he-she |
| bound | 1sg | -īn, -en, -e, -o | I (मी): the verb's ending | cf02 | mr.cf02.not |
| bound | 2pl | -āl, -āt, -ā | you all, or you politely (तुम्ही): the verb's ending | cf02 | mr.cf02.who |
| bound | 2pl.subj | -t | you all, or you politely (तुम्ही), the doer: -त after the ending that agrees with the object; it may be left out (Berntsen & Nimbkar 1975, p. 97) | cf09 | mr.cf09.you-all |
| bound | 2sg | -śīl, -īs, -ās, -es, -os | you (तू): the verb's ending | cf02 | mr.cf02.not |
| bound | 2sg.subj | -s | you (तू), the doer: -स after the ending that agrees with the object (Dhongade & Wali 2009, p. 183) | cf09 | mr.cf09.ate |
| bound | 3sg | -īl, -el, -ī, -e, -ā, -o | he, she, it: the verb's ending | cf02 | mr.cf02.not |
| bound | f | ∅ | feminine (agreeing) | cf03 | mr.cf03.my |
| bound | m | ∅ | masculine (agreeing) | cf03 | mr.cf03.my |
| bound | n | ∅ | neuter (agreeing) | cf03 | mr.cf03.my |
| bound | obl | ∅ | the oblique: the form before a postposition (a pronoun's case) | cf04 | mr.cf04.his-her |
| bound | obl.pl | -ṁ, -_yā, -_yāṁ, -āṁ, -īṁ | the oblique, several: -आं before a postposition | cf04 | mr.cf04.plural |
| bound | obl.sg | -_yā, -e, -ī, -ā | the oblique, one: the form before a postposition | cf04 | mr.cf04.names |
| bound | fut | ∅ | the future (will do): the person's ending alone | cf08 | mr.cf08.tomorrow |
| bound | pst | -l | -ल-: the past (did) | cf08 | mr.cf08.yesterday |
| bound | cvb | -ūn | -ऊन: having …; … and then | cf10 | mr.cf10.having-done |
| bound | inf | -ṇe | -णे: the infinitive (to …), how a verb is cited | cf10 | mr.cf10.become |
| bound | ipfv | -at | -त: the imperfective participle (…ing) | cf10 | mr.cf10.doing |
| bound | sup | -āylā | -आयला: to …, in order to … | cf10 | mr.cf10.must |
| bound | imp.pl | -ā | -आ: the command to several, or politely (तुम्ही) | cf11 | mr.cf11.commands |
| bound | imp.sg | ∅ | the command to one (तू): the stem alone | cf11 | mr.cf11.commands |

109 closed lexemes.
