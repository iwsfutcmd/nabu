"""The compiler's lints (gameplan §7.5). Every lint has an id, a severity and a fixture in
pipeline/tests/fixtures/lints/<id>.yaml that makes it fire (tests/test_lints.py)."""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import Literal, NamedTuple

Severity = Literal["error", "warning", "info"]


class Loc(NamedTuple):
    file: str
    line: int


@dataclass(frozen=True)
class Lint:
    id: str
    severity: Severity
    stage: int
    description: str


_LINTS = [
    # 1 · parse
    Lint(
        "parse.schema",
        "error",
        1,
        "A course, a unit, its composed-review.yaml or its language's lexicon does not match "
        "its schema, or the lexicon is not there.",
    ),
    Lint(
        "parse.duplicate-id",
        "error",
        1,
        "Two units, nodes, sentences or letters of a course, or two lexemes of a lexicon, share "
        "an id.",
    ),
    Lint(
        "parse.token-lexemes",
        "error",
        1,
        "A token names its one lexeme and lists several, or has feature values and no lexeme to "
        "have them: it names one, or lists them.",
    ),
    Lint(
        "parse.token-relation",
        "error",
        1,
        "A token's relation does not hold together: a head with no relation or the other way "
        "round, a number out of order, or a head the form does not number.",
    ),
    Lint(
        "parse.unknown-orthography",
        "error",
        1,
        "A form or drill names an orthography the course does not teach.",
    ),
    Lint(
        "parse.token-mismatch",
        "error",
        1,
        "Tokens do not spell out the form's text in order, or a word is left untokenized.",
    ),
    Lint(
        "parse.missing-asset",
        "error",
        1,
        "An asset (a lexeme's picture) names a file that does not exist.",
    ),
    Lint(
        "lexicon.kind",
        "error",
        1,
        "A lexicon entry is not one kind of lexeme: it has a part of speech, or is a value head "
        "(`realises`), or a function head (`head`), one of the three (ADR 0145). A word of its own "
        "that merges onto a host (`on`: a clitic) may have a part of speech and `realises` both "
        "(ADR 0166).",
    ),
    Lint(
        "lexicon.form",
        "error",
        1,
        "A form of an entry says nothing of how it is written, or is listed with no statement "
        "that the language has no rule for it (ADR 0145).",
    ),
    Lint(
        "lexicon.undeclared",
        "error",
        1,
        "A feature value, a class, a variety or a register is named that the language does not "
        "declare (lexicons/<lang>/language.yaml).",
    ),
    Lint(
        "course.situation",
        "error",
        1,
        "A situation (course.yaml `situations`, ADR 0175) calls for a register the course does not "
        "teach, or a unit's `registerPrompt` names situations where the course has none.",
    ),
    Lint(
        "lexicon.part",
        "error",
        1,
        "A lexeme is made of a lexeme that is not in the lexicon (ADR 0163, 0170: the glossary "
        "lists what a word is made of).",
    ),
    Lint(
        "lexicon.classifier",
        "error",
        1,
        "A noun takes a classifier (`classifiers`, government by lexeme: #97) that is not in the "
        "lexicon.",
    ),
    Lint(
        "lexeme.derivable",
        "warning",
        1,
        "A composite lexeme (ADR 0170: a tuple of lexemes merged) stores a field its parts give "
        "(its form, its part of speech from its head's `makes`, a feature its head `sets`): store "
        "as little as we can, derive as much as we can, so it comes out.",
    ),
    Lint(
        "lexeme.override",
        "info",
        1,
        "A composite lexeme stores a field that differs from what its parts give (ADR 0170): the "
        "stored one stands, and a reviewer decides whether the word has drifted from its parts or "
        "the parts are wrong.",
    ),
    Lint(
        "lexeme.head-takes",
        "error",
        1,
        "A composite's base is of a category (or a root) its head does not take, or its vowels "
        "are another Form's (ADR 0170: `head.takes`, a Form's vowels' `form`).",
    ),
    Lint(
        "lexeme.underivable",
        "error",
        1,
        "A composite stores no form or part of speech and its parts give none (ADR 0170): a "
        "compound with no head, two heads or two sets of vowels, a Form over a word.",
    ),
    Lint(
        "lexicon.redundant",
        "error",
        1,
        "A lexicon entry stores what the language already gives it: a lexical feature a default "
        "gives, a value on a feature its tokens choose, a citation that is its category's, a "
        "form in its citation cell spelled as its lemma, or a spelling its form gives (store as "
        "little as we can, derive as much as we can; `nabu forms prune` removes the spellings).",
    ),
    Lint(
        "lexicon.order",
        "error",
        1,
        "A lexicon is not sorted by id: an entry's place never moves, so a diff shows only what "
        "changed.",
    ),
    Lint(
        "course.names",
        "warning",
        1,
        "The course has no name in a support language, or names an orthography it does not teach"
        " (ADR 0109).",
    ),
    # 2 · text hygiene
    Lint("text.not-nfc", "error", 2, "A string is not in NFC."),
    Lint(
        "text.invisible",
        "error",
        2,
        "Stray bidi control, BOM or zero-width character the profile does not allow.",
    ),
    Lint("text.splits-grapheme", "error", 2, "A token boundary falls inside a grapheme cluster."),
    Lint("text.script-audit", "error", 2, "A character outside the orthography's CLDR exemplars."),
    Lint(
        "text.punctuation-audit",
        "warning",
        2,
        "Punctuation from another writing system (e.g. ? instead of ؟).",
    ),
    Lint(
        "text.mixed-script",
        "error",
        2,
        "A word mixes scripts (UTS #39 confusables, e.g. Latin a in Cyrillic).",
    ),
    Lint(
        "text.word-mark",
        "error",
        2,
        "In an orthography that marks words in its source (a profile's `segmentation.wordMark`, "
        "ADR 0174: U+200B between Javanese words), a mark that does not stand alone between two "
        "words, or two words that meet with no mark between them.",
    ),
    Lint(
        "text.non-canonical",
        "warning",
        2,
        "Content uses a character its own profile folds away (Arabic ي in Persian, ' for ʻ), "
        "or a presentation form (a ligature, an Arabic positional form) for what it stands for.",
    ),
    # 3 · enrichment
    Lint(
        "enrich.missing-reading",
        "error",
        3,
        "A word has no pinned reading for a ruby layer and the analyzer cannot supply one.",
    ),
    Lint(
        "enrich.reading-mismatch",
        "warning",
        3,
        "The analyzer disagrees with a pinned reading (pinned wins).",
    ),
    Lint(
        "enrich.ruby-unaligned",
        "error",
        3,
        "A reading's syllables do not line up with the word's characters.",
    ),
    Lint(
        "reading.inconsistent",
        "error",
        3,
        "Words annotated alike (spelling, lexemes, the values chosen on each) read two ways, in a "
        "course that has switched the check on (`consistentReadings`, ADR 0135).",
    ),
    Lint(
        "reading.inconsistent-pending",
        "warning",
        3,
        "Words annotated alike read two ways, in a course that has not switched the check on yet "
        "(ADR 0135): annotate what tells them apart, or mark a free variant `readingVariant`.",
    ),
    Lint(
        "reading.bound",
        "error",
        3,
        "A reading marks its word bound to the next (the scheme's `bound`: the Tiberian reading's "
        "final hyphen) where the text does not bind it, or does not where it does (ADR 0135).",
    ),
    Lint(
        "reading.spelling",
        "error",
        3,
        "A reading does not spell its word, in a scheme whose readings do (Attic: the reading "
        "without its vowel lengths, ADR 0135).",
    ),
    Lint(
        "projection.unaccounted",
        "warning",
        3,
        "A token's pinned reading, in a scheme stated `of` its orthography (ADR 0148), is one its "
        "statement cannot relate to the token's spelling (`reading-spells`): a reading or a "
        "correspondence for a reviewer to look at. The review list; it never fails a build.",
    ),
    Lint(
        "form.projection",
        "warning",
        3,
        "A lexeme's stored lexical form (or an allomorph's) does not spell, by an orthography's "
        "`spell` statement, as the lexicon's first spelling there nor as one of the statement's "
        "free alternatives; or its vocalization layer's spelling is not the course's vocalization "
        "of that spelling (docs/rules-design.md, stage 1). A form, a spelling or a rule for a "
        "reviewer to look at: never mended by changing one to fit. A verb's radicals are checked "
        "in its citation cell (its own `citation`, else its category's), as the rules realise it.",
    ),
    Lint(
        "form.unaccounted",
        "error",
        3,
        "A token of the course, in a language with realisation rules, is written otherwise than "
        "the rules give: its lexemes realised in the values chosen on each (an uninflected word in "
        "its citation cell; forms that pin spellings only passed over), then spelled by its "
        "orthography's `spell` statement, is neither what the course writes there nor a free "
        "alternative of it, nor the course's vowel marks for it; and no pinned or listed form of "
        "its lexeme gives it (docs/rules-design.md, stage 3). Settle it: the rule, a listed form "
        "with its statement, the course's minority spelling, or a pinned form (rule debt); never a "
        "rule bent to fit one token.",
    ),
    Lint(
        "form.reading",
        "warning",
        3,
        "A token's pinned reading, in a scheme whose `latin` orthography states `spell` (chg's "
        "Schluessel: the lexical form is his reading with signs for what only the Arabic writes), "
        "is not what the token's form spells there, nor a free alternative of it, though the form "
        "spells the token's own text: the reading, the form or the Latin statement for a reviewer "
        "to look at (docs/rules/chg.md); never a rule bent to fit one token.",
    ),
    Lint(
        "form.incomplete",
        "error",
        3,
        "In a language that merges lexemes (its `requires`), a token leaves a requirement unmet: a "
        "feature its base's category, its own entry or one of its lexemes requires that no lexeme "
        "of it brings, or a value a lexeme's `on` waits for (ADR 0158: core's `missing`). A token "
        "of one lexeme is held to it as any other (es hora, a noun, with no number). A phrase is "
        "asked as a whole: what its category requires, brought by any of its words (tener que: "
        "tener's person; olla de presión: the number on olla); a phrase of a category that "
        "requires nothing is a formula and not asked (por favor). List the lexemes that bring "
        "it, or, for a word that never inflects, give its entry `requires: []`.",
    ),
    Lint(
        "form.pinned-differs",
        "error",
        3,
        "A pinned form of a lexeme pins a spelling that no token of the course writes of that "
        "lexeme in a cell with the form's values (letters compared without the vowel marks the "
        "orthography may leave out): a copy of the course that no longer is one "
        "(docs/rules-design.md, section 5).",
    ),
    Lint(
        "form.redundant",
        "warning",
        3,
        "A pinned form whose cell the rules give, with every pinned form passed over, in each "
        "spelling it pins: it can go (`nabu forms prune <lexicon>`; docs/rules-design.md, "
        "section 5).",
    ),
    Lint(
        "form.spelling-script",
        "warning",
        3,
        "A paradigm's form (docs/rules-design.md, stage 4) whose spelling has characters outside "
        "its orthography's script, as the script audit has it: not shipped (null in the paradigm, "
        "left out of `regularised`). A `spell` rule or a realisation rule is missing.",
    ),
    Lint(
        "form.rule-debt",
        "info",
        3,
        "The pinned forms a language with realisation rules keeps: forms its rules do not give yet "
        "(ADR 0145: stored and checked, never counted, never a learner's part), counted per "
        "language with the lexemes that keep them.",
    ),
    Lint(
        "enrich.transliteration-mismatch",
        "error",
        3,
        "A pinned form differs from what the profile's `transliterate` makes of the other "
        "orthography's text: the target's own `spell` statement (uz-Cyrl from uz-Latn), a CLDR "
        "transform, the Jyutping its characters' readings give (yue) or the sitelen pona "
        "spelling (tok).",
    ),
    # 4 · drills
    Lint(
        "drills.rbnf-unavailable",
        "warning",
        4,
        "ICU has no RBNF spellout for this language; the drill is skipped.",
    ),
    # 5 · curriculum
    Lint(
        "curriculum.unknown",
        "error",
        5,
        "A node, a sentence or a story names a lexeme its language's lexicon does not have, a "
        "feature value it does not declare, a rule it does not name, or a letter no unit lists.",
    ),
    Lint(
        "curriculum.unknown-node",
        "error",
        5,
        "A sentence or script track names a node that does not exist.",
    ),
    Lint(
        "curriculum.never-introduced",
        "error",
        5,
        "A sentence writes a lexeme or names a rule that no node introduces.",
    ),
    Lint(
        "curriculum.feature-value",
        "error",
        5,
        "In a language that merges lexemes, a node introduces a feature value: what is learned is"
        " lexemes (ADR 0159), and values only say what merges with what. Introduce the lexeme that"
        " brings it.",
    ),
    Lint(
        "register.scope",
        "error",
        3,
        "Where a language says where its words are said (`scopes`, ADR 0175), a sentence or story "
        "line writes a lexeme said outside a register it is in: aku in a krama sentence, nedha in "
        "a ngoko one. A sentence is in the registers its tags name, a line in its `register`; "
        "untagged, in every register the course teaches.",
    ),
    Lint(
        "token.chosen-value",
        "error",
        3,
        "In a language that merges lexemes, a lexeme of a token (its base, or a word of its own"
        " written onto it: bar's clitic 's, mr's genitive -चा) chooses a value that a bound lexeme"
        " of the language brings onto its part of speech: list that lexeme in the token instead"
        " (ADR 0158), after the word it merges onto. A pronoun is asked like any word (the owner,"
        " 2026-12-08). Values its entry chooses or has of itself, a lexeme merged onto the same"
        " word brings, a demonstrative's and a phrase lexeme's are not asked about.",
    ),
    Lint(
        "curriculum.introduced-late",
        "error",
        5,
        "A sentence writes a lexeme or names a rule that only a later node introduces.",
    ),
    Lint(
        "curriculum.i-plus-one",
        "error",
        5,
        "A sentence brings in more new lexemes, feature values and rules than the course allows "
        "(default 1).",
    ),
    Lint(
        "gate.new-part",
        "error",
        5,
        "A gate sentence (ADR 0173) uses something no lesson sentence of its track uses by its "
        "node: a gate tests what was taught, and teaches nothing.",
    ),
    Lint(
        "gate.seen",
        "error",
        5,
        "A gate sentence (ADR 0173) says what a lesson sentence, a story line, a composed "
        "sentence or another gate says: the same lexemes in the same order in some orthography. "
        "A gate is a sentence the learner has never seen.",
    ),
    Lint(
        "gate.missing",
        "warning",
        5,
        "In a course with gate sentences (ADR 0173), a target of a track's first pool (a rule's "
        "atom, a bound lexeme, a closed-class lexeme) cannot have a gate sentence of its own for "
        "each direction its facets ask, one that asks production: a passed gate shows its "
        "sentence, so a sentence serves one gate (a matching over the pool).",
    ),
    Lint(
        "gate.circular",
        "info",
        5,
        "A target none of whose gates can open while every other part must be learned (ADR 0173 "
        "§6): each holds a part whose gates hold the target. Those parts may stand at ready; a "
        "sentence that breaks the cycle is better.",
    ),
    Lint(
        "gate.unheard",
        "warning",
        5,
        "A closed lexeme a track gates that a clip on another track says but none on its own "
        "(#205): its listening is asked, so on this track it never shows known and its gates "
        "never open. Give the track's sentences their clips.",
    ),
    Lint(
        "curriculum.unused",
        "warning",
        5,
        "A node introduces a lexeme, a feature value or a rule that no sentence uses.",
    ),
    Lint(
        "track.script-node",
        "error",
        5,
        "A unit of a track other than the main one has a script node: the script row is one row "
        "beside every track (ADR 0162), so its nodes are the main track's.",
    ),
    Lint(
        "track.phase",
        "error",
        5,
        "A unit has a `phase` but is on no closed-first track, or a closed-first track has no "
        "closed phase (its first unit is of the vocabulary phase) (ADR 0162).",
    ),
    Lint(
        "track.no-closed-classes",
        "error",
        5,
        "A course has a closed-first track, and its language's language.yaml states no `closed` "
        "(ADR 0162).",
    ),
    Lint(
        "track.closed-late",
        "error",
        5,
        "A closed-first track first introduces a closed lexeme in its vocabulary phase (ADR 0162).",
    ),
    Lint(
        "track.closed-untaught",
        "warning",
        5,
        "A closed lexeme of the language's lexicon that a closed-first track never introduces "
        "(ADR 0162): the track teaches every closed lexeme, but for one that stands inside a "
        "composite the track introduces (ADR 0170), taught through it.",
    ),
    Lint(
        "track.open-lexeme",
        "info",
        5,
        "An open lexeme a closed-first track introduces in its closed phase (ADR 0162): the open "
        "budget, one line a lexeme, for a reviewer to read.",
    ),
    Lint(
        "curriculum.one-gender",
        "warning",
        5,
        "Sentences tag a man speaking (or a man spoken to) and never a woman, or the other way"
        " round (ADR 0075).",
    ),
    # 6 · grading
    Lint("grading.accept-syntax", "error", 6, "An accept set does not parse (§7.4)."),
    Lint("grading.blowup", "warning", 6, "An accept set expands to too many answers."),
    Lint("grading.duplicate", "warning", 6, "Two alternatives are identical after normalization."),
    Lint(
        "grading.canonical-missing",
        "error",
        6,
        "The sentence itself is not accepted by its reverse set.",
    ),
    Lint(
        "grading.variant-missing",
        "error",
        6,
        "A sentence's reverse set does not take a variant its subject rules allow: the subject"
        " left out, an ending left unmarked (language.yaml `drop`, `unmarked`; ADR 0085).",
    ),
    Lint(
        "grading.missing-reverse",
        "error",
        6,
        "A production sentence has no reverse accept set in some orthography.",
    ),
    # stories (Phase 6)
    Lint(
        "story.node",
        "error",
        5,
        "A story's node is missing or not of kind story, a story node has no story, or two "
        "stories share a node.",
    ),
    Lint(
        "story.missing-form",
        "error",
        1,
        "A story line, name, title or question lacks an orthography or support language.",
    ),
    Lint("story.speaker", "error", 1, "A line's speaker is not one of the story's characters."),
    Lint(
        "story.source-license",
        "error",
        1,
        "A story, or a line of one, names the text it is quoted from (`source`) but no license "
        "(issue #16): it would ship under the course's license, which is not the text's.",
    ),
    Lint(
        "story.ahead",
        "warning",
        5,
        "A story writes a lexeme or names a rule that a later node introduces (it is glossed, but "
        "not yet taught).",
    ),
    Lint(
        "story.question",
        "error",
        6,
        "A question cannot be answered as written: an answer out of range, options that read "
        "the same, a gap that is not exactly one word, a distractor without a form or that "
        "reads like the answer, or a line with one tile to arrange.",
    ),
    Lint(
        "story.distractor-form",
        "error",
        6,
        "A story question's wrong option is not a word the course writes in its unit or an "
        "earlier one (ADR 0132): no word of the distractor's sense in the gap's form (asks word), "
        "or not two other forms of the gap's word (asks form).",
    ),
    Lint(
        "story.distractor-pos",
        "error",
        6,
        "A story word question offers a word of another part of speech or other UD features "
        "than the gap's (ADR 0132): grammar alone rules it out, so it asks less than it seems.",
    ),
    # roleplay scenario cards (Phase 8)
    Lint(
        "scenario.node",
        "error",
        5,
        "A roleplay scenario opens after a node that does not exist or is not a lesson or story.",
    ),
    Lint(
        "scenario.missing-text",
        "error",
        1,
        "A scenario's title, setting, character or goal lacks a support language.",
    ),
    # 2 · vowel marks (the course's vocalization, ADR 0053)
    Lint(
        "vocalization.mismatch",
        "error",
        2,
        "A vocalized form whose letters, without vowel marks, are not the word's.",
    ),
    Lint(
        "vocalization.ambiguous",
        "warning",
        2,
        "A word with several vocalizations and no `vocalized` of its own stays unmarked.",
    ),
    # 7 · glossary and segmentation simulation
    Lint(
        "lexeme.inflected-form",
        "error",
        7,
        "An entry stores a spelling the sentences write as a token of several lexemes: an entry "
        "is spelled as its lemma (ADR 0061). A spelling derived from its form is the lemma.",
    ),
    Lint(
        "lexeme.reading",
        "error",
        7,
        "An entry's own reading (`readings`, ADR 0117) is one no token gives its word, is for a "
        "first spelling of several words, or is in a scheme no orthography it is spelled in pins.",
    ),
    Lint(
        "glossary.dead-entry",
        "warning",
        7,
        "A glossary form is never reached by runtime longest-match segmentation.",
    ),
    Lint(
        "glossary.shadowed",
        "warning",
        7,
        "A word's own glossary entry loses to a longer overlapping entry.",
    ),
    Lint(
        "glossary.tile-split", "error", 7, "A word-bank tile boundary falls inside a runtime unit."
    ),
    Lint(
        "script.untaught-letter",
        "error",
        7,
        "An alphabet node's word uses a letter its track has not taught by then (ADR 0088).",
    ),
    Lint(
        "script.no-letter",
        "error",
        7,
        "A letter (`grapheme:`) whose first form has no letter, nor one letter carrying marks of "
        "the profile's mark set (a spacing breathing, a mark on nothing): it would be in every "
        "word (ADR 0124).",
    ),
    Lint(
        "script.no-reading-scheme",
        "error",
        7,
        "An alphabet node's orthography names no reading scheme with a Latin orthography for its "
        "track (its profile's `scriptTrack`, the scheme's `latin`), or that orthography has no "
        "profile (ADR 0133).",
    ),
    Lint(
        "script.missing-reading",
        "error",
        7,
        "An alphabet node's word whose lexeme has no reading pinned in the track's scheme: no "
        "sentence spells it, and its lexicon entry gives none (`readings`, ADR 0133).",
    ),
    Lint(
        "script.missing-form",
        "error",
        7,
        "A script track uses an item lacking its orthography: a convert track's sentence, or an "
        "alphabet node's word.",
    ),
    # 9 · packaging
    Lint(
        "package.license",
        "error",
        9,
        "A content item has no SPDX license (and the course gives none).",
    ),
    Lint("package.provenance", "error", 9, "A content item has no provenance."),
    Lint(
        "image.meanings",
        "error",
        9,
        "Two lexemes of the course share a picture and mean different things: a picture shows "
        "one meaning, so they must share a `concept`, or one's gloss be a sense of the other's "
        "(its gloss split on `;` and `,`).",
    ),
    Lint(
        "image.meanings-across",
        "warning",
        9,
        "A picture of the shared folder stands for more than one meaning across the courses that "
        "use it: no user's gloss is a sense of every other user's (courses/images/README.md).",
    ),
    # 9 · audio (committed clips, audio/index.yaml)
    Lint("audio.schema", "error", 9, "audio/index.yaml does not match schemas/audio-index."),
    Lint(
        "audio.missing-file", "error", 9, "A clip's file is missing or does not match its sha256."
    ),
    Lint(
        "audio.human-required",
        "error",
        9,
        "Synthesized audio in a course whose audio must be recorded by people.",
    ),
    Lint(
        "audio.unknown-item",
        "warning",
        9,
        "A clip for a sentence, a story line or a lexeme the course lacks.",
    ),
    Lint(
        "audio.stale",
        "warning",
        9,
        "A synthesized clip read something other than the voice reads now (a changed reading).",
    ),
    Lint(
        "audio.timings",
        "error",
        9,
        "Clip timings that do not fit the sentence's lexical tokens.",
    ),
    Lint(
        "audio.held-back",
        "info",
        9,
        "Clips that failed the round-trip check stay out of the bundle until reviewed.",
    ),
    Lint(
        "audio.unchecked",
        "info",
        9,
        "Synthesized clips that ship unheard: made with `generate --no-check`, never checked "
        "since.",
    ),
    Lint(
        "package.unreviewed-published",
        "error",
        9,
        "Published content without reviewedBy and reviewedAt.",
    ),
]
LINTS: dict[str, Lint] = {lint.id: lint for lint in _LINTS}


@dataclass(frozen=True)
class Diagnostic:
    lint: str
    message: str
    loc: Loc

    @property
    def severity(self) -> Severity:
        return LINTS[self.lint].severity

    def format(self) -> str:
        return f"{self.loc.file}:{self.loc.line}: {self.severity} {self.lint}: {self.message}"


@dataclass
class Diagnostics:
    items: list[Diagnostic] = field(default_factory=lambda: [])

    def report(self, lint: str, message: str, loc: Loc) -> None:
        if lint not in LINTS:
            raise KeyError(f"unregistered lint {lint}")
        self.items.append(Diagnostic(lint, message, loc))

    @property
    def errors(self) -> list[Diagnostic]:
        return [d for d in self.items if d.severity == "error"]

    def sorted(self) -> list[Diagnostic]:
        return sorted(self.items, key=lambda d: (d.loc.file, d.loc.line, d.lint, d.message))
