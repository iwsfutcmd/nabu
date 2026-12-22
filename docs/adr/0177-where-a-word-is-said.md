# 0177. The glossary shows a lexeme's attributes and its concept-mates

- Status: Accepted (the owner, 2026-12-22,
  [#552](https://github.com/iwsfutcmd/nabu/issues/552#issuecomment-7967359776): "Accept … 0177 …")
- Date: 2026-12-14; rephrased 2026-12-15
- Builds on: [ADR 0145](0145-lexical-model.md) (a concept links lexemes that differ only in where they are said; a
  scope is a range of varieties and registers), [ADR 0175](0175-speech-levels.md) (a language's `scopes`: where a
  word is said, read off its own feature values), [ADR 0157](0157-tapped-words-in-a-dialog-with-their-forms.md) (the gloss dialog)
- The owner, 2026-12-14, on the gloss dialog for punika, which showed only "this; that": "the glossary entries need to
  show what level the word is, and ideally should cross-reference to the equivalent in other levels. Think about how
  to do this in a systematic way, so it's not specific to Javanese, or specific to register". And 2026-12-15: "the
  glossary should display the attributes of a lexeme (such as level) and also should somehow display a lexeme's
  concept-mates, if they exist".

## Context

A tapped word's entry says what it means and, below it, its forms. It says little of the lexeme itself, though the
lexicon knows much: Javanese punika is krama (`Polite=Form`), said in the krama levels alone; a Spanish noun has its
gender; a lexeme may be of a variety or a register. Nor does the entry point to the lexemes its concept links it to:
punika's ngoko is iki. ADR 0145 defines a concept as lexemes that differ only in where they are said, so a lexeme's
concept-mates are the words a learner would use in its place elsewhere.

Nothing here is Javanese, or about speech levels. A concept may link words of two varieties (a Cuban and a Peninsular
word, es-CU and es-ES), or of two registers that are not speech levels (a formal and a colloquial word). A language may
name where its words are said by a feature (Javanese's Polite, UD's), or only by a scope stated on each lexeme.

## Decision (proposed)

**1. The glossary shows a lexeme's attributes.** An entry shows what the lexicon says of the lexeme itself, beyond its
meaning and its forms: where it is said (its level, register or variety) first, and in time its other own values (a
noun's gender, a verb's aspect where the lexeme stores it). Each is named by the language's own words for it (its
`labels`), never by a list in code; an attribute the language does not name is not shown.

**2. The glossary shows a lexeme's concept-mates, if it has any.** An entry with a `concept` lists the other lexemes
of that concept, each with how the course writes it and its attributes (so the learner sees which is said where). How
best to show them is open (a list under the entry, one row per concept, a link to each mate's own entry); what is
fixed is that they come from the concept alone and that an entry with none shows nothing for them.

**3. Both come from the lexicon, for every language alike.** A new language gets them from its lexicon (`concept`,
`scope`, `scopes`, `labels`, its lexemes' stored values), with no code of its own.

## As built (2026-12-14)

The first step shows one attribute, where the word is said, and lists concept-mates under the entry.

- **Bundles carry where a word is said.** The bundle lexicon carries the language's `registers` (in order),
  `varieties` and `scopes`; a lexeme its own `scope` where its entry states one (bundle format 20). The device works
  out where a lexeme is said as the compiler does (`said_in`): its own scope, else what `scopes` gives its own values,
  else everywhere.
- **A place is named by the language's own words for it, most specific first** (core `whereSaid`): the lexeme's own
  values for the features `scopes` reads, by the language's `labels` (Polite=Elev: "krama inggil"); else, where its
  own scope equals what `scopes` gives some value (Javanese -ipun: Polite=Form), that value's label ("krama"); else
  the registers and varieties of its scope by name (a register by its message, a variety by `Intl.DisplayNames`);
  else, in a language that says where its words are said, "anywhere"; in one that does not, nothing. A krama inggil
  word, said in all four levels, is still "krama inggil": what the language calls it says more than where it is said.
- **An entry shows where its word is said** where that is named, or where the word has concept-mates (then
  "anywhere" too, beside a mate of a level: adhi beside rayi).
- **Concept-mates** (core `counterparts`) come under "Said elsewhere", each with its first form in the tapped word's
  orthography, where it is said and what it means, ordered by the first of the language's registers each is said in,
  then varieties, then id. A mate the bundle lacks, or one with no form in that orthography, is left out. None is
  linked to its own entry yet: that waits for a dialog that can move between entries.

Not built: other attributes (a noun's gender, a verb's aspect), and any other way of showing concept-mates.

## Consequences

- One mechanism for every language: levels, registers, varieties and concept-mates come from the lexicon.
- A register's name comes from the UI catalog (`player.register.<id>`, as the prompts name them). A register without
  a message shows its id. Moving register names into language data, as course and scheme names are (ADR 0109), is
  left for later.
- Bundle format 20; every bundle was rebuilt.
- The word list could show the same. It does not yet.

What is left is [#597](https://github.com/iwsfutcmd/nabu/issues/597).
