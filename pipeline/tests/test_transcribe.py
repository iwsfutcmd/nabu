"""`nabu readings` (nabu.transcribe, ADR 0160): readings pinned from the lexical forms."""

from __future__ import annotations

from pathlib import Path
from typing import cast

import yaml
from typer.testing import CliRunner

from nabu.audio.pointing import stressed
from nabu.cli import app
from nabu.compiler import load_profiles
from nabu.transcribe import is_lexical, rewrite_unit, stressed_readings_of, token_lists

from .conftest import ROOT, CoreCli, compiled_course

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


def test_fill_keeps_a_pinned_reading(tmp_path: Path) -> None:
    path = tmp_path / "unit.yaml"
    path.write_text(UNIT, encoding="utf-8")
    got = rewrite_unit(path, "persian-transcription", {6: ["ketāb-e", "man"]}, fill=True)
    assert "readings: {persian-transcription: ketāb-e}}" in got
    assert "{surface: من, lexeme: man, readings: {persian-transcription: men}}" in got


def test_tiberian_reads_a_word_with_the_rules_stress() -> None:
    # #341: the stress where the rules put it, not pointing's guess.
    assert stressed("מֶלֶךְ", 1) == "méleḵ"
    assert stressed("שָׁמַרְתָּ", 1) == "šāmártā"
    assert stressed("אֶת", 0, bound=True) == "ʾeṯ-"


def test_the_rules_stress_gives_most_of_hbo_pinned_readings(core_cli: CoreCli) -> None:
    """`nabu readings ../courses/hbo --scheme tiberian --fill` reads a word's stress off the form
    the rules give it (#341): over the readings the course pins (from the Codex or a paradigm), it
    gives the same reading nearly everywhere; what differs is a review list (qamets before a shewa,
    whose pointing does not say gadol or qatan; stress the rules give wrongly: #388)."""
    _diags, compiled = compiled_course(core_cli, "hbo")
    assert compiled is not None and compiled.tokens is not None
    got, _skipped = stressed_readings_of(compiled.tokens, "tiberian", load_profiles(), core_cli)
    same = total = 0
    for file in sorted({k[0] for k in got}):
        text = (ROOT / "courses" / file).read_text(encoding="utf-8")
        root = cast(yaml.Node, yaml.compose(text))  # pyright: ignore[reportUnknownMemberType]
        for seq in token_lists(root):
            readings = got.get((file, seq.start_mark.line + 1))
            if readings is None:
                continue
            tokens = [cast(yaml.MappingNode, t) for t in seq.value if is_lexical(t)]
            for token, reading in zip(tokens, readings, strict=True):
                fields = {cast(yaml.ScalarNode, k).value: v for k, v in token.value}
                pins = fields.get("readings")
                pinned = None
                if isinstance(pins, yaml.MappingNode):
                    pinned = next(
                        (str(v.value) for k, v in pins.value if k.value == "tiberian"), None
                    )
                if reading is None or pinned is None:
                    continue
                total += 1
                same += pinned == reading
    assert total > 3000
    assert same / total > 0.95, (same, total)
