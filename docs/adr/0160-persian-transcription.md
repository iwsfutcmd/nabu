# 0160. A Latin transcription of Persian as ruby, with its stress, spelled from the lexical forms

- Status: Accepted (2026-11-29, the owner: "Ya that's good")
- Date: 2026-11-29
- Builds on [0109](0109-names-and-schemes-are-data.md) (reading schemes are data), [0129](0129-chaghatay-arabic-with-word-ruby.md)
  (a reading over the whole word, checked against the form), [0131](0131-readings-on-new-words.md) (readings on new
  words) and [0158](0158-morphology-is-merging-lexemes.md) (merging lexemes).
- The owner, 2026-11-29: "I do indeed want a romanized ruby as an option, so yeah with stress would be good"; then,
  asked: a scholarly transcription, the acute where the stress is not final, hyphens at clitics and prefixes, shown
  only.

## Context

The fa course writes Persian in its script, with vowel marks on new words (ADR 0053). Its lexical forms already hold
what a transcription needs: the short vowels, the silent letters, the shadda (packages/katantra/languages/fa/notes/rules.md). What they did not
hold is where a clitic joins: the realiser joined the ezafe, the indefinite -i and the possessives as it joins an
affix, with a `+` or, where the clitic begins with a carrier, with no boundary at all (کتابِ, ketāb + -e, came out
کِتابِ). Persian stress needs that line: a word is stressed on its last syllable, its clitics left out (ketāb-e,
ketāb-i "a book", beside ketābí "bookish"), and a verb on its first prefix (mí-ravam). The ezafe is also the thing a
learner most needs to see written, because the script leaves it out.

## Decision

1. **A clitic is marked in the lexicon** (`clitic: true`, schemas/lexicon.schema.json; the Leipzig Glossing Rules'
   `=`). @nabu/core's realiser joins one with a clitic boundary, `=`, and keeps each piece as it is (no carrier merged
   into the host, no sign of no vowel put on it). Patterns' `+` name it too; a spelling drops it as it drops `+`, or
   keeps it for its rules with `boundaries`. fa marks the ezafe, the indefinite and the possessives; no other language
   does yet, so no other course's realisations or bundles change.
2. **The transcription is a reading scheme** (`persian-transcription`) whose `latin` orthography, fa-Latn/transcription,
   writes a reading from a lexical form (`spell`), as chg's Schluessel does. It is a layer of fa-Arab/standard shown as
   ruby over the whole word, off until the learner turns it on, fading as the vowel marks do. It has no `answer`: no
   card offers, asks or grades it.
3. **What it writes** (profiles/fa-Latn.transcription.yaml; packages/katantra/languages/fa/notes/rules.md, "The transcription"): Tehran's vowels
   (a e o ā i u, ey), one Latin letter a sound (x š ž č ġ q, ʿ for ع; letters that say one sound share it), a hyphen
   for the half-space, after a verb's prefix and before a clitic, no capitals.
4. **The stress** is written with an acute only where it is not the word's last syllable before its clitics: a verb's
   first prefix, else its stem's last syllable before a person ending (by rule; Yousef 2018, 2.1.4), and the words
   whose own stress is not final, which carry U+0301 on the stressed vowel in their lexical forms (seven so far: bále,
   ámmā, lótfan, máʿmulan, kámi, bébaxšid, béfarmāyid). The Arabic spellings drop it.
5. **Readings are pinned on the tokens** and written from the forms by a command (`nabu readings <course> --scheme
   <id>`), never by hand; the compiler checks them against the forms (`form.reading`) and against each other
   (ADR 0135), so a change to a form or a rule makes a stale reading an error until the command runs again. A
   generated sentence (the numbers drill) writes no lexemes and has none.

## Consequences

- Every fa token carries a reading (1,700), and the bundle's lexicon entries take theirs from the tokens; fa's bundle
  changes, no other's. The golden fa session pins the new bundle's hash.
- Where the form cannot tell a consonant ی or و from a vowel (C + ی + ا: siyāh but daryā), the transcription guesses the
  common case and the form marks the other with a sign of no vowel (دَرْیا). A reviewer of a new word checks its
  transcription; `nabu readings` shows every change in the diff.
- The stress rule was checked against Yousef (2018, section 2.1.4) after acceptance: a verb's person endings leave the
  stress on the stem (ráftam), which the first build had final; bále and kámi are his. ámmā, lótfan, máʿmulan and the
  days of the week stay REVIEW. ق q and غ ġ stay apart (the owner, 2026-11-29: some dialects keep them apart).
- Not done: capitals for names (the spell cannot see a part of speech), the copula's -st hyphenated (budan is no
  clitic elsewhere), Dari or Early New Persian vowels (ē, ō), and a transcription a learner types.
