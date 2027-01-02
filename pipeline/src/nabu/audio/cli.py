"""`nabu audio`: synthesize, ingest and report a course's audio (gameplan §10)."""

from __future__ import annotations

import unicodedata
from collections import Counter
from collections.abc import Callable
from pathlib import Path
from typing import Annotated, Any

import typer

from nabu.audio.course import Item, Written
from nabu.audio.providers import Clip
from nabu.items import Content, iter_items
from nabu.schema.models import AudioVoice

app = typer.Typer(no_args_is_help=True, add_completion=False, help="A course's audio clips.")


def _heard(source: Any) -> str:
    """The orthography the course's clips say: its voices' (each reads one), else its first."""
    voices: list[AudioVoice] = list(source.audio.voices or []) if source.audio is not None else []
    return voices[0].orthography if voices else str(source.orthographies[0])


def phonemes_of(orthography: str) -> str:
    """The eSpeak NG voice whose phonemes stand for an orthography's spelling (ADR 0116): its
    profile's, or its language's, or the macrolanguage's (apc is read as ar)."""
    from nabu.audio import espeak
    from nabu.speech.setup import espeak_voice_of, profiles

    return espeak_voice_of(profiles()[orthography], espeak.has_voice)


def _compiled(course: Path) -> tuple[Path, Any, Content, Written]:
    from nabu.compiler import compile_course
    from nabu.corecli import CoreCli

    with CoreCli() as cli:
        diags, compiled = compile_course(course, cli, audio=False)
    if compiled is None:
        for d in diags.sorted():
            typer.echo(d.format(), err=True)
        typer.echo(f"✗ {course} does not compile", err=True)
        raise typer.Exit(code=1)
    course_dir = course if course.is_dir() else course.parent
    return course_dir, compiled.course, compiled.content, compiled.written


def round_trip_of(source: Any) -> Callable[[Item, Clip], dict[str, Any]] | None:
    """The round-trip check, by the recognizer of the orthography the clips say (its profile's
    `speech.recognizer`, ADR 0116; nabu.audio.qa), or None where that recognizer cannot hear
    the language at all (Whisper has no grc, nor a macrolanguage for it: #360)."""
    from nabu.audio.qa import hears, round_trip
    from nabu.speech.setup import profiles, recognizer_of

    by = recognizer_of(profiles()[_heard(source)])
    if not hears(by):
        return None

    def round_trip_check(item: Item, clip: Clip) -> dict[str, Any]:
        return round_trip(clip, item.expected, by)

    return round_trip_check


@app.command()
def generate(
    course: Annotated[Path, typer.Argument(exists=True, help="Course directory.")],
    check: Annotated[
        bool, typer.Option(help="Round-trip each clip through Whisper (speech group).")
    ] = False,
    voice_id: Annotated[
        str | None,
        typer.Option("--voice", help="Run one voice of the cast (its id); default all of them."),
    ] = None,
    shard: Annotated[
        str | None,
        typer.Option(help="k/n: make only the k-th of n parts, from 0; `nabu audio join` after."),
    ] = None,
) -> None:
    """Synthesize the course's clips from pinned readings; unchanged inputs are kept.

    Each item is read by one voice of the cast, picked at random (seeded by the item), or by
    one of the gender its grammar wants (ADR 0078). With --voice, the others' clips stay as
    they are.

    Hosted voices (elevenlabs, cartesia) read their API key from the environment. OmniVoice
    voices need the omnivoice group (`uv sync --group omnivoice`) and a reference (`cast`).
    """
    from nabu.audio.course import synthesize_course
    from nabu.audio.providers import MissingKey, ProviderError

    course_dir, source, units, written = _compiled(course)
    audio = source.audio
    if audio is not None and audio.humanRequired:
        typer.echo(
            f"✗ {source.id}: audio is human-required; record and `nabu audio ingest`", err=True
        )
        raise typer.Exit(code=1)
    if audio is None or not audio.voices:
        typer.echo(f"✗ {source.id}: no audio voices in course.yaml", err=True)
        raise typer.Exit(code=1)
    if voice_id is not None and all(v.id != voice_id for v in audio.voices):
        typer.echo(f"✗ {source.id}: no voice {voice_id!r} in the cast", err=True)
        raise typer.Exit(code=1)
    checker = round_trip_of(source) if check else None
    if check and checker is None:
        typer.echo(
            f"! {source.id}: Whisper cannot hear its language (nor a macrolanguage of it): "
            "clips are made unchecked, as with --no-check",
            err=True,
        )
    try:
        report = synthesize_course(
            course_dir, units, audio.voices, checker, written, voice_id, shard=shard_of(shard)
        )
    except (MissingKey, ProviderError, ValueError) as error:
        typer.echo(f"✗ {source.id}: {error}", err=True)
        raise typer.Exit(code=1) from None
    shares = ", ".join(f"{v} reads {n}" for v, n in report.shares.items())
    typer.echo(
        f"✓ {source.id}: {report.synthesized} synthesized, {report.kept} kept, "
        f"{report.removed} removed; {len(report.skipped)} without a pinned reading ({shares})"
    )
    for item in report.skipped:
        typer.echo(f"  - {item}: no pinned reading", err=True)
    for item in report.silent:
        typer.echo(f"  - {item}: the voice said nothing; no clip", err=True)


def shard_of(text: str | None) -> tuple[int, int] | None:
    """`k/n` as its numbers; ValueError unless 0 ≤ k < n."""
    if text is None:
        return None
    k, slash, n = text.partition("/")
    if not (slash and k.isdecimal() and n.isdecimal() and int(k) < int(n)):
        raise ValueError(f"--shard {text}: give it as k/n, k from 0 to n - 1")
    return int(k), int(n)


@app.command()
def join(
    course: Annotated[Path, typer.Argument(exists=True, help="Course directory.")],
    shards: Annotated[
        list[Path], typer.Argument(exists=True, help="Each machine's audio directory.")
    ],
) -> None:
    """Bring over the clips other machines made (`generate --shard`), from a copy of this audio."""
    from nabu.audio.course import join_shards

    course_dir = course.parent if course.is_file() else course
    try:
        came = join_shards(course_dir, shards)
    except ValueError as error:
        typer.echo(f"✗ {error}", err=True)
        raise typer.Exit(code=1) from None
    typer.echo(f"✓ {course_dir.name}: {came} clips brought over")


@app.command()
def prune(
    course: Annotated[Path, typer.Argument(exists=True, help="Course directory.")],
    forms: Annotated[
        bool,
        typer.Option(
            "--forms",
            help="Instead: let the synthesized clips of forms go (lexeme:ra7|form:…, "
            "lexeme:badd+lexeme:poss-1sg), which no card asks for. No voice runs.",
        ),
    ] = False,
) -> None:
    """Let the stale clips go without making new ones (the cast or an item changed).

    `generate` keeps a stale clip until it has made the new one, so a course can carry
    `audio.stale` for a long while (a recast voice on a CPU). After `prune` it builds clean,
    and those items have no audio until `generate` makes it. With --forms it drops the clips
    of forms instead, which `generate` keeps as it keeps a recording.
    """
    from nabu.audio.course import prune_forms, synthesize_course

    course_dir, source, units, written = _compiled(course)
    if forms:
        pruned = prune_forms(course_dir)
        typer.echo(
            f"✓ {source.id}: {pruned.dropped} clips of forms dropped, {pruned.removed} files "
            f"removed, {pruned.kept} clips kept"
        )
        return
    audio = source.audio
    if audio is None or not audio.voices:
        typer.echo(f"✗ {source.id}: no audio voices in course.yaml", err=True)
        raise typer.Exit(code=1)
    report = synthesize_course(course_dir, units, audio.voices, None, written, prune=True)
    typer.echo(f"✓ {source.id}: {report.dropped} stale clips dropped, {report.kept} kept")


@app.command()
def cast(
    course: Annotated[Path, typer.Argument(exists=True, help="Course directory.")],
    text: Annotated[
        str, typer.Option(help="What the reference says (a few seconds, the course's language).")
    ],
    recording: Annotated[
        Path | None,
        typer.Option(
            exists=True,
            dir_okay=False,
            help="OmniVoice: a real speaker's recording to clone instead of a designed voice "
            "(any audio ffmpeg reads); --text is its transcript. Needs --license, --author and "
            "--source.",
        ),
    ] = None,
    license_: Annotated[
        str | None, typer.Option("--license", help="With --recording: its SPDX license.")
    ] = None,
    author: Annotated[str | None, typer.Option(help="With --recording: human:<speaker>.")] = None,
    origin: Annotated[
        str | None,
        typer.Option("--source", help="With --recording: where it came from (URL)."),
    ] = None,
    instruct: Annotated[
        str | None,
        typer.Option(
            help='OmniVoice: speaker attributes, e.g. "male, young adult, moderate pitch". '
            "Navoiy: the style instruction (default its calm preset)."
        ),
    ] = None,
    seed: Annotated[
        int, typer.Option(help="Sampling seed: the same seed gives the same voice.")
    ] = 0,
    voice_id: Annotated[
        str | None,
        typer.Option("--voice", help="Which voice of the cast (its id); default the first."),
    ] = None,
    recast_text: Annotated[
        str | None,
        typer.Option(
            help="VoxCPM2: what the designed voice first read, when the recording is that reading "
            "cloned saying --text (ADR 0094)."
        ),
    ] = None,
    recast_seed: Annotated[
        int | None, typer.Option(help="VoxCPM2, with --recast-text: the seed of the re-reading.")
    ] = None,
) -> None:
    """Make a cloning voice's reference: OmniVoice designs it from speaker attributes (ADR 0058)
    or keeps a real speaker's recording (--recording, ADR 0076); Navoiy reads the text in the
    voice of CosyVoice's prompt recording (ADR 0059). VoxCPM2 keeps a voice it designed
    (--recording, with the --instruct and --seed it was designed with; ADR 0094).

    Every clip of the voice clones the reference, so the course voice is one speaker. Casting
    again replaces it, and its clips are synthesized again on the next `generate`.
    """
    from nabu.audio.course import cast_reference, caster_of, record_reference
    from nabu.audio.providers import Designer, ProviderError

    _, source, _, _ = _compiled(course)
    voices: list[AudioVoice] = list(source.audio.voices or []) if source.audio is not None else []
    voice = next((v for v in voices if voice_id in (None, v.id)), None)
    # How a voice is cast is its provider's to say (its CASTS), never its name's.
    try:
        tts = None if voice is None else caster_of(voice)
    except ValueError as error:
        typer.echo(f"✗ {source.id}: {error}", err=True)
        raise typer.Exit(code=1) from None
    if voice is None or tts is None:
        typer.echo(
            f"✗ {source.id}: no voice {voice_id or ''} in the cast clones a reference voice",
            err=True,
        )
        raise typer.Exit(code=1)
    course_dir = course if course.is_dir() else course.parent
    if isinstance(tts, Designer) and "designed" in tts.CASTS:
        if recording is None or instruct is None or (recast_text is None) != (recast_seed is None):
            typer.echo(
                f"✗ {source.id}: a {tts.name} voice keeps a voice it designed: --recording, "
                "--instruct "
                "and --seed (and --recast-text with --recast-seed if it was re-read)",
                err=True,
            )
            raise typer.Exit(code=1)
        design = tts.design_record(instruct, seed)
        if recast_text is not None and recast_seed is not None:
            design["recast"] = {
                "text": unicodedata.normalize("NFC", recast_text),
                "seed": recast_seed,
            }
        ref = record_reference(
            course_dir,
            voice,
            recording,
            text,
            voice.license,
            f"generated:{tts.name}@{tts.version()}",
            origin,
            design,
        )
        typer.echo(f"✓ {source.id}: {ref.file} ({ref.durationMs} ms, {ref.license})")
        return
    if recording is not None:
        if "recording" not in tts.CASTS:
            typer.echo(
                f"✗ {source.id}: a {tts.name} voice does not clone a speaker's recording", err=True
            )
            raise typer.Exit(code=1)
        if None in (license_, author, origin):
            typer.echo(
                f"✗ {source.id}: --recording needs --license, --author and --source", err=True
            )
            raise typer.Exit(code=1)
        ref = record_reference(
            course_dir, voice, recording, text, str(license_), str(author), str(origin)
        )
        typer.echo(f"✓ {source.id}: {ref.file} ({ref.durationMs} ms, {ref.license})")
        return
    if not isinstance(tts, Designer):
        typer.echo(
            f"✗ {source.id}: a {tts.name} voice clones a speaker's recording: --recording", err=True
        )
        raise typer.Exit(code=1)
    if instruct is None:
        if tts.DEFAULT_INSTRUCT is None:
            typer.echo(f"✗ {source.id}: a {tts.name} voice needs --instruct", err=True)
            raise typer.Exit(code=1)
        instruct = tts.DEFAULT_INSTRUCT
    try:
        ref = cast_reference(course_dir, voice, text, instruct, seed, tts)
    except (ValueError, ProviderError) as error:
        typer.echo(f"✗ {source.id}: {error}", err=True)
        raise typer.Exit(code=1) from None
    typer.echo(f"✓ {source.id}: {ref.file} ({ref.durationMs} ms, {ref.license}), {instruct}")


@app.command()
def align(
    course: Annotated[Path, typer.Argument(exists=True, help="Course directory.")],
    voice_id: Annotated[
        str | None,
        typer.Option("--voice", help="Only this voice of the cast (its id); default every voice."),
    ] = None,
) -> None:
    """Word timings by forced alignment for clips their voice gave none (speech group).

    OmniVoice, Navoiy and Piper report no word onsets; aligned, their sentences highlight word
    by word and their words can be tapped. Phones come from eSpeak NG, in the voice the
    orthography's profile names or its language's (ADR 0116). Every voice of the cast is
    aligned in turn (#334); a voice whose clips all have timings aligns none.
    """
    from nabu.audio.course import align_course

    course_dir, source, units, written = _compiled(course)
    voices: list[AudioVoice] = list(source.audio.voices or []) if source.audio is not None else []
    chosen = voices_to_align(voices, voice_id)
    if not chosen:
        typer.echo(f"✗ {source.id}: no voice {voice_id or ''} in the cast", err=True)
        raise typer.Exit(code=1)
    for voice in chosen:
        phonemes = phonemes_of(voice.orthography)
        done = align_course(course_dir, units, voice, phonemes, written, voices=voices)
        typer.echo(f"✓ {source.id} {voice.id}: {done} clips aligned (eSpeak NG {phonemes} phones)")


def voices_to_align(voices: list[AudioVoice], voice_id: str | None) -> list[AudioVoice]:
    """The voices `align` aligns: the one named, else every voice of the cast, in cast order."""
    return [v for v in voices if voice_id in (None, v.id)]


@app.command("check")
def recheck(
    course: Annotated[Path, typer.Argument(exists=True, help="Course directory.")],
    unchecked: Annotated[
        bool,
        typer.Option(
            "--unchecked", help="Only clips the round trip never heard (made with --no-check)."
        ),
    ] = False,
) -> None:
    """Run the round trip again on the course's clips, keeping them (speech group).

    For a new recognizer or comparison (nabu.audio.qa), or, with --unchecked, for the clips
    `generate --no-check` left unheard: no clip is made again. Clips the check now fails stay out
    of the bundles until a listener passes them in the audio check.
    """
    from nabu.audio.course import check_course

    course_dir, source, units, written = _compiled(course)
    voices: list[AudioVoice] = list(source.audio.voices or []) if source.audio is not None else []
    checker = round_trip_of(source)
    if checker is None:
        typer.echo(
            f"✗ {source.id}: Whisper cannot hear its language (nor a macrolanguage of it)",
            err=True,
        )
        raise typer.Exit(code=1)
    counts = check_course(course_dir, units, voices, checker, written, unchecked=unchecked)
    by_status = dict(sorted(counts.items()))
    typer.echo(f"✓ {source.id}: {sum(counts.values())} clips checked {by_status}")


@app.command()
def retake(
    course: Annotated[Path, typer.Argument(exists=True, help="Course directory.")],
    tries: Annotated[int, typer.Option(min=1, help="How many more takes of a clip, at most.")] = 5,
    voice_id: Annotated[
        str | None,
        typer.Option("--voice", help="Only this voice of the cast (its id); default every voice."),
    ] = None,
) -> None:
    """Try further takes of the clips the round trip did not pass, and keep the one heard best.

    Of a voice that samples with a seed, another take can say right what one garbled, a word alone
    above all. A clip somebody passed or rejected is left: `generate` makes a rejected one again.
    Needs the speech group; `nabu audio align` times the new clips.
    """
    from nabu.audio.course import retake_course

    course_dir, source, units, written = _compiled(course)
    voices: list[AudioVoice] = list(source.audio.voices or []) if source.audio is not None else []
    checker = round_trip_of(source)
    if checker is None:
        typer.echo(
            f"✗ {source.id}: Whisper cannot hear its language (nor a macrolanguage of it)",
            err=True,
        )
        raise typer.Exit(code=1)
    heard = retake_course(course_dir, units, voices, checker, written, tries, voice_id)
    better = {item: rates for item, rates in heard.items() if rates[1] < rates[0]}
    typer.echo(f"✓ {source.id}: {len(heard)} clips tried again, {len(better)} heard better")
    for item, (before, after) in better.items():
        typer.echo(f"  {item}: {before} → {after}")


@app.command()
def ingest(
    course: Annotated[Path, typer.Argument(exists=True, help="Course directory.")],
    item: Annotated[str, typer.Option(help="Sentence or lexeme id the recording says.")],
    file: Annotated[
        Path, typer.Option(exists=True, dir_okay=False, help="Any audio ffmpeg reads.")
    ],
    license: Annotated[str, typer.Option(help="SPDX license of the recording.")],
    author: Annotated[str, typer.Option(help="human:<speaker>")],
    source: Annotated[str, typer.Option(help="Where it came from (URL or description).")],
    status: Annotated[str, typer.Option(help="draft, reviewed or published.")] = "draft",
    align: Annotated[
        bool, typer.Option(help="Token timings by forced alignment (speech group).")
    ] = False,
) -> None:
    """Add a human recording (normal and slow) with its license and provenance."""
    from nabu.audio.ingest import Recording
    from nabu.audio.ingest import ingest as add

    course_dir, src, units, _ = _compiled(course)
    alignment = None
    if align:
        voices: list[AudioVoice] = list(src.audio.voices or []) if src.audio is not None else []
        voice = voices[0] if voices else None
        # The sentence in the voice's orthography: the one its recordings say.
        tokens = next(
            (
                s.forms.get(voice.orthography)
                for s in iter_items(units)
                if s.id == item and s.kind == "sentence" and voice is not None
            ),
            None,
        )
        if tokens is None or voice is None:
            typer.echo(f"✗ {item}: alignment needs a sentence and a course voice", err=True)
            raise typer.Exit(code=1)
        # Phonemes come from eSpeak NG: the voice's own, or the orthography's (ADR 0116).
        phonemes = voice.voice if voice.provider == "espeak-ng" else phonemes_of(voice.orthography)
        words = [t.model_dump(mode="json", exclude_none=True) for t in tokens]
        alignment = (words, voice.reading, phonemes)
    entries = add(course_dir, Recording(item, file, license, author, source, status), alignment)
    typer.echo(f"✓ {item}: {len(entries)} clips ({license}, {author})")


@app.command()
def report(course: Annotated[Path, typer.Argument(exists=True, help="Course directory.")]) -> None:
    """QA summary and the human review queue (clips the round-trip check did not pass)."""
    from nabu.audio.course import audio_dir, held_back, read_index
    from nabu.provenance import signed_off

    course_dir = course if course.is_dir() else course.parent
    index = read_index(audio_dir(course))
    normal = [c for c in index.clips if c.speed == "normal"]
    counts = Counter(
        c.qa.status if c.qa is not None and c.qa.status else "unchecked" for c in normal
    )
    typer.echo(
        f"{course_dir.name}: {len(index.clips)} clips; "
        f"normal speed by QA: {dict(sorted(counts.items()))}; "
        f"{len(held_back(index))} items held back from bundles"
    )
    for c in normal:
        if signed_off(c.provenance.status):
            continue
        if c.qa is not None and c.qa.status in ("review", "fail"):
            typer.echo(f"  {c.qa.status:6} {c.item}: CER {c.qa.cer} heard {c.qa.asrText!r}")
    rejected = [c for c in index.clips if c.rejected is not None]
    reviewed = [c for c in normal if signed_off(c.provenance.status)]
    if reviewed:
        typer.echo(
            f"{len(reviewed)} items a listener judged right (they ship whatever the check said)"
        )
    for c in rejected:
        assert c.rejected is not None
        note = f": {c.rejected.note}" if c.rejected.note else ""
        typer.echo(f"  rejected {c.item} ({c.speed}) by {c.rejected.by} on {c.rejected.at}{note}")


@app.command()
def verdicts(
    course: Annotated[Path, typer.Argument(exists=True, help="Course directory.")],
    file: Annotated[
        Path, typer.Argument(exists=True, dir_okay=False, help="Verdicts from the audio check.")
    ],
    reviewer: Annotated[str, typer.Option(help="Who listened: human:<id>.")],
) -> None:
    """Apply a listener's verdicts from the web app's audio check (ADR 0060).

    A clip judged right is marked reviewed, so it ships even if the round-trip check failed it;
    one judged wrong is rejected and its item stays out of bundles. A verdict on a clip that has
    been made again since is skipped.
    """
    import json

    from nabu.audio.course import apply_verdicts
    from nabu.schema.models import AudioVerdicts

    course_dir = course if course.is_dir() else course.parent
    data = AudioVerdicts.model_validate(json.loads(file.read_text(encoding="utf-8")))
    if data.course != course_dir.name:
        typer.echo(f"✗ {file.name} is for {data.course}, not {course_dir.name}", err=True)
        raise typer.Exit(code=1)
    try:
        result = apply_verdicts(course_dir, data, reviewer)
    except ValueError as error:
        typer.echo(f"✗ {course_dir.name}: {error}", err=True)
        raise typer.Exit(code=1) from None
    typer.echo(
        f"✓ {course_dir.name}: {result.right} right, {result.wrong} wrong, "
        f"{len(result.skipped)} skipped"
    )
    for item in result.skipped:
        typer.echo(f"  - {item}: its clips were made again after the verdict", err=True)
