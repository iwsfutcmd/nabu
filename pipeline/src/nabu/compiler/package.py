"""Stage 9: a byte-for-byte deterministic, content-addressed bundle (gameplan §7.5).

Every file is canonical JSON (sorted keys, no insignificant whitespace, NFC, trailing newline)
named by the first 16 hex digits of its sha256. The manifest lists every file with its role,
hash and SPDX license, plus the versions of everything that can change the output; its own id is
the sha256 of its content without the id. No timestamps, no absolute paths.

Attribution is defined once (ADR 0110): the manifest's `credits` holds each text by its id (the
first 8 hex digits of its sha256), and files and clips name it by that id (`credit`). A course
with a voice credits it on every clip, which repeated the same sentence thousands of times.
"""

from __future__ import annotations

import hashlib
import json
import shutil
import unicodedata
from importlib import metadata
from pathlib import Path
from typing import Any, cast

from nabu import yamlio
from nabu.analyzers import Analyzer, versions
from nabu.compiler.build import Compiled
from nabu.compiler.script import latin_orthographies
from nabu.drills.rbnf import icu_version
from nabu.formkey import form_key
from nabu.items import Content, iter_items, lexicon_json, unit_json
from nabu.paths import CHARACTERS, I18N_GENERATED, KEYBOARDS
from nabu.schema.models import (
    BundleAudio,
    BundleManifest,
    BundleUnit,
    CourseSource,
    OrthographyProfile,
)

#: 26: 25 with what the course's words would be with a rule left out (the lexicon's `skipped`,
#: ADR 0198).
#: 25: 24 with the words a build card asks and those to tell apart (a unit's `builds` and
#: `contrasts`, the manifest's `builds`; ADR 0172 §4).
#: 24: 23 with the names of what lexemes have of their own (the lexicon's `ownLabels`, ADR 0177).
#: 23: 22 with a composed sentence known to be absurd (its swap's `absurd`, ADR 0186).
#: 22: 21 with which kind of swap a composed sentence is (its swap's `kind`, ADR 0171: what a
#: release keeps).
#: 21: 20 with the text a quoted story or line comes from (a story's and a line's `source`, a
#: line's `license`: issue #16).
#: 20: 19 with where words are said (the lexicon's `registers`, `varieties` and `scopes`, a
#: lexeme's `scope`: ADR 0177, the gloss dialog).
#: 19: 18 with the speech levels a composed sentence is said in (its `tags`, ADR 0175).
#: 18: 17 with the situations that call for each speech level and a unit's `registerPrompt`
#: (ADR 0175). 17: 16 with the forms a learner mixing speech levels builds (a lexeme's `mixed`,
#: ADR 0175).
#: 16: 15 with the concept a lexeme stands for (a lexeme's `concept`, ADR 0175: the scope label).
#: 15: 14 with what each lesson sentence writes of the rules (a sentence's `atoms`, ADR 0173).
#: 14: 13 with the gate pool (a unit's `gates`, ADR 0173). 13: 12 with sentences composed by
#: the rules (a unit's `composed`, ADR 0171). 12: 11 with each bound lexeme's gloss `label`
#: (ADR 0164).
#: 11: 10 with what a lexeme is made of (`madeOf`, ADR 0163). 10: 9 with each closed-class lexeme
#: marked (`closed`, ADR 0162 amendment).
#: 5: 4 with the lexicon's `cells` and `principalParts` and each lexeme's `paradigm` and
#: `regularised` (docs/rules-design.md, stage 4). 4: 3 with the profiles' and schemes' statements in
#: place of `soundAlike` and `variants`, and each lexeme's `leftovers` (ADR 0148). 3: 2 with the
#: token kind `lexical` (it was `word`). 2: lexemes where a bundle had KCs (ADR 0145). 1 defined
#: credits once (ADR 0110).
FORMAT_VERSION = 27


def _composes(compiled: Compiled) -> bool:
    """Whether some unit has a composed sentence (ADR 0171): a release build keeps those of its
    kept sentences, a lexical swap only once the course's sample of them is signed off."""
    return any(unit.composed for unit in compiled.units)


def canonical(data: Any) -> bytes:
    return (
        json.dumps(data, ensure_ascii=False, sort_keys=True, separators=(",", ":")) + "\n"
    ).encode("utf-8")


def sha256(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def credit_id(text: str) -> str:
    """A credit's id in the manifest's `credits`: the first 8 hex digits of its text's sha256."""
    return sha256(text.encode("utf-8"))[:8]


class Credits:
    """The bundle's credits: each text once, by its id."""

    def __init__(self) -> None:
        self.texts: dict[str, str] = {}

    def __call__(self, text: str) -> str:
        """Defines a credit (once) and returns its id."""
        ident = credit_id(text)
        if self.texts.setdefault(ident, text) != text:
            raise ValueError(f"two credits share the id {ident}: {self.texts[ident]!r}, {text!r}")
        return ident


def unit_license(unit: BundleUnit, default: str | None) -> str:
    """A unit file's license: the course's, and with it every other license an item of the unit
    states (a quoted story's or line's, issue #16), as one SPDX expression joined by AND."""
    first = default or "NOASSERTION"
    items = [
        *unit.sentences,
        *(unit.gates or []),
        *(unit.composed or []),
        *(unit.builds or []),
        *(unit.contrasts or []),
        *(unit.stories or []),
    ]
    found = {item.license or first for item in [*items, *(unit.scenarios or [])]}
    for story in unit.stories or []:
        found |= {s.line.license for s in story.steps if s.line is not None and s.line.license}
    return " AND ".join([first, *sorted(found - {first})])


def names_of(course: CourseSource) -> dict[str, Any]:
    """The course's names (ADR 0109), NFC, as the manifest and the bundles' index carry them."""
    data = {
        tag: names.model_dump(mode="json", exclude_none=True)
        for tag, names in (course.names or {}).items()
    }
    text = unicodedata.normalize("NFC", json.dumps(data, ensure_ascii=False))
    return cast(dict[str, Any], json.loads(text))


def tracks_of(course: CourseSource, compiled: Compiled) -> list[dict[str, Any]]:
    """The course's other tracks (ADR 0162) as the manifest carries them: each with the units it
    ships, in its order. A track a release build leaves no unit of is not shipped."""
    out: list[dict[str, Any]] = []
    for track in course.tracks or []:
        own = [u.id for u in compiled.units if u.track == track.id]
        if not own:
            continue
        names = {
            tag: n.model_dump(mode="json", exclude_none=True) for tag, n in track.names.items()
        }
        text = unicodedata.normalize("NFC", json.dumps(names, ensure_ascii=False))
        out.append(
            {"id": track.id, "kind": str(track.kind), "names": json.loads(text), "units": own}
        )
    return out


def _shipped(profile: OrthographyProfile) -> dict[str, Any]:
    """A profile as a bundle carries it: without its `spell` statements (its own and its layers'),
    which only the compiler reads (docs/rules-design.md: a device looks spellings up, it never
    spells a lexical form)."""
    data = profile.model_dump(mode="json", by_alias=True, exclude_none=True)
    data.pop("spell", None)
    # How the pipeline writes new sentences (`nabu gates build`): no device reads it.
    data.pop("writing", None)
    # Which letters are one letter in two shapes: only what names atoms reads it (nabu.atoms).
    data.pop("shapes", None)
    for layer in data.get("annotations", []):
        layer.pop("spell", None)
    return data


def _profile_files(profile: OrthographyProfile) -> list[tuple[str, str, str]]:
    """(role, id, path) of the tables and keyboard a profile needs."""
    out: list[tuple[str, str, str]] = []
    match = profile.match
    if match is not None:
        for table in (
            getattr(match.variants, "table", None),
            getattr(match.homophones, "table", None),
            getattr(match.scriptMismatch, "table", None),
        ):
            if table is not None:
                out.append(("table", table, str(CHARACTERS / f"{table}.json")))
        layout = getattr(match.typo, "layout", None)
        if layout is not None:
            kid = layout.removeprefix("cldr-kbd:").lower()
            out.append(("keyboard", kid, str(KEYBOARDS / f"{kid}.yaml")))
    keyboard = getattr(profile.input, "keyboard", None)
    if keyboard is not None:
        kid = str(getattr(keyboard, "root", keyboard)).removeprefix("cldr-kbd:").lower()
        if not any(role == "keyboard" and ident == kid for role, ident, _ in out):
            out.append(("keyboard", kid, str(KEYBOARDS / f"{kid}.yaml")))
    return out


def tool_versions(
    analyzers: dict[str, Analyzer], tools: set[str] | None = None, uses_icu: bool = True
) -> dict[str, str]:
    """Versions of everything that shaped the bundle; only the analyzers (and ICU) it used."""
    cldr = json.loads((I18N_GENERATED / "cldr-meta.json").read_text(encoding="utf-8"))
    out = {
        "schema": str(FORMAT_VERSION),
        "cldr": cldr["cldrVersion"],
        "unicode.cldr": cldr["unicodeVersion"],
        "unicode.python": unicodedata.unidata_version,
        "nabu-pipeline": metadata.version("nabu-pipeline"),
        **(versions(analyzers) if tools is None else versions(analyzers, tools)),
    }
    if uses_icu:
        out["icu"] = icu_version() or "absent"
    return out


def _used_tools(
    compiled: Compiled, profiles: dict[str, OrthographyProfile]
) -> tuple[set[str], bool]:
    """Segmentation tools of the taught orthographies, and whether ICU shaped the bundle."""
    taught = [profiles[o] for o in compiled.orthographies]
    transforms = any(
        p.transliterate is not None and p.transliterate.via == "cldr-transform" for p in taught
    )
    return {p.segmentation.content for p in taught}, transforms or bool(compiled.course.drills)


def _strings(data: object) -> set[str]:
    """Every string anywhere in parsed JSON."""
    if isinstance(data, str):
        return {data}
    values: list[object] = []
    if isinstance(data, dict):
        values = list(cast(dict[str, object], data).values())
    elif isinstance(data, list):
        values = list(cast(list[object], data))
    return {s for v in values for s in _strings(v)}


def unit_assets(unit: BundleUnit, compiled: Compiled) -> list[str]:
    """The media a unit's items use (Phase 10 per-unit downloads): the pictures of the lexemes it
    names, and the bundled clips of every item id it names (its sentences, drills and story
    lines, the lexemes its nodes and tokens name and those they are made of). An item another
    unit also uses is included in each, so a downloaded unit never misses a clip."""
    # Story lines are items by position ("<story>#<step>"), a string the unit itself never holds;
    # neither does it hold the key of a form one of its tokens writes.
    items = list(iter_items(Content([unit])))
    lines = {item.id for item in items if item.kind == "line"}
    forms = {
        form_key([(str(part.lexeme), part.feats) for part in t.lexemes])
        for item in items
        for tokens in item.forms.values()
        for t in tokens
        if t.lexemes
    }
    named = _strings(unit_json(unit)) | lines | forms
    images = {
        lexeme.image
        for lexeme in compiled.lexicon.lexemes
        if lexeme.image is not None and str(lexeme.id) in named and lexeme.image in compiled.images
    }
    # The gloss dialog lists what a word's lexemes are made of (ADR 0163): the clip of a part no
    # unit names itself (jv's nuwun of matur nuwun) comes with each unit naming a lexeme it is
    # part of. Not its picture: the dialog shows none.
    parts = {str(x.id): [str(m) for m in x.madeOf or []] for x in compiled.lexicon.lexemes}
    voiced = set(named)
    todo = list(named & parts.keys())
    while todo:
        for part in parts.get(todo.pop(), []):
            if part not in voiced:
                voiced.add(part)
                todo.append(part)
    clips = {
        clip.path
        for item in sorted(voiced & compiled.audio_items.keys())
        for clip in compiled.audio_items[item].values()
        if clip.path in compiled.audio_files
    }
    return sorted(images | clips)


def write_bundle(
    compiled: Compiled,
    profiles: dict[str, OrthographyProfile],
    analyzers: dict[str, Analyzer],
    out_dir: Path,
    *,
    release: bool = False,
) -> dict[str, Any]:
    """Writes the bundle into out_dir (replacing it) and returns the manifest. With `release`, the
    compiled course is a release (compiler/release.py) and the manifest says so."""
    if out_dir.exists():
        shutil.rmtree(out_dir)
    out_dir.mkdir(parents=True)
    files: list[dict[str, Any]] = []
    credit = Credits()
    course = compiled.course

    def put(role: str, name: str, data: bytes, license_: str, source: str | None = None) -> str:
        digest = sha256(data)
        # A role's files in a folder of their own; the one lexicon and alias table at the root.
        folder = "" if role in ("lexicon", "aliases") else f"{role}s/"
        rel = f"{folder}{name}.{digest[:16]}.json"
        (out_dir / rel).parent.mkdir(parents=True, exist_ok=True)
        (out_dir / rel).write_bytes(data)
        entry: dict[str, Any] = {
            "path": rel,
            "role": role,
            "sha256": digest,
            "license": license_,
            "bytes": len(data),
        }
        if source is not None:
            entry["credit"] = credit(source)
        files.append(entry)
        return rel

    units: list[dict[str, Any]] = []
    for unit in compiled.units:
        license_ = unit_license(unit, course.license)
        rel = put("unit", unit.id, canonical(unit_json(unit)), license_)
        units.append(
            {"id": unit.id, "file": rel, "assets": unit_assets(unit, compiled)}
            | ({"track": unit.track} if unit.track is not None else {})
        )
    put(
        "lexicon",
        "lexicon",
        canonical(lexicon_json(compiled.lexicon)),
        course.license or "NOASSERTION",
    )
    if compiled.aliases is not None:
        # What each KC id of the course became: what upgrading an older log reads.
        put("aliases", "aliases", canonical(compiled.aliases), course.license or "NOASSERTION")

    seen: set[str] = set()
    latin = latin_orthographies(compiled.course, profiles)
    for orth in [*compiled.orthographies, *compiled.support, *latin]:
        profile = profiles[orth]
        put(
            "profile",
            orth.replace("/", "."),
            canonical(_shipped(profile)),
            "MIT OR Apache-2.0",
        )
        for role, ident, path in _profile_files(profile):
            if f"{role}:{ident}" in seen:
                continue
            seen.add(f"{role}:{ident}")
            raw = Path(path).read_text(encoding="utf-8")
            data: dict[str, Any] = json.loads(raw) if path.endswith(".json") else yamlio.load(raw)
            license_ = str(data.get("license", "MIT OR Apache-2.0"))
            put(role, ident, canonical(data), license_, str(data.get("source", "")) or None)

    for rel, (blob, image_license, image_source) in sorted(compiled.images.items()):
        (out_dir / rel).parent.mkdir(parents=True, exist_ok=True)
        (out_dir / rel).write_bytes(blob)
        entry: dict[str, Any] = {
            "path": rel,
            "role": "image",
            "sha256": sha256(blob),
            "license": image_license,
            "bytes": len(blob),
        }
        if image_source is not None:
            entry["credit"] = credit(image_source)
        files.append(entry)

    for rel, (blob, clip_license, made_by) in sorted(compiled.audio_files.items()):
        (out_dir / rel).parent.mkdir(parents=True, exist_ok=True)
        (out_dir / rel).write_bytes(blob)
        files.append(
            {
                "path": rel,
                "role": "audio",
                "sha256": sha256(blob),
                "license": clip_license,
                "credit": credit(made_by),
                "bytes": len(blob),
            }
        )
    if compiled.audio_items:
        # Each clip names its credit by id, as its file does in the manifest.
        items = {
            item: {speed: clip.bundled(credit(clip.credit)) for speed, clip in clips.items()}
            for item, clips in compiled.audio_items.items()
        }
        index = BundleAudio.model_validate({"items": items})
        index_blob = canonical(index.model_dump(mode="json", by_alias=True, exclude_none=True))
        rel = f"audio/index.{sha256(index_blob)[:16]}.json"
        (out_dir / rel).write_bytes(index_blob)
        license_ = course.license or "NOASSERTION"
        files.append(
            {
                "path": rel,
                "role": "audio-index",
                "sha256": sha256(index_blob),
                "license": license_,
                "bytes": len(index_blob),
            }
        )

    manifest: dict[str, Any] = {
        "formatVersion": FORMAT_VERSION,
        "course": course.id,
        "target": course.target,
        "orthographies": compiled.orthographies,
        "support": compiled.support,
        "lexicon": course.lexicon,
        **({"variety": course.variety} if course.variety is not None else {}),
        **({"registers": list(course.registers)} if course.registers else {}),
        # Situations that call for each register (ADR 0175): what a unit's prompts may name.
        **(
            {
                "situations": [
                    {"id": str(x.id), "register": str(x.register_)} for x in course.situations
                ]
            }
            if course.situations
            else {}
        ),
        # What the app calls the course and its orthographies (ADR 0109): course data, not messages.
        **({"names": names_of(course)} if course.names else {}),
        # Only where the course names them (ADR 0071): other manifests stay as they were.
        **({"facets": list(course.facets)} if course.facets else {}),
        # Only an iffy voice is flagged (ADR 0091): good is the default, a bad one ships no clips.
        **(
            {"audioQuality": "iffy"}
            if course.audio is not None and course.audio.quality == "iffy"
            else {}
        ),
        # Only where the course says (ADR 0077).
        **(
            {"placement": course.placement.model_dump(exclude_none=True)}
            if course.placement is not None
            else {}
        ),
        # Only where the course switched it on (ADR 0152): its words are asked by their parts.
        **({"wordParts": True} if course.wordParts else {}),
        # Only where the course composes (ADR 0171): its composed sentences are asked.
        **({"composed": True} if course.composed and _composes(compiled) else {}),
        # Only where the course asks words it never writes to be built (ADR 0172 §4).
        **({"builds": True} if course.builds and any(u.builds for u in compiled.units) else {}),
        "versions": tool_versions(analyzers, *_used_tools(compiled, profiles)),
        "files": sorted(files, key=lambda f: f["path"]),
        "credits": dict(sorted(credit.texts.items())),
        "units": units,
        # Only where the course has other tracks (ADR 0162).
        **({"tracks": tracks} if (tracks := tracks_of(course, compiled)) else {}),
        "licenses": dict(sorted(compiled.licenses.items())),
        "provenance": dict(sorted(compiled.provenance.items())),
    }
    if release:
        manifest["release"] = True
    manifest["id"] = sha256(canonical(manifest))
    BundleManifest.model_validate(manifest)
    (out_dir / "manifest.json").write_bytes(canonical(manifest))
    return manifest
