"""The longest tests first, on every xdist worker at once.

pytest-xdist's `worksteal` scheduler hands each worker a contiguous share of the collection (the
first quarter to one, the next to another) and lets an idle worker steal from the end of a busy
one's queue, by count. In collection order the tests that compile a course of their own
(test_gate_builder, test_compose: a minute or more each) sit together, so one worker held several
of them while the others had finished, and the run's last tests ran one at a time.

`deal` orders the collection so that each worker's share starts with its part of the long tests,
dealt longest first to the share with the least time in it so far; every share keeps the number of
tests worksteal gives it, so the shares line up with its split. Stealing then only ever moves the
short tests at the end of a share. The time each test takes is what it took last run (pytest's
cache, kept between CI runs by actions/cache): a test with no time yet counts as instant.
"""

from collections.abc import Mapping, Sequence

#: Where the times are kept in pytest's cache (.pytest_cache).
CACHE_KEY = "nabu/durations"
#: Shorter times are not kept: they order nothing and would only grow the cache.
KEPT_FROM = 0.1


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
