"""Building courses side by side (`nabu build --jobs`, ADR 0178).

A course's compile reads the shared inputs and writes only its own files: its bundle folder, its
stamp, its kept compile (compiler/saved.py). So each course is built in a worker process of its
own, with its own core-cli, profiles and analyzers, and the parent writes the index. A worker
returns what it would have printed and the course's index entry, never the compile: the parent
prints each course's lines in course order, so the log reads as a one-at-a-time build's does.
"""

from __future__ import annotations

import atexit
from dataclasses import dataclass, field
from pathlib import Path
from typing import TYPE_CHECKING, Any

if TYPE_CHECKING:
    from nabu.analyzers import Analyzer
    from nabu.corecli import CoreCli
    from nabu.schema.models import OrthographyProfile


@dataclass(frozen=True)
class Options:
    out: Path
    strict: bool
    check: bool
    release: bool
    keep_compiled: Path | None


@dataclass
class Outcome:
    #: What the build printed, in order: (text, to stderr).
    lines: list[tuple[str, bool]] = field(default_factory=list[tuple[str, bool]])
    failed: bool = False
    #: The id and manifest of a bundle written (None when checking only, or failed).
    built: str | None = None
    manifest: dict[str, Any] | None = None

    def say(self, text: str, *, err: bool = False) -> None:
        self.lines.append((text, err))


def build_course(
    course: Path,
    digest: str | None,
    options: Options,
    cli: CoreCli,
    profiles: dict[str, OrthographyProfile],
    analyzers: dict[str, Analyzer],
) -> Outcome:
    """One course's compile, and unless checking only, its bundle, stamp and kept compile."""
    from nabu.compiler import compile_course, saved, stamp, write_bundle

    result = Outcome()
    diags, compiled = compile_course(course, cli, profiles, analyzers)
    for d in diags.sorted():
        result.say(d.format(), err=True)
    errors = len(diags.errors)
    warnings = sum(1 for d in diags.items if d.severity == "warning")
    summary = f"{errors} errors, {warnings} warnings"
    if compiled is None or errors or (options.strict and warnings):
        result.say(f"✗ {course} ({summary})", err=True)
        result.failed = True
        return result
    if options.check:
        result.say(f"✓ {compiled.course.id} ({summary})")
        return result
    if options.release:
        from nabu.compiler.release import release as release_of

        full = compiled
        compiled, report = release_of(compiled)
        if not compiled.units:
            result.say(f"✗ {course}: nothing reviewed yet, so no release", err=True)
            result.failed = True
            return result
        kept = ", ".join(f"{v} {k}" for k, v in sorted(report.kept.items()))
        dropped = ", ".join(f"{v} {k}" for k, v in sorted(report.dropped.items()) if v)
        result.say(f"  release: kept {kept}; left out {dropped or 'nothing'}")
        lexical = sum(1 for u in full.units for c in u.composed or [] if c.swap.kind == "lexical")
        if lexical and not report.lexical:
            from nabu.review import MIN_LEXICAL_SAMPLE

            why = (
                f"{len(report.rejected)} rejected sentences still compose as they "
                f"were read: {', '.join(report.rejected)}"
                if report.rejected
                else f"composed-review.yaml signs off {report.signed} of the "
                f"{MIN_LEXICAL_SAMPLE} lexical swaps needed (`nabu review sample "
                "--top-up`)"
            )
            result.say(f"  release: no lexical swap, since {why}", err=True)
        if report.stale:
            result.say(
                f"  release: {len(report.stale)} composed sentences in "
                "composed-review.yaml no longer compose as they were read, so do "
                f"not count: {', '.join(report.stale)}",
                err=True,
            )
    manifest = write_bundle(
        compiled, profiles, analyzers, options.out / compiled.course.id, release=options.release
    )
    # A course's folder is its id: a stamp under another name would never be read.
    if compiled.course.id == course.name:
        stamp.write(options.out / compiled.course.id, digest)
        if options.keep_compiled is not None and not options.release:
            saved.save(options.keep_compiled, course.name, saved.digest_of(course), diags, compiled)
    result.say(f"✓ {compiled.course.id} → {manifest['id']} ({summary})")
    result.built = compiled.course.id
    result.manifest = manifest
    return result


_worker: tuple[CoreCli, dict[str, OrthographyProfile], dict[str, Analyzer]] | None = None


def build_in_worker(course: Path, digest: str | None, options: Options) -> Outcome:
    """`build_course` in a worker process, which starts its core-cli and loads the profiles and
    analyzers on its first course and keeps them for the rest."""
    global _worker
    if _worker is None:
        from nabu.analyzers import analyzers_by_tool
        from nabu.compiler import load_profiles
        from nabu.corecli import CoreCli

        cli = CoreCli()
        atexit.register(cli.close)
        _worker = (cli, load_profiles(), analyzers_by_tool())
    return build_course(course, digest, options, *_worker)


def cost(course: Path) -> int:
    """A course's size on disk without its audio: the larger first, so the longest compiles start
    first and no worker is left with one alone at the end."""
    return sum(
        p.stat().st_size
        for p in course.rglob("*")
        if p.is_file() and "audio" not in p.relative_to(course).parts
    )
