"""What a bundle was built from (ADR 0178): a digest of every input a course's compile reads, kept
beside its bundle, so `nabu build` writes again only the courses whose inputs changed.

A course's compile reads its own folder (courses/<id>/), its own lexicon (lexicons/<lexicon>/)
and inputs shared by every course: the pipeline's code that `nabu build` imports and the lock, the
code core-cli runs, the schemas, every profile and scheme, the generated CLDR data, the gloss
labels, the shared pictures, and the tools' versions (Python, Node, ICU). Other courses' lexicons
are read only by a lint across courses (`image.meanings-across`, a warning), never into a bundle,
so they are no input here. CI's nightly run builds every course afresh and compares (ci.yml): an
input left out of this list shows there.

The code is what a build runs, not every file beside it (#325): the pipeline's modules are the
import closure of `nabu build` (cli.py's own imports and its `build` command's, followed through
every module they import), and core's is the code core-cli runs as esbuild bundles it
(packages/core-cli/scripts/inputs.ts --digest, #537): types, comments and whitespace are gone, so
a change to the planner, the gate builder or the reference relay, or a comment, a type or a moved
file in core, rebuilds no course. Where it cannot be bundled (no Node, no esbuild),
every file of the packages core-cli runs on is digested instead.
"""

from __future__ import annotations

import ast
import hashlib
import platform
import shutil
import subprocess
from collections.abc import Iterable
from functools import cache
from pathlib import Path
from typing import cast

import yaml

from nabu.paths import REPO

STAMP = ".built-from"
"""The file in a course's bundle folder naming the digest it was built from. Not in the manifest:
no client reads it."""

# Bump to rebuild every course whatever the digest says (a change to what the digest covers).
_VERSION = "3"

_SHARED_DIRS = (
    "schemas",
    "profiles",
    "courses/images",
    # Read by the pipeline as data too (nabu.paths.I18N_GENERATED), not only through core-cli.
    "packages/i18n/src/generated",
)
# Where core-cli's code cannot be bundled: every file of the packages it runs on.
_CORE_DIRS = (
    "packages/schema/src",
    "packages/core/src",
    "packages/core-cli/src",
    "packages/i18n/src",
    "packages/i18n/messages",
    "packages/i18n/data",
)
_CORE_INPUTS = "packages/core-cli/scripts/inputs.ts"
_PIPELINE = "pipeline/src"
_CLI = "pipeline/src/nabu/cli.py"
_BUILD_COMMAND = "build"
_SHARED_FILES = (
    "pipeline/pyproject.toml",
    "pipeline/uv.lock",
    "pnpm-lock.yaml",
    "packages/schema/package.json",
    "packages/core/package.json",
    "packages/core-cli/package.json",
    "packages/i18n/package.json",
    "lexicons/gloss-labels.yaml",
)
_SKIPPED = {"__pycache__", "node_modules", ".DS_Store"}


def _files(root: Path) -> Iterable[Path]:
    if root.is_file():
        yield root
        return
    if not root.is_dir():
        return
    for path in sorted(root.rglob("*")):
        parts = path.relative_to(root).parts
        if path.is_file() and path.suffix != ".pyc" and not _SKIPPED.intersection(parts):
            yield path


def _digest_files(h: hashlib._Hash, paths: Iterable[Path]) -> None:  # pyright: ignore[reportPrivateUsage]
    for path in paths:
        rel = path.relative_to(REPO).as_posix() if path.is_relative_to(REPO) else path.as_posix()
        h.update(rel.encode() + b"\0")
        with path.open("rb") as f:
            h.update(hashlib.file_digest(f, "sha256").digest())


def _node_version() -> str:
    node = shutil.which("node")
    if node is None:
        return "none"
    return subprocess.run([node, "--version"], capture_output=True, text=True, check=False).stdout


def _module_file(src: Path, name: str) -> Path | None:
    """The file of a module of the pipeline's own package, or None for any other module."""
    base = src.joinpath(*name.split("."))
    for path in (base.with_suffix(".py"), base / "__init__.py"):
        if path.is_file():
            return path
    return None


def _imported(src: Path, path: Path, nodes: Iterable[ast.AST]) -> Iterable[Path]:
    """The pipeline's own modules these import statements name, with their packages' __init__.py."""
    package = path.parent.relative_to(src).parts
    for node in nodes:
        names: list[str] = []
        if isinstance(node, ast.Import):
            names = [alias.name for alias in node.names]
        elif isinstance(node, ast.ImportFrom):
            stem = package[: len(package) - node.level + 1] if node.level else ()
            module = ".".join((*stem, *(node.module.split(".") if node.module else ())))
            names = [module, *(f"{module}.{alias.name}" for alias in node.names)]
        for name in names:
            parts = name.split(".")
            for i in range(1, len(parts) + 1):
                found = _module_file(src, ".".join(parts[:i]))
                if found is not None:
                    yield found


def pipeline_files(src: Path | None = None) -> list[Path]:
    """The modules `nabu build` runs: cli.py, then the closure of its module-level imports and its
    build command's, through every import statement of each module reached (a function's
    included). The pipeline imports its own modules by name only (schemes' plug-ins too), so the
    closure is read from the source; one imported another way would show in the nightly build."""
    src = src or REPO / _PIPELINE
    cli = src / "nabu" / "cli.py"
    tree = ast.parse(cli.read_text(encoding="utf-8"))
    seeds: list[ast.AST] = [n for n in tree.body if isinstance(n, (ast.Import, ast.ImportFrom))]
    for node in tree.body:
        if isinstance(node, ast.FunctionDef) and node.name == _BUILD_COMMAND:
            seeds.extend(ast.walk(node))
    seen: set[Path] = {cli}
    todo = list(_imported(src, cli, seeds))
    while todo:
        path = todo.pop()
        if path in seen:
            continue
        seen.add(path)
        todo.extend(_imported(src, path, ast.walk(ast.parse(path.read_text(encoding="utf-8")))))
    return sorted(seen)


def _core_cli(*args: str) -> str | None:
    """What packages/core-cli/scripts/inputs.ts prints with these arguments, or None where it cannot
    run."""
    node = shutil.which("node")
    script = REPO / _CORE_INPUTS
    if node is None or not script.is_file():
        return None
    done = subprocess.run(
        [node, str(script), *args], capture_output=True, text=True, check=False, cwd=REPO
    )
    return done.stdout if done.returncode == 0 else None


def core_files() -> list[Path]:
    """The workspace files core-cli's code is bundled from (its import graph), or, where that cannot
    be read, every file of the packages it runs on."""
    out = _core_cli()
    listed = [REPO / line for line in (out or "").splitlines() if line]
    if listed and all(path.is_file() for path in listed):
        return [REPO / _CORE_INPUTS, *listed]
    return _core_dir_files()


def _core_dir_files() -> list[Path]:
    return [path for name in _CORE_DIRS for path in _files(REPO / name)]


def core_code_digest(entry: Path | None = None) -> str | None:
    """The sha256 of the code core-cli runs (or of entry's), as esbuild bundles it without types,
    comments or whitespace; None where it cannot be bundled."""
    out = _core_cli("--digest", *(("--entry", str(entry)) if entry is not None else ()))
    digest = (out or "").strip()
    return digest if len(digest) == 64 else None


@cache
def shared_digest() -> str:
    """The digest of what every course's compile reads."""
    from nabu.drills.rbnf import icu_version

    h = hashlib.sha256(f"nabu-bundle-stamp {_VERSION}\0".encode())
    h.update(f"python {platform.python_version()}\0".encode())
    h.update(f"node {_node_version().strip()}\0".encode())
    h.update(f"icu {icu_version()}\0".encode())
    for name in _SHARED_DIRS:
        _digest_files(h, _files(REPO / name))
    h.update(b"\0pipeline\0")
    _digest_files(h, pipeline_files())
    h.update(b"\0core\0")
    code = core_code_digest()
    if code is not None:
        # The script decides what the digest leaves out, so it is an input too.
        _digest_files(h, [REPO / _CORE_INPUTS])
        h.update(f"bundled {code}\0".encode())
    else:
        _digest_files(h, _core_dir_files())
    _digest_files(h, (REPO / name for name in _SHARED_FILES if (REPO / name).is_file()))
    return h.hexdigest()


def course_digest(course: Path, lexicons: Path, *, release: bool) -> str | None:
    """The digest a course's bundle is built from, or None where it cannot be told (a course kept
    in one YAML file, or a course.yaml that does not name its lexicon): such a course is always
    built."""
    course_file = course / "course.yaml"
    if not course_file.is_file():
        return None
    try:
        doc = yaml.safe_load(course_file.read_text(encoding="utf-8"))
    except yaml.YAMLError:
        return None
    if not isinstance(doc, dict):
        return None
    lexicon: object = cast("dict[str, object]", doc).get("lexicon")
    if not isinstance(lexicon, str) or not lexicon or "/" in lexicon:
        return None
    h = hashlib.sha256(shared_digest().encode())
    h.update(f"release {release}\0".encode())
    _digest_files(h, _files(course.resolve()))
    h.update(b"\0lexicon\0")
    _digest_files(h, _files((lexicons / lexicon).resolve()))
    return h.hexdigest()


def is_current(out_dir: Path, digest: str | None) -> bool:
    """Whether out_dir holds a bundle built from these inputs."""
    if digest is None:
        return False
    stamp = out_dir / STAMP
    return (
        (out_dir / "manifest.json").is_file()
        and stamp.is_file()
        and stamp.read_text(encoding="utf-8").strip() == digest
    )


def write(out_dir: Path, digest: str | None) -> None:
    if digest is not None:
        (out_dir / STAMP).write_text(digest + "\n", encoding="utf-8")
