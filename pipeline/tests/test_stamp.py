"""A bundle's stamp (ADR 0178): `nabu build` leaves a course's bundle as it is while the digest of
what its compile reads is unchanged, and builds it again when any of it changes."""

from __future__ import annotations

from pathlib import Path

from nabu.compiler import stamp


def course_in(root: Path) -> tuple[Path, Path]:
    course = root / "courses" / "xx"
    (course / "units").mkdir(parents=True)
    (course / "course.yaml").write_text("id: xx\nlexicon: xx\n", encoding="utf-8")
    (course / "units" / "u01.yaml").write_text("id: u01\n", encoding="utf-8")
    lexicons = root / "lexicons"
    for lang in ("xx", "yy"):
        (lexicons / lang).mkdir(parents=True)
        (lexicons / lang / "lexemes.yaml").write_text("[]\n", encoding="utf-8")
    return course, lexicons


def test_the_digest_follows_the_course_and_its_own_lexicon(tmp_path: Path) -> None:
    course, lexicons = course_in(tmp_path)
    before = stamp.course_digest(course, lexicons, release=False)
    assert before is not None
    assert stamp.course_digest(course, lexicons, release=False) == before
    assert stamp.course_digest(course, lexicons, release=True) != before

    (lexicons / "yy" / "lexemes.yaml").write_text("[x]\n", encoding="utf-8")
    assert stamp.course_digest(course, lexicons, release=False) == before, "another lexicon"

    (lexicons / "xx" / "lexemes.yaml").write_text("[x]\n", encoding="utf-8")
    after_lexicon = stamp.course_digest(course, lexicons, release=False)
    assert after_lexicon != before

    (course / "units" / "u02.yaml").write_text("id: u02\n", encoding="utf-8")
    assert stamp.course_digest(course, lexicons, release=False) != after_lexicon


def test_a_course_that_names_no_lexicon_is_always_built(tmp_path: Path) -> None:
    course, lexicons = course_in(tmp_path)
    (course / "course.yaml").write_text("id: xx\n", encoding="utf-8")
    assert stamp.course_digest(course, lexicons, release=False) is None
    assert not stamp.is_current(tmp_path / "out", None)


def test_a_bundle_is_current_only_with_its_manifest_and_digest(tmp_path: Path) -> None:
    out = tmp_path / "out" / "xx"
    out.mkdir(parents=True)
    stamp.write(out, "abc")
    assert not stamp.is_current(out, "abc"), "no manifest"
    (out / "manifest.json").write_text("{}", encoding="utf-8")
    assert stamp.is_current(out, "abc")
    assert not stamp.is_current(out, "abd")
