# 0175. Speech levels: Javanese's four, every sentence in the levels it is said in, and the prompt that names them

- Status: Proposed
- Date: 2026-12-13
- Builds on: [ADR 0145](0145-lexical-model.md) (concepts and scopes: "all Javanese register is at the concept
  level"), [ADR 0147](0147-underspecification.md) (a tag names what the answer must say and the prompt leaves
  open; register among them), [ADR 0148](0148-projections-and-misses.md) (the `scope` label)
- The owner asked for a Javanese course with "support for all registers" ([ADR 0174](0174-javanese.md)).

## Context

Every Javanese sentence is said in a speech level (unggah-ungguh), chosen by who speaks to whom and of whom. The
schools and the grammars (Wedhawati et al. 2001, the Balai Bahasa's reference grammar) teach four:

- **ngoko lugu**, plain: to family, close friends, those younger;
- **ngoko alus**, plain with honorifics: to someone close who is respected, or of someone respected (Bapak wis
  kondur, "Father has come home": kondur, the krama inggil of mulih);
- **krama lugu**, polite: to those older or less familiar, with no honorifics (Sampéyan badhé kesah dhateng pundi?);
- **krama alus**, polite with honorifics: to elders, teachers, strangers one respects (Panjenengan badhé tindak
  dhateng pundi?), the speaker humbling their own acts toward them (kula badhé matur, "I want to say [to you]").

A word belongs to a level, or to none: mangan (ngoko), nedha (krama), dhahar (krama inggil) all mean "eat"; omah,
griya, dalem "house"; aku, kula "I"; -é, -ipun "the, his"; di-, dipun- (the passive). Most words have no level and
are said in all four (buku, kopi, Jogja). ADR 0145 decided how a lexicon holds this: a word of a level is a lexeme of
its own, linked to its counterparts by a concept (`concept:eat`), and the level is where it is said, a scope.

## Decision (proposed)

**1. A language declares its speech levels and where each word is said.**

- language.yaml's `registers` lists the levels (jv: `ngoko-lugu`, `ngoko-alus`, `krama-lugu`, `krama-alus`).
- A word's level is UD's lexical feature `Polite` on its lexeme (`Infm` ngoko, `Form` krama, `Elev` krama inggil,
  `Humb` krama andhap), stored where the word has one; a word with none is said everywhere.
- language.yaml's `scopes` says where each value is said (a new optional key of schemas/language.schema.json):
  Infm in the ngoko levels, Form in the krama levels, Elev and Humb in the alus levels. A lexeme's scope is derived
  from its feature, never stored (store little, derive much).
- A concept links a word to its counterparts in the other levels (ADR 0145: `concept:eat`), so a reviewer, the
  Data page and feedback can find them. It has no learning state.

**2. Every sentence is in the levels it is said in.**

- A sentence carries a `{register: …}` tag for each level its text is right in (ADR 0147's tags). A course writes a
  line's meaning once and the generator writes it in each level the unit teaches; where two levels say it alike
  (a line that honours no one is the same in ngoko alus as in ngoko lugu), it is one sentence tagged with both; a
  sentence said alike in every level carries no tag.
- A story line says the level its speaker uses to its listener (`register` on the line, a new optional key of the
  course schema): Budi greets Bu Wulan in krama alus, she answers in krama lugu, he turns to Sari in ngoko.
- **The compiler checks the words against the tags** (`register.scope`, an error, where a language states
  `scopes`): no word of a sentence or story line is said outside a level it is tagged with (aku in a krama
  sentence, kondur in a ngoko lugu one).

**3. The prompt names the levels the answer is in.** Where the course teaches more than one register (the
manifest's `registers`), a card that asks for the target language from a prompt in the learner's own (translate
into Javanese, a word bank into Javanese, a gap-fill's hint) shows its sentence's levels beside the persons tags
(ADR 0056): the level's situation and its name, from the UI catalog (`player.register.<id>`: "to a friend (ngoko
lugu)", "politely, to an elder (krama alus)"), several joined by "or" in the UI's language. Never on a card whose
answer is in the learner's own language: there every rendering is right (ADR 0147). The accept set holds only the
level's own sentence, since each level's sentence is a sentence of its own.

**4. A word of another level is the `scope` label** (ADR 0148: defined, never produced until now). Where a typed
word is a counterpart of the expected word (another lexeme of its concept, in another level: mangan for nedha),
the grade labels it `scope`, not `lexical`: the right meaning in another way of speaking, and feedback says so
("Right meaning, another way of speaking.") with the pair. The answer is still wrong: the prompt named the level.

## Consequences

- jv is the first course with speech levels; its 1,291 sentences and 111 story lines are tagged by the generator.
  es, fa and uz keep their `register` tags as style notes, unshown (their courses teach no `registers`); apc's one
  register is never shown.
- A level is a scope, never a dimension (ADR 0145): nothing merges for it, and no card asks it alone. The words of
  each level are learned as lexemes (nedha and dhahar each), and the levels are learned through the sentences that
  use them.
- Not modelled: the honouring a verb takes from its subject (dhahar for Bapak, nedha for kula in krama alus) as a
  rule the merge could check or the composer use ([ADR 0171](0171-composed-sentences.md) swaps a subject only where a
  head marks it); a card that asks for the same sentence in another level; krama madya and the other levels some
  grammars count (krama désa, basa kedhaton).

## Questions for the owner

1. The four levels and their lines: krama lugu with no krama inggil at all (Sampéyan nedha), as the course writes
   it, or with krama inggil for the one spoken to (as some grammars allow)?
2. The prompt's wording for each level (catalog messages, REVIEW): situation first, the level's name after?
3. A card that gives a sentence in one level and asks for it in another ("say it to your teacher") is the exercise
   Javanese schools set most: wanted as a template of its own?
