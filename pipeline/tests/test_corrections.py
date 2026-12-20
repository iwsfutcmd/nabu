"""`nabu corrections apply` (ADR 0051): learners' corrections into the course source, value by
value, only where the source still says what the learner saw."""

from __future__ import annotations

import json
import re
import shutil
from pathlib import Path
from typing import Any, cast

import pytest
import yaml
from typer.testing import CliRunner

from nabu.cli import app
from nabu.corecli import CoreCli
from nabu.corrections import (
    Outcome,
    apply,
    edit_notation,
    flow_scalar,
    retokenize,
    summary,
)
from nabu.schema.models import SentenceCorrection

ROOT = Path(__file__).resolve().parents[2]
ZWNJ = "\u200c"
FA = "fa-Arab/standard"
YUE = "yue-Hant-HK/standard"
UZ_CYRL = "uz-Cyrl/standard"


@pytest.fixture
def courses(tmp_path: Path) -> Path:
    """fa, yue and uz without audio, each compiling only its first unit (fast to check), with a
    copy of their lexicons beside them (where the compiler looks, and what a word's correction
    edits)."""
    out = tmp_path / "courses"
    for course in ("fa", "yue", "uz"):
        shutil.copytree(
            ROOT / "courses" / course, out / course, ignore=shutil.ignore_patterns("audio")
        )
        shutil.copytree(ROOT / "lexicons" / course, tmp_path / "lexicons" / course)
        path = out / course / "course.yaml"
        text, n = re.subn(
            r"(?m)^units:\n(- .*\n)+", "units: [units/intro.yaml]\n", path.read_text("utf-8")
        )
        assert n == 1
        path.write_text(text, encoding="utf-8")
    (out / "images").symlink_to(ROOT / "courses" / "images")
    return out


_ids = iter(range(1, 10_000))


def row(
    course: str, item: str, shown: dict[str, Any], correction: dict[str, Any], **extra: Any
) -> SentenceCorrection:
    return SentenceCorrection.model_validate(
        {
            "id": f"00000000-0000-7000-c000-{next(_ids):012x}",
            "course": course,
            "orthography": extra.pop("orthography", FA if course == "fa" else YUE),
            "support": "en",
            "item": item,
            "shown": shown,
            "correction": correction,
            "notes": extra.pop("notes", []),
            "status": extra.pop("status", "pending"),
            "reports": 1,
            "createdAt": "2026-06-03T10:00:00Z",
            **extra,
        }
    )


def unit(courses: Path, course: str) -> str:
    return (courses / course / "units" / "intro.yaml").read_text(encoding="utf-8")


def written(courses: Path, outcome: Outcome) -> None:
    for file, text in outcome.files.items():
        file.write_text(text, encoding="utf-8")


def lexicon(courses: Path, language: str) -> str:
    return (courses.parent / "lexicons" / language / "lexemes.yaml").read_text(encoding="utf-8")


def entries(text: str) -> list[dict[str, Any]]:
    return cast(list[dict[str, Any]], yaml.safe_load(text)["lexemes"])


def first_word(text: str, orth: str) -> dict[str, Any]:
    """The lexicon's first lexeme with a spelling in `orth` and a gloss."""
    return next(
        k
        for k in entries(text)
        if cast(dict[str, Any], k.get("spelled", {})).get(orth) and "gloss" in k
    )


def shown_word(course: str, orth: str) -> tuple[str, str]:
    """A lexeme whose spelling its form gives (the lexicon stores none), with the spelling the
    committed bundle shows: (its id, that spelling)."""
    [path] = (Path(__file__).parents[2] / "apps/web/public/bundles" / course).glob("lexicon.*.json")
    stored = {k["id"] for k in entries(lexicon_file(course)) if k.get("spelled")}
    for entry in json.loads(path.read_text(encoding="utf-8"))["lexemes"]:
        ident = str(entry["id"])
        tokens = [t for f in entry.get("forms", {}).get(orth, []) for t in f["tokens"]]
        if entry.get("pos") and "gloss" in entry and ident not in stored and len(tokens) == 1:
            return ident, str(tokens[0]["surface"])
    raise AssertionError(f"no derived spelling in {course}")


def lexicon_file(language: str) -> str:
    return (Path(__file__).parents[2] / "lexicons" / language / "lexemes.yaml").read_text(
        encoding="utf-8"
    )


def changed_lines(before: str, after: str) -> list[tuple[str, str]]:
    return [(a, b) for a, b in zip(before.splitlines(), after.splitlines(), strict=True) if a != b]


# --------------------------------------------------------------------------- notation and tokens


@pytest.mark.parametrize(
    ("line", "new", "expected"),
    [
        ("(Hello|Hi), Maryam!", "Hello, Mariam!", "(Hello|Hi), Mariam!"),
        (
            "I went to [the] university yesterday.",
            "I went to the university today.",
            "I went to [the] university today.",
        ),
        ("Good morning! @0.5", "Good evening! @0.5".replace(" @0.5", ""), "Good evening! @0.5"),
        ("Thanks!", "Thanks a lot!", "Thanks a lot!"),
        ("Hello", "Hello (you)", "Hello \\(you\\)"),
        ("A \\(b\\) c", "A (b) d", "A \\(b\\) d"),
        # Inside a group, or touching an escape: no edit in place.
        ("(Hello|Hi), Maryam!", "Hey, Maryam!", None),
        ("A \\(b\\) c", "A [b] c", None),
    ],
)
def test_a_translation_is_edited_inside_its_notation_where_the_change_is_plain_text(
    core_cli: CoreCli, line: str, new: str, expected: str | None
) -> None:
    edited = edit_notation(line, new)
    assert edited == expected
    if edited is not None:
        assert (
            core_cli.result("accept", profile="en-Latn/standard", accept=edited)["canonicalSource"]
            == new
        )


def test_tokens_follow_a_punctuation_or_spelling_fix_and_nothing_else() -> None:
    assert retokenize("早晨呀！", "早晨呀。", ["早晨", "呀"]) == {}
    assert retokenize("Men talabaman.", "Men talabamen.", ["Men", "talabaman"]) == {1: "talabamen"}
    assert retokenize(f"می{ZWNJ}خوانم.", f"می{ZWNJ}خونم.", [f"می{ZWNJ}خوانم"]) == {
        0: f"می{ZWNJ}خونم"
    }
    # A new word, a removed word, a whole word swapped (a different sense): by hand.
    for old, new, surfaces in [
        ("Men talabaman.", "Men ham talabaman.", ["Men", "talabaman"]),
        ("Men talabaman.", "Talabaman.", ["Men", "talabaman"]),
        ("早晨呀！", "早晨啊！", ["早晨", "呀"]),
        ("ketab", "ketabha", ["ketab"]),
    ]:
        assert isinstance(retokenize(old, new, surfaces), str)


def test_scalars_are_written_safely_anywhere() -> None:
    for value in ["早晨", "a, b", "yes", "#x", f"می{ZWNJ}خوانم.", "it's"]:
        text = flow_scalar(value)
        assert yaml.safe_load("{k: " + text + "}")["k"] == value
        assert ZWNJ not in text


# ------------------------------------------------------------------------------------- applying


def test_a_reading_changes_one_value_and_nothing_else(courses: Path, core_cli: CoreCli) -> None:
    before = unit(courses, "yue")
    shown = {
        "forms": {
            YUE: {
                "text": "早晨呀！",
                "readings": [
                    {"token": 0, "surface": "早晨", "scheme": "jyutping", "reading": "zou2 san4"},
                    {"token": 1, "surface": "呀", "scheme": "jyutping", "reading": "aa3"},
                ],
            }
        },
        "translation": "Good morning!",
    }
    fix = {
        "forms": {
            YUE: {
                "readings": [{"token": 1, "surface": "呀", "scheme": "jyutping", "reading": "aa4"}]
            }
        }
    }
    outcome = apply([row("yue", "s.6", shown, fix)], courses, core_cli)
    assert [a.row.item for a in outcome.applied] == ["s.6"]
    assert outcome.applied[0].where == "courses/yue/units/intro.yaml:104"
    written(courses, outcome)
    after = unit(courses, "yue")
    token = "{surface: 呀, lexeme: 呀, readings: {jyutping: %s}}"
    [(was, now)] = changed_lines(before, after)
    assert was.endswith(token % "aa3" + "]")
    assert now == was.replace(token % "aa3", token % "aa4")


def test_a_translation_keeps_its_other_alternatives_and_its_notation(
    courses: Path, core_cli: CoreCli
) -> None:
    yue_before, fa_before = unit(courses, "yue"), unit(courses, "fa")
    rows = [
        row(
            "yue", "s.3", {"forms": {}, "translation": "Thanks!"}, {"translation": "Thanks a lot!"}
        ),
        row(
            "fa",
            "s.6",
            {"forms": {}, "translation": "Hello, Maryam!"},
            {"translation": "Hello, Mariam!"},
        ),
    ]
    outcome = apply(rows, courses, core_cli)
    assert len(outcome.applied) == 2
    written(courses, outcome)
    assert changed_lines(yue_before, unit(courses, "yue")) == [
        ("      Thanks!", "      Thanks a lot!")
    ]
    assert changed_lines(fa_before, unit(courses, "fa")) == [
        ("    en: (Hello|Hi), Maryam!", "    en: (Hello|Hi), Mariam!")
    ]


def test_a_translation_that_cannot_be_edited_in_place_is_replaced_and_flagged(
    courses: Path, core_cli: CoreCli
) -> None:
    outcome = apply(
        [
            row(
                "fa",
                "s.6",
                {"forms": {}, "translation": "Hello, Maryam!"},
                {"translation": "Hey there, Maryam!"},
            )
        ],
        courses,
        core_cli,
    )
    [applied] = outcome.applied
    assert any("variants it accepted are gone" in c for c in applied.checks)
    written(courses, outcome)
    assert "    en: Hey there, Maryam!" in unit(courses, "fa").splitlines()


def test_text_follows_its_tokens_and_keeps_zwnj_escaped(courses: Path, core_cli: CoreCli) -> None:
    source = unit(courses, "fa")
    zwnj_line = next(line for line in source.splitlines() if "text:" in line and "\\u200c" in line)
    current = yaml.safe_load("{" + zwnj_line.strip() + "}")["text"]
    sentence = re.search(
        r"(?ms)^- id: (s\.\d+)\n(?:(?!^- id:).)*?" + re.escape(zwnj_line.strip()), source
    )
    assert sentence is not None and ZWNJ in current
    fixed = current.rstrip(".!؟?") + "؟"
    outcome = apply(
        [
            row(
                "fa",
                sentence.group(1),
                {"forms": {FA: {"text": current}}},
                {"forms": {FA: {"text": fixed}}},
            )
        ],
        courses,
        core_cli,
    )
    assert len(outcome.applied) == 1, outcome.skipped
    written(courses, outcome)
    after = unit(courses, "fa")
    assert ZWNJ not in after
    assert yaml.safe_load(after) is not None
    [(_, new)] = changed_lines(source, after)
    assert yaml.safe_load("{" + new.strip() + "}")["text"] == fixed


def test_a_spelling_fix_moves_the_token_and_flags_nothing_it_cannot_see(
    courses: Path, core_cli: CoreCli
) -> None:
    before = unit(courses, "uz")
    shown = {"forms": {UZ_CYRL: {"text": "Раҳмат!"}}}
    outcome = apply(
        [row("uz", "s.2", shown, {"forms": {UZ_CYRL: {"text": "Рахмат!"}}}, orthography=UZ_CYRL)],
        courses,
        core_cli,
    )
    [applied] = outcome.applied
    assert "uz-Cyrl/standard token 0: Раҳмат → Рахмат" in applied.changes
    assert any("reverse" in c for c in applied.checks)
    written(courses, outcome)
    assert changed_lines(before, unit(courses, "uz")) == [
        ("      text: Раҳмат!", "      text: Рахмат!"),
        (
            "      tokens: [{surface: Раҳмат, lexeme: rahmat}]",
            "      tokens: [{surface: Рахмат, lexeme: rahmat}]",
        ),
    ]


def test_a_story_line_is_found_by_its_step(courses: Path, core_cli: CoreCli) -> None:
    story = yaml.safe_load(unit(courses, "yue"))["stories"][0]
    step = next(n for n, s in enumerate(story["steps"]) if "line" in s)
    line = story["steps"][step]["line"]
    text = line["forms"][YUE]["text"]
    fixed = text.rstrip("！!。") + "。"
    outcome = apply(
        [
            row(
                "yue",
                story["id"],
                {"forms": {YUE: {"text": text}}, "translation": line["translations"]["en"]},
                {"forms": {YUE: {"text": fixed}}, "translation": "Morning!"},
                step=step,
            ),
        ],
        courses,
        core_cli,
    )
    assert len(outcome.applied) == 1, outcome.skipped
    written(courses, outcome)
    after = yaml.safe_load(unit(courses, "yue"))["stories"][0]["steps"][step]["line"]
    assert after["forms"][YUE]["text"] == fixed
    assert after["translations"]["en"] == "Morning!"


def test_a_word_s_spelling_and_gloss_change_in_the_lexicon_and_nothing_else(
    courses: Path, core_cli: CoreCli
) -> None:
    """A word (ADR 0057): its lexeme's first spelling and its gloss, edited in place in the
    language's lexicon; the units are left alone."""
    before, units = lexicon(courses, "fa"), unit(courses, "fa")
    word = first_word(before, FA)
    form, gloss = word["spelled"][FA][0], word["gloss"]["en"]
    plural = form + "ها"
    outcome = apply(
        [
            row(
                "fa",
                word["id"],
                {"forms": {FA: {"text": form}}, "translation": gloss},
                {"forms": {FA: {"text": plural}}, "translation": f"{gloss} (plural)"},
            )
        ],
        courses,
        core_cli,
    )
    assert len(outcome.applied) == 1, outcome.skipped
    assert outcome.applied[0].where.startswith("lexicons/fa/lexemes.yaml:")
    assert any("may need the same change" in c for c in outcome.applied[0].checks)
    written(courses, outcome)
    after = lexicon(courses, "fa")
    [now] = [k for k in entries(after) if k["id"] == word["id"]]
    assert now["spelled"][FA][0] == plural
    assert now["gloss"]["en"] == f"{gloss} (plural)"
    assert len(changed_lines(before, after)) == 2
    assert unit(courses, "fa") == units


def test_a_word_named_by_its_old_id_is_found_through_the_course_s_aliases(
    courses: Path, core_cli: CoreCli
) -> None:
    """A correction made before the lexical model names the word's old id: aliases.yaml says
    which lexeme it became. An old id that became no lexeme of its own is not a word."""
    table = yaml.safe_load((courses / "fa" / "aliases.yaml").read_text(encoding="utf-8"))
    aliases = cast(dict[str, dict[str, Any]], table["aliases"])
    old, lexeme = next(
        (k, a["part"])
        for k, a in aliases.items()
        if k.startswith("sense:") and a.get("part") == "lexeme:ketab"
    )
    before = lexicon(courses, "fa")
    [word] = [k for k in entries(before) if k["id"] == lexeme]
    gloss = word["gloss"]["en"]
    outcome = apply(
        [
            row("fa", old, {"forms": {}, "translation": gloss}, {"translation": "a book"}),
            row(
                "fa", "form:nothing-such", {"forms": {}, "translation": gloss}, {"translation": "x"}
            ),
        ],
        courses,
        core_cli,
    )
    assert [a.row.item for a in outcome.applied] == [old]
    assert [s.reason for s in outcome.skipped] == ["form:nothing-such is not in the course source"]
    written(courses, outcome)
    [now] = [k for k in entries(lexicon(courses, "fa")) if k["id"] == lexeme]
    assert now["gloss"]["en"] == "a book"


def test_a_one_file_course_s_word_is_its_own_lexicon_s(tmp_path: Path, core_cli: CoreCli) -> None:
    """A course kept in one file carries its lexicon under `own`: a word's correction edits it
    there."""
    course = tmp_path / "courses" / "clean"
    course.mkdir(parents=True)
    source = (ROOT / "pipeline" / "tests" / "fixtures" / "clean.yaml").read_text(encoding="utf-8")
    (course / "course.yaml").write_text(source, encoding="utf-8")
    data = yaml.safe_load(source)
    word = next(
        k
        for k in cast(list[dict[str, Any]], data["own"]["lexicon"]["lexemes"])
        if "gloss" in k and "en" in k["gloss"]
    )
    gloss = word["gloss"]["en"]
    outcome = apply(
        [
            row(
                "clean",
                word["id"],
                {"forms": {}, "translation": gloss},
                {"translation": f"{gloss}, really"},
            )
        ],
        tmp_path / "courses",
        core_cli,
    )
    assert len(outcome.applied) == 1, outcome.skipped
    written(tmp_path / "courses", outcome)
    after = yaml.safe_load((course / "course.yaml").read_text(encoding="utf-8"))
    [now] = [k for k in after["own"]["lexicon"]["lexemes"] if k["id"] == word["id"]]
    assert now["gloss"]["en"] == f"{gloss}, really"


def test_a_word_s_reading_or_marks_alone_are_left_for_a_person(
    courses: Path, core_cli: CoreCli
) -> None:
    yue_id, form = shown_word("yue", YUE)
    reading = {"token": 0, "surface": form, "scheme": "jyutping", "reading": "x1"}
    fa_id, fa_form = shown_word("fa", FA)
    outcome = apply(
        [
            row(
                "yue",
                yue_id,
                {"forms": {YUE: {"text": form, "readings": [{**reading, "reading": "y2"}]}}},
                {"forms": {YUE: {"readings": [reading]}}},
            ),
            row(
                "fa",
                fa_id,
                {"forms": {FA: {"text": fa_form}}},
                {"forms": {FA: {"text": fa_form[0] + "\u064e" + fa_form[1:]}}},
            ),
            row(
                "fa",
                fa_id,
                {"forms": {FA: {"text": fa_form}}},
                {"forms": {FA: {"text": fa_form + "ها"}}},
            ),
        ],
        courses,
        core_cli,
    )
    assert outcome.applied == []
    reasons = [s.reason for s in outcome.skipped]
    assert "comes from the sentences that pin it" in reasons[0]
    assert "only vowel marks changed" in reasons[1]
    # A spelling its form gives changes with the form, never stored beside it.
    assert "comes from the lexeme's form" in reasons[2]


def test_what_cannot_be_applied_is_listed_with_why_and_where(
    courses: Path, core_cli: CoreCli
) -> None:
    stale = {"forms": {FA: {"text": "سلام مریم؟"}}}
    s6 = {"forms": {FA: {"text": "سلام مریم!"}}}
    rows = [
        row("fa", "s.6", stale, {"forms": {FA: {"text": "سلام مریم."}}}),
        row("fa", "s.6", s6, {"forms": {FA: {"text": "سلام، مریم!"}}}),
        row("fa", "s.6", s6, {"forms": {FA: {"text": "سلام مریم!!"}}}),
        row("fa", "s.6", s6, {"forms": {FA: {"text": "سلام دوست مریم!"}}}),
        row("fa", "s.6", s6, {}, notes=["sounds too formal"]),
        row("fa", "s.9999", s6, {"forms": {FA: {"text": "x"}}}),
        row("fa", "s.6", s6, {"forms": {FA: {"text": "x"}}}, status="rejected"),
    ]
    outcome = apply(rows, courses, core_cli)
    # The comma applies; the next correction of s.6 then meets the changed text.
    assert [a.row.correction.forms[FA].text for a in outcome.applied if a.row.correction.forms] == [
        "سلام، مریم!"
    ]
    reasons = [s.reason for s in outcome.skipped]
    assert reasons[0].startswith("the source changed since")
    assert reasons[1].startswith("the source changed since")
    assert reasons[2].startswith("the source changed since")
    assert reasons[3] == "nothing to change: a note only (sounds too formal)"
    assert reasons[4] == "s.9999 is not in the course source"
    assert reasons[5] == "status rejected"
    assert all(s.where == "courses/fa/units/intro.yaml:71" for s in outcome.skipped[:4])
    text = summary(outcome)
    assert "<bdi>سلام، مریم!</bdi>" in text or "سلام، مریم!" in text
    assert "### Not applied" in text


def test_a_composed_sentence_is_listed_with_its_source_never_applied(
    courses: Path, core_cli: CoreCli
) -> None:
    """A report of a sentence the rules composed (ADR 0171) has no unit text to edit: it is named
    as composed, at the sentence it was made from, with the learner's note and suggestion."""
    shown = {"forms": {FA: {"text": "سلام مریم!"}}}
    suggestion = {"forms": {FA: {"text": "سلام علی!"}}}
    rows = [
        row("fa", "s.6.c1-ali", shown, suggestion, notes=["this swap is ungrammatical"]),
        row("fa", "s.9999.c1-ali", shown, {}, notes=["no source"]),
    ]
    before = unit(courses, "fa")
    outcome = apply(rows, courses, core_cli)
    assert not outcome.applied and not outcome.files
    assert unit(courses, "fa") == before
    first, second = outcome.skipped
    assert first.reason.startswith("a sentence the rules composed from s.6 (ADR 0171)")
    assert first.where == "courses/fa/units/intro.yaml:71"
    assert second.reason == "s.9999.c1-ali is not in the course source"
    text = summary(outcome)
    assert "this swap is ungrammatical" in text and "سلام علی!" in text


def test_the_command_writes_checks_compiles_and_summarizes(courses: Path, tmp_path: Path) -> None:
    export = tmp_path / "corrections.jsonl"
    shown = {"forms": {"uz-Latn/standard": {"text": "Rahmat!"}}, "translation": "Thank you!"}
    fix = {"translation": "Thank you very much!"}
    export.write_text(
        json.dumps(
            row("uz", "s.2", shown, fix, orthography="uz-Latn/standard").model_dump(
                mode="json", exclude_none=True
            )
        )
        + "\n",
        encoding="utf-8",
    )
    out = tmp_path / "summary.md"
    before = unit(courses, "uz")
    dry = CliRunner().invoke(
        app, ["corrections", "apply", str(export), "--courses", str(courses), "--dry-run"]
    )
    assert dry.exit_code == 0, dry.output
    assert "1 would apply, 0 not" in dry.output
    assert unit(courses, "uz") == before
    result = CliRunner().invoke(
        app, ["corrections", "apply", str(export), "--courses", str(courses), "--summary", str(out)]
    )
    assert result.exit_code == 0, result.output
    assert "1 applied, 0 not" in result.output
    assert changed_lines(before, unit(courses, "uz")) == [
        ("      Thank you!", "      Thank you very much!")
    ]
    assert "Thank you very much!" in out.read_text(encoding="utf-8")
