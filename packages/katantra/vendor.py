#!/usr/bin/env python3
"""Copies the parts of a Katantra release that a project uses into it, and checks them later.

    python3 vendor.py add --from ../katantra/dist --to vendor/katantra --languages jv uz --parts tables python
    python3 vendor/katantra/vendor.py check
    python3 vendor/katantra/vendor.py update --from katantra-0.2.0.zip
    python3 vendor/katantra/vendor.py save --to ../katantra

`--from` is a built `dist/` folder, a release's .zip, or a checkout of Katantra, whose sources are taken as they are.
A project that changes a language beside its own work edits its copy, then `save`s it: each file edited is merged into
the checkout, against the file as the copy was taken. Commit it there, then `update --from` the checkout. What was chosen, the version and each file's checksum are kept
in `katantra.lock.json` beside the files, to be committed with them, so a project never needs Katantra to be built or
run. Needs Python 3.10 or later and nothing else.
"""

# SPDX-License-Identifier: MIT OR Apache-2.0
from __future__ import annotations

import argparse
import hashlib
import json
import subprocess
import sys
import tempfile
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
    # The sources, at the paths they have in Katantra: what `save` can take back.
    "lexicons": ["languages/{}/language.yaml", "languages/{}/lexemes.yaml", "languages/{}/vocalizations/", "languages/gloss-labels.yaml"],
}
#: The parts whose files are Katantra's sources, unchanged.
SOURCES = ("languages/",)
#: The licences that go with each part.
LICENCES = {"tables": ["LICENSE-DATA"], "grammar": ["LICENSE-DATA"], "lexicons": ["LICENSE-DATA"]}
CODE = ["LICENSE-MIT", "LICENSE-APACHE"]
#: This script, which goes with every copy: a project checks and updates itself with it.
SELF = "vendor.py"


def reader(source: Path) -> Callable[[str], bytes]:
    if (source / "tools" / "build.ts").is_file():
        subprocess.run(["node", "tools/build.ts", "--source"], cwd=source, check=True)
        source = source / "dist-source"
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


def changed(root: Path, lock: dict[str, Any]) -> list[tuple[str, str]]:
    out: list[tuple[str, str]] = []
    for name, sha in lock["files"].items():
        path = safe(root, name)
        if not path.is_file():
            out.append((name, "missing"))
        elif digest(path.read_bytes()) != sha:
            out.append((name, "changed"))
    return out


def copy(source: Path, root: Path, languages: list[str], parts: list[str], *, over: bool = False) -> None:
    read = reader(source)
    manifest = json.loads(read("manifest.json"))
    if manifest["format"] != 1:
        raise SystemExit(f"a release of format {manifest['format']}: take the vendor.py that comes with it")
    unknown = [x for x in languages if x not in manifest["languages"]]
    if unknown:
        raise SystemExit(f"no language {', '.join(unknown)}: there are {', '.join(manifest['languages'])}")
    wanted = [SELF, *CODE]
    for part in parts:
        for x in languages if any("{}" in p for p in PARTS[part]) else [""]:
            prefixes = [p.format(x) for p in PARTS[part]]
            found = [f for f in manifest["files"] if any(f == p or (p.endswith("/") and f.startswith(p)) for p in prefixes)]
            own = [f for f in found if not x or x in f.replace(".", "/").split("/")]
            if not own:
                raise SystemExit(f"the release has no {part} of {x or 'this build'} (a language may have no lexicon; a checkout has no tables)")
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
    # An edited file that the release holds as it was edited (it was saved there) is no loss.
    same = {n for n, d in files.items() if safe(root, n).is_file() and safe(root, n).read_bytes() == d}
    edited = [f"{n}: changed" for n, how in changed(root, old) if how == "changed" and n not in same]
    foreign = [f"{n}: not from Katantra" for n in files if n not in old["files"] and n not in same and safe(root, n).exists()]
    if over:
        edited = []
    if edited or foreign:
        raise SystemExit("\n".join([*edited, *foreign, "nothing was written: `save` these first, or move them away"]))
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
    if source.is_dir() and (source / "tools" / "build.ts").is_file():
        pushed = subprocess.run(["git", "-C", str(source), "branch", "-r", "--contains", "HEAD"], capture_output=True, text=True, check=False).stdout
        if manifest["commit"].endswith("+") or not pushed.strip():
            print(f"note: commit and push {source}, then update again: this copy is of no commit others can get")
    print(f"katantra {manifest['version']}: {len(files)} files, {sum(map(len, files.values())) // 1024} KB in {root}")


def save(root: Path, lock: dict[str, Any], checkout: Path) -> int:
    """Merges the files edited in a copy into a checkout of Katantra. Returns how many it could not merge whole."""
    edits = changed(root, lock)
    if not edits:
        print("nothing is edited")
        return 0
    if lock["commit"].endswith("+"):
        raise SystemExit("the copy was taken from uncommitted files, so there is nothing to merge against: `update` it first")
    stuck = [n for n, how in edits if how == "missing" or not n.startswith(SOURCES)]
    if stuck:
        raise SystemExit("\n".join([*(f"{n}: not a source `save` takes back" for n in stuck), "nothing was saved"]))
    conflicts = 0
    for name, _ in edits:
        found = subprocess.run(["git", "-C", str(checkout), "show", f"{lock['commit']}:{name}"], capture_output=True, check=False)
        if found.returncode != 0:
            raise SystemExit(f"{checkout} does not know the commit the copy is of ({lock['commit'][:10]}): git fetch there")
        base, mine, theirs = found.stdout, safe(root, name).read_bytes(), safe(checkout, name)
        if theirs.is_file() and theirs.read_bytes() != base:
            with tempfile.TemporaryDirectory() as tmp:
                paths = [Path(tmp) / x for x in ("mine", "base")]
                for path, data in zip(paths, (mine, base), strict=True):
                    path.write_bytes(data)
                labels = ["-L", "Katantra", "-L", "as it was copied", "-L", "this copy"]
                merged = subprocess.run(["git", "merge-file", *labels, str(theirs), str(paths[1]), str(paths[0])], check=False)
            if merged.returncode != 0:
                conflicts += 1
                print(f"{name}: CONFLICT, marked in {theirs}")
                continue
            # The copy has the merged file too, so that `update` finds nothing of its own in it.
            safe(root, name).write_bytes(theirs.read_bytes())
            print(f"{name}: merged")
        else:
            theirs.parent.mkdir(parents=True, exist_ok=True)
            theirs.write_bytes(mine)
            print(f"{name}: saved")
    more = " --discard-edits (they are in the files you mended)" if conflicts else ""
    print(f"next, in {checkout}: npm test, commit and push; then here: vendor.py update --from {checkout}{more}")
    return conflicts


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
    update.add_argument("--discard-edits", action="store_true", help="write over the files edited here")
    check = commands.add_parser("check", help="compare the files with the lock")
    check.add_argument("folder", type=Path, nargs="?", default=HERE)
    back = commands.add_parser("save", help="merge the sources edited here into a checkout of Katantra")
    back.add_argument("folder", type=Path, nargs="?", default=HERE)
    back.add_argument("--to", dest="checkout", type=Path, required=True)
    a = parser.parse_args(argv)
    if a.command != "add" and not (a.folder / LOCK).is_file():
        raise SystemExit(f"{a.folder} has no {LOCK}: name the folder that has")
    if a.command == "add":
        copy(a.source, a.to, a.languages, a.parts)
        return 0
    lock = json.loads((a.folder / LOCK).read_text(encoding="utf-8"))
    if a.command == "update":
        copy(a.source, a.folder, lock["languages"], lock["parts"], over=a.discard_edits)
        return 0
    if a.command == "save":
        return 1 if save(a.folder, lock, a.checkout) else 0
    problems = [f"{name}: {how}" for name, how in changed(a.folder, lock)]
    print("\n".join(problems) if problems else f"katantra {lock['version']}: {len(lock['files'])} files as released")
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
