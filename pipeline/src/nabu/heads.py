"""The heads the merge finds for a course's words (ADR 0158 carried to phrases; core `findHeads`).

A course's tokens state no head and no relation where nothing in the language needed them. Core
finds them by the one merge across words (language.yaml `phrase`): a word attaches onto another by
a relation where the two, merged, are what the sentence writes and the head marks a value the word
decides (chg's verb its subject's person). This module asks core-cli `find-heads` for every form
of the course in one orthography and reports what it found and what it left unsettled: the review
list a composed sentence (a subject swapped) will stand on. Never matched or realised in Python.
"""

from __future__ import annotations

from collections.abc import Iterable, Sequence
from dataclasses import dataclass, field
from typing import Any

from nabu.corecli import CoreCli
from nabu.forms import Site, TokenReport, language_args


@dataclass(frozen=True)
class Relation:
    """Word `n` of a form merges onto word `head` by `rel` (words counted from 1, lexical tokens
    only)."""

    n: int
    head: int
    rel: str


@dataclass(frozen=True)
class FormHeads:
    """One form of an item (a sentence, or a story's line) in one orthography: its words'
    surfaces, the relations found, the words left unsettled with the heads each could take, or
    core's error."""

    item: str
    orth: str
    file: str
    line: int
    surfaces: list[str]
    found: list[Relation] = field(default_factory=lambda: [])
    unsettled: list[tuple[int, list[Relation]]] = field(default_factory=lambda: [])
    error: str | None = None
    #: Its tokens, word by word (word n is `sites[n - 1]`).
    sites: list[Site] = field(default_factory=lambda: [], compare=False, repr=False)


def _forms(sites: Iterable[Site], orth: str) -> list[list[Site]]:
    """The sites of each form in `orth`, in course order (a form's sites are consecutive)."""
    out: list[list[Site]] = []
    for site in sites:
        if site.orth != orth:
            continue
        if out and out[-1][0].item == site.item:
            out[-1].append(site)
        else:
            out.append([site])
    return out


def word_of(n: int, site: Site) -> dict[str, Any]:
    """A site as core-cli's phrase word: its lexemes as the realiser takes them."""
    lexemes = [
        {
            "lexeme": str(w["lexeme"]),
            **({"feats": w["feats"]} if w.get("feats") else {}),
            **({"base": True} if w.get("base") else {}),
        }
        for w in (site.merged or site.written)
    ]
    return {"n": n, "lexemes": lexemes}


def find(report: TokenReport, orth: str, cli: CoreCli) -> list[FormHeads]:
    """Every form of the course in `orth`, with the heads core finds for its words. Empty for a
    language that states no `phrase`."""
    if not report.lang.declared.phrase:
        return []
    source = language_args(report.lang)
    forms = _forms((c.site for c in report.checks), orth)
    requests = [
        {
            "op": "find-heads",
            **source,
            "words": [word_of(n, s) for n, s in enumerate(sites, 1)],
            "spellings": False,
        }
        for sites in forms
    ]
    out: list[FormHeads] = []
    for sites, result in zip(forms, cli.batch(requests), strict=True):
        first = sites[0]
        where = (first.item, first.orth, first.file, first.line, [s.surface for s in sites])
        if not result["ok"]:
            error = result["error"]
            out.append(FormHeads(*where, error=str(error.get("kind", error)), sites=sites))
            continue
        heads = result["value"]
        found = [Relation(int(f["n"]), int(f["head"]), str(f["rel"])) for f in heads["found"]]
        unsettled = [
            (
                int(u["n"]),
                [Relation(int(u["n"]), int(h["head"]), str(h["rel"])) for h in u["heads"]],
            )
            for u in heads["unsettled"]
        ]
        out.append(FormHeads(*where, found=found, unsettled=unsettled, sites=sites))
    return out


def format_report(forms: Sequence[FormHeads]) -> list[str]:
    """Counts, then each form with what was found (`word -rel-> head`), unsettled (`?`) or an
    error (`✗`), as file:line."""
    found = sum(len(f.found) for f in forms)
    unsettled = sum(len(f.unsettled) for f in forms)
    errors = sum(1 for f in forms if f.error is not None)
    lines = [
        f"{len(forms)} forms: {sum(1 for f in forms if f.found)} with a head found, "
        f"{found} relations found, {unsettled} words unsettled, {errors} errors"
    ]
    for f in forms:
        word = f.surfaces
        where = f"{f.file}:{f.line}: {f.item}"
        if f.error is not None:
            lines.append(f"{where}: ✗ {f.error}")
        for r in f.found:
            lines.append(f"{where}: {word[r.n - 1]} -{r.rel}-> {word[r.head - 1]}")
        for n, heads in f.unsettled:
            could = " or ".join(f"-{h.rel}-> {word[h.head - 1]}" for h in heads)
            lines.append(f"{where}: ? {word[n - 1]} {could}")
    return lines
