"""The gate pool's analysis (ADR 0173 §6, §7), for a course with gate sentences: what each tests
(shipped as its `tests`), the cycles (`gate.circular`) and what the pool lacks (`gate.missing`).
The analysis is nabu.gates'; this applies it to a compiled course. And that no gate sentence is
one the learner can have seen (`gate.seen`), and that no closed target waits on a clip its track
lacks (`gate.unheard`)."""

from __future__ import annotations

from collections.abc import Mapping, Sequence
from typing import TYPE_CHECKING, Any, cast

from pydantic import BaseModel

from nabu.atoms import report, scheme_relations
from nabu.gates import analyse, measure
from nabu.schema.models import BundleAtom, BundleGateTest, BundleUnit

if TYPE_CHECKING:
    from nabu.compiler.build import Compiled, Ctx, Unit
    from nabu.compiler.diagnostics import Loc
    from nabu.schema.models import CourseSource


def gate_units(ctx: Ctx, course: CourseSource, units: list[Unit], compiled: Compiled) -> None:
    """Each gate sentence with what it tests, each lesson sentence with the atoms it takes (the
    gate's standings read them); the lints at the source's gate sentences."""
    if compiled.tokens is None or not any(u.gates for u in compiled.units):
        return
    schemes, answers = scheme_relations()
    r = report(
        course.id,
        compiled.tokens,
        compiled.units,
        compiled.lexicon,
        ctx.cli,
        schemes,
        answers,
    )
    facets = [str(getattr(f, "value", f)) for f in course.facets] if course.facets else None
    needs = measure(r, compiled.lexicon, facets)
    compiled.atoms, compiled.gate_needs = r, needs
    found = analyse(r, needs, compiled.tokens, compiled.units, ctx.cli, schemes)
    where: dict[str, Loc] = {}
    first: dict[str, Loc] = {}
    for unit in units:
        for si, s in enumerate(unit.source.sentences):
            if s.gate:
                where[s.id] = unit.doc.loc("sentences", si)
                first.setdefault(unit.track, where[s.id])
        first.setdefault(unit.track, unit.doc.loc("id"))
    for track, target in found.circular:
        gates = [
            g.id
            for g in found.gates
            if g.track == track and any(f.target == target for f in g.tests)
        ]
        ctx.diags.report(
            "gate.circular",
            f"{target} ({track}): every gate of it holds a part whose gates hold it"
            f" ({', '.join(gates)}): those parts may stand at ready",
            where[gates[0]],
        )
    for track, target, have, need in found.missing:
        ctx.diags.report(
            "gate.missing",
            f"{target} ({track}): {have} gate sentence(s) of its own, {need} needed (one a"
            " direction, one that asks production where it is asked; a sentence serves one gate)",
            first[track],
        )
    tests = {
        g.id: [
            BundleGateTest.model_validate(
                {
                    "target": f.target,
                    "kind": f.kind,
                    **({"host": f.host} if f.host else {}),
                    **({"ready": f.ready} if f.ready else {}),
                }
            )
            for f in g.tests
        ]
        for g in found.gates
    }
    # Only what some gate tests: the standings read nothing else (a zero, a letter no gate asks).
    targets = {f.target for g in found.gates for f in g.tests}
    atoms = {
        item: [BundleAtom(atom=atom, host=host) for atom, host in sorted(pairs) if atom in targets]
        for item, pairs in r.by_item.items()
    }
    # A gate sentence's: every gated target it takes, tested or not (each must be learned, §6).
    involved = {
        g.id: [BundleAtom(atom=atom, host=host) for atom, host in sorted(g.pairs)]
        for g in found.gates
    }
    compiled.units = [
        u.model_copy(
            update={
                "sentences": [
                    s.model_copy(update={"atoms": atoms.get(str(s.id)) or None})
                    for s in u.sentences
                ],
                **(
                    {
                        "gates": [
                            s.model_copy(
                                update={
                                    "tests": tests.get(s.id) or None,
                                    "atoms": involved.get(str(s.id)) or None,
                                }
                            )
                            for s in u.gates
                        ]
                    }
                    if u.gates
                    else {}
                ),
            }
        )
        for u in compiled.units
    ]


def unheard_closed(ctx: Ctx, course: CourseSource, compiled: Compiled) -> None:
    """A closed lexeme a track gates that the course asks `listen` of but no clip on that track
    says (#205, `gate.unheard`). Core's `skillsAsked` asks a word's listening wherever any clip
    of the course says it, on any track; a gate's closed target is ready only once its lexeme is
    known (`readyOf`), every skill asked of it shown. So where only another track's clips say it,
    a learner of this track never hears it, never knows it and never opens its gates: bar's
    closed-first track stood so until its clips came (#185). Run after the audio index is read
    (`audio_items`)."""
    needs = compiled.gate_needs
    if needs is None or not compiled.audio_items:
        return
    # Listening asked at all: the course practises it and its voice is good enough to ask it.
    facets = [str(getattr(f, "value", f)) for f in course.facets] if course.facets else None
    quality = course.audio.quality if course.audio is not None else None
    if (facets is not None and "listen" not in facets) or str(
        getattr(quality, "value", quality)
    ) in ("iffy", "bad"):
        return
    clips = set(compiled.audio_items)
    heard: set[str] = {item for item in clips if item.startswith("lexeme:")}
    on_track: dict[str, set[str]] = {}
    for u in compiled.units:
        for s in u.sentences:
            if s.id in clips:
                parts = {str(p) for p in s.parts}
                heard |= parts
                on_track.setdefault(u.track or "main", set()).update(parts)
    own = {item for item in clips if item.startswith("lexeme:")}
    for t in needs.tracks:
        here = on_track.get(t.track, set()) | own
        for lexeme in t.closed:
            if lexeme in heard and lexeme not in here:
                ctx.diags.report(
                    "gate.unheard",
                    f"{lexeme} ({t.track}): a clip says it on another track, so it is asked for"
                    f" listening, but none on {t.track} does: it never shows known there and its"
                    " gates never open (#205)",
                    ctx.lang.loc(lexeme),
                )


def _said(tokens: list[dict[str, Any]]) -> tuple[object, ...]:
    """What a text says, as the lexemes each word writes (with what is merged into each and the
    values chosen there) and the numbers and symbols it writes: never its letters, case or
    punctuation, so a gate cannot pass by a capital or a comma alone."""
    words: list[object] = []
    for t in tokens:
        kind = t.get("kind")
        if kind in ("punct", "space"):
            continue
        written: list[dict[str, Any]] = t.get("lexemes") or (
            [{"lexeme": t["lexeme"], "feats": t.get("feats")}] if t.get("lexeme") else []
        )
        if kind != "lexical" or not written:
            words.append(t.get("surface"))
            continue
        lexemes: list[object] = []
        for w in written:
            merged: list[str] = w.get("merged") or []
            feats: dict[str, str] = w.get("feats") or {}
            lexemes.append((w.get("lexeme"), tuple(sorted(merged)), tuple(sorted(feats.items()))))
        words.append(tuple(lexemes))
    return tuple(words)


def _texts(node: object) -> list[tuple[str, tuple[object, ...]]]:
    """Every text under a part of a unit, per orthography: (orthography, what it says)."""
    out: list[tuple[str, tuple[object, ...]]] = []
    if isinstance(node, dict):
        d = cast("dict[str, Any]", node)
        if isinstance(d.get("tokens"), list) and d.get("orthography"):
            out.append((str(d["orthography"]), _said(d["tokens"])))
        else:
            for v in d.values():
                out += _texts(v)
    elif isinstance(node, list):
        for v in cast("list[object]", node):
            out += _texts(v)
    return out


def gate_texts(units: Sequence[BundleUnit]) -> set[tuple[str, tuple[object, ...]]]:
    """What the gate sentences of `units` say, per orthography: what no other text of the course
    may say (`gate.seen`; the composer leaves out a sentence that would)."""
    return {said for u in units for g in _dumped(u.gates) for said in _texts(g["forms"])}


def says(text: Mapping[str, Any]) -> tuple[str, tuple[object, ...]] | None:
    """What a compiled text (its orthography and tokens) says, as `gate.seen` compares texts."""
    found = _texts(text)
    return found[0] if found else None


def _dumped(x: Sequence[BaseModel] | None) -> list[dict[str, Any]]:
    """A list of models as JSON, or none."""
    return [m.model_dump(mode="json", by_alias=True, exclude_none=True) for m in x or []]


def seen_gates(ctx: Ctx, units: list[Unit], compiled: Compiled) -> None:
    """`gate.seen`: a gate sentence that says, in some orthography, what a lesson sentence, a story
    line (its options too), a composed sentence or an earlier gate says. Over the whole course,
    every track: a learner may change tracks."""
    if not any(u.gates for u in compiled.units):
        return
    shown: dict[tuple[str, tuple[object, ...]], str] = {}
    for u in compiled.units:
        for s in _dumped(u.sentences) + _dumped(u.composed):
            for said in _texts(s["forms"]):
                shown.setdefault(said, s["id"])
        for story in _dumped(u.stories):
            for said in _texts(story["steps"]):
                shown.setdefault(said, story["id"])
    where = {
        s.id: unit.doc.loc("sentences", si)
        for unit in units
        for si, s in enumerate(unit.source.sentences)
        if s.gate
    }
    for u in compiled.units:
        for g in _dumped(u.gates):
            said = _texts(g["forms"])
            match = next((shown[x] for x in said if x in shown), None)
            if match is not None:
                ctx.diags.report(
                    "gate.seen",
                    f"{g['id']} says what {match} says: a gate is a sentence never seen",
                    where[g["id"]],
                )
            for x in said:
                shown.setdefault(x, g["id"])
