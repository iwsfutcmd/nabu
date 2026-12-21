"""Sandhi as data (#226, #338): which of a word's `beside` spelling variations it takes beside its
neighbours, as an orthography profile's `writing.beside` says (grc's grave, an enclitic's accent,
ἔστι, οὐκ/οὐχ, ἐξ, elision, the movable ν; sk's v/vo). The gate builder (`nabu gates build`) and
the composer (`nabu compose`, the compiler's composed sentences) both write a sentence's words
with it. Pure: core's spellings of each word (core-cli `spell`, with their alternatives) are given.
"""

from __future__ import annotations

import re
import unicodedata
from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from typing import Any, cast

from nabu.lexicon import Language
from nabu.schema.models import BesideWriting


def nfc(text: str) -> str:
    return unicodedata.normalize("NFC", text)


def matches(pattern: str, text: str) -> bool:
    """Whether a `writing.beside` pattern is found in a word (both decomposed)."""
    return re.search(unicodedata.normalize("NFD", pattern), text) is not None


def choose(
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


def enclitic(
    lang: Language, lexemes: Sequence[Mapping[str, Any]], realisation: Mapping[str, Any]
) -> tuple[bool, str]:
    """Whether the word is enclitic (its base lexeme's `enclitic`, or that of the stored form
    it takes), and the form it is written from: of a form and its free variants (grc εἰμί's
    present, cited ἐστί(ν) beside ἐστι(ν)), the one stored enclitic, whose accent its
    sentence gives it."""
    form = str(realisation["form"])
    base = next((x for x in lexemes if x.get("base")), lexemes[0] if len(lexemes) == 1 else None)
    entry = None if base is None else lang.get(str(base["lexeme"]))
    if entry is None:
        return False, form
    if entry.enclitic:
        return True, form
    stored = {nfc(str(f.form)) for f in entry.forms or [] if f.enclitic and f.form}
    for candidate in [form, *(str(x) for x in cast(list[Any], realisation.get("free") or []))]:
        if nfc(candidate) in stored:
            return True, candidate
    return False, form


@dataclass(frozen=True)
class Written:
    """A word as its neighbours call for: core's spelling with the variations `by`, and, where
    some of them are `optional` (grc's elision, the movable ν), the spelling without those
    (`plain`; None where it is the same), which an accept set takes too."""

    surface: str
    by: list[str]
    plain: str | None = None


def sandhi(
    entries: Sequence[BesideWriting],
    ids: set[str],
    spellings: Sequence[Mapping[str, Any] | None],
    enclitics: Sequence[bool],
    contexts: Sequence[Sequence[str]],
    joined: Sequence[bool],
) -> list[Written | None]:
    """Each word of a sentence written as its neighbours call for (`writing.beside`): of core's
    spellings of it (`spellings`, each with its alternatives; None where it has none), the one
    taking the `beside` variations (`ids`) whose entries hold there. A word's neighbours are read
    as core spells them alone and as `enclitics` says, unless they take an `orthotone` variation
    (grc's ἔστι: no enclitic then, to itself or to its neighbours); `contexts` are each word's
    senses (grc's existential), and `joined[i]` says whether word i and the next stand side by
    side with no mark between."""
    n = len(spellings)
    alone = [
        unicodedata.normalize("NFD", "" if s is None else str(s["spelling"])) for s in spellings
    ]

    def joined_to_next(i: int) -> bool:
        return 0 <= i < n - 1 and joined[i]

    def holds(e: BesideWriting, i: int, encl: Sequence[bool]) -> bool:
        if e.enclitic is not None and e.enclitic != encl[i]:
            return False
        if e.context is not None and e.context not in contexts[i]:
            return False
        if e.matches is not None and not matches(e.matches, alone[i]):
            return False
        for side, j in ((e.previous, i - 1), (e.next, i + 1)):
            if side is None:
                continue
            word = joined_to_next(j) if j < i else joined_to_next(i)
            if side.word is not None and side.word != word:
                return False
            if side.enclitic is not None and (not word or side.enclitic != encl[j]):
                return False
            if side.matches is not None and (not word or not matches(side.matches, alone[j])):
                return False
        return True

    def wanted(encl: Sequence[bool]) -> list[list[str]]:
        out: list[list[str]] = []
        for i in range(n):
            takes: list[str] = []
            for e in entries:
                if e.take not in takes and holds(e, i, encl):
                    takes.append(e.take)
            out.append(takes)
        return out

    orthotone = {e.take for e in entries if e.orthotone}
    chose = [choose(s, t, ids) for s, t in zip(spellings, wanted(enclitics), strict=True)]
    settled = [
        e and not (c is not None and orthotone & set(c[1]))
        for e, c in zip(enclitics, chose, strict=True)
    ]
    optional = {e.take for e in entries if e.optional}
    out: list[Written | None] = []
    for s, takes in zip(spellings, wanted(settled), strict=True):
        picked = choose(s, takes, ids)
        if picked is None:
            out.append(None)
            continue
        plain: str | None = None
        if optional & set(picked[1]):
            # The word without them is right too (grc's elision, #339).
            without = choose(s, [x for x in takes if x not in optional], ids)
            if without is not None and without[0] != picked[0]:
                plain = without[0]
        out.append(Written(picked[0], picked[1], plain))
    return out
