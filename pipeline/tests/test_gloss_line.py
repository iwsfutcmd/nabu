"""The gloss line (ADR 0164) in the built bundles (pnpm bundles): each bound lexeme's label, as core works it
out from lexicons/gloss-labels.yaml, and each token of several lexemes parted as its orthography
writes it (`morphs`), the pieces' letters concatenating to the token's own."""

from __future__ import annotations

import json
import unicodedata
from collections.abc import Iterator
from pathlib import Path
from typing import Any, cast

import pytest

BUNDLES = Path(__file__).resolve().parents[2] / "apps" / "web" / "public" / "bundles"
MERGING = ["apc", "bar", "chg", "es", "fa", "grc", "hbo", "jv", "mnc", "mr", "sk", "uz"]


def lexicon(course: str) -> dict[str, Any]:
    manifest = json.loads((BUNDLES / course / "manifest.json").read_text(encoding="utf-8"))
    path = next(f["path"] for f in manifest["files"] if f.get("role") == "lexicon")
    return json.loads((BUNDLES / course / path).read_text(encoding="utf-8"))


def tokens(course: str) -> Iterator[dict[str, Any]]:
    def walk(node: Any) -> Iterator[dict[str, Any]]:
        if isinstance(node, dict):
            if "surface" in node and "kind" in node:
                yield node
            for value in cast("dict[str, Any]", node).values():
                yield from walk(value)
        elif isinstance(node, list):
            for value in cast("list[Any]", node):
                yield from walk(value)

    for path in sorted((BUNDLES / course / "units").glob("*.json")):
        yield from walk(json.loads(path.read_text(encoding="utf-8")))


def test_bound_lexemes_carry_their_labels() -> None:
    es = {lx["id"]: lx for lx in lexicon("es")["lexemes"]}
    assert es["lexeme:impf"]["label"] == "PST.IPFV"
    assert es["lexeme:1sg"]["label"] == "1SG"
    assert "label" not in es["lexeme:hablar"]
    grc = {lx["id"]: lx for lx in lexicon("grc")["lexemes"]}
    assert grc["lexeme:perf"]["label"] == "PRF"
    chg = {lx["id"]: lx for lx in lexicon("chg")["lexemes"]}
    # The copula brings its subject's person under UD's [subj] layer (ADR 0166): SBJ.
    assert chg["lexeme:cop.1s"]["label"] == "COP.1SG.SBJ"
    assert chg["lexeme:ezafe"]["label"] == "EZ"


@pytest.mark.parametrize("course", MERGING)
def test_a_tokens_pieces_spell_it(course: str) -> None:
    parted = 0
    for token in tokens(course):
        morphs = token.get("morphs")
        if morphs is None:
            continue
        parted += 1
        joined = unicodedata.normalize("NFC", "".join(m["text"] for m in morphs))
        surface = unicodedata.normalize("NFC", token["surface"])
        assert joined == surface, (course, token["surface"], morphs)
    assert parted > 0
