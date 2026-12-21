"""Courses built side by side (`nabu build --jobs`, compiler/batch.py) are the bundles a
one-at-a-time build writes, and its log."""

from pathlib import Path

from typer.testing import CliRunner

from nabu.cli import app

from .conftest import trimmed_copy


def _files(root: Path) -> dict[str, bytes]:
    return {p.relative_to(root).as_posix(): p.read_bytes() for p in root.rglob("*") if p.is_file()}


def test_a_build_side_by_side_writes_what_one_at_a_time_writes(tmp_path: Path) -> None:
    courses = [
        trimmed_copy("fa", tmp_path / "fa", ["units/intro.yaml"], audio=False),
        trimmed_copy("tok", tmp_path / "tok", ["units/u01-toki.yaml"], audio=False),
    ]
    runs: dict[str, tuple[dict[str, bytes], str]] = {}
    for jobs in ("1", "2"):
        out = tmp_path / f"out-{jobs}"
        result = CliRunner().invoke(
            app, ["build", *map(str, courses), "--out", str(out), "--jobs", jobs]
        )
        assert result.exit_code == 0, result.output
        runs[jobs] = (_files(out), result.output)
    assert runs["2"][0] == runs["1"][0]
    assert sorted(runs["1"][0]) and {p.split("/")[0] for p in runs["1"][0]} >= {"fa", "tok"}
    # Each course's lines come in course order, whichever finished first.
    assert runs["2"][1] == runs["1"][1]
