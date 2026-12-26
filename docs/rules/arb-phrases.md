# arb noun phrases: agreement across words (generated)

Written by packages/core/scripts/arb-phrases.ts from packages/katantra/languages/arb and profiles/arb-Arab.standard.yaml: never by hand. A test run of
merging across words: each phrase is its words joined by their relations (a token's `head` and `rel`), the head given its own
lexemes, every dependent only its base. One merge: a word merges onto its head's phrase as a lexeme merges onto its word, by its
part of speech's `on` in language.yaml's `phrase`, read with the word merge's own host check off the head's phrase. On that
host it shares the phrase's values (`agrees`: an adjective takes its noun's gender, number, case and definiteness) and has
others (`as`: an owner is genitive), and the lexemes that bring them are found as for any word (`mergeFor`). What an owner,
word or pronoun suffix, `brings` onto its construct's phrase (its definiteness), and what a name `realises` onto the phrase
it heads (definite), stand outside the head word's own values. Vocalized. Every form is REVIEW.

To try a phrase, open the phrase explorer (debug mode: Home lists it under the lexicons no course uses), or write the
phrase in this page's shorthand into its address: `#/lexicon/arb/phrases/w=al,*kitab,sing,nom jadid>1:amod` (words apart
by spaces, each its lexemes apart by commas, the base marked * where there are several, then `>head:rel`).

The last column names the adjective's lexemes in the nominative, its base in bold, and the values its host gave it where it gave
any (`as Gender=Fem Number=Sing`: the adjective's first host, a plural that names no person, deflected agreement). Whether a
noun names a person is its entry's `Animacy: Hum`; every other noun is `Nhum` by language.yaml's default.

## A noun and its adjective

### kitab + jadid: book, new

| | | nominative | accusative | genitive | the adjective |
|---|---|---|---|---|---|
| one | indefinite | كِتَابٌ جَدِيدٌ | كِتَابًا جَدِيدًا | كِتَابٍ جَدِيدٍ | **jadid** + masc + sing + nom + indef |
| one | definite | اَلْكِتَابُ اَلْجَدِيدُ | اَلْكِتَابَ اَلْجَدِيدَ | اَلْكِتَابِ اَلْجَدِيدِ | al + **jadid** + masc + sing + nom |
| two | indefinite | كِتَابَانِ جَدِيدَانِ | كِتَابَيْنِ جَدِيدَيْنِ | كِتَابَيْنِ جَدِيدَيْنِ | **jadid** + masc + dual + nom + indef |
| two | definite | اَلْكِتَابَانِ اَلْجَدِيدَانِ | اَلْكِتَابَيْنِ اَلْجَدِيدَيْنِ | اَلْكِتَابَيْنِ اَلْجَدِيدَيْنِ | al + **jadid** + masc + dual + nom |
| several | indefinite | كُتُبٌ جَدِيدَةٌ | كُتُبًا جَدِيدَةً | كُتُبٍ جَدِيدَةٍ | **jadid** + fem + sing + nom + indef (as Gender=Fem Number=Sing) |
| several | definite | اَلْكُتُبُ اَلْجَدِيدَةُ | اَلْكُتُبَ اَلْجَدِيدَةَ | اَلْكُتُبِ اَلْجَدِيدَةِ | al + **jadid** + fem + sing + nom (as Gender=Fem Number=Sing) |

### sayyara + ahmar: car, red

| | | nominative | accusative | genitive | the adjective |
|---|---|---|---|---|---|
| one | indefinite | سَيَّارَةٌ حَمْرَاءُ | سَيَّارَةً حَمْرَاءَ | سَيَّارَةٍ حَمْرَاءَ | **ahmar** + fem + sing + nom + indef |
| one | definite | اَلسَّيَّارَةُ اَلْحَمْرَاءُ | اَلسَّيَّارَةَ اَلْحَمْرَاءَ | اَلسَّيَّارَةِ اَلْحَمْرَاءِ | al + **ahmar** + fem + sing + nom |
| two | indefinite | سَيَّارَتَانِ حَمْرَاوَانِ | سَيَّارَتَيْنِ حَمْرَاوَيْنِ | سَيَّارَتَيْنِ حَمْرَاوَيْنِ | **ahmar** + fem + dual + nom + indef |
| two | definite | اَلسَّيَّارَتَانِ اَلْحَمْرَاوَانِ | اَلسَّيَّارَتَيْنِ اَلْحَمْرَاوَيْنِ | اَلسَّيَّارَتَيْنِ اَلْحَمْرَاوَيْنِ | al + **ahmar** + fem + dual + nom |
| several | indefinite | سَيَّارَاتٌ حَمْرَاءُ | سَيَّارَاتٍ حَمْرَاءَ | سَيَّارَاتٍ حَمْرَاءَ | **ahmar** + fem + sing + nom + indef (as Gender=Fem Number=Sing) |
| several | definite | اَلسَّيَّارَاتُ اَلْحَمْرَاءُ | اَلسَّيَّارَاتِ اَلْحَمْرَاءَ | اَلسَّيَّارَاتِ اَلْحَمْرَاءِ | al + **ahmar** + fem + sing + nom (as Gender=Fem Number=Sing) |

### madrasa + kabir: school, big

| | | nominative | accusative | genitive | the adjective |
|---|---|---|---|---|---|
| one | indefinite | مَدْرَسَةٌ كَبِيرَةٌ | مَدْرَسَةً كَبِيرَةً | مَدْرَسَةٍ كَبِيرَةٍ | **kabir** + fem + sing + nom + indef |
| one | definite | اَلْمَدْرَسَةُ اَلْكَبِيرَةُ | اَلْمَدْرَسَةَ اَلْكَبِيرَةَ | اَلْمَدْرَسَةِ اَلْكَبِيرَةِ | al + **kabir** + fem + sing + nom |
| two | indefinite | مَدْرَسَتَانِ كَبِيرَتَانِ | مَدْرَسَتَيْنِ كَبِيرَتَيْنِ | مَدْرَسَتَيْنِ كَبِيرَتَيْنِ | **kabir** + fem + dual + nom + indef |
| two | definite | اَلْمَدْرَسَتَانِ اَلْكَبِيرَتَانِ | اَلْمَدْرَسَتَيْنِ اَلْكَبِيرَتَيْنِ | اَلْمَدْرَسَتَيْنِ اَلْكَبِيرَتَيْنِ | al + **kabir** + fem + dual + nom |
| several | indefinite | مَدَارِسُ كَبِيرَةٌ | مَدَارِسَ كَبِيرَةً | مَدَارِسَ كَبِيرَةٍ | **kabir** + fem + sing + nom + indef (as Gender=Fem Number=Sing) |
| several | definite | اَلْمَدَارِسُ اَلْكَبِيرَةُ | اَلْمَدَارِسَ اَلْكَبِيرَةَ | اَلْمَدَارِسِ اَلْكَبِيرَةِ | al + **kabir** + fem + sing + nom (as Gender=Fem Number=Sing) |

### shams + saghir: sun, small

| | | nominative | accusative | genitive | the adjective |
|---|---|---|---|---|---|
| one | indefinite | شَمْسٌ صَغِيرَةٌ | شَمْسًا صَغِيرَةً | شَمْسٍ صَغِيرَةٍ | **saghir** + fem + sing + nom + indef |
| one | definite | اَلشَّمْسُ اَلصَّغِيرَةُ | اَلشَّمْسَ اَلصَّغِيرَةَ | اَلشَّمْسِ اَلصَّغِيرَةِ | al + **saghir** + fem + sing + nom |
| two | indefinite | شَمْسَانِ صَغِيرَتَانِ | شَمْسَيْنِ صَغِيرَتَيْنِ | شَمْسَيْنِ صَغِيرَتَيْنِ | **saghir** + fem + dual + nom + indef |
| two | definite | اَلشَّمْسَانِ اَلصَّغِيرَتَانِ | اَلشَّمْسَيْنِ اَلصَّغِيرَتَيْنِ | اَلشَّمْسَيْنِ اَلصَّغِيرَتَيْنِ | al + **saghir** + fem + dual + nom |
| several | indefinite | شُمُوسٌ صَغِيرَةٌ | شُمُوسًا صَغِيرَةً | شُمُوسٍ صَغِيرَةٍ | **saghir** + fem + sing + nom + indef (as Gender=Fem Number=Sing) |
| several | definite | اَلشُّمُوسُ اَلصَّغِيرَةُ | اَلشُّمُوسَ اَلصَّغِيرَةَ | اَلشُّمُوسِ اَلصَّغِيرَةِ | al + **saghir** + fem + sing + nom (as Gender=Fem Number=Sing) |

### rajul + kabir: man, big

| | | nominative | accusative | genitive | the adjective |
|---|---|---|---|---|---|
| one | indefinite | رَجُلٌ كَبِيرٌ | رَجُلًا كَبِيرًا | رَجُلٍ كَبِيرٍ | **kabir** + masc + sing + nom + indef |
| one | definite | اَلرَّجُلُ اَلْكَبِيرُ | اَلرَّجُلَ اَلْكَبِيرَ | اَلرَّجُلِ اَلْكَبِيرِ | al + **kabir** + masc + sing + nom |
| two | indefinite | رَجُلَانِ كَبِيرَانِ | رَجُلَيْنِ كَبِيرَيْنِ | رَجُلَيْنِ كَبِيرَيْنِ | **kabir** + masc + dual + nom + indef |
| two | definite | اَلرَّجُلَانِ اَلْكَبِيرَانِ | اَلرَّجُلَيْنِ اَلْكَبِيرَيْنِ | اَلرَّجُلَيْنِ اَلْكَبِيرَيْنِ | al + **kabir** + masc + dual + nom |
| several | indefinite | رِجَالٌ كِبَارٌ | رِجَالًا كِبَارًا | رِجَالٍ كِبَارٍ | **kabir** + masc + pl + nom + indef |
| several | definite | اَلرِّجَالُ اَلْكِبَارُ | اَلرِّجَالَ اَلْكِبَارَ | اَلرِّجَالِ اَلْكِبَارِ | al + **kabir** + masc + pl + nom |

### bint + jamil: girl, daughter, beautiful

| | | nominative | accusative | genitive | the adjective |
|---|---|---|---|---|---|
| one | indefinite | بِنْتٌ جَمِيلَةٌ | بِنْتًا جَمِيلَةً | بِنْتٍ جَمِيلَةٍ | **jamil** + fem + sing + nom + indef |
| one | definite | اَلْبِنْتُ اَلْجَمِيلَةُ | اَلْبِنْتَ اَلْجَمِيلَةَ | اَلْبِنْتِ اَلْجَمِيلَةِ | al + **jamil** + fem + sing + nom |
| two | indefinite | بِنْتَانِ جَمِيلَتَانِ | بِنْتَيْنِ جَمِيلَتَيْنِ | بِنْتَيْنِ جَمِيلَتَيْنِ | **jamil** + fem + dual + nom + indef |
| two | definite | اَلْبِنْتَانِ اَلْجَمِيلَتَانِ | اَلْبِنْتَيْنِ اَلْجَمِيلَتَيْنِ | اَلْبِنْتَيْنِ اَلْجَمِيلَتَيْنِ | al + **jamil** + fem + dual + nom |
| several | indefinite | بَنَاتٌ جَمِيلَاتٌ | بَنَاتٍ جَمِيلَاتٍ | بَنَاتٍ جَمِيلَاتٍ | **jamil** + fem + fpl-sound + nom + indef |
| several | definite | اَلْبَنَاتُ اَلْجَمِيلَاتُ | اَلْبَنَاتِ اَلْجَمِيلَاتِ | اَلْبَنَاتِ اَلْجَمِيلَاتِ | al + **jamil** + fem + fpl-sound + nom |

### talib (masc) + jadid: student, new

| | | nominative | accusative | genitive | the adjective |
|---|---|---|---|---|---|
| one | indefinite | طَالِبٌ جَدِيدٌ | طَالِبًا جَدِيدًا | طَالِبٍ جَدِيدٍ | **jadid** + masc + sing + nom + indef |
| one | definite | اَلطَّالِبُ اَلْجَدِيدُ | اَلطَّالِبَ اَلْجَدِيدَ | اَلطَّالِبِ اَلْجَدِيدِ | al + **jadid** + masc + sing + nom |
| two | indefinite | طَالِبَانِ جَدِيدَانِ | طَالِبَيْنِ جَدِيدَيْنِ | طَالِبَيْنِ جَدِيدَيْنِ | **jadid** + masc + dual + nom + indef |
| two | definite | اَلطَّالِبَانِ اَلْجَدِيدَانِ | اَلطَّالِبَيْنِ اَلْجَدِيدَيْنِ | اَلطَّالِبَيْنِ اَلْجَدِيدَيْنِ | al + **jadid** + masc + dual + nom |
| several | indefinite | طُلَّابٌ جُدُدٌ | طُلَّابًا جُدُدًا | طُلَّابٍ جُدُدٍ | **jadid** + masc + pl + nom + indef |
| several | definite | اَلطُّلَّابُ اَلْجُدُدُ | اَلطُّلَّابَ اَلْجُدُدَ | اَلطُّلَّابِ اَلْجُدُدِ | al + **jadid** + masc + pl + nom |

### muallim (fem) + mashghul: teacher, busy

| | | nominative | accusative | genitive | the adjective |
|---|---|---|---|---|---|
| one | indefinite | مُعَلِّمَةٌ مَشْغُولَةٌ | مُعَلِّمَةً مَشْغُولَةً | مُعَلِّمَةٍ مَشْغُولَةٍ | **mashghul** + fem + sing + nom + indef |
| one | definite | اَلْمُعَلِّمَةُ اَلْمَشْغُولَةُ | اَلْمُعَلِّمَةَ اَلْمَشْغُولَةَ | اَلْمُعَلِّمَةِ اَلْمَشْغُولَةِ | al + **mashghul** + fem + sing + nom |
| two | indefinite | مُعَلِّمَتَانِ مَشْغُولَتَانِ | مُعَلِّمَتَيْنِ مَشْغُولَتَيْنِ | مُعَلِّمَتَيْنِ مَشْغُولَتَيْنِ | **mashghul** + fem + dual + nom + indef |
| two | definite | اَلْمُعَلِّمَتَانِ اَلْمَشْغُولَتَانِ | اَلْمُعَلِّمَتَيْنِ اَلْمَشْغُولَتَيْنِ | اَلْمُعَلِّمَتَيْنِ اَلْمَشْغُولَتَيْنِ | al + **mashghul** + fem + dual + nom |
| several | indefinite | مُعَلِّمَاتٌ مَشْغُولَاتٌ | مُعَلِّمَاتٍ مَشْغُولَاتٍ | مُعَلِّمَاتٍ مَشْغُولَاتٍ | **mashghul** + fem + fpl-sound + nom + indef |
| several | definite | اَلْمُعَلِّمَاتُ اَلْمَشْغُولَاتُ | اَلْمُعَلِّمَاتِ اَلْمَشْغُولَاتِ | اَلْمُعَلِّمَاتِ اَلْمَشْغُولَاتِ | al + **mashghul** + fem + fpl-sound + nom |

## A construct, its owner and an adjective

The noun stands in the construct state (`cons`, or a pronoun suffix that brings it); its owner depends on it as `nmod:poss`
and is genitive, and brings its definiteness onto the noun's phrase; the adjective depends on the noun as `amod` and shares
that definiteness. A pronoun suffix brings its own (definite) as an owner word does.

### kitab + owner + jadid

| | owner | nominative | accusative | genitive | the adjective |
|---|---|---|---|---|---|
| one | the boy's | كِتَابُ اَلْوَلَدِ اَلْجَدِيدُ | كِتَابَ اَلْوَلَدِ اَلْجَدِيدَ | كِتَابِ اَلْوَلَدِ اَلْجَدِيدِ | al + **jadid** + masc + sing + nom |
| one | a boy's | كِتَابُ وَلَدٍ جَدِيدٌ | كِتَابَ وَلَدٍ جَدِيدًا | كِتَابِ وَلَدٍ جَدِيدٍ | **jadid** + masc + sing + nom + indef |
| one | the boys' | كِتَابُ اَلْأَوْلَادِ اَلْجَدِيدُ | كِتَابَ اَلْأَوْلَادِ اَلْجَدِيدَ | كِتَابِ اَلْأَوْلَادِ اَلْجَدِيدِ | al + **jadid** + masc + sing + nom |
| one | Muhammad's | كِتَابُ مُحَمَّدٍ اَلْجَدِيدُ | كِتَابَ مُحَمَّدٍ اَلْجَدِيدَ | كِتَابِ مُحَمَّدٍ اَلْجَدِيدِ | al + **jadid** + masc + sing + nom |
| one | Fatima's | كِتَابُ فَاطِمَةَ اَلْجَدِيدُ | كِتَابَ فَاطِمَةَ اَلْجَدِيدَ | كِتَابِ فَاطِمَةَ اَلْجَدِيدِ | al + **jadid** + masc + sing + nom |
| one | his | كِتَابُهُ اَلْجَدِيدُ | كِتَابَهُ اَلْجَدِيدَ | كِتَابِهِ اَلْجَدِيدِ | al + **jadid** + masc + sing + nom |
| two | the boy's | كِتَابَا اَلْوَلَدِ اَلْجَدِيدَانِ | كِتَابَيْ اَلْوَلَدِ اَلْجَدِيدَيْنِ | كِتَابَيْ اَلْوَلَدِ اَلْجَدِيدَيْنِ | al + **jadid** + masc + dual + nom |
| two | a boy's | كِتَابَا وَلَدٍ جَدِيدَانِ | كِتَابَيْ وَلَدٍ جَدِيدَيْنِ | كِتَابَيْ وَلَدٍ جَدِيدَيْنِ | **jadid** + masc + dual + nom + indef |
| two | the boys' | كِتَابَا اَلْأَوْلَادِ اَلْجَدِيدَانِ | كِتَابَيْ اَلْأَوْلَادِ اَلْجَدِيدَيْنِ | كِتَابَيْ اَلْأَوْلَادِ اَلْجَدِيدَيْنِ | al + **jadid** + masc + dual + nom |
| two | Muhammad's | كِتَابَا مُحَمَّدٍ اَلْجَدِيدَانِ | كِتَابَيْ مُحَمَّدٍ اَلْجَدِيدَيْنِ | كِتَابَيْ مُحَمَّدٍ اَلْجَدِيدَيْنِ | al + **jadid** + masc + dual + nom |
| two | Fatima's | كِتَابَا فَاطِمَةَ اَلْجَدِيدَانِ | كِتَابَيْ فَاطِمَةَ اَلْجَدِيدَيْنِ | كِتَابَيْ فَاطِمَةَ اَلْجَدِيدَيْنِ | al + **jadid** + masc + dual + nom |
| two | his | كِتَابَاهُ اَلْجَدِيدَانِ | كِتَابَيْهِ اَلْجَدِيدَيْنِ | كِتَابَيْهِ اَلْجَدِيدَيْنِ | al + **jadid** + masc + dual + nom |
| several | the boy's | كُتُبُ اَلْوَلَدِ اَلْجَدِيدَةُ | كُتُبَ اَلْوَلَدِ اَلْجَدِيدَةَ | كُتُبِ اَلْوَلَدِ اَلْجَدِيدَةِ | al + **jadid** + fem + sing + nom (as Gender=Fem Number=Sing) |
| several | a boy's | كُتُبُ وَلَدٍ جَدِيدَةٌ | كُتُبَ وَلَدٍ جَدِيدَةً | كُتُبِ وَلَدٍ جَدِيدَةٍ | **jadid** + fem + sing + nom + indef (as Gender=Fem Number=Sing) |
| several | the boys' | كُتُبُ اَلْأَوْلَادِ اَلْجَدِيدَةُ | كُتُبَ اَلْأَوْلَادِ اَلْجَدِيدَةَ | كُتُبِ اَلْأَوْلَادِ اَلْجَدِيدَةِ | al + **jadid** + fem + sing + nom (as Gender=Fem Number=Sing) |
| several | Muhammad's | كُتُبُ مُحَمَّدٍ اَلْجَدِيدَةُ | كُتُبَ مُحَمَّدٍ اَلْجَدِيدَةَ | كُتُبِ مُحَمَّدٍ اَلْجَدِيدَةِ | al + **jadid** + fem + sing + nom (as Gender=Fem Number=Sing) |
| several | Fatima's | كُتُبُ فَاطِمَةَ اَلْجَدِيدَةُ | كُتُبَ فَاطِمَةَ اَلْجَدِيدَةَ | كُتُبِ فَاطِمَةَ اَلْجَدِيدَةِ | al + **jadid** + fem + sing + nom (as Gender=Fem Number=Sing) |
| several | his | كُتُبُهُ اَلْجَدِيدَةُ | كُتُبَهُ اَلْجَدِيدَةَ | كُتُبِهِ اَلْجَدِيدَةِ | al + **jadid** + fem + sing + nom (as Gender=Fem Number=Sing) |

### sayyara + owner + ahmar

| | owner | nominative | accusative | genitive | the adjective |
|---|---|---|---|---|---|
| one | the boy's | سَيَّارَةُ اَلْوَلَدِ اَلْحَمْرَاءُ | سَيَّارَةَ اَلْوَلَدِ اَلْحَمْرَاءَ | سَيَّارَةِ اَلْوَلَدِ اَلْحَمْرَاءِ | al + **ahmar** + fem + sing + nom |
| one | a boy's | سَيَّارَةُ وَلَدٍ حَمْرَاءُ | سَيَّارَةَ وَلَدٍ حَمْرَاءَ | سَيَّارَةِ وَلَدٍ حَمْرَاءَ | **ahmar** + fem + sing + nom + indef |
| one | the boys' | سَيَّارَةُ اَلْأَوْلَادِ اَلْحَمْرَاءُ | سَيَّارَةَ اَلْأَوْلَادِ اَلْحَمْرَاءَ | سَيَّارَةِ اَلْأَوْلَادِ اَلْحَمْرَاءِ | al + **ahmar** + fem + sing + nom |
| one | Muhammad's | سَيَّارَةُ مُحَمَّدٍ اَلْحَمْرَاءُ | سَيَّارَةَ مُحَمَّدٍ اَلْحَمْرَاءَ | سَيَّارَةِ مُحَمَّدٍ اَلْحَمْرَاءِ | al + **ahmar** + fem + sing + nom |
| one | Fatima's | سَيَّارَةُ فَاطِمَةَ اَلْحَمْرَاءُ | سَيَّارَةَ فَاطِمَةَ اَلْحَمْرَاءَ | سَيَّارَةِ فَاطِمَةَ اَلْحَمْرَاءِ | al + **ahmar** + fem + sing + nom |
| one | his | سَيَّارَتُهُ اَلْحَمْرَاءُ | سَيَّارَتَهُ اَلْحَمْرَاءَ | سَيَّارَتِهِ اَلْحَمْرَاءِ | al + **ahmar** + fem + sing + nom |
| two | the boy's | سَيَّارَتَا اَلْوَلَدِ اَلْحَمْرَاوَانِ | سَيَّارَتَيْ اَلْوَلَدِ اَلْحَمْرَاوَيْنِ | سَيَّارَتَيْ اَلْوَلَدِ اَلْحَمْرَاوَيْنِ | al + **ahmar** + fem + dual + nom |
| two | a boy's | سَيَّارَتَا وَلَدٍ حَمْرَاوَانِ | سَيَّارَتَيْ وَلَدٍ حَمْرَاوَيْنِ | سَيَّارَتَيْ وَلَدٍ حَمْرَاوَيْنِ | **ahmar** + fem + dual + nom + indef |
| two | the boys' | سَيَّارَتَا اَلْأَوْلَادِ اَلْحَمْرَاوَانِ | سَيَّارَتَيْ اَلْأَوْلَادِ اَلْحَمْرَاوَيْنِ | سَيَّارَتَيْ اَلْأَوْلَادِ اَلْحَمْرَاوَيْنِ | al + **ahmar** + fem + dual + nom |
| two | Muhammad's | سَيَّارَتَا مُحَمَّدٍ اَلْحَمْرَاوَانِ | سَيَّارَتَيْ مُحَمَّدٍ اَلْحَمْرَاوَيْنِ | سَيَّارَتَيْ مُحَمَّدٍ اَلْحَمْرَاوَيْنِ | al + **ahmar** + fem + dual + nom |
| two | Fatima's | سَيَّارَتَا فَاطِمَةَ اَلْحَمْرَاوَانِ | سَيَّارَتَيْ فَاطِمَةَ اَلْحَمْرَاوَيْنِ | سَيَّارَتَيْ فَاطِمَةَ اَلْحَمْرَاوَيْنِ | al + **ahmar** + fem + dual + nom |
| two | his | سَيَّارَتَاهُ اَلْحَمْرَاوَانِ | سَيَّارَتَيْهِ اَلْحَمْرَاوَيْنِ | سَيَّارَتَيْهِ اَلْحَمْرَاوَيْنِ | al + **ahmar** + fem + dual + nom |
| several | the boy's | سَيَّارَاتُ اَلْوَلَدِ اَلْحَمْرَاءُ | سَيَّارَاتِ اَلْوَلَدِ اَلْحَمْرَاءَ | سَيَّارَاتِ اَلْوَلَدِ اَلْحَمْرَاءِ | al + **ahmar** + fem + sing + nom (as Gender=Fem Number=Sing) |
| several | a boy's | سَيَّارَاتُ وَلَدٍ حَمْرَاءُ | سَيَّارَاتِ وَلَدٍ حَمْرَاءَ | سَيَّارَاتِ وَلَدٍ حَمْرَاءَ | **ahmar** + fem + sing + nom + indef (as Gender=Fem Number=Sing) |
| several | the boys' | سَيَّارَاتُ اَلْأَوْلَادِ اَلْحَمْرَاءُ | سَيَّارَاتِ اَلْأَوْلَادِ اَلْحَمْرَاءَ | سَيَّارَاتِ اَلْأَوْلَادِ اَلْحَمْرَاءِ | al + **ahmar** + fem + sing + nom (as Gender=Fem Number=Sing) |
| several | Muhammad's | سَيَّارَاتُ مُحَمَّدٍ اَلْحَمْرَاءُ | سَيَّارَاتِ مُحَمَّدٍ اَلْحَمْرَاءَ | سَيَّارَاتِ مُحَمَّدٍ اَلْحَمْرَاءِ | al + **ahmar** + fem + sing + nom (as Gender=Fem Number=Sing) |
| several | Fatima's | سَيَّارَاتُ فَاطِمَةَ اَلْحَمْرَاءُ | سَيَّارَاتِ فَاطِمَةَ اَلْحَمْرَاءَ | سَيَّارَاتِ فَاطِمَةَ اَلْحَمْرَاءِ | al + **ahmar** + fem + sing + nom (as Gender=Fem Number=Sing) |
| several | his | سَيَّارَاتُهُ اَلْحَمْرَاءُ | سَيَّارَاتِهِ اَلْحَمْرَاءَ | سَيَّارَاتِهِ اَلْحَمْرَاءِ | al + **ahmar** + fem + sing + nom (as Gender=Fem Number=Sing) |

### bint + owner + jamil

| | owner | nominative | accusative | genitive | the adjective |
|---|---|---|---|---|---|
| one | the boy's | بِنْتُ اَلْوَلَدِ اَلْجَمِيلَةُ | بِنْتَ اَلْوَلَدِ اَلْجَمِيلَةَ | بِنْتِ اَلْوَلَدِ اَلْجَمِيلَةِ | al + **jamil** + fem + sing + nom |
| one | a boy's | بِنْتُ وَلَدٍ جَمِيلَةٌ | بِنْتَ وَلَدٍ جَمِيلَةً | بِنْتِ وَلَدٍ جَمِيلَةٍ | **jamil** + fem + sing + nom + indef |
| one | the boys' | بِنْتُ اَلْأَوْلَادِ اَلْجَمِيلَةُ | بِنْتَ اَلْأَوْلَادِ اَلْجَمِيلَةَ | بِنْتِ اَلْأَوْلَادِ اَلْجَمِيلَةِ | al + **jamil** + fem + sing + nom |
| one | Muhammad's | بِنْتُ مُحَمَّدٍ اَلْجَمِيلَةُ | بِنْتَ مُحَمَّدٍ اَلْجَمِيلَةَ | بِنْتِ مُحَمَّدٍ اَلْجَمِيلَةِ | al + **jamil** + fem + sing + nom |
| one | Fatima's | بِنْتُ فَاطِمَةَ اَلْجَمِيلَةُ | بِنْتَ فَاطِمَةَ اَلْجَمِيلَةَ | بِنْتِ فَاطِمَةَ اَلْجَمِيلَةِ | al + **jamil** + fem + sing + nom |
| one | his | بِنْتُهُ اَلْجَمِيلَةُ | بِنْتَهُ اَلْجَمِيلَةَ | بِنْتِهِ اَلْجَمِيلَةِ | al + **jamil** + fem + sing + nom |
| two | the boy's | بِنْتَا اَلْوَلَدِ اَلْجَمِيلَتَانِ | بِنْتَيْ اَلْوَلَدِ اَلْجَمِيلَتَيْنِ | بِنْتَيْ اَلْوَلَدِ اَلْجَمِيلَتَيْنِ | al + **jamil** + fem + dual + nom |
| two | a boy's | بِنْتَا وَلَدٍ جَمِيلَتَانِ | بِنْتَيْ وَلَدٍ جَمِيلَتَيْنِ | بِنْتَيْ وَلَدٍ جَمِيلَتَيْنِ | **jamil** + fem + dual + nom + indef |
| two | the boys' | بِنْتَا اَلْأَوْلَادِ اَلْجَمِيلَتَانِ | بِنْتَيْ اَلْأَوْلَادِ اَلْجَمِيلَتَيْنِ | بِنْتَيْ اَلْأَوْلَادِ اَلْجَمِيلَتَيْنِ | al + **jamil** + fem + dual + nom |
| two | Muhammad's | بِنْتَا مُحَمَّدٍ اَلْجَمِيلَتَانِ | بِنْتَيْ مُحَمَّدٍ اَلْجَمِيلَتَيْنِ | بِنْتَيْ مُحَمَّدٍ اَلْجَمِيلَتَيْنِ | al + **jamil** + fem + dual + nom |
| two | Fatima's | بِنْتَا فَاطِمَةَ اَلْجَمِيلَتَانِ | بِنْتَيْ فَاطِمَةَ اَلْجَمِيلَتَيْنِ | بِنْتَيْ فَاطِمَةَ اَلْجَمِيلَتَيْنِ | al + **jamil** + fem + dual + nom |
| two | his | بِنْتَاهُ اَلْجَمِيلَتَانِ | بِنْتَيْهِ اَلْجَمِيلَتَيْنِ | بِنْتَيْهِ اَلْجَمِيلَتَيْنِ | al + **jamil** + fem + dual + nom |
| several | the boy's | بَنَاتُ اَلْوَلَدِ اَلْجَمِيلَاتُ | بَنَاتِ اَلْوَلَدِ اَلْجَمِيلَاتِ | بَنَاتِ اَلْوَلَدِ اَلْجَمِيلَاتِ | al + **jamil** + fem + fpl-sound + nom |
| several | a boy's | بَنَاتُ وَلَدٍ جَمِيلَاتٌ | بَنَاتِ وَلَدٍ جَمِيلَاتٍ | بَنَاتِ وَلَدٍ جَمِيلَاتٍ | **jamil** + fem + fpl-sound + nom + indef |
| several | the boys' | بَنَاتُ اَلْأَوْلَادِ اَلْجَمِيلَاتُ | بَنَاتِ اَلْأَوْلَادِ اَلْجَمِيلَاتِ | بَنَاتِ اَلْأَوْلَادِ اَلْجَمِيلَاتِ | al + **jamil** + fem + fpl-sound + nom |
| several | Muhammad's | بَنَاتُ مُحَمَّدٍ اَلْجَمِيلَاتُ | بَنَاتِ مُحَمَّدٍ اَلْجَمِيلَاتِ | بَنَاتِ مُحَمَّدٍ اَلْجَمِيلَاتِ | al + **jamil** + fem + fpl-sound + nom |
| several | Fatima's | بَنَاتُ فَاطِمَةَ اَلْجَمِيلَاتُ | بَنَاتِ فَاطِمَةَ اَلْجَمِيلَاتِ | بَنَاتِ فَاطِمَةَ اَلْجَمِيلَاتِ | al + **jamil** + fem + fpl-sound + nom |
| several | his | بَنَاتُهُ اَلْجَمِيلَاتُ | بَنَاتِهِ اَلْجَمِيلَاتِ | بَنَاتِهِ اَلْجَمِيلَاتِ | al + **jamil** + fem + fpl-sound + nom |

## Harder cases

| | | the adjective |
|---|---|---|
| كِتَابُ بِنْتِ اَلْمُعَلِّمِ اَلْجَدِيدُ | A chain: the teacher's daughter's new book. The adjective agrees with kitāb, nominative, definite through two owners. | al + **jadid** + masc + sing + nom |
| كِتَابُ بِنْتِ اَلْمُعَلِّمِ اَلْجَمِيلَةِ | The same chain, the adjective on the daughter: genitive, feminine. Only the relation tells the two apart. | al + **jamil** + fem + sing + gen |
| كِتَابَ اَلْوَلَدِ اَلصَّغِيرِ اَلْجَدِيدَ | Two adjectives: the small boy's new book. The owner's comes first, after it; the construct's last. | al + **jadid** + masc + sing + acc |
| كِتَابُ اَلْبُيُوتِ اَلْكَبِيرَةِ | An owner that is a plural thing: its adjective deflects. | al + **kabir** + fem + sing + gen (as Gender=Fem Number=Sing) |
| اَلرَّجُلَيْنِ اَلْكَبِيرَيْنِ | A dual agrees as it is, a person or not. | al + **kabir** + masc + dual + gen |
| سَيَّارَتَيْنِ حَمْرَاوَيْنِ | A colour in the dual: its regular stem, not ḥamrāʾ. | **ahmar** + fem + dual + acc + indef |

## What the rules refuse

| | |
|---|---|
| ✗ twice Definite (al, kitab) | An adjective given the article after an indefinite noun: its host gives it another definiteness (`twice`). |
| ✗ attach jadid (has Number=Plur Animacy=Nhum Definite=Def,Ind) | A construct with no owner: its phrase's definiteness is still Cons, which no host of the adjective takes (`attach`). |
| ✗ attach pl (stored) | ṭullāb is the masculine plural: the broken plural's zero is refused for a woman student (`stored`), who takes -āt. |

## Not done yet

- Spelling where words meet: each word is spelled alone, so fully vocalized text inside a phrase differs in two places. The
  article after a word writes its alif without a fatha (ٱلْ, or ال with a sukun on the lām: كِتَابُ ٱلْوَلَدِ), where this shows
  اَلْ; and a word ending in a sukun before it writes a helping vowel (كِتَابَيِ ٱلْوَلَدِ, مِنَ ٱلْبَيْتِ). Neither bears on agreement or
  on which lexemes merge: they are a spelling step over the phrase, wanted once whole phrases are shown vocalized.
- An adjective of a person in the plural takes the plural its entry lists (kibār, judud: ṭullābun judud, the owner, 2026-12-07).
- The elative (akbar) is left out of this run, as are numbers, demonstratives and verbs agreeing with their subjects.
