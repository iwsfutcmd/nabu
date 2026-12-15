"""Release builds (ADR 0073): only what a reviewer signed off, with the nodes, units and clips that
still have content; the full build is unchanged."""

from __future__ import annotations

import json
import shutil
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
from nabu.review import composed_text, fingerprint
from nabu.schema.models import (
    BundleComposed,
    BundleScenario,
    BundleUnit,
    ComposedReview,
    ComposedSignOff,
    Provenance,
    Swap,
)

from .conftest import FIXTURES, compiled_course
from .test_courses import build

ROOT = Path(__file__).resolve().parents[2]


def _copy(tmp_path: Path, name: str) -> Path:
    """A copy of a course to change, with its language's lexicon beside it (lexicons/, as in the
    repo) and the pictures it points at."""
    out = tmp_path / "courses" / name
    shutil.copytree(ROOT / "courses" / name, out)
    shutil.copytree(ROOT / "courses" / "images", tmp_path / "courses" / "images")
    lexicon = yaml.safe_load((out / "course.yaml").read_text(encoding="utf-8"))["lexicon"]
    shutil.copytree(ROOT / "lexicons" / lexicon, tmp_path / "lexicons" / lexicon)
    return out


@pytest.fixture
def course(tmp_path: Path) -> Path:
    return _copy(tmp_path, "apc")


def _lexicon(out: Path, course: Path, manifest: dict[str, Any]) -> dict[str, Any]:
    """The bundle's lexicon file."""
    [file] = [f for f in manifest["files"] if f["role"] == "lexicon"]
    return cast(dict[str, Any], json.loads((out / course.name / file["path"]).read_text("utf-8")))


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


def test_a_release_holds_only_what_was_signed_off(
    core_cli: CoreCli, course: Path, tmp_path: Path
) -> None:
    # The copy is apc as it is in the repo until the sign-offs below: what the run compiled.
    _diags, compiled = compiled_course(core_cli, "apc")
    assert compiled is not None
    committed = {"licenses": dict(compiled.licenses), "provenance": dict(compiled.provenance)}
    first = compiled.units[0]
    story = (first.stories or [])[0]
    source = yaml.safe_load((course / "course.yaml").read_text(encoding="utf-8"))
    _sign_off(course, source["units"][0], {"s.1", "s.2"}, {story.id})

    code, output, manifest, units = _build(course, tmp_path / "release", "--release")
    assert code == 0, output
    assert manifest["release"] is True
    assert [u["id"] for u in units] == [first.id]
    [unit] = units
    assert [s["id"] for s in unit["sentences"]] == ["s.1", "s.2"]
    assert [s["id"] for s in unit["stories"]] == [story.id]
    lessons = [n for n in unit["nodes"] if n["kind"] == "lesson"]
    assert [n["sentences"] for n in lessons] == [["s.1", "s.2"]]
    assert [n["id"] for n in unit["nodes"] if n["kind"] == "story"] == [story.node]
    assert unit.get("scenarios", []) == []
    # Only the clips of what is kept travel with it.
    index = next((f for f in manifest["files"] if f["role"] == "audio-index"), None)
    assert index is not None
    items = json.loads((tmp_path / "release" / "apc" / index["path"]).read_text(encoding="utf-8"))[
        "items"
    ]
    lexemes = _lexicon(tmp_path / "release", course, manifest)["lexemes"]
    # The lexicon keeps only the lexemes what is kept names: its parts, its nodes' and the
    # options its story's questions offer.
    named = {
        p.partition("|")[0] for x in [*unit["sentences"], *unit["stories"]] for p in x["parts"]
    }
    named |= {t for n in unit["nodes"] for t in [*n["introduces"], *n["reinforces"]]}
    named |= {
        part["lexeme"]
        for step in unit["stories"][0]["steps"]
        for option in step.get("line", {}).get("options", [])
        for text in option.values()
        for t in text["tokens"]
        for part in t.get("lexemes", [])
    }
    assert {e["id"] for e in lexemes} <= named
    lines = {f"{story.id}#{i}" for i, _ in enumerate(story.steps)}
    assert set(items) <= {"s.1", "s.2"} | {e["id"] for e in lexemes} | lines
    clips = {f["path"] for f in manifest["files"] if f["role"] == "audio"}
    assert clips == {c["path"] for item in items.values() for c in item.values()}
    images = {f["path"] for f in manifest["files"] if f["role"] == "image"}
    assert images == {e["image"] for e in lexemes if e.get("image")}
    # The summary counts what ships: the two sentences, the story, each clip, each image.
    shipped = 2 + 1 + sum(len(item) for item in items.values()) + len(images)
    assert sum(manifest["licenses"].values()) == shipped
    statuses = {k: v for k, v in manifest["provenance"].items() if k.startswith("status.")}
    assert sum(statuses.values()) == shipped and statuses["status.reviewed"] >= 3

    # The full build still has everything, and says nothing of a release.
    code, output, full, full_units = _build(course, tmp_path / "full")
    assert code == 0, output
    assert "release" not in full
    assert len(full_units) == len(compiled.units)
    # Signing off two sentences and a story moved three counts from draft to reviewed, and
    # nothing else.
    before = committed["provenance"]
    assert full["licenses"] == committed["licenses"]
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
    one of its second sentence, a draft."""
    first, *rest = compiled.units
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
    """ADR 0171 (the owner, 2026-12-15, answer C): a lexical swap ships only once a read sample of
    the course's lexical swaps has been signed off, and only while the sample still says what was
    read; a grammatical swap ships either way."""
    _diags, compiled = compiled_course(core_cli, "apc")
    assert compiled is not None
    with_composed, composed = _with_composed(compiled, ("grammatical", "lexical"))
    kept = with_composed.units[0].sentences[0].id
    grammatical = [f"{kept}.c1-grammatical"]
    both = [*grammatical, f"{kept}.c1-lexical"]

    def shipped(review: ComposedReview | None) -> tuple[list[str], ReleaseReport]:
        out, report = release(replace(with_composed, composed_review=review))
        return [c.id for u in out.units for c in u.composed or []], report

    # No sample: no lexical swap.
    ids, report = shipped(None)
    assert ids == grammatical
    assert report.dropped["composed (lexical)"] == 2
    # A sample of one lexical swap, read as the build composes it: every lexical swap of a kept
    # sentence ships, the one read and the ones not.
    lexical = composed[3]
    assert lexical.swap.kind == "lexical"
    ids, report = shipped(_review((lexical, fingerprint(composed_text(lexical)))))
    assert ids == both
    assert report.kept["composed (lexical)"] == 1 and not report.stale
    # A sample of grammatical swaps alone is no sample of lexical ones.
    gram = composed[0]
    assert shipped(_review((gram, fingerprint(composed_text(gram)))))[0] == grammatical
    # A sample that names a sentence the build no longer composes as it was read, or no longer
    # composes at all, holds no more: read it again.
    ids, report = shipped(
        _review((lexical, fingerprint(composed_text(lexical))), (gram, fingerprint("other")))
    )
    assert ids == grammatical and report.stale == [gram.id]
    ids, report = shipped(
        _review(
            (lexical, fingerprint(composed_text(lexical))),
            (_composed("s.gone.c1-x", "s.gone", "lexical"), "0" * 64),
        )
    )
    assert ids == grammatical and report.stale == ["s.gone.c1-x"]


def _review_every_third(course: Path) -> None:
    """Signs off every third sentence of each unit file, keeping each sentence's author."""
    source = yaml.safe_load((course / "course.yaml").read_text(encoding="utf-8"))
    author = source["provenance"]["author"]
    for ref in source["units"]:
        path = course / ref
        unit = yaml.safe_load(path.read_text(encoding="utf-8"))
        for i, s in enumerate(unit.get("sentences") or []):
            if i % 3 == 0:
                own = cast(dict[str, Any], s.get("provenance") or {})
                s["provenance"] = {
                    "author": own.get("author", author),
                    "status": "reviewed",
                    "reviewedBy": "human:ben",
                    "reviewedAt": "2026-11-13",
                }
        path.write_text(yamlio.dump(unit), encoding="utf-8")


def _alphabets(units: list[dict[str, Any]]) -> dict[str, dict[str, Any]]:
    """Each alphabet node's `alphabet` (letters and lexemes), by node id, in course order."""
    return {n["id"]: n["alphabet"] for u in units for n in u["nodes"] if "alphabet" in n}


def test_a_release_keeps_the_script_track_and_the_words_reviewed_content_uses(
    tmp_path: Path,
) -> None:
    """D51: grc's release keeps every alphabet node with its letters, and of its words those
    whose lexemes the release keeps and reviewed sentences or stories use (every third
    sentence)."""
    course = _copy(tmp_path, "grc")
    code, output, _m, full = _build(course, tmp_path / "full")
    assert code == 0, output
    _review_every_third(course)
    code, output, manifest, units = _build(course, tmp_path / "release", "--release")
    assert code == 0, output
    tracks, kept = _alphabets(full), _alphabets(units)
    assert list(kept) == list(tracks) and len(kept) == 8
    defined = {e["id"] for e in _lexicon(tmp_path / "release", course, manifest)["lexemes"]}
    used = {p for u in units for x in [*u["sentences"], *u.get("stories", [])] for p in x["parts"]}
    for node, alphabet in tracks.items():
        assert kept[node]["letters"] == alphabet["letters"], node
        words = [w for w in alphabet["lexemes"] if w["id"] in defined and w["id"] in used]
        assert kept[node]["lexemes"] == words, node
    left_out = sum(len(a["lexemes"]) for a in tracks.values())
    left_out -= sum(len(a["lexemes"]) for a in kept.values())
    assert 0 < left_out < sum(len(a["lexemes"]) for a in tracks.values())
    assert f"left out {left_out} alphabet words" in output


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
