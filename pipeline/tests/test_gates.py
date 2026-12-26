"""ADR 0173: the gate pool. A gate sentence compiles as any sentence and ships apart, in its
unit's `gates`: never among its sentences or its node's, never counted as a lesson's use."""

from __future__ import annotations

import copy
import shutil
from pathlib import Path
from typing import Any, cast

from nabu import yamlio
from nabu.analyzers import analyzers_by_tool
from nabu.compiler import compile_course, load_profiles
from nabu.compiler.release import release
from nabu.gates import (
    Found,
    GateSentence,
    Needs,
    _settle,  # pyright: ignore[reportPrivateUsage]
    _unmatched,  # pyright: ignore[reportPrivateUsage]
)
from nabu.paths import LANGUAGES

from .conftest import FIXTURES, CoreCli, compiled_course

CLEAN: dict[str, Any] = yamlio.load((FIXTURES / "clean.yaml").read_text(encoding="utf-8"))
GATE: dict[str, Any] = {
    "id": "s.gate.1",
    "node": "basics.1",
    "gate": True,
    "forms": {
        "uz-Latn/standard": {
            "text": "Talaba, salom!",
            "tokens": [
                {"surface": "Talaba", "lexeme": "talaba"},
                {"surface": "salom", "lexeme": "salom"},
            ],
            "reverse": "Talaba, salom",
        }
    },
    "translations": {"en": "Student, hello!\nHello, student!"},
}


def _course(tmp_path: Path, gate: dict[str, Any]) -> Path:
    course = copy.deepcopy(CLEAN)
    course["units"][0]["sentences"].append(gate)
    path = tmp_path / "clean.yaml"
    path.write_text(yamlio.dump(course), encoding="utf-8")
    return path


def test_a_gate_sentence_ships_apart(core_cli: CoreCli, tmp_path: Path) -> None:
    diags, compiled = compile_course(_course(tmp_path, GATE), core_cli, load_profiles(), {})
    assert [d.format() for d in diags.items] == []
    assert compiled is not None
    unit = compiled.units[0]
    assert [s.id for s in unit.gates or []] == ["s.gate.1"]
    assert "s.gate.1" not in [s.id for s in unit.sentences]
    assert all("s.gate.1" not in node.sentences for node in unit.nodes)
    gate = (unit.gates or [])[0]
    assert set(gate.parts) == {"lexeme:talaba", "lexeme:salom"}
    # A release build keeps a gate sentence only once it is reviewed.
    released, _report = release(compiled)
    assert all(not u.gates for u in released.units)


def test_a_gate_sentence_teaches_nothing(core_cli: CoreCli, tmp_path: Path) -> None:
    course = copy.deepcopy(CLEAN)
    # Marking the copula's only sentence a gate leaves the rule untaught by any lesson.
    course["units"][0]["sentences"][3]["gate"] = True
    path = tmp_path / "clean.yaml"
    path.write_text(yamlio.dump(course), encoding="utf-8")
    diags, compiled = compile_course(path, core_cli, load_profiles(), {})
    assert "gate.new-part" in [d.lint for d in diags.items]
    assert "curriculum.unused" in [d.lint for d in diags.items]
    assert compiled is None


# The dative's -ka on mushuk, which no lesson or story of the closed-first track writes: a gate
# sentence after cv03 (mushuk in cv02; Menga suv bering in cv03).
MUSHUK: dict[str, Any] = {
    "id": "s.cv03.gate.1",
    "node": "uz.cv03.bread",
    "gate": True,
    "tags": [{"persons": {"addressee": "sg", "address": "polite"}}],
    "forms": {
        "uz-Latn/standard": {
            "text": "Mushukka suv bering.",
            "tokens": [
                {
                    "surface": "Mushukka",
                    "lexemes": [
                        {"lexeme": "mushuk", "surface": "Mushuk", "base": True},
                        {"lexeme": "dat", "surface": "ka"},
                    ],
                },
                {"surface": "suv", "lexemes": [{"lexeme": "suv", "base": True}, {"lexeme": "nom"}]},
                {
                    "surface": "bering",
                    "lexemes": [
                        {"lexeme": "bermoq", "surface": "ber", "base": True},
                        {"lexeme": "imp", "surface": "ing"},
                    ],
                },
            ],
            "reverse": "Mushukka suv bering",
        },
        "uz-Cyrl/standard": {
            "text": "Мушукка сув беринг.",
            "tokens": [
                {
                    "surface": "Мушукка",
                    "lexemes": [
                        {"lexeme": "mushuk", "surface": "Мушук", "base": True},
                        {"lexeme": "dat", "surface": "ка"},
                    ],
                },
                {"surface": "сув", "lexemes": [{"lexeme": "suv", "base": True}, {"lexeme": "nom"}]},
                {
                    "surface": "беринг",
                    "lexemes": [
                        {"lexeme": "bermoq", "surface": "бер", "base": True},
                        {"lexeme": "imp", "surface": "инг"},
                    ],
                },
            ],
            "reverse": "Мушукка сув беринг",
        },
    },
    "translations": {"en": "Give the cat water.\nGive water to the cat.\nGive the cat some water."},
    "provenance": {"author": "llm:claude@gates-test", "status": "draft"},
}


def test_a_gate_sentence_tests_what_is_new_in_it(core_cli: CoreCli, tmp_path: Path) -> None:
    """ADR 0173 §6-7 on uz: the gate tests -ka on a new host; the pool's other targets are
    missing; the compiler ships what it tests."""
    repo = Path(__file__).resolve().parents[2]
    course = tmp_path / "courses" / "uz"
    shutil.copytree(repo / "courses" / "uz", course, ignore=shutil.ignore_patterns("audio"))
    (tmp_path / "lexicons").symlink_to(LANGUAGES)
    # The course's own pool (#95) out, so this gate is the only one.
    for path in sorted((course / "units").glob("*.yaml")):
        source = cast(dict[str, Any], yamlio.load(path.read_text(encoding="utf-8")))
        sentences = cast(list[dict[str, Any]], source.get("sentences") or [])
        kept = [s for s in sentences if not s.get("gate")]
        if len(kept) != len(sentences):
            source["sentences"] = kept
            path.write_text(yamlio.dump(source), encoding="utf-8")
    unit_file = course / "units" / "cv03.yaml"
    unit = yamlio.load(unit_file.read_text(encoding="utf-8"))
    unit["sentences"].append(MUSHUK)
    unit_file.write_text(yamlio.dump(unit), encoding="utf-8")
    diags, compiled = compile_course(
        course, core_cli, load_profiles(), analyzers_by_tool(), audio=False
    )
    assert [d.format() for d in diags.items if d.severity == "error"] == []
    assert compiled is not None
    gate = next(s for u in compiled.units for s in u.gates or [])
    tests = {t.target: t for t in gate.tests or []}
    ka = tests["lexeme:dat|after.endsIn=k"]
    assert ka.kind == "allomorph" and str(ka.host) == "lexeme:mushuk"
    # suv and mushuk are open-class (no gate of theirs yet); bermoq is closed in uz (a light verb).
    assert not {"lexeme:suv", "lexeme:mushuk"} & set(tests)
    assert tests["lexeme:bermoq"].kind == "closed"
    # The one sentence is each one's only gate: a cycle, each may stand at ready for the other.
    assert tests["lexeme:bermoq"].ready == ["lexeme:dat|after.endsIn=k"]
    assert ka.ready == ["lexeme:bermoq"]
    assert {d.message.split(" ", 1)[0] for d in diags.items if d.lint == "gate.circular"} == {
        "lexeme:bermoq",
        "lexeme:dat|after.endsIn=k",
    }
    # One sentence serves one gate: of -ka's and bermoq's four, the matching fills one.
    got = {
        d.message.split(" ", 1)[0]: int(d.message.split(": ", 1)[1].split(" ", 1)[0])
        for d in diags.items
        if d.lint == "gate.missing" and "(closed-first)" in d.message
    }
    assert got["lexeme:dat|after.endsIn=k"] + got["lexeme:bermoq"] == 1


def test_a_sentence_serves_one_gate() -> None:
    """A passed gate shows its sentence: the pool is matched, one sentence a slot. Three
    sentences testing A and B fill three of their four slots; a fourth that tests A fills the
    last, the augmenting path moving the first sentence over to B."""

    def g(i: str, *targets: str, production: bool = True) -> GateSentence:
        return GateSentence(
            i, "main", production, [Found(t, "rule") for t in targets], set(targets)
        )

    both = ["production", "understanding"]
    short = _unmatched([g("1", "A", "B"), g("2", "A"), g("3", "B")], ["A", "B"], both)
    assert [(n, need) for _, n, need in short] == [(1, 2)]
    assert (
        _unmatched([g("1", "A", "B"), g("2", "A"), g("3", "B"), g("4", "A")], ["A", "B"], both)
        == []
    )
    # A production gate needs a sentence that asks production.
    assert _unmatched(
        [g("1", "A", production=False), g("2", "A", production=False)], ["A"], both
    ) == [("A", 1, 2)]


def test_cycles_are_read_in_course_order() -> None:
    """ADR 0181 (the owner, 2026-12-20, #414): a target no gate on or before a node can open is
    stuck there, so the gates there list it in `ready`. S is taken by every sentence and tested
    only at node 5: the node-0 gate of A may open with S ready, the node-5 gate of S takes
    nothing else. The whole pool has no cycle."""

    def g(i: str, at: int, tested: str, *others: str) -> GateSentence:
        return GateSentence(
            i, "main", True, [Found(tested, "rule")], {tested, *others}, position=at
        )

    a, s = g("1", 0, "A", "S"), g("2", 5, "S")
    found = _settle([a, s], Needs("x", ["production"], []), {"main": {"A": "rule", "S": "rule"}})
    assert a.tests[0].ready == ["S"]
    assert s.tests[0].ready == []
    assert found.circular == []
    # Both on one node: a cycle of the whole pool, each ready for the other, as before.
    a, s = g("1", 0, "A", "S"), g("2", 0, "S", "A")
    found = _settle([a, s], Needs("x", ["production"], []), {"main": {"A": "rule", "S": "rule"}})
    assert (a.tests[0].ready, s.tests[0].ready) == (["S"], ["A"])
    assert found.circular == [("main", "A"), ("main", "S")]


def test_a_verb_of_a_root_is_no_derived_word(core_cli: CoreCli) -> None:
    """A rule only composites take is their own where a part of each is a word, never where the
    parts are a root and its Form: every hbo verb is one (#616)."""
    _diags, hbo = compiled_course(core_cli, "hbo")
    assert hbo is not None and hbo.gate_needs is not None
    for track in hbo.gate_needs.tracks:
        assert "rule:hbo-wayyiqtol|alef" in {t.atom for t in track.rules}
        assert "rule:hbo-wayyiqtol|alef" not in track.own
