"""A language's lexicon as the pipeline reads it (ADR 0145; docs/migration-design.md):
languages/<lang>/lexemes.yaml, every lexeme in one flat list, and language.yaml, what the language
declares beside it (dimensions, lexical features, defaults, labels, named rules).

A course points at its language's lexicon and its nodes at the entries; no entry names a unit.
"""

from __future__ import annotations

import re
import unicodedata
from collections.abc import Iterable, Mapping, Sequence
from dataclasses import dataclass, field
from pathlib import Path
from typing import TYPE_CHECKING, Any

from pydantic import ValidationError

from nabu.paths import IMAGES, REPO
from nabu.schema.models import (
    Default,
    ImageAsset,
    LanguageDeclaration,
    Lexeme,
    LexemePictures,
    Lexicon,
)

if TYPE_CHECKING:
    # The compiler's package imports this module: its own are imported where they are used, so
    # that this one can be imported first.
    from nabu.compiler.diagnostics import Loc
    from nabu.compiler.source import Doc
    from nabu.corecli import CoreCli

LEXEME = "lexeme:"
RULE = "rule:"
FEATURE = "feature:"
GRAPHEME = "grapheme:"


def kind_of(teachable: str) -> str:
    """What a teachable or a part is: lexeme, feature, rule or grapheme."""
    return teachable.split(":", 1)[0]


def feature_id(name: str, value: str) -> str:
    """One value of one feature, as a node introduces it: feature:Tense=Past."""
    return f"{FEATURE}{name}={value}"


def _clusters(text: str) -> tuple[set[str], list[tuple[str, set[str]]]]:
    """A text as its letters, each with the marks on it; and the marks it begins with, which sit
    on the letter before it."""
    leading: set[str] = set()
    out: list[tuple[str, set[str]]] = []
    for ch in unicodedata.normalize("NFD", text).casefold():
        if unicodedata.combining(ch):
            (out[-1][1] if out else leading).add(ch)
        else:
            out.append((ch, set()))
    return leading, out


def letters(text: str) -> str:
    """Letters with no accent, for a beginning or an ending: Greek -ός is -ος."""
    bare = "".join(ch for ch in unicodedata.normalize("NFD", text) if not unicodedata.combining(ch))
    return unicodedata.normalize("NFC", bare).casefold()


def ends(spelling: str, ending: str) -> bool:
    """Whether a spelling ends so. An ending written with marks needs them where it has them
    (Hebrew qamats and he, not any he), whatever other marks the letters carry; one written
    without is compared on the letters alone (Greek -ος is -ός)."""
    leading, tail = _clusters(ending)
    _, word = _clusters(spelling)
    if len(tail) > len(word) or (leading and len(tail) >= len(word)):
        return False
    start = len(word) - len(tail)
    for (letter, marks), (want, needed) in zip(word[start:], tail, strict=True):
        if letter != want or not needed <= marks:
            return False
    return not leading or leading <= word[start - 1][1]


def default_for(
    defaults: Iterable[Default], pos: str | None, spelling: str, feature: str
) -> Default | None:
    """The most specific default that speaks of this feature for a lexeme so written (ADR 0148:
    a default is a rule): the one whose ending is longest."""
    best: Default | None = None
    for d in defaults:
        when = d.when
        if feature not in d.gives:
            continue
        if when.pos is not None and when.pos != pos:
            continue
        if when.ends is not None and not ends(spelling, when.ends):
            continue
        if when.starts is not None and not letters(spelling).startswith(letters(when.starts)):
            continue
        if best is None or len(when.ends or "") > len(best.when.ends or ""):
            best = d
    return best


@dataclass
class Pictures:
    """The pictures of a language's lexemes: Nabu's own (courses/images/lexemes/<lang>.yaml, or a
    one-file course's `own.pictures`), beside the lexicon, which is Katantra's (ADR 0192)."""

    by_lexeme: Mapping[Any, ImageAsset]
    root: Path
    """The folder their files are relative to."""
    doc: Doc | None = None
    """Where `by_lexeme` stands."""

    def __post_init__(self) -> None:
        self._of = {str(k): v for k, v in self.by_lexeme.items()}

    def of(self, lexeme: str) -> ImageAsset | None:
        return self._of.get(lexeme)

    def loc(self, lexeme: str) -> Loc:
        from nabu.compiler.diagnostics import Loc

        return Loc("courses/images/lexemes", 1) if self.doc is None else self.doc.loc(lexeme)


@dataclass
class Language:
    """A language's lexicon and declaration, with where each entry stands in its file."""

    code: str
    folder: Path
    """Where its files are kept (languages/<lang>/, or a one-file course's own folder)."""
    lexicon: Lexicon
    declared: LanguageDeclaration
    doc: Doc
    declared_doc: Doc
    pictures: Pictures
    index: dict[str, int] = field(default_factory=lambda: {})
    composites: dict[str, dict[str, Any]] = field(default_factory=lambda: {})
    """Each composite lexeme (ADR 0170: a base, and a pattern where a head joins it), as core
    derives it (core-cli `composites`): what its parts give (`form`, `pos`, `feats`) and the
    checks' `findings`. The lexicon holds the entries with what their parts give filled in."""
    compose_error: str | None = None
    """Why core could not derive the composites, where it could not (the language does not
    compile)."""
    derived: dict[str, dict[str, str]] = field(default_factory=lambda: {})
    """Each lexeme's lemma as its form spells it, per orthography (`nabu.forms.derive_spellings`):
    what an entry need not store."""
    filled: set[tuple[str, str]] = field(default_factory=lambda: set())
    """The (lexeme, orthography) spellings the lexicon holds because they were derived, not
    stored."""

    def __post_init__(self) -> None:
        self.index = {str(entry.id): i for i, entry in enumerate(self.lexicon.lexemes)}

    def get(self, lexeme: str) -> Lexeme | None:
        i = self.index.get(lexeme)
        return None if i is None else self.lexicon.lexemes[i]

    def loc(self, lexeme: str, *path: str | int) -> Loc:
        i = self.index.get(lexeme)
        return self.doc.loc() if i is None else self.doc.loc("lexemes", i, *path)

    def rules(self) -> dict[str, int]:
        """The rules the language names, each with its place in language.yaml."""
        return {str(r.id): i for i, r in enumerate(self.declared.rules or [])}

    def feature_values(self) -> set[str]:
        """Every feature value the language declares, as an id (feature:Tense=Past)."""
        return {
            feature_id(name, value)
            for name, values in (self.declared.features or {}).items()
            for value in values
        }

    def spelled(self, entry: Lexeme, orthography: str) -> list[str]:
        """How an entry is written in an orthography: its own spellings, the first the one a card
        shows. Not its allomorphs: those are how it is written inside a token (a stem before a
        suffix), which nothing shows or looks up alone."""
        return [str(s) for s in (entry.spelled or {}).get(orthography, [])]

    def effective(self, entry: Lexeme, chosen: Mapping[str, str] | None = None) -> dict[str, str]:
        """The feature values a token of the entry has in all: those chosen on the token, and
        those the entry has of itself for its category (a noun's gender), stored or by a
        default. What two tokens must share to stand in one form (ADR 0132): la mano and la casa
        are both feminine singular, though only hermana chooses it."""
        own = set(self.own_features(entry))
        out = {k: v for k, v in self.lexical(entry).items() if k in own}
        out.update({str(k): str(v) for k, v in (chosen or {}).items()})
        return dict(sorted(out.items()))

    def shown(self, entry: Lexeme) -> str:
        """What a default looks at: the entry's lexical form where it is a string (boundaries
        taken out), else its first spelling, in the first orthography it is spelled in. Never a
        spelling the rules derive (core's `ownOf` reads the lexicon's files, where a derived
        spelling is not stored)."""
        if isinstance(entry.form, str):
            # Its boundaries are no letters: tóv+a ends as tóva does.
            return re.sub(r"[+=#]", "", entry.form)
        for spellings in (entry.spelled or {}).values():
            if spellings:
                return str(spellings[0])
        return ""

    @staticmethod
    def is_phrase(entry: Lexeme) -> bool:
        """Whether an entry is a phrase (ADR 0170): a composite with no form, its own values its
        word's, as core's composites give them."""
        return entry.lexemes is not None and entry.form is None

    def own_features(self, entry: Lexeme) -> list[str]:
        """The features an entry's category has of itself in this language (a noun's gender)."""
        if entry.pos is None:
            return []
        for pos, features in (self.declared.lexical or {}).items():
            if str(pos) == str(entry.pos):
                return [str(f) for f in features]
        return []

    def lexical(self, entry: Lexeme) -> dict[str, str]:
        """An entry's lexical features, every one: what it stores, and what a default of the
        language gives for a feature its category has of itself and it does not store."""
        out: dict[str, str] = {str(k): str(v) for k, v in (entry.feats or {}).items()}
        pos = None if entry.pos is None else str(entry.pos)
        if self.is_phrase(entry):
            # A phrase has its word's values (core's composites), never a default read off
            # its spelling (es fin de semana is not feminine by its -a).
            return dict(sorted(out.items()))
        for feature in self.own_features(entry):
            if feature in out or feature in (entry.chooses or []):
                continue
            d = default_for(self.declared.defaults or [], pos, self.shown(entry), feature)
            if d is not None:
                out[feature] = str(d.gives[feature])
        return dict(sorted(out.items()))

    def redundant(self, entry: Lexeme) -> list[tuple[tuple[str | int, ...], str]]:
        """What an entry stores that the language already gives (the owner, 2026-12-08: store as
        little as we can, derive as much as we can), each with where it stands in the entry: a
        lexical feature a default gives it, a value stored on a feature it also `chooses`, a
        `citation` that is its category's, a form in its citation cell spelled as its lemma, and a
        spelling, its only one in an orthography, that its form gives (`derived`)."""
        out: list[tuple[tuple[str | int, ...], str]] = []
        pos = None if entry.pos is None else str(entry.pos)
        stored = {str(k): str(v) for k, v in (entry.feats or {}).items()}
        for feature in [] if self.is_phrase(entry) else self.own_features(entry):
            if feature not in stored:
                continue
            d = default_for(self.declared.defaults or [], pos, self.shown(entry), feature)
            if d is not None and str(d.gives[feature]) == stored[feature]:
                out.append((("feats",), f"{feature}={stored[feature]}, which default {d.id} gives"))
        for feature in entry.chooses or []:
            if str(feature) in stored:
                out.append((("feats",), f"{feature}, which its tokens choose"))
        ident = str(entry.id)
        for orth, spellings in (entry.spelled or {}).items():
            o = str(orth)
            given = self.derived.get(ident, {}).get(o)
            if (
                (ident, o) not in self.filled
                and given is not None
                and [str(x) for x in spellings] == [given]
            ):
                out.append((("spelled", o), f"its spelling in {o}, {given}, which its form gives"))
        categories = {
            str(k): {str(a): str(b) for a, b in v.items()}
            for k, v in (self.declared.citation or {}).items()
        }
        own = (
            None if entry.citation is None else {str(k): str(v) for k, v in entry.citation.items()}
        )
        if own is not None and pos is not None and own == categories.get(pos):
            out.append((("citation",), f"a citation, {pos}'s own"))
        cell = own if own is not None else categories.get(pos or "")
        lemma = {str(o): [str(x) for x in v][:1] for o, v in (entry.spelled or {}).items()}
        for i, form in enumerate(entry.forms or []):
            feats = {str(k): str(v) for k, v in (form.feats or {}).items()}
            spelled = {str(o): [str(x) for x in v][:1] for o, v in (form.spelled or {}).items()}
            if (
                cell is not None
                and feats == cell
                and form.form is None
                and form.stem is None
                and spelled
                and all(lemma.get(o) == x for o, x in spelled.items())
            ):
                out.append((("forms", i), "a form in its citation cell spelled as its lemma"))
        return out

    def parts(self, entry: Lexeme) -> list[str]:
        """An entry's parts beyond itself (ADR 0146: every part no rule gives): a lexical feature
        of its category that it stores, since no default gives it, nor its parts (ADR 0170: palma
        real's gender is palma's, learned with that word)."""
        stored = entry.feats or {}
        derived: dict[str, Any] = self.composites.get(str(entry.id), {}).get("feats") or {}
        return [
            f"{entry.id}|{feature}"
            for feature in self.own_features(entry)
            if feature in stored and feature not in derived
        ]

    def is_closed(self, entry: Lexeme) -> bool:
        """Whether a lexeme is closed-class (ADR 0162): a value or function head (`realises`,
        `head`), of a part of speech language.yaml's `closed` names, or named in its `also`; never
        one in its `except`. Core has no twin: the compiler marks each closed lexeme in the bundle
        (`closed`), which core reads. A language with no `closed` states no closed class but its
        heads."""
        closed = self.declared.closed
        ident = str(entry.id)
        if closed is not None and ident in {str(x) for x in closed.except_ or []}:
            return False
        if entry.realises is not None or entry.head is not None:
            return True
        if closed is None:
            return False
        if ident in {str(x) for x in closed.also or []}:
            return True
        return entry.pos is not None and str(entry.pos) in {str(p) for p in closed.pos}


@dataclass
class LexiconError:
    """A file that is missing or does not fit its schema."""

    loc: Loc
    message: str


def _errors(doc: Doc, error: ValidationError) -> list[LexiconError]:
    out: list[LexiconError] = []
    for e in error.errors():
        path = list(e["loc"])
        where = ".".join(str(p) for p in path) or "(root)"
        out.append(LexiconError(doc.loc(*path), f"{where}: {e['msg']}"))
    return out


def shown_path(path: Path) -> str:
    """A language's file as diagnostics name it: from the repo's root, or, of a copy elsewhere,
    from its lexicons/."""
    if path.is_relative_to(REPO):
        return path.relative_to(REPO).as_posix()
    parts = path.parts
    return "/".join(parts[parts.index("lexicons") :]) if "lexicons" in parts else path.name


def pictures_file(code: str) -> Path:
    return IMAGES / "lexemes" / f"{code}.yaml"


def load_pictures(code: str) -> tuple[Pictures, list[LexiconError]]:
    """The pictures of a language's lexemes, none where it has no file, and what is wrong."""
    from nabu.compiler.source import load_doc

    path = pictures_file(code)
    if not path.is_file():
        return Pictures({}, IMAGES), []
    doc = load_doc(path, shown_path(path))
    try:
        source = LexemePictures.model_validate(doc.data)
    except ValidationError as error:
        return Pictures({}, IMAGES), _errors(doc, error)
    return Pictures(source.pictures, IMAGES, doc.sub("pictures")), []


def load_language(
    root: Path, code: str, display: Mapping[Path, str] | None = None
) -> tuple[Language | None, list[LexiconError]]:
    """A language's lexicon from `root` (nabu.paths.LANGUAGES), with its pictures, or what is
    wrong with it."""
    from nabu.compiler.diagnostics import Loc
    from nabu.compiler.source import load_doc

    folder = root / code
    shown = display or {}
    docs: list[Doc] = []
    errors: list[LexiconError] = []
    for name in ("lexemes.yaml", "language.yaml"):
        path = folder / name
        label = shown.get(path, shown_path(path))
        if not path.is_file():
            errors.append(LexiconError(Loc(label, 1), f"no {name} for {code}"))
            continue
        docs.append(load_doc(path, label))
    if errors:
        return None, errors
    lexemes_doc, language_doc = docs
    try:
        lexicon = Lexicon.model_validate(lexemes_doc.data)
    except ValidationError as error:
        return None, _errors(lexemes_doc, error)
    try:
        declared = LanguageDeclaration.model_validate(language_doc.data)
    except ValidationError as error:
        return None, _errors(language_doc, error)
    pictures, errors = load_pictures(code)
    if errors:
        return None, errors
    lang = Language(code, folder, lexicon, declared, lexemes_doc, language_doc, pictures)
    compose(lang, lang=code, lexicons=str(root))
    return lang, []


def compose(target: Language, cli: CoreCli | None = None, /, **where: Any) -> None:
    """Fills in each composite's derived fields (ADR 0170) where its entry stores none. Core derives
    them (core-cli `composites`, the one place a composite's form is made: `where` names the
    language as its realisation ops take it); only the fields it derives are taken, onto the
    entries as Python read them."""
    if not any(entry.lexemes is not None for entry in target.lexicon.lexemes):
        return
    from nabu.corecli import CoreCli, CoreCliError

    try:
        if cli is not None:
            answer = cli.result("composites", **where)
        else:
            with CoreCli() as own:
                answer = own.result("composites", **where)
    except CoreCliError as error:
        target.compose_error = str(error)
        return
    target.composites = {str(c["lexeme"]): c for c in answer["composites"]}
    lexemes = list(target.lexicon.lexemes)
    for i, entry in enumerate(lexemes):
        made = target.composites.get(str(entry.id))
        if made is None:
            continue
        update: dict[str, Any] = {}
        if entry.form is None and "form" in made:
            update["form"] = made["form"]
        if entry.pos is None and "pos" in made:
            update["pos"] = made["pos"]
        feats = {str(k): str(v) for k, v in (entry.feats or {}).items()}
        given: dict[str, Any] = made.get("feats") or {}
        added = {str(k): str(v) for k, v in given.items() if k not in feats}
        if added:
            update["feats"] = {**feats, **added}
        if update:
            data = entry.model_dump(mode="json", by_alias=True, exclude_none=True)
            lexemes[i] = Lexeme.model_validate({**data, **update})
    target.lexicon = target.lexicon.model_copy(update={"lexemes": lexemes})


def sorted_feats(feats: Mapping[str, str] | None) -> dict[str, str]:
    return {k: str(feats[k]) for k in sorted(feats)} if feats else {}


def taught_values(feats: Mapping[str, str] | None, taught: Sequence[str] | set[str]) -> list[str]:
    """The feature values of a token's lexeme that a node of the course introduces, in the order
    of their names."""
    out: list[str] = []
    for name in sorted(feats or {}):
        for value in str((feats or {})[name]).split(","):
            ident = feature_id(name, value)
            if ident in taught and ident not in out:
                out.append(ident)
    return out
