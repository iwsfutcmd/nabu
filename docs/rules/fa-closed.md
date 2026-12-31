# Persian (fa): the closed classes, and the closed-first track that teaches them

- Status: drafted 2026-11-29 for [ADR 0162](../adr/0162-tracks.md) (tracks); every line REVIEW.
- Source: Yousef, *Persian: A Comprehensive Grammar* (Routledge 2018), cited by section and page. Facts only; no
  example sentence is taken from it.
- What it covers: the standard written register (formal first, decision 15 of docs/lexemes.md). Colloquial Tehrani
  forms (-ro for را, mi-ram) wait for the colloquial register.

## What counts as closed

`packages/katantra/languages/fa/language.yaml`'s `closed` (read by the compiler's `Language.is_closed`):

- every lexeme of the parts of speech ADP, AUX, CCONJ, DET, NUM, PART, PRON and SCONJ;
- every bound lexeme (the endings, prefixes, zeros and clitics: `realises`);
- the words the owner counts with them (2026-11-29): داشتن, خواستن, توانستن, باید (have, want, can, must); the light
  verbs کردن, دادن, گرفتن, زدن, شدن; the pronominal adverbs (اینجا, آنجا, کجا, چطور, کی "when", چرا, الان, چقدر,
  شاید, قبل, بعد); every numeral and the ordinals (اول … دهم, اولین, دومین, آخرین, چندم); دیگر and هم.

## The track

`courses/fa/course.yaml` `tracks: [closed-first]`: eleven units of its own (`courses/fa/units/cf01.yaml` … `cf11.yaml`),
56 lessons, no stories (the owner: the closed phase needs none). Written by the track's generator
(reference library: `nabu/notes/fa/generator`, `gen.py` and one spec per unit), which asks @nabu/core for every
token's lexical form and spellings; the readings are pinned by `nabu readings`.

| Unit | What it teaches | Yousef |
|---|---|---|
| cf01 | the personal pronouns, این and آن, the copula in the present and its negative | 5.2, 11.8 (pp. 54-65, 183-188) |
| cf02 | اینجا, آنجا and the copula's -st, the question words, آیا, بله and نه | 5.5, 11.2 (pp. 70-75, 175) |
| cf03 | the ezafe after a consonant, -e and ā; the six possessive suffixes; مالِ; خود | 4, 5.2-5.3 (pp. 48-69) |
| cf04 | -hā, -ān, the indefinite -i, یک; possessives and the ezafe after a plural; همه, هر, هیچ … | 3.3-3.4, 5.6 (pp. 26-43, 75) |
| cf05 | the prepositions, simple and with the ezafe | 9.1 (pp. 132-137) |
| cf06 | the present (mi-), its endings, ne-mi-, را, به, چه, کی "when", الان | 12.2, 3.4.3 (pp. 40, 224) |
| cf07 | داشتن, خواستن and توانستن with the subjunctive, باید, شاید, the imperative, the infinitive | 11.9-11.10, 12.10-12.11 |
| cf08 | the simple and continuous past, the past of بودن, قبل از, بعد از, the light verbs | 11.5, 12.4-12.5 (pp. 178, 231) |
| cf09 | the conjunctions, که (that; who), -tar, -tarin, هست "there is" | 9.2, 6.10, 13 (pp. 95, 138, 265) |
| cf10 | the numbers from صفر to میلیارد, the ordinals, چندشنبه | 8 (pp. 123-131) |
| cf11 | the past participle, the present perfect, the pluperfect, the future, the passive | 11.12, 12.3, 12.6, 12.8, 12.13 |

Then the vocabulary phase (`phase: vocabulary` from `cv01.yaml`): eight units of its own, 35 lessons of new
sentences over the course's vocabulary (the main track's words, shared through the lexicon), each with a story: the
family, food and drink, the home, the city, time and days, work and study, shopping and colours, the weather, the
seasons and travel.

The open words the closed phase needs (the compiler's `track.open-lexeme` list): the hosts chosen for the forms
they show (مرد, زن; خسته, شاد; نامه, کلید, صدا, جعبه; مال; سخت, آسان; گوش, یاد, زنگ, باز; the verbs پرسیدن,
نوشتن, گفتن, دانستن, one of each kind of present stem), two names (کاوه, نسرین), بله and نه, نزدیک, and three of
the main track's words (امروز, شنبه, for چندشنبه).

## Changes to the lexicon and the rules it needed

- 96 new lexemes (pronouns, possessives, prepositions, conjunctions, numerals, ordinals, verbs, hosts), each with a
  lexical form, its spelling and Yousef's page.
- `2sg.imp` merges after na- too: the negative imperative is na- in be-'s place (ننویس; Yousef p. 245).
- The copula's listed negative نیست is the present's only (the past is نبود, na- + bud-).
- `PronType=Neg`, `NumType=Ord`, `Degree=Sup` declared; the superlative -tarin (`sup`) beside -tar.
- The ordinals are lexemes (ADJ, `NumType=Ord`), not a suffix onto the cardinal: a cardinal stores its
  `NumType=Card`, and -om would bring a second value (the engine's `twice`).
- The past participle (`ptcp`, -e on the past stem: `rule:fa-participle`) and the short infinitive (`inf.short`, the
  past stem: `rule:fa-short-infinitive`); the person endings join a participle after a ZWNJ (نوشته‌ام: an allomorph
  after a silent -e, and an `on` for `VerbForm=Part`); the set NV takes the kasra the participle's -e brings. The
  main track's 425 written tokens realise as before.
- برای is one lexeme whose form ends in the ezafe's kasra (بَرایِ: barāye, as Yousef writes it).
- `iPlusOne: 2` for the course: the track's pronoun and its person ending come together. Only the compiler reads it.

## Not taught yet

- **The enclitic copula** on a noun or adjective (خسته‌ام, دانشجویم; Yousef 11.8.1) and the **objective suffixes**
  on verbs and prepositions (دیدمش, برایم; Yousef 5.2.3): new allomorphs of the person endings and the possessives.
- **Quantifiers and negative adverbs**: همدیگر, بعضی, هیچ‌وقت, هرگز, هنوز, فقط, تنها, هر کس, همه‌چیز (Yousef 5.6, 7.11-7.13);
  count words (تا, نفر; 5.9); مرا for من را.
- **Synonyms** of what is taught: بدونِ, داخلِ, بالای, روبه‌روی, غیر از, راجع به, به‌خاطرِ; اگرچه, با اینکه, برای
  اینکه, مگر (Yousef 9.1, 13.2.4, 13.9).
- **The ordinals as a pattern**: ten are lexemes; -om and -omin for any number are not.

## Every closed lexeme

| Class | Lexeme | Written | Gloss | Unit | Lesson |
|---|---|---|---|---|---|
| PRON | ishan | ایشان | they (of people, politely) | cf01 | fa.cf01.you-they |
| PRON | ishan.formal | ایشان | he, she (politely) | cf01 | fa.cf01.you-they |
| PRON | ma | ما | we; our (after a noun) | cf01 | fa.cf01.he-we |
| PRON | man | من | I; me; my (after a noun) | cf01 | fa.cf01.i-you |
| PRON | shoma | شما | you (several people) | cf01 | fa.cf01.you-they |
| PRON | shoma.formal | شما | you (one person, politely) | cf01 | fa.cf01.you-they |
| PRON | to | تو | you (one person, familiar) | cf01 | fa.cf01.i-you |
| PRON | u | او | he; she | cf01 | fa.cf01.he-we |
| PRON | chist | چیست | what is …? | cf02 | fa.cf02.where |
| PRON | ki | کی | who | cf02 | fa.cf02.which |
| PRON | kist | کیست | who is …? | cf02 | fa.cf02.where |
| PRON | khod | خود | self; own | cf03 | fa.cf03.mine |
| PRON | poss-1pl | مان | -emān: our (joined to a noun) | cf03 | fa.cf03.our |
| PRON | poss-1sg | م | -am: my (joined to a noun) | cf03 | fa.cf03.my |
| PRON | poss-2pl | تان | -etān: your (polite, or of more than one; joined to a noun) | cf03 | fa.cf03.our |
| PRON | poss-2sg | ت | -at: your (one person, familiar; joined to a noun) | cf03 | fa.cf03.my |
| PRON | poss-3pl | شان | -eshān: their (joined to a noun) | cf03 | fa.cf03.our |
| PRON | poss-3sg | ش | -ash: his, her, its (joined to a noun) | cf03 | fa.cf03.my |
| PRON | hame | همه | all; everyone; everything | cf04 | fa.cf04.all |
| PRON | hichchiz | هیچ‌چیز | nothing | cf04 | fa.cf04.all |
| PRON | hichkas | هیچ‌کس | nobody; no one | cf04 | fa.cf04.all |
| PRON | che | چه | what | cf06 | fa.cf06.the-letter |
| PRON | chandshanbe | چندشنبه | which day of the week? | cf10 | fa.cf10.which |
| DET | an | آن | that; those (آن‌ها: they) | cf01 | fa.cf01.this |
| DET | in | این | this; these | cf01 | fa.cf01.this |
| DET | kodam | کدام | which | cf02 | fa.cf02.which |
| DET | har | هر | every; each | cf04 | fa.cf04.all |
| DET | hich | هیچ | no; not any | cf04 | fa.cf04.all |
| ADP | az | از | from; than | cf05 | fa.cf05.from |
| ADP | ba | با | with; by (bus, metro) | cf05 | fa.cf05.from |
| ADP | baraye | برای | for | cf05 | fa.cf05.for |
| ADP | beyn | بین | between; among (with the ezafe: بینِ) | cf05 | fa.cf05.behind |
| ADP | bi | بی | without | cf05 | fa.cf05.from |
| ADP | dar | در | in; at | cf05 | fa.cf05.in |
| ADP | darbare | درباره | about, concerning (with the ezafe: دربارهٔ) | cf05 | fa.cf05.like |
| ADP | jelo | جلو | in front of (with the ezafe: جلوی) | cf05 | fa.cf05.behind |
| ADP | joz | جز | except; but | cf05 | fa.cf05.like |
| ADP | kenar | کنار | next to; beside; by | cf05 | fa.cf05.in |
| ADP | mesl | مثل | like (with the ezafe: مثلِ) | cf05 | fa.cf05.like |
| ADP | pish | پیش | with, at the place of (a person; with the ezafe: پیشِ) | cf05 | fa.cf05.for |
| ADP | posht | پشت | behind (with the ezafe: پشتِ) | cf05 | fa.cf05.behind |
| ADP | ruye | روی | on (top of) | cf05 | fa.cf05.in |
| ADP | ta | تا | until; to (a time or place) | cf05 | fa.cf05.from |
| ADP | zir | زیر | under | cf05 | fa.cf05.in |
| ADP | be | به | to | cf06 | fa.cf06.tell |
| CCONJ | va | و | and | cf01 | fa.cf01.you-they |
| CCONJ | amma | اما | but | cf09 | fa.cf09.or |
| CCONJ | balke | بلکه | but rather; but (after a negative) | cf09 | fa.cf09.both |
| CCONJ | na.conj | نه | neither … nor (نه … نه) | cf09 | fa.cf09.both |
| CCONJ | pas | پس | so; then | cf09 | fa.cf09.or |
| CCONJ | vali | ولی | but | cf09 | fa.cf09.or |
| CCONJ | ya | یا | or | cf09 | fa.cf09.or |
| SCONJ | agar | اگر | if | cf09 | fa.cf09.that |
| SCONJ | chon | چون | because; since | cf09 | fa.cf09.because |
| SCONJ | ke | که | that; who, which (after a noun) | cf09 | fa.cf09.that |
| SCONJ | ta.conj | تا | so that; until (a clause, with the subjunctive) | cf09 | fa.cf09.because |
| SCONJ | vaghti | وقتی | when (a clause: when he came) | cf09 | fa.cf09.because |
| PART | aya | آیا | (asks a yes-or-no question; formal) | cf02 | fa.cf02.why |
| PART | ezafe | ی | ezafe: the -e that links a noun to what describes or owns it | cf03 | fa.cf03.ezafe |
| PART | ra | را | را: marks a definite object | cf06 | fa.cf06.the-letter |
| NUM | chand | چند | how many; how much (price); what (time) | cf02 | fa.cf02.which |
| NUM | yek | یک | one; a, an | cf04 | fa.cf04.a |
| NUM | bist | بیست | twenty | cf10 | fa.cf10.tens |
| NUM | chahar | چهار | four | cf10 | fa.cf10.ten |
| NUM | chahardah | چهارده | fourteen | cf10 | fa.cf10.teens |
| NUM | chaharsad | چهارصد | four hundred | cf10 | fa.cf10.hundreds |
| NUM | chehel | چهل | forty | cf10 | fa.cf10.tens |
| NUM | dah | ده | ten | cf10 | fa.cf10.ten |
| NUM | davazdah | دوازده | twelve | cf10 | fa.cf10.teens |
| NUM | devist | دویست | two hundred | cf10 | fa.cf10.hundreds |
| NUM | do | دو | two | cf10 | fa.cf10.ten |
| NUM | haft | هفت | seven | cf10 | fa.cf10.ten |
| NUM | haftad | هفتاد | seventy | cf10 | fa.cf10.tens |
| NUM | haftsad | هفتصد | seven hundred | cf10 | fa.cf10.hundreds |
| NUM | hasht | هشت | eight | cf10 | fa.cf10.ten |
| NUM | hashtad | هشتاد | eighty | cf10 | fa.cf10.tens |
| NUM | hashtsad | هشتصد | eight hundred | cf10 | fa.cf10.hundreds |
| NUM | hefdah | هفده | seventeen | cf10 | fa.cf10.teens |
| NUM | hejdah | هجده | eighteen | cf10 | fa.cf10.teens |
| NUM | hezar | هزار | thousand | cf10 | fa.cf10.hundreds |
| NUM | milyard | میلیارد | billion; thousand million | cf10 | fa.cf10.hundreds |
| NUM | milyun | میلیون | million | cf10 | fa.cf10.hundreds |
| NUM | navad | نود | ninety | cf10 | fa.cf10.tens |
| NUM | nim | نیم | half | cf10 | fa.cf10.ten |
| NUM | noh | نه | nine | cf10 | fa.cf10.ten |
| NUM | nohsad | نهصد | nine hundred | cf10 | fa.cf10.hundreds |
| NUM | nuzdah | نوزده | nineteen | cf10 | fa.cf10.teens |
| NUM | panj | پنج | five | cf10 | fa.cf10.ten |
| NUM | panjah | پنجاه | fifty | cf10 | fa.cf10.tens |
| NUM | pansad | پانصد | five hundred | cf10 | fa.cf10.hundreds |
| NUM | panzdah | پانزده | fifteen | cf10 | fa.cf10.teens |
| NUM | sad | صد | hundred | cf10 | fa.cf10.hundreds |
| NUM | se | سه | three | cf10 | fa.cf10.ten |
| NUM | sefr | صفر | zero | cf10 | fa.cf10.ten |
| NUM | shanzdah | شانزده | sixteen | cf10 | fa.cf10.teens |
| NUM | shast | شصت | sixty | cf10 | fa.cf10.tens |
| NUM | shesh | شش | six | cf10 | fa.cf10.ten |
| NUM | sheshsad | ششصد | six hundred | cf10 | fa.cf10.hundreds |
| NUM | si | سی | thirty | cf10 | fa.cf10.tens |
| NUM | sisad | سیصد | three hundred | cf10 | fa.cf10.hundreds |
| NUM | sizdah | سیزده | thirteen | cf10 | fa.cf10.teens |
| NUM | yazdah | یازده | eleven | cf10 | fa.cf10.teens |
| AUX | budan | بودن | to be: is, am, are | cf01 | fa.cf01.this |
| AUX | bayad | باید | must; have to; should | cf07 | fa.cf07.must |
| AUX | existential-hast | هست | هست: there is, there are | cf09 | fa.cf09.there-is |
| VERB | dashtan | داشتن | to have (present stem دار-) | cf07 | fa.cf07.have |
| VERB | khastan | خواستن | to want (present stem خواه-) | cf07 | fa.cf07.want |
| VERB | tavanestan | توانستن | can; to be able (present stem توان-) | cf07 | fa.cf07.can |
| VERB | dadan | دادن | to give (present stem ده-) | cf08 | fa.cf08.light |
| VERB | gereftan | گرفتن | to take; to get (present stem گیر-) | cf08 | fa.cf08.light |
| VERB | kardan | کردن | to do; to make (present stem کن-) | cf08 | fa.cf08.light |
| VERB | shodan | شدن | to become; to get (present stem شو-) | cf08 | fa.cf08.light |
| VERB | zadan | زدن | to hit; (with a noun) to make, do (present stem زن-) | cf08 | fa.cf08.light |
| ADV | anja | آنجا | there | cf02 | fa.cf02.here |
| ADV | cheghadr | چقدر | how much | cf02 | fa.cf02.why |
| ADV | chera | چرا | why | cf02 | fa.cf02.why |
| ADV | chetor | چطور | how | cf02 | fa.cf02.why |
| ADV | inja | اینجا | here | cf02 | fa.cf02.here |
| ADV | koja | کجا | where | cf02 | fa.cf02.where |
| ADV | alan | الان | now | cf06 | fa.cf06.when |
| ADV | key | کی | when | cf06 | fa.cf06.when |
| ADV | shayad | شاید | maybe; perhaps | cf07 | fa.cf07.must |
| ADV | bad | بعد | then; after; later | cf08 | fa.cf08.was-writing |
| ADV | ghabl | قبل | before; earlier (قبل از: before) | cf08 | fa.cf08.was-writing |
| ADV | ham | هم | also; too | cf09 | fa.cf09.both |
| ADJ | akharin | آخرین | last (before its noun: آخرین نامه) | cf10 | fa.cf10.first |
| ADJ | avval | اول | first (after its noun: نامهٔ اول) | cf10 | fa.cf10.first |
| ADJ | avvalin | اولین | first (before its noun: اولین نامه) | cf10 | fa.cf10.first |
| ADJ | chaharom | چهارم | fourth (after its noun) | cf10 | fa.cf10.which |
| ADJ | chandom | چندم | which (in order)? (after its noun: نامهٔ چندم؟) | cf10 | fa.cf10.which |
| ADJ | dahom | دهم | tenth (after its noun) | cf10 | fa.cf10.which |
| ADJ | dovvom | دوم | second (after its noun) | cf10 | fa.cf10.first |
| ADJ | dovvomin | دومین | second (before its noun) | cf10 | fa.cf10.first |
| ADJ | panjom | پنجم | fifth (after its noun) | cf10 | fa.cf10.which |
| ADJ | sevvom | سوم | third (after its noun) | cf10 | fa.cf10.first |
| NOUN | mal | مال | property; (with the ezafe) belonging to: مالِ من, mine | cf03 | fa.cf03.mine |
| bound | 1pl | یم | -im: we (verb ending; هستیم: we are) | cf01 | fa.cf01.he-we |
| bound | 1sg | م | -am: I (verb ending) | cf01 | fa.cf01.i-you |
| bound | 2pl | ید | -id: you, polite or more than one (verb ending) | cf01 | fa.cf01.you-they |
| bound | 2sg | ی | -i: you, one person (verb ending) | cf01 | fa.cf01.i-you |
| bound | 3pl | ند | -and: they (verb ending) | cf01 | fa.cf01.you-they |
| bound | 3sg.zero | (unwritten) | he, she, it: no ending (the past: رفت, he went; the copula: است, is) | cf01 | fa.cf01.this |
| bound | neg | ن | na-, ne-: not (verb prefix) | cf01 | fa.cf01.not |
| bound | pl | ‌ها | -hā: plural | cf01 | fa.cf01.you-they |
| bound | pres | (unwritten) | the present: no ending of its own (its stem: mi-khor-am) | cf01 | fa.cf01.this |
| bound | indef | ی | -i: a, some, any (indefinite ending) | cf04 | fa.cf04.a |
| bound | pl-an | ان | -ān: plural (people and living things) | cf04 | fa.cf04.people |
| bound | 3sg | د | -ad: he, she, it (verb ending) | cf06 | fa.cf06.write |
| bound | mi | می‌ | mi-: present tense (verb prefix) | cf06 | fa.cf06.write |
| bound | 2sg.imp | (unwritten) | you, telling one person: no ending (ببین, look!) | cf07 | fa.cf07.write |
| bound | inf | (unwritten) | the infinitive: the verb as it is cited (خوردن, to eat) | cf07 | fa.cf07.write |
| bound | subj | ب | be-: imperative and subjunctive (verb prefix) | cf07 | fa.cf07.want |
| bound | past | (unwritten) | the past: no ending of its own (its stem: raft-am) | cf08 | fa.cf08.wrote |
| bound | comp | ‌تر | -tar: -er, more (comparative) | cf09 | fa.cf09.more |
| bound | long | (unwritten) | the copula's independent version: هست, there is (and is, with emphasis) | cf09 | fa.cf09.there-is |
| bound | sup | ‌ترین | -tarin: -est, most (superlative) | cf09 | fa.cf09.more |
| bound | inf.short | (unwritten) | the short infinitive: the past stem (رفت in خواهم رفت, I will go) | cf11 | fa.cf11.will |
| bound | ptcp | ه | -e: the past participle (نوشته, written) | cf11 | fa.cf11.has-written |

158 closed lexemes.
