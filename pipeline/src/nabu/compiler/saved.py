"""A course's compile kept for the pipeline's tests: what `nabu build --keep-compiled DIR` writes
beside the bundle it builds, so that pytest reads it instead of compiling the course again.

The bundle holds only what the app reads; the tests read the compile itself (its diagnostics, the
forms and tokens reports, what was written). A saved compile is the pair `compile_course` returned,
pickled with the digest of the inputs it was compiled from (compiler/stamp.py, ADR 0178): it is
read only while the course's inputs still give that digest, so it is valid exactly when its bundle
is. Its clips' bytes are not kept twice: the bundle holds each at its path, and they are read back
from there (and checked against the sha256 kept here) when the compile is loaded.

Never published: DIR is outside apps/web/public (which the site copies whole) and git-ignored.
"""

from __future__ import annotations

import dataclasses
import hashlib
import os
import pickle
from pathlib import Path

from nabu.compiler import stamp
from nabu.compiler.build import Compiled, lexicons_dir
from nabu.compiler.diagnostics import Diagnostics
from nabu.paths import REPO

KEPT = REPO / "pipeline" / ".compiled"
"""Where `pnpm bundles` keeps each course's compile (`nabu build --keep-compiled`)."""
BUNDLES = REPO / "apps" / "web" / "public" / "bundles"
"""Where `pnpm bundles` builds each course's bundle."""
FRESH = "NABU_FRESH_COMPILES"
"""Set to 1, nothing reads a kept compile: every course is compiled afresh (CI's nightly run, where
an input the digest leaves out shows)."""

# Bump when what is saved changes shape: older files are then never read.
_VERSION = 1


def _file(saved_dir: Path, course_id: str) -> Path:
    return saved_dir / f"{course_id}.pickle"


def digest_of(course: Path) -> str | None:
    """The digest a course's (non-release) compile is saved under, or None for a course kept in one
    YAML file (never saved)."""
    return stamp.course_digest(course, lexicons_dir(course / "course.yaml"), release=False)


def is_current(saved_dir: Path, course_id: str, digest: str | None) -> bool:
    """Whether saved_dir holds this course's compile from these inputs (its bundle aside)."""
    if digest is None:
        return False
    try:
        with _file(saved_dir, course_id).open("rb") as f:
            return _matches(pickle.load(f), digest)
    except (OSError, pickle.UnpicklingError, EOFError):
        return False


def _matches(head: object, digest: str) -> bool:
    """Whether a saved file's header is of this format and these inputs."""
    return head == {"version": _VERSION, "digest": digest}


def save(
    saved_dir: Path, course_id: str, digest: str | None, diags: Diagnostics, compiled: Compiled
) -> None:
    """Keeps a compile, its clips by sha256 rather than bytes. A course with no digest is not
    kept."""
    if digest is None:
        return
    clips = {
        rel: hashlib.sha256(blob).hexdigest() for rel, (blob, _, _) in compiled.audio_files.items()
    }
    lean = dataclasses.replace(
        compiled,
        audio_files={rel: (b"", lic, by) for rel, (_, lic, by) in compiled.audio_files.items()},
    )
    saved_dir.mkdir(parents=True, exist_ok=True)
    out = _file(saved_dir, course_id)
    partial = out.with_suffix(".partial")
    with partial.open("wb") as f:
        # The header first, alone, so that is_current reads no more than it.
        pickle.dump({"version": _VERSION, "digest": digest}, f, protocol=pickle.HIGHEST_PROTOCOL)
        pickle.dump((diags, lean, clips), f, protocol=pickle.HIGHEST_PROTOCOL)
    partial.replace(out)


def load(saved_dir: Path, course: Path, bundle_dir: Path) -> tuple[Diagnostics, Compiled] | None:
    """The saved compile of `course` (a course folder), its clips read back from its bundle in
    bundle_dir (`<bundles>/<course id>`); None where there is none, its inputs have changed since,
    or the bundle no longer holds a clip as it was."""
    digest = digest_of(course)
    if digest is None:
        return None
    try:
        with _file(saved_dir, course.name).open("rb") as f:
            if not _matches(pickle.load(f), digest):
                return None
            saved: tuple[Diagnostics, Compiled, dict[str, str]] = pickle.load(f)
            diags, lean, clips = saved
    except (OSError, pickle.UnpicklingError, EOFError):
        return None
    audio: dict[str, tuple[bytes, str, str]] = {}
    for rel, (_, lic, by) in lean.audio_files.items():
        try:
            blob = (bundle_dir / rel).read_bytes()
        except OSError:
            return None
        if hashlib.sha256(blob).hexdigest() != clips[rel]:
            return None
        audio[rel] = (blob, lic, by)
    return diags, dataclasses.replace(lean, audio_files=audio)


def kept(course: Path) -> tuple[Diagnostics, Compiled] | None:
    """The compile `pnpm bundles` kept of one of the repository's courses (courses/<id>), while its
    inputs still give the digest it was kept under; None for any other folder (a copy, a course
    elsewhere), where there is none, or with NABU_FRESH_COMPILES=1. Never change what it returns:
    a command that edits a course compiles it again."""
    if os.environ.get(FRESH) == "1":
        return None
    course = course.resolve()
    if course.parent != (REPO / "courses").resolve():
        return None
    return load(KEPT, course, BUNDLES / course.name)
