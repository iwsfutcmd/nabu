"""`nabu readings` (nabu.transcribe, ADR 0160): readings pinned from the lexical forms."""

from __future__ import annotations

from pathlib import Path

from typer.testing import CliRunner

from nabu.cli import app
from nabu.transcribe import rewrite_unit

from .conftest import ROOT

TOKENS = (
    "[{surface: کتابِ, lexemes: [{lexeme: ketab, surface: کتابِ, base: true}, "
    "{lexeme: ezafe, surface: ''}]}, "
    "{surface: من, lexeme: man, readings: {persian-transcription: men}}, "
    "{surface: ., kind: punct}]"
)
UNIT = f"""sentences:
- id: s.1
  forms:
    fa-Arab/standard:
      text: کتاب من
      tokens: {TOKENS}
"""


def test_a_reading_is_written_into_each_token_and_mended(tmp_path: Path) -> None:
    path = tmp_path / "unit.yaml"
    path.write_text(UNIT, encoding="utf-8")
    got = rewrite_unit(path, "persian-transcription", {6: ["ketāb-e", "man"]})
    ezafe = "{lexeme: ezafe, surface: ''}], readings: {persian-transcription: ketāb-e}}"
    assert ezafe in got
    assert "{surface: من, lexeme: man, readings: {persian-transcription: man}}" in got
    assert "{surface: ., kind: punct}" in got
    path.write_text(got, encoding="utf-8")
    assert rewrite_unit(path, "persian-transcription", {6: ["ketāb-e", "man"]}) == got


def test_the_fa_course_is_up_to_date() -> None:
    """`nabu readings ../courses/fa --scheme persian-transcription --check`: every token's
    transcription as its form spells it."""
    result = CliRunner().invoke(
        app,
        ["readings", str(ROOT / "courses" / "fa"), "--scheme", "persian-transcription", "--check"],
    )
    assert result.exit_code == 0, result.output
