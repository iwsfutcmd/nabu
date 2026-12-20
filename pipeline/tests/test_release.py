"""Release builds (ADR 0073): only what a reviewer signed off, with the nodes, units and clips that
still have content; the full build is unchanged."""

from __future__ import annotations

import json
from dataclasses import replace
from pathlib import Path
from typing import Any, cast

import pytest
import yaml
from typer.testing import CliRunner

from nabu import yamlio
from nabu.cli import app
from nabu.compiler.build import Compiled
from nabu.compiler.release import ReleaseReport, release
from nabu.corecli import CoreCli
from nabu.provenance import signed_off
from nabu.review import composed_text, fingerprint, sample_of
from nabu.schema.models import (
    BundleComposed,
    BundleScenario,
    BundleUnit,
    ComposedRejection,
    ComposedReview,
    ComposedSignOff,
    Provenance,
    Swap,
)

from .conftest import FIXTURES, compiled_course, trimmed_copy
from .test_courses import build

ROOT = Path(__file__).resolve().parents[2]


def _build(
    course: Path, out: Path, *flags: str
) -> tuple[int, str, dict[str, Any], list[dict[str, Any]]]:
    result = CliRunner().invoke(app, ["build", str(course), "--out", str(out), *flags])
    bundle = out / course.name
    manifest_file = bundle / "manifest.json"
    if not manifest_file.exists():
        return result.exit_code, result.output, {}, []
    manifest = cast(dict[str, Any], json.loads(manifest_file.read_text(encoding="utf-8")))
    units = [
        cast(dict[str, Any], json.loads((bundle / f["path"]).read_text(encoding="utf-8")))
        for f in manifest["files"]
        if f["role"] == "unit"
    ]
    return result.exit_code, result.output, manifest, units


def _sign_off(course: Path, unit_file: str, sentences: set[str], stories: set[str]) -> None:
    """Marks sentences and stories of a unit file reviewed, as `nabu review apply` does (its own
    tests are tests/test_review.py), each keeping its author: its own, else the course's."""
    author = yaml.safe_load((course / "course.yaml").read_text(encoding="utf-8"))["provenance"][
        "author"
    ]
    path = course / unit_file
    unit = cast(dict[str, list[dict[str, Any]]], yaml.safe_load(path.read_text(encoding="utf-8")))
    signed = [
        *(s for s in unit.get("sentences") or [] if s["id"] in sentences),
        *(s for s in unit.get("stories") or [] if s["id"] in stories),
    ]
    assert {s["id"] for s in signed} == sentences | stories
    for item in signed:
        own = cast(dict[str, Any], item.get("provenance") or {})
        assert own.get("status", "draft") == "draft"
        item["provenance"] = {
            "author": own.get("author", author),
            "status": "reviewed",
            "reviewedBy": "human:ben",
            "reviewedAt": "2026-11-06",
        }
    path.write_text(yamlio.dump(unit), encoding="utf-8")


def test_nothing_reviewed_makes_no_release(tmp_path: Path) -> None:
    code, output, _m, _u = _build(FIXTURES / "clean.yaml", tmp_path / "none", "--release")
    assert code == 1 and "nothing reviewed yet" in output


#: Every course in courses/: what a release keeps depends on what the course has (stories, script
#: tracks, composed sentences, gates, scenarios, clips and pictures).
COURSES = sorted(p.parent.name for p in (ROOT / "courses").glob("*/course.yaml"))


def _signed_sample(compiled: Compiled) -> Compiled:
    """The course with every third sentence of each unit and each unit's first story signed off,
    as `nabu review apply` and a compile would make them (the summary's counts included)."""
    author = compiled.course.provenance.author if compiled.course.provenance else "llm:x@y"
    marked: set[str] = set()

    def signed(provenance: Provenance | None) -> Provenance:
        own = provenance or Provenance(author=author, status="draft")
        return own.model_copy(
            update={"status": "reviewed", "reviewedBy": "human:ben", "reviewedAt": "2026-12-17"}
        )

    units: list[BundleUnit] = []
    for unit in compiled.units:
        sentences = [
            s.model_copy(update={"provenance": signed(s.provenance)}) if i % 3 == 0 else s
            for i, s in enumerate(unit.sentences)
        ]
        marked |= {s.id for i, s in enumerate(unit.sentences) if i % 3 == 0}
        update: dict[str, object] = {"sentences": sentences}
        if unit.stories:
            first, *rest = unit.stories
            update["stories"] = [
                first.model_copy(update={"provenance": signed(first.provenance)}),
                *rest,
            ]
            marked.add(first.id)
        units.append(unit.model_copy(update=update))
    counted = [
        replace(c, status="reviewed") if c.item in marked and c.status is not None else c
        for c in compiled.counted
    ]
    return replace(compiled, units=units, counted=counted)


@pytest.mark.parametrize("course", COURSES)
def test_a_release_holds_only_what_was_signed_off(core_cli: CoreCli, course: str) -> None:
    """ADR 0073 over each course: a sample signed off, the release keeps exactly the signed-off
    sentences and stories, the nodes and units that still have them, the lexemes they name, their
    clips and pictures, and counts only what ships."""
    _diags, compiled = compiled_course(core_cli, course)
    assert compiled is not None
    signed = _signed_sample(compiled)
    out, _report = release(signed)
    assert out.units, "a sample signed off makes a release"
    assert len(compiled.units) == len(signed.units), "what it was given is left as it was"

    reviewed = {
        s.id
        for u in signed.units
        for s in [*u.sentences, *(u.stories or [])]
        if s.provenance is not None and signed_off(s.provenance.status)
    }
    sentences = {s.id for u in out.units for s in u.sentences}
    stories = {s.id: s for u in out.units for s in u.stories or []}
    assert sentences | set(stories) == reviewed
    for unit in out.units:
        assert unit.nodes, unit.id
        for node in unit.nodes:
            assert set(node.sentences) <= sentences, node.id
            if node.kind == "lesson":
                assert node.sentences, node.id
            if node.kind == "story":
                assert any(s.node == node.id for s in stories.values()), node.id
    assert {s.node for s in stories.values()} <= {n.id for u in out.units for n in u.nodes}
    # Gate sentences are drafts here: none ships.
    assert not any(u.gates for u in out.units)

    # Composed sentences go with the sentence they were made from: a grammatical swap unread, a
    # lexical one only while the course's read sample holds (ADR 0171).
    holds = sample_of(signed.composed_review, signed.units).holds
    expected = {
        c.id
        for u in signed.units
        for c in u.composed or []
        if c.from_ in sentences and (c.swap.kind == "grammatical" or holds)
    }
    assert {c.id for u in out.units for c in u.composed or []} == expected

    # Script tracks: every alphabet node stays with its letters, its words those kept content uses.
    used = {str(p) for u in out.units for s in [*u.sentences, *(u.stories or [])] for p in s.parts}
    before = {n.id: n.alphabet for u in signed.units for n in u.nodes if n.alphabet is not None}
    after = {n.id: n.alphabet for u in out.units for n in u.nodes if n.alphabet is not None}
    assert list(after) == list(before)
    for node, alphabet in before.items():
        assert after[node].letters == alphabet.letters, node
        assert after[node].lexemes == [w for w in alphabet.lexemes if str(w.id) in used], node

    # The lexicon: every lexeme kept content names, from the course's, and none it does not name.
    lexicon = {str(e.id) for e in out.lexicon.lexemes}
    assert lexicon <= {str(e.id) for e in signed.lexicon.lexemes}
    named = {p.partition("|")[0] for p in used if p.startswith("lexeme:")}
    assert named <= lexicon
    kept_text = "".join(u.model_dump_json() for u in out.units)
    assert all(f'"{e}' in kept_text for e in lexicon), sorted(
        e for e in lexicon if f'"{e}' not in kept_text
    )

    # Media: only the clips of what is kept, every one of them, and the kept lexemes' pictures.
    lines = {f"{sid}#{i}" for sid, story in stories.items() for i, _ in enumerate(story.steps)}
    taught = {str(t) for u in out.units for n in u.nodes for t in [*n.introduces, *n.reinforces]}
    assert set(out.audio_items) <= sentences | lexicon | lines | taught
    assert set(out.audio_files) == {
        c.path for item in out.audio_items.values() for c in item.values()
    }
    assert set(out.images) == {e.image for e in out.lexicon.lexemes if e.image}

    # The summary counts what ships, and what was signed off is reviewed in it.
    assert sum(out.licenses.values()) == sum(1 for c in out.counted if c.license is not None)
    assert {c.item for c in out.counted} <= (
        sentences | set(stories) | lexicon | lines | taught | set(out.audio_items) | set(out.images)
    )
    assert out.provenance.get("status.reviewed", 0) >= len(reviewed)


def test_drills_ship(core_cli: CoreCli) -> None:
    _diags, compiled = compiled_course(core_cli, "fa")
    assert compiled is not None
    signed = _signed_sample(compiled)
    out, report = release(signed)
    drills = {s.id for u in signed.units for s in u.sentences if s.id.startswith("drill.")}
    assert drills and drills <= {s.id for u in out.units for s in u.sentences}
    # The report counts what ships: a unit that goes counts its sentences dropped.
    shipped = sum(len(u.sentences) for u in out.units)
    assert report.kept["sentences"] == shipped
    # Drills, like script tracks, go along with reviewed content: alone they make no release.
    alone, alone_report = release(compiled)
    assert not alone.units
    assert alone_report.kept.get("sentences", 0) == 0


def test_the_command_builds_a_release_and_the_full_build_beside_it(
    core_cli: CoreCli, tmp_path: Path
) -> None:
    """`nabu build --release` end to end, on apc's intro unit alone: two sentences and a story
    signed off in the source make a release that says so and holds them alone; the full build
    keeps everything, three counts moved from draft to reviewed."""
    course = trimmed_copy("apc", tmp_path, ["units/intro.yaml"], cli=core_cli)
    code, output, full_before, all_units = _build(course, tmp_path / "before")
    assert code == 0, output
    [first] = all_units
    story = first["stories"][0]
    _sign_off(course, "units/intro.yaml", {"s.1", "s.2"}, {story["id"]})

    code, output, manifest, units = _build(course, tmp_path / "release", "--release")
    assert code == 0, output
    assert manifest["release"] is True
    [unit] = units
    assert [s["id"] for s in unit["sentences"]] == ["s.1", "s.2"]
    assert [s["id"] for s in unit["stories"]] == [story["id"]]
    assert [n["sentences"] for n in unit["nodes"] if n["kind"] == "lesson"] == [["s.1", "s.2"]]
    statuses = {k: v for k, v in manifest["provenance"].items() if k.startswith("status.")}
    assert sum(statuses.values()) == sum(manifest["licenses"].values())
    assert statuses["status.reviewed"] >= 3

    code, output, full, full_units = _build(course, tmp_path / "full")
    assert code == 0, output
    assert "release" not in full
    assert len(full_units) == len(all_units)
    before = full_before["provenance"]
    assert full["licenses"] == full_before["licenses"]
    assert full["provenance"] == {
        **before,
        "status.draft": before["status.draft"] - 3,
        "status.reviewed": before.get("status.reviewed", 0) + 3,
    }


def test_a_scenario_stays_while_the_node_it_follows_does(core_cli: CoreCli) -> None:
    _diags, compiled = compiled_course(core_cli, "apc")
    assert compiled is not None
    first, second, *rest = compiled.units
    reviewed = Provenance(author="human:ben", status="reviewed")
    draft = Provenance(author="llm:x@y", status="draft")

    def signed(unit: BundleUnit, **more: object) -> BundleUnit:
        """The unit with its first sentence reviewed."""
        s = unit.sentences[0].model_copy(update={"provenance": reviewed})
        return unit.model_copy(update={"sentences": [s, *unit.sentences[1:]], **more})

    def scenario(id_: str, after: str, provenance: Provenance) -> BundleScenario:
        texts: dict[str, object] = {"title": {}, "setting": {}, "character": {}, "goal": {}}
        return BundleScenario.model_validate(
            {"id": id_, "after": after, **texts, "provenance": provenance, "license": "CC0-1.0"}
        )

    story = (first.stories or [])[0].model_copy(update={"provenance": reviewed})
    kept_lesson = second.sentences[0].node
    gone = next(n.id for n in first.nodes if n.kind == "lesson" and n.id != first.sentences[0].node)
    scenarios = [
        scenario("sc.story", story.node, reviewed),
        scenario("sc.lesson", kept_lesson, reviewed),
        scenario("sc.draft", kept_lesson, draft),
        scenario("sc.gone", gone, reviewed),
    ]
    units = [
        signed(first, stories=[story, *(first.stories or [])[1:]]),
        signed(second, scenarios=scenarios),
        *rest,
    ]
    out, report = release(replace(compiled, units=units))
    # A story node of another unit counts; a draft, or a node that went, does not.
    assert {s.id for u in out.units for s in u.scenarios or []} == {"sc.story", "sc.lesson"}
    assert report.dropped["scenarios"] >= 2
    # What it was given is left as it was.
    assert len(units[1].scenarios or []) == 4


def _composed(id_: str, source: str, kind: str) -> BundleComposed:
    """A composed sentence of `source`, of a swap of `kind` (only what a release reads)."""
    return BundleComposed.model_construct(
        id=id_,
        from_=source,
        swap=Swap(kind=cast(Any, kind), replaced="lexeme:a", lexeme="lexeme:b"),
        forms={},
        tags=None,
        provenance=Provenance(author="generated:compose@1", status="draft"),
    )


def _with_composed(
    compiled: Compiled, kinds: tuple[str, ...]
) -> tuple[Compiled, list[BundleComposed]]:
    """apc compiled, its first sentence reviewed, and for each kind a composed sentence of it and
    one of its second sentence, a draft; the course's own composed sentences set aside."""
    first, *others = compiled.units
    rest = [u.model_copy(update={"composed": None}) for u in others]
    reviewed = Provenance(author="human:ben", status="reviewed")
    kept, dropped = first.sentences[0], first.sentences[1]
    signed = kept.model_copy(update={"provenance": reviewed})
    composed = [
        _composed(f"{s.id}.c1-{kind}", s.id, kind) for kind in kinds for s in (kept, dropped)
    ]
    unit = first.model_copy(
        update={"sentences": [signed, *first.sentences[1:]], "composed": composed}
    )
    return replace(compiled, units=[unit, *rest]), composed


def _review(*entries: tuple[BundleComposed, str]) -> ComposedReview:
    return ComposedReview(
        course="apc",
        signoffs=[
            ComposedSignOff(item=c.id, shown=shown, reviewedBy="human:ben", reviewedAt="2026-12-15")
            for c, shown in entries
        ],
    )


def test_a_grammatical_swap_goes_with_its_sentence_unread(core_cli: CoreCli) -> None:
    """ADR 0171 (the owner, 2026-12-08, kept on 2026-12-15): a release teaches the grammatical
    swaps of the sentences it keeps, though no person has read them."""
    _diags, compiled = compiled_course(core_cli, "apc")
    assert compiled is not None
    with_composed, _ = _with_composed(compiled, ("grammatical",))
    out, report = release(with_composed)
    kept = with_composed.units[0].sentences[0].id
    assert [c.id for u in out.units for c in u.composed or []] == [f"{kept}.c1-grammatical"]
    assert report.kept["composed (grammatical)"] == 1
    assert report.dropped["composed (grammatical)"] == 1


def test_a_lexical_swap_waits_for_a_signed_off_sample(core_cli: CoreCli) -> None:
    """ADR 0171 (the owner, 2026-12-15, answer C) and ADR 0184 (2026-12-20, #135): a lexical swap
    ships only once at least 20 lexical swaps are signed off as the build still composes them; a
    stale sign-off is dropped, not counted; a rejection still composed as read blocks; a
    grammatical swap ships either way."""
    _diags, compiled = compiled_course(core_cli, "apc")
    assert compiled is not None
    with_composed, composed = _with_composed(compiled, ("grammatical", "lexical"))
    kept = with_composed.units[0].sentences[0].id
    # Twenty-one more lexical swaps of the kept sentence, to read.
    more = [_composed(f"{kept}.c{n}-x", kept, "lexical") for n in range(2, 23)]
    unit = with_composed.units[0]
    with_composed = replace(
        with_composed,
        units=[
            unit.model_copy(update={"composed": [*(unit.composed or []), *more]}),
            *with_composed.units[1:],
        ],
    )
    grammatical = [f"{kept}.c1-grammatical"]
    lexical_ids = [f"{kept}.c1-lexical", *(c.id for c in more)]

    def shipped(review: ComposedReview | None) -> tuple[list[str], ReleaseReport]:
        out, report = release(replace(with_composed, composed_review=review))
        return [c.id for u in out.units for c in u.composed or []], report

    def read(c: BundleComposed) -> tuple[BundleComposed, str]:
        return c, fingerprint(composed_text(c))

    # No sample: no lexical swap.
    ids, report = shipped(None)
    assert ids == grammatical and not report.lexical
    assert report.dropped["composed (lexical)"] == 23
    # One lexical swap read is no longer enough; nineteen are not either.
    lexical = composed[3]
    assert lexical.swap.kind == "lexical"
    assert shipped(_review(read(lexical)))[0] == grammatical
    nineteen = [read(c) for c in more[:18]] + [read(lexical)]
    ids, report = shipped(_review(*nineteen))
    assert ids == grammatical and report.signed == 19
    # Twenty: every lexical swap of a kept sentence ships, read or not.
    twenty = [*nineteen, read(more[18])]
    ids, report = shipped(_review(*twenty))
    assert sorted(ids) == sorted([*grammatical, *lexical_ids])
    assert report.lexical and report.signed == 20 and not report.stale
    # Grammatical swaps do not count toward it.
    gram = composed[0]
    assert shipped(_review(*nineteen, read(gram)))[0] == grammatical
    # A stale sign-off (composed otherwise now, or gone) is dropped and the rest counted.
    gone = _composed("s.gone.c1-x", "s.gone", "lexical")
    ids, report = shipped(_review(*twenty, (more[19], fingerprint("other")), (gone, "0" * 64)))
    assert len(ids) == 23 and report.stale == [more[19].id, gone.id] and report.signed == 20
    ids, report = shipped(_review(*twenty[:-1], (more[18], fingerprint("other"))))
    assert ids == grammatical and report.signed == 19

    # A rejection still composed as it was read blocks; one composed otherwise now is lifted.
    def rejected(c: BundleComposed, shown: str) -> ComposedReview:
        r = _review(*twenty)
        return r.model_copy(
            update={
                "rejections": [
                    ComposedRejection(
                        item=c.id,
                        shown=shown,
                        reviewedBy="human:ben",
                        reviewedAt="2026-12-20",
                        reason="ungrammatical",
                    )
                ]
            }
        )

    ids, report = shipped(rejected(more[20], fingerprint(composed_text(more[20]))))
    assert ids == grammatical and report.rejected == [more[20].id]
    ids, report = shipped(rejected(more[20], fingerprint("as it was")))
    assert len(ids) == 23 and not report.rejected


def test_a_script_track_alone_makes_no_release_and_may_teach_letters_alone(
    core_cli: CoreCli,
) -> None:
    """With nothing reviewed there is no release, script track or not ("nothing reviewed yet").
    Where reviewed content uses none of a node's words, the node still teaches its letters."""
    _, compiled = build(core_cli, "grc")
    out, _report = release(compiled)
    assert out.units == []
    first = next(u for u in compiled.units if u.sentences)
    signed = first.sentences[0].model_copy(
        update={"provenance": Provenance(author="human:ben", status="reviewed")}
    )
    one = first.model_copy(update={"sentences": [signed, *first.sentences[1:]]})
    out, _report = release(
        replace(compiled, units=[one if u is first else u for u in compiled.units])
    )
    nodes = [n.alphabet for u in out.units for n in u.nodes if n.alphabet is not None]
    assert len(nodes) == 8 and all(a.letters for a in nodes)
    assert any(a.lexemes == [] for a in nodes)
