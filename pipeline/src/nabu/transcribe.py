"""Pinning a reading scheme's readings from the lexical forms (`nabu readings`): each token of a
course gets, in a scheme whose `latin` orthography states `spell` (fa's transcription), the reading
that orthography spells from the form the rules give the token, written into its `readings`.

Nothing is realised or spelled here: the compiler's token check (@nabu/core `realiseToken`, through
core-cli) gives each token's form, and core-cli's `spell` writes it in the scheme's orthography. The
compiler checks the pinned readings against the forms (`form.reading`), so a reading this wrote goes
stale, and is reported, when a form or a rule changes: run it again.
"""

from __future__ import annotations

from collections import defaultdict
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any, cast

import yaml

from nabu import yamlio
from nabu.corecli import CoreCli
from nabu.forms import TokenReport
from nabu.schema.models import OrthographyProfile
from nabu.schemes import scheme as scheme_of


@dataclass
class Rewritten:
    """A unit file with its readings pinned: what it held, what it holds now, and the tokens no
    reading was written for (`file:line item surface: why`)."""

    path: Path
    old: str
    new: str
    skipped: list[str] = field(default_factory=lambda: [])


def _scalar(value: str) -> str:
    """A string as a YAML flow scalar (escapes kept, as yamlio writes them)."""
    return yamlio.dump({"k": value}, width=10**9)[len("k: ") :].rstrip("\n")


def readings_of(
    report: TokenReport,
    scheme: str,
    profiles: dict[str, OrthographyProfile],
    cli: CoreCli,
) -> tuple[dict[tuple[str, int], list[str | None]], list[str]]:
    """Each token list's readings in `scheme`, by (file, line of its `tokens`), one per token that
    writes a lexeme, in order (None where the rules give the token nothing); and the tokens
    skipped."""
    found = scheme_of(scheme)
    latin = None if found.latin is None else str(found.latin)
    if latin is None or latin not in profiles or profiles[latin].spell is None:
        raise ValueError(f"the {scheme} scheme's `latin` orthography states no spell")
    orths = {
        orth
        for orth, p in profiles.items()
        if any(a.kind == "reading" and str(a.scheme) == scheme for a in p.annotations or [])
    }
    notation = report.lang.declared.notation
    notation_json = (
        None
        if notation is None
        else notation.model_dump(mode="json", by_alias=True, exclude_none=True)
    )
    asks: list[dict[str, Any]] = []
    wanted: list[tuple[int, str, bool]] = []
    for n, c in enumerate(report.checks):
        form = c.variant or c.form
        if c.site.orth not in orths or c.verdict == "unaccounted" or form is None:
            continue
        phrase = " " in form
        for profile in [latin, c.site.orth] if phrase else [latin]:
            ask: dict[str, Any] = {"op": "spell", "profile": profile, "form": form}
            if notation_json is not None:
                ask["notation"] = notation_json
            asks.append(ask)
            wanted.append((n, profile, phrase))
    spelled = cli.batch(asks)
    by_check: dict[int, dict[str, str]] = defaultdict(dict)
    for (n, profile, _), result in zip(wanted, spelled, strict=True):
        by_check[n][profile] = str(result["spelling"])
    out: dict[tuple[str, int], list[str | None]] = defaultdict(list)
    skipped: list[str] = []
    for n, c in enumerate(report.checks):
        site = c.site
        if site.orth not in orths:
            continue
        key = (site.file, site.line)
        got = by_check.get(n)
        reading: str | None = None
        if got is None:
            skipped.append(
                f"{site.file}:{site.line} {site.item} {site.surface}: {c.reason or c.verdict}"
            )
        elif site.orth in got:
            # A word of a phrase lexeme (نوش of نوش جان): the phrase's reading's word in its place.
            words, read = got[site.orth].split(" "), got[latin].split(" ")
            if site.surface in words and len(words) == len(read):
                reading = read[words.index(site.surface)]
            else:
                skipped.append(
                    f"{site.file}:{site.line} {site.item} {site.surface}: a phrase's word"
                )
        else:
            reading = got[latin]
        out[key].append(reading)
    return out, skipped


def _lexical(node: yaml.Node) -> bool:
    return isinstance(node, yaml.MappingNode) and any(
        isinstance(k, yaml.ScalarNode) and k.value in ("lexeme", "lexemes") for k, _ in node.value
    )


def _token_lists(node: yaml.Node) -> list[yaml.SequenceNode]:
    """Every `tokens` sequence under a node, in document order."""
    found: list[yaml.SequenceNode] = []
    if isinstance(node, yaml.MappingNode):
        for k, v in node.value:
            if (
                isinstance(k, yaml.ScalarNode)
                and k.value == "tokens"
                and isinstance(v, yaml.SequenceNode)
            ):
                found.append(v)
            else:
                found.extend(_token_lists(v))
    elif isinstance(node, yaml.SequenceNode):
        for v in node.value:
            found.extend(_token_lists(v))
    return found


def rewrite_unit(path: Path, scheme: str, readings: dict[int, list[str | None]]) -> str:
    """A unit's text with each token's reading in `scheme` set: `readings` by the line of each
    `tokens` (1-based, as the compiler's locations give it)."""
    source = path.read_text(encoding="utf-8")
    root = cast(yaml.Node | None, yaml.compose(source))  # pyright: ignore[reportUnknownMemberType]
    if root is None:
        return source
    edits: list[tuple[int, int, str]] = []
    for seq in _token_lists(root):
        line = seq.start_mark.line + 1
        wanted = readings.get(line)
        if wanted is None:
            continue
        tokens = [t for t in seq.value if _lexical(t)]
        if len(tokens) != len(wanted):
            raise ValueError(f"{path.name}:{line}: {len(tokens)} tokens, {len(wanted)} readings")
        for token, reading in zip(tokens, wanted, strict=True):
            assert isinstance(token, yaml.MappingNode)
            pair = next(
                (
                    (k, v)
                    for k, v in token.value
                    if isinstance(k, yaml.ScalarNode) and k.value == "readings"
                ),
                None,
            )
            if pair is None:
                if reading is None:
                    continue
                if not token.flow_style:
                    raise ValueError(f"{path.name}:{line}: a token not written inline")
                end = token.end_mark.index - 1
                edits.append((end, end, f", readings: {{{scheme}: {_scalar(reading)}}}"))
                continue
            value = pair[1]
            if not isinstance(value, yaml.MappingNode):
                raise ValueError(f"{path.name}:{line}: readings is not a mapping")
            have = next(
                (v for k, v in value.value if isinstance(k, yaml.ScalarNode) and k.value == scheme),
                None,
            )
            if have is not None:
                assert isinstance(have, yaml.ScalarNode)
                if have.value != reading:
                    if reading is None:
                        raise ValueError(f"{path.name}:{line}: a reading the rules no longer give")
                    edits.append((have.start_mark.index, have.end_mark.index, _scalar(reading)))
            elif reading is not None:
                end = value.end_mark.index - 1
                edits.append((end, end, f", {scheme}: {_scalar(reading)}"))
    for start, end, text in sorted(edits, reverse=True):
        source = source[:start] + text + source[end:]
    return source


def rewrite_course(
    course: Path,
    scheme: str,
    report: TokenReport,
    profiles: dict[str, OrthographyProfile],
    cli: CoreCli,
) -> list[Rewritten]:
    """Every unit of a course with its tokens' readings in `scheme` pinned from their forms."""
    readings, skipped = readings_of(report, scheme, profiles, cli)
    by_file: dict[str, dict[int, list[str | None]]] = defaultdict(dict)
    for (file, line), values in readings.items():
        by_file[file][line] = values
    out: list[Rewritten] = []
    for file, lines in sorted(by_file.items()):
        path = course.parent / file if not Path(file).is_absolute() else Path(file)
        if not path.is_file():
            path = course / Path(file).relative_to(Path(file).parts[0])
        old = path.read_text(encoding="utf-8")
        new = rewrite_unit(path, scheme, lines)
        out.append(Rewritten(path, old, new, [s for s in skipped if s.startswith(f"{file}:")]))
    return out
