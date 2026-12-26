"""A profile is two files joined (nabu.profiles, ADR 0193): what Katantra says of the orthography,
and what Nabu makes of it. Core joins them too (`join-profile`); both give the same."""

import json
from typing import Any

import pytest

from nabu import yamlio
from nabu.profiles import (
    ProfileError,
    join_profile,
    orthography_file,
    own_file,
    profile_ids,
    read_profile,
)

from .conftest import ROOT, CoreCli

VECTORS: list[dict[str, Any]] = json.loads(
    (ROOT / "conformance" / "join-profile.json").read_text(encoding="utf-8")
)["vectors"]


@pytest.mark.parametrize("vector", VECTORS, ids=[v["id"] for v in VECTORS])
def test_vector(vector: dict[str, Any]) -> None:
    halves = vector["args"]["orthography"], vector["args"]["own"]
    if "error" in vector:
        with pytest.raises(ProfileError) as raised:
            join_profile(*halves)
        assert vector["error"] in str(raised.value)
    else:
        assert join_profile(*halves) == vector["expected"]


@pytest.mark.parametrize("orthography", profile_ids())
def test_core_joins_every_profile_alike(core_cli: CoreCli, orthography: str) -> None:
    ours, theirs = (
        yamlio.load(f.read_text(encoding="utf-8"))
        for f in (own_file(orthography), orthography_file(orthography))
    )
    response = core_cli.call(
        {"id": orthography, "op": "join-profile", "orthography": theirs, "own": ours}
    )
    assert response["ok"] is True, response
    assert response["result"] == read_profile(orthography)
