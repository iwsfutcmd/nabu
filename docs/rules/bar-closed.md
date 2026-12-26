# South Tyrolean (bar): the closed classes, and the closed-first track that teaches them

- Status: drafted 2026-12-17 for [ADR 0162](../adr/0162-tracks.md) (tracks), issue #41; every line REVIEW.
- Sources: Moser, *Wörterbuch der Südtiroler Mundarten* (2015), cited by headword in square brackets as the
  lexicon cites it, with the page of the PDF (the edition prints no page numbers in its text layer); Weiß,
  *Syntax des Bairischen* (1998), by page, only for what he states of Bavarian as a whole. Facts only; no example
  sentence is taken from either.
- Moser records what the dialect has of its own. A word that is spelled as in Standard German, or that he gives only
  inside other entries, has no headword: there the course's spelling is its own (REVIEW), and the entry says where
  Moser uses it, if the lexicon records that.

## What counts as closed

`packages/katantra/languages/bar/language.yaml`'s `closed` (read by the compiler's `Language.is_closed`):

- every lexeme of the parts of speech ADP, AUX, CCONJ, DET, NUM, PART, PRON and SCONJ;
- every bound lexeme (the person endings, the case, number and gender lexemes, an adjective's definiteness zeros (`def`,
  `ind`, #179), the tense and mood zeros, the participle, the infinitive, the command: `realises`);
- the words counted with them, as fa's are (the owner's ruling for fa, 2026-11-29: have, want, can, must; the light
  verbs; the pronominal adverbs): the modals megn and welln (hobm, sein, derfn, kinnen and miassn are AUX already),
  tian (do, and the would of `rule:tian-would`), gearn and liaber (liking is said with them: i trink gearn …), and
  the pronominal and focus adverbs do, dert, wo, wia, wiaviel, iatz, nor, schun, nou, lei, a (also), sehr;
- not bissl (`except`): it stands only inside the phrase a bissl (`lexeme:a-bissl`), which the track teaches.

91 lexemes in all. `ind` is introduced in cf03 (bar.cf03.mei), with the first adjective after a; no sentence
writes an adjective after der yet, so the track never introduces `def` (`track.closed-untaught`, expected).

| Class | Lexemes | Moser |
|---|---|---|
| Personal pronouns | i, du, er, sie, es (it), mir, es (you, several), sie (they), Sie | es¹ [es] p. 89 (the plural you, with enk); éana [éana] for Sie; the cases: mi [båld], mir [glangen], dir [ba], di [Arsch], enk [es], ins [zwiflen] (Moser: uns; the course's ins awaits the owner) |
| Other pronouns | des, wer, wos, eppes, nix | wos [wos] p. 471; eppes [ẹppes] p. 88; nix [nịcht] p. 274 |
| Articles and determiners | der (der, di, 's), a, koan, mei, dei, sei, ihr, olle | a¹ [a] p. 14 (and an [a¹, an]); 's [’s¹, es²]; in, aufn, mitn [in, auf, hobm, Arsch]; koa [Folge] |
| Numerals | oans, zwoa, drei, vier, fimf, sechs, siebm, ocht, nein, zehn, zwelf | none are headwords (the course's spellings) |
| Prepositions | va, mit, bei, za, noch (dative); fir, um (accusative); in, af (both) | af under auf [auf] p. 31; bei as ba [ba] p. 37 (the course keeps bei); um [um] p. 444; the cases Weiß pp. 44–48 |
| Conjunctions and particles | und, ober, oder; nit | nit [nịt] p. 275 |
| AUX and modals | sein, hobm, derfn, kinnen, miassn, megn, welln; tian | hobm [hobm] p. 184 (and han, hasch, hatt); derfn [dẹrfn] p. 71; megn [megn] p. 254; kinnen under kunn [gach, dasig]; miassn under muaß [akrat]; welln under will [ochn]; sein under bisch [bisch], war [Tschach]; tian under tetn [Fetz] |
| Adverbs counted with them | do, dert, wo, wia, wiaviel, iatz, nor, schun, nou, lei, a, sehr, gearn, liaber | do² [do] p. 75; iatz [íatz] p. 193; nor under nåcher [nạ̊cher] p. 270; lei [lei] p. 237; a (also) [a] p. 14 |
| Bound lexemes | 1sg, 2sg, 3sg, 1pl, 2pl, 3pl; pres, past, sub; inf, ptcp; imp.sg, imp.pl; sg, pl; ms, fs, ns; nom, acc, dat | packages/katantra/languages/bar/notes/rules.md (the rules); ge- [ge-] for the participle; kemmts [umma] for the plural command; Weiß pp. 44–48 for the case on the article, pp. 50–54 for the substitute infinitive |

## The track

`courses/bar/course.yaml` `tracks: [closed-first]`: seventeen units of its own, written by the track's generator
(reference library: `nabu/notes/bar/closed-first`, `gen.py` and one spec per unit), which asks @nabu/core for every
token's lexical form and spelling. `nabu variants ../courses/bar --write` adds the dropped du and es after each run.

The closed phase, eight units, 27 lessons, 182 sentences, no stories:

| Unit | What it teaches |
|---|---|
| cf01 | the personal pronouns in the nominative, sein in the present with each person, nit, und, a (also), sehr |
| cf02 | des, the question words wer, wos, wo, wia, do and dert, oder and ober |
| cf03 | the article (der, di, 's; a; koan), gender and number, the plural, the possessives, olle, an adjective's endings |
| cf04 | a verb's present and its person endings, the accusative, the object pronouns, eppes, nix, hobm |
| cf05 | the prepositions and their cases, the dative article (mitn, afn) and pronouns (mir, dir, ins) |
| cf06 | the modals with the infinitive, gearn and liaber, the command (singular and plural), tat and hatt (would) |
| cf07 | the past: hobm or sein with the participle, sein's own past (wor), schun, nou, iatz, nor, lei, a bissl |
| cf08 | the numbers oans to zwelf, wiaviel, um with a time |

Then the vocabulary phase (`phase: vocabulary`), nine units, 28 lessons, 179 sentences over the course's words (the
main track's, shared through the lexicon), each new: greetings and languages, the family, food and drink, the home,
the day and the week, the town, yesterday with friends, the mountains and the weather, törggelen. Its sentences put
every rule's atom on two words where the language has two (as the main track does; #42): the four left on one word
are the main track's four.

The open words the closed phase needs (the compiler's `track.open-lexeme` list), each a host for the forms it shows:
miad, guat, groaß, kloan; Tatte, Mamme, Kind, Hund, Kotz, Haus, Tisch, Oma, Wosser, Kaffee, Brot; redn, trinkn,
essn, sechn, gian, kemmen, hoaßn; deitsch; jo and na; a bissl; Lena, Hannes, Luis, Giulia, Bozn, Meran.

The track teaches every word of the main track but three: Kondominium, the Ritten and Vergelts Gott (its fused
first word, vergelt's, is a token the generator does not yet write).

## What it needed of the lexicon

Nothing new: the closed classes were all in the lexicon. Where a form is missing the track says it otherwise (no
accusative of er or mir was stored until #186, so no line asks for eam or ins as objects), and a masculine dative after af and
mit is written fused, as the main track writes it (afn, mitn).
