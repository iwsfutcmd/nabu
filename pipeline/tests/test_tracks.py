"""Tracks (ADR 0162): another path through one course, of units of its own, compiled in its own
order and shipped with the manifest's `tracks`."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

from nabu import yamlio
from nabu.analyzers import analyzers_by_tool
from nabu.compiler import compile_course, load_profiles, write_bundle
from nabu.compiler.build import Taught

from .conftest import CoreCli
from .fixtures.make_lint_fixtures import CLEAN, m, track_sentence, tracked, with_track

PROFILES = load_profiles()
ANALYZERS = analyzers_by_tool()


def compiled(cli: CoreCli, course: dict[str, Any], tmp: Path):
    path = tmp / "course.yaml"
    path.write_text(yamlio.dump(course), encoding="utf-8")
    return compile_course(path, cli, PROFILES, ANALYZERS)


def ids(diags: Any) -> set[str]:
    return {d.lint for d in diags.items}


def test_a_closed_first_track_compiles_with_only_its_open_list(
    core_cli: CoreCli, tmp_path: Path
) -> None:
    diags, out = compiled(core_cli, m(tracked)(), tmp_path)
    assert out is not None
    assert ids(diags) == {"track.open-lexeme"}
    assert [d.message for d in diags.items] == [
        "closed-first's closed phase introduces the open lexeme lexeme:salom"
    ]


def test_the_manifest_lists_the_track_and_each_unit_says_its_own(
    core_cli: CoreCli, tmp_path: Path
) -> None:
    _, out = compiled(core_cli, m(tracked)(), tmp_path)
    assert out is not None
    manifest = write_bundle(out, PROFILES, ANALYZERS, tmp_path / "bundle")
    assert manifest["formatVersion"] == 26
    assert manifest["tracks"] == [
        {
            "id": "closed-first",
            "kind": "closed-first",
            "names": {"en": {"track": "Grammar words first"}},
            "units": ["cf01", "cf02"],
        }
    ]
    units = {u["id"]: u for u in manifest["units"]}
    assert "track" not in units["basics"]
    assert units["cf01"]["track"] == "closed-first"
    cf02 = json.loads((tmp_path / "bundle" / units["cf02"]["file"]).read_text(encoding="utf-8"))
    assert cf02["track"] == "closed-first"
    assert cf02["phase"] == "vocabulary"


def test_a_course_without_tracks_ships_none(core_cli: CoreCli, tmp_path: Path) -> None:
    _, out = compiled(core_cli, CLEAN, tmp_path)
    assert out is not None
    manifest = write_bundle(out, PROFILES, ANALYZERS, tmp_path / "bundle")
    assert "tracks" not in manifest
    assert all("track" not in u for u in manifest["units"])


def test_what_one_track_introduces_counts_on_it_alone(core_cli: CoreCli, tmp_path: Path) -> None:
    """A track's sentence may not lean on what only the main track introduces, though the main
    track comes first in the course."""

    def leaning(c: dict[str, Any]) -> None:
        track = with_track(c)
        track["units"][1]["nodes"][0]["introduces"] = ["lexeme:talaba"]
        track["units"][0]["nodes"][0]["introduces"] = ["lexeme:salom"]
        track["units"][0]["sentences"] = [
            track_sentence("s.cf.1", "cf01.1", [("Salom", "salom")], "Hello!"),
            track_sentence("s.cf.2", "cf01.1", [("Salom", "salom"), ("men", "men")], "Hello, me!"),
        ]

    diags, _ = compiled(core_cli, m(leaning)(), tmp_path)
    late = [d.message for d in diags.items if d.lint == "curriculum.never-introduced"]
    assert late == ["s.cf.2 uses lexeme:men, which no node of its track introduces"]


def test_i_plus_one_counts_new_parts_on_the_track(core_cli: CoreCli, tmp_path: Path) -> None:
    """salom and men are new on the track though the main track taught them: a track's first
    sentence with both brings in two."""

    def both_at_once(c: dict[str, Any]) -> None:
        track = with_track(c)
        track["units"][0]["sentences"] = track["units"][0]["sentences"][1:]

    diags, _ = compiled(core_cli, m(both_at_once)(), tmp_path)
    assert [d.message for d in diags.items if d.lint == "curriculum.i-plus-one"] == [
        "s.cf.2 brings in 2 new things to learn (lexeme:salom, lexeme:men); at most 1"
    ]


def test_a_zero_is_the_unmarked_default_and_needs_no_node(
    core_cli: CoreCli, tmp_path: Path
) -> None:
    """A zero (ADR 0159, amended 2026-12-29) is given from the start of every track, wherever the
    lexicon sets something against it. What marks a word is taught: a plural needs a node."""
    taught = Taught(
        node_pos={"a": 0, "b": 1, "cf.a": 2},
        track_of=["main", "main", "closed-first"],
        on={"main": {"lexeme:sg": 1}, "closed-first": {}},
        zeros={"lexeme:sg"},
    )
    assert taught.introduced_at("lexeme:sg", 0) == 1  # a node says where its contrast is taught
    assert taught.introduced_at("lexeme:sg", 2) == 0  # no node of the track names it: given
    assert taught.introduced_at("lexeme:pl", 2) is None
