#!/usr/bin/env python3
"""Copies the parts of a Katantra release that a project uses into it, and checks them later.

    python3 vendor.py add --from ../katantra/dist --to vendor/katantra --languages jv uz --parts tables python
    python3 vendor/katantra/vendor.py check
    python3 vendor/katantra/vendor.py update --from katantra-0.2.0.zip

`--from` is a built `dist/` folder or a release's .zip. What was chosen, the version and each file's checksum are kept
in `katantra.lock.json` beside the files, to be committed with them, so a project never needs Katantra to be built or
run. Needs Python 3.10 or later and nothing else.
"""

# SPDX-License-Identifier: MIT OR Apache-2.0
from __future__ import annotations

import argparse
import hashlib
import json
import sys
import zipfile
from collections.abc import Callable
from pathlib import Path, PurePosixPath
from typing import Any

LOCK = "katantra.lock.json"
HERE = Path(__file__).resolve().parent
#: What a part holds: the files whose path begins so, `{}` a language chosen.
PARTS = {
    "tables": ["tables/{}/"],
    "grammar": ["grammar/{}.json"],
    "engine": ["engine/katantra.mjs", "engine/katantra.d.mts", "engine/types/"],
    "engine-src": ["engine/src/"],
    "engine-iife": ["engine/katantra.iife.js"],
    "python": ["python/katantra.py"],
    "schemas": ["schemas/"],
    "spec": ["spec/"],
}
#: The licences that go with each part.
LICENCES = {"tables": ["LICENSE-DATA"], "grammar": ["LICENSE-DATA"]}
CODE = ["LICENSE-MIT", "LICENSE-APACHE"]
#: This script, which goes with every copy: a project checks and updates itself with it.
SELF = "vendor.py"


def reader(source: Path) -> Callable[[str], bytes]:
    if source.is_dir():
        return lambda name: (source / name).read_bytes()
    archive = zipfile.ZipFile(source)
    return archive.read


def digest(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()


def safe(root: Path, name: str) -> Path:
    path = PurePosixPath(name)
    if path.is_absolute() or ".." in path.parts or "\\" in name:
        raise SystemExit(f"{name} is outside the folder")
    return root / path


def changed(root: Path, lock: dict[str, Any]) -> list[str]:
    out: list[str] = []
    for name, sha in lock["files"].items():
        path = safe(root, name)
        if not path.is_file():
            out.append(f"{name}: missing")
        elif digest(path.read_bytes()) != sha:
            out.append(f"{name}: changed")
    return out


def copy(source: Path, root: Path, languages: list[str], parts: list[str]) -> None:
    read = reader(source)
    manifest = json.loads(read("manifest.json"))
    if manifest["format"] != 1:
        raise SystemExit(f"a release of format {manifest['format']}: take the vendor.py that comes with it")
    unknown = [x for x in languages if x not in manifest["languages"]]
    if unknown:
        raise SystemExit(f"no language {', '.join(unknown)}: there are {', '.join(manifest['languages'])}")
    wanted = [SELF, *CODE]
    for part in parts:
        prefixes = [p.format(x) for p in PARTS[part] for x in (languages if "{}" in p else [""])]
        for prefix in prefixes:
            found = [f for f in manifest["files"] if f == prefix or (prefix.endswith("/") and f.startswith(prefix))]
            if not found:
                raise SystemExit(f"the release has no {prefix} (a language with no lexicon has no tables)")
            wanted += found
        wanted += LICENCES.get(part, CODE)
    files: dict[str, bytes] = {}
    for name in sorted(set(wanted)):
        data = read(name)
        if digest(data) != manifest["files"][name]["sha256"]:
            raise SystemExit(f"{name}: not the file its release lists")
        files[name] = data
    # Files changed by hand are never written over, nor files that were not put here by this script.
    lock_path = root / LOCK
    old = json.loads(lock_path.read_text(encoding="utf-8")) if lock_path.is_file() else {"files": {}}
    edited = [c for c in changed(root, old) if c.endswith("changed")]
    foreign = [f"{n}: not from Katantra" for n in files if n not in old["files"] and safe(root, n).exists()]
    if edited or foreign:
        raise SystemExit("\n".join([*edited, *foreign, "nothing was written: move these away first"]))
    for name in set(old["files"]) - set(files):
        safe(root, name).unlink(missing_ok=True)
    for name, data in files.items():
        path = safe(root, name)
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_bytes(data)
    lock = {
        "version": manifest["version"],
        "commit": manifest["commit"],
        "languages": sorted(languages),
        "parts": sorted(parts),
        "files": {n: digest(d) for n, d in files.items()},
    }
    lock_path.write_text(json.dumps(lock, indent=1) + "\n", encoding="utf-8")
    print(f"katantra {manifest['version']}: {len(files)} files, {sum(map(len, files.values())) // 1024} KB in {root}")


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(description=(__doc__ or "").split("\n\n")[0])
    commands = parser.add_subparsers(dest="command", required=True)
    add = commands.add_parser("add", help="copy languages and parts into a project")
    add.add_argument("--from", dest="source", type=Path, required=True)
    add.add_argument("--to", type=Path, required=True)
    add.add_argument("--languages", nargs="*", default=[])
    add.add_argument("--parts", nargs="+", choices=list(PARTS), default=["tables"])
    update = commands.add_parser("update", help="the same languages and parts from another release")
    update.add_argument("folder", type=Path, nargs="?", default=HERE)
    update.add_argument("--from", dest="source", type=Path, required=True)
    check = commands.add_parser("check", help="compare the files with the lock")
    check.add_argument("folder", type=Path, nargs="?", default=HERE)
    a = parser.parse_args(argv)
    if a.command != "add" and not (a.folder / LOCK).is_file():
        raise SystemExit(f"{a.folder} has no {LOCK}: name the folder that has")
    if a.command == "add":
        copy(a.source, a.to, a.languages, a.parts)
        return 0
    lock = json.loads((a.folder / LOCK).read_text(encoding="utf-8"))
    if a.command == "update":
        copy(a.source, a.folder, lock["languages"], lock["parts"])
        return 0
    problems = changed(a.folder, lock)
    print("\n".join(problems) if problems else f"katantra {lock['version']}: {len(lock['files'])} files as released")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
