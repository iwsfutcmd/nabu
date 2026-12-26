"""One meaning per picture (courses/images/README.md): which lexemes may share a picture, in one
course (`image.meanings`, an error: two words on one picture card) and in every course that uses
the folder (`image.meanings-across`, a warning: what the folder says a picture shows)."""

from __future__ import annotations

from collections.abc import Iterable, Mapping
from dataclasses import dataclass
from functools import cache
from pathlib import Path
from typing import Any, cast

import regex

from nabu import yamlio
from nabu.paths import IMAGES, LANGUAGES

_QUALIFIER_END = regex.compile(r"\s*(\((?:[^()]|(?1))*\))\s*$")
_QUALIFIER_START = regex.compile(r"^\s*(\((?:[^()]|(?1))*\))\s*")


@dataclass(frozen=True)
class Pictured:
    """A lexeme with a picture: what the sense check reads of it."""

    language: str
    id: str
    concept: str | None
    gloss: Mapping[str, str]


def sense(gloss: str) -> str:
    """A gloss or one of its senses without the parenthesis that closes or opens it: it says how
    or where the word is said (sun (Persian), name (honouring), (university) student), not what
    it means."""
    s = gloss.strip()
    s = _QUALIFIER_END.sub("", s) or s
    return _QUALIFIER_START.sub("", s) or s


def senses(gloss: str) -> set[str]:
    """A gloss's senses: its parts split on `;`, and the words each lists split on `,` (house,
    home), each without its qualifier."""
    out: set[str] = set()
    for part in gloss.split(";"):
        out.add(sense(part))
        out |= {sense(word) for word in part.split(",")}
    return out


def _same_concept(a: Pictured, b: Pictured) -> bool:
    return a.language == b.language and a.concept is not None and a.concept == b.concept


def one_meaning(a: Pictured, b: Pictured, languages: Iterable[str]) -> bool:
    """Whether two lexemes of a course may share a picture: they share a `concept`, or in a
    support language one's whole gloss is one of the other's senses."""
    if _same_concept(a, b):
        return True
    for language in languages:
        ga, gb = a.gloss.get(language), b.gloss.get(language)
        if (
            ga is not None
            and gb is not None
            and (sense(gb) in senses(ga) or sense(ga) in senses(gb))
        ):
            return True
    return False


def _ordered_senses(gloss: str) -> list[str]:
    """A gloss's senses in its own order, the words a sense lists before the sense."""
    out: list[str] = []
    for part in gloss.split(";"):
        words = part.split(",")
        for s in [*(words if len(words) > 1 else []), part]:
            if sense(s) not in out:
                out.append(sense(s))
    return out


def meaning(users: list[Pictured], languages: Iterable[str]) -> str | None:
    """The one meaning a picture shows for all its users: a sense every user's gloss has (the
    lexemes of one language sharing a concept count as one user, with all their senses), in a
    support language; a user's whole gloss first. None where the users share no sense."""
    for language in languages:
        if any(language not in u.gloss for u in users):
            continue
        groups: dict[tuple[str, str] | int, set[str]] = {}
        for i, u in enumerate(users):
            key = (u.language, u.concept) if u.concept is not None else i
            groups.setdefault(key, set()).update(senses(u.gloss[language]))
        sets = list(groups.values())
        common = sets[0].intersection(*sets[1:]) if sets else set[str]()
        whole = [sense(u.gloss[language]) for u in users]
        ordered = [s for u in users for s in _ordered_senses(u.gloss[language])]
        found = next((s for s in [*whole, *ordered] if s in common), None)
        if found is not None:
            return found
    return None


def pictured(entry: Mapping[str, object], language: str) -> Pictured:
    gloss = entry.get("gloss")
    concept = entry.get("concept")
    return Pictured(
        language=language,
        id=str(entry.get("id")),
        concept=str(concept) if concept is not None else None,
        gloss={str(k): str(v) for k, v in cast(dict[Any, Any], gloss).items()}
        if isinstance(gloss, dict)
        else {},
    )


def folder_users(languages: Path = LANGUAGES) -> dict[Path, list[Pictured]]:
    """Every language's lexemes with a picture, by the picture's file (resolved): who uses each
    picture of the shared folder, whichever course teaches them."""
    files = sorted((IMAGES / "lexemes").glob("*.yaml"))
    read = [(f, languages / f.stem / "lexemes.yaml") for f in files]
    return _folder_users(tuple((f, x, f.stat().st_mtime_ns, x.stat().st_mtime_ns) for f, x in read))


@cache
def _folder_users(files: tuple[tuple[Path, Path, int, int], ...]) -> dict[Path, list[Pictured]]:
    out: dict[Path, list[Pictured]] = {}
    for file, lexicon, _, _ in files:
        pictures = _mapping(file)["pictures"]
        entries = {str(e["id"]): e for e in _mapping(lexicon)["lexemes"]}
        for lexeme, image in pictures.items():
            if lexeme in entries:
                path = (IMAGES / str(image["file"])).resolve()
                out.setdefault(path, []).append(pictured(entries[lexeme], file.stem))
    return out


def _mapping(file: Path) -> dict[str, Any]:
    return cast(dict[str, Any], yamlio.load(file.read_text(encoding="utf-8")))
