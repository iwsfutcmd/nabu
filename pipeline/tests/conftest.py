import fcntl
import os
import pickle
import shutil
import tempfile
from collections.abc import Iterator
from pathlib import Path

import pytest

from nabu.analyzers import analyzers_by_tool
from nabu.compiler import Diagnostics, compile_course, load_profiles
from nabu.compiler.build import Compiled
from nabu.corecli import CoreCli

ROOT = Path(__file__).resolve().parents[2]
SCHEMAS = ROOT / "schemas"
PROFILES = ROOT / "profiles"
EXAMPLES = SCHEMAS / "examples"
CORE_CLI = ROOT / "packages" / "core-cli" / "src" / "main.ts"
FIXTURES = Path(__file__).parent / "fixtures"
# CI sets this so missing analyzers or ICU fail instead of skipping.
REQUIRE_TOOLS = os.environ.get("NABU_REQUIRE_TOOLS") == "1"

__all__ = [
    "CORE_CLI",
    "EXAMPLES",
    "FIXTURES",
    "PROFILES",
    "REQUIRE_TOOLS",
    "ROOT",
    "SCHEMAS",
    "CoreCli",
    "compiled_course",
]


@pytest.fixture(scope="session")
def core_cli() -> Iterator[CoreCli]:
    c = CoreCli()
    yield c
    c.close()


_compiled: dict[str, tuple[Diagnostics, Compiled | None]] = {}
#: Where xdist workers share their compiles for one run: set by the controlling process before it
#: starts the workers, which inherit it.
_SHARED = "NABU_TEST_COMPILES"
_shared_key = pytest.StashKey[str]()


def pytest_configure(config: pytest.Config) -> None:
    if not hasattr(config, "workerinput") and _SHARED not in os.environ:
        os.environ[_SHARED] = tempfile.mkdtemp(prefix="nabu-compiles-")
        config.stash[_shared_key] = os.environ[_SHARED]


def pytest_unconfigure(config: pytest.Config) -> None:
    shared = config.stash.get(_shared_key, None)
    if shared is not None:
        shutil.rmtree(shared, ignore_errors=True)
        os.environ.pop(_SHARED, None)


def _compile(cli: CoreCli, course: str) -> tuple[Diagnostics, Compiled | None]:
    return compile_course(ROOT / "courses" / course, cli, load_profiles(), analyzers_by_tool())


def compiled_course(cli: CoreCli, course: str) -> tuple[Diagnostics, Compiled | None]:
    """courses/<course> compiled once per test run (every profile and analyzer), for tests that
    only read it: a course compile takes seconds, and some twenty test files used to make their own.
    Under xdist the first worker to need a course compiles it and the others load its pickle.
    Never change what it returns; a test that edits a course copies it and compiles the copy."""
    if course in _compiled:
        return _compiled[course]
    shared = os.environ.get(_SHARED)
    if shared is None or "PYTEST_XDIST_WORKER" not in os.environ:
        _compiled[course] = _compile(cli, course)
        return _compiled[course]
    stored = Path(shared) / f"{course}.pickle"
    with (Path(shared) / f"{course}.lock").open("w") as lock:
        fcntl.flock(lock, fcntl.LOCK_EX)
        if stored.exists():
            _compiled[course] = pickle.loads(stored.read_bytes())
        else:
            _compiled[course] = _compile(cli, course)
            partial = stored.with_suffix(".partial")
            partial.write_bytes(pickle.dumps(_compiled[course], protocol=pickle.HIGHEST_PROTOCOL))
            partial.replace(stored)
    return _compiled[course]
