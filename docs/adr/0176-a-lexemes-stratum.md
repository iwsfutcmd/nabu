# 0176. A lexeme's stratum: which words a rule of borrowed grammar takes

- Status: Accepted (the owner, 2026-12-22,
  [#552](https://github.com/iwsfutcmd/nabu/issues/552#issuecomment-7967359776): "Accept … 0176 …"; "Good, but don't
  worry about giving every N/Adj an origin. Let's go with a marked/unmarked approach, and rather than giving them an
  origin, just have a mark for, e.g. ezafe-able (if it is indeed a class and not just a set of closed expressions)").
  Nothing here is built.
- Date: 2026-12-14
- Builds on [0175](0175-speech-levels.md) (a lexical feature with `scopes`: a word is said where every lexeme it is
  made of is said, the merge refusing the rest), [0158](0158-morphology-is-merging-lexemes.md) (a bound lexeme says what
  it merges onto), [0170](0170-lexemes-made-of-lexemes.md) (composites: what a derivative or a phrase takes from its parts),
  [0171](0171-composed-sentences.md) and its amendment (`lexicalSwaps.attested`, which this would retire).
- The owner, 2026-12-14, on the ezafe in chg: "I think ezafe constructions may have to be seen as atomic, as they're
  likely frozen in chg (right?)", and "Sure" to a follow-up ADR on a lexicon field for a word's stratum.

## Context

Some grammar a language took with its loanwords goes only with words of the stratum it came with. Chaghatay's ezafe
links a Persian or Arabic noun to what follows it (dargāh-i ḥaqq, ḥażrat-i Ādam), never a Turkic one. Every ezafe the
course writes is on a Persian or Arabic noun. Its dependents may be Turkic (kičik, toqquz), so the restriction is on
the head alone. Other cases are of the same kind: an Arabic broken plural or -āt (Persian, Chaghatay, Uzbek), Persian
-ān beside -hā for persons, Japanese rendaku (Yamato words; Itô & Mester's strata), English -ity and stress (the Latinate
stratum).

The lexicon cannot say this today. The ezafe's `on` names parts of speech (NOUN, PROPN, ADJ, PRON), so the merge accepts
it on a Turkic noun, and the composer, putting another noun in a word's place (ADR 0171 amendment), made aṭ-i kahf from
aṣḥāb-i kahf. The stopgap is course data: `lexicalSwaps.attested: [lexeme:ezafe]`, a word with the ezafe takes only a
noun the course writes with it. That is a list of attestations, not a rule. It also keeps a Persian noun the course
never wrote with the ezafe from taking it.

## Decision (proposed)

1. A stratum is a lexical feature, not a new mechanism. A language declares it in language.yaml as it declares a noun's
   own gender (`lexical: {NOUN: [Gender]}` in es): chg would add `Stratum` for NOUN, PROPN and ADJ, its values named in
   `labels` (Turkic, Persian, Arabic; REVIEW). UD has no such feature. The nearest, `Foreign=Yes`, marks a foreign
   word used as such, not a loan the language has made its own. The departure is stated where it is declared (as apc
   `Aspect=Part` is).
2. A lexeme stores its stratum in `feats` where `defaults` do not give it. A language can make its largest stratum the
   default (chg: Turkic), so only the others store one. A composite takes it from its parts as it takes any lexical
   feature (ADR 0170): a derivative from its base (qoyči, Turkic), a phrase from none (it is stored where a rule needs
   it).
3. A stratum is a scope, as a speech level is (ADR 0175): the merge already makes a word only of lexemes with a scope
   in common, and refuses the rest (core `assess`, the error `scope`). A Turkic noun is said in the Turkic scope, a
   Persian or Arabic one in theirs; the ezafe states its own scope (Persian and Arabic), as jv's -é states the ngoko
   levels; the Turkic suffixes state none and constrain nothing, so a Persian noun takes -lar and -ni. Then the merge
   refuses aṭ-i, the rules explorer offers the ezafe only on the words that take it, and the composer needs no
   `attested` list: chg's `lexicalSwaps.attested` goes, and so does the key if no course still lists one. What 0175
   names `registers` and keys by `Polite` becomes a language's scopes over any lexical feature it lists (jv: Polite;
   chg: Stratum); the check is the same one. A bound lexeme's `on.has` could say the same for one value, but not for
   a set, and it would be a second way to state where a word may be said.
4. A stratum makes no paradigm cell and no card. Like a noun's own gender, it is never a token's choice, never a part a
   learner is credited for (ADR 0159: lexemes only), and it is shown only on the Data page and in the explorer.
5. Where it comes from: a glossary or dictionary that marks a word's origin, else a draft (`llm:`, REVIEW). Never
   guessed from spelling alone (Arabic letters in a Turkic word are common in chg's scribes).

## Consequences

- One mechanism for every rule of borrowed grammar, the speech levels' own; the composer and the explorer follow it
  with no change. ADR 0175's `registers` and `scopes` are generalised to name the feature they scope.
- The first data job is chg's nouns and adjectives (some hundreds of entries), mostly defaulted.
- Open: what a derivative's stratum is where its base and its affix differ (a Turkic suffix on a Persian noun). By §2
  it is the base's unless the derivative stores its own, which needs a source to say so.

## Amendment (the owner, 2026-12-22): marked or unmarked, no origins

"Don't worry about giving every N/Adj an origin. Let's go with a marked/unmarked approach, and rather than giving them
an origin, just have a mark for, e.g. ezafe-able (if it is indeed a class and not just a set of closed expressions)."

This replaces §1 to §3 and §5 where they store a stratum (Turkic, Persian, Arabic) and make it a scope. A word that
takes a rule of borrowed grammar is marked for that rule; every other word is unmarked, and the merge refuses it there.
Nothing says where a word came from. §4 stands (no cell, no card), and so does the end of `lexicalSwaps.attested`. The
Consequences' data job and open question about a derivative's stratum fall away.

Is the ezafe's host a class? The references say so, with a limit. It is rarely added to a Turkic word, while a Turkic
word as its second member is common (Eckmann 1966 §51, p. 103). It is widely used in poetry, but in prose mostly in
fixed phrases taken from Persian, or to give a certain sacredness (Schluessel 2018 §10.4). So the mark goes on words
with evidence, the course's own hosts first (REVIEW). Work: [#599](https://github.com/iwsfutcmd/nabu/issues/599).
