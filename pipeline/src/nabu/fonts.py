"""Derived fonts (ADR 0151): built from pinned sources by the font manifest, never committed.

The manifest (packages/ui/src/fonts/manifest.json) lists each font: its source (a URL pinned by
commit and sha256), its license (the same), its subset and its output (a path under the gitignored
build directory and the sha256 the build must give). `nabu fonts build` fetches what it lacks into a
cache, checks every sha256, subsets with the fontTools and brotli the uv lock pins (the `fonts`
group) and writes each output with its license text beside it. An output already there with its
sha256 is kept.
"""

from __future__ import annotations

import hashlib
import json
import os
import shutil
import tempfile
import time
import urllib.error
import urllib.request
from dataclasses import dataclass
from pathlib import Path
from typing import Any

from nabu.paths import REPO

MANIFEST = REPO / "packages" / "ui" / "src" / "fonts" / "manifest.json"
OUT = REPO / "packages" / "ui" / "src" / "fonts" / "built"
CACHE = Path(os.environ.get("NABU_FONTS_CACHE", REPO / ".cache" / "fonts"))


# Seconds before each further round of tries at a download: a busy host (503) may answer later
# (#629).
RETRY_WAITS = (2.0, 5.0, 15.0)


class FontError(Exception):
    """A source, license or output that does not match its pin, or a manifest not well formed."""


@dataclass(frozen=True)
class Pinned:
    url: str
    sha256: str
    mirrors: tuple[str, ...] = ()
    """The same file on other hosts, asked where the first is busy; the sha256 holds for all."""

    @property
    def name(self) -> str:
        return self.url.rstrip("/").rsplit("/", 1)[-1]


@dataclass(frozen=True)
class Font:
    id: str
    source: Pinned
    license: Pinned
    spdx: str
    subset: dict[str, Any]
    output: str
    output_sha256: str


def _pinned(entry: dict[str, Any], where: str) -> Pinned:
    url, sha = entry.get("url"), entry.get("sha256")
    if not isinstance(url, str) or not isinstance(sha, str) or len(sha) != 64:
        raise FontError(f"{where}: needs a url and a sha256")
    mirrors: list[Any] = entry.get("mirrors", [])
    if not all(isinstance(mirror, str) for mirror in mirrors):
        raise FontError(f"{where}: mirrors is a list of urls")
    return Pinned(url, sha.lower(), tuple(mirrors))


def load_manifest(path: Path = MANIFEST) -> list[Font]:
    data = json.loads(path.read_text(encoding="utf-8"))
    fonts: list[Font] = []
    for entry in data["fonts"]:
        fid = entry["id"]
        output = entry["output"]
        file = output["file"]
        if Path(file).is_absolute() or ".." in Path(file).parts:
            raise FontError(f"{fid}: the output must be a path inside the build directory")
        fonts.append(
            Font(
                id=fid,
                source=_pinned(entry["source"], f"{fid}.source"),
                license=_pinned(entry["license"], f"{fid}.license"),
                spdx=entry["license"]["spdx"],
                subset=entry["subset"],
                output=file,
                output_sha256=output["sha256"].lower(),
            )
        )
    ids = [f.id for f in fonts]
    if len(set(ids)) != len(ids):
        raise FontError("font ids must be unique")
    return fonts


def sha256(path: Path) -> str:
    digest = hashlib.sha256()
    with path.open("rb") as f:
        for block in iter(lambda: f.read(1 << 20), b""):
            digest.update(block)
    return digest.hexdigest()


def passing(error: OSError) -> bool:
    """Whether a failed download may succeed if tried again: the host busy or failing (429, 5xx), or
    no answer; never another HTTP error (a URL that is wrong stays wrong)."""
    if isinstance(error, urllib.error.HTTPError):
        return error.code == 429 or error.code >= 500
    return True


def download(*urls: str) -> bytes:
    """The body at the first of the URLs that answers. All are asked before each of RETRY_WAITS, and
    once after the last; one whose failure will not pass (a 404) is not asked again."""
    left = list(urls)
    failure: OSError | None = None
    for wait in (0.0, *RETRY_WAITS):
        if wait > 0:
            time.sleep(wait)
        for url in tuple(left):
            try:
                return _read(url)
            except OSError as error:
                failure = error
                if not passing(error):
                    left.remove(url)
        if not left:
            break
    raise failure or FontError("a download needs a url")


def _read(url: str) -> bytes:
    with urllib.request.urlopen(url, timeout=120) as response:
        body: bytes = response.read()
    return body


def fetch(pinned: Pinned, cache: Path = CACHE) -> Path:
    """The pinned file, from the cache or fetched into it; its sha256 checked either way."""
    cached = cache / f"{pinned.sha256}-{pinned.name}"
    if cached.exists() and sha256(cached) == pinned.sha256:
        return cached
    cache.mkdir(parents=True, exist_ok=True)
    body = download(pinned.url, *pinned.mirrors)
    got = hashlib.sha256(body).hexdigest()
    if got != pinned.sha256:
        raise FontError(f"{pinned.url}: sha256 {got}, the manifest pins {pinned.sha256}")
    partial = cached.with_suffix(cached.suffix + ".part")
    partial.write_bytes(body)
    partial.replace(cached)
    return cached


def subset_args(font: Font, source: Path, out: Path) -> list[str]:
    """pyftsubset's arguments for a font's subset: the command its README used to give."""
    s = font.subset
    args = [str(source), f"--unicodes={','.join(s['unicodes'])}"]
    args.append(f"--layout-features={','.join(s.get('layoutFeatures', ['*']))}")
    args.append(f"--flavor={s['flavor']}")
    if "nameIds" in s:
        args.append(f"--name-IDs={','.join(str(i) for i in s['nameIds'])}")
    if s.get("nameLegacy"):
        args.append("--name-legacy")
    if "nameLanguages" in s:
        args.append(f"--name-languages={','.join(str(i) for i in s['nameLanguages'])}")
    args.append(f"--output-file={out}")
    return args


def _subset(args: list[str]) -> None:
    from fontTools import subset  # pyright: ignore[reportMissingTypeStubs]

    # pyftsubset itself: it may warn of tables it drops (FFTM, PUAA); the output's sha256 is pinned.
    subset.main(args)  # pyright: ignore[reportUnknownMemberType]


@dataclass(frozen=True)
class Built:
    font: Font
    path: Path
    kept: bool


def up_to_date(font: Font, out: Path = OUT) -> bool:
    target = out / font.output
    license_file = target.parent / font.license.name
    return (
        target.exists()
        and license_file.exists()
        and sha256(target) == font.output_sha256
        and sha256(license_file) == font.license.sha256
    )


def build(
    fonts: list[Font], out: Path = OUT, cache: Path = CACHE, force: bool = False
) -> list[Built]:
    built: list[Built] = []
    for font in fonts:
        target = out / font.output
        if not force and up_to_date(font, out):
            built.append(Built(font, target, kept=True))
            continue
        source = fetch(font.source, cache)
        license_text = fetch(font.license, cache)
        target.parent.mkdir(parents=True, exist_ok=True)
        with tempfile.TemporaryDirectory() as tmp:
            made = Path(tmp) / target.name
            _subset(subset_args(font, source, made))
            got = sha256(made)
            if got != font.output_sha256:
                raise FontError(
                    f"{font.id}: the build gives sha256 {got}, "
                    f"the manifest pins {font.output_sha256}. If the source, fontTools or brotli "
                    "changed on purpose and the visual matrix agrees, pin the new sha256 there."
                )
            shutil.copyfile(made, target)
        shutil.copyfile(license_text, target.parent / font.license.name)
        built.append(Built(font, target, kept=False))
    return built
