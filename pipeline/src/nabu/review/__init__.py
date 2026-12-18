"""`nabu review apply` (ADR 0072): a reviewer's sign-offs into the course source.

The web app's sentence list lets a reviewer sign off a sentence, a whole story or everything in a
unit, and downloads the sign-offs (schemas/signoffs.schema.json). Applying them sets each item's
provenance to reviewed, with the reviewer and the date, keeping its author:

- **Only what was seen.** A sign-off carries `shown`, the sha256 of `signoff_text` of the item as
  the reviewer saw it. The course is compiled here and the text built again; a sign-off whose item
  has changed since (or is gone) is skipped, with the reason, never applied to other text.
- **In place.** Each unit file is edited value by value, so comments and formatting stay: an item
  with a `provenance:` gets its value replaced; one without gets a line after its `id:`, with the
  author it inherited from the course.

A composed sentence (ADR 0171) has no source to edit: its sign-off is recorded in the course's
composed-review.yaml (schemas/composed-review.schema.json), one entry a sentence with what was
shown, who read it and when. That file is the read sample of the course's composed sentences a
release build asks of a lexical swap (`sample_holds`, compiler/release.py).

`sentence_text`, `story_text` and `composed_text` are the twins of @nabu/core/corrections
`sentenceSignoffText`, `storySignoffText` and `composedSignoffText`: change both, with the tests
that pin them (tests/test_review.py and packages/core/test/signoff.test.ts).
"""

from __future__ import annotations

import hashlib
import unicodedata
from collections.abc import Mapping, Sequence
from dataclasses import dataclass, field
from datetime import UTC, datetime
from pathlib import Path
from typing import cast

import yaml

from nabu.corrections import Edit, flow_scalar
from nabu.provenance import signed_off
from nabu.schema.models import (
    BundleComposed,
    BundleSentence,
    BundleStory,
    BundleTag,
    BundleTag1,
    BundleTag2,
    BundleTag3,
    BundleTag4,
    BundleUnit,
    ComposedReview,
    ComposedSignOff,
    CourseSource,
    SignOffs,
    TaggedText,
)

#: A compiled unit, sentence or story.
Unit = BundleUnit
Sentence = BundleSentence
Story = BundleStory


def _text(tagged: TaggedText) -> str:
    return unicodedata.normalize("NFC", "".join(t.surface for t in tagged.tokens))


def _block(forms: Mapping[str, TaggedText], translations: Mapping[str, TaggedText]) -> list[str]:
    return [
        *(f"form\t{o}\t{_text(forms[o])}" for o in sorted(forms)),
        *(f"translation\t{k}\t{_text(translations[k])}" for k in sorted(translations)),
    ]


def _tag_lines(tags: Sequence[BundleTag]) -> list[str]:
    """A sentence's prompt tags (ADR 0147), one line each: persons, then registers, situations and
    varieties, each kind's lines in code-point order (their order in the source says nothing)."""
    persons: list[str] = []
    registers: list[str] = []
    situations: list[str] = []
    varieties: list[str] = []
    for tag in tags:
        match tag:
            case BundleTag1(persons=p):
                values = p.model_dump(exclude_none=True)
                persons += [f"tag\tpersons\t{k}\t{values[k]}" for k in sorted(values)]
            case BundleTag2(register_=r):
                registers.append(f"tag\tregister\t{r}")
            case BundleTag4(situation=texts):
                situations += [f"tag\tsituation\t{k}\t{_text(t)}" for k, t in texts.items()]
            case BundleTag3(variety=v):
                varieties.append(f"tag\tvariety\t{v}")
    return [*sorted(persons), *sorted(registers), *sorted(situations), *sorted(varieties)]


def sentence_text(sentence: Sentence) -> str:
    """What a reviewer saw of a compiled sentence (signoffText's sentence form): its forms,
    translations and prompt tags, which change what it says (kifak to a man, kifik to a woman)."""
    forms = {o: f.text for o, f in sentence.forms.items()}
    translations = {k: t.text for k, t in sentence.translations.items()}
    return "\n".join(
        [f"sentence\t{sentence.id}", *_block(forms, translations), *_tag_lines(sentence.tags or [])]
    )


def story_text(story: Story) -> str:
    """What a reviewer saw of a compiled story: its lines, in order."""
    out = [f"story\t{story.id}"]
    for i, step in enumerate(story.steps):
        if step.line is None:
            continue
        out += [f"line\t{i}", *_block(step.line.forms, step.line.translations)]
    return "\n".join(out)


def composed_text(composed: BundleComposed) -> str:
    """What a reviewer saw of a composed sentence: its id, the sentence it was made from, its swap
    (kind, the lexeme replaced, the lexeme put in), its forms and its speech levels. It has no
    translation (its words' glosses stand in, and they are the lexicon's)."""
    swap = composed.swap
    forms = {o: f.text for o, f in composed.forms.items()}
    return "\n".join(
        [
            f"composed\t{composed.id}",
            f"from\t{composed.from_}",
            f"swap\t{swap.kind}\t{swap.replaced}\t{swap.lexeme}",
            *_block(forms, {}),
            *_tag_lines(composed.tags or []),
        ]
    )


def fingerprint(text: str) -> str:
    return hashlib.sha256(text.encode("utf-8")).hexdigest()


def shown_of(units: Sequence[Unit]) -> dict[tuple[str, str], str]:
    """Every signable item of a compiled course: (kind, id) → fingerprint."""
    out: dict[tuple[str, str], str] = {}
    for unit in units:
        for s in unit.sentences:
            out[("sentence", s.id)] = fingerprint(sentence_text(s))
        for story in unit.stories or []:
            out[("story", story.id)] = fingerprint(story_text(story))
        for c in unit.composed or []:
            out[("composed", c.id)] = fingerprint(composed_text(c))
    return out


#: The course's read sample of composed sentences, beside its course.yaml.
COMPOSED_REVIEW = "composed-review.yaml"


def load_composed_review(course_dir: Path) -> ComposedReview | None:
    """The course's composed-review.yaml, where it has one."""
    path = course_dir / COMPOSED_REVIEW
    if not path.is_file():
        return None
    return ComposedReview.model_validate(yaml.safe_load(path.read_text(encoding="utf-8")))


@dataclass(frozen=True)
class Sample:
    """What a course's read sample of composed sentences says of a build: the lexical swaps it
    signs off that the build still composes as they were read, and the entries it no longer does
    (gone, or changed since)."""

    lexical: list[str]
    stale: list[str]

    @property
    def holds(self) -> bool:
        """Whether the course's lexical swaps may ship (ADR 0171, Rulings of 2026-12-15): the
        sample signs off at least one, and nothing it names has changed since it was read."""
        return bool(self.lexical) and not self.stale


def sample_of(review: ComposedReview | None, units: Sequence[Unit]) -> Sample:
    """The read sample `review` against the composed sentences of `units`."""
    if review is None:
        return Sample([], [])
    composed = {c.id: c for u in units for c in u.composed or []}
    lexical: list[str] = []
    stale: list[str] = []
    for entry in review.signoffs:
        c = composed.get(entry.item)
        if c is None or fingerprint(composed_text(c)) != entry.shown:
            stale.append(entry.item)
        elif c.swap.kind == "lexical":
            lexical.append(entry.item)
    return Sample(lexical, stale)


# ------------------------------------------------------------------------------------- applying


@dataclass(frozen=True)
class Skipped:
    item: str
    reason: str


@dataclass
class Outcome:
    signed: list[str] = field(default_factory=lambda: [])
    already: list[str] = field(default_factory=lambda: [])
    skipped: list[Skipped] = field(default_factory=lambda: [])
    files: dict[Path, str] = field(default_factory=lambda: {})


def _get(node: yaml.Node | None, key: str) -> tuple[yaml.Node, yaml.Node] | None:
    if not isinstance(node, yaml.MappingNode):
        return None
    for k, v in node.value:
        if isinstance(k, yaml.ScalarNode) and k.value == key:
            return k, v
    return None


def _scalar(node: yaml.Node | None) -> str | None:
    return str(node.value) if isinstance(node, yaml.ScalarNode) else None


def _find(root: yaml.Node | None, kind: str, item: str) -> yaml.MappingNode | None:
    found = _get(root, "sentences" if kind == "sentence" else "stories")
    if found is None or not isinstance(found[1], yaml.SequenceNode):
        return None
    for node in found[1].value:
        pair = _get(node, "id")
        if isinstance(node, yaml.MappingNode) and pair is not None and _scalar(pair[1]) == item:
            return node
    return None


def provenance_text(author: str, reviewer: str, day: str) -> str:
    """A reviewed provenance as a one-line flow mapping."""
    fields = {"author": author, "status": "reviewed", "reviewedBy": reviewer, "reviewedAt": day}
    # reviewedAt is quoted: plain, YAML would read the date as a date, not a string.
    body = ", ".join(
        f"{k}: '{v}'" if k == "reviewedAt" else f"{k}: {flow_scalar(v)}" for k, v in fields.items()
    )
    return "{" + body + "}"


def _edit(source: str, node: yaml.MappingNode, author: str, reviewer: str, day: str) -> Edit | str:
    """The edit that signs one item off, or why it cannot be made."""
    if node.flow_style:
        return "written as a one-line mapping: sign it off by hand"
    text = provenance_text(author, reviewer, day)
    existing = _get(node, "provenance")
    if existing is not None:
        key, value = existing
        if isinstance(value, yaml.MappingNode) and not value.flow_style:
            # A provenance written a key a line: the one line after the key takes its place.
            start = source.index(":", key.end_mark.index) + 1
            span = source[start : value.end_mark.index]
            return Edit(start, start + len(span.rstrip()), " " + text)
        span = source[value.start_mark.index : value.end_mark.index]
        trail = len(span) - len(span.rstrip())
        return Edit(value.start_mark.index, value.end_mark.index - trail, text)
    first = _get(node, "id")
    if first is None:
        return "has no id"
    key, value = first
    # A new line right after the id's, at the column of the mapping's keys.
    end = source.index("\n", value.end_mark.index)
    return Edit(end, end, "\n" + " " * key.start_mark.column + f"provenance: {text}")


def unit_files(course: CourseSource, course_dir: Path) -> list[Path]:
    """The unit files `apply` edits: every track's (ADR 0162; a release keeps reviewed content on
    any track, issue #196). Units written inline in course.yaml are not files to edit; their items
    are skipped."""
    units = [*course.units, *(u for t in course.tracks or [] for u in t.units)]
    return [course_dir / u for u in units if isinstance(u, str)]


def apply(
    signoffs: SignOffs,
    course_dir: Path,
    units: list[Path],
    compiled_units: Sequence[Unit],
    course_author: str,
    reviewer: str,
) -> Outcome:
    """Sign off every item whose source still compiles to what the reviewer saw; a composed
    sentence into the course's composed-review.yaml, replacing an earlier entry for it."""
    shown = shown_of(compiled_units)
    review = load_composed_review(course_dir)
    entries: dict[str, ComposedSignOff] = {e.item: e for e in review.signoffs} if review else {}
    course_id = review.course if review is not None else signoffs.course
    composed_changed = False
    reviewed = {
        ("sentence", s.id)
        for u in compiled_units
        for s in u.sentences
        if signed_off(s.provenance.status)
    } | {
        ("story", s.id)
        for u in compiled_units
        for s in u.stories or []
        if s.provenance is not None and signed_off(s.provenance.status)
    }
    texts = {f: f.read_text(encoding="utf-8") for f in units}
    roots = {f: cast(yaml.Node | None, yaml.compose(texts[f])) for f in units}  # pyright: ignore[reportUnknownMemberType]
    edits: dict[Path, list[Edit]] = {}
    out = Outcome()
    for s in signoffs.signoffs:
        key = (s.kind, s.item)
        if key not in shown:
            out.skipped.append(Skipped(s.item, f"no {s.kind} with this id in the course"))
            continue
        if shown[key] != s.shown:
            out.skipped.append(Skipped(s.item, "changed since it was signed off: read it again"))
            continue
        if key in reviewed or (s.kind == "composed" and _current(entries.get(s.item), s.shown)):
            out.already.append(s.item)
            continue
        # The day it was signed off, in UTC (the schema's pattern requires an offset or Z).
        day = datetime.fromisoformat(s.at).astimezone(UTC).date().isoformat()
        if s.kind == "composed":
            entries[s.item] = ComposedSignOff(
                item=s.item, shown=s.shown, reviewedBy=reviewer, reviewedAt=day
            )
            composed_changed = True
            out.signed.append(s.item)
            continue
        for f in units:
            node = _find(roots[f], s.kind, s.item)
            if node is None:
                continue
            # The item keeps its own author; one without a provenance inherited the course's.
            existing = _get(node, "provenance")
            own = _get(existing[1], "author") if existing is not None else None
            author = (_scalar(own[1]) if own is not None else None) or course_author
            edit = _edit(texts[f], node, author, reviewer, day)
            if isinstance(edit, str):
                out.skipped.append(Skipped(s.item, edit))
            else:
                edits.setdefault(f, []).append(edit)
                out.signed.append(s.item)
            break
        else:
            out.skipped.append(Skipped(s.item, "not in the unit files (generated?)"))
    for f, es in edits.items():
        text = texts[f]
        for e in sorted(es, key=lambda e: e.start, reverse=True):
            text = text[: e.start] + e.text + text[e.end :]
        out.files[f] = text
    if composed_changed:
        out.files[course_dir / COMPOSED_REVIEW] = composed_review_text(
            ComposedReview(course=course_id, signoffs=[entries[k] for k in sorted(entries)])
        )
    return out


def _current(entry: ComposedSignOff | None, shown: str) -> bool:
    return entry is not None and entry.shown == shown


def composed_review_text(review: ComposedReview) -> str:
    """composed-review.yaml's text: a header, then one line an entry, by id."""
    from nabu import yamlio

    data = {
        "course": review.course,
        "signoffs": [yamlio.Flow(e.model_dump(mode="json")) for e in review.signoffs],
    }
    return (
        "# Composed sentences a reviewer read (ADR 0171): written by `nabu review apply`,\n"
        "# never by hand. A release keeps the course's lexical swaps while every entry is\n"
        "# still composed as it was read and one of them is a lexical swap\n"
        "# (schemas/composed-review.schema.json).\n" + yamlio.dump(data)
    )
