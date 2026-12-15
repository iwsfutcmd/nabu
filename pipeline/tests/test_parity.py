"""Parity with chg (issue #31): every course's report (nabu.parity) is the one the record,
docs/parity/record.json, holds. A stage that moves, forward or back, updates the record in the
same change, so a fall back shows in review and an unrecorded one fails here."""

from __future__ import annotations

import difflib
import json

import pytest

from nabu.parity import UPDATE, parity, read_record

from .conftest import ROOT, CoreCli
from .test_courses import build

COURSES = sorted(p.parent.name for p in (ROOT / "courses").glob("*/course.yaml"))
RECORD = read_record()


def test_the_record_has_every_course() -> None:
    assert sorted(RECORD) == COURSES, f"the parity record lists other courses: run `{UPDATE}`"


@pytest.mark.parametrize("course", COURSES)
def test_a_course_stands_where_the_record_says(core_cli: CoreCli, course: str) -> None:
    diags, compiled = build(core_cli, course)
    got = parity(compiled, diags, core_cli)
    want = RECORD.get(course)
    if got != want:

        def lines(x: object) -> list[str]:
            return json.dumps(x, ensure_ascii=False, indent=2, sort_keys=True).splitlines()

        diff = "\n".join(
            difflib.unified_diff(lines(want), lines(got), "record", "now", lineterm="")
        )
        pytest.fail(
            f"{course}'s parity report differs from docs/parity/record.json (issue #31). If the"
            " change is meant (a stage moved), write the record again and commit it with the"
            " change:"
            f"\n  {UPDATE} ../courses/{course}\n(or `{UPDATE}` for every course)\n{diff}"
        )
