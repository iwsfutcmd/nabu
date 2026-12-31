"""Parity with chg (issue #31, epic #30): each course's stages R, P, C, G and T, measured.

The epic's table says what "at chg's level" means; this module reads, for one compiled course,
where it stands on each stage:

- **R** rules ready for gates: the rewrites (language.yaml `phonology`) with no branch, the rule
  ids (rewrites' and realisation rules') that `rules[]` does not name for learners, and per track
  the atoms the track writes on fewer than two lesson words (nabu.atoms `Report.status`), the
  class-chosen allomorphs apart (core's `patterns`: an atom whose allomorphs name a class, the
  base's own values, its part of speech or its form; issue #102).
- **P** the phrase merge: whether language.yaml states `phrase` and which of its mechanisms
  (`agrees`, `as`, `marks`, …), the words `nabu heads` leaves unsettled or fails on, those that
  agree with a noun and whose place beside it leaves open which (`placeOpen`), per
  track the rules of phrases its gate sentences cannot establish (`rulesUngated`: nabu.phrases), the
  conformance vectors of the phrase ops for the language, and `grading.variant-missing`.
- **C** composed sentences: `composed`, `lexicalSwaps`, and the composed sentences the bundle
  ships.
- **G** gate pools: per track the gate sentences against the minimum `nabu gates` reports
  (`Needs.pool`), and the `gate.missing` warnings.
- **T** tracks: the course's tracks and their kinds.

Every number is read off what the compiler already worked out (`Compiled.atoms`,
`.gate_needs`, `.heads`, its diagnostics and bundle units); only where the compiler had no reason
to work one out (the atoms report of a course with no gate sentences, the heads of a language
whose sentences no step asked about) is the same code path run here. Nothing is realised, spelled
or matched in Python.

The record of every course's report is docs/parity/record.json; `nabu parity --write` rewrites
it, and pipeline/tests/test_parity.py fails when a course's report differs from it.
"""

from __future__ import annotations

import json
from collections import Counter
from collections.abc import Iterable, Mapping
from pathlib import Path
from typing import Any, cast

from nabu.atoms import MAIN, SHORT, report, scheme_relations
from nabu.compiler.build import Compiled
from nabu.compiler.diagnostics import Diagnostics
from nabu.corecli import CoreCli
from nabu.gates import measure
from nabu.heads import find, place
from nabu.paths import KATANTRA, REPO
from nabu.phrases import count, lacking

#: The committed record of every course's report.
RECORD = REPO / "docs" / "parity" / "record.json"
#: How to write the record again (named in the test's failure message).
UPDATE = "cd pipeline && uv run nabu parity --write"
#: Core-cli ops that run the merge across words (ADR 0158 carried to phrases).
PHRASE_OPS = frozenset(
    {
        "realise-phrase",
        "find-heads",
        "place-heads",
        "phrase-atoms",
        "phrase-swaps",
        "phrase-variants",
        "phrase-puts",
    }
)
#: The mechanisms a phrase role's `on` may state (language.yaml `phrase`).
MECHANISMS = ("agrees", "as", "brings", "drop", "listed", "marks", "marksOnly", "unmarked")
#: The mechanisms a phrase role states beside `on`.
ROLE_MECHANISMS = ("bare", "binding", "clause", "realises")


def phrase_vectors(lang: str, root: Path = KATANTRA / "vectors") -> int:
    """Katantra's vectors (packages/katantra/vectors/*.json) of the phrase ops for `lang`."""
    n = 0
    for path in sorted(root.glob("*.json")):
        data: Any = json.loads(path.read_text(encoding="utf-8"))
        vectors: Any = cast(dict[str, Any], data).get("vectors") if isinstance(data, dict) else data
        if not isinstance(vectors, list):
            continue
        for v in cast(list[Any], vectors):
            if not isinstance(v, dict):
                continue
            vector = cast(dict[str, Any], v)
            args = vector.get("args")
            if (
                vector.get("op") in PHRASE_OPS
                and isinstance(args, dict)
                and cast(dict[str, Any], args).get("lang") == lang
            ):
                n += 1
    return n


def _ons(on: Mapping[str, Any]) -> Iterable[Mapping[str, Any]]:
    yield on
    for alt in cast(list[Mapping[str, Any]], on.get("or") or []):
        yield from _ons(alt)


def _mechanisms(phrase: Mapping[str, Any]) -> list[str]:
    found: set[str] = set()
    for role in phrase.values():
        role = cast(Mapping[str, Any], role)
        # A role's own statements beside `on`: what it brings onto its phrase, the clauses it
        # ends and the binding of its pronouns (ADR 0171, amendment of 2026-12-17).
        found |= {m for m in ROLE_MECHANISMS if role.get(m) not in (None, [], {}, False)}
        if role.get("on"):
            for on in _ons(cast(Mapping[str, Any], role["on"])):
                found |= {m for m in MECHANISMS if on.get(m) not in (None, [], {}, False)}
    return sorted(found)


def parity(compiled: Compiled, diags: Diagnostics, cli: CoreCli) -> dict[str, Any]:
    """The course's report, stage by stage (the module's docstring)."""
    course = compiled.course
    lang = compiled.lang
    assert lang is not None, "a compiled course keeps its language"
    declared = lang.declared.model_dump(mode="json", by_alias=True, exclude_none=True)
    lints = Counter(d.lint for d in diags.items)
    tracks = [MAIN] + [str(t.id) for t in course.tracks or []]

    # ---- R
    rewrites = cast(list[dict[str, Any]], declared.get("phonology") or [])
    realisation = cast(list[dict[str, Any]], declared.get("realisation") or [])
    named = {str(r["id"]) for r in cast(list[dict[str, Any]], declared.get("rules") or [])}
    rewrite_ids = sorted({str(r["id"]) for r in rewrites if r.get("id")})
    realisation_ids = sorted({str(r["id"]) for r in realisation if r.get("id")})
    atoms = compiled.atoms
    if atoms is None and compiled.tokens is not None:
        schemes, answers = scheme_relations()
        atoms = report(
            course.id, compiled.tokens, compiled.units, compiled.lexicon, cli, schemes, answers
        )
    short: dict[str, dict[str, int]] | None = None
    if atoms is not None:
        short = {}
        for track in atoms.tracks:
            counts = {"short": 0, "classChosen": 0}
            for kind, by_atom in atoms.atoms.items():
                for atom in by_atom:
                    if atoms.status(kind, atom, track) in SHORT:
                        chosen = kind == "allomorph" and atom in atoms.class_chosen
                        counts["classChosen" if chosen else "short"] += 1
            short[track] = counts
    r = {
        "rewrites": len(rewrites),
        "rewriteIds": len(rewrite_ids),
        "unbranched": sum(1 for x in rewrites if not x.get("branch")),
        "unnamed": [i for i in rewrite_ids if i not in named],
        "realisationIds": len(realisation_ids),
        "realisationUnnamed": [i for i in realisation_ids if i not in named],
        "atomsOnFewerThanTwoWords": short,
    }

    # ---- P
    phrase = cast(dict[str, Any] | None, declared.get("phrase"))
    heads = compiled.heads
    if heads is None and phrase and compiled.tokens is not None:
        heads = find(compiled.tokens, compiled.orthographies[0], cli)
    placed = place(compiled.tokens, heads, cli) if heads and compiled.tokens is not None else []
    # What the gates lack to establish a rule of a phrase (ADR 0172, amendment of 2026-12-30).
    of_phrases = (
        lacking(count(course.id, compiled.tokens, compiled.units, placed, cli))
        if placed and compiled.tokens is not None
        else None
    )
    p = {
        "phrase": _mechanisms(phrase) if phrase else None,
        "unsettled": sum(len(f.unsettled) for f in heads) if heads else 0,
        "joined": sum(len(f.joined) for f in heads) if heads else 0,
        "placeOpen": sum(len(f.open) for f in placed),
        "rulesUngated": of_phrases,
        "headErrors": sum(1 for f in heads if f.error is not None) if heads else 0,
        "vectors": phrase_vectors(lang.code),
        "variantMissing": lints["grading.variant-missing"],
    }

    # ---- C
    swaps = course.lexicalSwaps
    c = {
        "composed": bool(course.composed),
        "lexicalSwaps": swaps.model_dump(mode="json", exclude_none=True) if swaps else None,
        "shipped": sum(len(u.composed or []) for u in compiled.units),
    }

    # ---- G
    needs = compiled.gate_needs
    if needs is None and atoms is not None:
        facets = [str(getattr(f, "value", f)) for f in course.facets] if course.facets else None
        needs = measure(atoms, compiled.lexicon, facets)
    minimum = {t.track: needs.pool(t) for t in needs.tracks} if needs is not None else {}
    deferred = {t.track: needs.deferred(t) for t in needs.tracks} if needs is not None else {}
    sentences = Counter(
        str(u.track) if u.track else MAIN for u in compiled.units for _ in u.gates or []
    )
    g = {
        "tracks": {
            t: {
                "sentences": sentences[t],
                "minimum": minimum.get(t),
                "deferred": deferred.get(t),
            }
            for t in tracks
        },
        "gateMissing": lints["gate.missing"],
    }

    # ---- T
    kinds = {str(t.id): str(getattr(t.kind, "value", t.kind)) for t in course.tracks or []}
    t = {"tracks": {MAIN: "main", **kinds}, "closedFirst": "closed-first" in kinds.values()}

    return {"R": r, "P": p, "C": c, "G": g, "T": t}


def format_report(course: str, rep: Mapping[str, Any]) -> list[str]:
    """The report as lines: a stage a line, its numbers after it."""
    r, p, c, g, t = (cast(Mapping[str, Any], rep[k]) for k in "RPCGT")
    lines = [f"# {course}: parity with chg (epic #30)"]
    named = r["rewriteIds"] - len(r["unnamed"])
    rule = (
        f"R  rewrites {r['rewrites']} ({r['rewriteIds']} rules, {named} named in rules[]),"
        f" {r['unbranched']} with no branch; realisation rules {r['realisationIds']},"
        f" {r['realisationIds'] - len(r['realisationUnnamed'])} named"
    )
    lines.append(rule)
    for i in r["unnamed"] + r["realisationUnnamed"]:
        lines.append(f"     not named: {i}")
    short = cast(Mapping[str, Mapping[str, int]] | None, r["atomsOnFewerThanTwoWords"])
    if short is None:
        lines.append("     atoms: none (the language has no rules to check tokens against)")
    else:
        for track, n in short.items():
            lines.append(
                f"     {track}: atoms on fewer than two lesson words {n['short']}"
                f" (and {n['classChosen']} class-chosen)"
            )
    mechanisms = ", ".join(p["phrase"]) if p["phrase"] else "none"
    lines.append(
        f"P  phrase: {'yes' if p['phrase'] else 'no'} ({mechanisms});"
        f" unsettled {p['unsettled']} (joined {p['joined']}),"
        f" head errors {p['headErrors']}; phrase vectors {p['vectors']};"
        f" variants missing {p['variantMissing']}"
    )
    for track, n in cast(Mapping[str, int], p["rulesUngated"] or {}).items():
        lines.append(f"     {track}: rules of phrases its gates cannot establish {n}")
    swaps = c["lexicalSwaps"]
    lines.append(
        f"C  composed: {'yes' if c['composed'] else 'no'}; lexicalSwaps:"
        f" {json.dumps(swaps, ensure_ascii=False) if swaps else 'none'};"
        f" shipped {c['shipped']}"
    )
    pools = "; ".join(
        f"{track} {n['sentences']} of at least {n['minimum'] if n['minimum'] is not None else '?'}"
        f" (and {n['deferred'] if n['deferred'] is not None else '?'} until the composer)"
        for track, n in cast(Mapping[str, Mapping[str, Any]], g["tracks"]).items()
    )
    lines.append(f"G  gate sentences: {pools}; gate.missing {g['gateMissing']}")
    kinds = ", ".join(f"{k} ({v})" for k, v in cast(Mapping[str, str], t["tracks"]).items())
    lines.append(f"T  tracks: {kinds}; closed-first: {'yes' if t['closedFirst'] else 'no'}")
    return lines


def read_record(path: Path = RECORD) -> dict[str, Any]:
    if not path.is_file():
        return {}
    return cast(dict[str, Any], json.loads(path.read_text(encoding="utf-8")))


def write_record(reports: Mapping[str, Any], path: Path = RECORD) -> None:
    """The record, a course a key, sorted: one line a number, so a diff says what moved."""
    text = json.dumps(dict(sorted(reports.items())), ensure_ascii=False, indent=2, sort_keys=True)
    path.write_text(text + "\n", encoding="utf-8")
