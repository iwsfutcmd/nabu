"""What a bundle was built from (ADR 0178): a digest of every input a course's compile reads, kept
beside its bundle, so `nabu build` writes again only the courses whose inputs changed.

A course's compile reads its own folder (courses/<id>/), its own lexicon (lexicons/<lexicon>/)
and inputs shared by every course: the pipeline's code and lock, core and the packages core-cli
runs on, the schemas, every profile and scheme, the gloss labels, the shared pictures, and the
tools' versions (Python, Node, ICU). Other courses' lexicons are read only by a lint across courses
(`image.meanings-across`, a warning), never into a bundle, so they are no input here. CI's nightly
run builds every course afresh and compares (ci.yml): an input left out of this list shows there.
"""

from __future__ import annotations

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
_VERSION = "1"

_SHARED_DIRS = (
    "pipeline/src/nabu",
    "packages/schema/src",
    "packages/core/src",
    "packages/core-cli/src",
    "packages/i18n/src",
    "schemas",
    "profiles",
    "courses/images",
)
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
