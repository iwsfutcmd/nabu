"""The `nabu` command line: `build` compiles courses into bundles and `lints` lists the compiler's
checks; the other commands write or check what courses are made of (readings, forms, gates, composed
sentences, audio, corrections, sign-offs, references, speech scoring). `uv run nabu --help` lists
them all."""

from __future__ import annotations

import json
import os
from collections.abc import Iterator
from enum import StrEnum
from pathlib import Path
from typing import Annotated, Any

import typer
from pydantic import BaseModel, ValidationError

from nabu import __version__, yamlio
from nabu.paths import PROFILES, REPO
from nabu.profiles import read_profile
from nabu.schema import OrthographyProfile, TaggedText

app = typer.Typer(no_args_is_help=True, add_completion=False)


def _register_audio() -> None:
    from nabu.audio.cli import app as audio_app

    app.add_typer(audio_app, name="audio")


_register_audio()


def _register_ai() -> None:
    from nabu.ai.cli import author_app, reports_app

    app.add_typer(reports_app, name="reports")
    app.add_typer(author_app, name="author")


def _register_corrections() -> None:
    from nabu.corrections.cli import app as corrections_app

    app.add_typer(corrections_app, name="corrections")


_register_corrections()


def _register_review() -> None:
    from nabu.review.cli import app as review_app

    app.add_typer(review_app, name="review")


_register_review()


def _register_refs() -> None:
    from nabu.refs.cli import app as refs_app

    app.add_typer(refs_app, name="refs")


_register_refs()


def _register_speech() -> None:
    from nabu.speech.cli import app as speech_app

    app.add_typer(speech_app, name="speech")


_register_ai()
_register_speech()


def _register_gates() -> None:
    from nabu.gates_cli import app as gates_app

    app.add_typer(gates_app, name="gates")


_register_gates()


class Kind(StrEnum):
    auto = "auto"
    profile = "profile"
    tagged_text = "tagged-text"


def load_document(path: Path) -> Any:
    text = path.read_text(encoding="utf-8")
    return json.loads(text) if path.suffix == ".json" else yamlio.load(text)


def model_for(kind: Kind, data: Any) -> type[BaseModel]:
    if kind is Kind.profile:
        return OrthographyProfile
    if kind is Kind.tagged_text:
        return TaggedText
    return TaggedText if isinstance(data, dict) and "tokens" in data else OrthographyProfile


@app.command()
def validate(
    files: Annotated[list[Path], typer.Argument(exists=True, dir_okay=False)],
    kind: Annotated[Kind, typer.Option(help="Document type; auto-detected by default.")] = (
        Kind.auto
    ),
) -> None:
    """Validate YAML or JSON documents against the generated models."""
    failed = 0
    for path in files:
        data = load_document(path)
        if path.resolve().parent == PROFILES:  # one half of a profile (ADR 0193): checked whole
            data = read_profile(str(data["id"]))
        model = model_for(kind, data)
        try:
            model.model_validate(data)
        except ValidationError as error:
            failed += 1
            typer.echo(f"✗ {path} ({model.__name__})\n{error}", err=True)
        else:
            typer.echo(f"✓ {path} ({model.__name__})")
    raise typer.Exit(code=1 if failed else 0)


def _course_paths(paths: list[Path]) -> list[Path]:
    """Each path is a course (directory or YAML file) or a directory of course directories."""
    out: list[Path] = []
    for path in paths:
        if path.is_dir() and not (path / "course.yaml").is_file():
            out += sorted(p.parent for p in path.glob("*/course.yaml"))
        else:
            out.append(path)
    return out


@app.command()
def build(
    courses: Annotated[
        list[Path],
        typer.Argument(
            exists=True,
            help="Course directories or course YAML files, or a directory of courses (courses/).",
        ),
    ],
    out: Annotated[
        Path, typer.Option(help="Output root; each bundle goes to <out>/<course-id>.")
    ] = Path("dist"),
    strict: Annotated[bool, typer.Option(help="Fail on warnings too.")] = False,
    check: Annotated[bool, typer.Option(help="Lint only; write nothing.")] = False,
    release: Annotated[
        bool,
        typer.Option(
            help="A release build (ADR 0073): only reviewed content. Demo bundles keep drafts."
        ),
    ] = False,
    force: Annotated[
        bool,
        typer.Option(
            help="Build every course, even one whose bundle in --out was built from the same "
            "inputs (ADR 0178)."
        ),
    ] = False,
    keep_compiled: Annotated[
        Path | None,
        typer.Option(
            help="Also keep each course's compile in this folder, for the pipeline's tests "
            "(compiler/saved.py). A course is built again where its kept compile is out of date."
        ),
    ] = None,
    jobs: Annotated[
        int,
        typer.Option(
            help="Courses compiled side by side, each in a process of its own "
            "(compiler/batch.py); 0: one a CPU core.",
            min=0,
        ),
    ] = 0,
) -> None:
    """Compile courses into content-addressed bundles (gameplan §7.5). A course whose bundle in
    --out was built from the same inputs is left as it is (ADR 0178: compiler/stamp.py)."""
    from nabu.compiler import saved, stamp
    from nabu.compiler.batch import Options
    from nabu.compiler.build import lexicons_dir
    from nabu.compiler.package import canonical

    paths = _course_paths(courses)
    if not paths:
        typer.echo("✗ no courses found", err=True)
        raise typer.Exit(code=1)
    failed = False
    index: list[dict[str, Any]] = []
    digests: dict[Path, str | None] = {}
    if not check:
        for course in paths:
            if course.is_dir():
                digests[course] = stamp.course_digest(
                    course, lexicons_dir(course / "course.yaml"), release=release
                )
    built: set[str] = set()
    pending: list[Path] = []
    for course in paths:
        digest = digests.get(course)
        course_id = course.name
        keep = keep_compiled if not release else None
        if (
            not check
            and not force
            and stamp.is_current(out / course_id, digest)
            and (keep is None or saved.is_current(keep, course_id, saved.digest_of(course)))
        ):
            manifest = json.loads((out / course_id / "manifest.json").read_text(encoding="utf-8"))
            typer.echo(f"· {course_id} → {manifest['id']} (inputs unchanged; --force builds it)")
            index.append(_index_entry(course_id, manifest))
            built.add(course_id)
        else:
            pending.append(course)
    if not pending:
        _write_index(out, index, failed=failed, many=len(paths) > 1, canonical=canonical)
        _prune(out, courses, built)
        raise typer.Exit(code=0)
    options = Options(
        out=out, strict=strict, check=check, release=release, keep_compiled=keep_compiled
    )
    workers = min(jobs or os.cpu_count() or 1, len(pending))
    for outcome in _build_pending(pending, digests, options, workers):
        for text, err in outcome.lines:
            typer.echo(text, err=err)
        failed = failed or outcome.failed
        if outcome.built is not None and outcome.manifest is not None:
            index.append(_index_entry(outcome.built, outcome.manifest))
            built.add(outcome.built)
    _write_index(out, index, failed=failed, many=len(paths) > 1, canonical=canonical)
    if not failed and not check:
        _prune(out, courses, built)
    raise typer.Exit(code=1 if failed else 0)


def _build_pending(
    pending: list[Path], digests: dict[Path, str | None], options: Any, workers: int
) -> Iterator[Any]:
    """Each pending course's build (compiler/batch.py `Outcome`), in course order: in this process
    where one worker builds, else in `workers` processes of their own, the largest courses first."""
    from nabu.compiler.batch import build_course, build_in_worker, cost

    if workers <= 1:
        from nabu.analyzers import analyzers_by_tool
        from nabu.compiler import load_profiles
        from nabu.corecli import CoreCli

        profiles = load_profiles()
        analyzers = analyzers_by_tool()
        with CoreCli() as cli:
            for course in pending:
                yield build_course(course, digests.get(course), options, cli, profiles, analyzers)
        return
    import multiprocessing
    from concurrent.futures import ProcessPoolExecutor

    # spawn: a worker starts clean, with no core-cli or open pipe of this process's.
    context = multiprocessing.get_context("spawn")
    with ProcessPoolExecutor(max_workers=workers, mp_context=context) as pool:
        largest_first = sorted(pending, key=cost, reverse=True)
        futures = {
            c: pool.submit(build_in_worker, c, digests.get(c), options) for c in largest_first
        }
        for course in pending:
            yield futures[course].result()


def _index_entry(course_id: str, manifest: dict[str, Any]) -> dict[str, Any]:
    return {
        "id": course_id,
        "target": manifest["target"],
        "orthographies": manifest["orthographies"],
        "support": manifest["support"],
        # A list of courses names each before loading it (ADR 0109).
        **({"names": manifest["names"]} if "names" in manifest else {}),
        "manifest": f"{course_id}/manifest.json",
        "bundle": manifest["id"],
    }


def _write_index(
    out: Path, index: list[dict[str, Any]], *, failed: bool, many: bool, canonical: Any
) -> None:
    if index and not failed and many:
        # The courses a client can offer, for a directory of bundles (apps/web/public/bundles).
        entries = sorted(index, key=lambda c: c["id"])
        (out / "index.json").write_bytes(canonical({"courses": entries}))


def _prune(out: Path, courses: list[Path], built: set[str]) -> None:
    """Where a directory of courses was built, takes out of --out the bundles of courses it no
    longer holds (a course removed or renamed): bundles are no longer committed (ADR 0178), so an
    old one would otherwise stay in a builder's folder and its cache."""
    import shutil

    if not any(p.is_dir() and not (p / "course.yaml").is_file() for p in courses):
        return
    if not out.is_dir():
        return
    for folder in sorted(out.iterdir()):
        if folder.is_dir() and folder.name not in built and (folder / "manifest.json").is_file():
            typer.echo(f"- {folder.name} (no such course any more: its bundle is removed)")
            shutil.rmtree(folder)


@app.command()
def lints() -> None:
    """List every compiler lint: id, severity, stage and what it catches (gameplan §7.5)."""
    from nabu.compiler import LINTS

    for lint in LINTS.values():
        typer.echo(f"{lint.id:34} {lint.severity:8} stage {lint.stage}  {lint.description}")


@app.command("tiberian")
def tiberian_reading(
    words: Annotated[
        list[str],
        typer.Argument(
            help="Pointed Biblical Hebrew, with the cantillation accents where you have them "
            "(WLC); words joined by maqaf are read as one stress unit. Keep a verse's sof pasuq "
            "(׃) on its last word: that word's meteg sign is then silluq."
        ),
    ],
) -> None:
    """The Tiberian reading of pointed words, as the hbo course pins them (ADR 0082): the word as
    the course writes it, its reading and its IPA."""
    from nabu.corecli import CoreCli
    from nabu.schemes import plugins, scheme

    found = plugins("tiberian")
    bound = scheme("tiberian").bound
    assert found.drafted is not None and found.ipa is not None and bound is not None
    with CoreCli() as cli:
        for argument in words:
            parts = argument.strip().split(bound.before)
            for k, word in enumerate(parts):
                reading = found.drafted(
                    word, k < len(parts) - 1
                )  # a final \u05c3 makes it verse-final
                shown = cli.result("normalize", profile="hbo-Hebr/tiberian", text=word)
                typer.echo(f"{shown}\t{reading}\t{found.ipa(reading)}")


@app.command("attic")
def attic_reading(
    readings: Annotated[
        list[str],
        typer.Argument(
            help="Attic Greek words as the grc course pins their readings: polytonic, every α, ι "
            "and υ outside a diphthong marked long (ᾱ) or short (ᾰ) unless a circumflex or an iota "
            "subscript makes it long."
        ),
    ],
) -> None:
    """How the grc voices say a reading (ADR 0087): its written form, its IPA (CGCG §1.15) and the
    phonemes a Piper voice takes, or why it cannot be said (an unmarked length)."""
    from nabu.rewriting import RewriteError
    from nabu.schemes import plugins

    found = plugins("attic")
    assert found.spelling is not None and found.ipa is not None and found.piper is not None
    failed = False
    for reading in readings:
        try:
            typer.echo(f"{found.spelling(reading)}\t{found.ipa(reading)}\t{found.piper(reading)}")
        except RewriteError as e:
            typer.echo(str(e), err=True)
            failed = True
    if failed:
        raise typer.Exit(1)


@app.command("sitelen-pona")
def sitelen_pona_command(
    sentences: Annotated[list[str], typer.Argument(help="Toki Pona in sitelen Lasina.")],
    name: Annotated[
        list[str] | None,
        typer.Option(
            "--name",
            help="A name and the words whose first letters spell it in a cartouche: "
            "'Sonja=sona olin nasin jan a'. Repeat for several.",
        ),
    ] = None,
    escaped: Annotated[
        bool, typer.Option("--escaped", help="Print \\U escapes, as course YAML keeps them.")
    ] = False,
) -> None:
    """Sitelen Lasina in sitelen pona, as the tok course pins it (ADR 0086): UCSUR logographs,
    words run together, sentences a space apart, names in cartouches."""
    from nabu import sitelen_pona

    names = dict(n.split("=", 1) for n in name or [])
    for sentence in sentences:
        try:
            out = sitelen_pona.to_sitelen_pona(sentence, names)
        except sitelen_pona.SitelenPonaError as e:
            raise typer.BadParameter(str(e)) from e
        typer.echo(out.encode("unicode_escape").decode("ascii") if escaped else out)


@app.command("jyutping")
def jyutping_command(
    course: Annotated[Path, typer.Argument(exists=True, help="The Cantonese course directory.")],
    check: Annotated[
        bool, typer.Option("--check", help="Change nothing; fail if a unit is not up to date.")
    ] = False,
) -> None:
    """Write the Cantonese course's Jyutping orthography from its characters (ADR 0126).

    Every Hant form gets a yue-Latn/jyutping form from its tokens' pinned readings, every
    spelling in the lexicon and every character name its Jyutping, every accept set its Jyutping
    alternatives, and (where the language declares a notation) every lexeme its lexical form, each
    character followed by its syllable. Readings taken from PyCantonese or chosen among the
    course's are listed for a person to check.
    """
    from nabu import jyutping

    try:
        files = jyutping.rewrite_course(course)
    except ValueError as e:
        typer.echo(f"✗ {course}: {e}", err=True)
        raise typer.Exit(code=1) from e
    stale: list[str] = []
    report: list[str] = []
    for done in files:
        report += [f"{done.path.name}: {u}" for u in done.unsure]
        if done.new != done.old:
            stale.append(done.path.name)
            if not check:
                done.path.write_text(done.new, encoding="utf-8")
    for line in sorted(set(report)):
        typer.echo(f"  ? {line}")
    if check and stale:
        typer.echo(f"✗ not up to date: {', '.join(stale)} (run `nabu jyutping {course}`)", err=True)
        raise typer.Exit(code=1)
    verb = "up to date" if not stale else f"written: {', '.join(stale)}"
    typer.echo(f"✓ Jyutping {verb}; {len(set(report))} readings to check")


@app.command("readings")
def readings_command(
    course: Annotated[Path, typer.Argument(exists=True, help="A course directory.")],
    scheme: Annotated[
        str, typer.Option("--scheme", help="The reading scheme to pin (persian-transcription).")
    ],
    check: Annotated[
        bool, typer.Option("--check", help="Change nothing; fail if a unit is not up to date.")
    ] = False,
    fill: Annotated[
        bool,
        typer.Option(
            "--fill",
            help="Only tokens with no reading yet, as the scheme's `stressed` plug-in reads them.",
        ),
    ] = False,
) -> None:
    """Pin every token's reading in a scheme spelled from its lexical form (fa's transcription).

    The scheme's `latin` orthography states `spell`: each token of an orthography showing the
    scheme as a reading layer gets, in its `readings`, what that orthography spells from the form
    the rules give the token (the compiler's token check; core-cli spells it). After a change to a
    form, a rule or the spelling, run it again: the compiler reports a stale one (`form.reading`).

    `--fill` (a scheme with a `stressed` plug-in: hbo's tiberian, #341): each token with no reading
    in the scheme yet gets one read off its written word, its stress where the rules put it
    (core-cli `stress-from-end` on the token's form); a pinned reading is kept, and a token in a
    context of its own (pause, nesiga) is left to the text. Run it after `nabu gates build`, then
    review.
    """
    from nabu.analyzers import analyzers_by_tool
    from nabu.compiler import compile_course, load_profiles
    from nabu.corecli import CoreCli
    from nabu.transcribe import rewrite_course

    profiles = load_profiles()
    # Compiled without the scheme's layer: a token with no reading in it yet is no error there.
    without = {
        orth: p.model_copy(
            update={
                "annotations": [
                    a
                    for a in p.annotations or []
                    if not (a.kind == "reading" and str(a.scheme) == scheme)
                ]
                or None
            }
        )
        for orth, p in profiles.items()
    }
    with CoreCli() as cli:
        diags, compiled = compile_course(course, cli, without, analyzers_by_tool(), audio=False)
        if compiled is None or compiled.tokens is None:
            for d in diags.sorted():
                typer.echo(d.format(), err=True)
            typer.echo(f"✗ {course} does not compile, or its language has no rules", err=True)
            raise typer.Exit(code=1)
        try:
            files = rewrite_course(course, scheme, compiled.tokens, profiles, cli, fill)
        except ValueError as e:
            typer.echo(f"✗ {course}: {e}", err=True)
            raise typer.Exit(code=1) from e
    stale: list[str] = []
    for done in files:
        for line in done.skipped:
            typer.echo(f"  ? {line}")
        if done.new != done.old:
            stale.append(done.path.name)
            if not check:
                done.path.write_text(done.new, encoding="utf-8")
    if check and stale:
        typer.echo(
            f"✗ not up to date: {', '.join(stale)} "
            f"(run `nabu readings {course} --scheme {scheme}`)",
            err=True,
        )
        raise typer.Exit(code=1)
    verb = "up to date" if not stale else f"written: {', '.join(stale)}"
    typer.echo(f"✓ {scheme} readings {verb}")


@app.command("projections")
def projections_command(
    course: Annotated[Path, typer.Argument(exists=True, help="A course directory.")],
) -> None:
    """What the profiles' and schemes' statements leave to learn of a course's words (ADR 0148).

    Per orthography whose words a spelling card can ask (a sound read off the spelling, or
    homophone characters): how many of the course's words have another spelling the card may
    offer, with examples. Per scheme that relates its readings to an
    orthography of the course: the tokens whose pinned reading it cannot relate to their spelling,
    by item (the review list).
    """
    from nabu.analyzers import analyzers_by_tool
    from nabu.compiler import compile_course, load_profiles
    from nabu.corecli import CoreCli
    from nabu.projections import format_report, report

    profiles = load_profiles()
    with CoreCli() as cli:
        diags, compiled = compile_course(
            course, cli, profiles, analyzers_by_tool(), audio=False, mending=True
        )
        if compiled is None:
            for d in diags.sorted():
                typer.echo(d.format(), err=True)
            typer.echo(f"✗ {course} does not compile", err=True)
            raise typer.Exit(code=1)
        result = report(compiled.content, compiled.units, compiled.orthographies, profiles, cli)
    for line in format_report(result):
        typer.echo(line)


@app.command("forms")
def forms_command(
    course: Annotated[
        str, typer.Argument(help="A course directory; or `prune`, then a lexicon's folder.")
    ],
    lexicon: Annotated[
        Path | None,
        typer.Argument(
            help="With `prune`: the language's folder (../packages/katantra/languages/apc)."
        ),
    ] = None,
    paradigm: Annotated[
        str | None,
        typer.Option(help="A lexeme: print its cells as the rules give them, and nothing else."),
    ] = None,
) -> None:
    """Each lexeme's lexical form and what each orthography spells from it, then the course's
    tokens against the rules (docs/rules-design.md, stages 1 and 2): the review lists.

    Every lexeme of the course's lexicon with its stored form and, per orthography and layer whose
    profile states `spell`, the spelling @nabu/core writes and whether it (or a free alternative)
    is the lexicon's first spelling there, or the course's vocalization of it; mismatches are the
    warnings `form.projection`. Counts: forms stored, spellings checked, verbs skipped, mismatches,
    lexemes with no form. Then, for a language with realisation rules, the token report: tokens
    checked, given exactly, given by a pinned or listed form, unaccounted (the errors
    `form.unaccounted`, grouped by lexeme and cell with their items), and the unaccounted the
    rules give nothing for, by reason. `--paradigm <lexeme>`: the lexeme's cells (those the
    course's tokens choose on its part of speech) as the rules give them, spelled in each
    orthography, beside what the course writes.

    `nabu forms prune ../packages/katantra/languages/<lang>` removes each pinned form that pins
    spellings only and whose cell the rules give in every spelling it pins (stage 3), with targeted
    edits, and lists what it removed and the pinned forms it kept (rule debt); then each spelling an
    entry stores that its form gives.
    """
    from nabu.analyzers import analyzers_by_tool
    from nabu.compiler import compile_course, load_profiles
    from nabu.corecli import CoreCli
    from nabu.forms import format_report, format_tokens
    from nabu.forms import paradigm as paradigm_of

    profiles = load_profiles()
    if course == "prune":
        from nabu.forms import prune

        if lexicon is None or not (lexicon / "lexemes.yaml").is_file():
            typer.echo(
                "✗ prune needs a lexicon's folder (../packages/katantra/languages/apc)", err=True
            )
            raise typer.Exit(code=1)
        with CoreCli() as cli:
            try:
                removed, kept = prune(lexicon, profiles, cli)
            except ValueError as e:
                typer.echo(f"✗ {e}", err=True)
                raise typer.Exit(code=1) from e
        for k in removed:
            typer.echo(f"removed {k}")
        for k in kept:
            typer.echo(f"kept {k}")
        typer.echo(f"✓ {lexicon}: {len(removed)} pinned forms removed, {len(kept)} kept")
        from nabu.forms import prune_spellings

        with CoreCli() as cli:
            try:
                gone, left = prune_spellings(lexicon, profiles, cli)
            except ValueError as e:
                typer.echo(f"✗ {e}", err=True)
                raise typer.Exit(code=1) from e
        for k in left:
            typer.echo(f"kept {k}: its spelling is not on one line of `spelled`; edit it by hand")
        typer.echo(f"✓ {lexicon}: {len(gone)} spellings its forms give removed")
        return
    path = Path(course)
    if not path.is_dir():
        typer.echo(f"✗ {course} is not a course directory", err=True)
        raise typer.Exit(code=1)
    with CoreCli() as cli:
        diags, compiled = compile_course(path, cli, profiles, analyzers_by_tool(), audio=False)
        if compiled is None or compiled.forms is None:
            for d in diags.sorted():
                typer.echo(d.format(), err=True)
            typer.echo(f"✗ {course} does not compile", err=True)
            raise typer.Exit(code=1)
        if paradigm is not None:
            if compiled.tokens is None:
                typer.echo(f"✗ {course}: its language has no realisation rules", err=True)
                raise typer.Exit(code=1)
            for line in paradigm_of(
                compiled.tokens, paradigm, profiles, compiled.orthographies, cli
            ):
                typer.echo(line)
            return
    for line in format_report(compiled.forms):
        typer.echo(line)
    if compiled.tokens is not None:
        for line in format_tokens(compiled.tokens):
            typer.echo(line)


@app.command("atoms")
def atoms_command(
    course: Annotated[Path, typer.Argument(exists=True, help="A course directory.")],
    json_out: Annotated[
        Path | None, typer.Option("--json", help="Also write the report as JSON here.")
    ] = None,
) -> None:
    """What is taught (ADR 0172, step 1): the course's atoms and their hosts, per track.

    An atom is an allomorph of a lexeme that has several to choose among, a branch of a
    realisation or rewrite rule, or a `spell` rule where another rule would take the same text;
    core names them and says which each token took. For each: the lesson words written taking it,
    the story words, and the lexemes the track introduces whose paradigm takes it (askable), as
    written/stories/askable per track, `!` where a track writes it on fewer than two words. Then
    the alternations stated alike on three or more lexemes. Last the rules of phrases (agreement,
    government, order: nabu.phrases): the pairs of words that show each in the track's lessons
    and stories, the new ones its gate sentences hold, and what those lack to establish it. Reports
    only: nothing is changed."""
    import json

    from nabu import phrases
    from nabu.analyzers import analyzers_by_tool
    from nabu.atoms import format_report, report, scheme_relations, summary
    from nabu.compiler import compile_course, load_profiles
    from nabu.corecli import CoreCli
    from nabu.heads import find, place

    profiles = load_profiles()
    with CoreCli() as cli:
        diags, compiled = compile_course(course, cli, profiles, analyzers_by_tool(), audio=False)
        if compiled is None or compiled.tokens is None:
            for d in diags.sorted():
                typer.echo(d.format(), err=True)
            typer.echo(f"✗ {course}: does not compile, or its language has no rules", err=True)
            raise typer.Exit(code=1)
        schemes, answers = scheme_relations()
        result = report(
            course.name, compiled.tokens, compiled.units, compiled.lexicon, cli, schemes, answers
        )
        found = compiled.heads or find(compiled.tokens, compiled.orthographies[0], cli)
        of_phrases = phrases.count(
            course.name,
            compiled.tokens,
            compiled.units,
            place(compiled.tokens, found, cli),
            cli,
        )
    for line in [*format_report(result), *phrases.format_report(of_phrases)]:
        typer.echo(line)
    if json_out is not None:
        data = {**summary(result), "phrases": phrases.summary(of_phrases)}
        json_out.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")


@app.command("heads")
def heads_command(
    course: Annotated[Path, typer.Argument(exists=True, help="A course directory.")],
) -> None:
    """The heads the merge finds for the course's words (core `findHeads`, over language.yaml's
    `phrase`): each word attached onto another where the two, merged, are what the form writes and
    the head marks the word (chg's verb its subject's person), and the words left unsettled (two
    heads would take them). Then the articles, adjectives and prepositions, which agree with their
    noun and prove nothing by it, by their place beside it, and those it leaves open
    (`placeHeads`). In the course's first orthography; nothing for a language that states
    no `phrase`. The review list composed sentences stand on."""
    from nabu.analyzers import analyzers_by_tool
    from nabu.compiler import compile_course, load_profiles
    from nabu.corecli import CoreCli
    from nabu.heads import find, format_report, place

    profiles = load_profiles()
    with CoreCli() as cli:
        diags, compiled = compile_course(course, cli, profiles, analyzers_by_tool(), audio=False)
        if compiled is None or compiled.tokens is None:
            for d in diags.sorted():
                typer.echo(d.format(), err=True)
            typer.echo(f"✗ {course} does not compile, or its language has no rules", err=True)
            raise typer.Exit(code=1)
        if not compiled.tokens.lang.declared.phrase:
            typer.echo(f"{course}: its language states no `phrase`")
            return
        forms = find(compiled.tokens, compiled.orthographies[0], cli)
        forms = place(compiled.tokens, forms, cli)
    for line in format_report(forms):
        typer.echo(line)


@app.command("compose")
def compose_command(
    course: Annotated[Path, typer.Argument(exists=True, help="A course directory.")],
) -> None:
    """Sentences composed from the course's own (recombination, step 2): each sentence whose
    subject the merge finds (`nabu heads`) with every lexeme that may stand in its place, and each
    word of a part of speech the course lists (`lexicalSwaps`) with the lexemes it takes, its head
    made again by the merge across words and each changed word spelled by core. Each is listed with
    the lexemes it needs that the course has not taught at the sentence's place. In the course's
    first orthography; story lines are left as they are. Nothing is written. Last, for each
    orthography, how many lines core refuses as they are written, and why (#560: a relation no
    phrase role states): the composer passes over those."""
    from nabu.analyzers import analyzers_by_tool
    from nabu.compiler import compile_course, load_profiles
    from nabu.compose import compose, format_report, refusals
    from nabu.corecli import CoreCli
    from nabu.heads import find

    profiles = load_profiles()
    with CoreCli() as cli:
        diags, compiled = compile_course(course, cli, profiles, analyzers_by_tool(), audio=False)
        if compiled is None or compiled.tokens is None:
            for d in diags.sorted():
                typer.echo(d.format(), err=True)
            typer.echo(f"✗ {course} does not compile, or its language has no rules", err=True)
            raise typer.Exit(code=1)
        orth = compiled.orthographies[0]
        forms = {o: find(compiled.tokens, o, cli) for o in compiled.orthographies}
        made = compose(
            compiled.tokens,
            compiled.units,
            compiled.lexicon,
            orth,
            profiles,
            cli,
            forms=forms[orth],
            lexical=compiled.course.lexicalSwaps,
            written=compiled.written,
            pointed=compiled.pointed,
        )
        passed = [(o, refusals(compiled.tokens, forms[o], cli)) for o in compiled.orthographies]
    for line in format_report(made):
        typer.echo(line)
    for o, lines in passed:
        typer.echo(f"{o}: {lines[0]}")
        for line in lines[1:]:
            typer.echo(line)


@app.command("texts")
def texts_command(
    courses: Annotated[list[Path], typer.Argument(exists=True, help="Course directories.")],
) -> None:
    """Writes each course's sentences and story lines, with what their words are made of, into
    Katantra's own test texts (packages/katantra/texts/<language>/nabu.txt). Then, there: `npm run
    texts -- --write`, which finds their heads, and read the change."""
    from nabu.analyzers import analyzers_by_tool
    from nabu.compiler import compile_course, load_profiles
    from nabu.corecli import CoreCli
    from nabu.texts import file_of, written

    profiles = load_profiles()
    with CoreCli() as cli:
        for course in courses:
            _, compiled = compile_course(course, cli, profiles, analyzers_by_tool(), audio=False)
            if compiled is None or compiled.tokens is None:
                typer.echo(f"✗ {course} does not compile, or its language has no rules", err=True)
                raise typer.Exit(code=1)
            out = file_of(compiled.tokens)
            out.parent.mkdir(parents=True, exist_ok=True)
            out.write_text(written(compiled.tokens, course.resolve()), encoding="utf-8")
            typer.echo(f"✓ {out}")


@app.command("variants")
def variants_command(
    course: Annotated[Path, typer.Argument(exists=True, help="A course directory.")],
    write: Annotated[
        bool, typer.Option("--write", help="Add them to the reverse sets in place.")
    ] = False,
) -> None:
    """Each sentence's variants by the subject rules (language.yaml `drop` and `unmarked`: the
    subject left out, an ending left unmarked; ADR 0085) that its reverse set does not take, as
    the compiler finds them (`grading.variant-missing`). With --write, each is added to its
    reverse set as a line of its own; the rest of the file is left as it is."""
    from nabu.analyzers import analyzers_by_tool
    from nabu.compiler import compile_course, load_profiles
    from nabu.compose import add_to_reverse
    from nabu.corecli import CoreCli

    profiles = load_profiles()
    with CoreCli() as cli:
        diags, compiled = compile_course(
            course, cli, profiles, analyzers_by_tool(), audio=False, mending=True
        )
        if compiled is None:
            for d in diags.sorted():
                typer.echo(d.format(), err=True)
            typer.echo(f"✗ {course} does not compile", err=True)
            raise typer.Exit(code=1)
    root = course.resolve().parent
    by_file: dict[Path, list[tuple[int, list[str]]]] = {}
    for (item, orth), (loc, texts) in sorted(compiled.variants_missing.items()):
        typer.echo(f"{loc.file}:{loc.line}: {item} ({orth}): {' | '.join(texts)}")
        by_file.setdefault(root / loc.file, []).append((loc.line, texts))
    if write:
        for path, edits in by_file.items():
            text = path.read_text(encoding="utf-8")
            for line, texts in sorted(edits, reverse=True):
                text = add_to_reverse(text, line, texts)
            path.write_text(text, encoding="utf-8")
    count = sum(len(t) for _, t in compiled.variants_missing.values())
    verb = "added" if write else "missing"
    typer.echo(f"{count} variants {verb} in {len(compiled.variants_missing)} sentences")


@app.command("parity")
def parity_command(
    courses: Annotated[
        list[Path] | None,
        typer.Argument(
            exists=True,
            help="Course directories, or a directory of courses; default: every course.",
        ),
    ] = None,
    write: Annotated[
        bool,
        typer.Option(
            "--write",
            help="Write the reports into the record (docs/parity/record.json), replacing"
            " those courses'.",
        ),
    ] = False,
) -> None:
    """Each course against chg's level (issue #31, epic #30): its stages R (rules ready for
    gates), P (the phrase merge), C (composed sentences), G (gate pools) and T (tracks), with
    their numbers, read off the compiler's own work (nabu.parity). With --write the record,
    docs/parity/record.json, takes them: the test (tests/test_parity.py) fails while a course's
    report differs from it. Each course compiles; all fifteen take some minutes."""
    from nabu.analyzers import analyzers_by_tool
    from nabu.compiler import compile_course, load_profiles
    from nabu.corecli import CoreCli
    from nabu.parity import RECORD, format_report, parity, read_record, write_record

    paths = _course_paths(courses or [REPO / "courses"])
    profiles = load_profiles()
    analyzers = analyzers_by_tool()
    reports: dict[str, Any] = {}
    failed = False
    with CoreCli() as cli:
        for course in paths:
            diags, compiled = compile_course(course, cli, profiles, analyzers, audio=False)
            if compiled is None:
                for d in diags.sorted():
                    typer.echo(d.format(), err=True)
                typer.echo(f"✗ {course} does not compile", err=True)
                failed = True
                continue
            reports[compiled.course.id] = parity(compiled, diags, cli)
            for line in format_report(compiled.course.id, reports[compiled.course.id]):
                typer.echo(line)
    if write:
        if failed:
            typer.echo("✗ the record is left as it is: a course does not compile", err=True)
        else:
            write_record({**read_record(), **reports})
            typer.echo(f"✓ {RECORD.relative_to(REPO)}: {', '.join(sorted(reports))}")
    raise typer.Exit(code=1 if failed else 0)


@app.command("calibration")
def calibration_command(
    events: Annotated[
        list[Path], typer.Argument(help="JSONL learner-event logs.", exists=True, dir_okay=False)
    ],
    bins: Annotated[int, typer.Option(min=2, help="Number of equal-width probability bins.")] = 10,
    by: Annotated[str, typer.Option(help="Also split by: none, template or course.")] = "none",
) -> None:
    """Shadow-mode calibration of the performance model (§9.3): predicted vs observed."""
    from nabu.analytics.calibration import GroupBy, calibration, format_report

    reports = calibration(events, bins=bins, group_by=GroupBy(by))
    if not reports:
        typer.echo("no first tries with a logged prediction")
        raise typer.Exit(1)
    typer.echo("\n\n".join(format_report(r) for r in reports))


@app.command("import-librelingo")
def import_librelingo(
    source: Annotated[
        Path, typer.Argument(exists=True, file_okay=False, help="LibreLingo course directory.")
    ],
    out: Annotated[Path, typer.Option(help="Output course directory.")],
    course_id: Annotated[str, typer.Option(help="Nabu course id.")],
    orthography: Annotated[str, typer.Option(help="Target orthography id, e.g. es-Latn/standard.")],
) -> None:
    """Import a LibreLingo YAML course as Nabu draft sources (best effort, §7.7)."""
    from nabu.importers.librelingo import import_course, write

    imported = import_course(source, course_id, orthography)
    write(imported, out)
    typer.echo(f"wrote {out} ({len(imported.units)} units)")


fonts_app = typer.Typer(
    no_args_is_help=True, help="Derived fonts (ADR 0151): built from the font manifest."
)
app.add_typer(fonts_app, name="fonts")


@fonts_app.command("build")
def fonts_build(
    force: Annotated[
        bool, typer.Option(help="Build every font, even one already up to date.")
    ] = False,
) -> None:
    """Build packages/ui/src/fonts/built from the font manifest, checking every sha256."""
    from nabu.fonts import FontError, build, load_manifest

    try:
        for b in build(load_manifest(), force=force):
            typer.echo(f"{'kept' if b.kept else 'wrote'} {b.path.relative_to(REPO)}")
    except FontError as e:
        typer.echo(f"error: {e}", err=True)
        raise typer.Exit(1) from e


@fonts_app.command("check")
def fonts_check() -> None:
    """Fail unless every font in the manifest is built and matches its sha256 (no network)."""
    from nabu.fonts import load_manifest, up_to_date

    stale = [f.id for f in load_manifest() if not up_to_date(f)]
    if stale:
        typer.echo(f"not built or stale: {', '.join(stale)} (run `pnpm fonts`)", err=True)
        raise typer.Exit(1)
    typer.echo("every font is built")


@app.command()
def version() -> None:
    """Print the pipeline version."""
    typer.echo(__version__)
