"""The rules of phrases a course teaches and how its gate sentences could ask them (ADR 0172,
amendment of 2026-12-30, step 2: count, report only).

An atom is a relation and what it decides (core `phraseAtoms`): an adjective takes its noun's
gender (`phrase:amod|Gender`), a verb its subject's person (`phrase:nsubj|Person`), a subject the
nominative (`phrase:nsubj|as`), an adjective its place (`phrase:amod|at`). An instance is a pair of
words in that relation, and a new one a pair the learner has never seen together there. So, for
each track: the pairs its lessons and its stories write, and those only its gate sentences do. Two
new pairs establish a rule, each with another value where it has one, and, of a feature the noun
has of its own (its gender), one of the two with a noun that hides it or misleads (es noche, mano).
What the gates lack for that is the atom's `lack`.

Heads are the ones stated, found and placed (nabu.heads). Nothing here realises: core reads the
atoms."""

from __future__ import annotations

from collections import defaultdict
from collections.abc import Iterable, Sequence
from dataclasses import dataclass, field
from itertools import combinations
from typing import Any, cast

from nabu.atoms import MAIN, base_of
from nabu.corecli import CoreCli
from nabu.forms import TokenReport, language_args
from nabu.heads import FormHeads, heads_of, words_of
from nabu.schema.models import BundleUnit

#: New pairs that establish a rule (as core's `ESTABLISHING_HOSTS`: ADR 0172, ruling 3).
ESTABLISHING_PAIRS = 2
#: What the gate sentences of a track lack to establish a rule its lessons write, the least first
#: (`Counts.lack`); `one-value` where the lessons themselves give nothing to tell apart.
LACKS = ("ok", "one-value", "noun", "values", "pairs")

Pair = tuple[str, str]


@dataclass(frozen=True)
class Use:
    """One place an item uses a rule: the word showing it (its number among the item's words) and
    the one that decides it, both as lexemes (`pair`), the value there and what the deciding noun
    shows of it."""

    atom: str
    item: str
    n: int
    decided_by: int
    pair: Pair
    value: str | None = None
    noun: str | None = None


@dataclass
class Counts:
    """One atom on one track: the pairs its lessons and its stories write, each with the items; the
    values its lessons write; and its gate sentences' uses on a pair neither writes."""

    lessons: dict[Pair, set[str]] = field(default_factory=lambda: defaultdict(set))
    stories: dict[Pair, set[str]] = field(default_factory=lambda: defaultdict(set))
    values: set[str] = field(default_factory=lambda: set())
    fresh: list[Use] = field(default_factory=lambda: [])

    def lack(self) -> str:
        """What the new pairs lack: `pairs` (fewer than two), `values` (all of one value), `noun`
        (no two of two values where one has a noun that does not show its own), or nothing (`ok`).
        `one-value` where the lessons write one value alone (mr's objects are all third persons):
        the course teaches an ending there, and no rule that chooses it."""
        if len(self.values) == 1:
            return "one-value"
        by_pair = {u.pair for u in self.fresh}
        if len(by_pair) < ESTABLISHING_PAIRS:
            return "pairs"
        twos = [(a, b) for a, b in combinations(self.fresh, 2) if a.pair != b.pair]
        differ = [t for t in twos if t[0].value != t[1].value]
        if any(u.value is not None for u in self.fresh):
            if not differ:
                return "values"
            twos = differ
        if any(u.noun is not None for u in self.fresh) and not any(
            u.noun in ("hides", "misleads") for t in twos for u in t
        ):
            return "noun"
        return "ok"


@dataclass
class Phrases:
    course: str
    tracks: list[str]
    #: atom → track → its counts, on the tracks whose lessons write it.
    atoms: dict[str, dict[str, Counts]]


def uses(report: TokenReport, forms: Sequence[FormHeads], cli: CoreCli) -> list[Use]:
    """Every use of a phrase's rules in `forms` (with their heads placed: `nabu.heads.place`)."""
    if not report.lang.declared.phrase:
        return []
    source = language_args(report.lang)
    results = cli.batch(
        [
            {
                "op": "phrase-atoms",
                **source,
                "words": words_of(f.sites, heads_of(f)),
                "spellings": False,
            }
            for f in forms
        ]
    )
    out: list[Use] = []
    for f, found in zip(forms, results, strict=True):
        bases = [base_of(s.written) for s in f.sites]
        for a in cast(list[dict[str, Any]], found):
            shows, decides = bases[int(a["n"]) - 1], bases[int(a["with"]) - 1]
            if shows is None or decides is None:
                continue
            # A case a role asks (`as`) is one value by its nature: nothing to tell apart there.
            value = a.get("value") if a["by"] != "as" else None
            out.append(
                Use(
                    str(a["atom"]),
                    f.item,
                    int(a["n"]),
                    int(a["with"]),
                    (str(shows["lexeme"]), str(decides["lexeme"])),
                    None if value is None else str(value),
                    a.get("noun"),
                )
            )
    return out


def _kinds(units: Iterable[BundleUnit]) -> dict[str, tuple[str, str]]:
    """Item id → its track, and whether it is a lesson's, a story's or a gate's."""
    out: dict[str, tuple[str, str]] = {}
    for u in units:
        track = str(u.track) if u.track else MAIN
        out.update({str(s.id): (track, "lesson") for s in u.sentences})
        out.update({str(s.id): (track, "gate") for s in u.gates or []})
        out.update({str(s.id): (track, "story") for s in u.stories or []})
    return out


def count(
    course: str,
    report: TokenReport,
    units: Sequence[BundleUnit],
    placed: Sequence[FormHeads],
    cli: CoreCli,
) -> Phrases:
    """Each rule of a phrase the course's lessons write, by track. `placed`: its forms in one
    orthography, with every head stated, found and placed (`nabu.heads.place`)."""
    where = _kinds(units)
    atoms: dict[str, dict[str, Counts]] = defaultdict(lambda: defaultdict(Counts))
    gates: list[tuple[str, Use]] = []
    for u in uses(report, placed, cli):
        track, kind = where.get(u.item.split("#", 1)[0], (None, None))
        if track is None:
            continue
        if kind == "gate":
            gates.append((track, u))
            continue
        counts = atoms[u.atom][track]
        (counts.lessons if kind == "lesson" else counts.stories)[u.pair].add(u.item)
        if kind == "lesson" and u.value is not None:
            counts.values.add(u.value)
    for track, u in gates:
        counts = atoms.get(u.atom, {}).get(track)
        if counts is not None and u.pair not in counts.lessons and u.pair not in counts.stories:
            counts.fresh.append(u)
    tracks = list(dict.fromkeys([MAIN, *(str(u.track) for u in units if u.track)]))
    return Phrases(
        course,
        tracks,
        {
            atom: {t: c for t, c in by.items() if c.lessons}
            for atom, by in sorted(atoms.items())
            if any(c.lessons for c in by.values())
        },
    )


def lacking(p: Phrases) -> dict[str, int]:
    """Track → the rules its lessons write that its gate sentences cannot establish."""
    fine = ("ok", "one-value")
    return {
        t: sum(1 for by in p.atoms.values() if t in by and by[t].lack() not in fine)
        for t in p.tracks
    }


def summary(p: Phrases) -> dict[str, Any]:
    """The counts as data (`nabu atoms --json`)."""
    return {
        atom: {
            t: {
                "lessons": len(c.lessons),
                "stories": len(c.stories),
                "new": len({u.pair for u in c.fresh}),
                "values": sorted({u.value for u in c.fresh if u.value is not None}),
                "lack": c.lack(),
            }
            for t, c in by.items()
        }
        for atom, by in p.atoms.items()
    }


def format_report(p: Phrases) -> list[str]:
    """For each rule and track: its lessons' pairs / its stories' / its gates' new ones, the values
    of the new ones, and `!` with what they lack."""
    if not p.atoms:
        return []
    lines = [f"## phrases: {len(p.atoms)} (lesson pairs/story pairs/new pairs in gates)"]
    for t in p.tracks:
        mine = [by[t].lack() for by in p.atoms.values() if t in by]
        told = ", ".join(f"{mine.count(k)} {k}" for k in LACKS if k in mine)
        lines.append(f"  {t}: {told or 'none'}")
    for atom, by in p.atoms.items():
        cols: list[str] = []
        for t in p.tracks:
            c = by.get(t)
            if c is None:
                cols.append(f"{t} -")
                continue
            values = sorted({u.value for u in c.fresh if u.value is not None})
            new = len({u.pair for u in c.fresh})
            said = f" ({', '.join(values)})" if values else ""
            lack = c.lack()
            flag = "" if lack == "ok" else f" !{lack}"
            cols.append(f"{t} {len(c.lessons)}/{len(c.stories)}s/{new}n{said}{flag}")
        lines.append(f"  {atom}: {'; '.join(cols)}")
    return lines
