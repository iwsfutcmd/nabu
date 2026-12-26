# Attic Greek (grc): the closed classes, and the closed-first track that teaches them

- Status: drafted 2026-12-18 for [ADR 0162](../adr/0162-tracks.md) (tracks), issue #57; every line REVIEW.
- Source: van Emde Boas, Rijksbaron, Huitink and de Bakker, *The Cambridge Grammar of Classical Greek* (2019),
  cited by section (§) and printed page. Facts only; no example sentence is taken from it. A word the grammar
  gives no section of its own (ἔτι, τάχα, ναί) is cited where it is used, or not at all; its gloss is the
  course's own (REVIEW).

## What counts as closed

`packages/katantra/languages/grc/language.yaml`'s `closed` (read by the compiler's `Language.is_closed`):

- every lexeme of the parts of speech ADP, AUX, CCONJ, DET, NUM, PART, PRON and SCONJ;
- every bound lexeme (the person endings, the case-and-number endings, the gender zeros, the tenses and moods,
  the command, the infinitive, the participle, the middle, the comparative: `realises`);
- the words counted with them (`also`), as fa's are (the owner's ruling for fa, 2026-11-29: have, want, can,
  must; the pronominal adverbs): ἔχω (have); ἄλλος (CGCG counts it among the quantifiers, §29.48); the
  pronominal and correlative adverbs ποῦ, ποῖ, πόθεν, πηνίκα, ἐνταῦθα, ἔνθα, δεῦρο, τηνικάδε (§8.2); the local
  adverbs ἄνω, κάτω, ὄπισθεν; the adverbs of time and degree νῦν, ἤδη, ἔτι, χθές, τάχα, πάνυ, σφόδρα, μάλιστα; the
  particles the course tags ADV (μέν, δή, γε, οὖν); ναί and ὦ.
- Left open: οἴκαδε and οἴκοι (made from οἶκος, §6.9), πρῴ (early), the ordinals and every other noun, verb and
  adjective.

106 lexemes in all.

| Class | Lexemes | CGCG |
|---|---|---|
| The article | ὁ, ἡ, τό | §3.1 p. 39; its uses §28.1 p. 328 |
| Personal pronouns | ἐγώ, σύ, ἡμεῖς, ὑμεῖς (με, μου, μοι; σε, σου, σοι; ἡμᾶς, ὑμᾶς, ὑμῖν) | §7.1 p. 89; the enclitic forms §24.34 p. 290 |
| Other pronouns | αὐτός, οὗτος, ὅδε, ὅς (in ἦ δ’ ὅς), τίς, τις, οὐδείς, πᾶς | αὐτός §7.10 p. 92; ὅδε §7.13 p. 93; οὗτος §7.14 p. 94; ὅς §7.20 p. 96; τίς, τις §7.24 p. 97; οὐδείς §9.3 p. 102; πᾶς §5.15 p. 69 |
| Possessive | ἐμός | §7.7 p. 92 |
| Numerals | εἷς, δύο, τρεῖς, τέτταρες, πέντε | §9.1 p. 101; their forms §9.2 p. 102 |
| Prepositions | ἐν (dative); εἰς, πρός, κατά (accusative); ἐκ, μετά (genitive); ἐπί, παρά (both); ἔξω, πλήν (improper, genitive) | εἰς p. 386, ἐκ and ἐν p. 387, ἐπί p. 388, κατά p. 389, μετά and παρά p. 390, πρός p. 393 (§31.8); ἔξω, πλήν, ὄπισθεν §31.9 p. 396 |
| Conjunctions | καί, δέ, ἀλλά, ἤ; εἰ, ἐπειδή, ὥσπερ | ἀλλά §59.11 p. 667; δέ §59.16 p. 671; ἤ §59.19 and καί §59.20 p. 673; εἰ §49.2 p. 550; ἐπειδή §47.2 p. 536; ὥσπερ (clauses of comparison) p. 578 |
| Particles and negatives | οὐ (οὐκ, οὐχ, οὔ), μή, οὐδέ, ἆρα, μέν, δή, γε, οὖν | οὐ, μή §56.1 p. 648 (οὐκ, οὐχ §1.42; οὔ §24.36 p. 290); οὐδέ §59.31 p. 679; ἆρα §59.43 and δή §59.44 p. 686; μέν §59.24 p. 676; οὖν §59.34 p. 681; γε §59.53 p. 692 |
| AUX and have | εἰμί; ἔχω | εἰμί §12.36 p. 141, its accent §24.34 p. 290; ἔχω's aorist §13.31 p. 157 |
| Adverbs counted with them | ποῦ, ποῖ, πόθεν, πηνίκα, ἐνταῦθα, ἔνθα, δεῦρο, τηνικάδε, νῦν; ἄνω, κάτω; χθές, πάνυ, σφόδρα; μάλιστα; ἤδη, ἔτι, τάχα | §8.2 p. 100; ἄνω, κάτω §6.10 p. 86; χθές, πάνυ §6.6 p. 85; σφόδρα §6.1 p. 83; μάλιστα §6.13 p. 87; ἤδη §52.37 p. 627; ἔτι, τάχα none |
| Others | ἄλλος; ναί; ὦ | ἄλλος §29.48 p. 359; ὦ with a vocative §30.55 p. 380; ναί none |
| Bound lexemes | 1sg … 3pl; pres, impf, aor, aor.stem, aor.sub, fut, perf; imp.2sg, imp.2pl, inf, ptcp, mid; nom.sg … dat.pl, voc.sg, dir.sg, dir.pl; nom, acc, gen, dat, voc (the personal pronouns'); masc, fem, neut; cmp | packages/katantra/languages/grc/notes/rules.md (the rules) |

The track writes ἐγώ's and σύ's genitive (μου, σου) and ὑμεῖς's dative (ὑμῖν), which the main track never needed:
they are now listed forms in the lexicon (§7.1). σύ called (`sy+voc`) is the nominative's form (§7.1: "also voc.").

## The track

`courses/grc/course.yaml` `tracks: [closed-first]`: seventeen units of its own, written by the track's generator
(reference library: `nabu/notes/grc/closed-first`: `gen.py` over one spec a unit, then `cv.py`), which asks
@nabu/core for every token's lexical form and spelling and pins each word's Attic reading from its form's lengths.
The specs are the source: edit a spec, rerun gen.py over every cf spec in order (it tracks what each unit
introduces), then cv.py, then `nabu variants ../courses/grc --write` (a dropped ἐγώ, σύ, ἡμεῖς, ὑμεῖς) and build.

The generator writes the sentence's accents as editions do (CGCG §24.33-24.39): an oxytone's grave before another
word; an enclitic (εἰμί's and φημί's present but εἶ, με, μου, μοι, σε, σου, σοι, τις, γε) unaccented after an
oxytone, a perispomenon or a paroxytone (a two-syllable enclitic after a paroxytone keeps its accent), adding an
acute to a proparoxytone or properispomenon host or to a proclitic; ἔστι(ν) first in its clause and after οὐκ, μή,
καί, ἀλλά, εἰ (§24.34 n. 1), and the existential ἔστι wherever it stands (§26.10: a token's `context: existential`, #339); the movable ν before a vowel or a
pause, and both ways in the accept set; οὐ, οὐκ, οὐχ, οὔ and ἐκ, ἐξ by the next word.
These are the choices the polytonic profile's `writing.beside` makes for the gate builder, and authored lines
follow them too (#310, 2026-12-20; REVIEW): a two-syllable enclitic is cited as core spells it (ἐσμέν, ἐστέ) and
written in a sentence as the word before it decides (σοφοί ἐσμεν, φίλοι ἐσμέν; §24.38). pipeline/tests/
test_gate_builder.py checks cf01's and cf02's lines with εἰμί's plural against the builder.

The closed phase, seven units, 28 lessons, 160 sentences, no stories:

| Unit | What it teaches |
|---|---|
| cf01 | ναί, οὔ, ὦ and the vocative, καί; εἰμί's present with every person; ἐγώ, σύ, ἡμεῖς, ὑμεῖς; τίς, ἆρα |
| cf02 | the article and its genders, the neuter's one form, the plural; δέ, μέν … δέ, ἀλλά, ἤ; ἐμός, οὗτος, ὅδε, αὐτός, ἄλλος |
| cf03 | a verb's present and its endings, ἔχω; the accusative, genitive and dative, singular and plural; με, μου, μοι, σε, σου, σοι, ἡμᾶς, ὑμᾶς, ὑμῖν; ἔστι μοι |
| cf04 | ποῦ, ποῖ, πόθεν and their answers; ἄνω, κάτω, ὄπισθεν; the prepositions with their cases; πάντες, πλήν |
| cf05 | πηνίκα, τηνικάδε, νῦν, ἤδη, ἔτι; πάνυ, σφόδρα, μάλιστα; οὖν, δή, γε; εἷς … πέντε; οὐδείς, τις, οὐδέ |
| cf06 | the command (present and aorist), μή with it and with the aorist subjunctive; the infinitive; εἰ, ἐπειδή, ὥσπερ |
| cf07 | the imperfect, the aorist, the future, οἶσθα; ἦν, ἔσται; χθές, τάχα, ἔνθα; ἦ δ’ ὅς; the comparative, the participle, the middle; σύ called |

Its open budget (`track.open-lexeme`, 22 lexemes): χαίρω, Σωκράτης, Κρίτων, Ξανθίππη, σοφός, ἀδελφός, ἀδελφή,
πατήρ, μήτηρ, τέκνον, φίλος, λέγω, ἀκούω, ὁράω, οἰκία, ἀγορά, πορεύομαι, ὁδός, μένω, κελεύω, ἦ (said), οἶδα.

Then the vocabulary phase (`phase: vocabulary`), cv01-cv10: the main track's u01-u10, lessons and stories, ids
renamed, each node introducing only what the track has not met by then (49 lessons, 411 sentences, ten stories).
Every closed lexeme is introduced in the closed phase (`track.closed-late`, `track.closed-untaught` clean).

## Rulings (2026-12-20, #266; REVIEW)

The owner does not read Greek: questions 1 and 2 are Claude's calls from the references, question 3 the owner's.

- **The closed list stays as drafted** (`closed.also`): ἔχω (the owner's fa ruling of 2026-11-29: have, want, can,
  must), ἄλλος (CGCG §29.48), the correlative adverbs (§8.2), ἄνω, κάτω, ὄπισθεν, the time and degree adverbs and the
  particles (μέν, δή, γε, οὖν, ναί, ὦ) as function words. οἴκαδε, οἴκοι, πρῴ and the ordinals stay open.
- **A proclitic or properispomenon before an enclitic, in every track:** a proclitic takes an acute (οὔκ εἰμι), a
  properispomenon adds one on its last syllable (Ἀθηναῖός εἰμι): CGCG §24.38-24.39; Smyth, *Greek Grammar* (1920)
  §§180, 183. The main track's u04 lines and u10's οὐκ before εἰμί's enclitic forms are written so, as
  `writing.beside` writes them (test_gate_builder.py pins u04's against the builder).
- **οἶδα is a perfect** (the owner): tagged by form, `oida+perf+1sg` beside οἶσθα's `oida+perf+2sg`.
