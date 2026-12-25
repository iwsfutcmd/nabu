"""The heads the merge finds for a course's words (ADR 0158 carried to phrases; core `findHeads`).

A course's tokens state no head and no relation where nothing in the language needed them. Core
finds them by the one merge across words (language.yaml `phrase`): a word attaches onto another by
a relation where the two, merged, are what the sentence writes and the head marks a value the word
decides (chg's verb its subject's person). This module asks core-cli `find-heads` for every form
of the course in one orthography and reports what it found and what it left unsettled: the review
list a composed sentence (a subject swapped) will stand on. Never matched or realised in Python.
"""

from __future__ import annotations

from collections.abc import Iterable, Iterator, Sequence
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
    #: Words a conjunction joins under one head (sk Tu je stôl a stolička), which have none of their
    #: own to state: not among `unsettled` (#30, the owner's ruling of 2026-12-24).
    joined: list[tuple[int, list[Relation]]] = field(default_factory=lambda: [])
    error: str | None = None
    #: Words whose head the source states, or core found in their own clause, that could also take
    #: another head with no word of theirs by that relation: one subject of two verbs (bar Mir essn
    #: Brot und trinkn Milch). A swap of such a word would remake one head and leave the other as it
    #: was, so none is made.
    shared: frozenset[int] = frozenset()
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


def word_of(n: int, site: Site, stated: tuple[int, str] | None = None) -> dict[str, Any]:
    """A site as core-cli's phrase word: its lexemes as the realiser takes them, and the head (a
    word's number) and relation its source states, if any."""
    lexemes = [
        {
            "lexeme": str(w["lexeme"]),
            **({"feats": w["feats"]} if w.get("feats") else {}),
            **({"base": True} if w.get("base") else {}),
        }
        for w in (site.merged or site.written)
    ]
    return {
        "n": n,
        "lexemes": lexemes,
        **({} if stated is None else {"head": stated[0], "rel": stated[1]}),
    }


def stated_heads(sites: list[Site]) -> dict[int, tuple[int, str]]:
    """The heads a form's source states, by word: a lexeme's `head` names another lexeme's `n`,
    which is in some word of the form (each word numbered from 1, as `word_of`)."""
    word_of_lexeme = {
        n: w for w, site in enumerate(sites, 1) for n, _, _ in site.relations if n is not None
    }
    out: dict[int, tuple[int, str]] = {}
    for w, site in enumerate(sites, 1):
        for _, head, rel in site.relations:
            # A relation between two lexemes of one word (apc's article on its noun, written as one
            # token in Arabic script) joins no words: the word states no head by it.
            if (
                head is not None
                and rel is not None
                and head in word_of_lexeme
                and word_of_lexeme[head] != w
            ):
                out[w] = (word_of_lexeme[head], rel)
    return out


def _left_alone(
    found: Sequence[Relation], rel: str, heads: Iterable[dict[str, Any]], own: int
) -> bool:
    """Whether a word under `own` by `rel` could stand under another of `heads` that has no word by
    that relation: the two heads share it."""
    others = (int(h["head"]) for h in heads if str(h["rel"]) == rel)
    return any(h != own and not any(r.head == h and r.rel == rel for r in found) for h in others)


def find(report: TokenReport, orth: str, cli: CoreCli) -> list[FormHeads]:
    """Every form of the course in `orth`, with the heads core finds for its words. A language
    that states no `phrase` merges nothing across words: its forms carry only the heads their
    source states, nothing unsettled (a lexical swap still stands on them, ADR 0171)."""
    source = language_args(report.lang)
    forms = _forms((c.site for c in report.checks), orth)
    if not report.lang.declared.phrase:
        return [
            FormHeads(
                sites[0].item,
                sites[0].orth,
                sites[0].file,
                sites[0].line,
                [s.surface for s in sites],
                found=sorted(
                    (Relation(n, h, rel) for n, (h, rel) in stated_heads(sites).items()),
                    key=lambda r: r.n,
                ),
                sites=sites,
            )
            for sites in forms
        ]
    requests = [
        {
            "op": "find-heads",
            **source,
            "words": [word_of(n, s, stated_heads(sites).get(n)) for n, s in enumerate(sites, 1)],
            "spellings": False,
        }
        for sites in forms
    ]
    # Where the source states a head, the heads core would find without it: a stated word another
    # head could take as well, which has no word of its own by that relation, is shared.
    unstated = [
        {
            "op": "find-heads",
            **source,
            "words": [word_of(n, s) for n, s in enumerate(sites, 1)],
            "spellings": False,
        }
        for sites in forms
        if stated_heads(sites)
    ]
    alone: Iterator[dict[str, Any]] = iter(cli.batch(unstated) if unstated else [])
    out: list[FormHeads] = []
    for sites, result in zip(forms, cli.batch(requests), strict=True):
        without: dict[str, Any] | None = next(alone) if stated_heads(sites) else None
        first = sites[0]
        where = (first.item, first.orth, first.file, first.line, [s.surface for s in sites])
        if not result["ok"]:
            error = result["error"]
            out.append(FormHeads(*where, error=str(error.get("kind", error)), sites=sites))
            continue
        heads = result["value"]
        found = [Relation(int(f["n"]), int(f["head"]), str(f["rel"])) for f in heads["found"]]
        # A head the source states is a relation of the form too (core keeps it as stated).
        found += [Relation(n, h, rel) for n, (h, rel) in stated_heads(sites).items()]
        found.sort(key=lambda r: r.n)
        unsettled = [
            (
                int(u["n"]),
                [Relation(int(u["n"]), int(h["head"]), str(h["rel"])) for h in u["heads"]],
            )
            for u in heads["unsettled"]
            if not u.get("joined")
        ]
        joined = [
            (
                int(u["n"]),
                [Relation(int(u["n"]), int(h["head"]), str(h["rel"])) for h in u["heads"]],
            )
            for u in heads["unsettled"]
            if u.get("joined")
        ]
        stated = stated_heads(sites)
        shared: set[int] = set()

        # A word core places in its own clause, that a verb of another clause could take too (es yo
        # era pobre pero soy rico), is shared as a stated one is.
        for f in heads["found"]:
            if _left_alone(found, str(f["rel"]), f.get("across", []), int(f["head"])):
                shared.add(int(f["n"]))
        if without is not None and without["ok"]:
            for u in [*without["value"]["unsettled"], *without["value"]["found"]]:
                n = int(u["n"])
                if n not in stated:
                    continue
                own, rel = stated[n]
                # Unsettled, every head it could take; found, its head and those of other clauses.
                could = u["heads"] if "heads" in u else [u, *u.get("across", [])]
                if _left_alone(found, rel, could, own):
                    shared.add(n)
        out.append(
            FormHeads(
                *where,
                found=found,
                unsettled=unsettled,
                joined=joined,
                shared=frozenset(shared),
                sites=sites,
            )
        )
    return out


def format_report(forms: Sequence[FormHeads]) -> list[str]:
    """Counts, then each form with what was found (`word -rel-> head`), unsettled (`?`) or an
    error (`✗`), as file:line."""
    found = sum(len(f.found) for f in forms)
    unsettled = sum(len(f.unsettled) for f in forms)
    joined = sum(len(f.joined) for f in forms)
    errors = sum(1 for f in forms if f.error is not None)
    lines = [
        f"{len(forms)} forms: {sum(1 for f in forms if f.found)} with a head found, "
        f"{found} relations found, {unsettled} words unsettled, "
        f"{joined} joined by a conjunction, {errors} errors"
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
        for n, heads in f.joined:
            could = " or ".join(f"-{h.rel}-> {word[h.head - 1]}" for h in heads)
            lines.append(f"{where}: & {word[n - 1]} {could}")
    return lines
