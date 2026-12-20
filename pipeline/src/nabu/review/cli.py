"""`nabu review …`: a reviewer's sign-offs into the course source (ADR 0072)."""

from __future__ import annotations

import json
from pathlib import Path
from typing import Annotated, cast

import typer

app = typer.Typer(
    no_args_is_help=True,
    add_completion=False,
    help="Reviewers' sign-offs → the course source.",
)


@app.command("apply")
def apply_command(
    course: Annotated[
        Path, typer.Argument(exists=True, file_okay=False, help="The course directory.")
    ],
    signoffs: Annotated[
        Path,
        typer.Argument(
            exists=True,
            dir_okay=False,
            help="Sign-offs: the sentence list's download, the review workspace's, "
            "or the admin export (GET /admin/v1/signoffs).",
        ),
    ],
    reviewer: Annotated[
        str | None,
        typer.Option(
            help="Who signed off, as provenance names a person: human:<id>. "
            "Needed only when the file does not say."
        ),
    ] = None,
    dry_run: Annotated[
        bool, typer.Option("--dry-run", help="Show what would change; write nothing.")
    ] = False,
) -> None:
    """Mark each signed-off sentence and story reviewed, if it still says what was signed off."""
    from nabu.analyzers import analyzers_by_tool
    from nabu.compiler import compile_course, load_profiles
    from nabu.corecli import CoreCli
    from nabu.review import apply, unit_files
    from nabu.schema.models import SignOffs

    raw: object = json.loads(signoffs.read_text(encoding="utf-8"))
    # The admin export holds one file per course and reviewer.
    listed = cast(dict[str, object], raw).get("files") if isinstance(raw, dict) else None
    entries: list[object] = cast(list[object], listed) if isinstance(listed, list) else [raw]
    files = [SignOffs.model_validate(f) for f in entries]
    batches: list[tuple[SignOffs, str]] = []
    for data in files:
        who = _reviewer_of(data.reviewer, reviewer)
        if who is None:
            raise typer.Exit(code=2)
        batches.append((data, who))
    profiles = load_profiles()
    analyzers = analyzers_by_tool()
    with CoreCli() as cli:
        diags, compiled = compile_course(course, cli, profiles, analyzers)
        if compiled is None:
            for d in diags.sorted():
                typer.echo(d.format(), err=True)
            raise typer.Exit(code=1)
        mine = [(d, who) for d, who in batches if d.course == compiled.course.id]
        if not mine:
            courses = ", ".join(sorted({d.course for d, _ in batches})) or "no course"
            typer.echo(f"✗ these sign-offs are for {courses}, not {compiled.course.id}", err=True)
            raise typer.Exit(code=1)
        units = unit_files(compiled.course, course)
        author = compiled.course.provenance.author if compiled.course.provenance else ""
        for data, who in mine:
            outcome = apply(data, course, units, compiled.units, author, who)
            if not dry_run and outcome.files:
                for file, text in outcome.files.items():
                    file.write_text(text, encoding="utf-8")
                # The edited source must still compile, with the items now reviewed.
                diags, compiled = compile_course(course, cli, profiles, analyzers)
                if compiled is None or diags.errors:
                    for d in diags.sorted():
                        typer.echo(d.format(), err=True)
                    typer.echo("✗ the course no longer compiles after the sign-offs", err=True)
                    raise typer.Exit(code=1)
            for item in outcome.skipped:
                typer.echo(f"  skipped {item.item}: {item.reason}", err=True)
            verb = "would sign off" if dry_run else "signed off"
            typer.echo(
                f"✓ {data.course} ({who}): {verb} {len(outcome.signed)}, "
                f"already reviewed {len(outcome.already)}, skipped {len(outcome.skipped)}"
            )


#: What a reviewer of composed sentences rejects (the owner, 2026-12-20, on #161 and #135).
READING = (
    "Reject a sentence only if it is ungrammatical (a verb missing an argument it requires, a "
    'wrong case, adposition or agreement); an absurd one ("drink a chicken") is right.'
)


@app.command("sample")
def sample_command(
    course: Annotated[
        Path, typer.Argument(exists=True, file_okay=False, help="The course directory.")
    ],
    out: Annotated[
        Path, typer.Option("--out", dir_okay=False, help="Where to write the sign-offs to apply.")
    ],
    count: Annotated[
        int | None,
        typer.Option(min=1, help="How many lexical swaps to read (default: the minimum, 20)."),
    ] = None,
    top_up: Annotated[
        bool,
        typer.Option(
            "--top-up",
            help="Offer only as many new lexical swaps as it takes to get the sample back to "
            "the minimum of valid sign-offs.",
        ),
    ] = False,
) -> None:
    """Print a sample of the course's lexical swaps (ADR 0171, 0184) to read, and write their
    sign-offs: give the file to `nabu review apply` once every sentence left in it reads right."""
    from datetime import UTC, datetime

    from nabu.analyzers import analyzers_by_tool
    from nabu.compiler import compile_course, load_profiles
    from nabu.corecli import CoreCli
    from nabu.review import (
        MIN_LEXICAL_SAMPLE,
        composed_text,
        fingerprint,
        load_composed_review,
        sample_of,
        to_read,
    )

    with CoreCli() as cli:
        diags, compiled = compile_course(course, cli, load_profiles(), analyzers_by_tool())
    if compiled is None:
        for d in diags.sorted():
            typer.echo(d.format(), err=True)
        raise typer.Exit(code=1)
    total = sum(1 for u in compiled.units for c in u.composed or [] if c.swap.kind == "lexical")
    if not total:
        typer.echo(f"✗ {compiled.course.id} composes no lexical swap", err=True)
        raise typer.Exit(code=1)
    review = load_composed_review(course)
    sample = sample_of(review, compiled.units)
    wanted = sample.wanting if top_up else (count or MIN_LEXICAL_SAMPLE)
    if top_up and count is not None:
        wanted = min(wanted, count)
    if wanted == 0:
        typer.echo(
            f"✓ {compiled.course.id}: {len(sample.lexical)} valid lexical sign-offs, "
            f"at least {MIN_LEXICAL_SAMPLE}: nothing to read"
        )
        return
    chosen = to_read(review, compiled.units, wanted)
    at = datetime.now(UTC).isoformat(timespec="seconds").replace("+00:00", "Z")
    typer.echo(READING)
    typer.echo("")
    for c in chosen:
        typer.echo(composed_text(c))
        typer.echo("")
    data = {
        "course": compiled.course.id,
        "signoffs": [
            {"item": c.id, "kind": "composed", "shown": fingerprint(composed_text(c)), "at": at}
            for c in chosen
        ],
    }
    out.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    typer.echo(
        f"✓ {len(chosen)} of {total} lexical swaps → {out} ({len(sample.lexical)} already "
        f"signed off, {MIN_LEXICAL_SAMPLE} needed). Read each. {READING} Record each wrong one "
        "with `nabu review reject` and take it out of the file; then `nabu review apply`."
    )
    if sample.rejected:
        typer.echo(
            f"  {len(sample.rejected)} rejections still compose as they were read "
            f"(no lexical swap ships until the rules change them): {', '.join(sample.rejected)}",
            err=True,
        )


@app.command("reject")
def reject_command(
    course: Annotated[
        Path, typer.Argument(exists=True, file_okay=False, help="The course directory.")
    ],
    items: Annotated[list[str], typer.Argument(help="The composed sentences' ids.")],
    reason: Annotated[
        str, typer.Option(help="What is ungrammatical, for whoever fixes the rules.")
    ],
    reviewer: Annotated[
        str, typer.Option(help="Who read it, as provenance names a person: human:<id>.")
    ],
) -> None:
    """Record composed sentences a reviewer found ungrammatical (ADR 0184): kept in
    composed-review.yaml, each keeps the course's lexical swaps out of a release until the rules
    or the composer no longer compose it as it was read."""
    from datetime import UTC, datetime

    from nabu.analyzers import analyzers_by_tool
    from nabu.compiler import compile_course, load_profiles
    from nabu.corecli import CoreCli
    from nabu.review import COMPOSED_REVIEW, reject

    who = _reviewer_of(None, reviewer)
    if who is None:
        raise typer.Exit(code=2)
    if not reason.strip():
        typer.echo("✗ say what is ungrammatical: --reason", err=True)
        raise typer.Exit(code=2)
    with CoreCli() as cli:
        diags, compiled = compile_course(course, cli, load_profiles(), analyzers_by_tool())
    if compiled is None:
        for d in diags.sorted():
            typer.echo(d.format(), err=True)
        raise typer.Exit(code=1)
    day = datetime.now(UTC).date().isoformat()
    text, skipped = reject(course, compiled.course.id, compiled.units, items, who, reason, day)
    for item in skipped:
        typer.echo(f"  skipped {item.item}: {item.reason}", err=True)
    if text is None:
        raise typer.Exit(code=1)
    (course / COMPOSED_REVIEW).write_text(text, encoding="utf-8")
    typer.echo(f"✓ {compiled.course.id}: rejected {len(items) - len(skipped)} → {COMPOSED_REVIEW}")


def _reviewer_of(in_file: str | None, given: str | None) -> str | None:
    """Who signed off: the file's reviewer, or --reviewer; never two different people."""
    if given is not None and (not given.startswith("human:") or len(given) <= len("human:")):
        typer.echo("✗ --reviewer names a person: human:<id>", err=True)
        return None
    if in_file is not None and given is not None and in_file != given:
        typer.echo(f"✗ the file says {in_file} signed these off, not {given}", err=True)
        return None
    who = in_file or given
    if who is None:
        typer.echo("✗ the file does not say who signed off: give --reviewer human:<id>", err=True)
    return who
