"""`nabu review apply` (ADR 0072): sign-offs into the course source, only where the source still
compiles to what the reviewer saw. The fingerprint text is pinned here and in
packages/core/test/signoff.test.ts: both sides must build the same text."""

from __future__ import annotations

import glob
import json
import re
import shutil
from pathlib import Path
from typing import Any, cast

import pytest
import yaml
from typer.testing import CliRunner

from nabu import yamlio
from nabu.cli import app
from nabu.compiler.build import Compiled
from nabu.corecli import CoreCli
from nabu.review import (
    COMPOSED_REVIEW,
    MIN_LEXICAL_SAMPLE,
    apply,
    composed_text,
    fingerprint,
    load_composed_review,
    provenance_text,
    reject,
    sample_of,
    sentence_text,
    shown_of,
    story_text,
    to_read,
    unit_files,
)
from nabu.review.cli import _reviewer_of  # pyright: ignore[reportPrivateUsage]
from nabu.schema.models import (
    BundleComposed,
    BundleSentence,
    BundleTag1,
    BundleUnit,
    Provenance,
    SignOffs,
)

from .conftest import compiled_course, trimmed_copy

ROOT = Path(__file__).resolve().parents[2]
BUNDLES = ROOT / "apps" / "web" / "public" / "bundles"

#: apc's s.1 as the app shows it (vowel-marked Arabic, Arabizi, English): pinned on both sides.
APC_S1 = (
    "sentence@Ts.1@N"
    "form@Tapc-Arab/standard@Tمَرْحَبا!@N"
    "form@Tapc-Latn/arabizi@Tmar7aba!@N"
    "translation@Ten@THello!"
)

#: apc's s.6, a question to a man: its persons tag is part of what it says (ADR 0147).
APC_S6 = (
    "sentence@Ts.6@N"
    "form@Tapc-Arab/standard@T\u0643\u064a\u0641\u064e\u0643\u061f@N"
    "form@Tapc-Latn/arabizi@Tkifak?@N"
    "translation@Ten@THow are you?@N"
    "tag@Tpersons@Taddressee@Tm"
)


def _bundle_units(course: str) -> list[BundleUnit]:
    """The committed bundle's units, as the app reads them."""
    return [
        BundleUnit.model_validate_json(Path(f).read_text(encoding="utf-8"))
        for f in sorted(glob.glob(str(BUNDLES / course / "units" / "*.json")))
    ]


def test_the_fingerprint_text_is_pinned() -> None:
    [s1] = [s for u in _bundle_units("apc") for s in u.sentences if s.id == "s.1"]
    assert sentence_text(s1) == APC_S1.replace("@T", "\t").replace("@N", "\n")
    # The first unit by file name with a story (the closed-first track's have none: ADR 0162).
    story = next(u.stories for u in _bundle_units("apc") if u.stories)[0]
    text = story_text(story)
    assert text.startswith(f"story\t{story.id}\nline\t0\nform\t")
    assert "\nchoose" not in text


def _sentence(course: str, item: str) -> BundleSentence:
    [found] = [s for u in _bundle_units(course) for s in u.sentences if s.id == item]
    return found


def test_a_sentences_prompt_tags_are_pinned() -> None:
    assert sentence_text(_sentence("apc", "s.6")) == APC_S6.replace("@T", "\t").replace("@N", "\n")


def test_re_tagging_a_sentence_invalidates_its_signoff() -> None:
    # kifak said to a woman is not what was signed off (the issue's example).
    s6 = _sentence("apc", "s.6")
    signed = fingerprint(sentence_text(s6))
    retag = [
        [{"persons": {"addressee": "f"}}],
        [{"persons": {"addressee": "m", "speaker": "f"}}],
        None,
    ]
    for tags in retag:
        changed = s6.model_copy(
            update={"tags": None if tags is None else [BundleTag1.model_validate(t) for t in tags]}
        )
        assert fingerprint(sentence_text(changed)) != signed, tags


def test_tags_are_written_canonically() -> None:
    # As packages/core/test/signoff.test.ts: kinds in a fixed order, each kind's lines sorted.
    s1 = _sentence("apc", "s.1")
    situation = {
        "en": s1.translations["en"].text.model_dump(mode="json", by_alias=True, exclude_none=True)
    }
    raw: list[dict[str, Any]] = [
        {"register": "krama-lugu"},
        {"situation": situation},
        {"persons": {"speaker": "f", "addressee": "pl", "address": "polite"}},
        {"register": "ngoko-alus"},
        {"variety": "jv-ID"},
    ]
    tagged = BundleSentence.model_validate(
        {**s1.model_dump(mode="json", by_alias=True, exclude_none=True), "tags": raw}
    )
    lines = [line for line in sentence_text(tagged).split("\n") if line.startswith("tag\t")]
    assert lines == [
        "tag\tpersons\taddress\tpolite",
        "tag\tpersons\taddressee\tpl",
        "tag\tpersons\tspeaker\tf",
        "tag\tregister\tkrama-lugu",
        "tag\tregister\tngoko-alus",
        "tag\tsituation\ten\tHello!",
        "tag\tvariety\tjv-ID",
    ]
    reverse = BundleSentence.model_validate(
        {**s1.model_dump(mode="json", by_alias=True, exclude_none=True), "tags": raw[::-1]}
    )
    assert sentence_text(reverse) == sentence_text(tagged)


@pytest.fixture(scope="module")
def apc_compiled(core_cli: CoreCli) -> list[BundleUnit]:
    diags, compiled = compiled_course(core_cli, "apc")
    assert compiled is not None, [d.format() for d in diags.items]
    return compiled.units


def test_the_compile_and_the_bundles_fingerprint_alike(
    apc_compiled: list[BundleUnit],
) -> None:
    # The app hashes the bundle; the CLI hashes its own compile: they must agree, item by item.
    assert shown_of(apc_compiled) == shown_of(_bundle_units("apc"))


def test_a_reviewed_provenance_is_one_flow_line() -> None:
    text = provenance_text("llm:claude@ec206a97f12b", "human:ben", "2026-11-06")
    assert text == (
        "{author: 'llm:claude@ec206a97f12b', status: reviewed, "
        "reviewedBy: 'human:ben', reviewedAt: '2026-11-06'}"
    )
    assert yamlio.load(f"p: {text}")["p"]["reviewedAt"] == "2026-11-06"


@pytest.fixture
def course(tmp_path: Path) -> Path:
    out = tmp_path / "courses" / "apc"
    shutil.copytree(ROOT / "courses" / "apc", out, ignore=shutil.ignore_patterns("audio"))
    shutil.copytree(ROOT / "courses" / "images", tmp_path / "courses" / "images")
    # The language's lexicon, where the compiler looks for it (a sign-off never edits it).
    (tmp_path / "lexicons").mkdir()
    (tmp_path / "lexicons" / "apc").symlink_to(ROOT / "lexicons" / "apc")
    return out


def _sentence_block(unit_file: str, sentence: str) -> str:
    """A sentence's lines in a unit file, up to the next item's."""
    return unit_file.split(f"\n- id: {sentence}\n", 1)[1].split("\n- id: ", 1)[0]


#: Every course in courses/: sign-offs are edits to its own files, laid out its own way.
COURSES = sorted(p.parent.name for p in (ROOT / "courses").glob("*/course.yaml"))
#: A line a sign-off may take out of a unit file: a provenance written a key a line.
PROVENANCE_LINE = re.compile(r"\s*(provenance|author|status|reviewedBy|reviewedAt):")


def _signoffs(course: str, entries: list[tuple[str, str, str]]) -> SignOffs:
    """Sign-offs of (kind, item, shown), all on 2026-11-06."""
    return SignOffs.model_validate(
        {
            "course": course,
            "signoffs": [
                {"item": item, "kind": kind, "shown": shown, "at": "2026-11-06T10:00:00Z"}
                for kind, item, shown in entries
            ],
        }
    )


#: libyaml where PyYAML has it: the test reads whole unit files, and pure-Python YAML is slow.
LOADER: Any = getattr(yaml, "CSafeLoader", yaml.SafeLoader)
UNIT_ID = re.compile(r"^id: (\S+)$", re.MULTILINE)


def _spread(files: list[Path]) -> list[Path]:
    """The first, middle and last unit files `apply` edits: `apply` reads every file it is given
    (pure-Python YAML), so the test signs off in a spread of them rather than in all."""
    return sorted({files[0], files[len(files) // 2], files[-1]}, key=files.index)


def _sample(compiled: Compiled, files: list[Path]) -> list[tuple[str, str]]:
    """(kind, id) of a sample `apply` must sign off: the first sentence of each unit file given,
    the first story among them and the course's first composed sentence of each kind."""
    edited = {m.group(1) for f in files if (m := UNIT_ID.search(f.read_text(encoding="utf-8")))}
    units = [u for u in compiled.units if u.id in edited]
    sample = [("sentence", u.sentences[0].id) for u in units if u.sentences]
    sample += [("story", s.id) for s in [s for u in units for s in u.stories or []][:1]]
    composed = {c.swap.kind: c.id for u in reversed(compiled.units) for c in u.composed or []}
    sample += [("composed", composed[k]) for k in sorted(composed)]
    return sample


def _items(doc: object) -> dict[str, dict[str, Any]]:
    """Every mapping with an id in a unit file, by id (the unit, its sentences and stories)."""
    found: dict[str, dict[str, Any]] = {}
    if isinstance(doc, dict):
        mapping = cast(dict[str, Any], doc)
        if isinstance(mapping.get("id"), str):
            found[mapping["id"]] = mapping
        for value in mapping.values():
            found |= _items(value)
    elif isinstance(doc, list):
        for value in cast(list[object], doc):
            found |= _items(value)
    return found


@pytest.mark.parametrize("course", COURSES)
def test_apply_signs_off_a_sample_of_every_course(core_cli: CoreCli, course: str) -> None:
    """`apply` over each course as the repo has it: what was seen is signed off, by an edit that
    adds a provenance and changes nothing else; what changed since, or is not there, is skipped;
    what is already signed off is left as it is."""
    _diags, compiled = compiled_course(core_cli, course)
    assert compiled is not None
    course_dir = ROOT / "courses" / course
    files = _spread(unit_files(compiled.course, course_dir))
    author = compiled.course.provenance.author if compiled.course.provenance else ""
    shown = shown_of(compiled.units)
    sample = _sample(compiled, files)
    assert any(kind == "sentence" for kind, _ in sample), "nothing to sign off"
    stale = next(
        s.id for u in compiled.units for s in u.sentences if ("sentence", s.id) not in sample
    )
    entries = [(kind, item, shown[(kind, item)]) for kind, item in sample]
    entries += [
        ("sentence", stale, fingerprint("not what it says")),
        ("sentence", "s.nope", "0" * 64),
    ]
    out = apply(_signoffs(course, entries), course_dir, files, compiled.units, author, "human:ben")

    assert sorted([*out.signed, *out.already]) == sorted(item for _, item in sample)
    assert {(s.item, s.reason) for s in out.skipped} == {
        (stale, "changed since it was signed off: read it again"),
        ("s.nope", "no sentence with this id in the course"),
    }
    signed = set(out.signed)
    for path, after in out.files.items():
        if path.name == COMPOSED_REVIEW:
            review = load_composed_review(course_dir)
            path_review = yaml.load(after, LOADER)
            composed = {item for kind, item in sample if kind == "composed"}
            assert {e["item"] for e in path_review["signoffs"]} >= composed
            assert review is None or review.course == path_review["course"]
            continue
        before = path.read_text(encoding="utf-8")
        # Only provenance lines go; the rest of the file is as it was, line for line.
        removed = [line for line in before.splitlines() if line not in after.splitlines()]
        assert all(PROVENANCE_LINE.match(line) for line in removed), (path, removed)
        old_doc, new_doc = yaml.load(before, LOADER), yaml.load(after, LOADER)
        old, new = _items(old_doc), _items(new_doc)
        assert old.keys() == new.keys(), path
        for item in signed & new.keys():
            provenance = Provenance.model_validate(new[item].pop("provenance"))
            own = cast(dict[str, Any], old[item].pop("provenance", None) or {})
            assert (provenance.status, provenance.reviewedBy, provenance.reviewedAt) == (
                "reviewed",
                "human:ben",
                "2026-11-06",
            )
            assert provenance.author == own.get("author", author), (path, item)
        # With the signed items' provenance taken out of both, the file says what it said.
        assert new_doc == old_doc, path

    # Once signed off, the same file has nothing more to do.
    def reviewed(x: Any) -> Any:
        if x.id not in signed:  # already signed off, or not in the sample
            return x
        p = x.provenance or Provenance(author=author, status="draft")
        return x.model_copy(update={"provenance": p.model_copy(update={"status": "reviewed"})})

    units = [
        u.model_copy(
            update={
                "sentences": [reviewed(s) for s in u.sentences],
                **({"stories": [reviewed(s) for s in u.stories]} if u.stories else {}),
            }
        )
        for u in compiled.units
    ]
    again = apply(
        _signoffs(course, [e for e in entries if e[0] != "composed"]),
        course_dir,
        files,
        units,
        author,
        "human:ben",
    )
    assert not again.signed and not again.files
    composed = {item for kind, item in sample if kind == "composed"}
    assert set(again.already) == (signed | set(out.already)) - composed


def test_a_signoff_is_written_where_its_item_keeps_its_keys(core_cli: CoreCli) -> None:
    # Dates are the day in UTC: s.1 was signed off at 23:30 in New York, the 7th in UTC.
    _diags, compiled = compiled_course(core_cli, "apc")
    assert compiled is not None
    course_dir = ROOT / "courses" / "apc"
    shown = shown_of(compiled.units)
    story = next(s.id for u in compiled.units for s in u.stories or [])
    signoffs = SignOffs.model_validate(
        {
            "course": "apc",
            "signoffs": [
                {
                    "item": "s.1",
                    "kind": "sentence",
                    "shown": shown[("sentence", "s.1")],
                    "at": "2026-11-06T23:30:00-05:00",
                },
                {
                    "item": story,
                    "kind": "story",
                    "shown": shown[("story", story)],
                    "at": "2026-11-06T10:00:00Z",
                },
                {
                    "item": "s.2",
                    "kind": "sentence",
                    "shown": fingerprint("not what s.2 says"),
                    "at": "2026-11-06T10:00:00Z",
                },
            ],
        }
    )
    files = unit_files(compiled.course, course_dir)
    author = compiled.course.provenance.author if compiled.course.provenance else ""
    out = apply(signoffs, course_dir, files, compiled.units, author, "human:ben")
    intro = course_dir / "units" / "intro.yaml"
    before, after = intro.read_text(encoding="utf-8"), out.files[intro]
    # s.1 had no provenance: it gets one (the course's author) after its id, at its keys' column.
    assert (
        "- id: s.1\n  provenance: {author: 'llm:claude@6914f241714e', status: reviewed, "
        "reviewedBy: 'human:ben', reviewedAt: '2026-11-07'}\n  node: apc.greetings" in after
    )
    # The story's provenance, written a key a line, is now one line in its place.
    assert (
        "  provenance: {author: 'llm:claude@ec206a97f12b', status: reviewed, "
        "reviewedBy: 'human:ben', reviewedAt: '2026-11-06'}\n  characters:" in after
    )
    # s.2 changed since it was signed off: it stays a draft.
    s2 = _sentence_block(after, "s.2")
    assert s2 == _sentence_block(before, "s.2") and "provenance" not in s2


def test_an_item_of_another_track_is_signed_off(core_cli: CoreCli) -> None:
    _diags, compiled = compiled_course(core_cli, "apc")
    assert compiled is not None
    course_dir = ROOT / "courses" / "apc"
    sentence = next(s for u in compiled.units if u.track is not None for s in u.sentences)
    shown = shown_of(compiled.units)[("sentence", sentence.id)]
    out = apply(
        _signoffs("apc", [("sentence", sentence.id, shown)]),
        course_dir,
        unit_files(compiled.course, course_dir),
        compiled.units,
        "llm:x@y",
        "human:ben",
    )
    assert out.signed == [sentence.id], out.skipped


def test_apply_wants_a_person(course: Path, tmp_path: Path) -> None:
    file = tmp_path / "signoffs.json"
    file.write_text(json.dumps({"course": "apc", "signoffs": []}), encoding="utf-8")
    result = CliRunner().invoke(
        app, ["review", "apply", str(course), str(file), "--reviewer", "ben"]
    )
    assert result.exit_code == 2


def test_the_file_can_say_who_signed_off(course: Path, tmp_path: Path) -> None:
    file = tmp_path / "signoffs.json"
    file.write_text(
        json.dumps({"course": "apc", "reviewer": "human:mei", "signoffs": []}), encoding="utf-8"
    )
    # The file's reviewer, when none is given (the admin export's test applies one).
    assert _reviewer_of("human:mei", None) == "human:mei"
    assert _reviewer_of("human:mei", "human:mei") == "human:mei"
    # Two different people for the same sign-offs is a mistake, not a choice.
    clash = CliRunner().invoke(
        app, ["review", "apply", str(course), str(file), "--reviewer", "human:ben"]
    )
    assert clash.exit_code == 2
    nobody = tmp_path / "nobody.json"
    nobody.write_text(json.dumps({"course": "apc", "signoffs": []}), encoding="utf-8")
    assert CliRunner().invoke(app, ["review", "apply", str(course), str(nobody)]).exit_code == 2


@pytest.fixture
def intro_only(core_cli: CoreCli, tmp_path: Path) -> Path:
    """apc with its intro unit alone, compiled clean: the command compiles it, twice a file."""
    return trimmed_copy("apc", tmp_path, ["units/intro.yaml"], audio=False, cli=core_cli)


def test_the_command_applies_each_reviewers_file_and_compiles_the_result(
    core_cli: CoreCli, intro_only: Path, tmp_path: Path
) -> None:
    """`nabu review apply` end to end, on a course of one unit: each reviewer's file of an admin
    export (another course's skipped), the source written, compiled again, and a second run with
    nothing more to do."""
    _diags, compiled = compiled_course(core_cli, "apc")
    assert compiled is not None
    shown = shown_of(compiled.units)
    one = {"item": "s.1", "kind": "sentence", "shown": shown[("sentence", "s.1")]}
    two = {"item": "s.2", "kind": "sentence", "shown": shown[("sentence", "s.2")]}
    export: dict[str, list[dict[str, Any]]] = {
        "files": [
            {
                "course": "apc",
                "reviewer": "human:mei",
                "signoffs": [{**one, "at": "2026-11-06T10:00:00Z"}],
            },
            {
                "course": "apc",
                "reviewer": "human:wing",
                "signoffs": [{**two, "at": "2026-11-05T10:00:00Z"}],
            },
            {"course": "fa", "reviewer": "human:mei", "signoffs": []},
        ]
    }
    file = tmp_path / "export.json"
    file.write_text(json.dumps(export), encoding="utf-8")
    result = CliRunner().invoke(app, ["review", "apply", str(intro_only), str(file)])
    assert result.exit_code == 0, result.output
    assert "apc (human:mei): signed off 1" in result.output
    assert "apc (human:wing): signed off 1" in result.output
    intro = (intro_only / "units" / "intro.yaml").read_text(encoding="utf-8")
    assert "reviewedBy: 'human:mei', reviewedAt: '2026-11-06'" in intro
    assert "reviewedBy: 'human:wing', reviewedAt: '2026-11-05'" in intro
    # Again: the command compiled what it wrote, and finds both signed off.
    result = CliRunner().invoke(app, ["review", "apply", str(intro_only), str(file)])
    assert result.exit_code == 0, result.output
    assert "apc (human:mei): signed off 0, already reviewed 1" in result.output
    assert "apc (human:wing): signed off 0, already reviewed 1" in result.output


def _chg_composed(kind: str) -> BundleComposed:
    """chg's first composed sentence of a swap of `kind` in its committed bundle."""
    return next(c for u in _bundle_units("chg") for c in u.composed or [] if c.swap.kind == kind)


def test_chgs_bundle_marks_both_kinds_of_swap() -> None:
    # ADR 0171: a subject swap is grammatical; chg's `lexicalSwaps` (NOUN) makes lexical ones.
    kinds = {c.swap.kind for u in _bundle_units("chg") for c in u.composed or []}
    assert kinds == {"grammatical", "lexical"}


#: chg's s.01.3 with another noun in its first noun's place, a lexical swap (both sides pin it).
CHG_LEXICAL = (
    "composed@Ts.01.3.c1-tuz@N"
    "from@Ts.01.3@N"
    "swap@Tlexical@Tlexeme:nan@Tlexeme:tuz@N"
    "form@Tchg-Arab/standard@T\u062a\u0648\u0632 \u0648 \u0686\u0627\u06cc."
)


def test_a_composed_sentences_text_is_pinned() -> None:
    # As packages/core/test/signoff.test.ts: its source, its swap and its forms, no translation.
    [pinned] = [
        c for u in _bundle_units("chg") for c in u.composed or [] if c.id == "s.01.3.c1-tuz"
    ]
    assert composed_text(pinned) == CHG_LEXICAL.replace("@T", "\t").replace("@N", "\n")
    c = _chg_composed("lexical")
    lines = composed_text(c).split("\n")
    assert lines[:3] == [
        f"composed\t{c.id}",
        f"from\t{c.from_}",
        f"swap\tlexical\t{c.swap.replaced}\t{c.swap.lexeme}",
    ]
    assert [line.split("\t")[1] for line in lines[3:]] == sorted(c.forms)
    assert shown_of(_bundle_units("chg"))[("composed", c.id)] == fingerprint(composed_text(c))


def test_apply_records_a_composed_sentence_in_the_courses_sample(tmp_path: Path) -> None:
    """A composed sentence has no source to edit: its sign-off is an entry of the course's
    composed-review.yaml, which a release reads (ADR 0171, Rulings of 2026-12-15)."""
    units = _bundle_units("chg")
    lexical, grammatical = _chg_composed("lexical"), _chg_composed("grammatical")

    def signoffs(*entries: tuple[str, str]) -> SignOffs:
        return SignOffs.model_validate(
            {
                "course": "chg",
                "signoffs": [
                    {"item": item, "kind": "composed", "shown": shown, "at": "2026-12-15T10:00:00Z"}
                    for item, shown in entries
                ],
            }
        )

    shown = fingerprint(composed_text(lexical))
    out = apply(
        signoffs((lexical.id, shown), (grammatical.id, fingerprint("not what it says"))),
        tmp_path,
        [],
        units,
        "llm:x@y",
        "human:ben",
    )
    assert out.signed == [lexical.id]
    assert [s.item for s in out.skipped] == [grammatical.id]
    [(path, text)] = out.files.items()
    assert path == tmp_path / COMPOSED_REVIEW
    path.write_text(text, encoding="utf-8")
    review = load_composed_review(tmp_path)
    assert review is not None
    assert [(e.item, e.shown, e.reviewedBy, e.reviewedAt) for e in review.signoffs] == [
        (lexical.id, shown, "human:ben", "2026-12-15")
    ]
    # It counts toward the sample a release asks for: one lexical swap, still composed as it was
    # read, of the twenty needed (ADR 0184).
    sample = sample_of(review, units)
    assert sample.lexical == [lexical.id] and not sample.holds
    assert sample.wanting == MIN_LEXICAL_SAMPLE - 1
    # Again: nothing more to do.
    again = apply(signoffs((lexical.id, shown)), tmp_path, [], units, "llm:x@y", "human:ben")
    assert again.already == [lexical.id] and not again.files


def test_a_rejection_is_kept_and_blocks_until_the_sentence_composes_otherwise(
    tmp_path: Path,
) -> None:
    """ADR 0184 (the owner, 2026-12-20, #135): a composed sentence found ungrammatical is kept as a
    rejection, replacing its sign-off; while the build composes it as it was read, no lexical swap
    ships; signed off again, the latest reading stands. A top-up offers only what is not yet
    read."""
    units = _bundle_units("chg")
    lexical = sorted(
        (c for u in units for c in u.composed or [] if c.swap.kind == "lexical"),
        key=lambda c: c.id,
    )
    assert len(lexical) > MIN_LEXICAL_SAMPLE + 2
    first = lexical[: MIN_LEXICAL_SAMPLE + 1]
    signoffs = SignOffs.model_validate(
        {
            "course": "chg",
            "signoffs": [
                {
                    "item": c.id,
                    "kind": "composed",
                    "shown": fingerprint(composed_text(c)),
                    "at": "2026-12-20T10:00:00Z",
                }
                for c in first
            ],
        }
    )
    out = apply(signoffs, tmp_path, [], units, "llm:x@y", "human:ben")
    (tmp_path / COMPOSED_REVIEW).write_text(out.files[tmp_path / COMPOSED_REVIEW], "utf-8")
    review = load_composed_review(tmp_path)
    assert review is not None and sample_of(review, units).holds
    # Nothing to top up.
    assert to_read(review, units, sample_of(review, units).wanting) == []

    text, skipped = reject(
        tmp_path, "chg", units, [first[0].id, "s.none.c1-x"], "human:ben", "no object", "2026-12-20"
    )
    assert [s.item for s in skipped] == ["s.none.c1-x"] and text is not None
    (tmp_path / COMPOSED_REVIEW).write_text(text, "utf-8")
    review = load_composed_review(tmp_path)
    assert review is not None
    assert [r.item for r in review.rejections or []] == [first[0].id]
    assert first[0].id not in {e.item for e in review.signoffs}
    sample = sample_of(review, units)
    assert sample.rejected == [first[0].id] and not sample.holds
    assert len(sample.lexical) == MIN_LEXICAL_SAMPLE
    # The rules change it (a build composing it otherwise): lifted.
    changed = [
        u.model_copy(
            update={
                "composed": [
                    c.model_copy(update={"from_": "s.elsewhere"}) if c.id == first[0].id else c
                    for c in u.composed or []
                ]
            }
        )
        for u in units
    ]
    assert sample_of(review, changed).holds
    # A top-up never offers a rejected or signed-off one.
    fresh = to_read(review, units, 5)
    assert len(fresh) == 5 and not {c.id for c in fresh} & {c.id for c in first}
    # Signed off again as it is now: the rejection goes.
    again = apply(
        SignOffs.model_validate(
            {"course": "chg", "signoffs": [signoffs.signoffs[0].model_dump(mode="json")]}
        ),
        tmp_path,
        [],
        units,
        "llm:x@y",
        "human:ben",
    )
    (tmp_path / COMPOSED_REVIEW).write_text(again.files[tmp_path / COMPOSED_REVIEW], "utf-8")
    review = load_composed_review(tmp_path)
    assert review is not None and not review.rejections and sample_of(review, units).holds
