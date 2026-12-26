"""An orthography profile, of its two halves (ADR 0193): what is so of the orthography, which is
Katantra's (packages/katantra/languages/<lang>/orthographies/), and what Nabu makes of it
(profiles/). Nabu's names what it uses by id (`{fold: kashida}`, a variant with its policy, a
contrast set with its note) and never says again what Katantra says.

Core joins them alike (packages/core/src/profile/source.ts); conformance/join-profile.json holds
both to it.
"""

from __future__ import annotations

from functools import cache
from pathlib import Path
from typing import Any, cast

from nabu import yamlio
from nabu.paths import LANGUAGES, PROFILES
from nabu.schema.models import OrthographyProfile

type Fields = dict[str, Any]

#: The keys of an orthography that a profile has as they are.
_SAME = (
    "exemplars",
    "exemplarsExtra",
    "letters",
    "correspondences",
    "sound",
    "stress",
    "spell",
    "writing",
    "shapes",
)


class ProfileError(ValueError):
    """The two halves of a profile do not join."""


def orthography_file(orthography: str) -> Path:
    """Katantra's file of an orthography: `yue-Hant-HK/standard` is one of yue's."""
    language = orthography.split("-")[0]
    return LANGUAGES / language / "orthographies" / f"{orthography.replace('/', '.')}.yaml"


def own_file(orthography: str) -> Path:
    """Nabu's half of a profile."""
    return PROFILES / f"{orthography.replace('/', '.')}.yaml"


def profile_ids() -> list[str]:
    """The id of every profile, sorted."""
    return [p.stem.replace(".", "/", 1) for p in sorted(PROFILES.glob("*.yaml"))]


def join_profile(orthography: Fields, own: Fields) -> Fields:
    """The two halves of a profile as one. Its shape is for the profile's schema to check."""
    problems: list[str] = []

    def together(theirs: Fields, mine: Fields, place: str) -> Fields:
        # A key both have is stated twice, and one of them is wrong.
        problems.extend(
            f"{place}: {k} is Katantra's to say" for k in mine if k != "id" and k in theirs
        )
        return {**theirs, **mine}

    def named(theirs: str, ident: object, what: str) -> Fields:
        for entry in cast(list[Fields], orthography.get(theirs) or []):
            if entry["id"] == ident:
                return entry
        problems.append(f"the orthography has no {what} {ident}")
        return {}

    def each(theirs: str, mine: list[Fields], what: str) -> list[Fields]:
        return [
            together(named(theirs, e.get("id"), what), e, f"{what} {e.get('id')}") for e in mine
        ]

    def step(mine: object) -> object:
        if not isinstance(mine, dict) or "fold" not in mine:
            return cast(object, mine)
        fold = named("folds", cast(Fields, mine)["fold"], "fold")
        return {k: v for k, v in fold.items() if k != "id"}

    def under(**given: str) -> Fields:
        return {k: orthography[v] for k, v in given.items() if v in orthography}

    def matched(mine: Fields) -> Fields:
        parts = ("marks", "zwnj", "equivalences", "joins", "typo")
        rest = {k: v for k, v in mine.items() if k not in parts}
        out = together(under(case="case"), rest, "match")
        if "marks" in mine:
            out["marks"] = together(orthography.get("marks") or {}, mine["marks"], "marks")
        if "zwnj" in mine:
            out["zwnj"] = together(under(equivalents="zwnj"), mine["zwnj"], "zwnj")
        if "equivalences" in mine:
            out["equivalences"] = each("variants", mine["equivalences"], "variant")
        if "joins" in mine:
            out["joins"] = each("joins", mine["joins"], "joined word")
        if "typo" in mine:
            typo = dict(cast(Fields, mine["typo"]))
            if "contrasts" in typo:
                typo["contrasts"] = each("contrasts", typo["contrasts"], "contrast")
            out["typo"] = typo
        return out

    if orthography.get("id") != own.get("id"):
        problems.append(f"the orthography is {orthography.get('id')}")
    apart = ("normalize", "match", "annotations", "scriptTrack")
    rest = {k: v for k, v in own.items() if k not in apart}
    out = together(under(lang="lang", **{k: k for k in _SAME}), rest, "profile")
    out["normalize"] = [step(s) for s in cast(list[object], own.get("normalize") or [])]
    out["match"] = matched(own.get("match") or {})
    if "annotations" in own:
        out["annotations"] = each("layers", own["annotations"], "layer")
    if "scriptTrack" in own:
        signs = under(marks="signs", subjoins="subjoins")
        out["scriptTrack"] = together(signs, own["scriptTrack"], "scriptTrack")
    if problems:
        raise ProfileError(f"{own.get('id')}: {'; '.join(problems)}")
    return out


def read_profile(orthography: str) -> Fields:
    """A profile as data, joined from its two files."""
    files = (orthography_file(orthography), own_file(orthography))
    halves = [cast(Fields, yamlio.load(f.read_text(encoding="utf-8"))) for f in files]
    return join_profile(*halves)


@cache
def load_profile(orthography: str) -> OrthographyProfile | None:
    """A profile, checked; None for an orthography Nabu has none of."""
    if not own_file(orthography).is_file():
        return None
    return OrthographyProfile.model_validate(read_profile(orthography))


def load_profiles() -> dict[str, OrthographyProfile]:
    """Every orthography profile, by id."""
    return {i: OrthographyProfile.model_validate(read_profile(i)) for i in profile_ids()}
