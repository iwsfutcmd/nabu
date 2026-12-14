# 0177. Where a word is said, and its counterparts, in the glossary

- Status: Proposed
- Date: 2026-12-14
- Builds on: [ADR 0145](0145-lexical-model.md) (a concept links lexemes that differ only in where they are said; a
  scope is a range of varieties and registers), [ADR 0175](0175-speech-levels.md) (a language's `scopes`: where a
  word is said, read off its own feature values), [ADR 0157](0157-tapped-words-in-a-dialog-with-their-forms.md) (the gloss dialog)
- The owner, 2026-12-14, on the gloss dialog for punika, which showed only "this; that": "the glossary entries need to
  show what level the word is, and ideally should cross-reference to the equivalent in other levels. Think about how
  to do this in a systematic way, so it's not specific to Javanese, or specific to register".

## Context

A tapped word's entry says what it means and, below it, its forms. It does not say where the word is said, though the
lexicon knows: Javanese punika is krama (`Polite=Form`), said in the krama levels alone. Nor does it point to the
words said elsewhere for the same meaning: punika's ngoko is iki. The lexicon already holds both. A lexeme's scope is
its own `scope` (registers and varieties) or what its language's `scopes` give for its feature values. Its
counterparts are the other lexemes of its `concept`, which ADR 0145 defines as lexemes that differ only in where
they are said. Neither reaches the device: bundles carry `concept` and the lexeme's feature values, but not the
language's `scopes` or a lexeme's own `scope`.

Nothing here is Javanese. A concept may link words of two varieties (a Cuban and a Peninsular word, es-CU and es-ES),
or of two registers that are not speech levels (a formal and a colloquial word). A language may name where its words
are said by a feature (Javanese's Polite, UD's), or only by a scope stated on each lexeme.

## Decision (proposed)

**1. Bundles carry where a word is said.** The bundle lexicon carries the language's `registers` (in order),
`varieties` and `scopes`. A lexeme carries its own `scope` where its entry states one (bundle format 20). The device
works out where a lexeme is said as the compiler does (`said_in`): its own scope, else what `scopes` gives its own
values, else everywhere.

**2. A place is named by the language's own words for it, most specific first** (core `whereSaid`):

1. the lexeme's own values for the features `scopes` reads, named by the language's `labels` (`labelOf`: Polite=Elev
   is "krama inggil");
2. else, where it states a scope that equals what `scopes` gives some value (Javanese -ipun, said in the krama
   levels: Polite=Form), that value's label ("krama");
3. else the registers and varieties of its scope, each by its name (a register by its message, a variety by
   `Intl.DisplayNames`);
4. else, in a language that says where its words are said, "anywhere"; in one that does not, nothing.

So a language gives its levels' names once, as labels of feature values, and every word with that value is named by
them. A krama inggil word, said in all four levels, is still named "krama inggil": what the language calls it says
more than where it is said.

**3. An entry shows where its word is said** where that is named by step 1, 2 or 3, or where the word has
counterparts (then "anywhere" too, beside a counterpart of a level: adhi beside rayi). An entry in a language that
says nothing of where its words are said looks as before.

**4. An entry lists its counterparts** (core `counterparts`): the other lexemes of its concept, each with how the
course writes it in the tapped word's orthography (its first form), where it is said and what it means, ordered by
where they are said (by the first of the language's registers each is said in, then varieties, then id). They come
under the heading "Said elsewhere", one list per entry that has any. A counterpart the bundle lacks, or one that has
no form in that orthography, is left out. No counterpart is linked to its own entry yet. A tap on it could open its
entry; that waits for a dialog that can move between entries.

## Consequences

- One mechanism for every language: a new language with registers, varieties or both gets levels and
  cross-references from its lexicon (`concept`, `scope`, `scopes`, `labels`), with no code of its own.
- A register's name comes from the UI catalog (`player.register.<id>`, as the prompts name them). A register without
  a message shows its id. Moving register names into language data, as course and scheme names are (ADR 0109), is
  left for later.
- Bundle format 20; every bundle is rebuilt.
- The word list could show the same (where said, counterparts). It does not yet.
