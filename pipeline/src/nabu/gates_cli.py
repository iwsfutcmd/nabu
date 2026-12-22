"""`nabu gates …`: the gate pool (ADR 0173). `nabu gates <course>` (`measure`) says what each
track's pool must hold; `build` writes gate sentences from spec lines of lexemes (nabu.gate_builder,
issue #33); `unwrite` takes an author's gate sentences out again."""

from __future__ import annotations

from pathlib import Path
from typing import TYPE_CHECKING, Annotated, Any, cast

import typer
from typer.core import TyperGroup

from nabu import yamlio

if TYPE_CHECKING:
    from nabu.compiler.build import Compiled
    from nabu.compiler.diagnostics import Diagnostics
    from nabu.corecli import CoreCli
    from nabu.schema.models import OrthographyProfile


class _MeasureByDefault(TyperGroup):
    """`nabu gates <course>` is `nabu gates measure <course>`, as before the group."""

    def parse_args(self, ctx: Any, args: list[str]) -> list[str]:
        if args and args[0] not in self.commands and args[0] not in ("--help", "-h"):
            args = ["measure", *args]
        return super().parse_args(ctx, args)


app = typer.Typer(
    cls=_MeasureByDefault,
    no_args_is_help=True,
    add_completion=False,
    help="The gate pool (ADR 0173): what it must hold (`nabu gates <course>`), and its builder.",
)


def _compile(
    course: Path, cli: CoreCli, profiles: dict[str, OrthographyProfile], mending: bool = False
) -> tuple[Diagnostics, Compiled]:
    from nabu.analyzers import analyzers_by_tool
    from nabu.compiler import compile_course, saved

    # The compile `pnpm bundles` kept of a course of courses/ whose inputs are unchanged, but never
    # to mend: that one reads what was just written.
    kept = None if mending else saved.kept(course)
    if kept is not None:
        return kept
    diags, compiled = compile_course(
        course, cli, profiles, analyzers_by_tool(), audio=False, mending=mending
    )
    if compiled is None or compiled.tokens is None:
        for d in diags.sorted():
            typer.echo(d.format(), err=True)
        typer.echo(f"✗ {course}: does not compile, or its language has no rules", err=True)
        raise typer.Exit(code=1)
    return diags, compiled


@app.command("measure")
def measure_command(
    course: Annotated[Path, typer.Argument(exists=True, help="A course directory.")],
    verbose: Annotated[bool, typer.Option("--verbose", help="List each target.")] = False,
) -> None:
    """The gate (ADR 0173, step 1): per track, what its reserve pool of gate sentences must
    hold. Its targets are the rule atoms the track can teach (each with its new hosts: words its
    paradigms take the atom on that no lesson or story writes with it) and its lexemes' own
    atoms; the pool holds at least a sentence per target, direction and pass. Atoms with no new
    host, or one, are listed: the course needs words for them. Reports only."""
    from nabu.atoms import report, scheme_relations
    from nabu.compiler import load_profiles
    from nabu.corecli import CoreCli
    from nabu.gates import format_needs, measure

    with CoreCli() as cli:
        _, compiled = _compile(course, cli, load_profiles())
        assert compiled.tokens is not None
        schemes, answers = scheme_relations()
        result = report(
            course.name, compiled.tokens, compiled.units, compiled.lexicon, cli, schemes, answers
        )
    facets = (
        [str(getattr(f, "value", f)) for f in compiled.course.facets]
        if compiled.course.facets
        else None
    )
    needs = measure(result, compiled.lexicon, facets)
    for line in format_needs(needs, verbose):
        typer.echo(line)


def _sentence_at(path: Path, line: int) -> str | None:
    """The id of the sentence whose block holds `line` (1-based) of a unit file."""
    import re

    lines = path.read_text(encoding="utf-8").split("\n")
    for k in range(min(line, len(lines)) - 1, -1, -1):
        m = re.match(r"^- id: (\S+)$", lines[k])
        if m:
            return m.group(1)
        if lines[k] and not lines[k].startswith((" ", "-", "#")):
            return None
    return None


@app.command("build")
def build_command(
    course: Annotated[Path, typer.Argument(exists=True, help="A course directory.")],
    specs: Annotated[list[Path], typer.Argument(exists=True, help="Spec files, in order.")],
    author: Annotated[
        str | None,
        typer.Option("--author", help="Provenance of lines whose spec names none (llm:…)."),
    ] = None,
    at: Annotated[
        str,
        typer.Option(
            "--at",
            help="unit: a sentence goes on its unit's last lesson; node: on the node where the"
            " last thing it needs is first used.",
        ),
    ] = "unit",
    units: Annotated[
        list[str] | None,
        typer.Option("--unit", help="Only the sentences that go in these units (ids); repeatable."),
    ] = None,
    write: Annotated[
        bool,
        typer.Option(
            "--write",
            help="Write them into the units, take out what the compiler refuses and add the"
            " variants the phrase rules give.",
        ),
    ] = False,
    lessons: Annotated[
        bool,
        typer.Option(
            "--lessons",
            help="Write lesson sentences, not gates (no `gate: true`): a new word's first lines"
            " (a line naming its unit may use what that unit introduces), or an ending a track's"
            " lessons must write.",
        ),
    ] = False,
) -> None:
    """Gate sentences from spec lines of lexemes (nabu.gate_builder's docstring has the format):
    each word realised and spelled by core in every orthography (a word the course writes with
    the same lexemes copied as written), placed on its track where everything it needs is
    taught, `gate: true`, the author's provenance, status draft. Prints each; with --write writes
    them, compiles the course, takes out each sentence the compiler refuses (`gate.new-part`,
    `gate.seen`, any error at it) and adds the variants of `nabu variants`. Exits 1 if any line
    is refused."""
    from nabu import gate_builder as gb
    from nabu.atoms import report, scheme_relations
    from nabu.compiler import load_profiles
    from nabu.compose import add_to_reverse
    from nabu.corecli import CoreCli

    if at not in ("unit", "node"):
        raise typer.BadParameter("unit or node", param_hint="--at")
    if author is not None and not author.startswith(("llm:", "human:")):
        raise typer.BadParameter("llm:… or human:…", param_hint="--author")
    lines: list[gb.SpecLine] = []
    for spec in specs:
        try:
            lines += gb.parse_spec(spec.read_text(encoding="utf-8"))
        except gb.SpecError as e:
            typer.echo(f"✗ {spec}: {e}", err=True)
            raise typer.Exit(code=1) from None
    profiles = load_profiles()
    course = course.resolve()
    with CoreCli() as cli:
        _, compiled = _compile(course, cli, profiles)
        assert compiled.tokens is not None and compiled.lang is not None
        r = compiled.atoms
        if r is None:
            schemes, answers = scheme_relations()
            r = report(
                course.name,
                compiled.tokens,
                compiled.units,
                compiled.lexicon,
                cli,
                schemes,
                answers,
            )
        source = gb.read_course(course, compiled, profiles)
        words = gb.Words(cli, compiled.lang, profiles, source)
        result = gb.build(
            lines,
            source,
            words,
            gb.placing(compiled, r),
            compiled.lang,
            author,
            at,
            set(units) if units else None,
            lessons,
        )
        for b in result.built:
            texts = " | ".join(b.texts.values())
            typer.echo(f"{b.id} {b.unit} {b.sentence['node']}: {texts} | {b.spec.english}")
            for warning in b.warnings:
                typer.echo(f"  ! line {b.spec.line}: {warning}")
        for spec, problems in result.refused:
            typer.echo(f"✗ line {spec.line}: {'; '.join(problems)}", err=True)
        if not write or not result.built:
            typer.echo(f"{len(result.built)} built, {len(result.refused)} refused")
            if result.refused:
                raise typer.Exit(code=1)
            return
        written = gb.write(source, result.built)
        ours = {i for ids in written.values() for i in ids}
        try:
            diags, again = _compile(course, cli, profiles, mending=True)
        except typer.Exit:
            # The course no longer compiles at all (its diagnostics are printed): nothing says
            # which sentence broke it, so take out all this run wrote (issue #200).
            gb.unwrite(written, lambda s: str(s["id"]) not in ours, lessons)
            typer.echo(f"✗ the course stopped compiling: {len(ours)} taken out again", err=True)
            raise
    refused: dict[str, list[str]] = {}
    by_display = {str(f.relative_to(course.parent)): f for f in written}
    for d in diags.items:
        # A variant the phrase rules give is added below, not refused.
        if d.lint == "grading.variant-missing" or (
            d.severity != "error" and d.lint not in ("gate.new-part", "gate.seen")
        ):
            continue
        sid = d.message.split(" ", 1)[0]
        if sid not in ours:
            f = by_display.get(d.loc.file)
            found = _sentence_at(f, d.loc.line) if f is not None else None
            sid = found if found in ours else None
        if sid is not None:
            refused.setdefault(sid, []).append(d.format())
    # The variants the phrase rules give (`nabu variants --write`), for ours that stay.
    edits: dict[Path, list[tuple[int, list[str]]]] = {}
    for (item, _orth), (loc, texts) in sorted(again.variants_missing.items()):
        if item in ours and item not in refused:
            edits.setdefault(course.parent / loc.file, []).append((loc.line, texts))
    for path, changes in edits.items():
        text = path.read_text(encoding="utf-8")
        for line, texts in sorted(changes, reverse=True):
            text = add_to_reverse(text, line, texts)
        path.write_text(text, encoding="utf-8")
    if refused:
        gb.unwrite(written, lambda s: str(s["id"]) not in refused, lessons)
        for sid, why in refused.items():
            typer.echo(f"✗ {sid} taken out: {why[0]}", err=True)
    added = sum(len(t) for _, t in (c for cs in edits.values() for c in cs))
    typer.echo(
        f"{len(ours) - len(refused)} written, {len(refused) + len(result.refused)} refused,"
        f" {added} variants added"
    )
    if refused or result.refused:
        raise typer.Exit(code=1)


@app.command("unwrite")
def unwrite_command(
    course: Annotated[Path, typer.Argument(exists=True, help="A course directory.")],
    author: Annotated[str, typer.Option("--author", help="Whose gate sentences (llm:…).")],
    units: Annotated[
        list[str] | None, typer.Option("--unit", help="Only these units (ids); repeatable.")
    ] = None,
    track: Annotated[str | None, typer.Option("--track", help="Only this track's units.")] = None,
) -> None:
    """Take the gate sentences `author` wrote (`gate: true`, its provenance) out of the course's
    unit files, to write them again from their specs; the rest of each file is left as it is."""

    from nabu import gate_builder as gb

    course = course.resolve()
    files: list[Path] = []
    for t, f in gb.unit_files(course):
        if track is not None and t != track:
            continue
        if units:
            unit = cast(dict[str, Any], yamlio.load(f.read_text(encoding="utf-8")))
            if str(unit.get("id")) not in units:
                continue
        files.append(f)
    taken = gb.unwrite(files, gb.by_author(author))
    for f, ids in taken.items():
        typer.echo(f"{f.relative_to(course.parent)}: {len(ids)}")
    typer.echo(f"removed {sum(len(i) for i in taken.values())}")
