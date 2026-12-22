"""Vowel marks an orthography can leave out (ADR 0053).

The compiler adds them to a course's words from its vocalization; the course source, the voices
and the corrections tool work with the letters alone, so they compare text without them.
"""

from __future__ import annotations

from collections.abc import Callable
from functools import cache

import regex

from nabu import yamlio
from nabu.paths import PROFILES
from nabu.schema.models import OrthographyProfile


@cache
def _profile(orthography: str) -> OrthographyProfile | None:
    for path in sorted(PROFILES.glob("*.yaml")):
        data = yamlio.load(path.read_text(encoding="utf-8"))
        if data.get("id") == orthography:
            return OrthographyProfile.model_validate(data)
    return None


@cache
def word_mark(orthography: str) -> str | None:
    """The invisible mark the orthography's source puts between words (ADR 0174), if any: the app
    shows the words without it."""
    profile = _profile(orthography)
    return None if profile is None else profile.segmentation.wordMark


@cache
def _marks(orthography: str) -> regex.Pattern[str] | None:
    profile = _profile(orthography)
    if profile is None:
        return None
    parts: list[str] = []
    if profile.match and profile.match.marks:
        parts.append(profile.match.marks.set)
    mark = profile.segmentation.wordMark
    if mark is not None:
        parts.append(regex.escape(mark))
    return regex.compile("|".join(parts)) if parts else None


def remark(text: str, surfaces: list[str], mark: str) -> str:
    """`text` with the word mark put back between every two of its tokens that meet (the tokens
    lie in it in order, with nothing but spaces and punctuation between them)."""
    out: list[str] = []
    pos = 0
    previous_end = -1
    for s in surfaces:
        at = text.find(s, pos)
        if at < 0:
            return text
        out.append(text[pos:at])
        if at == previous_end and out:
            out.append(mark)
        out.append(s)
        pos = previous_end = at + len(s)
    out.append(text[pos:])
    return "".join(out)


def unmarker(orthography: str) -> Callable[[str], str]:
    """Takes out the vowel marks the orthography's profile lets a text go without
    (`match.marks`), and the marks its source puts between words (`segmentation.wordMark`); the
    identity for an orthography without them."""
    marks = _marks(orthography)
    if marks is None:
        return lambda s: s
    return lambda s: marks.sub("", s)
