"""A course's kept compile (compiler/saved.py): read back only while the course's inputs give the
digest it was kept under, its clips from the bundle as they were."""

from __future__ import annotations

from pathlib import Path

import pytest

from nabu.compiler import saved
from nabu.compiler.build import Compiled
from nabu.compiler.diagnostics import Diagnostics
from nabu.paths import REPO
from nabu.schema.models import CourseSource

from .test_stamp import course_in


def _compiled() -> Compiled:
    return Compiled(
        course=CourseSource.model_construct(id="xx"),
        orthographies=["xx-Latn"],
        audio_files={"audio/a.opus": (b"clip a", "CC0-1.0", "tts:espeak-ng")},
    )


def test_a_kept_compile_is_read_back_while_its_inputs_are_unchanged(tmp_path: Path) -> None:
    course, _lexicons = course_in(tmp_path)
    kept, bundle = tmp_path / "kept", tmp_path / "bundles" / "xx"
    (bundle / "audio").mkdir(parents=True)
    (bundle / "audio" / "a.opus").write_bytes(b"clip a")
    digest = saved.digest_of(course)
    saved.save(kept, "xx", digest, Diagnostics(), _compiled())
    assert saved.is_current(kept, "xx", digest)
    # The clip's bytes are kept once, in the bundle.
    assert b"clip a" not in (kept / "xx.pickle").read_bytes()

    loaded = saved.load(kept, course, bundle)
    assert loaded is not None
    _diags, compiled = loaded
    assert compiled.orthographies == ["xx-Latn"]
    assert compiled.audio_files == _compiled().audio_files

    # A clip the bundle no longer holds as it was: compile again.
    (bundle / "audio" / "a.opus").write_bytes(b"clip b")
    assert saved.load(kept, course, bundle) is None
    (bundle / "audio" / "a.opus").write_bytes(b"clip a")
    assert saved.load(kept, course, bundle) is not None

    # Any input changed since: compile again.
    (course / "units" / "u01.yaml").write_text("id: u01\n# edited\n", encoding="utf-8")
    assert saved.load(kept, course, bundle) is None
    assert not saved.is_current(kept, "xx", saved.digest_of(course))


def test_nothing_is_kept_without_a_digest(tmp_path: Path) -> None:
    saved.save(tmp_path, "xx", None, Diagnostics(), _compiled())
    assert not (tmp_path / "xx.pickle").exists()
    assert not saved.is_current(tmp_path, "xx", None)
    assert not saved.is_current(tmp_path, "yy", "abc"), "none kept"


def test_only_a_course_of_the_repository_is_read_kept(
    tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    # `nabu gates build` and the tests read a kept compile (saved.kept); a copy of a course, which
    # a test or command may have edited, is always compiled.
    # CI's nightly run sets the variable for the whole suite (ci.yml, #578).
    monkeypatch.delenv(saved.FRESH, raising=False)
    course, _ = course_in(tmp_path)
    assert saved.kept(course) is None, "not under courses/ of the repository"
    calls: list[Path] = []

    def load(_saved: Path, course: Path, _bundle: Path) -> None:
        calls.append(course)

    monkeypatch.setattr(saved, "load", load)
    saved.kept(REPO / "courses" / "fa")
    assert calls == [(REPO / "courses" / "fa").resolve()]
    monkeypatch.setenv(saved.FRESH, "1")
    assert saved.kept(REPO / "courses" / "fa") is None
    assert len(calls) == 1, "NABU_FRESH_COMPILES=1 reads nothing kept"
