# For review: irregulars to a minimum, and pronouns that merge their case (2026-12-06 to 2026-12-08)

The owner's asks of those days were to get every course's irregulars to a minimum and to have pronouns merge their
case. Each rule, class and allomorph they added is marked REVIEW in its file. This page gathers them in one place,
with what each course still lists and why. Read it beside `cd pipeline && uv run nabu forms ../courses/<id>`, which
prints the same counts. The current figures come from that command, run on 2026-12-08; the earlier ones come from
the commits that changed them.

What to check first:
1. **The engine rule for a word in its citation cell** (§ Engine). It is the one change outside the data.
2. **The new sentence in sk**, "Idem bez teba." No one has heard its clip.
3. ~~mr's generator is stale.~~ Fixed the same day: a run of the generator gives the committed course back (the
   library's README says what differs, layout only).

## How to answer (prepared 2026-12-08)

Answer in chat, an item a line: its number and **yes**, **no** (say what instead), or **later**. A yes clears that
item's REVIEW marks in the files named; a no is a change, done and noted here. Nothing needs the app but item 6.

1. **es: the case of mí, ti, conmigo, contigo** (lexicons/es/lexemes.yaml, yo and tú; docs/rules/es.md, "Personal
   pronouns merge their case"). UD Spanish's values: mí and ti are `Case=Acc` with `PrepCase=Pre` (the form after a
   preposition), conmigo and contigo `Case=Com`. Two case lexemes bring them, `prep` and `com`, merging only onto a
   pronoun that stores such a form (`on.stored`): yo and tú alone. Check: are these the values you want, rather
   than a case of your own (say `Case=Obl`)? Is a lexeme with no form of its own (`prep`, `com`) the right carrier?
2. **The gloss labels PREP and COM** (lexicons/gloss-labels.yaml, `from: ud`). Leipzig has COM (comitative) but no
   label for UD's prepositional case, so PrepCase=Pre is glossed PREP, after UD. `prep` brings both values, so its label is ACC.PREP
   and the Leipzig line under mí reads I.ACC.PREP (one piece, rule 4). Check: PREP, or another abbreviation (OBL,
   DISJ)? And should ACC show at all, or PREP alone?
3. **es: the clitic slots** (docs/rules/es.md, "Clitic slots"; ADR 0166). me, te, nos, se and lo bring
   `Person[obj]` (me, te and nos `Number[obj]` too), le brings `Person[dat]`, onto an infinitive, gerund or command
   they are joined to; before a finite verb they stay words apart. Check: every joined me, te, nos and se is now
   the object, but the course writes datives (Dime, Díganme, Pásame, tírame, serte) and reflexives (Cuídate,
   pórtate, Espérate, darse, mudarme, morirme). Should the role be the token's choice (`Person[dat]`,
   `Reflex=Yes` chosen where the verb gives it), or leave it until a card asks it?
4. **The engine rule for a word in its citation cell** (§ Engine below). Check: a word whose token brings nothing
   for a value it does not require takes its citation's value for blocking (mnc bi alone is nominative). Yes or no.
5. **The rules and classes by course** (§ By course). Each course's new classes and allomorphs, with the pages they
   cite. A yes per course is enough; name any form you doubt.
6. **sk "Idem bez teba."** (s.cf06.21b, the closed-first track's genitive). Its clip was made with `--no-check`;
   nobody has heard it, and the round-trip check holds back an sk clip until a listener passes it.
   - Open the audio check: [iwsfutcmd.github.io/nabu](https://iwsfutcmd.github.io/nabu/) (or `pnpm dev`), turn on
     debug mode (`?debug=1`, or Preferences), then go to `#/sk/sk-Latn.standard/audio`.
   - Find the line by its text (the search box), play it, and mark it right or wrong. Listen for *bez teba* said as
     two words, stress on *bez* and *te-*, nothing swallowed. Mark any others you hear while you are there.
   - Download the verdicts (the page's button: `nabu-audio-verdicts-sk.json`), then either send me the file or run
     `cd pipeline && uv run nabu audio verdicts ../courses/sk <file> --reviewer human:<id>` and `pnpm bundles`.
     A wrong one is rejected; the next `nabu audio generate ../courses/sk` makes it again with another take.
7. **lexicon.redundant** (new, a warning): the compiler now flags what an entry stores that the language already
   gives (a default's value, a value its tokens choose, its category's citation, a form spelled as its lemma). mnc's
   16 pronouns stored PRON's citation and no longer do; no other course had any. Check: should it be an error, and
   should it also flag a `spelled` that `spell` gives from the form (every converted language stores both; it would
   flag most entries)?

## Tokens a listed form still writes

| course | tokens (each orthography) | by a listed or pinned form | before this work |
| --- | ---: | ---: | ---: |
| apc | 12,125 | 38 | 38 (no change) |
| bar | 2,071 | 376 | 400 |
| chg | 3,979 | 0 | 13 |
| es | 13,051 | 728 | 877 |
| fa | 3,709 | 131 | 327 |
| grc | 1,282 | 374 | 435 |
| hbo | 3,594 | 57 | 269 |
| mnc | 5,248 | 312 | 344 (144 before bi and be) |
| mr | 4,092 | 1,013 | 1,064 |
| sk | 4,333 | 966 | 1,185 |
| uz | 4,834 | 2 | 2 (no change) |

Notes on the counts:
- sk went from 1,023 to 1,025 with "Idem bez teba." (below), then down to 969: once the pronouns merged their case,
  listed forms that only repeated the lemma could go (on, ona, ono nominative; čo, niečo, nič accusative). bar's sie
  accusative likewise (377 to 376).
- es rose from 702 to 728 when mí, ti, conmigo and contigo became yo's and tú's forms (the owner's choice: strong
  pronouns per person, clitics apart): 26 tokens, each once its own lexeme's citation, are written by a listed form
  now. Each is REVIEW (UD Spanish's Case=Acc with PrepCase=Pre, and Case=Com).
- mnc's count **rose** with bi and be, 144 to 312: their case forms (mini, minde …) are now the rules', but the one
  form left listed, the nominative bi, be, is far commoner than all of them. Fewer listed forms, more tokens written
  by one: the count follows which form is irregular, not how many.

## Engine (core)

- **A word in its citation cell takes the citation's values for blocking** (packages/core/src/lexicon/realise.ts).
  - When nothing in a token brings a value, and the word does not require that value, blocking reads the value from
    the word's citation cell. So mnc bi on its own is the nominative, and its listed form bi blocks min.
  - This holds only where every value the word has is its own or the citation's. An apc imperative (Mood=Imp) is not
    in its citation cell, so it never takes the perfective's listed stem.
  - Only mnc's realisations changed status. Every bundle stayed byte-identical.
- **token.chosen-value no longer exempts pronouns.** Demonstratives (PronType=Dem) and phrase lexemes still choose
  their values. A pronoun's own values (person, a gender or number of its own) are stored in its entry or listed in
  `chooses`.

## Pronouns merge their case (2026-12-08)

- **sk**
  - Case lexemes `nom` … `ins` merge onto PRON (Mistrík pp. 55-57); 233 tokens list them.
  - on, ona, ono choose their number.
  - The closed-first track gains s.cf06.21b, "Idem bez teba." It teaches the genitive (lexeme:gen at
    sk.cf06.without). Its clip was made with `--no-check`, and **no listener has heard it**.
- **grc**
  - `nom`, `gen`, `dat`, `acc`, `voc` merge onto a pronoun with no gender (`on.lacks: [Gender]`; CGCG 7.1).
  - ἐγώ, σύ, ἡμεῖς, ὑμεῖς have their number of themselves; 40 tokens no longer repeat it.
  - αὐτός keeps the nouns' case and number in one ending.
- **mr**
  - `dir` and `obl` merge onto PRON; 846 tokens list them.
  - The generator in the library writes them too (brought up to date the same day).
- **apc, hbo**
  - Neither has case on its pronouns, so nothing merges.
  - The personal pronouns' gender and number are now stored in the lexicon (apc enti, ento; hbo הִיא, אַתְּ, הֵם).
- **mnc: bi and be**
  - They are min- and men- (class unstable-n, as si, i, ce and suwe), so mini, minde, mimbe and minci are the
    rules' forms.
  - The nominative bi, be is the one listed form (Gorelova p. 216).

## By course: what is now by rule

### chg (13 → 0)
- män and sän take their oblique stems as allomorphs chosen by what follows (S 10.13, pp. 85-86):
  - meṉ- before n: meni, meniŋ;
  - maṉ- before Ğ: maŋa;
  - the base män, sän elsewhere: mändä, mändin.
- The n of each oblique stem is the fleeting n (rule:chg-fleeting-n), as in ul's aṉ-. Their listed accusative,
  genitive and dative stems are gone. No chg token is now written by a listed form.
- *Check:* the stems are as Schluessel gives them. Is a scribe's dative with ä (mäŋä) worth a free allomorph?

### uz (2, no change)
- u/un and bu/bun were already stem allomorphs.
- The two tokens left are singil's stem singli- (singlisi), which is a genuine irregularity and stays listed.

### apc (38, no change)
Each of the four that are left was looked at, and none can be given by rule without a class that would cover one
word:
- **stanna**: Form X with an assimilated hamza. No Form X templates exist, and a class would be for this verb
  alone.
- **3mol**: a free Beirut imperative (Kline p. 9).
- **b3at**: the past stem's cluster (Kline p. 75).
- **allah ybarek fiki**: the feminine stays a fixed phrase (the owner's ruling of 2026-12-04).

### hbo (269 → 57)
All REVIEW, from JM unless stated:
- The article is written by בְּ, לְ, כְּ as `ha` (empty surface; 85 tokens).
- אָב, אָח take class construct-i.
- מָה, מֶה, מַה are allomorphs chosen by the next word (`nextWord`).
- לָ before an infinitive's stressed syllable; pausal לָךְ.
- halakh is I-yod (§ 75g), and the lengthened imperative is a lexeme.
- הִנְנִי / הִנֵּנִי by context.
- The energic nun is a lexeme, ENRG (§ 61f, 102k, 103d), with the geminate qal imperfect (§ 82).
- The gentilic plural -îm, with -iyyîm free (§ 88Mg).
- The paragogic nun is a lexeme, PAR (§ 44e-f).

### mnc (344 → 144 → 312)
- The command's -su is -so after a stem in o (oso).
- bi and be are as above.
- Of the 312 left, 294 are the nominatives bi and be (the one place they are irregular). The other 18 are the
  irregular verbs' principal parts: ombi (ojorakū), jimbi (jio, jidere, jiderakūn), bimbi (bisire) and jembi
  (jeterakū).

### es (877 → 702)
Classes, each REVIEW against the NGLE's paradigms:
- **fut-dr**: tendré, vendré, pondré, saldré, valdré.
- **fut-syncope**: podré, querré, sabré, habré.
- **oy**: estoy.
- **end-stress**: estás, está, están, esté.

What is left is the floor: ser, ir, haber's present, the strong pasts, four participles, sé, veo, hay's tenses, and
haré and diré.

### sk (1,185 → 966)
The declensions are by class (Mistrík pp. 58-63):
- kto, nikto and čo, niečo, nič (p. 60-61), after the case merge (969 → 966);
- ten (p. 59);
- the soft pronominal declension, môj, tvoj, náš, váš (p. 58), with naším kept long (p. 60);
- the hard pronominal declension, jeden, všetok, sám (p. 62);
- dva and oba, and tri and štyri (p. 63). štyria and štyrmi stay listed.

### grc (435 → 374)
Third-declension stems by class (CGCG 4.33-4.67): long-nominative, delta-stem (a barytone in -ις takes -ιν),
kappa-stem, neuters in -μα and -ος, and the three grades of the -τηρ nouns. Also:
- the Attic future's ε (15.32-15.33);
- the liquid aorist's ει (13.24).

### mr (1,064 → 1,013)
- The past's classes as allomorphs of `pst` (Dhongade & Wali p. 81): past-it, past-t, past-a and past-i.
- helping-i (लिहिणे, लिहितो).
- u becomes v before ā (pp. 27-28), and s becomes ś before -ई (p. 22).
- *Check:* that words from English keep their u (गाऊन).

### bar (400 → 376)
All from Moser (2015):
- ablaut-iii: trunkn, gfundn, gsungen, gholfn.
- ian: gian, tian before -n.
- The third person's fusion: gip, kimp.
- -e on koan and the possessives in the plural (koane).

### fa (327 → 131)
- -estan and -ostan give their present stems by rule.
- asht (dār), is (nevis), ah (khāh), dan (khor) and adan (ist) are classes (Yousef 2018, § 11.13).
- What stays listed has no rule: kon, rav, ā, gu, deh, gir, bin, shav, zan, paz, nist, hast.
