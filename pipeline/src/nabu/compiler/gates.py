"""The gate pool's analysis (ADR 0173 §6, §7), for a course with gate sentences: what each tests
(shipped as its `tests`), the cycles (`gate.circular`) and what the pool lacks (`gate.missing`).
The analysis is nabu.gates'; this applies it to a compiled course."""

from __future__ import annotations

from typing import TYPE_CHECKING

from nabu.atoms import report, scheme_relations
from nabu.gates import analyse, measure
from nabu.schema.models import BundleGateTest

if TYPE_CHECKING:
    from nabu.compiler.build import Compiled, Ctx, Unit
    from nabu.compiler.diagnostics import Loc
    from nabu.schema.models import CourseSource


def gate_units(ctx: Ctx, course: CourseSource, units: list[Unit], compiled: Compiled) -> None:
    """Each gate sentence with what it tests; the lints at the source's gate sentences."""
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
            f"{target} ({track}): {have} gate sentence(s) test it, {need} needed"
            " (one a direction, one that asks production where it is asked)",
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
    compiled.units = [
        u
        if not u.gates
        else u.model_copy(
            update={
                "gates": [s.model_copy(update={"tests": tests.get(s.id) or None}) for s in u.gates]
            }
        )
        for u in compiled.units
    ]
