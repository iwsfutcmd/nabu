import os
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


def compiled_course(cli: CoreCli, course: str) -> tuple[Diagnostics, Compiled | None]:
    """courses/<course> compiled once per test process (every profile and analyzer), for tests that
    only read it: a course compile takes seconds, and some twenty test files used to make their own.
    Never change what it returns; a test that edits a course copies it and compiles the copy."""
    if course not in _compiled:
        _compiled[course] = compile_course(
            ROOT / "courses" / course, cli, load_profiles(), analyzers_by_tool()
        )
    return _compiled[course]
