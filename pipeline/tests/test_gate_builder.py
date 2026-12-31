"""The gate pool's builder (issue #33, nabu.gate_builder): spec lines of lexemes made into gate
sentences through core, placed where their track has taught everything they need, refused where
the compiler would refuse them, and taken out again by author."""

from __future__ import annotations

from pathlib import Path
from typing import Any, cast

import pytest
from typer.testing import CliRunner

from nabu import yamlio
from nabu.cli import app
from nabu.compiler import load_profiles
from nabu.gate_builder import (
    SpecError,
    Word,
    assemble,
    by_author,
    parse_lexemes,
    parse_spec,
    unpunctuated,
    unwrite,
)

from .conftest import CoreCli, trimmed_copy

PROFILES = load_profiles()
ZWNJ, ZWSP = "\u200c", "\u200b"
PANGKON, LINGSA, LUNGSI = "꧀", "꧈", "꧉"


def test_a_spec_names_lexemes_marks_and_tags() -> None:
    [first, second] = parse_spec(
        "# a comment\n"
        "author: llm:test@gates-v1\n"
        "track: closed-first\n"
        "man+nom nan+nom ye+pres+p1s | I eat bread.   # trailing comment\n"
        "unit: u05\n"
        "ja@Case=Dat,Number=Sing, kim? | To me, who? | addressee=sg register=krama-alus\n"
        "+ kim?\n"
    )
    assert first.track == "closed-first" and first.unit is None
    assert first.author == "llm:test@gates-v1"
    assert [len(w.lexemes) for w in first.words] == [2, 2, 3]
    assert first.words[0].lexemes[0] == {"lexeme": "lexeme:man", "base": True}
    # No closing mark: the English's (a full stop).
    assert first.words[-1].closing == "."
    assert second.unit == "u05"
    assert second.words[0].lexemes == [
        {"lexeme": "lexeme:ja", "base": True, "feats": {"Case": "Dat", "Number": "Sing"}}
    ]
    assert [w.closing for w in second.words] == [",", "?"]
    assert second.tags == [{"persons": {"addressee": "sg"}}, {"register": "krama-alus"}]
    assert [[w.lexemes[0]["lexeme"] for w in ws] for ws in second.others] == [["lexeme:kim"]]
    # A situation is quoted, for its spaces; the build says in which language it is.
    [said] = parse_spec(
        'a | x | speaker=f situation="of someone you don\'t know = well" register=r\n'
    )
    assert said.tags == [
        {"persons": {"speaker": "f"}},
        {"situation": "of someone you don't know = well"},
        {"register": "r"},
    ]
    # English that holds " | " itself keeps it when the last part is not tags.
    [line] = parse_spec("a | x | y\n")
    assert line.english == "x | y" and line.tags == []


@pytest.mark.parametrize(
    "text",
    [
        "a b\n",
        "a | \n",
        "+ a\n",
        "a@Case | x\n",
        "a | x | speaker=f colour=red\n",
        "a++b | x\n",
        "a | x | situation=unquoted\n",
        'a | x | situation="never closed\n',
        'a | x | situation=" "\n',
    ],
)
def test_a_spec_line_it_cannot_read_is_an_error(text: str) -> None:
    with pytest.raises(SpecError, match="line 1"):
        parse_spec(text)


def test_lexeme_ids_keep_their_dots() -> None:
    assert [x["lexeme"] for x in parse_lexemes("qoy.put+pres+p3.dur")] == [
        "lexeme:qoy.put",
        "lexeme:pres",
        "lexeme:p3.dur",
    ]


def _words(*closings: str) -> list[Word]:
    return [Word([{"lexeme": "lexeme:x"}], closing=c) for c in closings]


def test_an_orthography_writes_a_spec_s_marks_by_its_profile(core_cli: CoreCli) -> None:
    chg = PROFILES["chg-Arab/standard"]
    assert assemble(core_cli, chg, _words("", "?"), ["سیز", "کیم"]).text == "سیز کیم؟"
    assert assemble(core_cli, chg, _words(",", "."), ["بار", "یوق"]).text == "بار، یوق."
    # A mark the profile does not name is written as itself; no case, no capital.
    assert assemble(core_cli, chg, _words("!"), ["کل"]).text == "کل!"


def test_a_script_written_without_spaces_joins_its_words(core_cli: CoreCli) -> None:
    # `writing.space: ""` (lzh): nothing between words or after a written mark; full-width marks.
    lzh = PROFILES["lzh-Hant/standard"]
    assert (
        assemble(core_cli, lzh, _words("", ",", "", "?"), ["子", "曰", "吾", "知"]).text
        == "子曰，吾知？"
    )


def test_latin_capitalises_the_first_word_in_its_locale(core_cli: CoreCli) -> None:
    latn = PROFILES["jv-Latn/pujl"]
    written = assemble(core_cli, latn, _words(",", "", "?"), ["ora", "aku", "solo"])
    assert written.text == "Ora, aku solo?"
    assert written.capitalised == [True, False, False]
    # And the word after a full stop.
    assert assemble(core_cli, latn, _words(".", "."), ["iya", "aku"]).text == "Iya. Aku."


def test_a_sentence_opens_with_the_mark_its_orthography_opens_it_with(core_cli: CoreCli) -> None:
    # `writing.opens` (es): by the mark that closes it.
    es = PROFILES["es-Latn/standard"]
    assert assemble(core_cli, es, _words("", "?"), ["qué", "quieres"]).text == "¿Qué quieres?"
    assert assemble(core_cli, es, _words("", "!"), ["qué", "calor"]).text == "¡Qué calor!"
    assert assemble(core_cli, es, _words("", "."), ["tengo", "hambre"]).text == "Tengo hambre."
    # Each sentence by its own closing mark.
    two = assemble(core_cli, es, _words("", ".", "", "?"), ["yo", "bien", "y", "tú"])
    assert two.text == "Yo bien. ¿Y tú?"
    # A spec that writes the mark keeps it where it stands, once.
    words = _words(",", "", "?")
    words[1].opening = "¿"
    assert assemble(core_cli, es, words, ["mami", "qué", "quieres"]).text == "Mami, ¿qué quieres?"
    # An orthography that states none writes none.
    assert assemble(core_cli, PROFILES["sk-Latn/standard"], _words("?"), ["kto"]).text == "Kto?"


def test_an_orthography_in_lower_case_is_not_capitalised(core_cli: CoreCli) -> None:
    # `writing.capitalise: false` (tok-Latn): sentences in lower case, as the course writes them.
    latn = PROFILES["tok-Latn/standard"]
    written = assemble(core_cli, latn, _words("", "", "."), ["mi", "moku", "pona"])
    assert written.text == "mi moku pona."
    assert written.capitalised == [False, False, False]


def test_sitelen_pona_runs_its_words_together_and_writes_no_marks(core_cli: CoreCli) -> None:
    # `writing.space: ""` and . , ! ? written as nothing (Common Sitelen Pona).
    sp = PROFILES["tok-Qaap/sitelen-pona"]
    mi, moku, o = "\U000f1934", "\U000f1939", "\U000f1944"
    assert assemble(core_cli, sp, _words(",", "", "!"), [mi, o, moku]).text == mi + o + moku


def test_aksara_drops_a_comma_after_a_pangkon_and_keeps_a_third_tier(core_cli: CoreCli) -> None:
    java = PROFILES["jv-Java/simplified"]
    # A comma after a vowel: pada lingsa, then a space; a question at the end: pada lungsi.
    assert (
        assemble(core_cli, java, _words(",", "", "?"), ["ꦲꦺꦴꦫ", "ꦲꦏꦸ", "ꦱꦺꦴꦭꦺꦴ"]).text
        == f"ꦲꦺꦴꦫ{LINGSA} ꦲꦏꦸ{ZWSP}ꦱꦺꦴꦭꦺꦴ{LUNGSI}"
    )
    # After a pangkon a comma is left out and a ZWNJ ends the word; a question is pada lingsa.
    mboten = f"ꦲꦩ{PANGKON}ꦧꦺꦴꦠꦼꦤ{PANGKON}"
    written = assemble(core_cli, java, _words(",", "?"), [mboten, f"ꦮꦸꦭꦤ{PANGKON}"])
    assert written.text == f"{mboten}{ZWNJ}{ZWSP}ꦮꦸꦭꦤ{PANGKON}{LINGSA}"
    assert written.tails == [ZWNJ, ""]
    # A dead consonant before a word whose first letter carries a pasangan of its own: a ZWNJ
    # keeps the third tier from the stack (benik mbak), but for panjingan la or wa, which KAJ
    # (2021) p. 126 lets stack (benik klambi, as mènèk klapa).
    benik, mbak, klambi = f"ꦧꦼꦤꦶꦏ{PANGKON}", f"ꦩ{PANGKON}ꦧꦏ{PANGKON}", f"ꦏ{PANGKON}ꦭꦩ{PANGKON}ꦧꦶ"
    assert (
        assemble(core_cli, java, _words("", "."), [benik, mbak]).text
        == f"{benik}{ZWNJ}{ZWSP}{mbak}{LINGSA}"
    )
    assert (
        assemble(core_cli, java, _words("", "."), [benik, klambi]).text
        == f"{benik}{ZWSP}{klambi}{LUNGSI}"
    )
    assert unpunctuated(f"ꦲꦏꦸ{LUNGSI}") == "ꦲꦏꦸ"
    # Spanish opening marks go too, as the course's reverse sets write none; a quote stays.
    assert unpunctuated("¡No te caigas!") == "No te caigas"
    assert unpunctuated("¿Qué tú quieres?") == "Qué tú quieres"
    assert unpunctuated("«Sí»") == "«Sí"


def test_a_maqaf_binds_two_words_outside_both_tokens(core_cli: CoreCli) -> None:
    # hbo's `writing.joins` maqaf is `bound`: no space after it, and no token's surface holds it;
    # a full stop is sof pasuq.
    hbo = PROFILES["hbo-Hebr/tiberian"]
    et, qol = "\u05d0\u05b6\u05ea", "\u05e7\u05d5\u05b9\u05dc"
    written = assemble(core_cli, hbo, _words("", "."), [et, qol])
    assert written.text == f"{et}\u05be{qol}\u05c3"
    assert written.surfaces == [et, qol]
    assert written.tails == ["", ""]


def test_a_course_writing_its_points_builds_pointed_words_and_a_plain_reverse(
    core_cli: CoreCli, tmp_path: Path
) -> None:
    """hbo writes its vowel points in its text (no vocalization file): a built word is spelled with
    them, its reverse set without them."""
    from nabu import gate_builder as gb
    from nabu.gates_cli import _compile  # pyright: ignore[reportPrivateUsage]

    course = trimmed_copy("hbo", tmp_path, HBO_UNITS, audio=False, cli=core_cli)
    from nabu.atoms import report, scheme_relations

    _, c = _compile(course, core_cli, PROFILES)
    assert c.tokens is not None and c.lang is not None
    atoms = c.atoms or report("hbo", c.tokens, c.units, c.lexicon, core_cli, *scheme_relations())
    src = gb.read_course(course, c, PROFILES)
    words = gb.Words(core_cli, c.lang, PROFILES, src)
    spec = gb.parse_spec(
        "author: llm:test@gate-builder\nunit: u03-where-are-you\n"
        "adam+sg+ha shama+qatal+perf-3ms . | The man heard.\n"
    )
    res = gb.build(spec, src, words, gb.placing(c, atoms), c.lang, None)
    assert not res.refused, res.refused
    form = res.built[0].sentence["forms"]["hbo-Hebr/tiberian"]
    # Issue #370: every word pins a reading, a new one drafted from its points (pointing.py).
    assert [t["readings"]["tiberian"] for t in form["tokens"]] == ["hāʾāḏām", "šāmaʿ"]
    assert (
        form["text"]
        == "\u05d4\u05b8\u05d0\u05b8\u05d3\u05b8\u05dd \u05e9\u05b8\u05c1\u05de\u05b7\u05e2\u05c3"
    )
    assert form["reverse"] == "\u05d4\u05d0\u05d3\u05dd \u05e9\u05de\u05e2"
    # A word the course writes only in a context (pause) is not copied: core spells the word
    # out of it (issue #241: a pausal שְּׁמֶךָ was copied for שִׁמְךָ).
    import copy

    written = "\u05d4\u05b8\u05d0\u05b8\u05d3\u05b8\u05dd"  # the course writes it
    for key, ts in src.known.items():
        if any(t.get("surface") == written for t in ts):
            pausal = copy.deepcopy(next(t for t in ts if t.get("surface") == written))
            pausal["surface"], pausal["context"] = (
                "\u05d4\u05b8\u05d0\u05b8\u05d3\u05b6\u05dd",
                "pause",
            )
            # Nor one in a context written as core spells it (its reading is the context's).
            same = copy.deepcopy(pausal) | {"surface": written, "readings": {"tiberian": "x"}}
            ts[:0] = [pausal, same]
            src.following[key][:0] = [None, None]
    again = gb.build(spec, src, words, gb.placing(c, atoms), c.lang, None)
    out = again.built[0].sentence["forms"]["hbo-Hebr/tiberian"]
    assert out["text"] == form["text"]
    # A context reaches core (#616): pause makes תֹּאמֵר of תֹּאמַר.
    said: dict[str | None, str] = {}
    for context in (None, "pause"):
        ids = ("amar", "impf-2", "yiqtol", "ms.verb")
        lexemes: list[dict[str, Any]] = [
            {"lexeme": f"lexeme:{x}"} | ({"base": True} if x == "amar" else {}) for x in ids
        ]
        token, problems = words.word(gb.Word(lexemes=lexemes, context=context))
        assert token is not None and not problems
        said[context] = str(token.by_orth["hbo-Hebr/tiberian"]["surface"])
    assert said["pause"] == said[None].replace("\u05b7", "\u05b5") != said[None]
    # The next word's letters reach core too (#242): מֶה before הָ, else מַה; and a word the spec
    # says is bound takes the profile's binding join, a maqaf.
    mah = gb.Word(lexemes=[{"lexeme": "lexeme:mah", "base": True}])
    assert words.reads_letters(mah)
    asked = [
        words.word(mah, "lexeme:hayah", letters)[0]
        for letters in ("\u05d4\u05b8\u05d9\u05b8\u05d4", "\u05d6\u05b9\u05bc\u05d0\u05ea")
    ]
    assert [t and t.spelled["hbo-Hebr/tiberian"] for t in asked] == [
        "\u05de\u05b6\u05d4",
        "\u05de\u05b7\u05d4",
    ]
    bound = gb.assemble(
        core_cli,
        PROFILES["hbo-Hebr/tiberian"],
        [gb.Word(lexemes=[], context="bound"), gb.Word(lexemes=[])],
        ["\u05e9\u05b0\u05c1\u05de\u05b8\u05e8", "\u05d0\u05b6\u05ea"],
    )
    assert bound.binds == ["\u05be", ""]
    assert all(t.get("readings", {}).get("tiberian") != "x" for t in out["tokens"])


def test_hbo_doubles_the_letter_after_mah_but_leaves_other_edges_to_the_course(
    core_cli: CoreCli, tmp_path: Path
) -> None:
    """Issue #436: after mah- the next word's first letter is doubled (JM 18i), a variation of the
    vocalized layer the text is written in, unless it is a yod with shewa or a guttural."""
    from nabu import gate_builder as gb
    from nabu.gates_cli import _compile  # pyright: ignore[reportPrivateUsage]

    course = trimmed_copy("hbo", tmp_path, HBO_UNITS, audio=False, cli=core_cli)
    _, c = _compile(course, core_cli, PROFILES)
    assert c.lang is not None
    src = gb.read_course(course, c, PROFILES)
    words = gb.Words(core_cli, c.lang, PROFILES, src)
    orth = "hbo-Hebr/tiberian"

    def written(chain: str) -> str:
        spec = gb.parse_spec(
            f"author: llm:test@gate-builder\nunit: u03-where-are-you\n{chain} . | Test.\n"
        )
        row = spec[0].words
        tokens = [t for w in row if (t := words.word(w)[0]) is not None]
        assert len(tokens) == len(row)
        words.sandhi(row, tokens)
        return assemble(
            core_cli, PROFILES[orth], row, [str(t.by_orth[orth]["surface"]) for t in tokens]
        ).text

    mah = "\u05de\u05b7\u05d4\u05be"
    # shem+sfx-3ms: a shin; yom: a yod with a full vowel; ishah: a guttural; then no mah before it.
    assert (
        written("mah shem+sg+sfx-3ms") == mah + "\u05e9\u05b0\u05bc\u05c1\u05de\u05d5\u05b9\u05c3"
    )
    assert written("mah yom+sg") == mah + "\u05d9\u05bc\u05d5\u05b9\u05dd\u05c3"
    assert written("mah ishah+sg") == mah + "\u05d0\u05b4\u05e9\u05b8\u05bc\u05c1\u05d4\u05c3"
    assert (
        written("ishah+sg yom+sg")
        == "\u05d0\u05b4\u05e9\u05b8\u05bc\u05c1\u05d4 \u05d9\u05d5\u05b9\u05dd\u05c3"
    )
    # A word the course writes with a qamets under its vav (laylah wayom) keeps it after
    # another word: its own stress chooses it, no word beside it (#461).
    assert (
        written("or+sg yom+sg+we")
        == "\u05d0\u05d5\u05b9\u05e8 \u05d5\u05b8\u05d9\u05d5\u05b9\u05dd\u05c3"
    )


def test_hbo_reverse_is_the_text_s_letters_and_a_bound_reading_follows_the_maqaf(
    core_cli: CoreCli, tmp_path: Path
) -> None:
    """Issue #370: כִּי, which the course writes bound (kî-, before a maqaf), is read unbound where
    no maqaf follows it; אֶת, which the profile binds, keeps its bound reading. A reverse set is
    the text's letters: a word the course writes defectively (אֲדֹנִי) is never spelled plene."""
    from nabu import gate_builder as gb
    from nabu.atoms import report, scheme_relations
    from nabu.gates_cli import _compile  # pyright: ignore[reportPrivateUsage]

    course = trimmed_copy("hbo", tmp_path, HBO_UNITS, audio=False, cli=core_cli)
    _, c = _compile(course, core_cli, PROFILES)
    assert c.tokens is not None and c.lang is not None
    atoms = c.atoms or report("hbo", c.tokens, c.units, c.lexicon, core_cli, *scheme_relations())
    src = gb.read_course(course, c, PROFILES)
    words = gb.Words(core_cli, c.lang, PROFILES, src)
    spec = gb.parse_spec(
        "author: llm:test@gate-builder\nunit: u03-where-are-you\n"
        "ki adam+sg+ha shama+qatal+perf-3ms et or+sg+ha . | For the man heard the light.\n"
    )
    res = gb.build(spec, src, words, gb.placing(c, atoms), c.lang, None)
    assert not res.refused, res.refused
    form = res.built[0].sentence["forms"]["hbo-Hebr/tiberian"]
    readings = [t["readings"]["tiberian"] for t in form["tokens"]]
    assert readings[0] == "kî" and readings[3] == "ʾeṯ-"
    assert form["text"].startswith("\u05db\u05b4\u05bc\u05d9 ")
    hbo = PROFILES["hbo-Hebr/tiberian"]
    adoni = "\u05d0\u05b2\u05d3\u05b9\u05e0\u05b4\u05d9"
    token = gb.Token(
        {"hbo-Hebr/tiberian": {"surface": adoni}}, [], [], {}, plain={"hbo-Hebr/tiberian": "x"}
    )
    line = gb.reversed_line(core_cli, hbo, "hbo-Hebr/tiberian", _words("."), [token])
    assert line == "\u05d0\u05d3\u05e0\u05d9\u05c3"


HBO_UNITS = [
    "units/u01-let-there-be-light.yaml",
    "units/u02-in-the-beginning.yaml",
    "units/u03-where-are-you.yaml",
]


def test_aksara_writes_a_colon_and_quotation_marks_as_pada_pangkat(core_cli: CoreCli) -> None:
    # KAJ (2021) p. 31: a colon before a list, and the marks around a direct quotation.
    java = PROFILES["jv-Java/simplified"]
    pangkat = "꧇"
    colon = assemble(core_cli, java, _words(":", "."), ["ꦱꦼꦩ꧀ꦧꦏꦺꦴ", "ꦱꦶꦢ"])
    assert colon.text == f"ꦱꦼꦩ꧀ꦧꦏꦺꦴ{pangkat} ꦱꦶꦢ{LUNGSI}"
    for opening, closing in (('"', '"'), ("“", "”")):
        word = Word([{"lexeme": "lexeme:x"}], opening=opening, closing=closing)
        assert assemble(core_cli, java, [word], ["ꦱꦶꦢ"]).text == f"{pangkat}ꦱꦶꦢ{pangkat}"


SPEC = """\
author: llm:test@gate-builder
# kept: nothing a lesson says, every word taught in u01
bu su+nom issiq+dur . | This water is (hot|warm).
# refused by the compiler: a lesson of u01 says it (gate.seen)
chay+nom issiq+dur . | The tea is hot.
# refused before writing: no lesson of the track uses kitab
bu kitab+nom issiq+dur . | This book is hot.
"""


def _sentences(path: Path) -> list[dict[str, Any]]:
    doc = cast(dict[str, Any], yamlio.load(path.read_text(encoding="utf-8")))
    return cast(list[dict[str, Any]], doc["sentences"])


def test_build_writes_refuses_and_unwrites(core_cli: CoreCli, tmp_path: Path) -> None:
    course = trimmed_copy(
        "chg", tmp_path, ["units/u01-a-small-country.yaml"], audio=False, cli=core_cli
    )
    unit = course / "units" / "u01-a-small-country.yaml"
    runner = CliRunner()
    # Its own gate sentences out first: what stays is the lessons.
    authors = {str(s["provenance"]["author"]) for s in _sentences(unit) if s.get("gate")}
    for author in authors:
        out = runner.invoke(app, ["gates", "unwrite", str(course), "--author", author])
        assert out.exit_code == 0, out.output
    lessons = unit.read_text(encoding="utf-8")
    assert not any(s.get("gate") for s in _sentences(unit))
    spec = tmp_path / "spec.txt"
    spec.write_text(SPEC, encoding="utf-8")
    # Printed, nothing written.
    out = runner.invoke(app, ["gates", "build", str(course), str(spec)])
    assert out.exit_code == 1, out.output
    assert "kitab" in out.output and unit.read_text(encoding="utf-8") == lessons
    out = runner.invoke(app, ["gates", "build", str(course), str(spec), "--write"])
    assert out.exit_code == 1, out.output
    assert "taken out" in out.output and "gate.seen" in out.output
    [gate] = [s for s in _sentences(unit) if s.get("gate")]
    nodes = cast(dict[str, Any], yamlio.load(lessons))["nodes"]
    assert gate["node"] == [n["id"] for n in nodes if n.get("kind") == "lesson"][-1]
    assert gate["provenance"] == {"author": "llm:test@gate-builder", "status": "draft"}
    form = gate["forms"]["chg-Arab/standard"]
    assert form["text"] == f"بو سو ایسیق{ZWNJ}دور."
    assert form["reverse"].split("\n")[0] == f"بو سو ایسیق{ZWNJ}دور"
    assert [t.get("readings", {}).get("schluessel") for t in form["tokens"]] == [
        "bu",
        "su",
        "issiq·dur",
    ]
    # The course compiles with it.
    out = runner.invoke(app, ["gates", "unwrite", str(course), "--author", "llm:test@gate-builder"])
    assert out.exit_code == 0, out.output
    assert unit.read_text(encoding="utf-8") == lessons


def test_build_takes_out_what_it_wrote_when_the_course_stops_compiling(
    core_cli: CoreCli, tmp_path: Path, monkeypatch: pytest.MonkeyPatch
) -> None:
    """Issue #200: a written sentence can stop the course compiling at all (no diagnostics to
    blame one by); the run then takes out everything it wrote before it exits."""
    import typer

    from nabu import gates_cli

    course = trimmed_copy(
        "chg", tmp_path, ["units/u01-a-small-country.yaml"], audio=False, cli=core_cli
    )
    unit = course / "units" / "u01-a-small-country.yaml"
    runner = CliRunner()
    before = unit.read_text(encoding="utf-8")
    real = vars(gates_cli)["_compile"]

    def broken(*args: Any, mending: bool = False, **kw: Any) -> Any:
        if mending:
            raise typer.Exit(code=1)
        return real(*args, mending=mending, **kw)

    monkeypatch.setattr(gates_cli, "_compile", broken)
    spec = tmp_path / "spec.txt"
    spec.write_text(SPEC, encoding="utf-8")
    out = runner.invoke(app, ["gates", "build", str(course), str(spec), "--write"])
    assert out.exit_code == 1, out.output
    assert "stopped compiling" in out.output
    assert unit.read_text(encoding="utf-8") == before


FA_UNITS = [
    "units/intro.yaml",
    "units/u02-family.yaml",
    "units/u03-numbers.yaml",
    "units/u04-food.yaml",
    "units/u05-home.yaml",
    "units/u06-day.yaml",
]


def test_a_prefix_stands_before_its_base_and_a_transcription_is_pinned(
    core_cli: CoreCli, tmp_path: Path
) -> None:
    """fa's mi- merges before its base (`on.at: before`), whatever its place in the spec, and the
    transcription (a scheme no one types, spelled by its `latin` orthography) is pinned as
    `nabu readings` pins it, keyed by the scheme. A word built with the ezafe, which no lesson
    gives that word, pins its vowel marks as core spells them (the vocalization file marks the
    word as lessons write it)."""
    course = trimmed_copy("fa", tmp_path, FA_UNITS, audio=False, cli=core_cli)
    runner = CliRunner()
    for unit in FA_UNITS:
        authors = {
            str(s["provenance"]["author"]) for s in _sentences(course / unit) if s.get("gate")
        }
        for author in authors:
            out = runner.invoke(app, ["gates", "unwrite", str(course), "--author", author])
            assert out.exit_code == 0, out.output
    spec = tmp_path / "spec.txt"
    spec.write_text(
        "track: main\nauthor: llm:test@gate-builder\nma ab khordan+mi+pres+1pl | We drink water.\n"
        "ali+ezafe kuchak inja budan+pres+3sg.zero | Little Ali is here.\n",
        encoding="utf-8",
    )
    out = runner.invoke(app, ["gates", "build", str(course), str(spec), "--write"])
    assert out.exit_code == 0, out.output
    gates = {
        s["translations"]["en"]: s
        for u in FA_UNITS
        for s in _sentences(course / u)
        if s.get("gate")
    }
    assert set(gates) == {"We drink water.", "Little Ali is here."}
    ali = gates["Little Ali is here."]["forms"]["fa-Arab/standard"]["tokens"][0]
    assert ali["surface"] == "علی" and ali["vocalized"] == "عَلیِ"
    form = gates["We drink water."]["forms"]["fa-Arab/standard"]
    assert form["text"] == f"ما آب می{ZWNJ}خوریم."
    verb = form["tokens"][-1]
    assert [x["lexeme"] for x in verb["lexemes"]][:2] == ["mi", "khordan"]
    assert all("persian-transcription" in t.get("readings", {}) for t in form["tokens"])


BAR_UNITS = [
    "units/u01-griass-di.yaml",
    "units/u02-wo-bisch-her.yaml",
    "units/u03-mei-familie.yaml",
    "units/u04-marende.yaml",
    "units/u05-dahoam.yaml",
    "units/u06-der-tog.yaml",
    "units/u07-in-der-stodt.yaml",
    "units/u08-geschter.yaml",
]


def test_a_circumfix_and_a_homograph_of_a_lemma_compile(core_cli: CoreCli, tmp_path: Path) -> None:
    """Issue #190, on bar. A participle no lesson writes (glernt: g- … -t, `ptcp` `on.at: after`)
    lists its base first and is not parted: its letters do not stand together, and a piece before
    the base would put ptcp on the wrong side for core's token check. A word parted whose spelling
    is its lexeme's derived lemma (woschn, wosch+n: we wash) is no `lexeme.inflected-form`."""
    course = trimmed_copy("bar", tmp_path, BAR_UNITS, audio=False, cli=core_cli)
    # The course's own gate pool may already say these sentences (gate.seen): build on a copy
    # without it, so the test is of the builder, not of what bar ships.
    unwrite([course / u for u in BAR_UNITS], lambda _s: False)
    spec = tmp_path / "spec.txt"
    spec.write_text(
        "author: llm:test@gate-builder\n"
        "er+nom hobm+pres+3sg lernen+ptcp . | He learned.\n"
        "mir+nom woschn+pres+1pl . | We wash.\n",
        encoding="utf-8",
    )
    runner = CliRunner()
    out = runner.invoke(app, ["gates", "build", str(course), str(spec), "--write"])
    assert out.exit_code == 0, out.output
    assert "2 written, 0 refused" in out.output
    gates = {
        s["translations"]["en"]: s["forms"]["bar-Latn/moser"]
        for u in BAR_UNITS
        for s in _sentences(course / u)
        if s.get("gate") and s["provenance"]["author"] == "llm:test@gate-builder"
    }
    learned = gates["He learned."]
    assert learned["text"] == "Er hot glernt."
    assert learned["tokens"][-1] == {
        "surface": "glernt",
        "lexemes": [{"lexeme": "lernen", "base": True}, {"lexeme": "ptcp"}],
    }
    wash = gates["We wash."]
    assert wash["text"] == "Mir woschn."
    assert [x.get("surface") for x in wash["tokens"][-1]["lexemes"]] == ["wosch", None, "n"]


def test_unwrite_keeps_a_file_s_final_newline(tmp_path: Path) -> None:
    """Issue #190: a gate sentence that is the file's last is taken out with the file's final
    newline kept."""
    unit = tmp_path / "u01.yaml"
    head = (
        "id: u01\nsentences:\n- id: s.u01.1\n  node: n1\n- id: s.u01.2\n  node: n1\n  gate: true\n"
    )
    unit.write_text(
        head + "  provenance:\n    author: llm:test@gate-builder\n    status: draft\n",
        encoding="utf-8",
    )
    taken = unwrite([unit], by_author("llm:test@gate-builder"))
    assert taken == {unit: ["s.u01.2"]}
    assert unit.read_text(encoding="utf-8") == "id: u01\nsentences:\n- id: s.u01.1\n  node: n1\n"


def test_a_variant_spelling_follows_its_next_word_and_a_phrase_writes_one_word(
    tmp_path: Path,
) -> None:
    """Issue #233, on sk (nothing written): z / zo is copied as the course writes it before a
    word starting alike, else as core spells it (z obchodu, though the course first wrote zo
    Žiliny); a phrase lexeme (sadnúť si) writes its one changed word, the reflexive its own."""
    course = Path(__file__).parents[2] / "courses" / "sk"
    spec = tmp_path / "spec.txt"
    spec.write_text(
        "track: main\nauthor: llm:test@gate-builder\n"
        "ísť+pres+1sg z obchod+gen.sg . | I am coming from the shop.\n"
        "ísť+pres+1sg z žilina+gen.sg . | I am coming from Žilina.\n"
        "ona@Number=Sing+nom sadnúť-si+pst.f si.refl+dat . | She sat down.\n",
        encoding="utf-8",
    )
    out = CliRunner().invoke(app, ["gates", "build", str(course), str(spec)])
    assert out.exit_code == 0, out.output
    assert "Idem z obchodu." in out.output
    assert "Idem zo Žiliny." in out.output
    assert "Ona sadla si." in out.output and "si si" not in out.output


def test_a_proclitic_joins_its_word_where_the_orthography_writes_it_so(tmp_path: Path) -> None:
    """apc (nothing written): b- and the article are written onto the next word in Arabic script
    (the entry spells them nowhere alone; 3a is never alone in the course's tokens), one token,
    and in Arabizi b + el is one word as the course writes it (bel), the noun another; a name's
    capital in Arabizi, which capitalises no sentence, is the word's own (Beirut)."""
    course = Path(__file__).parents[2] / "courses" / "apc"
    spec = tmp_path / "spec.txt"
    spec.write_text(
        "track: main\nauthor: llm:test@gate-builder\n"
        "b el day3a+sg fi talj+sg | There's snow in the village.\n"
        "fi talj+sg 3a el jabal+sg | There's snow on the mountain.\n"
        "b beirut fi talj+sg | There's snow in Beirut.\n",
        encoding="utf-8",
    )
    out = CliRunner().invoke(app, ["gates", "build", str(course), str(spec)])
    assert out.exit_code == 0, out.output
    assert "بالضيعة في تلج. | bel day3a fi talj." in out.output
    assert "في تلج عالجبل. | fi talj 3al jabal." in out.output
    assert "ببيروت في تلج. | b Beirut fi talj." in out.output


def test_a_word_takes_its_next_word_s_allomorph_and_one_out_of_its_script_is_refused(
    tmp_path: Path,
) -> None:
    """Issue #374, on apc (nothing written): a word is realised before the word after it (an
    allomorph's `before`: tna3shar before a noun, tna3sh alone), and a word core spells with a
    joining carrier first (wesel's command, ـوصلوا), which the paradigms do not ship, refuses its
    line."""
    course = Path(__file__).parents[2] / "courses" / "apc"
    spec = tmp_path / "spec.txt"
    spec.write_text(
        "track: closed-first\nauthor: llm:test@gate-builder\n"
        "fi tna3sh+ta3sh dafter+sg | There are twelve notebooks.\n"
        "fi tna3sh+ta3sh | There are twelve.\n"
        "wesel+imp+pl.verb | Arrive!\n",
        encoding="utf-8",
    )
    out = CliRunner().invoke(app, ["gates", "build", str(course), str(spec)])
    assert out.exit_code == 1, out.output
    assert "| fi tna3shar daftar. |" in out.output
    assert "| fi tna3sh. |" in out.output
    assert "line 5: wesel+imp+pl.verb: apc-Arab/standard spells it" in out.output
    assert "2 built, 1 refused" in out.output


GRC_UNITS = ["units/u01-is-it-early.yaml", "units/u02-two-sons.yaml"]

GRC_SPEC = """\
author: llm:test@gate-builder
ou eimi+pres+3sg . | It is not.
hemera+nom.sg ou eimi+pres+3sg . | It is not day.
nyx+nom.sg eimi+pres+3sg kai hemera+nom.sg . | There is night and day.
eimi+pres+3sg nyx+nom.sg . | It is night.
kai ou hemera+nom.sg . | And not day.
ou eimi+pres+1sg . | I am not.
hemera+nom.sg de eti eimi+pres+3sg . | But it is still day.
nyx+nom.sg de eimi+pres+3sg . | But it is night.
"""


def test_grc_lines_take_graves_enclitic_accents_and_attic_readings(
    core_cli: CoreCli, tmp_path: Path
) -> None:
    """grc's `writing.beside` (#226): a final acute grave before another word, an enclitic's
    accent as its neighbours call for, ἔστι first and after οὐκ, οὐκ/οὐχ by the next breathing,
    the movable ν before a consonant left out; each new word's reading spelled by the attic
    scheme's `spell`, with its lengths."""
    from nabu import gate_builder as gb
    from nabu.atoms import report, scheme_relations
    from nabu.gates_cli import _compile  # pyright: ignore[reportPrivateUsage]

    course = trimmed_copy("grc", tmp_path, GRC_UNITS, audio=False, cli=core_cli)
    _, c = _compile(course, core_cli, PROFILES)
    assert c.tokens is not None and c.lang is not None
    atoms = c.atoms or report("grc", c.tokens, c.units, c.lexicon, core_cli, *scheme_relations())
    src = gb.read_course(course, c, PROFILES)
    words = gb.Words(core_cli, c.lang, PROFILES, src)
    res = gb.build(gb.parse_spec(GRC_SPEC), src, words, gb.placing(c, atoms), c.lang, None)
    assert not res.refused, res.refused
    forms = [b.sentence["forms"]["grc-Grek/polytonic"] for b in res.built]
    assert [f["text"] for f in forms] == [
        "οὐκ ἔστιν.",
        "ἡμέρα οὐκ ἔστιν.",
        "νύξ ἐστι καὶ ἡμέρα.",
        "ἔστι νύξ.",
        "καὶ οὐχ ἡμέρα.",
        # CGCG 24.39 (#355): an unaccented proclitic takes an acute before an enclitic.
        "οὔκ εἰμι.",
        # Elision (#339): δέ before a vowel; a reverse set takes the full form too; a two-syllable
        # enclitic after an elided word keeps its acute (24.41).
        "ἡμέρα δ’ ἔτι ἐστίν.",
        "νὺξ δ’ ἐστίν.",
    ]
    assert forms[6]["reverse"].split("\n") == ["ἡμέρα δ’ ἔτι ἐστίν", "ἡμέρα δὲ ἔτι ἐστίν"]
    readings = [[t.get("readings", {}).get("attic") for t in f["tokens"]] for f in forms]
    assert readings[2] == ["νῠ́ξ", "ἐστῐ", "καὶ", "ἡμέρᾱ"]
    assert readings[3] == ["ἔστῐ", "νῠ́ξ"]


GRC_ENCLITIC_UNITS = ["units/cf01.yaml", "units/cf02.yaml"]

#: The closed-first lines with a two-syllable enclitic (εἰμί's plural), as specs, and lines the
#: course does not write, which take each of its other accents.
GRC_ENCLITIC_SPEC = """\
author: llm:test@gate-builder
hemeis+nom sophos+mp.nom eimi+pres+1pl . | We are wise.
hymeis+nom sophos+mp.nom eimi+pres+2pl . | You are wise. | addressee=pl
philos+nom.pl eimi+pres+1pl . | We are friends.
ara philos+nom.pl eimi+pres+2pl ? | Are you friends? | addressee=pl
eimi+pres+1pl sophos+mp.nom . | We are wise.
sophos+mp.nom eimi+pres+2pl hymeis+nom . | You are wise. | addressee=pl
"""


def test_grc_a_two_syllable_enclitic_is_written_by_the_word_before_it(
    core_cli: CoreCli, tmp_path: Path
) -> None:
    """#310: a two-syllable enclitic's citation form is accented (ἐσμέν, ἐστέ), and in a sentence
    the word before it decides its accent, through `writing.beside` (CGCG 24.38): none after an
    oxytone (σοφοί ἐσμεν), an acute on its last syllable after a paroxytone (φίλοι ἐσμέν), its own
    accent first in its clause (ἐσμὲν σοφοί). The course's own lines (s.cf01.22, s.cf01.23,
    s.cf02.25, s.cf02.26) are written as the builder writes them."""
    from nabu import gate_builder as gb
    from nabu.atoms import report, scheme_relations
    from nabu.gates_cli import _compile  # pyright: ignore[reportPrivateUsage]

    course = trimmed_copy("grc", tmp_path, GRC_ENCLITIC_UNITS, audio=False, cli=core_cli)
    _, c = _compile(course, core_cli, PROFILES)
    assert c.tokens is not None and c.lang is not None
    atoms = c.atoms or report("grc", c.tokens, c.units, c.lexicon, core_cli, *scheme_relations())
    src = gb.read_course(course, c, PROFILES)
    words = gb.Words(core_cli, c.lang, PROFILES, src)
    res = gb.build(gb.parse_spec(GRC_ENCLITIC_SPEC), src, words, gb.placing(c, atoms), c.lang, None)
    assert not res.refused, res.refused
    forms = [b.sentence["forms"]["grc-Grek/polytonic"] for b in res.built]
    texts = [f["text"] for f in forms]
    authored = {
        str(s["id"]): str(s["forms"]["grc-Grek/polytonic"]["text"])
        for u in GRC_ENCLITIC_UNITS
        for s in _sentences(course / u)
    }
    assert texts[:4] == [authored[i] for i in ("s.cf01.22", "s.cf01.23", "s.cf02.25", "s.cf02.26")]
    assert texts == [
        "ἡμεῖς σοφοί ἐσμεν.",
        "ὑμεῖς σοφοί ἐστε.",
        "φίλοι ἐσμέν.",
        "ἆρα φίλοι ἐστέ;",
        "ἐσμὲν σοφοί.",
        "σοφοί ἐστε ὑμεῖς.",
    ]
    readings = [[t.get("readings", {}).get("attic") for t in f["tokens"]] for f in forms]
    assert [r[-1] for r in readings[:4]] == ["ἐσμεν", "ἐστε", "ἐσμέν", "ἐστέ"]
    assert readings[4][0] == "ἐσμὲν"


#: Main's units up to u07, which introduces the dative that u03's gates write.
GRC_PROCLITIC_UNITS = [
    f"units/{u}.yaml"
    for u in (
        "u01-is-it-early",
        "u02-two-sons",
        "u03-where-to",
        "u04-does-he-speak-greek",
        "u05-wait-for-us",
        "u06-not-one-woman",
        "u07-the-sea",
    )
]

#: u04's lines with εἰμί's first person enclitic after a properispomenon and after οὐκ, as specs.
GRC_PROCLITIC_SPEC = """\
author: llm:test@gate-builder
athenaios+ms.nom eimi+pres+1sg . | I am an Athenian. | speaker=m
ou eimi+pres+1sg barbaros+ms.nom . | I am not a foreigner. | speaker=m
"""


def test_grc_a_proclitic_or_properispomenon_takes_an_acute_before_an_enclitic(
    core_cli: CoreCli, tmp_path: Path
) -> None:
    """#266 (2): before an enclitic a properispomenon adds an acute on its last syllable
    (Ἀθηναῖός εἰμι) and an unaccented proclitic takes one (οὔκ εἰμι), CGCG 24.38-24.39, and the
    enclitic stays unaccented. The main track's own lines (s.04.13, s.04.16) are written as the
    builder writes them from `writing.beside`."""
    from nabu import gate_builder as gb
    from nabu.atoms import report, scheme_relations
    from nabu.gates_cli import _compile  # pyright: ignore[reportPrivateUsage]

    course = trimmed_copy("grc", tmp_path, GRC_PROCLITIC_UNITS, audio=False, cli=core_cli)
    _, c = _compile(course, core_cli, PROFILES)
    assert c.tokens is not None and c.lang is not None
    atoms = c.atoms or report("grc", c.tokens, c.units, c.lexicon, core_cli, *scheme_relations())
    src = gb.read_course(course, c, PROFILES)
    words = gb.Words(core_cli, c.lang, PROFILES, src)
    res = gb.build(
        gb.parse_spec(GRC_PROCLITIC_SPEC), src, words, gb.placing(c, atoms), c.lang, None
    )
    assert not res.refused, res.refused
    forms = [b.sentence["forms"]["grc-Grek/polytonic"] for b in res.built]
    authored = {
        str(s["id"]): s["forms"]["grc-Grek/polytonic"]
        for s in _sentences(course / GRC_PROCLITIC_UNITS[3])
    }
    assert [f["text"] for f in forms] == ["Ἀθηναῖός εἰμι.", "οὔκ εἰμι βάρβαρος."]
    assert [f["text"] for f in forms] == [authored[i]["text"] for i in ("s.04.13", "s.04.16")]
    readings = [[t.get("readings", {}).get("attic") for t in f["tokens"]] for f in forms]
    assert readings == [
        [t.get("readings", {}).get("attic") for t in authored[i]["tokens"]]
        for i in ("s.04.13", "s.04.16")
    ]


def test_a_spec_word_may_carry_a_context() -> None:
    """#339 (3): `word~context` gives the token a `context` that `writing.beside` may read."""
    from nabu import gate_builder as gb

    words = gb.parse_words("oikidion+dir.sg eimi+pres+3sg~existential ego+dat .")
    assert [w.context for w in words] == [None, "existential", None]
    assert words[1].lexemes[0] == {"lexeme": "lexeme:eimi", "base": True}
    with pytest.raises(gb.SpecError):
        gb.parse_words("eimi+pres+3sg~Existential")


GRC_EXISTENTIAL_UNITS = [
    f"units/{u}.yaml"
    for u in (
        "u01-is-it-early",
        "u02-two-sons",
        "u03-where-to",
        "u04-does-he-speak-greek",
        "u05-wait-for-us",
        "u06-not-one-woman",
        "u07-the-sea",
        "u08-a-rooster",
        "u09-my-little-house",
    )
]

GRC_EXISTENTIAL_SPEC = """\
author: llm:test@gate-builder
oikidion+dir.sg eimi+pres+3sg~existential ego+dat . | I have a little house.
oikidion+dir.sg eimi+pres+3sg ego+dat . | I have a little house.
"""


def test_grc_the_existential_esti_is_accented_wherever_it_stands(
    core_cli: CoreCli, tmp_path: Path
) -> None:
    """#339 (3): ἐστί in the existential sense (there is; ἔστι μοι, I have) is ἔστι wherever it
    stands (CGCG 24.34 n. 1, 26.10), from a token's `context: existential` through
    `writing.beside`: u09's own line (s.09.3) is written as the builder writes it. Without the
    context the enclitic ἐστι is written by its neighbours."""
    from nabu import gate_builder as gb
    from nabu.atoms import report, scheme_relations
    from nabu.gates_cli import _compile  # pyright: ignore[reportPrivateUsage]

    course = trimmed_copy("grc", tmp_path, GRC_EXISTENTIAL_UNITS, audio=False, cli=core_cli)
    _, c = _compile(course, core_cli, PROFILES)
    assert c.tokens is not None and c.lang is not None
    atoms = c.atoms or report("grc", c.tokens, c.units, c.lexicon, core_cli, *scheme_relations())
    src = gb.read_course(course, c, PROFILES)
    words = gb.Words(core_cli, c.lang, PROFILES, src)
    res = gb.build(
        gb.parse_spec(GRC_EXISTENTIAL_SPEC), src, words, gb.placing(c, atoms), c.lang, None
    )
    assert not res.refused, res.refused
    forms = [b.sentence["forms"]["grc-Grek/polytonic"] for b in res.built]
    authored = {
        str(s["id"]): s["forms"]["grc-Grek/polytonic"]
        for s in _sentences(course / GRC_EXISTENTIAL_UNITS[-1])
    }
    assert forms[0]["text"] == authored["s.09.3"]["text"] == "οἰκίδιον ἔστι μοι."
    assert forms[0]["tokens"][1]["context"] == "existential"
    assert forms[0]["tokens"][1]["readings"]["attic"] == "ἔστῐ"
    assert "ἔστι" not in forms[1]["text"]
    assert "context" not in forms[1]["tokens"][1]


def test_unwrite_takes_lesson_lines_out_with_lessons(tmp_path: Path) -> None:
    """Issue #366: `--lessons` writes lesson sentences; what the compiler refuses of them is taken
    out again, though they are no gates."""
    unit = tmp_path / "u01.yaml"
    unit.write_text(
        "id: u01\nsentences:\n- id: s.u01.1\n  node: n1\n- id: s.u01.2\n  node: n1\n",
        encoding="utf-8",
    )
    assert unwrite([unit], lambda s: s["id"] != "s.u01.2") == {}
    taken = unwrite([unit], lambda s: s["id"] != "s.u01.2", lessons=True)
    assert taken == {unit: ["s.u01.2"]}
    assert unit.read_text(encoding="utf-8") == "id: u01\nsentences:\n- id: s.u01.1\n  node: n1\n"


def test_a_line_naming_its_unit_may_use_what_the_unit_introduces(tmp_path: Path) -> None:
    """Issue #366: a new word's first lesson line is placed on the node introducing it, the
    unit's latest such node where the line uses several."""
    from nabu.gate_builder import _introduced, _node_order  # pyright: ignore[reportPrivateUsage]

    unit = tmp_path / "u01.yaml"
    unit.write_text(
        "id: u01\nnodes:\n- {id: n1, kind: lesson, introduces: ['lexeme:a', 'lexeme:b']}\n"
        "- id: n2\n  kind: lesson\n  introduces:\n  - lexeme:c\n- {id: n3, kind: story}\n",
        encoding="utf-8",
    )
    assert _introduced(unit) == {"lexeme:a": "n1", "lexeme:b": "n1", "lexeme:c": "n2"}
    assert _node_order(unit) == ["n1", "n2", "n3"]


def test_a_spec_word_may_state_its_head() -> None:
    """#756: `word>3:rel` says what a word depends on, on the lexeme that brings it where an
    orthography writes two of the spec's words as one."""
    from nabu import gate_builder as gb

    spec = gb.parse_words("wesel+perf-3fs hiyye w>4:cc ta3ban+fs .")
    assert [w.depends for w in spec] == [None, None, (4, "cc"), None]

    def bound(lexeme: str) -> bool:
        return lexeme in ("fs", "perf-3fs")

    # A bound lexeme with a piece of its own has a number, as the compiler counts.
    weslet = [{"lexeme": "wesel", "base": True}, {"lexeme": "perf-3fs", "surface": "et"}]
    apart: list[dict[str, object]] = [
        {"surface": "weslet", "lexemes": weslet},
        {"surface": "hiyye", "lexeme": "hiyye"},
        {"surface": "w", "lexeme": "w"},
        {"surface": "ta3bane", "lexemes": [{"lexeme": "ta3ban", "base": True}, {"lexeme": "fs"}]},
    ]
    gb.state_heads(spec, spec, apart, bound)
    assert apart[2] == {"surface": "w", "lexeme": "w", "n": 4, "head": 5, "rel": "cc"}
    assert apart[3]["lexemes"] == [{"lexeme": "ta3ban", "base": True, "n": 5}, {"lexeme": "fs"}]
    joined: list[dict[str, object]] = [
        {"surface": "وتعبانة", "lexemes": [{"lexeme": "w"}, {"lexeme": "ta3ban", "base": True}]},
    ]
    spec[2].depends = (2, "cc")
    one = gb.Word([*spec[2].lexemes, *spec[3].lexemes], parts=spec[2:])
    gb.state_heads(spec[2:], [one], joined, bound)
    assert joined[0]["lexemes"] == [
        {"lexeme": "w", "n": 1, "head": 2, "rel": "cc"},
        {"lexeme": "ta3ban", "base": True, "n": 2},
    ]
    for wrong in ("w>5:cc ta3ban+fs", "w>1:cc ta3ban+fs", "w>cc ta3ban+fs"):
        with pytest.raises(gb.SpecError):
            gb.parse_words(wrong)
