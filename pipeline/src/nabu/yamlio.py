"""YAML in and out. Output keeps invisible characters visible: any string holding one (ZWNJ, bidi
controls, BOM, ...) is written double-quoted with backslash-u escapes, never literally (CLAUDE.md).
Multi-line strings (accept sets: one alternative per line) are written as literal blocks. Input is
read by libyaml where PyYAML has it: the same data and node lines as PyYAML's own parser on every
YAML file of the repository, about six times as fast (`nabu audio`'s indexes, course sources)."""

from __future__ import annotations

import re
from typing import Any

import yaml

# Also the ideographic space (U+3000), between sitelen pona sentences: it reads as two spaces; and
# Mongolian's free variation selectors (U+180B-U+180D, U+180F) and its vowel separator (U+180E);
# the three signs of apc's lexical-form notation (U+065C, U+065D, U+06DF), which a font may not
# show and an editor may drop (docs/lexical-forms/apc.md: always written as escapes).
INVISIBLE = re.compile(
    "[\u00ad\u061c\u065c\u065d\u06df\u180b-\u180f\u200b-\u200f\u202a-\u202e\u2060-\u2064\u2066-\u2069"
    "\u3000\ufeff]"
)


# PyYAML's stubs do not make the C loader a SafeLoader, but it constructs as one.
Loader: type[yaml.SafeLoader] = getattr(yaml, "CSafeLoader", yaml.SafeLoader)


def load(text: str) -> Any:
    """yaml.safe_load, by libyaml where it is there."""
    return yaml.load(text, Loader=Loader)


class Flow(dict[str, Any]):
    """A mapping written inline: { surface: Salom, sense: salom }."""


class FlowList(list[Any]):
    """A sequence written inline: [a, b]."""


class _Dumper(yaml.SafeDumper):
    pass


def _represent_str(dumper: yaml.SafeDumper, value: str) -> yaml.ScalarNode:
    style = '"' if INVISIBLE.search(value) else "|" if "\n" in value else None
    return dumper.represent_scalar("tag:yaml.org,2002:str", value, style=style)  # pyright: ignore[reportUnknownMemberType]


def _represent_flow(dumper: yaml.SafeDumper, value: Flow) -> yaml.MappingNode:
    return dumper.represent_mapping("tag:yaml.org,2002:map", value, flow_style=True)


def _represent_flow_list(dumper: yaml.SafeDumper, value: FlowList) -> yaml.SequenceNode:
    return dumper.represent_sequence("tag:yaml.org,2002:seq", value, flow_style=True)


_Dumper.add_representer(str, _represent_str)
_Dumper.add_representer(Flow, _represent_flow)
_Dumper.add_representer(FlowList, _represent_flow_list)


def dump(data: Any, width: int = 200) -> str:
    """yaml.safe_dump with unicode kept, key order kept and invisibles escaped."""
    text = yaml.dump(data, Dumper=_Dumper, allow_unicode=True, sort_keys=False, width=width)
    # Only double-quoted scalars can hold an invisible character here, and backslash-u escapes
    # are valid in them.
    return INVISIBLE.sub(lambda m: f"\\u{ord(m.group()):04x}", text)
