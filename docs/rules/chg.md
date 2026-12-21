# Rules in a lexicon: chg (Chaghatay), stages 1 to 4 as built (2026-11-25; the form Schluessel's reading since 2026-11-28)

chg through the stages of [docs/rules-design.md](../rules-design.md), as apc went through them. Every rule,
allomorph condition and spelling rule is REVIEW. S is Schluessel, *An Introduction to Chaghatay* (2018), by section
and book page (PDF page = book page + 35; the Arabic checked on page images where cited from it).

## The form is Schluessel's reading (2026-11-28)

The owner (2026-11-28): the form "should actually be Schluessel, because it's annotated in a way that reflects the
consonantal spelling distinction, and greater vowel distinctions than the Arabic spelling", "any distinction in the
Arab but not in the Latn" stored "with some additional diacritics", and a mark in the Latin for the half-space. So a
lexeme's form is his reading (ṭ ṣ s̱ ẓ ż ḥ ʿ ẕ keep the Arabic's consonants apart, ṗ is the ف written for p) with
signs for what only the Arabic writes, and both orthographies are spelled from it: chg-Arab/standard's `spell` (73
rules) gives the scribes' letters, chg-Latn/schluessel's (18) the reading every token pins. Until then the form was
the Arabic spelling, and this file argued that a reading could not give the scribes' spelling back (vowels written or
left out word by word, ث س ص for s, the suffixes' spellings that do not follow the sound). The signs answer it: every
place the Arabic departs from a default is marked in the form, and a scribe's other spelling of a suffix is a free
allomorph.

**What the Arabic writes by default** (each REVIEW): consonants by their letters, a double once inside a morpheme and
twice across a boundary (once free), ŋg as نک; in a stem short a, ä, e and i unwritten, o ö u ü written و, long vowels
written; a stem's last a, ä or e as ە (the he of Schluessel's typescript, which joins nothing after it: a half-space
before a suffix), its last i as ی; a word's first vowel on its alif (ا, آ for ā, ای, او); every vowel of a suffix.

**The signs**, each a combining mark no Latin letter composes with (NFC keeps it apart; `notation.order` sorts them):

| Sign | Says | Lemma forms | E.g. |
|---|---|---|---|
| U+0329 ̩ | a vowel written where the default leaves it out (a ا, ä e i ی), a stem's last vowel written ا or ی for the he, a double written twice | 126 | na̩n نان, qara̩ قرا |
| U+0326 ̦ | a vowel (or a consonant) not written where the default writes it | 42 | wä̦ و, u̦l̸d̦-Dīn الدین |
| U+0334 ̴ | an initial a written آ | 8 | a̴ṭ آط |
| U+0324 ̤ | a letter written as its twin (ب for p, پ b, ج č, چ j, گ g k, د t, ت d, ژ z) | 4 | b̤iz پز, the converb's -p̤ ب |
| U+032F ̯ | a or ä written ی | 2 | yä̯tti ییتی, Mūsa̯ موسی |
| U+0338 ̸ | a letter written and not said, its Latin letter naming the Arabic one (i ی, a ا, u و, h ه, l ل, ʾ a hamza above) | 1 | šahaͤri̸ شهری (an allomorph) |
| U+0359 ͙, U+035B ͛ | a shadda; a damma | | jabb͙ār جبّار, sü͛y سُوی |
| · (U+00B7) | the half-space (ZWNJ), in the reading too | | širin·dur (شیرین, the half-space, دور) |

And two the Latin alone reads: ï, a back i (Schluessel writes i: qï̩z), and U+0364 or U+0363 on a vowel whose
harmony is not what it looks (šahaͤr, front: šahargä): 11 stems carry one, each from its tokens' suffixes.

**Suffixes** are written in archiphonemes the statements resolve: A (a/ä), U (u/ü), D (d/t), G (ǧ/g/q/k), K (q/k), by
harmony (the stem's last full vowel; i is neutral) and voicing (after a voiceless consonant) in the Latin, and in the
Arabic one letter (ە at a suffix's end; غ after a back stem, ک after a front one); Ğ is the dative's, غ in the Arabic
whatever the harmony (S 3.3.3), ǧ g q k in the Latin. Where Schluessel's reading follows the scribe's letter instead
(barduq باردوق, a back -duq after a front stem; öydä written اویدا), the suffix's other spellings are free allomorphs
in plain letters (dA, di, du, kAn, gA, Du before -K), so the Arabic and the reading both come out as the course has
them. A rule that gives one of them gives the other: the reading's half-space is where the Arabic's is.

**The readings that changed** (no Arabic did): 129 took a · where the Arabic has a half-space (širin·dur, mewä·si),
and two had a hyphen for it (bē-iḫtiyār, now bē·iḫtiyār); six that had ṗ where the Arabic writes پ have p (qopup ×4,
Čapan, pišürdi: ṗ is ف), for a reviewer to check against the book. One differs from what its form spells:
ḥaqqgä حقغه (s.18.30), where the rules give ḥaqqkä (the dative after a voiceless consonant, S 3.3.3). It stays
Schluessel's, and `form.reading` names it.

**The check.** The compiler realises every token and spells its form in the Arabic (`form.unaccounted`, an error, as
before) and in the reading's Latin against the token's pinned reading (`form.reading`, a warning: a token whose
scheme's `latin` orthography states `spell`; only Schluessel's does). All 2,690 tokens' Arabic, and 2,689 readings.

## What there is

- **No realisation rules.** chg's tokens choose no feature values: every suffix is an affix lexeme of its own in
  the token's `lexemes` (ADR 0128 amendment). `realisation` is absent. Since 2026-11-28 chg merges lexemes (below):
  a cell is realised through the lexemes that bring it, so there are cells and paradigms but still no pinned or
  listed forms.
- **Allomorphs with conditions** (lexemes.yaml): 330, 178 of them free. Affixes: each in archiphonemes, with the
  scribes' other spellings free (written in plain letters where the reading follows the letter, or with a leading ·
  where a half-space stands before it). Stems: each verb's stem before a suffix (its lemma without the hyphen);
  bu's muṉ- and ul's aṉ- before a case (S 10.13, p. 85); a lemma's other spellings, and Latin-only variants where the
  tokens read it otherwise (süy, kel), free. Since 2026-12-03 (ADR 0167) three things the stems stored are sound:
  a fleeting vowel (ŭ, ü̆ in the form: oǧŭl, köŋü̆l, S 4.5, p. 24) drops where the consonant after it begins the
  next syllable (`rule:chg-fleeting-vowel`: oǧlum, köŋli, but oǧullar); a fleeting n (ṉ: aṉ-, muṉ-, the pronouns'
  stems) is not said before n, is ŋ with the dative's Ğ and n elsewhere (`rule:chg-fleeting-n`: ani, aŋa, anda,
  anča; muni, muŋa, munda; S 10.13's "epenthetic n"); a fleeting y (ẏ: suẏ) is said only before a vowel
  (`rule:chg-fleeting-y`: su, suǧa, suyi, suyum; S 3.3.5, p. 16). Since 2026-12-09 (ADR 0172, step 2) a suffix's linking
  vowel is sound as well: ĭ and Ŭ in an affix's form (-ĭm, -Ŭm, -ĭmiz, -ĭŋiz, -ĭŋ, -ĭp̤, -Ŭr, -ĭnči) are not said after
  a vowel, and Ă (the converb's and the present's -Ă̩, -Ăli) is y there (`rule:chg-linking-vowel`: kitābim but atam,
  körüp but oqup, kälä but sözläy, turmayli); the eleven "after a vowel" allomorphs that said so are gone. poss3's
  -si/-i adds a letter, not a vowel, and stays the affix's; so does the command's -iŋ, which the course writes after
  a vowel too (یوینک, کتماینک). The gloss of -Ăli said -li after a vowel against its own example: -yli, REVIEW. män and sän take their oblique stems as allomorphs by
  what follows, as ul takes aṉ- (2026-12-08; listed before): meṉ- (written م, the e unwritten) before the accusative's
  and genitive's n, maṉ- before the dative's Ğ: meni, meniŋ, maŋa, and seni, seniŋ, saŋa (S 10.13, p. 85-86); mändä,
  mändin are the lemma's. No chg token is now written by a listed form. The dative's ŋA after m or s and
  the genitive's iŋ after their n are gone (they misfired: suŋa).
- **Free allomorphs** (`free: true`, new): a writer's other form where its conditions hold; never the one chosen.
  A token's realisation gives each combination as an alternative, the token's other allomorphs chosen again around
  it. They state Schluessel's "sometimes" and the scribes' variation: the locative ده, free دا and ته after a
  voiceless consonant (S 3.3.1, p. 13); the dative غه, free که غا کا and قه after a voiceless consonant (S 3.3.3);
  -duq, free -dük (S 6.3.1, p. 36: "a scribe's choice … entirely random"); the copula -dur, free -tur after a
  voiceless consonant (S 11.3, p. 92, Babur's); -ǧan/-gän, -ǧay/-gäy, -liq/-lik/-liǧ, -ǧil/-gil, -ǧač/-gäč: one
  spelling chosen, the others free.
- **One rewrite**: `rule:chg-stem`, the citation hyphen not written in a word (a stem before a suffix, the bare
  imperative käl!, s.03.40; S 12.4, p. 109).
- **chg-Arab/standard's `spell`** (`boundaries: true`): 73 rules, in order: a suffix's archiphonemes (the dative's
  غ, G by harmony and voicing, K, D, A, U); harmony's signs dropped; a name's capitals; a double across a boundary
  twice, or once (free); consonants by their letters, a double once inside a morpheme, ŋg as نک; a letter written and
  not said, a twin, a shadda, a damma; hamza seats; a word's first vowel on its alif (after a half-space or a hyphen
  too); long vowels; a stem's last vowel (ە, ی, or as its sign says); the vowels inside a word; the half-space after a
  vowel he before a suffix (S xxx, rule 3: the he never joins), one where the suffix brings its own; the signs
  dropped. Its 73 vectors (conformance/spell-chg.json) each take a course word the rule is needed for, or say that
  the word is constructed (ten rules no course word needs: bäkkä, yollar, Mūsa …).
- **chg-Latn/schluessel's `spell`**: 18 rules: the archiphonemes by harmony (the stem's last full vowel, i neutral)
  and voicing; the half-space after a vowel he before a suffix; a letter written and not said dropped; the signs
  dropped; ï as i.
- **Defaults where Schluessel gives none** follow the course's commonest in that context: the aorist -ar after a
  voiceless consonant (11 of 11), -ur elsewhere (29 of 30; S 10.7, p. 79: "a matter of preference or dialect"); G by
  harmony in the Arabic, غ after a back stem and ک after a front one (every -GAn, -GAy, -GAli and -GAč the course
  writes but one); D as t after a voiceless consonant (the past: 31 of 34; the locative: 6 of 7; S 6.3.1, p. 37:
  "sometimes"); the copula -dur after a half-space but after a letter that joins nothing (47 of 53), and joined after
  it; the copula -dur after a voiceless consonant too (18 of 25). Since the forms became the reading, the paradigms'
  unwritten cells follow these (a back stem's -ǧay غای where the old default was کای everywhere).

## Derived words are lexemes of their own (2026-11-28)

The owner (2026-11-28): a derived word is "a lexeme of its own, since the meaning of the new word isn't 100%
extractable from the root lexemes. That's the general rule." The course wrote 20 derived words as a base and a
derivational suffix in the token (qoy + -či); each is now one lexeme, its token writing it alone or with its
inflections (قویچینینک: qoychi + gen). The lexemes, with their sentences' glosses (all REVIEW):

- ordinals (ADJ, NumType=Ord; `ord`): ikkinchi "second", bashinchi "fifth", tortunchi "fourth";
- -liq/-lik (`liq`): aywanliq "with a portico", atligh "named", yarlik "from (a place)", bukharalik, samarqandlik,
  ghurraliq "spotted" (ADJ); ahangarlik "blacksmithing" (NOUN, S's glossary), yaghachchilik "carpentry" (from
  yaghachchi);
- -či (`ci`): qoychi "shepherd", kemachi "boatman", yaghachchi "carpenter"; -čülük (`cilik`): kunchuluk "a day's";
- -ī (`nisba`): shahari "city person", bazari "market person" (NOUN: bāzārīsida takes a possessive and a case),
  janubi "southern" (ADJ); -daki (`daki`): jangaldaqi "in the wilderness"; -la (`la`): awla- "to hunt".

Each records what it is made of (`lexemes`, ADR 0170's tuple: its base and the suffix's lexeme, which stays in the
lexicon as a head no token writes). Its form is what the rules realise for the old base and suffix, the boundary kept (ke̩mä+či spells
the half-space after its he); any other form the course writes is a free allomorph (yaǧa̩čči, the double written
once). The generator realised every one of the 55 occurrences and found the surface among its
spellings; the token check gives all 2,689 tokens as before. The borderline choices: the ordinals, -daki and the
place-name -lik are counted as derivation here (each makes a word of another part of speech).

## chg merges lexemes (ADR 0158; 2026-11-28)

chg is the second course language in the merge model, after apc. Its suffixes were lexemes already (each with its
letters in the token); what changed is that each now says what it merges onto, a word says what it requires, and the
cells nothing writes are zero lexemes, so every base has all its cells (the owner: "Every base lexeme should have all
cells filled, that's the whole point of inflectional vs. derivational"). Every line is REVIEW.

**What a word requires** (language.yaml `requires`): a noun, a name or a pronoun a case; a verb a form (VerbForm: a
finite tense or mood, a converb, a participle); a finite tense a person. emäs, turur and ikän never inflect
(`requires: []`).

**The zeros**: `nom`, the nominative (S 3.3.6: "unmarked in Chaghatay"); `p3`, a finite verb's third person (bardi,
barur, barmiš: S 5.2.1, 6.3.2); `imp.sg`, the bare stem as the imperative to one (S 12.4: käl! "come!", the one
sentence added, s.03.40, so that the present's first sentence brings in two new lexemes, not three). A bare
noun is the nominative without a number: -lar is the plural, and a noun without it is unmarked for number (Turkic's
general number: üč kün "three days").

**The order** (ADR 0158, amended 2026-12-01: derived, never the order lexemes are added in; S 3.4, p. 20: "stem +
plural + possessive + case"): the plural, then a possessive (`outside: [lexeme:pl]`), then a case (`outside:
[lexeme:pl, Person[psor], Degree]`), the possessive once, onto a pronoun only as öz (özüm, özimiz), a case onto a
nominal or a participle; the passive, then the negative (`outside: [Voice]`), then one tense, mood or non-finite form
(`outside: [Voice, Polarity]`; one only, since each brings VerbForm and no value is brought twice; the aorist
after the negative is -s, an allomorph `after: {with: [lexeme:neg]}`: bil-mä-s, ADR 0179), then the person (its `has` names the tense it stands
outside): the present's, the future's, a reported past's and a participle's set (-män, -miz, -siz,
-sän, -sizlär), the past's and the conditional's (-m, -q, -ŋiz, -ŋ, -ŋlar: never with a reported past, `lacks:
[Evident]`), the present's -dur (never with the aorist's aspect, `lacks: [Aspect]`), or the zero; -lar after a third
person for "they". -mu anywhere after the stem (before or after the person: mullāmusiz, yigitmänmu); -kä
and the ezafe onto a whole word.

**Two splits the reference makes** (S 5.2.1, p. 28: "the personal suffix -dur here works a little differently from the
-dur that means 'is/are' … It cannot be replaced with emäs"):

- the present-future's -dur is its third person (`p3.dur`: baradur, baradurlar), apart from the copula -dur (`dur`:
  čay issiqdur); the narrative past's -tur is the same third person after -ip (`narr` + `p3.dur`: saliptur, S 11.5,
  p. 93; ADR 0179), other persons taking their own ending after -ip (tapipsän, baripmän);
- on a predicate (Türkmän, mullāsiz, ikändurlar) the person is the copula's, a word of its own (`cop.1s`, `cop.1p`,
  `cop.2`, `cop.2s`, `dur`: UD's AUX, its own features), which brings it to the word under UD's [subj] layer
  (`Person[subj]`, `Number[subj]`): the predicate's own Number is its own (inilar·durlar, "they are brothers"). On a
  verb it is the verb's (p1s …). Since 2026-12-03 (the owner) -sizlar and -durlar are two lexemes each: -siz or -dur
  and a plural -lAr, as S's table writes -dur(lar). On a verb the plural is `p3pl` (baradurlar, barasizlär: it merges
  after the third person or -siz); after a copula `cop.pl` (`Number[subj]`; yaḫši·durlar, siŋilsizlär). They are
  two lexemes because they bring different features, the one the verb's number, the other the subject's beside the
  predicate's own. p2pl, cop.2pl and cop.3pl are gone (aliases.yaml: form:p2pl is p2 + p3pl). The same day -ŋlar and
  -iŋizlar split too: the past's -ŋlar is `pp2s` -ŋ (the second person, no number of its own now) + `p3pl` (bardiŋlar;
  -ŋiz + -lar, pp2 + p3pl, which S says one may also meet, is allowed); the possessive -iŋizlar is `poss2` -iŋiz +
  `poss.pl` -lar (`Number[psor]`; pādišāhiŋizlar). pp2pl and poss2pl are gone (form:past-2pl is past + pp2s + p3pl).
  The harmony of that -lAr is the suffix's before it, not the stem's, as Schluessel writes it: -sizlär whatever the
  stem (maẓlūmdursizlär, Baymusizlär, barasizlärmu, -ǧaysizlär; qilasizlar is his one back form), -ŋlar and
  -ŋizlar whatever the stem (erdiŋlar, Ṗādišāhiŋizlar): allomorphs `lär` with p2 or cop.2, `lar` with pp2s, pp2 and
  always in poss.pl (REVIEW). A stem's own -lAr (the plural, -dur's) still harmonises with the stem: šahar's ͤ gives
  šaharlär, as S reads Babur (burun šaharlär), though he reads the Seven Sleepers' šaharlaridin back (u10 keeps it).

And two of the course's segmentations were read again: -iŋizlar after a noun is the possessive your (of several, or
with respect: now `poss2` + `poss.pl`; S 6.1 gives the 2nd plural as -Vŋlar), pādišāhiŋizlar "your king", never -iŋiz with the
noun's plural; the aorist with a case after it is its participle (`aor.ptcp`: alurda "while taking").

**The tokens** list the zeros (`{lexeme: nom}`, `{lexeme: p3}`: no surface; the compiler folds them into the base's
values; since 2026-11-29 each is a part where it is heard, by contrast with the suffixes in its place, and introduced
by its first lesson, never scheduled alone: ADR 0159). A converter wrote them: 1,048 noun, name and pronoun
tokens took `nom`, 283 finite verbs `p3`, 41 present -dur became `p3.dur`, 12 predicates' persons the copula's, 2
aorists the participle, 4 -iŋizlar the possessive. Every token gives the same surface (the token check: all 2,690
given); every token's lexemes, picked in any order, merge back into the order it writes them
(packages/core/test/merge-order.test.ts).

**What ships.** The bundle has chg's cells and paradigms (312 lexemes: a noun's 26 cells, case by possessor by
plural; a verb's 59), a noun, a name or a pronoun cited in the nominative (`citation`). language.yaml's `labels` name
each cell for the gloss dialog and the Data page ("past (-di): I", "plural, his, her, its, their, accusative"), built
from Schluessel's terms: REVIEW, every one. The lexicon bundle grew from 426 to 689 KB.

## Across words: the subject (2026-12-08)

A subject merges onto its verb or predicate in the one merge across words, and the head marks its person and number
(language.yaml `phrase`, `marks`): Schluessel's person endings (S 6.3.1, p. 36; S 5.2.1, pp. 27-28; S 4.3.2,
pp. 22-23), with the copula's person under UD's [subj] layer. Every table and refusal is in
[chg-phrases.md](chg-phrases.md) (written by packages/core/scripts/chg-phrases.ts with its vectors,
conformance/realise-chg-phrases.json); the rules explorer opens it at `#/chg/chg-Arab/standard/phrases`.

chg is pro-drop (the owner, 2026-12-08; S 4.3.3, p. 23: the pronoun, or the predicate's person ending beside it, may
be left out), and a third person's -lAr is optional (S 5.2.1, p. 28: -dur(lar); S 6.3.1, p. 36). So the accept sets
(`reverse`) take each sentence with its subject pronoun left out where a later word marks its person, its -lAr left
out on a third person's verb or copula, and its copula's person left out beside its subject pronoun; biz and bizlär
are both "we" (S 4.3, pp. 21-22): a sentence whose subject is one takes the other. Prompts into English still give the
pronoun. All REVIEW.

The course's tokens state no head: core `findHeads` finds each subject by the same merge (`nabu heads ../courses/chg`
lists them; chg-phrases.md's last table pins examples). A word attaches where the two words, merged, are what the
sentence writes and the head marks a value the word decides: a pronoun's person and number, never a noun's third
person, which its part of speech gives (so a bare object is no subject, and a noun subject is not found yet: word order
or valency would be needed). Two verbs that each mark a third person (ul bazārǧa barur erdi) leave the subject
unsettled. Of 1,237 forms (sentences and story lines), 250 have a subject found (254 relations) and 8 words are
unsettled. ul as "that" before a noun is a determiner of its own, `lexeme:ul.that` (S 4.3), never the pronoun ul with
a nominative: the pro-drop accept sets had dropped it as though it were a subject (s.02.25, "That garden is big", had
lost its ul); they keep it again.

## Composed sentences (2026-12-08)

Step 2 of recombination (the owner's rulings of 2026-12-07 and 2026-12-08: chg first; glosses stand in for an English
translation; absurd but grammatical sentences are welcome). A composed sentence is a course sentence with its subject
swapped: core `swapsAt` puts in the subject's place each lexeme that differs from it only in what a head marks for it
(the personal pronouns: man, san, siz, biz, bizlär, sizlär, ul, ular), and the one merge makes the verb or the predicate
again (män kättim: ular kättilär, sän kättiŋ; män inimän: ul ini·dur). A phrase with a reflexive (öz) is not swapped.
Each changed word is spelled by core in the Arabic and in Schluessel's reading, or written as the course writes the same
lexemes where it does (a ZWNJ before -lAr: the course's choice). `nabu compose ../courses/chg`
lists them, each with the lexemes the sentence's place has not taught yet and the course's own sentence where the swap
makes one. Nothing is written into the course or the bundle yet.

On 2026-12-08: 1,682 sentences composed from 242; 1,590 are not the course's own, and 1,400 of them need nothing untaught
at their place (1,270 distinct texts). Seven are written as the course writes a word that core spells otherwise
(kördi·lär, čiqti, kätämusän): the review list. A sentence's spellings are counted from sentences only: story lines keep
their manuscripts' (جقتی beside the sentences' چیقتی).

Since 2026-12-08 they ship (ADR 0171; course.yaml `composed: true`): the compiler composes them at build time, keeps
those every orthography makes, that need nothing untaught and whose accept set takes them, and writes them into their
units' `composed` (some 1,270). Two cards ask them, a transformation (the sentence again about another person) and a
gloss card (its words by their glosses). Where a word puts -mu (`q`) beside a person ending, its order is the lexemes'
`on.outside` (REVIEW), as Schluessel gives it: on a predicate after the copula's first person (-män-mu, -miz-mu)
and before its second (-mu-sän, -mu-siz, -mu-sizlär; S 4.3.4, p. 21); on a verb always last, after its person and
-lar (köräsizmu, yediŋlarmu; S 5.2.3, 6.3.3, 15.3). Two sentences of cf04 put it before a verb's person (kätämusän,
külämusiz) until 2026-12-08, and one of cf02 put it after a question word (kimmusiz; S 5.7: a question with a
question word has no -mu). -mu takes the place of a predicate's -dur (S 4.2, p. 20: bu čay qaramu; 4.3.4: u mullāmu): `dur`'s `on.lacks`
names `lexeme:q`, so a composed sentence about a third person writes mullāmu, never mullā·durmu. A verb's -dur
(`p3.dur`) keeps it (ḫwāhlaydurmu, S 5.2.3).

Since 2026-12-14 a noun may also be given another lexeme (course.yaml `lexicalSwaps: {pos: [NOUN], each: 1}`, the ADR
0171 amendment, Proposed): män pičaqni ačamän becomes män inini ačamän, the -ni made again by the merge on the new stem.
Core takes a noun of the same values of its own and another gloss (`putsAt`; docs/rules/chg-phrases.md, "A noun put in
another's place"), tried among the nouns taught at the sentence's place in a hashed order. Meaning is not checked.

Two kinds of line came out ungrammatical at first: a light verb's noun given another (riwāyat qil- "tell" became siŋil
qil-) and the ezafe on a Turkic noun put for a Persian or Arabic one (aṣḥāb-i kahf became aṭ-i kahf). Since the same
day (the owner: "ezafe constructions may have to be seen as atomic … same with light verb constructions"):

- A noun with qïl- that says one thing with it (šukr qïl- "give thanks", ʿazm qïl- "set out", riwāyat qïl- "tell",
  bayān qïl-, fikir qïl-, ǧalaba qïl-, urūš qïl-, sayr qïl-, munājāt qïl-) is a phrase lexeme (ADR 0170: `lexemes:
  [lexeme:shukr, lexeme:qil]`, VERB), its two tokens naming it, the verb's lexemes on qïl-'s word. None of these nouns
  takes -ni in the course: they are not the verb's objects. A word of a phrase is never swapped, nor is a phrase put
  in (`putsAt`). namāz qïl- stays two words: its one sentence is a gate's, and a gate brings nothing in.
- A set ezafe phrase (aṣḥāb-i kahf, dargāh-i ḥaqq, sajdāt-i šukr, rūy-i ʿālam, Šajara-i Turk) is a phrase lexeme
  whose parts list its first word's nominative and ezafe (`[lexeme:dargah, lexeme:nom, lexeme:ezafe, lexeme:haqq]`):
  an affix in a phrase joins the free part beside it (core `phraseWords`), so the first word is whole and the case
  goes to the last (dargāh-i ḥaqqkä, never dargāhqa ḥaqqkä). ḥażrat-i + a name, tārīḫ-i + a year, malik-i jabbār and
  āwāz-i ḫoš stay free: the ezafe is productive there.
- A noun that carries the ezafe is given only a noun the course writes with the ezafe (`lexicalSwaps.attested:
  [lexeme:ezafe]`): the ezafe's `on` cannot yet say that a Persian or Arabic noun takes it and a Turkic one does not.
  A lexicon field naming a word's stratum would let it (proposed separately).

## Accept sets by rule (2026-12-08)

Step 3 of recombination. What the subject rules leave open is data in language.yaml (`drop`, `unmarked` on a part of
speech's `on`; schemas/common.schema.json `Unmarked`), read by core `phraseVariants` (core-cli `phrase-variants`), never
listed by hand:

- a subject pronoun may be left out where its verb or copula still marks one of its values (`drop`; S 4.3.3): bardim,
  ini·män; never beside a predicate that marks nothing (män ini stays whole);
- a third person plural's -lAr may be left out on the verb or the copula (`unmarked: [{leave: [Number], where: {Person:
  '3', Number: Plur}}]`; S 5.2.1, 6.3.1), a noun subject's too (atlar qildi);
- a copula's person may be left out beside its subject pronoun, for the first and second persons and the third plural
  (`beside: true`; S 4.3.3: män bay), never with the pronoun gone, never beside ul (ul ini reads "that brother");
- a pronoun of the same part of speech, values and glosses may stand for the subject (biz, bizlär);
- a noun after a cardinal may be plural (`opens: {Number: Plur}` on NUM, ADR 0189, #505): "usually in the singular",
  the plural where plurality is emphasised (Eckmann 1966 §94), which no English prompt says. toqquz at yoq, toqquz atlar
  yoq; where it is the subject, its verb may take -lar too. Not after bir (Number=Sing, as UD has it), nor on a counting
  word (pāra), yaš (years of age) or yaǧač (a league). Durations (qirq kün) take both. The numeral states its noun
  (`rel: nummod`); a compound's last word does. On 2026-12-21 it added 119 variants to 117 sentences.

Each variant is made by the one merge (the head's lexemes for what it leaves unmarked taken away and not found again).
A composed sentence's accept set is its text and its variants (`nabu compose` lists them, 3,121 on 2026-12-08). The
compiler asks the same of every authored sentence (`grading.variant-missing`, an error): its `reverse` must take each
variant, written as the course's sentences write the changed word, and checked only where core spells the word it
replaces as the sentence does. `nabu variants ../courses/chg --write` adds what is missing to the reverse sets; on
2026-12-08 it added 47 variants to 33 sentences, which the first pass's script (2026-12-07) had missed: pronouns inside
groups and brackets (`[من]`, `(اولار|الار)`), and bizlär for biz. Every rule is REVIEW.

## Counts

Since the forms became the reading (2026-11-28; the counts of 2026-11-25 are in the file's history):

- 484 lexemes: 417 with a form of their own, 236 of them with no sign (the reading as it is), 126 with a vowel written
  where the default leaves it out, 42 with one left out; 67 written only as allomorphs (`nabu forms` prints them "no
  form"). 572 spellings checked (`form.projection`), 0 mismatched.
- **2,690 tokens** (sentences and story lines, one orthography): 2,488 given by the forms the rules choose, 202 by a
  free variant, 0 by a pinned or listed form, **0 unaccounted**; 2,689 readings as their forms spell them (1
  `form.reading`).
- The bundle changed with the readings (the half-spaces) and with the paradigms' unwritten cells (the defaults above);
  nothing ships of forms, rules or `spell`.
- Vectors, made by a script from the course (regenerated, never edited by hand): conformance/realise-chg.json 294 (7
  on an invented language; 287 chg, one per allomorph a token of the course needs, found by taking the allomorph out
  and seeing the token change (a free one: its alternatives), plus `rule:chg-stem`); conformance/spell-chg.json 95 (4
  on an invented profile; 73 for the Arabic's rules, 18 for the Latin's, each on the first course word the rule is
  needed for, else the first it fires on, else a constructed word).

## Engine changes (each its own commit, additive; apc's realisations, vectors and bundle unchanged)

- **`spell` may keep boundaries** (`Spell.boundaries`, orthography-profile.schema.json; spell.ts): a realised
  form's `+` stays for the statement's rules and is dropped after them. An orthography that writes where a suffix
  joins states it as spelling. Without the key, boundaries are dropped first, as before.
- **Free allomorphs** (`Allomorph.free`, lexicon.schema.json; realise.ts `Realisation.alternatives`): never chosen;
  each that holds gives the token an alternative, every combination (at most 256), each through the rewrites.
  forms.py's token check spells the alternatives too (a token is given where the chosen form or a free variant
  spells as written), `TokenCheck.variant`, and `nabu forms` counts and lists them.
- **A free variant's token chooses its other allomorphs again around it** (realise.ts): the scribe's ay- for eyt-
  takes -di after its y, not the -ti chosen after eyt-'s t; without it an alternative could be a form no writer
  writes (ičdiq).
- **A zero is no neighbour** (realise.ts, 2026-11-28): an allomorph's `before` (and a free variant's) reads the next
  piece that writes something, or the next word's base where none does: šajarahʾ̸ before nom's zero and the ezafe
  (conformance realise/merge/zero-transparent).
- Taken from the coordinator: fe8f0dd (a notation with no vowel signs; `spell` with no rules) and b5f834a (the token
  check for a language with a notation and no rules).

## Where the course and the rules differ

No token, spelling, lemma, reading or accept set changed. Six allomorphs keep their spellings only (maŋa and saŋa, one of the seven, now split as the rules do: م + نکا): the course
splits a token otherwise than the rules do, the token's text the same (an eighth, yaǧačči's یغا, went with the
derived words: yaghachchi is one lexeme now).
- šajarah-i: the course شجرهٔ + (ezafe, empty); the rules شجرە + the ezafe's hamza.
- süyi written سُوی: the course سُو + یی; the rules سوي + ی with one ye.

## For the owner

1. **Harmony** (answered by the reading-based form, 2026-11-28): a stem's harmony is read from its last full vowel,
   and a sign marks the 11 stems whose suffixes go the other way (šahaͤr: šahargä). Each sign came from the stem's
   tokens; a stem with no harmonic suffix in the course has none, so its harmony is a guess from its vowels.
2. **The signs** (the table above): each sign and the default it departs from is REVIEW, and so is which Arabic
   departures are the form's (a sign) and which a scribe's other spelling (a free allomorph). ە and ي of the old
   notation are gone: a stem's last vowel is ە by default, and y is y.
3. **ḥaqqgä** (s.18.30): Schluessel reads the dative after ḥaqq voiced; the rules give ḥaqqkä. A misprint, or a
   reading to keep (a free allomorph of the dative for it)?
4. **The six ṗ readings** changed to p where the Arabic writes پ (qopup, Čapan, pišürdi): check against the book.
5. **The six segmentations** above: keep the course's parts, or align them with the rules (no text changes)?
6. **näččändä** (نچنده, 3 tokens) is written as the lexeme näččä alone; it reads as näččä + -n- + -dä (S 12.7,
   p. 111, the epenthetic n). A free allomorph meanwhile. The fleeting n (ṉ, 2026-12-03) could carry it if its
   nominative drops the n at a word's end (as uz u(n) does); ul's and bu's nominatives are their own forms, so the
   rule does not yet say so.
7. **Half-space defaults.** h before a consonant after a half-space (S xxx, rule 4) against the course's sentences
   (پادشاهنینک joined): joined, the half-space free. The copula after a half-space (47 of 53), the present's -aydur
   joined. The defaults are what the paradigms show for the cells no token writes.
8. **Defaults by the course's frequency** (above) where Schluessel says the choice is free: confirm, or take one of
   his spellings as the norm everywhere.

## Not done

- The 22 verbs whose stem allomorph no condition reads in the course (vowel-final, voiceless or rounded stems are
  covered) have no vector of their own.
- Rounded stems with two consonants after the و take -up, -üp only where the course has one (-ünči: tört); -duŋ,
  -duŋlar, -l- after a vowel, the ezafe's -ye after a vowel: stated in notes, not written as allomorphs (no token).
- Glosses for `rule:chg-stem`; a branch memory (stage 5) has nothing to key in chg until its rules have branches.
