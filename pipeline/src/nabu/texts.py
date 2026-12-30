"""A course's sentences as Katantra's own test texts (packages/katantra/texts/README.md): each
sentence and story line with its words marked, what each is made of, and the heads its source
states. Katantra holds its rules to them by itself, so a change there needs no course; `nabu texts`
brings them up to date when a course has grown."""

from __future__ import annotations

import re
from collections.abc import Iterable, Mapping, Sequence
from dataclasses import dataclass
from pathlib import Path
from typing import Any, cast

from nabu import yamlio
from nabu.forms import LAYER, Site, TokenReport
from nabu.heads import stated_heads, word_of
from nabu.paths import KATANTRA

_INVISIBLE = re.compile(
    "[\\u00ad\\u061c\\u180e\\u200b-\\u200f\\u202a-\\u202e\\u2060-\\u2064\\u2066-\\u2069\\ufeff]"
)


@dataclass(frozen=True)
class Item:
    """A sentence or a line in the orthographies that analyse it alike: its text in each (with
    `~layer` for a marked text), each word in braces, and what its words are made of."""

    id: str
    texts: list[tuple[str, str]]
    analysis: str


def _word(n: int, site: Site, head: tuple[int, str] | None) -> str:
    """A word as Katantra's notes write it: its lexemes, `*` its base, `@` the values one chooses,
    `!` the contexts it stands in, `>` the head its source states."""
    lexemes = cast(list[dict[str, Any]], word_of(n, site)["lexemes"])
    made = ",".join(
        ("*" if w.get("base") else "")
        + str(w["lexeme"]).removeprefix("lexeme:")
        + ("@" + ";".join(f"{k}={v}" for k, v in w["feats"].items()) if w.get("feats") else "")
        for w in lexemes
    )
    contexts = "".join(f"!{c}" for c in site.context)
    return made + contexts + ("" if head is None else f">{head[0]}:{head[1]}")


def _marked(text: str, words: Sequence[tuple[str, str]]) -> str | None:
    """`text` with each word found in order (the first of a pair) and written in braces as the
    second; None where one is not found."""
    out, end = "", 0
    for surface, shown in words:
        i = text.find(surface, end)
        if i < 0:
            return None
        out += f"{text[end:i]}{{{shown}}}"
        end = i + len(surface)
    return out + text[end:]


def source_texts(course: Path) -> dict[tuple[str, str], str]:
    """Every form's text as the course writes it, by item and orthography."""
    out: dict[tuple[str, str], str] = {}

    def take(item: str, forms: Mapping[str, Mapping[str, Any]]) -> None:
        for orth, form in forms.items():
            out[(item, orth)] = str(form["text"])

    for file in sorted((course / "units").glob("*.yaml")):
        unit = cast(dict[str, list[dict[str, Any]]], yamlio.load(file.read_text(encoding="utf-8")))
        for sentence in [*(unit.get("sentences") or []), *(unit.get("gates") or [])]:
            take(str(sentence["id"]), sentence["forms"])
        for story in unit.get("stories") or []:
            for k, step in enumerate(cast(list[dict[str, Any]], story["steps"])):
                if "line" in step:
                    take(f"{story['id']}#{k}", step["line"]["forms"])
    return out


def items(report: TokenReport, texts: Mapping[tuple[str, str], str]) -> Iterable[Item]:
    """The course's sentences and lines, once for each analysis their orthographies give them."""
    found: dict[str, dict[str, list[Site]]] = {}
    layers: dict[str, str] = {}
    for check in report.checks:
        site = check.site
        found.setdefault(site.item, {}).setdefault(site.orth, []).append(site)
        for spelling in check.spellings:
            _, marked, layer = spelling.where.partition(LAYER)
            if marked:
                layers[site.orth] = layer
    for item, by_orth in found.items():
        alike: dict[str, list[tuple[str, str]]] = {}
        for orth, sites in by_orth.items():
            text = texts.get((item, orth))
            plain = None if text is None else _marked(text, [(s.surface, s.surface) for s in sites])
            if text is None or plain is None:
                continue
            heads = stated_heads(sites)
            words = [_word(n, s, heads.get(n)) for n, s in enumerate(sites, 1)]
            shown = alike.setdefault(" ".join(words), [])
            shown.append((orth, plain))
            if orth in layers:
                marked = _marked(text, [(s.surface, s.marked or "") for s in sites])
                if marked is not None and marked != plain:
                    shown.append((f"{orth}~{layers[orth]}", marked))
            # A reading whose scheme's own orthography spells forms: a text in that one, where
            # the course writes none there itself.
            for latin in dict.fromkeys(x for s in sites for x, _ in s.readings):
                if latin in by_orth:
                    continue
                read = [dict(s.readings).get(latin, "") for s in sites]
                shown.append((latin, " ".join(f"{{{r}}}" for r in read)))
        yield from (Item(item, shown, analysis) for analysis, shown in alike.items())


def written(report: TokenReport, course: Path) -> str:
    """The file: a block for each item, those said twice once, invisible characters as escapes."""
    seen: set[tuple[tuple[tuple[str, str], ...], str]] = set()
    blocks = [
        f"% The sentences and stories of Nabu's course {course.name}: CC BY-SA 4.0.\n"
        "% Written by Nabu's `nabu texts`, then `npm run texts -- --write` here."
    ]
    for item in items(report, source_texts(course)):
        key = (tuple(item.texts), item.analysis)
        if key in seen:
            continue
        seen.add(key)
        lines = [f"{orth}: {text}" for orth, text in item.texts]
        blocks.append("\n".join([f"# {item.id}", *lines, f"= {item.analysis}"]))
    text = "\n\n".join(blocks) + "\n"
    return _INVISIBLE.sub(lambda m: f"\\u{ord(m[0]):04x}", text)


def file_of(report: TokenReport) -> Path:
    """Where Katantra keeps a course's sentences: among its language's texts."""
    return KATANTRA / "texts" / str(report.lang.declared.id) / "nabu.txt"
