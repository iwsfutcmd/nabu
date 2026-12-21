"""The gate pool's builder (ADR 0173, issue #33): gate sentences written from spec lines of lexemes,
for any course. Each word goes through core (core-cli `realise-token`, `spell` into every
orthography of the course and into each ruby layer's answer orthography, `token-morphs`); a word the
course already writes with the same lexemes is copied as the course writes it (its readings and
pieces with it). A word is realised before the word after it (core's `next`: an allomorph's
`before`), and one core spells outside its orthography's script or with a joining carrier first
refuses its line, as the paradigms decline to ship it (issue #374). Each sentence is placed on its
track at the unit where a lesson has used every lexeme it writes and written every allomorph and
rule branch it takes, on that unit's last lesson (or, `at="node"`, on the node where the last of
them was first used), `gate: true`, with the author's provenance (status draft). `nabu gates build`
writes them, compiles the course and takes out again what the compiler refuses (`gate.new-part`,
`gate.seen`, any error at the sentence), then adds the variants the language's phrase rules give
(`nabu variants`). `nabu gates unwrite` takes an author's gate sentences out.

A spec file (UTF-8 text) holds header lines and sentence lines:

    # a comment (a whole line, or after " #")
    track: closed-first        # the track of the lines after it (default: main)
    unit: cv03                 # their unit (default: the first where all they need is taught)
    author: llm:...@gates-v1   # their provenance (or the command's --author)
    words | English | tags
    + words                    # another wording the sentence's reverse takes

A word is its lexemes joined by `+`, the base first, each `id` or `id@Feat=Val,Feat=Val` (values
the token chooses there), and may end in `~context`: the token's `context`, a sense the profile's
`writing.beside` may read (grc's existential ἔστι: `eimi+pres+3sg~existential`). Punctuation
(`. , ; : ? ! ¿ ¡` and quotes or brackets) stands apart or
at a word's start or end, as the spec's marks: each orthography writes them by its profile's
`writing` (none given: the mark itself). With no closing mark the sentence ends with `?` or `!`
where its English does, else `.`. Tags: `addressee=sg`, `speaker=f`, `address=polite` (persons),
`register=<id>` (one entry each).

How a sentence is written (`assemble`): words joined by the profile's `wordMark` or its
`writing.space` (a space unless it says otherwise), a written mark followed by that space, a
word joined to the next by the profile's `writing.joins`, the first word (and each after
`. ? !`) capitalised where the profile states a case locale and `writing.capitalise` is not
false (ICU's upper case in that locale; a word the course writes in the right case is copied as
written). The reverse set is the text and
each other wording, final punctuation left off, as the composer writes one; where the text
carries its vowel marks (hbo), the text's letters without them (issue #370). A reading marked
bound to the next word (tiberian's final "-") follows the sentence: a word copied bound where no
maqaf follows is read as the course reads it unbound, else as the scheme's `drafted` plug-in reads
its spelling, which also reads each new word (nabu.audio.pointing; a draft, REVIEW).

Where the profile states `writing.beside` (grc's sandhi), each word is then written as its
neighbours call for (`Words.sandhi`): of core's spellings of it, the one taking the `beside`
variations whose entries hold there; a word the course writes so is copied, else made afresh.
A variation whose entry is `optional` (grc's elision) is written, and the reverse set also takes
the line written without it (ἀλλὰ ἐγώ beside ἀλλ’ ἐγώ). A new word's readings in a scheme the
course's tokens pin that states its own `spell` (grc's attic) are spelled by it (core-cli `spell`
with `scheme`), taking the same variations.
"""

from __future__ import annotations

import copy
import re
import unicodedata
from collections import Counter
from collections.abc import Callable, Iterable, Mapping, Sequence
from dataclasses import dataclass, field
from pathlib import Path
from typing import TYPE_CHECKING, Any, cast

import regex
import yaml

from nabu import yamlio
from nabu.compose import beside_ids, lexeme_key
from nabu.forms import language_args
from nabu.lexicon import LEXEME, Language
from nabu.paradigms import is_zero
from nabu.schemes import plugins, schemes
from nabu.yamlio import Flow, FlowList

if TYPE_CHECKING:
    from nabu.atoms import Report
    from nabu.compiler.build import Compiled
    from nabu.corecli import CoreCli
    from nabu.schema.models import BesideWriting, OrthographyProfile

MAIN = "main"
#: Opening and closing marks a spec may write (beside quotes and brackets, by category).
SPEC_MARKS = frozenset(".,;:?!¿¡…")
#: Marks after which the next word opens a sentence.
STOPS = frozenset(".?!")
PERSONS = ("speaker", "addressee", "address")
#: The ids `- id: s.<unit>.<n>` the unit files give their sentences.
_ID = re.compile(r"^- id: (s\.[^.\s]+)\.(\d+)$", re.M)


class SpecError(ValueError):
    pass


def is_mark(c: str) -> bool:
    return c in SPEC_MARKS or unicodedata.category(c) in ("Ps", "Pe", "Pi", "Pf")


# --------------------------------------------------------------------------- the spec


@dataclass
class Word:
    lexemes: list[dict[str, Any]]
    #: The spec's marks before and after it.
    opening: str = ""
    closing: str = ""
    #: The token's `context` (`word~context`): a sense `writing.beside` may read (grc's
    #: existential ἔστι), written on the token.
    context: str | None = None


@dataclass
class SpecLine:
    line: int
    words: list[Word]
    english: str
    tags: list[dict[str, Any]]
    track: str
    unit: str | None
    author: str | None
    #: Other wordings the reverse set takes.
    others: list[list[Word]] = field(default_factory=lambda: [])


def parse_lexemes(word: str) -> list[dict[str, Any]]:
    """`base+affix@Feat=Val,...` as core-cli's lexemes, the first the base."""
    out: list[dict[str, Any]] = []
    for i, piece in enumerate(word.split("+")):
        ident, _, values = piece.partition("@")
        if not ident:
            raise SpecError(f"an empty lexeme in {word!r}")
        d: dict[str, Any] = {"lexeme": LEXEME + ident}
        if i == 0:
            d["base"] = True
        if values:
            pairs = [v.split("=", 1) for v in values.split(",")]
            if any(len(p) != 2 or not p[0] or not p[1] for p in pairs):
                raise SpecError(f"values in {word!r} are not Feat=Val,...")
            d["feats"] = dict(cast(list[tuple[str, str]], [tuple(p) for p in pairs]))
        out.append(d)
    return out


def parse_words(text: str) -> list[Word]:
    """A line's words, each with the marks before and after it."""
    words: list[Word] = []
    pending = ""
    for piece in text.split():
        start = 0
        while start < len(piece) and is_mark(piece[start]):
            start += 1
        end = len(piece)
        while end > start and is_mark(piece[end - 1]):
            end -= 1
        core, before, after = piece[start:end], piece[:start], piece[end:]
        if not core:
            # Marks alone: closing the word before (opening the next where none stands before).
            if words and not pending:
                words[-1].closing += piece
            else:
                pending += piece
            continue
        core, tilde, context = core.partition("~")
        if tilde and not re.fullmatch(r"[a-z][a-z-]*", context):
            raise SpecError(f"a word's context is lower-case letters and hyphens: {piece!r}")
        words.append(
            Word(
                parse_lexemes(core),
                opening=pending + before,
                closing=after,
                context=context or None,
            )
        )
        pending = ""
    if pending:
        if not words:
            raise SpecError("no words")
        words[-1].closing += pending
    if not words:
        raise SpecError("no words")
    return words


def parse_tags(text: str) -> list[dict[str, Any]]:
    persons: dict[str, str] = {}
    out: list[dict[str, Any]] = []
    for item in text.split():
        key, sep, value = item.partition("=")
        if not sep or not value:
            raise SpecError(f"a tag is key=value: {item!r}")
        if key in PERSONS:
            persons[key] = value
        elif key == "register":
            out.append({"register": value})
        else:
            raise SpecError(f"unknown tag {key!r} (speaker, addressee, address, register)")
    return ([{"persons": persons}] if persons else []) + out


def parse_spec(text: str) -> list[SpecLine]:
    """Every sentence of a spec file (SpecError, with its line, for one it cannot read)."""
    out: list[SpecLine] = []
    track, unit, author = MAIN, None, None
    for n, raw in enumerate(text.splitlines(), 1):
        line = raw.strip()
        if line.startswith("#"):
            continue
        line = line.split(" #", 1)[0].strip()
        if not line:
            continue
        try:
            header = re.fullmatch(r"(track|unit|author):\s*(\S*)", line)
            if header:
                key, value = header.group(1), header.group(2) or None
                if key == "track":
                    track = value or MAIN
                elif key == "unit":
                    unit = value if value != "-" else None
                else:
                    author = value
                continue
            if line.startswith("+ "):
                if not out:
                    raise SpecError("another wording before any sentence")
                out[-1].others.append(parse_words(line[2:]))
                continue
            bits = line.split(" | ")
            if len(bits) < 2:
                raise SpecError("a sentence is `words | English` or `words | English | tags`")
            tagged = len(bits) > 2 and all("=" in x for x in bits[-1].split())
            words = parse_words(bits[0])
            english = " | ".join(bits[1:-1] if tagged else bits[1:]).strip()
            if not english:
                raise SpecError("no English")
            if not words[-1].closing:
                words[-1].closing = english[-1] if english[-1] in "?!" else "."
            tags = parse_tags(bits[-1]) if tagged else []
            out.append(SpecLine(n, words, english, tags, track, unit, author))
        except SpecError as e:
            raise SpecError(f"line {n}: {e}") from None
    return out


# --------------------------------------------------------------------------- writing a sentence


def _upper_first(word: str, locale: str) -> str:
    """`word` with its first letter in upper case, as ICU writes it in `locale`."""
    import icu  # pyright: ignore[reportMissingTypeStubs]

    if not word:
        return word
    first = str(icu.UnicodeString(word[0]).toUpper(icu.Locale(locale)))  # pyright: ignore
    return first + word[1:]


def case_locale(profile: OrthographyProfile) -> str | None:
    """The locale the orthography's case is in, where it has case and capitalises a sentence
    (`writing.capitalise`)."""
    if profile.writing is not None and profile.writing.capitalise is False:
        return None
    case = profile.match.case if profile.match is not None else None
    return None if case is None or isinstance(case, str) else str(case.locale)


def word_mark(profile: OrthographyProfile) -> str:
    mark = profile.segmentation.wordMark
    return space(profile) if mark is None else str(getattr(mark, "value", mark))


def space(profile: OrthographyProfile) -> str:
    """What the orthography writes between two words and after a written mark (`writing.space`:
    nothing in a script written without spaces), else a space."""
    written = profile.writing.space if profile.writing is not None else None
    return " " if written is None else str(getattr(written, "value", written))


def write_mark(profile: OrthographyProfile, mark: str, before: str) -> tuple[str, str | None]:
    """What the orthography writes for one of the spec's marks after the word `before`, and what
    it writes at that word's end where the mark is written as nothing."""
    writing = profile.writing
    for rule in writing.punctuation or [] if writing is not None else []:
        if mark in rule.marks and (rule.after is None or before[-1:] in rule.after):
            return rule.write, rule.join
    return mark, None


def joined(profile: OrthographyProfile, before: str, after: str) -> str | None:
    writing = profile.writing
    for join in writing.joins or [] if writing is not None else []:
        if re.search(join.before, before) and re.search(join.after, after):
            return join.insert
    return None


def bound(profile: OrthographyProfile, tail: str) -> bool:
    """Whether a join written at a word's end binds it to the next with no word mark between
    (`bound`: hbo's maqaf)."""
    writing = profile.writing
    return bool(tail) and any(
        j.insert == tail and j.bound for j in (writing.joins or [] if writing is not None else [])
    )


def trailing_joins(profile: OrthographyProfile) -> str:
    """The characters `writing` may put at a word's end (taken off a word copied from the
    course, whose next word was another)."""
    writing = profile.writing
    if writing is None:
        return ""
    return "".join(
        [r.join for r in writing.punctuation or [] if r.join]
        + [j.insert for j in writing.joins or []]
    )


@dataclass
class Written:
    text: str
    #: Each word's surface as written there (a join at its end), and whether it was capitalised.
    surfaces: list[str]
    capitalised: list[bool]
    #: What was written at each word's end (a join).
    tails: list[str]
    #: What binds each word to the next outside both tokens (hbo's maqaf), else "".
    binds: list[str] = field(default_factory=lambda: [])


def assemble(
    profile: OrthographyProfile, words: Sequence[Word], surfaces: Sequence[str]
) -> Written:
    """A sentence in `profile`'s orthography from its words' surfaces and the spec's marks."""
    locale = case_locale(profile)
    out: list[str] = []
    caps: list[bool] = []
    tails: list[str] = []
    binds: list[str] = []
    openings: list[str] = []
    closings: list[str] = []
    opens = True
    for i, (w, s) in enumerate(zip(words, surfaces, strict=True)):
        before = out[-1] if out else ""
        if opens and locale is not None:
            up = _upper_first(s, locale)
            caps.append(up != s)
            s = up
        else:
            caps.append(False)
        openings.append("".join(write_mark(profile, m, before)[0] for m in w.opening))
        closing = ""
        join: str | None = None
        for m in w.closing:
            written, j = write_mark(profile, m, s)
            closing += written
            if not written and j is not None:
                join = j
        closings.append(closing)
        tail = ""
        if i + 1 < len(surfaces):
            if w.closing and not closing:
                tail = join or ""
            elif not w.closing and not words[i + 1].opening:
                tail = joined(profile, s, surfaces[i + 1]) or ""
        if bound(profile, tail):
            # A join that binds the words (hbo's maqaf) stands between them, outside both tokens.
            binds.append(tail)
            tail = ""
        else:
            binds.append("")
        tails.append(tail)
        out.append(s + tail)
        opens = any(m in STOPS for m in w.closing)
    mark = word_mark(profile)
    text = ""
    for i, s in enumerate(out):
        if i:
            if closings[i - 1] or openings[i]:
                text += space(profile)
            else:
                text += binds[i - 1] or mark
        text += openings[i] + s + closings[i]
    return Written(text, out, caps, tails, binds)


def unmarked(profile: OrthographyProfile, text: str) -> str:
    """`text` without the marks the orthography's grading ignores (`match.marks.set`: hbo's
    points), or as it is where it states none."""
    marks = profile.match.marks if profile.match is not None else None
    if marks is None:
        return text
    return unicodedata.normalize(
        "NFC", regex.sub(str(marks.set), "", unicodedata.normalize("NFD", text))
    )


def reversed_line(
    profile: OrthographyProfile,
    orth: str,
    words: Sequence[Word],
    tokens: Sequence[Token],
    unvaried: bool = False,
) -> str:
    """A wording as a reverse set writes it: where the course's text carries its vowel marks
    (hbo), each word as its text writes it, without them (issue #370: the text's letters, never
    the plain spelling core gives, which may write a vowel letter the text leaves out). With
    `unvaried`, each word that took an `optional` sandhi variation written without it (grc's
    elision: ἀλλὰ for ἀλλ’, #339)."""

    def surface(t: Token) -> str:
        if unvaried and orth in t.unvaried:
            return t.unvaried[orth]
        written = str(t.by_orth[orth]["surface"])
        return unmarked(profile, written) if orth in t.plain else written

    return assemble(profile, words, [surface(t) for t in tokens]).text


def unpunctuated(text: str) -> str:
    """A text with its final punctuation left off, as reverse sets write it, and an opening mark
    (Spanish ¡ ¿, category Po) too; quotes and brackets that open it stay."""
    while text and unicodedata.category(text[0]) == "Po":
        text = text[1:]
    while text and (
        unicodedata.category(text[-1]).startswith("P") or text[-1].isspace() or text[-1] == "\u200b"
    ):
        text = text[:-1]
    return text


# --------------------------------------------------------------------------- words through core


@dataclass
class Token:
    """One word of a sentence, per orthography."""

    #: Orthography → the token as a unit file writes it (before its sentence's case and joins).
    by_orth: dict[str, dict[str, Any]]
    atoms: list[str]
    lexemes: list[str]
    #: Orthography → whether the token was copied from the course.
    copied: dict[str, bool]
    #: Orthography → the word without its vowel marks, where the course's text carries them
    #: (hbo): what its reverse sets write.
    plain: dict[str, str] = field(default_factory=lambda: {})
    #: Orthography → the word as core spells it (where it spells it): which of the course's
    #: spellings a copy keeps where the course writes the lexemes more than one way.
    spelled: dict[str, str] = field(default_factory=lambda: {})
    #: The (orthography, lexeme key) the copy was looked up by.
    key: tuple[str, ...] = ()
    #: Whether the word is enclitic (the lexicon's `enclitic`, on its base or the form it takes).
    enclitic: bool = False
    #: Orthography → core's spelling of the word with its free and `beside` alternatives (`spell`);
    #: orthography → scheme → the same of its reading in a scheme that states `spell`.
    spellings: dict[str, dict[str, Any]] = field(default_factory=lambda: {})
    reading_spellings: dict[str, dict[str, dict[str, Any]]] = field(default_factory=lambda: {})
    #: What core realised (its lexemes as listed, its form, its result): to write it again.
    made: tuple[list[dict[str, Any]], str, dict[str, Any]] | None = None
    #: Orthography → the word written without the `optional` sandhi variations it took there
    #: (grc's elision): what its reverse set also takes.
    unvaried: dict[str, str] = field(default_factory=lambda: {})


@dataclass
class Course:
    """What the builder reads of a course."""

    path: Path
    #: Unit id → its file; unit id → its track.
    files: dict[str, Path]
    tracks: dict[str, str]
    orthographies: list[str]
    support: str
    #: (orthography, lexeme key) → the course's tokens for those lexemes, in course order.
    known: dict[tuple[str, tuple[str, ...]], list[dict[str, Any]]]
    #: Orthographies whose reverse sets keep a sentence's final mark, as most of the course's do.
    keeps_marks: set[str] = field(default_factory=lambda: set())
    #: Beside `known`, in its order: the surface of the word after each token in its sentence
    #: (None at a sentence's end), which says which spelling a variant takes there (sk z, zo).
    following: dict[tuple[str, tuple[str, ...]], list[str | None]] = field(
        default_factory=lambda: {}
    )
    #: (orthography, lexeme) for each lexeme a token of the course writes alone (with nothing
    #: but zeros beside it), and for each it writes before its token's base.
    alone: set[tuple[str, str]] = field(default_factory=lambda: set())
    before: set[tuple[str, str]] = field(default_factory=lambda: set())


def _introduced(path: Path) -> dict[str, str]:
    """Each lexeme a node of the unit file introduces, with the node."""
    data = cast(dict[str, Any], yaml.safe_load(path.read_text(encoding="utf-8")) or {})
    return {
        str(x): str(n["id"])
        for n in cast(list[dict[str, Any]], data.get("nodes") or [])
        for x in cast(list[Any], n.get("introduces") or [])
    }


def _node_order(path: Path) -> list[str]:
    """The unit file's node ids, in order."""
    data = cast(dict[str, Any], yaml.safe_load(path.read_text(encoding="utf-8")) or {})
    return [str(n["id"]) for n in cast(list[dict[str, Any]], data.get("nodes") or [])]


def unit_files(path: Path) -> list[tuple[str, Path]]:
    """Each unit file course.yaml lists, with its track, in the course's order."""
    doc = cast(dict[str, Any], yaml.safe_load((path / "course.yaml").read_text(encoding="utf-8")))
    listed = [(MAIN, path / str(u)) for u in cast(list[Any], doc.get("units") or [])]
    for t in cast(list[dict[str, Any]], doc.get("tracks") or []):
        listed += [(str(t["id"]), path / str(u)) for u in cast(list[Any], t.get("units") or [])]
    return listed


def read_course(
    path: Path, compiled: Compiled, profiles: Mapping[str, OrthographyProfile]
) -> Course:
    files: dict[str, Path] = {}
    tracks: dict[str, str] = {}
    known: dict[tuple[str, tuple[str, ...]], list[dict[str, Any]]] = {}
    following: dict[tuple[str, tuple[str, ...]], list[str | None]] = {}
    alone: set[tuple[str, str]] = set()
    before: set[tuple[str, str]] = set()
    marks: dict[str, Counter[bool]] = {}
    orths = list(compiled.orthographies)
    for track, f in unit_files(path):
        unit = cast(dict[str, Any], yaml.safe_load(f.read_text(encoding="utf-8")))
        files[str(unit["id"])] = f
        tracks[str(unit["id"])] = track
        for s in cast(list[dict[str, Any]], unit.get("sentences") or []):
            for orth in orths:
                forms = cast(dict[str, Any], s.get("forms") or {})
                form = cast(dict[str, Any] | None, forms.get(orth))
                text = str((form or {}).get("text") or "")
                reverse = str((form or {}).get("reverse") or "").split("\n", 1)[0]
                if text and unicodedata.category(text[-1]).startswith("P") and reverse:
                    marks.setdefault(orth, Counter())[reverse.endswith(text[-1])] += 1
                tokens = cast(list[dict[str, Any]], (form or {}).get("tokens") or [])
                for i, t in enumerate(tokens):
                    written = t.get("lexemes") or (
                        [{"lexeme": t["lexeme"], "feats": t.get("feats")}]
                        if t.get("lexeme")
                        else []
                    )
                    if not written:
                        continue
                    key = lexeme_key(
                        [
                            {
                                "lexeme": LEXEME + str(x["lexeme"]).removeprefix(LEXEME),
                                "feats": x.get("feats"),
                            }
                            for x in written
                        ]
                    )
                    known.setdefault((orth, key), []).append(t)
                    ids = [LEXEME + str(x["lexeme"]).removeprefix(LEXEME) for x in written]
                    at = next((k for k, x in enumerate(written) if x.get("base")), None)
                    said = [x for x in ids if not _zero(compiled, x)]
                    if len(set(said)) == 1:
                        alone.add((orth, said[0]))
                    for x in ids[: at or 0]:
                        before.add((orth, x))
                    after = next(
                        (
                            str(n["surface"])
                            for n in tokens[i + 1 :]
                            if n.get("lexeme") or n.get("lexemes")
                        ),
                        None,
                    )
                    following.setdefault((orth, key), []).append(after)
    support = profiles[compiled.support[0]].lang.split("-")[0] if compiled.support else "en"
    keeps = {o for o, c in marks.items() if c[True] > c[False]}
    return Course(path, files, tracks, orths, support, known, keeps, following, alone, before)


def _zero(compiled: Compiled, lexeme: str) -> bool:
    lang = compiled.lang
    e = None if lang is None else lang.get(lexeme)
    return e is not None and is_zero(e)


class Words:
    """Each word of a spec through core, per orthography."""

    def __init__(
        self,
        cli: CoreCli,
        lang: Language,
        profiles: Mapping[str, OrthographyProfile],
        course: Course,
    ) -> None:
        self.cli = cli
        self.lang = lang
        self.profiles = profiles
        self.course = course
        self.args = language_args(lang)
        declared = lang.declared.notation
        self.notation: dict[str, Any] = (
            {"sets": {}}
            if declared is None
            else declared.model_dump(mode="json", by_alias=True, exclude_none=True)
        )
        #: Words of their own that merge (a part of speech and `on`: the ezafe), written '' where
        #: they write nothing, as the lessons write them.
        self.words = {
            str(e.id) for e in lang.lexicon.lexemes if e.pos is not None and e.on is not None
        }
        every = schemes()
        #: Orthography → its ruby layers' schemes (what a token keys its `readings` by), each
        #: with the orthography its reading is spelled in.
        self.layers: dict[str, list[tuple[str, str]]] = {}
        for orth in course.orthographies:
            out: list[tuple[str, str]] = []
            for layer in self.profiles[orth].annotations or []:
                sid = getattr(layer, "scheme", None)
                kind = str(
                    getattr(getattr(layer, "kind", None), "value", getattr(layer, "kind", ""))
                )
                scheme = every.get(str(sid)) if sid is not None else None
                if kind != "reading" or scheme is None:
                    continue
                if scheme.answer is not None:
                    out.append((str(sid), str(scheme.answer)))
                    continue
                # A scheme never typed (yue's `characters`, over Jyutping) is spelled in the
                # course orthography its layer's text is tagged as.
                tag = str(getattr(layer, "lang", "") or "")
                same = [o for o in course.orthographies if str(self.profiles[o].lang) == tag]
                if same:
                    out.append((str(sid), same[0]))
                    continue
                # A scheme spelled from the form by its `latin` orthography (fa's transcription,
                # which `nabu readings` pins the same way).
                latin = getattr(scheme, "latin", None)
                spelt = latin is not None and str(latin) in self.profiles
                if spelt and self.profiles[str(latin)].spell:
                    out.append((str(sid), str(latin)))
            self.layers[orth] = out
        #: Orthography → the schemes its tokens pin readings in (beside its layers') whose
        #: readings a scheme's own `spell` writes from the form (grc's attic: its vowel lengths).
        self.schemes: dict[str, list[str]] = {}
        self.drafted: dict[str, list[str]] = {}
        for orth in course.orthographies:
            pinned = {
                str(k)
                for (o, _), ts in course.known.items()
                if o == orth
                for t in ts
                for k in cast(dict[str, Any], t.get("readings") or {})
            }
            layered = {sid for sid, _ in self.layers[orth]}
            self.schemes[orth] = sorted(
                sid
                for sid in pinned - layered
                if (sc := every.get(sid)) is not None and getattr(sc, "spell", None) is not None
            )
            # The rest whose plug-in drafts a reading from the word's spelling (hbo's tiberian,
            # from the pointed word): a new word's reading, bound or not as its sentence binds it.
            self.drafted[orth] = sorted(
                sid
                for sid in pinned - layered - set(self.schemes[orth])
                if sid in every and plugins(sid).drafted is not None
            )
        self._spellings: dict[tuple[str, str], dict[str, Any]] = {}
        self._scripts: dict[str, Any] = {}
        self._exemplars: dict[str, dict[str, list[str]]] | None = None

    def outside(self, orth: str, text: str) -> list[str]:
        """What of a word core spelled the orthography cannot ship, as the paradigms' guard has
        it (`form.spelling-script`): characters outside its script, or a joining carrier first
        (apc's command ـوصلوا). Never written into a gate (issue #374)."""
        from nabu.compiler.build import load_exemplars, outside_script, script_of
        from nabu.paradigms import leading_carrier

        if self._exemplars is None:
            self._exemplars = load_exemplars()
        profile = self.profiles[orth]
        if orth not in self._scripts:
            self._scripts[orth] = script_of(profile, self._exemplars)
        bad = set(outside_script(profile, self._scripts[orth], self._exemplars, text, False))
        carrier = leading_carrier(text)
        return sorted(bad | ({carrier} if carrier is not None else set()))

    def spelling(
        self, profile: str, form: str, layer: str | None = None, scheme: bool = False
    ) -> dict[str, Any]:
        """Core's spelling of `form` (`spell`) with its alternatives: in an orthography (or its
        layer), or, with `scheme`, as the reading scheme `profile` names writes it."""
        key = (
            f"scheme:{profile}" if scheme else profile if layer is None else f"{profile}#{layer}",
            form,
        )
        if key not in self._spellings:
            extra: dict[str, Any] = ({"scheme": profile} if scheme else {"profile": profile}) | (
                {} if layer is None else {"layer": layer}
            )
            self._spellings[key] = cast(
                dict[str, Any],
                self.cli.result("spell", notation=self.notation, form=form, **extra),
            )
        return self._spellings[key]

    def spell(self, profile: str, form: str, layer: str | None = None) -> str:
        return str(self.spelling(profile, form, layer)["spelling"])

    def enclitic(self, lx: Sequence[Mapping[str, Any]], r: Mapping[str, Any]) -> tuple[bool, str]:
        """Whether the word is enclitic (its base lexeme's `enclitic`, or that of the stored form
        it takes), and the form it is written from: of a form and its free variants (grc εἰμί's
        present, cited ἐστί(ν) beside ἐστι(ν)), the one stored enclitic, whose accent its
        sentence gives it."""
        form = str(r["form"])
        base = next((x for x in lx if x.get("base")), lx[0] if len(lx) == 1 else None)
        entry = None if base is None else self.lang.get(str(base["lexeme"]))
        if entry is None:
            return False, form
        if entry.enclitic:
            return True, form
        stored = {_nfc(str(f.form)) for f in entry.forms or [] if f.enclitic and f.form}
        for candidate in [form, *(str(x) for x in cast(list[Any], r.get("free") or []))]:
            if _nfc(candidate) in stored:
                return True, candidate
        return False, form

    def marks_written(self, orth: str) -> str | None:
        """The vocalization layer a course writes in its text, where it does: a layer that
        spells (`spell`) in a course with no vocalization file (hbo writes its points; fa and apc
        keep a vocalization file and write the plain spelling)."""
        if (self.course.path / "vocalization.yaml").is_file():
            return None
        for layer in self.profiles[orth].annotations or []:
            if layer.kind == "vocalization" and layer.spell is not None:
                return str(layer.id)
        return None

    def vocalized(self, orth: str, form: str, spelled: str) -> str | None:
        """The word with its vowel marks, as the orthography's vocalization layer spells its
        form, where that differs from the plain spelling: a built token pins it (`vocalized`),
        since the course's vocalization marks the word as its lessons write it (fa's ezafe on
        a word no lesson gives one: عَلیِ, never عَلی). A course whose text carries its marks
        (hbo: no vocalization file) spells them in the word itself."""
        if not (self.course.path / "vocalization.yaml").is_file():
            return None
        for layer in self.profiles[orth].annotations or []:
            if layer.kind == "vocalization" and layer.spell is not None:
                marked = self.spell(orth, form, str(layer.id))
                return None if marked == spelled else marked
        return None

    def _sides_kept(
        self, lx: Sequence[Mapping[str, Any]], ordered: Sequence[Mapping[str, Any]]
    ) -> bool:
        """Whether `ordered` keeps each lexeme on the side of the base `lx` (as `sided` lists
        them) has it on: core's token check reads a lexeme's side (`on.at`) off its place in the
        token, so a word whose pieces would put one on the other side (an `on.at: after`
        lexeme's piece written before its base) is not parted."""

        def sides(xs: Sequence[Mapping[str, Any]]) -> dict[str, bool]:
            at = next((i for i, x in enumerate(xs) if x.get("base")), 0)
            return {str(x["lexeme"]): i < at for i, x in enumerate(xs) if not x.get("base")}

        return sides(lx) == sides(ordered)

    def _pieces(
        self, orth: str, lx: list[dict[str, Any]], form: str, spelled: str, r: Mapping[str, Any]
    ) -> tuple[list[dict[str, Any]], list[str | None]]:
        """The lexemes in the order the word writes them, each with its piece of `spelled`
        (core `token-morphs`; where core cannot part it, by the spelling of each prefix of the
        form), or, where the word is not parted, as `sided` lists them (the base first, as a
        course writes a word whole) with no pieces. A word is not parted where a lexeme's letters
        do not stand together (a circumfix: g + lern + t) or where its pieces would put a lexeme
        on the other side of its base."""
        surfaces: list[str | None] = [None] * len(lx)
        if len(lx) < 2:
            return lx, surfaces
        morphs = cast(
            list[dict[str, Any]],
            self.cli.result(
                "token-morphs",
                **self.args,
                lexemes=lx,
                spellings=False,
                profile=orth,
                notation=self.notation,
                surface=spelled,
            )
            or [],
        )
        order = [str(x["lexeme"]) for x in lx]
        if morphs and "".join(str(m["text"]) for m in morphs) == spelled:
            # Each lexeme's letters, in the order the word writes them; a lexeme written in two
            # places (a circumfix's prefix and suffix) cannot be one piece.
            runs = [
                str(m["lexeme"])
                for k, m in enumerate(morphs)
                if k == 0 or str(m["lexeme"]) != str(morphs[k - 1]["lexeme"])
            ]
            mo = list(dict.fromkeys(runs))
            if sorted(mo) == sorted(order) and len(runs) == len(mo):
                ordered = sorted(lx, key=lambda x: mo.index(str(x["lexeme"])))
                texts = {
                    i: "".join(str(m["text"]) for m in morphs if str(m["lexeme"]) == i) for i in mo
                }
                pieces: list[str | None] = [texts[str(x["lexeme"])] or None for x in ordered]
                if sum(p is not None for p in pieces) > 1 and self._sides_kept(lx, ordered):
                    return ordered, pieces
            return lx, surfaces
        # Core cannot part it: part by the spelling of each prefix of the form.
        if "morphs" in r:
            written = [
                str(m["lexeme"]) for m in cast(list[dict[str, Any]], r["morphs"]) if m["written"]
            ]
        else:
            written = [
                str(x["lexeme"])
                for x in lx
                if not ((e := self.lang.get(str(x["lexeme"]))) is not None and is_zero(e))
            ]
        bits = form.split("+")
        if len(bits) > len(written) == 2:
            bits = [bits[0], "+".join(bits[1:])]
        if len(bits) != len(written):
            return lx, surfaces
        cuts = [0]
        for k in range(1, len(bits)):
            prefix = self.spell(orth, "+".join(bits[:k]))
            p = prefix
            while p and not spelled.startswith(p):
                p = p[:-1]
            if len(p) < len(prefix) - 1 or len(p) <= cuts[-1]:
                return lx, surfaces
            cuts.append(len(p))
        cuts.append(len(spelled))
        texts = {written[i]: spelled[cuts[i] : cuts[i + 1]] for i in range(len(written))}
        ordered = sorted(
            lx, key=lambda x: written.index(x["lexeme"]) if x["lexeme"] in written else 99
        )
        if not self._sides_kept(lx, ordered):
            return lx, surfaces
        return ordered, [texts.get(str(x["lexeme"])) or None for x in ordered]

    def sided(self, lx: list[dict[str, Any]]) -> list[dict[str, Any]]:
        """The spec's lexemes (the base first) as a token lists them: a lexeme that merges
        before its base (`on.at: before`: fa mi-, na-) before it, each side in the spec's order.
        Core reads which side a lexeme stands on off the list."""

        def before(x: dict[str, Any]) -> bool:
            e = self.lang.get(str(x["lexeme"]))
            at = None if e is None or e.on is None else e.on.at
            side = None if at is None else str(getattr(at, "value", at))
            return not x.get("base") and side == "before"

        return [x for x in lx if before(x)] + [x for x in lx if not before(x)]

    def bound(self, orth: str, lexeme: str) -> bool:
        """Whether the orthography writes the lexeme onto the next word, never alone: its entry
        spells it nowhere alone there (`spelled: {orth: []}`: apc's proclitics in Arabic
        script), or the course's tokens write it before their base and never as a token alone
        (عالجبل, never ع)."""
        e = self.lang.get(lexeme)
        if e is not None and e.spelled is not None and orth in e.spelled and not e.spelled[orth]:
            return True
        return (orth, lexeme) in self.course.before and (orth, lexeme) not in self.course.alone

    def _said(self, w: Word) -> list[str]:
        return [
            str(x["lexeme"])
            for x in w.lexemes
            if not ((e := self.lang.get(str(x["lexeme"]))) is not None and is_zero(e))
        ]

    def groups(self, orth: str, words: Sequence[Word]) -> list[list[int]]:
        """The spec's words as the orthography writes them, by index: a word whose lexemes it
        writes onto the next word (`bound`) in that word's token, and words whose lexemes the
        course writes as one token (Arabizi's bel, b + el) in one; else one word a token (apc:
        بالضيعة, one token, is bel day3a, two)."""
        out: list[list[int]] = []
        pending: list[int] = []
        for i, w in enumerate(words):
            pending.append(i)
            said = self._said(w)
            joins = (
                i + 1 < len(words)
                and bool(said)
                and all(self.bound(orth, x) for x in said)
                and not w.closing
                and not words[i + 1].opening
            )
            if not joins:
                out.append(pending)
                pending = []
        if pending:
            out.append(pending)
        merged: list[list[int]] = []
        for g in out:
            if (
                merged
                and not words[merged[-1][-1]].closing
                and not words[g[0]].opening
                and (orth, self._key(self.merged(words, merged[-1] + g, orth).lexemes))
                in self.course.known
            ):
                merged[-1] = merged[-1] + g
            else:
                merged.append(g)
        return merged

    def _key(self, lexemes: list[dict[str, Any]]) -> tuple[str, ...]:
        return lexeme_key(self.sided(copy.deepcopy(lexemes)))

    def merged(self, words: Sequence[Word], group: Sequence[int], orth: str) -> Word:
        """The words of a group as one word: their lexemes in order, one base, the host's (the
        last word's), or the one the course's token of those lexemes has; the first word's
        opening marks and the last one's closing."""
        if len(group) == 1:
            return words[group[0]]
        lx = [dict(x) for i in group for x in words[i].lexemes]
        known = self.course.known.get((orth, self._key(lx)))
        base: str | None = None
        if known:
            parts = cast(list[dict[str, Any]], known[0].get("lexemes") or [])
            base = next(
                (LEXEME + str(x["lexeme"]).removeprefix(LEXEME) for x in parts if x.get("base")),
                None,
            )
        if base is None:
            base = next(str(x["lexeme"]) for x in words[group[-1]].lexemes if x.get("base"))
        for x in lx:
            x.pop("base", None)
        next(x for x in lx if str(x["lexeme"]) == base)["base"] = True
        return Word(lx, words[group[0]].opening, words[group[-1]].closing)

    def written(
        self, words: Sequence[Word], cache: dict[tuple[str, ...], tuple[Token | None, list[str]]]
    ) -> tuple[dict[str, list[tuple[Word, Token]]], list[str]]:
        """Each orthography's words of a wording, as `groups` writes them, with their tokens;
        what is wrong with any."""
        out: dict[str, list[tuple[Word, Token]]] = {}
        problems: list[str] = []
        for orth in self.course.orthographies:
            row: list[tuple[Word, Token]] = []
            groups = self.groups(orth, words)
            merged = [self.merged(words, g, orth) for g in groups]
            for i, w in enumerate(merged):
                nxt = merged[i + 1] if i + 1 < len(merged) else None
                following = (
                    None
                    if nxt is None or w.closing or nxt.opening
                    else next((str(x["lexeme"]) for x in nxt.lexemes if x.get("base")), None)
                )
                k = (
                    *(
                        f"{x['lexeme']}{'*' if x.get('base') else ''}@{x.get('feats')}"
                        for x in w.lexemes
                    ),
                    f"next={following}",
                )
                if k not in cache:
                    cache[k] = self.word(w, following)
                t, p = cache[k]
                for q in p:
                    if q not in problems:
                        problems.append(q)
                if t is not None:
                    row.append((w, t))
            out[orth] = row
        return out, problems

    def word(self, w: Word, following: str | None = None) -> tuple[Token | None, list[str]]:
        """The word's token in every orthography and the atoms it takes, or what is wrong.
        `following`: the base lexeme of the word after it, where only a space stands between
        them, which an allomorph's `before` reads (apc tna3shar before a noun, tna3sh alone)."""
        lx = self.sided(copy.deepcopy(w.lexemes))
        context: dict[str, Any] = {} if following is None else {"next": following}
        ok, r = self.cli.try_result(
            "realise-token", **self.args, lexemes=lx, spellings=False, **context
        )
        if not ok:
            return None, [f"{_name(w)}: {r}"]
        r = cast(dict[str, Any], r)
        if "value" in r and r.get("ok"):
            r = cast(dict[str, Any], r["value"])
        problems: list[str] = []
        if (
            r.get("status") not in ("given", "pinned", "listed")
            or r.get("missing")
            or r.get("attach")
            or r.get("twice")
        ):
            detail = {k: r.get(k) for k in ("status", "missing", "attach", "twice") if r.get(k)}
            problems.append(f"{_name(w)}: core does not complete it {detail}")
        atoms = [str(a) for a in cast(list[Any], r.get("allomorphs") or [])] + [
            f"{s['rule']}|{s['branch']}" if s.get("branch") else str(s["rule"])
            for s in cast(list[dict[str, Any]], r.get("steps") or [])
        ]
        if "form" not in r:
            return None, problems or [f"{_name(w)}: no form"]
        enclitic, chosen = self.enclitic(lx, r)
        form = self._phrase_word(lx, chosen)
        key = lexeme_key(lx)
        by_orth: dict[str, dict[str, Any]] = {}
        copied: dict[str, bool] = {}
        plain: dict[str, str] = {}
        core: dict[str, str] = {}
        spellings: dict[str, dict[str, Any]] = {}
        reading_spellings: dict[str, dict[str, dict[str, Any]]] = {}
        for orth in self.course.orthographies:
            known = self.course.known.get((orth, key))
            if self.profiles[orth].spell is None:
                # An orthography that states no `spell` (sitelen pona: a logograph is lexical)
                # writes the word only as the course writes the same lexemes.
                if not known:
                    return None, [
                        *problems,
                        f"{_name(w)}: {orth} states no spell, and no lesson writes it",
                    ]
                t = copy.deepcopy(known[0])
                _strip(t, trailing_joins(self.profiles[orth]))
                by_orth[orth], copied[orth] = t, True
                continue
            spellings[orth] = self.spelling(orth, form)
            reading_spellings[orth] = {
                sid: self.spelling(sid, form, scheme=True) for sid in self.schemes[orth]
            }
            spelled = self.spell(orth, form)
            bad = self.outside(orth, spelled)
            if bad:
                return None, [
                    *problems,
                    f"{_name(w)}: {orth} spells it {spelled!r}, {' '.join(bad)} outside its script",
                ]
            layer = self.marks_written(orth)
            if layer is not None:
                # The text carries the marks: the word is written with them, its reverse without.
                plain[orth] = spelled
                spelled = self.spell(orth, form, layer)
            core[orth] = spelled
            if known:
                # As the course writes it, in the case core spells it (a sentence's first word is
                # capitalised by the sentence) and without a join its next word gave it there; never
                # a token read in a context (hbo's pause: שְׁמֶךָ is not שִׁמְךָ), which core was
                # not asked for, and first one written as core spells it (not with a mark the word
                # before gave it: hbo's dagesh after מַה־).
                # Where the orthography capitalises no sentence (Arabizi), a capital the course
                # writes is the word's own (Beirut, Adam), and the word is copied with it.
                own_case = case_locale(self.profiles[orth]) is None
                same = sorted(
                    (
                        t
                        for t in known
                        if not t.get("context")
                        and (
                            own_case
                            or (str(t["surface"])[:1] != str(t["surface"])[:1].lower())
                            == (spelled[:1] != spelled[:1].lower())
                        )
                    ),
                    key=lambda t: str(t["surface"]) != spelled,
                )
                if same:
                    t = copy.deepcopy(same[0])
                    _strip(t, trailing_joins(self.profiles[orth]))
                    by_orth[orth], copied[orth] = t, True
                    continue
            readings = {lid: self.spell(answer, form) for lid, answer in self.layers[orth]}
            readings |= {sid: str(x["spelling"]) for sid, x in reading_spellings[orth].items()}
            by_orth[orth] = self._fresh(orth, lx, form, r, spelled, readings)
            copied[orth] = False
        lexemes = [str(x["lexeme"]) for x in lx]
        made = (lx, form, r)
        return Token(
            by_orth,
            atoms,
            lexemes,
            copied,
            plain,
            core,
            key,
            enclitic,
            spellings,
            reading_spellings,
            made,
        ), problems

    def _fresh(
        self,
        orth: str,
        lx: list[dict[str, Any]],
        form: str,
        r: Mapping[str, Any],
        spelled: str,
        readings: Mapping[str, str],
    ) -> dict[str, Any]:
        """The word's token in `orth` as core writes it (`spelled`), its pieces and readings."""
        ordered, surfaces = self._pieces(orth, lx, form, spelled, r)
        t: dict[str, Any] = {"surface": spelled}
        if len(ordered) == 1:
            t["lexeme"] = str(ordered[0]["lexeme"]).removeprefix(LEXEME)
            if ordered[0].get("feats"):
                t["feats"] = ordered[0]["feats"]
        else:
            parts: list[dict[str, Any]] = []
            for x, p in zip(ordered, surfaces, strict=True):
                ident = str(x["lexeme"]).removeprefix(LEXEME)
                part: dict[str, Any] = {"lexeme": ident}
                if p:
                    part["surface"] = p
                elif ident in self.words and not x.get("base"):
                    part["surface"] = ""
                if x.get("base"):
                    part["base"] = True
                if x.get("feats"):
                    part["feats"] = x["feats"]
                parts.append(part)
            t["lexemes"] = parts
        readings = dict(readings)
        for sid in self.drafted.get(orth, []):
            drafted = plugins(sid).drafted
            if drafted is not None and sid not in readings:
                readings[sid] = drafted(spelled, False)
        if readings:
            t["readings"] = readings
        marked = self.vocalized(orth, form, spelled)
        if marked is not None:
            t["vocalized"] = marked
        return t

    def _phrase_word(self, lx: list[dict[str, Any]], form: str) -> str:
        """A phrase lexeme's token is one word of it (ADR 0170; issue #233): of the phrase core
        realises (sk sadni+te si), the one word that differs from its citation (sadnú+ť si), whose
        other words the sentence writes as words of their own. Else the form as it is."""
        base = next((x for x in lx if x.get("base")), lx[0] if len(lx) == 1 else None)
        entry = None if base is None else self.lang.get(str(base["lexeme"]))
        if entry is None or not Language.is_phrase(entry) or " " not in form:
            return form
        ok, r = self.cli.try_result(
            "realise-token",
            **self.args,
            lexemes=[{"lexeme": str(base["lexeme"]) if base else "", "base": True}],
            spellings=False,
        )
        r = cast(dict[str, Any], r) if ok else {}
        if "value" in r and r.get("ok"):
            r = cast(dict[str, Any], r["value"])
        cited = str(r.get("form") or "").split(" ")
        words = form.split(" ")
        if len(cited) != len(words):
            return form
        changed = [w for w, c in zip(words, cited, strict=True) if w != c]
        return changed[0] if len(changed) == 1 else form

    def in_context(self, tokens: list[Token], only: str | None = None) -> None:
        """Each copied word the course writes more than one way (sk z, zo; v, vo) given the
        spelling the course writes before a word that starts as this one's next word does, else
        the one core spells (issue #233: never zo obchodu because the course first wrote zo
        Žiliny). In place."""
        for i, t in enumerate(tokens):
            nxt = tokens[i + 1] if i + 1 < len(tokens) else None
            for orth, was in t.by_orth.items():
                if only is not None and orth != only:
                    continue
                if not t.copied.get(orth) or self.beside(orth):
                    continue
                known = self.course.known.get((orth, t.key)) or []
                after = self.course.following.get((orth, t.key)) or []

                def low(x: str) -> str:
                    return x.casefold()

                if len({low(str(k["surface"])) for k in known}) < 2:
                    continue
                cased = [
                    (k, a)
                    for k, a in zip(known, after, strict=True)
                    if (str(k["surface"])[:1] != low(str(k["surface"])[:1]))
                    == (str(was["surface"])[:1] != low(str(was["surface"])[:1]))
                ]
                start = None if nxt is None else str(nxt.by_orth[orth]["surface"])[:1]
                pick = next((k for k, a in cased if start and a and low(a[:1]) == low(start)), None)
                if pick is None:
                    spelled = low(t.spelled.get(orth, ""))
                    pick = next((k for k, _ in cased if low(str(k["surface"])) == spelled), None)
                if pick is None or low(str(pick["surface"])) == low(str(was["surface"])):
                    continue
                c = copy.deepcopy(pick)
                _strip(c, trailing_joins(self.profiles[orth]))
                t.by_orth[orth] = c

    def bound_readings(
        self, orth: str, token: dict[str, Any], binds: str, key: tuple[str, ...]
    ) -> None:
        """A token's readings marked bound to the next word (the scheme's `bound`: tiberian's
        final "-") as its sentence binds it (`binds`: what stands between it and the next word),
        so a word the course writes bound (wayhî-, kî-) is not copied bound where no maqaf
        follows, nor the other way (issue #370): the reading of a token the course writes so, else
        the scheme's drafted one (`Plugins.drafted`), else none (the compiler fills one from a
        token written alike). In place."""
        readings = cast(dict[str, Any], token.get("readings") or {})
        for sid in list(readings):
            sc = schemes().get(sid)
            if sc is None or sc.bound is None:
                continue
            mark, before = str(sc.bound.mark), str(sc.bound.before)
            binding = before in binds
            if str(readings[sid]).endswith(mark) == binding:
                continue
            surface = _nfc(str(token["surface"]))
            same = next(
                (
                    str(k["readings"][sid])
                    for k in self.course.known.get((orth, key)) or []
                    if not k.get("context")
                    and _nfc(str(k["surface"])) == surface
                    and sid in (k.get("readings") or {})
                    and str(k["readings"][sid]).endswith(mark) == binding
                ),
                None,
            )
            drafted = plugins(sid).drafted
            if same is None and drafted is not None:
                same = drafted(surface, binding)
            if same is None:
                del readings[sid]
            else:
                readings[sid] = same
        if "readings" in token and not readings:
            del token["readings"]

    def in_row(self, orth: str, row: Sequence[tuple[Word, Token]]) -> None:
        """One orthography's row written in context: `in_context`, then `sandhi`'s variations
        where the orthography states `writing.beside`. In place."""
        tokens = [tk for _, tk in row]
        self.in_context(tokens, orth)
        entries = self.beside(orth)
        if entries and tokens:
            self._sandhi(orth, entries, [w for w, _ in row], tokens)

    def beside(self, orth: str) -> list[BesideWriting]:
        """The orthography's `writing.beside` entries, where it spells (else none)."""
        profile = self.profiles[orth]
        if profile.spell is None or profile.writing is None:
            return []
        return list(profile.writing.beside or [])

    def sandhi(self, words: Sequence[Word], tokens: list[Token]) -> None:
        """Each word written as its neighbours call for (`writing.beside`): the variations of its
        spelling whose entries hold there, chosen of core's spellings of it, its readings in a
        scheme that states `spell` alike; a word the course writes so is copied as it writes it
        (its readings and pieces with it). In place. Neighbours are read as core spells them
        alone, and as the lexicon says they are enclitic, unless they take an `orthotone`
        variation."""
        if len(words) != len(tokens):
            return
        for orth in self.course.orthographies:
            entries = self.beside(orth)
            if entries:
                self._sandhi(orth, entries, words, tokens)

    def _sandhi(
        self,
        orth: str,
        entries: Sequence[BesideWriting],
        words: Sequence[Word],
        tokens: list[Token],
    ) -> None:
        """`sandhi` in one orthography."""
        ids = beside_ids(self.profiles[orth])
        alone = [unicodedata.normalize("NFD", t.spelled.get(orth, "")) for t in tokens]
        n = len(tokens)

        def joined_to_next(i: int) -> bool:
            return i >= 0 and i + 1 < n and not words[i].closing and not words[i + 1].opening

        def holds(e: BesideWriting, i: int, enclitic: Sequence[bool]) -> bool:
            if e.enclitic is not None and e.enclitic != enclitic[i]:
                return False
            if e.context is not None and e.context != words[i].context:
                return False
            if e.matches is not None and not _matches(e.matches, alone[i]):
                return False
            for side, j in ((e.previous, i - 1), (e.next, i + 1)):
                if side is None:
                    continue
                word = joined_to_next(j) if j < i else joined_to_next(i)
                if side.word is not None and side.word != word:
                    return False
                if side.enclitic is not None and (not word or side.enclitic != enclitic[j]):
                    return False
                if side.matches is not None and (not word or not _matches(side.matches, alone[j])):
                    return False
            return True

        def wanted(enclitic: Sequence[bool]) -> list[list[str]]:
            out: list[list[str]] = []
            for i in range(n):
                takes: list[str] = []
                for e in entries:
                    if e.take not in takes and holds(e, i, enclitic):
                        takes.append(e.take)
                out.append(takes)
            return out

        own = [t.enclitic for t in tokens]
        orthotone = {e.take for e in entries if e.orthotone}
        # A word that takes an orthotone variation (grc ἔστι) is no enclitic, to itself or to its
        # neighbours: the variations are read again with that settled.
        chose = [
            _choose(t.spellings.get(orth), takes, ids)
            for t, takes in zip(tokens, wanted(own), strict=True)
        ]
        settled = [
            e and not (c is not None and orthotone & set(c[1]))
            for e, c in zip(own, chose, strict=True)
        ]
        optional = {e.take for e in entries if e.optional}
        for t, takes in zip(tokens, wanted(settled), strict=True):
            picked = _choose(t.spellings.get(orth), takes, ids)
            t.unvaried.pop(orth, None)
            if picked is not None:
                self._write(orth, t, picked[0], picked[1], ids)
                if optional & set(picked[1]):
                    # The word without them is right too (grc's elision, #339): the reverse set
                    # takes the line so written.
                    plain = _choose(
                        t.spellings.get(orth), [x for x in takes if x not in optional], ids
                    )
                    if plain is not None and plain[0] != picked[0]:
                        t.unvaried[orth] = plain[0]

    def _write(self, orth: str, t: Token, surface: str, by: Sequence[str], ids: set[str]) -> None:
        """The token written `surface` (core's spelling with the variations `by`) in `orth`: as
        the course writes it so, else made afresh, its readings taking the same variations."""
        was = t.by_orth[orth]
        known = self.course.known.get((orth, t.key)) or []
        same = next((k for k in known if _nfc(str(k["surface"])) == _nfc(surface)), None)
        if same is not None:
            if same is not was:
                c = copy.deepcopy(same)
                _strip(c, trailing_joins(self.profiles[orth]))
                t.by_orth[orth], t.copied[orth] = c, True
            return
        if not t.copied.get(orth) and _nfc(str(was["surface"])) == _nfc(surface):
            return
        if t.made is None:
            return
        lx, form, r = t.made
        readings = {lid: self.spell(answer, form) for lid, answer in self.layers[orth]}
        for sid, spelled in t.reading_spellings.get(orth, {}).items():
            exact = [
                (str(x["spelling"]), list(x["by"]))
                for x in cast(list[dict[str, Any]], spelled.get("alternatives") or [])
                if set(cast(list[str], x["by"])) == set(by)
            ]
            if not by:
                readings[sid] = str(spelled["spelling"])
            elif exact:
                readings[sid] = exact[0][0]
            else:
                picked = _choose(spelled, list(by), ids)
                readings[sid] = picked[0] if picked else str(spelled["spelling"])
        t.by_orth[orth] = self._fresh(orth, lx, form, r, surface, readings)
        t.copied[orth] = False


def _nfc(text: str) -> str:
    return unicodedata.normalize("NFC", text)


def _matches(pattern: str, text: str) -> bool:
    """Whether a `writing.beside` pattern is found in a word (both decomposed)."""
    return re.search(unicodedata.normalize("NFD", pattern), text) is not None


def _choose(
    spelled: Mapping[str, Any] | None, takes: Sequence[str], ids: set[str]
) -> tuple[str, list[str]] | None:
    """Of core's spelling of a word and its alternatives, the one that takes the variations
    `takes` asks for, the earlier asked first, and no other (none free, none not asked): its
    text and variations. None without a spelling."""
    if spelled is None:
        return None
    ways = [(str(spelled["spelling"]), list[str]())] + [
        (str(x["spelling"]), [str(b) for b in cast(list[Any], x["by"])])
        for x in cast(list[dict[str, Any]], spelled.get("alternatives") or [])
    ]
    fits = [(w, by) for w, by in ways if set(by) <= ids and set(by) <= set(takes)]
    if not fits:
        return ways[0]
    # The asked variations in order: one taken outweighs every later one (grc ἔστι over ἐστὶ).
    return max(fits, key=lambda wb: tuple(b in wb[1] for b in takes))


def _name(w: Word) -> str:
    return "+".join(str(x["lexeme"]).removeprefix(LEXEME) for x in w.lexemes)


RELATION = ("n", "head", "rel")


def _strip(token: dict[str, Any], chars: str) -> None:
    """A copied token without a join its next word gave it (at its surface's end and its last
    piece's), and without the relations its sentence stated (`n`, `head`, `rel`: they name that
    sentence's words, not the gate's)."""
    for x in [token, *cast(list[dict[str, Any]], token.get("lexemes") or [])]:
        for k in RELATION:
            x.pop(k, None)
    if not chars:
        return
    token["surface"] = str(token["surface"]).rstrip(chars)
    pieces = [p for p in cast(list[dict[str, Any]], token.get("lexemes") or []) if p.get("surface")]
    if pieces:
        pieces[-1]["surface"] = str(pieces[-1]["surface"]).rstrip(chars)


def _cased_token(
    token: dict[str, Any], surface: str, capitalised: bool, tail: str, locale: str | None
) -> dict[str, Any]:
    """The token as its sentence writes it: its surface (a capital, a join at its end), its first
    piece capitalised with it and its last piece ending with the join."""
    t = copy.deepcopy(token)
    t["surface"] = surface
    pieces = [p for p in cast(list[dict[str, Any]], t.get("lexemes") or []) if p.get("surface")]
    if pieces:
        if capitalised and locale is not None:
            pieces[0]["surface"] = _upper_first(str(pieces[0]["surface"]), locale)
        if tail:
            pieces[-1]["surface"] = str(pieces[-1]["surface"]) + tail
    return t


def flow(x: Any) -> Any:
    if isinstance(x, dict):
        return Flow({k: flow(v) for k, v in cast(dict[str, Any], x).items()})
    if isinstance(x, list):
        return FlowList(flow(v) for v in cast(list[Any], x))
    return x


# --------------------------------------------------------------------------- where it goes


Place = tuple[int, int]


@dataclass
class Placing:
    """Where things are first used on each track: (unit order, node index), unit, node."""

    first: dict[str, dict[str, tuple[Place, str, str]]]
    atoms: dict[str, dict[str, tuple[Place, str, str]]]
    every_atom: set[str]
    #: Unit id → (its order on its track, its last lesson's index and id).
    last: dict[str, tuple[int, int, str]]


def placing(compiled: Compiled, report: Report) -> Placing:
    first: dict[str, dict[str, tuple[Place, str, str]]] = {}
    where: dict[str, tuple[str, Place, str, str]] = {}
    order: dict[str, int] = {}
    last: dict[str, tuple[int, int, str]] = {}
    for u in compiled.units:
        track = str(u.track) if u.track else MAIN
        n = order.get(track, 0)
        nodes = [str(x.id) for x in u.nodes]
        lessons = [
            i for i, x in enumerate(u.nodes) if str(getattr(x.kind, "value", x.kind)) == "lesson"
        ]
        if lessons:
            last[str(u.id)] = (n, lessons[-1], nodes[lessons[-1]])
        for s in u.sentences:
            pos = (n, nodes.index(str(s.node)))
            where[str(s.id)] = (track, pos, str(u.id), str(s.node))
            for p in s.parts:
                had = first.setdefault(track, {}).get(str(p))
                if had is None or pos < had[0]:
                    first[track][str(p)] = (pos, str(u.id), str(s.node))
        order[track] = n + 1
    atoms: dict[str, dict[str, tuple[Place, str, str]]] = {}
    for kind in ("allomorph", "rule"):
        for atom, by_track in report.atoms.get(kind, {}).items():
            for track, h in by_track.items():
                ps = [where[s] for ss in h.written.values() for s in ss if s in where]
                if ps:
                    b = min(ps, key=lambda w: w[1])
                    atoms.setdefault(track, {})[atom] = (b[1], b[2], b[3])
    every = {a for t in atoms.values() for a in t}
    return Placing(first, atoms, every, last)


# --------------------------------------------------------------------------- the build


@dataclass
class Built:
    spec: SpecLine
    id: str
    unit: str
    sentence: dict[str, Any]
    #: Each orthography's text.
    texts: dict[str, str]
    #: What a reader should know of it (an ending no lesson writes before it).
    warnings: list[str] = field(default_factory=lambda: [])


@dataclass
class Result:
    built: list[Built]
    #: (spec line, what is wrong) for each line not built.
    refused: list[tuple[SpecLine, list[str]]]


def build(
    specs: Iterable[SpecLine],
    course: Course,
    words: Words,
    place: Placing,
    lang: Language,
    author: str | None,
    at: str = "unit",
    only: set[str] | None = None,
    lessons: bool = False,
) -> Result:
    """Every spec line as a gate sentence of its unit (nothing written); with `only`, those
    that go in these units alone (the others are passed over); with `lessons`, as lesson
    sentences (no `gate`: a new word's first lines, or an ending a track's lessons must write)."""
    built: list[Built] = []
    refused: list[tuple[SpecLine, list[str]]] = []
    nexts: dict[str, list[Any]] = {}
    for spec in specs:
        problems: list[str] = []
        who = spec.author or author
        if who is None:
            problems.append("no author (a spec's `author:` or --author)")
        cache: dict[tuple[str, ...], tuple[Token | None, list[str]]] = {}
        rows, p = words.written(spec.words, cache)
        problems += p
        for orth, row in rows.items():
            words.in_row(orth, row)
        others: list[dict[str, list[tuple[Word, Token]]]] = []
        for wording in spec.others:
            other, p = words.written(wording, cache)
            problems += [q for q in p if q not in problems]
            for orth, row in other.items():
                words.in_row(orth, row)
            others.append(other)
        # Every token any orthography writes, once: what places the sentence.
        tokens = list({id(tk): tk for row in rows.values() for _, tk in row}.values())
        if problems:
            refused.append((spec, problems))
            continue
        # Placing: where its track's lessons have used every lexeme and written every atom.
        track = spec.track
        if spec.unit is not None:
            if spec.unit not in course.files:
                refused.append((spec, [f"no unit {spec.unit}"]))
                continue
            track = course.tracks[spec.unit]
        f = place.first.get(track, {})
        fa = place.atoms.get(track, {})
        needs = {x for t in tokens for x in t.lexemes}
        took = [a for t in tokens for a in t.atoms]
        lexemes = [f[x] for x in needs if x in f]
        atoms = [(fa[a], a) for a in took if a in fa]
        untaught = sorted(
            x for x in needs if x not in f and not ((e := lang.get(x)) is not None and is_zero(e))
        )
        # A line naming its unit may use what a node of that unit introduces (a new word's first
        # lesson line: `nabu gates build` then writes it there, and its author takes `gate` off);
        # it is placed on that node.
        presents = (
            {x: n for x, n in _introduced(course.files[spec.unit]).items() if x in needs}
            if spec.unit is not None and spec.unit in course.files
            else {}
        )
        untaught = [x for x in untaught if x not in presents]
        unwritten = sorted({a for a in took if a in place.every_atom and a not in fa})
        warnings: list[str] = []
        if spec.unit is None:
            # Placed by what it needs: its lexemes, and the allomorphs and branches it takes.
            untaught += unwritten
        elif unwritten:
            warnings.append(f"no lesson of the track writes {', '.join(unwritten)}")
        if untaught:
            refused.append((spec, [f"untaught on the track {track}: {', '.join(untaught)}"]))
            continue
        if spec.unit is None:
            if not lexemes and not atoms:
                refused.append((spec, ["nothing places it"]))
                continue
            best = max([*lexemes, *(p for p, _ in atoms)])
            unit = best[1]
        else:
            # In the unit the spec names: its lexemes used by then (`gate.new-part`); an atom a
            # later lesson first writes is said, not refused.
            mine = place.last.get(spec.unit)
            if mine is None:
                refused.append((spec, [f"{spec.unit} has no lesson"]))
                continue
            here = (mine[0], mine[1])
            best = max(lexemes) if lexemes else (here, spec.unit, mine[2])
            if best[0] > here:
                refused.append(
                    (spec, [f"needs what {best[1]} ({best[2]}) teaches, after {spec.unit}"])
                )
                continue
            late = sorted({a for p, a in atoms if p[0] > here})
            if late:
                warnings.append(f"a later lesson first writes {', '.join(late)}")
            unit = spec.unit
        if unit not in place.last:
            refused.append((spec, [f"{unit} has no lesson"]))
            continue
        if only is not None and unit not in only:
            continue
        node = (
            max(presents.values(), key=_node_order(course.files[spec.unit]).index)
            if presents
            else best[2]
            if at == "node" and spec.unit is None
            else place.last[unit][2]
        )
        path = course.files[unit]
        if path.name not in nexts:
            ids = _ID.findall(path.read_text(encoding="utf-8"))
            if not ids:
                refused.append((spec, [f"{path.name} has no sentence to number after"]))
                continue
            nexts[path.name] = [ids[-1][0], max(int(n) for _, n in ids)]
        nexts[path.name][1] += 1
        sid = f"{nexts[path.name][0]}.{nexts[path.name][1]}"
        forms: dict[str, Any] = {}
        texts: dict[str, str] = {}
        for orth in course.orthographies:
            profile = words.profiles[orth]
            row = rows[orth]
            ws = [w for w, _ in row]
            ts_here = [tk for _, tk in row]
            written = assemble(profile, ws, [str(t.by_orth[orth]["surface"]) for t in ts_here])
            locale = case_locale(profile)
            cased: list[dict[str, Any]] = []
            for w, t, s, c, tail, binds in zip(
                ws,
                ts_here,
                written.surfaces,
                written.capitalised,
                written.tails,
                written.binds,
                strict=True,
            ):
                one = _cased_token(t.by_orth[orth], s, c, tail, locale)
                words.bound_readings(orth, one, tail + binds, t.key)
                if w.context is not None:
                    one["context"] = w.context
                cased.append(one)
            toks = FlowList(flow(x) for x in cased)
            keep = orth in course.keeps_marks
            first = reversed_line(profile, orth, ws, ts_here)
            reverse = [first if keep else unpunctuated(first)]
            if any(orth in t.unvaried for t in ts_here):
                plain = reversed_line(profile, orth, ws, ts_here, unvaried=True)
                plain = plain if keep else unpunctuated(plain)
                if plain not in reverse:
                    reverse.append(plain)
            for other in others:
                alt = reversed_line(
                    profile, orth, [w for w, _ in other[orth]], [tk for _, tk in other[orth]]
                )
                line = alt if keep else unpunctuated(alt)
                if line not in reverse:
                    reverse.append(line)
            forms[orth] = {"text": written.text, "tokens": toks, "reverse": "\n".join(reverse)}
            texts[orth] = written.text
        sentence: dict[str, Any] = {"id": sid, "node": node, **({} if lessons else {"gate": True})}
        if spec.tags:
            sentence["tags"] = copy.deepcopy(spec.tags)
        sentence |= {
            "forms": forms,
            "translations": {course.support: spec.english},
            "provenance": {"author": who, "status": "draft"},
        }
        built.append(Built(spec, sid, unit, sentence, texts, warnings))
    return Result(built, refused)


def _styled(sentence: dict[str, Any], unit: str) -> dict[str, Any]:
    """A sentence with its tags and provenance on one line each where most provenances of its
    unit file are, else as blocks."""
    out = dict(sentence)
    inline = len(re.findall(r"^  provenance: \{", unit, re.M))
    if inline > len(re.findall(r"^  provenance:$", unit, re.M)):
        out["provenance"] = flow(out["provenance"])
        if "tags" in out:
            out["tags"] = [flow(t) for t in cast(list[dict[str, Any]], out["tags"])]
    return out


def write(course: Course, built: Sequence[Built]) -> dict[Path, list[str]]:
    """Each built sentence into its unit's file (after its sentences, before its stories or
    scenarios), in spec order; the ids written, by file."""
    by_file: dict[Path, list[Built]] = {}
    for b in built:
        by_file.setdefault(course.files[b.unit], []).append(b)
    out: dict[Path, list[str]] = {}
    for f, bs in by_file.items():
        text = f.read_text(encoding="utf-8")
        add = yamlio.dump([_styled(b.sentence, text) for b in bs])
        m = re.search(r"^(stories|scenarios):", text, re.M)
        text = text[: m.start()] + add + text[m.start() :] if m else text.rstrip("\n") + "\n" + add
        f.write_text(text, encoding="utf-8")
        out[f] = [b.id for b in bs]
    return out


def unwrite(
    files: Iterable[Path], keep: Callable[[Mapping[str, Any]], bool], lessons: bool = False
) -> dict[Path, list[str]]:
    """Take out of each unit file the gate sentences (with `lessons`, any sentences) `keep(sentence)`
    says no to; the ids taken out, by file. The rest of each file is left as it is."""
    out: dict[Path, list[str]] = {}
    for f in files:
        text = f.read_text(encoding="utf-8")
        doc = cast(dict[str, Any], yaml.safe_load(text))
        drop = {
            str(s["id"])
            for s in cast(list[dict[str, Any]], doc.get("sentences") or [])
            if (lessons or s.get("gate")) and not keep(s)
        }
        if not drop:
            continue
        lines: list[str] = []
        skipping = False
        for line in text.split("\n"):
            m = re.match(r"^- id: (\S+)$", line)
            if m:
                skipping = m.group(1) in drop
            elif line and not line.startswith((" ", "-")):
                skipping = False
            if not skipping:
                lines.append(line)
        kept = "\n".join(lines)
        # The last sentence taken out takes the file's final newline with it: give it back.
        if text.endswith("\n") and not kept.endswith("\n"):
            kept += "\n"
        f.write_text(kept, encoding="utf-8")
        out[f] = sorted(drop)
    return out


def by_author(author: str, ids: set[str] | None = None) -> Callable[[Mapping[str, Any]], bool]:
    """`unwrite`'s test: keep what another author wrote (and, given ids, every other sentence)."""

    def keep(s: Mapping[str, Any]) -> bool:
        mine = cast(Mapping[str, Any], s.get("provenance") or {}).get("author") == author
        return not mine or (ids is not None and str(s["id"]) not in ids)

    return keep
