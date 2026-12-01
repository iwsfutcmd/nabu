# 0163. What a word is made of, in the glossary

- Status: Accepted (2026-12-01, the owner).
- Date: 2026-11-30
- Amends [0145](0145-lexical-model.md) (a derivative's parts are its base and its pattern) for compounds and prefixes;
  builds on [0152](0152-a-word-and-its-parts.md) (a word's parts listed as a sum) and [0157](0157-tapped-words-in-a-dialog-with-their-forms.md) (the gloss
  dialog).
- The owner, 2026-11-30: "It would be nice to have the derivational morphology of دانِشجو dānešju (and other
  compounds) in the glossary if you have the info on them".

## Context

ADR 0145 stores a derivative only where something about it is listed, as a lexeme with its parts as links: `base`
(the lexeme it is made from) and `pattern` (the function head that makes it: chg's -liq in ahangirlik). chg records
twenty such words. Nothing showed them: the links stayed in the lexicon, and the bundle did not carry them.

Two kinds of word did not fit the two links:

- **a compound** is made of two lexemes or more, each a base: Persian دانشجو *dānešju* "student" is دانش *dāneš*
  "knowledge" + جو *ju*, the present stem of جستن *jostan* "to seek"; داروخانه *dārux̌āne* "pharmacy" is دارو
  "medicine" + خانه "house";
- **a prefix** is a pattern written before its base (دیروز *diruz* "yesterday": di- + روز "day"), and a pattern
  said nothing of its side.

## Decision

1. **A compound lists its bases** (`base` may be a list, in the order the word writes them), with a `pattern` where a
   head joins them (دستشویی *dastšuyi* "toilet": دست "hand" + شستن "to wash" + -i).
2. **A function head says its side** (`head.at: before` for a prefix; after by default).
3. **The bundle carries what a word is made of**, one level: `madeOf`, the lexemes in the order the word writes them
   (bases and pattern), only where the lexicon lists a base. A lexeme named there is in the bundle's lexicon even
   where no sentence writes it (دانش, جستن): the glossary needs its spelling and gloss.
4. **The gloss dialog lists them as a sum** (core `madeOf`, @nabu/ui `PartsList`, as the word-parts cards list a
   word's parts: ADR 0152): each base as the course writes it with what it means, a pattern by its gloss
   ("-gāh: place of"). A part's own parts are not opened (one level: دانشگاه shows دانش + -gāh, not دان- + -eš).
5. **Only synchronic formations are listed** (ADR 0145): a word whose parts a speaker no longer hears (تابستان,
   زمستان) gets none. fa's are drafted (REVIEW); chg's are Schluessel's.

## Consequences

- fa's lexicon gains its bases (دانش, جستن, آشپز, …) and patterns (-gāh, -eš, -i, -āne, -om, -in, di-, em-), and
  links on 29 words. The bundle format is 11.
- Nothing is learned from them: no card asks what a word is made of, and no part is credited. That would be a new
  decision.
