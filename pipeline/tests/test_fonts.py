# pyright: reportUnknownMemberType=false, reportMissingTypeStubs=false, reportAttributeAccessIssue=false
"""Derived fonts (ADR 0151): the manifest, the subset's arguments and the pinned build, offline."""

from __future__ import annotations

import hashlib
import json
import urllib.error
from dataclasses import replace
from email.message import Message
from pathlib import Path
from urllib.parse import urlsplit

import pytest
from fontTools.fontBuilder import FontBuilder
from fontTools.pens.ttGlyphPen import TTGlyphPen

from nabu import fonts
from nabu.fonts import Font, FontError, Pinned


def test_manifest_loads_and_subsets_as_the_readme_says() -> None:
    [sitelen] = fonts.load_manifest()
    assert sitelen.id == "sitelen-seli-kiwen-juniko"
    assert sitelen.spdx == "OFL-1.1"
    args = fonts.subset_args(sitelen, Path("sitelenselikiwenjuniko.ttf"), Path("out.woff2"))
    # The command packages/ui/src/fonts/README.md gives (the committed subset's, byte for byte).
    assert args == [
        "sitelenselikiwenjuniko.ttf",
        "--unicodes=U+0020,U+003A,U+200D,U+3000,U+F1900-F19FF",
        "--layout-features=*",
        "--flavor=woff2",
        "--name-IDs=*",
        "--name-legacy",
        "--name-languages=*",
        "--output-file=out.woff2",
    ]


def _font(path: Path) -> None:
    fb = FontBuilder(1000, isTTF=True)
    names = [".notdef", "space", "colon", "a"]
    fb.setupGlyphOrder(names)
    fb.setupCharacterMap({0x20: "space", 0x3A: "colon", 0x61: "a"})
    pen = TTGlyphPen(None)
    pen.moveTo((100, 0))
    pen.lineTo((100, 500))
    pen.lineTo((400, 500))
    pen.closePath()
    box = pen.glyph()
    fb.setupGlyf({n: box for n in names})
    fb.setupHorizontalMetrics({n: (500, 100) for n in names})
    fb.setupHorizontalHeader(ascent=800, descent=-200)
    fb.setupNameTable({"familyName": "Test", "styleName": "Regular"})
    fb.setupOS2()
    fb.setupPost()
    fb.font["head"].created = fb.font["head"].modified = 0
    fb.save(str(path))


def _sha(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def _manifest(tmp: Path, output_sha: str) -> Font:
    source, license_file = tmp / "src" / "test.ttf", tmp / "src" / "OFL.txt"
    source.parent.mkdir(parents=True)
    _font(source)
    license_file.write_text(
        "This Font Software is licensed under the SIL Open Font License, Version 1.1.\n"
    )
    entry = {
        "id": "test",
        "source": {"url": source.as_uri(), "sha256": _sha(source)},
        "license": {"spdx": "OFL-1.1", "url": license_file.as_uri(), "sha256": _sha(license_file)},
        "subset": {"unicodes": ["U+0020", "U+003A"], "layoutFeatures": ["*"], "flavor": "woff"},
        "output": {"file": "test/test.woff", "sha256": output_sha},
    }
    manifest = tmp / "manifest.json"
    manifest.write_text(json.dumps({"fonts": [entry]}))
    [font] = fonts.load_manifest(manifest)
    return font


def test_build_checks_every_pin_and_keeps_what_is_built(tmp_path: Path) -> None:
    probe = _manifest(tmp_path / "probe", "0" * 64)
    with pytest.raises(FontError, match=r"the build gives sha256 [0-9a-f]{64}") as failed:
        fonts.build([probe], out=tmp_path / "probe-out", cache=tmp_path / "cache")
    made = str(failed.value).split("sha256 ")[1].split(",")[0]

    font = _manifest(tmp_path / "real", made)
    out, cache = tmp_path / "out", tmp_path / "cache2"
    [first] = fonts.build([font], out=out, cache=cache)
    assert not first.kept and _sha(first.path) == made
    assert (first.path.parent / "OFL.txt").exists()
    assert fonts.up_to_date(font, out)
    [again] = fonts.build([font], out=out, cache=cache)
    assert again.kept
    # The same build twice gives the same bytes.
    [forced] = fonts.build([font], out=out, cache=cache, force=True)
    assert not forced.kept and _sha(forced.path) == made


def test_a_source_that_is_not_the_pinned_one_fails(tmp_path: Path) -> None:
    font = _manifest(tmp_path, "0" * 64)
    wrong = replace(font, source=Pinned(font.source.url, "f" * 64))
    with pytest.raises(FontError, match=r"the manifest pins f{64}"):
        fonts.build([wrong], out=tmp_path / "out", cache=tmp_path / "cache")


def test_an_output_outside_the_build_directory_is_refused(tmp_path: Path) -> None:
    manifest = tmp_path / "manifest.json"
    pin = {"url": "file:///x", "sha256": "0" * 64}
    entry = {
        "id": "x",
        "source": pin,
        "license": {**pin, "spdx": "OFL-1.1"},
        "subset": {},
        "output": {"file": "../x.woff2", "sha256": "0" * 64},
    }
    manifest.write_text(json.dumps({"fonts": [entry]}))
    with pytest.raises(FontError, match="inside the build directory"):
        fonts.load_manifest(manifest)


def _failing(
    monkeypatch: pytest.MonkeyPatch, failures: list[OSError]
) -> tuple[list[str], list[float]]:
    """Downloads that fail so, then give b"font": the URLs asked for and the waits."""
    asked: list[str] = []
    waited: list[float] = []

    def read(url: str) -> bytes:
        asked.append(url)
        if failures:
            raise failures.pop(0)
        return b"font"

    monkeypatch.setattr(fonts, "_read", read)
    monkeypatch.setattr(fonts.time, "sleep", waited.append)
    return asked, waited


def _http(code: int) -> urllib.error.HTTPError:
    return urllib.error.HTTPError("https://x.test/f.ttf", code, "no", Message(), None)


def test_a_download_is_tried_again_while_the_failure_may_pass(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    asked, waited = _failing(monkeypatch, [_http(503), TimeoutError(), _http(429)])
    pinned = Pinned("https://x.test/f.ttf", hashlib.sha256(b"font").hexdigest())
    assert fonts.fetch(pinned, tmp_path).read_bytes() == b"font"
    assert len(asked) == 4
    assert waited == list(fonts.RETRY_WAITS)


def test_a_download_gives_up_after_the_last_wait(monkeypatch: pytest.MonkeyPatch) -> None:
    asked, _ = _failing(monkeypatch, [_http(503) for _ in range(9)])
    with pytest.raises(urllib.error.HTTPError):
        fonts.download("https://x.test/f.ttf")
    assert len(asked) == len(fonts.RETRY_WAITS) + 1


def test_a_wrong_url_or_a_wrong_sha256_is_never_tried_again(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    asked, waited = _failing(monkeypatch, [_http(404)])
    with pytest.raises(urllib.error.HTTPError):
        fonts.download("https://x.test/f.ttf")
    with pytest.raises(FontError, match="sha256"):
        fonts.fetch(Pinned("https://x.test/f.ttf", "0" * 64), tmp_path)
    assert len(asked) == 2, "once each"
    assert waited == []


def test_a_mirror_is_asked_at_once_where_the_host_is_busy(
    monkeypatch: pytest.MonkeyPatch, tmp_path: Path
) -> None:
    asked, waited = _failing(monkeypatch, [_http(503)])
    pinned = Pinned(
        "https://x.test/f.ttf", hashlib.sha256(b"font").hexdigest(), ("https://y.test/f.ttf",)
    )
    assert fonts.fetch(pinned, tmp_path).read_bytes() == b"font"
    assert asked == ["https://x.test/f.ttf", "https://y.test/f.ttf"]
    assert waited == []


def test_only_hosts_whose_failure_may_pass_are_asked_again(monkeypatch: pytest.MonkeyPatch) -> None:
    asked, waited = _failing(monkeypatch, [_http(503), _http(404)])
    assert fonts.download("https://x.test/f.ttf", "https://y.test/f.ttf") == b"font"
    assert asked == ["https://x.test/f.ttf", "https://y.test/f.ttf", "https://x.test/f.ttf"]
    assert waited == [fonts.RETRY_WAITS[0]]


def test_a_404_in_the_last_round_still_ends_in_the_failure(monkeypatch: pytest.MonkeyPatch) -> None:
    rounds = len(fonts.RETRY_WAITS)
    asked, _ = _failing(monkeypatch, [*(_http(503) for _ in range(2 * rounds + 1)), _http(404)])
    with pytest.raises(urllib.error.HTTPError):
        fonts.download("https://x.test/f.ttf", "https://y.test/f.ttf")
    assert len(asked) == 2 * (rounds + 1)


def test_every_pinned_file_has_a_mirror_on_another_host() -> None:
    for font in fonts.load_manifest():
        for pinned in (font.source, font.license):
            hosts = {urlsplit(url).hostname for url in (pinned.url, *pinned.mirrors)}
            assert len(hosts) > 1, f"{font.id}: {pinned.name} is on one host only"
