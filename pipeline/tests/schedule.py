"""The longest tests first, on every xdist worker at once.

pytest-xdist's `worksteal` scheduler hands each worker a contiguous share of the collection (the
first quarter to one, the next to another) and lets an idle worker steal from the end of a busy
one's queue, by count. In collection order the tests that compile a course of their own
(test_gate_builder, test_compose: a minute or more each) sit together, so one worker held several
of them while the others had finished, and the run's last tests ran one at a time.

`deal` orders the collection so that each worker's share starts with its part of the long tests,
dealt longest first to the share with the least time in it so far; every share keeps the number of
tests worksteal gives it, so the shares line up with its split. Stealing then only ever moves the
short tests at the end of a share. The time each test takes is what it took last run here (pytest's
cache), else durations.json's: a test with no time yet counts as instant.

`split` divides the collection between CI's runners (NABU_PYTEST_SHARD=k/n), the longest dealt first
to the runner with the least time so far. Its times come from durations.json alone, committed, never
from a cache: every runner of a run must split alike, or a test runs twice or not at all.
"""

import json
from collections.abc import Mapping, Sequence
from pathlib import Path

#: Where the times are kept in pytest's cache (.pytest_cache).
CACHE_KEY = "nabu/durations"
#: Shorter times are not kept: they order nothing and would only grow the cache.
KEPT_FROM = 0.1
#: Each test's time on CI in seconds, the tests of a second or more (written by tests/durations.py).
DURATIONS = Path(__file__).with_name("durations.json")
#: What `split` counts a test durations.json does not list as: the short tests alternate.
UNKNOWN = 0.05


def committed() -> dict[str, float]:
    """durations.json: each test's time on CI's last refresh."""
    data = json.loads(DURATIONS.read_text(encoding="utf-8"))
    return {str(k): float(v) for k, v in data.items()}


def shard_of(value: str) -> tuple[int, int]:
    """NABU_PYTEST_SHARD's `k/n`: runner k (from 1) of n."""
    k, _, n = value.partition("/")
    index, count = int(k), int(n)
    if not 1 <= index <= count:
        raise ValueError(f"NABU_PYTEST_SHARD={value!r}: k/n with 1 <= k <= n")
    return index, count


def split(nodeids: Sequence[str], times: Mapping[str, float], count: int) -> list[list[int]]:
    """The collection's indices on each of `count` runners, each in collection order: the longest
    dealt first to the runner with the least time so far (the first on a tie). Deterministic: ties
    go by node id, so every runner computes the same split."""
    weight = [times.get(n, UNKNOWN) for n in nodeids]
    order = sorted(range(len(nodeids)), key=lambda i: (-weight[i], nodeids[i]))
    runners: list[list[int]] = [[] for _ in range(count)]
    loads = [0.0] * count
    for i in order:
        r = min(range(count), key=lambda k: (loads[k], k))
        runners[r].append(i)
        loads[r] += weight[i]
    return [sorted(r) for r in runners]


def shares(count: int, workers: int) -> list[int]:
    """How many tests worksteal first sends each worker (xdist/scheduler/worksteal.py,
    `check_schedule`: what is pending, split evenly among the idle workers in turn)."""
    out: list[int] = []
    left = count
    for i in range(workers):
        n = left // (workers - i)
        out.append(n)
        left -= n
    return out


def deal(nodeids: Sequence[str], times: Mapping[str, float], workers: int) -> list[int]:
    """The collection's indices in the order to run them: `workers` contiguous shares, each of
    worksteal's size, the longest tests dealt first, each to the share with the least time so far
    (the first such share on a tie: tests with no time fill shares in turn, in collection order)."""
    sizes = shares(len(nodeids), workers)
    # Stable: tests of equal time (every short one) keep collection order.
    order = sorted(range(len(nodeids)), key=lambda i: -times.get(nodeids[i], 0.0))
    piles: list[list[int]] = [[] for _ in range(workers)]
    loads = [0.0] * workers
    for i in order:
        p = min(
            (k for k in range(workers) if len(piles[k]) < sizes[k]),
            key=lambda k: (loads[k], k),
        )
        piles[p].append(i)
        loads[p] += times.get(nodeids[i], 0.0)
    return [i for pile in piles for i in pile]
