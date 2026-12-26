# sk phrases: agreement and government across words (generated)
Written by packages/core/scripts/sk-phrases.ts from packages/katantra/languages/sk and profiles/sk-Latn.standard.yaml: never by hand.
Merging across words: each phrase is its words joined by their relations (a token's `head` and `rel`). One merge: a word
merges onto its head's phrase as a lexeme merges onto its word, by its part of speech's `on` in language.yaml's
`phrase`. Every ruling here is REVIEW (drafted 2026-12-18, #85, from Mistrík 1988), for a native reviewer.

- A subject (`nsubj`) is nominative (`as`) and has its person and number marked on its verb (`marks`), and in the past
  (the -l form) its gender and number: the verb takes them, by `mergeFor`, in place of the ending it was given. A noun or
  a name heads a third person's phrase (`realises: {Person: '3'}`). It stands before or after its verb, so its side is
  not stated. The personal pronouns store their person (ja, my 1; ty, vy 2; on, ona, ono 3), as fa's do. In the past
  a first or second person has its auxiliary (som, si, sme, ste), a word of its own that agrees with it (below).
- In a copular sentence the subject depends on the copula (byť), whose ending says its person, where UD would hang it on
  the predicate: a departure, as fa's and bar's.
- A demonstrative or possessive (`det`), an adjective (`amod`) and dva, tri, štyri (`nummod`) before their noun take
  its gender, number and case, and a masculine's animacy (`agrees`). From five on, a numeral governs the genitive plural
  and does not change: no agreement is stated for it.
- A preposition (`case`) governs its noun's case: its own `Case` (UD's convention for a preposition), which its noun's
  phrase must have (`agrees`). v, na, o, po and medzi, nad, pod, pred, za store two (where, and where to or when); a word
  fits any value its base stores.
- A focus particle (aj, ani, i: `advmod`) stands before the word it is about. It marks nothing, so its tokens state it.

To try one, open the phrase explorer in debug mode (the course's Data pages link it), or write the phrase in this page's
shorthand into its address: `#/sk/sk-Latn/standard/phrases/w=*ja,nom>2:nsubj *robiť,pres,1sg` (words apart by spaces, each
its lexemes apart by commas, the base marked *, then `>head:rel`).

## som, si, je: byť (to be)

| subject | | the phrase | the verb |
|---|---|---|---|
| ja | I | <bdi lang="sk">ja som</bdi> | **byť** + pres + 1sg |
| ty | you (one, familiar) | <bdi lang="sk">ty si</bdi> | **byť** + pres + 2sg (in place of 1sg) |
| on | he | <bdi lang="sk">on je</bdi> | **byť** + pres + 3sg (in place of 1sg) |
| ona | she | <bdi lang="sk">ona je</bdi> | **byť** + pres + 3sg (in place of 1sg) |
| ono | it | <bdi lang="sk">ono je</bdi> | **byť** + pres + 3sg (in place of 1sg) |
| my | we | <bdi lang="sk">my sme</bdi> | **byť** + pres + 1pl (in place of 1sg) |
| vy | you (several, or polite) | <bdi lang="sk">vy ste</bdi> | **byť** + pres + 2pl (in place of 1sg) |
| ony | they (women, or things) | <bdi lang="sk">ony sú</bdi> | **byť** + pres + 3pl (in place of 1sg) |
| oni | they (men, or people) | <bdi lang="sk">oni sú</bdi> | **byť** + pres + 3pl (in place of 1sg) |
| brat | the brother | <bdi lang="sk">brat je</bdi> | **byť** + pres + 3sg (in place of 1sg) |
| sestra | the sister | <bdi lang="sk">sestra je</bdi> | **byť** + pres + 3sg (in place of 1sg) |
| mesto | the town | <bdi lang="sk">mesto je</bdi> | **byť** + pres + 3sg (in place of 1sg) |
| bratia | the brothers | <bdi lang="sk">bratia sú</bdi> | **byť** + pres + 3pl (in place of 1sg) |
| Lucka | Lucka | <bdi lang="sk">Lucka je</bdi> | **byť** + pres + 3sg (in place of 1sg) |

## robím, robíš, robí: a regular verb

| subject | | the phrase | the verb |
|---|---|---|---|
| ja | I | <bdi lang="sk">ja robím</bdi> | **robiť** + pres + 1sg |
| ty | you (one, familiar) | <bdi lang="sk">ty robíš</bdi> | **robiť** + pres + 2sg (in place of 1sg) |
| on | he | <bdi lang="sk">on robí</bdi> | **robiť** + pres + 3sg (in place of 1sg) |
| ona | she | <bdi lang="sk">ona robí</bdi> | **robiť** + pres + 3sg (in place of 1sg) |
| ono | it | <bdi lang="sk">ono robí</bdi> | **robiť** + pres + 3sg (in place of 1sg) |
| my | we | <bdi lang="sk">my robíme</bdi> | **robiť** + pres + 1pl (in place of 1sg) |
| vy | you (several, or polite) | <bdi lang="sk">vy robíte</bdi> | **robiť** + pres + 2pl (in place of 1sg) |
| ony | they (women, or things) | <bdi lang="sk">ony robia</bdi> | **robiť** + pres + 3pl (in place of 1sg) |
| oni | they (men, or people) | <bdi lang="sk">oni robia</bdi> | **robiť** + pres + 3pl (in place of 1sg) |
| brat | the brother | <bdi lang="sk">brat robí</bdi> | **robiť** + pres + 3sg (in place of 1sg) |
| sestra | the sister | <bdi lang="sk">sestra robí</bdi> | **robiť** + pres + 3sg (in place of 1sg) |
| mesto | the town | <bdi lang="sk">mesto robí</bdi> | **robiť** + pres + 3sg (in place of 1sg) |
| bratia | the brothers | <bdi lang="sk">bratia robia</bdi> | **robiť** + pres + 3pl (in place of 1sg) |
| Lucka | Lucka | <bdi lang="sk">Lucka robí</bdi> | **robiť** + pres + 3sg (in place of 1sg) |

## robil, robila, robilo, robili: the past, by gender and number

| subject | | the phrase | the verb |
|---|---|---|---|
| ja | I | <bdi lang="sk">ja som robil</bdi> | **robiť** + pst.m |
| ty | you (one, familiar) | <bdi lang="sk">ty si robil</bdi> | **robiť** + pst.m |
| on | he | <bdi lang="sk">on robil</bdi> | **robiť** + pst.m |
| ona | she | <bdi lang="sk">ona robila</bdi> | **robiť** + pst.f (in place of pst.m) |
| ono | it | <bdi lang="sk">ono robilo</bdi> | **robiť** + pst.n (in place of pst.m) |
| my | we | <bdi lang="sk">my sme robili</bdi> | **robiť** + pst.pl (in place of pst.m) |
| vy | you (several, or polite) | <bdi lang="sk">vy ste robili</bdi> | **robiť** + pst.pl (in place of pst.m) |
| ony | they (women, or things) | <bdi lang="sk">ony robili</bdi> | **robiť** + pst.pl (in place of pst.m) |
| oni | they (men, or people) | <bdi lang="sk">oni robili</bdi> | **robiť** + pst.pl (in place of pst.m) |
| brat | the brother | <bdi lang="sk">brat robil</bdi> | **robiť** + pst.m |
| sestra | the sister | <bdi lang="sk">sestra robila</bdi> | **robiť** + pst.f (in place of pst.m) |
| mesto | the town | <bdi lang="sk">mesto robilo</bdi> | **robiť** + pst.n (in place of pst.m) |
| bratia | the brothers | <bdi lang="sk">bratia robili</bdi> | **robiť** + pst.pl (in place of pst.m) |
| Lucka | Lucka | <bdi lang="sk">Lucka robila</bdi> | **robiť** + pst.f (in place of pst.m) |

## robila: the past written for a woman (ja and ty keep the gender the speaker gives)

| subject | | the phrase | the verb |
|---|---|---|---|
| ja | I | <bdi lang="sk">ja som robila</bdi> | **robiť** + pst.f |
| ty | you (one, familiar) | <bdi lang="sk">ty si robila</bdi> | **robiť** + pst.f |
| on | he | <bdi lang="sk">on robil</bdi> | **robiť** + pst.m (in place of pst.f) |
| ona | she | <bdi lang="sk">ona robila</bdi> | **robiť** + pst.f |
| ono | it | <bdi lang="sk">ono robilo</bdi> | **robiť** + pst.n (in place of pst.f) |
| my | we | <bdi lang="sk">my sme robili</bdi> | **robiť** + pst.pl (in place of pst.f) |
| vy | you (several, or polite) | <bdi lang="sk">vy ste robili</bdi> | **robiť** + pst.pl (in place of pst.f) |
| ony | they (women, or things) | <bdi lang="sk">ony robili</bdi> | **robiť** + pst.pl (in place of pst.f) |
| oni | they (men, or people) | <bdi lang="sk">oni robili</bdi> | **robiť** + pst.pl (in place of pst.f) |
| brat | the brother | <bdi lang="sk">brat robil</bdi> | **robiť** + pst.m (in place of pst.f) |
| sestra | the sister | <bdi lang="sk">sestra robila</bdi> | **robiť** + pst.f |
| mesto | the town | <bdi lang="sk">mesto robilo</bdi> | **robiť** + pst.n (in place of pst.f) |
| bratia | the brothers | <bdi lang="sk">bratia robili</bdi> | **robiť** + pst.pl (in place of pst.f) |
| Lucka | Lucka | <bdi lang="sk">Lucka robila</bdi> | **robiť** + pst.f |

## The noun phrase: the demonstrative and the adjective take the noun's values

Each is given bare: the merge finds its gender, animacy, number and case.

| noun | case | the phrase | the demonstrative | the adjective |
|---|---|---|---|---|
| brat, brother (masculine, animate) | nom | <bdi lang="sk">ten nový brat</bdi> | **ten** + masc + anim + nom.sg | **nový** + masc + anim + nom.sg |
| brat, brother (masculine, animate) | gen | <bdi lang="sk">toho nového brata</bdi> | **ten** + masc + anim + gen.sg | **nový** + masc + anim + gen.sg |
| brat, brother (masculine, animate) | dat | <bdi lang="sk">tomu novému bratovi</bdi> | **ten** + masc + anim + dat.sg | **nový** + masc + anim + dat.sg |
| brat, brother (masculine, animate) | acc | <bdi lang="sk">toho nového brata</bdi> | **ten** + masc + anim + acc.sg | **nový** + masc + anim + acc.sg |
| brat, brother (masculine, animate) | loc | <bdi lang="sk">tom novom bratovi</bdi> | **ten** + masc + anim + loc.sg | **nový** + masc + anim + loc.sg |
| brat, brother (masculine, animate) | ins | <bdi lang="sk">tým novým bratom</bdi> | **ten** + masc + anim + ins.sg | **nový** + masc + anim + ins.sg |
| dom, house (masculine, inanimate) | nom | <bdi lang="sk">ten nový dom</bdi> | **ten** + masc + inan + nom.sg | **nový** + masc + inan + nom.sg |
| dom, house (masculine, inanimate) | gen | <bdi lang="sk">toho nového domu</bdi> | **ten** + masc + inan + gen.sg | **nový** + masc + inan + gen.sg |
| dom, house (masculine, inanimate) | dat | <bdi lang="sk">tomu novému domu</bdi> | **ten** + masc + inan + dat.sg | **nový** + masc + inan + dat.sg |
| dom, house (masculine, inanimate) | acc | <bdi lang="sk">ten nový dom</bdi> | **ten** + masc + inan + acc.sg | **nový** + masc + inan + acc.sg |
| dom, house (masculine, inanimate) | loc | <bdi lang="sk">tom novom dome</bdi> | **ten** + masc + inan + loc.sg | **nový** + masc + inan + loc.sg |
| dom, house (masculine, inanimate) | ins | <bdi lang="sk">tým novým domom</bdi> | **ten** + masc + inan + ins.sg | **nový** + masc + inan + ins.sg |
| izba, room (feminine) | nom | <bdi lang="sk">tá nová izba</bdi> | **ten** + fem + nom.sg | **nový** + fem + nom.sg |
| izba, room (feminine) | gen | <bdi lang="sk">tej novej izby</bdi> | **ten** + fem + gen.sg | **nový** + fem + gen.sg |
| izba, room (feminine) | dat | <bdi lang="sk">tej novej izbe</bdi> | **ten** + fem + dat.sg | **nový** + fem + dat.sg |
| izba, room (feminine) | acc | <bdi lang="sk">tú novú izbu</bdi> | **ten** + fem + acc.sg | **nový** + fem + acc.sg |
| izba, room (feminine) | loc | <bdi lang="sk">tej novej izbe</bdi> | **ten** + fem + loc.sg | **nový** + fem + loc.sg |
| izba, room (feminine) | ins | <bdi lang="sk">tou novou izbou</bdi> | **ten** + fem + ins.sg | **nový** + fem + ins.sg |
| mesto, town (neuter) | nom | <bdi lang="sk">to nové mesto</bdi> | **ten** + neut + nom.sg | **nový** + neut + nom.sg |
| mesto, town (neuter) | gen | <bdi lang="sk">toho nového mesta</bdi> | **ten** + neut + gen.sg | **nový** + neut + gen.sg |
| mesto, town (neuter) | dat | <bdi lang="sk">tomu novému mestu</bdi> | **ten** + neut + dat.sg | **nový** + neut + dat.sg |
| mesto, town (neuter) | acc | <bdi lang="sk">to nové mesto</bdi> | **ten** + neut + acc.sg | **nový** + neut + acc.sg |
| mesto, town (neuter) | loc | <bdi lang="sk">tom novom meste</bdi> | **ten** + neut + loc.sg | **nový** + neut + loc.sg |
| mesto, town (neuter) | ins | <bdi lang="sk">tým novým mestom</bdi> | **ten** + neut + ins.sg | **nový** + neut + ins.sg |
| bratia, brothers | nom | <bdi lang="sk">tí noví bratia</bdi> | **ten** + masc + anim + nom.pl | **nový** + masc + anim + nom.pl |
| bratia, brothers | gen | <bdi lang="sk">tých nových bratov</bdi> | **ten** + masc + anim + gen.pl | **nový** + masc + anim + gen.pl |
| bratia, brothers | dat | <bdi lang="sk">tým novým bratom</bdi> | **ten** + masc + anim + dat.pl | **nový** + masc + anim + dat.pl |
| bratia, brothers | acc | <bdi lang="sk">tých nových bratov</bdi> | **ten** + masc + anim + acc.pl | **nový** + masc + anim + acc.pl |
| bratia, brothers | loc | <bdi lang="sk">tých nových bratoch</bdi> | **ten** + masc + anim + loc.pl | **nový** + masc + anim + loc.pl |
| bratia, brothers | ins | <bdi lang="sk">tými novými bratmi</bdi> | **ten** + masc + anim + ins.pl | **nový** + masc + anim + ins.pl |
| domy, houses | nom | <bdi lang="sk">tie nové domy</bdi> | **ten** + masc + inan + nom.pl | **nový** + masc + inan + nom.pl |
| domy, houses | gen | <bdi lang="sk">tých nových domov</bdi> | **ten** + masc + inan + gen.pl | **nový** + masc + inan + gen.pl |
| domy, houses | dat | <bdi lang="sk">tým novým domom</bdi> | **ten** + masc + inan + dat.pl | **nový** + masc + inan + dat.pl |
| domy, houses | acc | <bdi lang="sk">tie nové domy</bdi> | **ten** + masc + inan + acc.pl | **nový** + masc + inan + acc.pl |
| domy, houses | loc | <bdi lang="sk">tých nových domoch</bdi> | **ten** + masc + inan + loc.pl | **nový** + masc + inan + loc.pl |
| domy, houses | ins | <bdi lang="sk">tými novými domami</bdi> | **ten** + masc + inan + ins.pl | **nový** + masc + inan + ins.pl |
| izby, rooms | nom | <bdi lang="sk">tie nové izby</bdi> | **ten** + fem + nom.pl | **nový** + fem + nom.pl |
| izby, rooms | gen | <bdi lang="sk">tých nových izieb</bdi> | **ten** + fem + gen.pl | **nový** + fem + gen.pl |
| izby, rooms | dat | <bdi lang="sk">tým novým izbám</bdi> | **ten** + fem + dat.pl | **nový** + fem + dat.pl |
| izby, rooms | acc | <bdi lang="sk">tie nové izby</bdi> | **ten** + fem + acc.pl | **nový** + fem + acc.pl |
| izby, rooms | loc | <bdi lang="sk">tých nových izbách</bdi> | **ten** + fem + loc.pl | **nový** + fem + loc.pl |
| izby, rooms | ins | <bdi lang="sk">tými novými izbami</bdi> | **ten** + fem + ins.pl | **nový** + fem + ins.pl |

## Possessives and numerals

| | the phrase | the first word |
|---|---|---|
| môj before men: moji | <bdi lang="sk">moji bratia</bdi> | **môj** + masc + anim + nom.pl |
| môj in the locative | <bdi lang="sk">mojom dome</bdi> | **môj** + masc + inan + loc.sg |
| náš before a feminine, instrumental | <bdi lang="sk">našou izbou</bdi> | **náš** + fem + ins.sg |
| dva before things | <bdi lang="sk">dva domy</bdi> | **dva** + masc + inan + nom.pl |
| dva before men: dvaja | <bdi lang="sk">dvaja bratia</bdi> | **dva** + masc + anim + nom.pl |
| dva before a feminine: dve | <bdi lang="sk">dve izby</bdi> | **dva** + fem + nom.pl |
| dva in the instrumental (pred dvoma týždňami) | <bdi lang="sk">dvoma týždňami</bdi> | **dva** + masc + inan + ins.pl |

## Prepositions govern the case

| preposition | governs | the phrase |
|---|---|---|
| bez | genitive | <bdi lang="sk">bez cukru</bdi> |
| do | genitive | <bdi lang="sk">do mesta</bdi> |
| k | dative | <bdi lang="sk">k bratovi</bdi> |
| pre | accusative | <bdi lang="sk">pre brata</bdi> |
| o | locative | <bdi lang="sk">o dome</bdi> |
| s | instrumental | <bdi lang="sk">s bratom</bdi> |
| v | locative (where) | <bdi lang="sk">v izbe</bdi> |
| v | accusative (when) | <bdi lang="sk">v sobotu</bdi> |
| na | locative (where) | <bdi lang="sk">na námestí</bdi> |
| na | accusative (where to) | <bdi lang="sk">na námestie</bdi> |
| pred | instrumental (where) | <bdi lang="sk">pred domom</bdi> |

## What the rules refuse

| | |
|---|---|
| ✗ twice Case (s, brat) | s with a genitive: s governs the instrumental. |
| ✗ twice Case (do, mesto) | do with an accusative: do governs the genitive. |
| ✗ twice Gender (fem, dom) | A feminine demonstrative before a masculine noun: it takes its noun's gender. |
| ✗ twice Animacy (anim, dom) | An animate adjective before a thing: it takes its noun's animacy. |
| ✗ twice Number (nom.sg, dom) | A singular demonstrative before a plural noun. |
| ✗ twice Case (acc, robiť) | A subject in the accusative: a subject is nominative. |
| ✗ twice Person (1, 2) | Two subjects marking two persons on one verb: the person is marked twice. |

## A noun said of the subject, and a subject swapped

A noun said of the subject after byť is stated on its token (`xcomp` of byť) and takes its subject's number
(`agrees: [Number]`): *my sme bratia*. A group noun (language.yaml's semantic class `group`: rodina, tím) keeps its own number
(`notSemantic: group` on the agreeing host; another host for the class agrees in nothing): *my sme rodina*. The owner's
ruling on #453 (2026-12-20). Written so, a singular after a plural subject is refused, so the compiler catches the slip.
The number is read off the subject itself (`controller: nsubj`, ADR 0187), never off byť: a vy addressing one person
politely (`Polite: Form`, chosen on its token) takes a plural verb and a singular or plural noun (*vy ste brat*; Naughton
2012 pp. 7, 133, 150), a plain vy a plural one. With no subject, byť stands for it (*ste bratia*).
A subject swapped (core `swapsAt`, ADR 0171) remakes its verb and what agrees with the phrase that changed: the noun's
number is taken away and found again (#318), but a group noun's is its own.

| | the phrase |
|---|---|
| a plural subject, a plural noun | <bdi lang="sk">my sme bratia</bdi> |
| a group noun keeps its own number | <bdi lang="sk">my sme rodina</bdi> |
| tím, a group noun | <bdi lang="sk">my sme tím</bdi> |
| refused: a singular noun said of a plural subject | ✗ twice Number (nom.sg, byť) |
| a polite vy (one person): a singular noun | <bdi lang="sk">vy ste brat</bdi> |
| a polite vy: a plural noun too | <bdi lang="sk">vy ste bratia</bdi> |
| a plain vy (several people): a plural noun | <bdi lang="sk">vy ste bratia</bdi> |
| refused: a plain vy with a singular noun | ✗ twice Number (nom.sg, byť) |
| no subject: the noun reads byť's number | <bdi lang="sk">ste bratia</bdi> |
| refused: no subject, byť's plural, a singular noun | ✗ twice Number (nom.sg, byť) |

| sentence | the swaps |
|---|---|
| ja som brat: the noun takes the new subject's number | <bdi lang="sk">my sme bratia</bdi><br><bdi lang="sk">on je brat</bdi><br><bdi lang="sk">ona je brat</bdi><br><bdi lang="sk">ono je brat</bdi><br><bdi lang="sk">ty si brat</bdi><br><bdi lang="sk">vy ste bratia</bdi><br><bdi lang="sk">vy ste brat</bdi> (Polite=Form) |
| ja som rodina: a group noun keeps its own | <bdi lang="sk">my sme rodina</bdi><br><bdi lang="sk">on je rodina</bdi><br><bdi lang="sk">ona je rodina</bdi><br><bdi lang="sk">ono je rodina</bdi><br><bdi lang="sk">ty si rodina</bdi><br><bdi lang="sk">vy ste rodina</bdi> |
| ty si brat: vy remakes bratia, a polite vy keeps brat | <bdi lang="sk">ja som brat</bdi><br><bdi lang="sk">my sme bratia</bdi><br><bdi lang="sk">on je brat</bdi><br><bdi lang="sk">ona je brat</bdi><br><bdi lang="sk">ono je brat</bdi><br><bdi lang="sk">vy ste bratia</bdi><br><bdi lang="sk">vy ste brat</bdi> (Polite=Form) |
| on je: ja, ty, my and vy choose no number or animacy, so on's stay behind (#509) | <bdi lang="sk">ja som</bdi><br><bdi lang="sk">my sme</bdi><br><bdi lang="sk">ona je</bdi><br><bdi lang="sk">ono je</bdi><br><bdi lang="sk">ty si</bdi><br><bdi lang="sk">vy ste</bdi> |
| oni sú: ona chooses its number too, so it is ony | <bdi lang="sk">ja som</bdi><br><bdi lang="sk">my sme</bdi><br><bdi lang="sk">ony sú</bdi><br><bdi lang="sk">ono je</bdi><br><bdi lang="sk">ty si</bdi><br><bdi lang="sk">vy ste</bdi> |

## The past auxiliary

A first or second person's past has its auxiliary (som, si, sme, ste), a third person's none (*ja som bola*, *ona bola*):
the auxiliary's role reads its verb's tense and the subject's person (`controller: nsubj`), agrees with the subject, and is
`required` there (ADR 0188, REVIEW). With no subject written it stands as its ending says (*bola som*).

| what | the phrase |
|---|---|
| the first person with its auxiliary | <bdi lang="sk">ja som bola</bdi> |
| no subject written: the auxiliary says it | <bdi lang="sk">bola som</bdi> |
| a third person, none | <bdi lang="sk">ona bola</bdi> |
| a name, none | <bdi lang="sk">Lucka čítala</bdi> |
| someone addressed is no subject | <bdi lang="sk">Lucka si bola</bdi> |
| refused: a first person without it | ✗ required |
| refused: a third person with one | ✗ attach byť |
| refused: another person's | ✗ twice Person (2sg, byť) |

| sentence | the swaps |
|---|---|
| ja som bola: the auxiliary is the new subject's; never a third person's | <bdi lang="sk">my sme boli</bdi><br><bdi lang="sk">ty si bola</bdi><br><bdi lang="sk">vy ste boli</bdi> |
| ona bola: only a third person, which has none | <bdi lang="sk">on bol</bdi><br><bdi lang="sk">ono bolo</bdi> |

## Heads found by the merge

A course's tokens may state no head: core `findHeads` finds them by the same merge. A word attaches onto another by a
relation of its part of speech's `on` only where the two, merged, are what the sentence writes and the head marks a value
the word decides: its person and number, never one its part of speech brings of itself (a noun's third person). So a
pronoun subject is found; a demonstrative, an adjective or a preposition is not (agreement proves no head), and a sentence
that needs one states it. A subject two verbs would take (*My ideme na vandrovku; poď, budeme traja*) is stated on its
token in the source (`n`, `head`, `rel`), to the first verb; so is a particle's word (*ani ja*). Of two nominatives
on either side of byť a name is described, the subject, else the first, and the other is said of it (*Marta je Poľka*;
language.yaml `predication`, ADR 0190); two joined (`joined`: neither is the subject alone) or compared stay unsettled. A word two verbs would take is the
subject of its own clause's (language.yaml `clause`: what ale or a subordinator ends), and the search tells the other
(`across`, #472). Each row is a course sentence's tokens.

| sentence | the words | found | unsettled |
|---|---|---|---|
| s.u01.15: the verb's ending marks its subject | <bdi lang="sk">ja sa volám Dominik</bdi> | 1 → 3 nsubj |  |
| s.cf04.1: a regular verb | <bdi lang="sk">ja čítam</bdi> | 1 → 2 nsubj |  |
| s.u02.11: a subject two verbs could take: unsettled | <bdi lang="sk">rozumiem ja nehovorím</bdi> | none | 2: 1 nsubj or 3 nsubj |
| s.u02.9: two nominatives beside byť: the name is described | <bdi lang="sk">Marta je Poľka</bdi> | 1 → 2 nsubj, 3 → 2 xcomp |  |
| name-after-byť: the name after the verb (Brat je Rudo): still the one described | <bdi lang="sk">brat je Rudo</bdi> | 1 → 2 xcomp, 3 → 2 nsubj |  |
| s.u18.3: one compared, after než: unsettled | <bdi lang="sk">Liam je než Samko</bdi> | none | 1: 2 nsubj; 4: 2 nsubj |
| s.cv04.73: ale between two clauses: each verb its own subject (#472) | <bdi lang="sk">mama pije víno ale otec pije mlieko</bdi> | 1 → 2 nsubj, 5 → 6 nsubj |  |
| s.cv08.64: lebo ends the first clause: Lucka is je's (#472) | <bdi lang="sk">Lucka je doma lebo prší</bdi> | 1 → 2 nsubj |  |

## Left out

What the prompt does not decide, the learner may choose (ADR 0085): the phrase says what a sentence may leave out (core
`phraseVariants`, language.yaml `drop`), and the one merge makes each variant. A Slovak subject pronoun is usually left
out, the verb's ending saying who (Mistrík p. 54): `drop`, in every person (an English "he" or "she" is what the
ending and the context say; the past's ending keeps the gender). Two exceptions, both general mechanisms:
- `notBefore: [{Reflex: 'Yes'}, {Mood: Cnd}, {Variant: Short}, {rel: aux}]`: never where the reflexive sa or si, the
  conditional's by, a short pronoun (mi, ti, ma, ťa, mu, ho, ju: `Variant: Short`, UD's, #484) or the past auxiliary
  som, si, sme, ste comes next. Clitics stand second; left first, they would open the clause (*Ja sa volám Dominik* takes
  *Volám sa Dominik*, written by its author, never *Sa volám Dominik*; *On by chcel ísť*, never *By chcel ísť*; *Ja ti
  dám*, never *Ti dám*). The past auxiliary has the copula's values, and the copula may open a clause (*Som doma*), so
  the entry names its relation instead: its token states `rel: aux` (UD's) on the -l form (*Ja som robil*, never *Som
  robil*; the subject left out, the author writes *Robil som*), #251.
- A word another word depends on is never left out (core, every language): *ani ja*, *i ja* (me neither, me too) keep
  their pronoun; *ani nechcem* means "I don't even want".
A noun subject is never left out. `nabu variants ../courses/sk --write` adds the variants to the accept sets.

| phrase | the variants |
|---|---|
| <bdi lang="sk">ja som</bdi>: ja: left out | <bdi lang="sk">som</bdi> |
| <bdi lang="sk">on robí</bdi>: on: left out | <bdi lang="sk">robí</bdi> |
| <bdi lang="sk">ona robila</bdi>: ona in the past: left out, the -la keeps her gender | <bdi lang="sk">robila</bdi> |
| <bdi lang="sk">ja sa volám</bdi>: ja before sa: stays | none |
| <bdi lang="sk">on by chcel</bdi>: on before by: stays | none |
| <bdi lang="sk">ja ti dám</bdi>: ja before a short pronoun: stays | none |
| <bdi lang="sk">ja som robil</bdi>: ja before the past auxiliary: stays | none |
| <bdi lang="sk">my sme robili</bdi>: my before the past auxiliary: stays | none |
| <bdi lang="sk">ja som doma</bdi>: ja before the copula: left out | <bdi lang="sk">som doma</bdi> |
| <bdi lang="sk">ani ja nechcem</bdi>: ani ja: stays | none |
| <bdi lang="sk">brat robí</bdi>: a noun: stays | none |
| <bdi lang="sk">vy ste brat</bdi>: a polite vy with a singular noun: left out, the noun kept (ADR 0187) | <bdi lang="sk">ste brat</bdi> |
| <bdi lang="sk">vy ste bratia</bdi>: a plain vy with a plural noun: left out | <bdi lang="sk">ste bratia</bdi> |
