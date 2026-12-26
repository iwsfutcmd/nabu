"""`nabu.sandhi`: a sentence's words written as an orthography's `writing.beside` says (#226, #338),
read from grc's polytonic profile, with core's spellings (core-cli `spell`) of lexical forms."""

from __future__ import annotations

from typing import Any

from nabu import sandhi, yamlio
from nabu.compiler import load_profiles
from nabu.compose import beside_ids

from .conftest import ROOT, CoreCli

PROFILES = load_profiles()
GRC = PROFILES["grc-Grek/polytonic"]
NOTATION = yamlio.load(
    (ROOT / "packages/katantra/languages/grc/language.yaml").read_text(encoding="utf-8")
)["notation"]


def written(cli: CoreCli, words: list[tuple[str, bool]]) -> list[sandhi.Written | None]:
    """Each (lexical form, enclitic) written beside the others in one clause."""
    assert GRC.writing is not None
    spellings: list[dict[str, Any] | None] = [
        cli.result("spell", notation=NOTATION, form=form, profile="grc-Grek/polytonic")
        for form, _ in words
    ]
    return sandhi.sandhi(
        list(GRC.writing.beside or []),
        beside_ids(GRC),
        spellings,
        [e for _, e in words],
        [[] for _ in words],
        [True] * (len(words) - 1) + [False],
    )


def surfaces(ws: list[sandhi.Written | None]) -> list[str]:
    return [w.surface if w else "" for w in ws]


def test_a_two_syllable_enclitic_takes_its_accent_after_a_paroxytone(core_cli: CoreCli) -> None:
    """CGCG 24.38: λόγου τινός (τις's oblique forms carry the notation's grave, #339), but ἄλλος
    τις: a one-syllable enclitic takes none."""
    assert surfaces(written(core_cli, [("λόγ+ου", False), ("τῐν+ὸς", True)])) == [
        "λόγου",
        "τινός",
    ]
    assert surfaces(written(core_cli, [("ἄλλ+ος", False), ("τῐ̀ς", True)])) == ["ἄλλος", "τις"]


def test_elision_is_optional(core_cli: CoreCli) -> None:
    """#339: δέ elides before a smooth breathing, and the full form is right too (`plain`)."""
    ws = written(core_cli, [("νῠ́ξ", False), ("δέ", False), ("ἐγώ", False)])
    assert surfaces(ws) == ["νὺξ", "δ’", "ἐγώ"]
    assert ws[1] is not None and ws[1].plain == "δὲ"


def test_a_word_takes_the_variations_its_neighbours_ask_for_earlier_first() -> None:
    spelled = {
        "spelling": "ἐστιν",
        "alternatives": [
            {"spelling": "ἐστι", "by": ["nu"]},
            {"spelling": "ἐστὶ", "by": ["accented", "grave", "nu"]},
            {"spelling": "ἔστι", "by": ["esti", "nu"]},
            {"spelling": "ἐστίν’", "by": ["accented", "elision"]},
        ],
    }
    ids = {"nu", "accented", "grave", "esti", "elision"}
    assert sandhi.choose(spelled, [], ids) == ("ἐστιν", [])
    assert sandhi.choose(spelled, ["nu"], ids) == ("ἐστι", ["nu"])
    # ἔστι's entry comes first: it outweighs the accent and grave the later entries ask for.
    assert sandhi.choose(spelled, ["esti", "grave", "accented", "nu"], ids) == (
        "ἔστι",
        ["esti", "nu"],
    )
    assert sandhi.choose(spelled, ["grave", "accented", "nu"], ids)[0] == "ἐστὶ"  # type: ignore[index]
    # A variation not asked for (elision) is never taken.
    assert sandhi.choose(spelled, ["accented"], ids) == ("ἐστιν", [])
