"""A bundle's stamp (ADR 0178): `nabu build` leaves a course's bundle as it is while the digest of
what its compile reads is unchanged, and builds it again when any of it changes."""

from __future__ import annotations

import shutil
import subprocess
from pathlib import Path

import pytest

from nabu.compiler import stamp
from nabu.paths import REPO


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


def test_the_pipeline_code_is_what_nabu_build_imports(tmp_path: Path) -> None:
    src = tmp_path / "src"
    nabu = src / "nabu"
    (nabu / "compiler").mkdir(parents=True)
    files = {
        "__init__.py": "",
        "cli.py": (
            "import typer\nfrom nabu import paths\n\n"
            "def build():\n    from nabu.compiler import compile_course\n\n"
            "def gates():\n    from nabu import gate_builder\n"
        ),
        "paths.py": "",
        "gate_builder.py": "",
        "plugin.py": "",
        "unused.py": "",
        "compiler/__init__.py": "from .build import compile_course\n",
        "compiler/build.py": "def compile_course():\n    from nabu import plugin\n",
    }
    for name, text in files.items():
        (nabu / name).write_text(text, encoding="utf-8")
    found = {p.relative_to(nabu).as_posix() for p in stamp.pipeline_files(src)}
    assert found == {
        "__init__.py",
        "cli.py",
        "paths.py",
        "plugin.py",
        "compiler/__init__.py",
        "compiler/build.py",
    }, "another command's imports and unimported modules are no input"


def test_the_repository_s_build_reaches_the_compiler_but_not_the_gate_builder() -> None:
    found = {p.relative_to(REPO).as_posix() for p in stamp.pipeline_files()}
    assert "pipeline/src/nabu/compiler/build.py" in found
    assert "pipeline/src/nabu/schemes.py" in found
    assert "pipeline/src/nabu/gate_builder.py" not in found
    core = {p.relative_to(REPO).as_posix() for p in stamp.core_files()}
    assert "packages/core-cli/src/main.ts" in core
    assert "packages/katantra/engine/src/lexicon/realise.ts" in core


def test_core_cli_s_inputs_leave_out_the_ui_catalogs() -> None:
    # core-cli imports @nabu/i18n's modules, not its index (packages/core-cli/src/protocol.ts):
    # through the index every UI catalog entered the digest, and a UI string edit rebuilt every
    # course.
    core = {p.relative_to(REPO).as_posix() for p in stamp.core_files()}
    assert "packages/i18n/src/script.ts" in core
    assert not [p for p in core if p.startswith("packages/i18n/messages/")]
    assert "packages/i18n/src/catalog.ts" not in core


_INPUTS = "packages/core-cli/scripts/inputs.ts"


def _code_of(entry: Path) -> str:
    node = shutil.which("node")
    assert node is not None
    done = subprocess.run(
        [node, str(REPO / _INPUTS), "--digest", "--entry", str(entry)],
        capture_output=True,
        text=True,
        check=True,
    )
    return done.stdout.strip()


@pytest.mark.skipif(shutil.which("node") is None, reason="needs Node")
def test_core_s_code_digest_follows_what_runs_not_how_it_is_written(tmp_path: Path) -> None:
    # #537: the stamp digests core-cli's code bundled, so a comment, a type or an import's path
    # rebuilds no course; what the code does, and a name it can see, still does.
    def code(name: str, text: str, imports: str = "./lib.ts") -> str:
        folder = tmp_path / name
        (folder / "moved").mkdir(parents=True)
        (folder / "lib.ts").write_text(text, encoding="utf-8")
        (folder / "moved" / "lib.ts").write_text(text, encoding="utf-8")
        (folder / "main.ts").write_text(f'export {{ add, named }} from "{imports}";\n', "utf-8")
        return _code_of(folder / "main.ts")

    plain = "export const add = (a: number): number => a + 1;\nexport function named() {}\n"
    written = (
        "// a comment\n/** doc */\nexport const add = (a: number) =>\n  a + 1; /* more */\n"
        "export function named(): void {\n  // why\n}\n"
    )
    before = code("plain", plain)
    assert code("written", written) == before, "comments, types and layout"
    assert code("moved", plain, "./moved/lib.ts") == before, "a file moved"
    assert code("changed", plain.replace("a + 1", "a + 2")) != before
    assert code("renamed", plain.replace("named", "called")) != before


def test_the_stamp_reads_core_s_code_where_node_runs() -> None:
    if shutil.which("node") is None:
        assert stamp.core_code() is None
    else:
        code = stamp.core_code()
        assert code is not None and len(code) == 64
